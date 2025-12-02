#!/usr/bin/env python3
"""
IoT Network Security Audit Runner
- Periodically extracts blockchain events, reconciles with off-chain state,
- Generates signed compliance reports, and optionally auto-remediates drift.
"""

import argparse
import asyncio
import json
import logging
import os
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Tuple

import aiohttp
import psycopg2
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ed25519
from web3 import Web3

# ----------------------------------------------------------------------
# Configuration
# ----------------------------------------------------------------------
LOG = logging.getLogger(__name__)
DEFAULT_CONFIG_PATH = Path(__file__).with_name("audit-config.env")


def load_config(path: Path) -> Dict[str, Any]:
    cfg = {}
    with path.open("r") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            key, _, val = line.partition("=")
            cfg[key] = val
    return cfg


# ----------------------------------------------------------------------
# Blockchain helpers
# ----------------------------------------------------------------------
async def fetch_events(
    rpc_url: str,
    registry_address: str,
    from_block: int,
    to_block: int,
) -> List[Dict[str, Any]]:
    """Fetch DeviceRegistry events between two blocks."""
    w3 = Web3(Web3.HTTPProvider(rpc_url))
    abi = [
        "event DeviceRegistered(bytes16 indexed deviceId, address indexed owner)",
        "event CredentialsRotated(bytes16 indexed deviceId, bytes32 newCredentialsHash)",
        "event FirmwareHashUpdated(bytes16 indexed deviceId, bytes32 newFirmwareHash)",
        "event DeviceStatusChanged(bytes16 indexed deviceId, uint8 status, bytes32 reasonCode)",
    ]
    contract = w3.eth.contract(address=registry_address, abi=abi)

    events = []
    for event_name in ["DeviceRegistered", "CredentialsRotated", "FirmwareHashUpdated", "DeviceStatusChanged"]:
        logs = getattr(contract.events, event_name)().get_logs(fromBlock=from_block, toBlock=to_block)
        for log in logs:
            events.append({"event": event_name, "args": dict(log.args), "blockNumber": log.blockNumber, "transactionHash": log.transactionHash.hex()})
    return events


# ----------------------------------------------------------------------
# Off-chain state helpers
# ----------------------------------------------------------------------
def fetch_active_devices(conn_str: str) -> List[Tuple[str, str]]:
    """Return (device_id, last_seen) from telemetry/active device store."""
    conn = psycopg2.connect(conn_str)
    with conn.cursor() as cur:
        cur.execute(
            "SELECT device_id, last_seen FROM device_active_state WHERE last_seen > %s",
            (datetime.now(tz=timezone.utc) - timedelta(hours=24),)
        )
        return cur.fetchall()


def fetch_audit_log(conn_str: str, from_ts: datetime) -> List[Dict[str, Any]]:
    """Pull audit entries since a timestamp."""
    conn = psycopg2.connect(conn_str)
    with conn.cursor() as cur:
        cur.execute(
            "SELECT device_id, event_type, payload, created_at FROM device_audit_log WHERE created_at > %s",
            (from_ts,)
        )
        cols = ["device_id", "event_type", "payload", "created_at"]
        return [dict(zip(cols, row)) for row in cur.fetchall()]


# ----------------------------------------------------------------------
# Reconciliation logic
# ----------------------------------------------------------------------
def reconcile_registry_vs_active(registry_events: List[Dict[str, Any]], active_devices: List[Tuple[str, str]]) -> Dict[str, List[str]]:
    """Compare registry state with telemetry active set."""
    registry_set = {bytes.fromhex(ev["args"]["deviceId"][2:]).hex() for ev in registry_events if ev["event"] == "DeviceRegistered"}
    active_set = {dev[0].replace("-", "") for dev in active_devices}
    missing_from_registry = active_set - registry_set
    missing_from_active = registry_set - active_set
    return {"missing_from_registry": list(missing_from_registry), "missing_from_active": list(missing_from_active)}


# ----------------------------------------------------------------------
# Reporting
# ----------------------------------------------------------------------
def sign_report(report: Dict[str, Any], private_key_path: Path) -> str:
    """Sign JSON report with Ed25519 key and return base64 signature."""
    with private_key_path.open("rb") as f:
        priv = serialization.load_ed25519_private_key(f.read(), password=None)
    payload = json.dumps(report, separators=(",", ":"), sort_keys=True).encode()
    signature = priv.sign(payload)
    return signature.hex()


def write_report(report: Dict[str, Any], out_dir: Path, private_key_path: Path) -> Path:
    out_dir.mkdir(parents=True, exist_ok=True)
    ts = datetime.now(tz=timezone.utc).isoformat()
    report_path = out_dir / f"audit-report-{ts}.json"
    report["generated_at"] = ts
    report["signature"] = sign_report(report, private_key_path)
    with report_path.open("w") as f:
        json.dump(report, f, indent=2)
    return report_path


# ----------------------------------------------------------------------
# Main orchestration
# ----------------------------------------------------------------------
async def main(args: argparse.Namespace) -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    cfg = load_config(args.config)

    # Determine block range
    w3 = Web3(Web3.HTTPProvider(cfg["AUDIT_BLOCKCHAIN_RPC_URL"]))
    latest = w3.eth.block_number
    from_block = max(latest - int(cfg["AUDIT_BLOCK_LOOKBACK"]), 0)

    LOG.info("Fetching blockchain events %s..%s", from_block, latest)
    registry_events = await fetch_events(
        cfg["AUDIT_BLOCKCHAIN_RPC_URL"],
        cfg["AUDIT_REGISTRY_ADDRESS"],
        from_block,
        latest,
    )

    LOG.info("Fetching off-chain active devices")
    active_devices = fetch_active_devices(cfg["AUDIT_DB_CONNECTION_STRING"])

    LOG.info("Fetching audit log entries")
    audit_entries = fetch_audit_log(cfg["AUDIT_DB_CONNECTION_STRING"], datetime.now(tz=timezone.utc) - timedelta(days=1))

    LOG.info("Reconciling registry vs telemetry")
    drift = reconcile_registry_vs_active(registry_events, active_devices)

    report = {
        "audit_run": {
            "block_range": [from_block, latest],
            "registry_events": len(registry_events),
            "active_devices": len(active_devices),
            "audit_log_entries": len(audit_entries),
        },
        "drift": drift,
        "registry_events": registry_events,
        "audit_log_entries": audit_entries,
    }

    out_path = write_report(report, Path(cfg["AUDIT_OUTPUT_DIR"]), Path(cfg["AUDIT_SIGNING_KEY_PATH"]))
    LOG.info("Audit report written to %s", out_path)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="IoT Network Security Audit Runner")
    parser.add_argument("-c", "--config", type=Path, default=DEFAULT_CONFIG_PATH, help="Path to audit config .env file")
    args = parser.parse_args()
    asyncio.run(main(args))
