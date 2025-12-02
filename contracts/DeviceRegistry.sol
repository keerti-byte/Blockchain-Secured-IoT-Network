// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title DeviceRegistry - Smart contract for blockchain-secured IoT device onboarding & authentication
/// @notice Provides immutable registry, status lifecycle management, and cryptographic fingerprint anchoring
contract DeviceRegistry {
    enum DeviceStatus {
        Uninitialized,
        Active,
        Suspended,
        Revoked
    }

    struct Device {
        string manufacturerId;     // e.g., DID or PKI issuer identifier
        bytes32 firmwareHash;      // Keccak hash of approved firmware bundle
        bytes32 credentialsHash;   // Hash of public key / certificate material
        uint64 registeredAt;       // Block timestamp of onboarding
        DeviceStatus status;       // Current lifecycle state
    }

    address public admin;
    mapping(address => bool) public registrars; // Off-chain services allowed to onboard devices
    mapping(bytes16 => Device) private devices; // DeviceID (UUID-style) => record
    mapping(bytes16 => address) public deviceOwners; // DeviceID => owner wallet

    event RegistrarUpdated(address indexed registrar, bool enabled);
    event DeviceRegistered(bytes16 indexed deviceId, address indexed owner);
    event DeviceStatusChanged(bytes16 indexed deviceId, DeviceStatus status, bytes32 reasonCode);
    event FirmwareHashUpdated(bytes16 indexed deviceId, bytes32 newFirmwareHash);
    event CredentialsRotated(bytes16 indexed deviceId, bytes32 newCredentialsHash);

    modifier onlyAdmin() {
        require(msg.sender == admin, "NOT_ADMIN");
        _;
    }

    modifier onlyRegistrar() {
        require(registrars[msg.sender], "NOT_REGISTRAR");
        _;
    }

    modifier deviceExists(bytes16 deviceId) {
        require(devices[deviceId].status != DeviceStatus.Uninitialized, "DEVICE_UNKNOWN");
        _;
    }

    constructor(address[] memory initialRegistrars) {
        admin = msg.sender;
        registrars[msg.sender] = true;
        for (uint256 i = 0; i < initialRegistrars.length; i++) {
            registrars[initialRegistrars[i]] = true;
            emit RegistrarUpdated(initialRegistrars[i], true);
        }
    }

    /// @notice Add or remove registrar privileges
    function setRegistrar(address registrar, bool enabled) external onlyAdmin {
        registrars[registrar] = enabled;
        emit RegistrarUpdated(registrar, enabled);
    }

    /// @notice Onboard a new IoT device after off-chain verification
    function registerDevice(
        bytes16 deviceId,
        address owner,
        string calldata manufacturerId,
        bytes32 firmwareHash,
        bytes32 credentialsHash
    ) external onlyRegistrar {
        require(devices[deviceId].status == DeviceStatus.Uninitialized, "DEVICE_EXISTS");
        require(owner != address(0), "INVALID_OWNER");

        devices[deviceId] = Device({
            manufacturerId: manufacturerId,
            firmwareHash: firmwareHash,
            credentialsHash: credentialsHash,
            registeredAt: uint64(block.timestamp),
            status: DeviceStatus.Active
        });
        deviceOwners[deviceId] = owner;

        emit DeviceRegistered(deviceId, owner);
    }

    /// @notice Rotate device credentials following key updates
    function rotateCredentials(bytes16 deviceId, bytes32 newCredentialsHash)
        external
        onlyRegistrar
        deviceExists(deviceId)
    {
        devices[deviceId].credentialsHash = newCredentialsHash;
        emit CredentialsRotated(deviceId, newCredentialsHash);
    }

    /// @notice Update firmware hash post-audit/patching
    function updateFirmwareHash(bytes16 deviceId, bytes32 newFirmwareHash)
        external
        onlyRegistrar
        deviceExists(deviceId)
    {
        devices[deviceId].firmwareHash = newFirmwareHash;
        emit FirmwareHashUpdated(deviceId, newFirmwareHash);
    }

    /// @notice Change lifecycle status with optional reason code (e.g., attestation failure)
    function setDeviceStatus(bytes16 deviceId, DeviceStatus status, bytes32 reasonCode)
        external
        onlyRegistrar
        deviceExists(deviceId)
    {
        require(status != DeviceStatus.Uninitialized, "INVALID_STATUS");
        devices[deviceId].status = status;
        emit DeviceStatusChanged(deviceId, status, reasonCode);
    }

    /// @notice Read device record
    function getDevice(bytes16 deviceId)
        external
        view
        deviceExists(deviceId)
        returns (Device memory device, address owner)
    {
        return (devices[deviceId], deviceOwners[deviceId]);
    }
}
