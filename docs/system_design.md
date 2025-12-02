# Blockchain-Secured IoT Network — Detailed System Design

## 1. IoT Device Registration System
### Goals
- Ensure every device onboarding includes manufacturer provenance, firmware integrity, and policy compliance.

### Components
1. **Registration API Gateway** (REST/gRPC)
   - Exposes `/devices/register`, `/devices/{id}/status`, `/devices/{id}/rotate-credentials`.
   - Validates JSON Schema + signature (ECDSA P-256) from device manufacturer or gateway.
2. **Verification Pipeline**
   - Checks firmware hash against whitelist, CVE database, secure configuration baseline.
   - Runs remote attestation (TPM quote, TEE report) and compares with expected measurements.
3. **Blockchain Adapter**
   - Uses registrar wallet to call `DeviceRegistry.registerDevice`, `setDeviceStatus`, etc.
   - Retries with exponential backoff, logs tx hash for audit.
4. **Off-chain Data Store**
   - PostgreSQL / CouchDB storing full metadata, attestation artifacts, and correlation IDs referencing on-chain entries.

### Flow
```
Device/Gateway -> Registration API -> Verification Pipeline -> Blockchain Adapter -> DeviceRegistry
```
- On success: emits `DeviceRegistered` event; service caches record and notifies monitoring stack.

## 2. Blockchain-Based Identity Verification
- Devices referenced by UUID (`bytes16`) + DID string stored in `manufacturerId` field.
- DID Document (off-chain) contains current public keys and service endpoints; hash anchored on-chain via `credentialsHash`.
- Identity Service workflow:
  1. Retrieve DID document (IPFS/HTTPS) using URI from registry.
  2. Verify hash matches `credentialsHash` on-chain.
  3. Perform certificate/path validation, ensuring not revoked.
  4. Issue short-lived access token (JWT/ACE-OAuth) to gateway.
- Revocation support: `setDeviceStatus(... Revoked ...)` event consumed to update CRLs and DID Document service metadata.

## 3. Blockchain-Based Device Registry (Smart Contract)
- `contracts/DeviceRegistry.sol` provides:
  - Registrar role management.
  - `registerDevice`, `rotateCredentials`, `updateFirmwareHash`, `setDeviceStatus`.
  - Immutable record of manufacturer ID, firmware hash, credential hash, timestamps.
- Planned extensions:
  1. Policy mapping: allowed protocols, cipher suites, geographic restrictions.
  2. Attestation digest storage for selective disclosure.
  3. Off-chain proof references (IPFS CID) for bulky artifacts.

## 4. Secure Data Transmission Protocols
- **Transport**
  - MQTT over TLS 1.3 (port 8883) for general telemetry.
  - CoAP over DTLS 1.3 for constrained devices.
  - QUIC for high-throughput edge-to-cloud streaming.
- **Session Establishment**
  1. Gateway verifies device identity via on-chain data.
  2. ECDH key exchange (Curve25519 or P-256) deriving symmetric session keys using HKDF.
  3. Mutual authentication enforced; gateways present certificates anchored to consortium CA.
- **Integrity Anchoring**
  - Gateways batch telemetry messages, compute Merkle root, submit hash to chain every 5 minutes.
  - Enables tamper detection and provenance tracing.

## 5. IoT Device Encryption Standards
| Layer | Standard | Justification |
|-------|----------|---------------|
| Transport | TLS 1.3 / DTLS 1.3 | Modern forward secrecy and reduced handshake RTT |
| Payload | AES-256-GCM | Hardware acceleration, AEAD semantics |
| Payload (constrained) | ChaCha20-Poly1305 | Efficient on low-power MCUs |
| Storage | AES-256-XTS (edge disks), server-side envelope encryption | Protects at-rest telemetry |
| Hashing | SHA-3 / BLAKE2s for firmware + config | Resistance to length extension |

- Key rotation policy: per-session keys, long-term keys rotated every 90 days or upon status change.
- Keys derived from master secrets stored in HSM/secure element; references recorded on-chain.

## 6. Secure Communication Protocols
- **Policy Engine**
  - Evaluates device status, firmware version, geographic location.
  - Protocol allow list stored off-chain but tied to on-chain policy hash.
- **Message Broker**
  - Supports MQTT 5.0 features (topic-level ACLs, retained messages with TTL).
  - Uses mutual TLS with client certs pinned to on-chain identities.
- **Edge Mesh**
  - Gateways communicate over WireGuard tunnels with automatic key rotation.
  - Telemetry prioritized using QoS tiers (critical security events vs routine sensor data).

## 7. Network Performance Monitoring System
- **Metrics**
  - Blockchain: block time, tx success/failure, registrar gas usage.
  - Devices: registration throughput, revocation counts, firmware update compliance.
  - Communication: TLS handshake latency, packet loss, MQTT QoS acknowledgments.
- **Tooling**
  - Prometheus exporters for blockchain nodes, registration service, gateways.
  - Grafana dashboards with drill-down from on-chain events to device metadata.
  - Alert rules (PagerDuty/Slack) for anomalous revocations or delayed block finality.
- **Data Flow**
  - `DeviceRegistry` events → Event Streamer → Metrics pipeline; correlated with off-chain logs for root-cause analysis.

## 8. Comprehensive Security Audit Framework
1. **Continuous Controls Monitoring**
   - Compare on-chain registry vs active device inventory from telemetry.
   - Check firmware hashes vs latest approved list.
2. **Evidence Collection**
   - Aggregate attestation reports, registration requests, policy decisions; compute hashes anchored on-chain.
3. **Automated Audit Scripts**
   - Weekly job extracting block range, verifying events vs database state, producing signed PDF/JSON report.
4. **Incident Workflow**
   - If audit detects drift, triggers `setDeviceStatus(... Suspended ...)` and opens ticket in SOAR platform.
5. **Compliance Mapping**
   - Map controls to standards (IEC 62443, NIST SP 800-213) and document satisfaction evidence referencing block numbers.

## 9. Implementation Roadmap Snapshot
| Sprint | Focus | Key Outputs |
|--------|-------|-------------|
| 7.1 | Finalize smart contracts + unit tests | Solidity tests (Foundry/Hardhat), deployment scripts |
| 7.2 | Build registration + identity microservices | API endpoints, DB schema, web3 adapter |
| 8.1 | Implement encryption/communication toolkits | Gateway policy configs, TLS cert automation |
| 8.2 | Deploy monitoring + audit framework | Prometheus/Grafana setup, audit scripts, SIEM integration |
