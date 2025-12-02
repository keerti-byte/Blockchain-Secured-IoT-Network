# Blockchain-Secured IoT Network

## Overview
A tamper-evident security fabric for IoT fleets combining consortium blockchain, attested gateways, and automated compliance tooling.

## Quick Start
```powershell
# Install dependencies
npm install
cd services/registration && npm install && cd ../..

# Compile and test contracts
npx hardhat compile
npx hardhat test

# Deploy to Sepolia (requires .env with SEPOLIA_RPC_URL and PRIVATE_KEY)
npx hardhat run scripts/deploy.ts --network sepolia
```

## Configuration
- Copy `.env.example` to `.env` and fill in values.
- For the registration service, copy `services/registration/.env.example` to `.env` in that directory.

## Architecture
- **Device Layer**: TPM/TEE-enabled IoT endpoints
- **Edge/Gateway Layer**: Mutual authentication, protocol translation, telemetry batching
- **Blockchain Layer**: DeviceRegistry smart contract for identity and lifecycle
- **Service Layer**: Registration, Identity Verification, Monitoring, Audit
- **Ops & Analytics**: Prometheus/Grafana, SIEM, compliance dashboards

## Artifacts
- `contracts/DeviceRegistry.sol` — Registry, credential rotation, status management
- `services/registration/` — Express API with blockchain adapter and audit DB
- `config/encryption-policy.yaml` — TLS/DTLS/QUIC suites, payload encryption, key rotation
- `monitoring/prometheus/iot-network.rules.yml` — Alerting rules for registry, gateway, telemetry
- `monitoring/audit/audit-runner.py` — Reconciliation script generating signed reports

## Running the Registration Service
```powershell
cd services/registration
npm run build
npm run dev
```

## Monitoring & Auditing
- Deploy Prometheus with `monitoring/prometheus/iot-network.rules.yml`.
- Schedule `monitoring/audit/audit-runner.py` via cron to reconcile blockchain vs off-chain state.

## License
MIT
