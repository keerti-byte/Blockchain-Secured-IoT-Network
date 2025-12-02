# Blockchain-Secured IoT Network Architecture

## Vision
Deliver a tamper-evident security fabric for IoT fleets by combining consortium blockchain, attested gateways, and automated compliance tooling. The system must: 
1. Onboard heterogeneous devices with cryptographic provenance.
2. Maintain blockchain-based identity and lifecycle status.
3. Enforce end-to-end encryption and secure communication policies.
4. Provide network-wide observability and auditability.

## Layered Architecture
| Layer | Responsibilities |
|-------|------------------|
| **Device Layer** | TPM/TEE-enabled IoT endpoints. Hosts lightweight agent for attestation, key rotation, telemetry signing. |
| **Edge/Gateway Layer** | Performs mutual authentication, protocol translation (MQTT/CoAP ↔ gRPC), telemetry batching, blockchain transaction relays. |
| **Blockchain Layer** | Consortium ledger (Hyperledger Fabric / Quorum). Smart contracts for registry, identity, and audit anchoring. |
| **Service Layer** | REST/gRPC microservices: Registration, Identity Verification, Key Management, Monitoring, Audit. |
| **Ops & Analytics** | SIEM, Prometheus/Grafana, compliance dashboards, automated audit pipelines. |

## Data & Control Flows
1. **Onboarding Flow**: Device → Gateway (attestation) → Registration Service → DeviceRegistry contract.
2. **Authentication Flow**: Device → Gateway (short-lived credential) → Identity Service (on-chain verification) → Policy Engine grants/denies network access.
3. **Telemetry Flow**: Device → Gateway (encrypted payload) → Data Broker → Storage. Hash batches anchored on-chain.
4. **Monitoring/Audit Flow**: On-chain events + off-chain logs → Monitoring stack → Alerts & audit reports.

## Security Controls
- **PKI/DID**: Manufacturer-issued root, device DID anchored on-chain.
- **Encryption**: TLS 1.3/DTLS 1.3, AES-256-GCM/ChaCha20-Poly1305, HKDF-based key rotation per session.
- **Access Control**: Role-based registrars, multi-sig admin changes, on-chain policy references.
- **Integrity**: Firmware + config hashes on-chain, telemetry Merkle roots per batch.
- **Resilience**: State channels for high-frequency updates, gateway caching with Merkle proofs, audit trail replication.

## Deliverables (Weeks 7-8)
1. Smart contract suite (DeviceRegistry + policy extensions).
2. Registration & identity services (API design + adapters).
3. Secure communication & encryption policy definitions.
4. Monitoring dashboards + audit scripts referencing blockchain events.
