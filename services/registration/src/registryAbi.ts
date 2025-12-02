export const deviceRegistryAbi = [
  "function registerDevice(bytes16 deviceId, address owner, string manufacturerId, bytes32 firmwareHash, bytes32 credentialsHash)",
  "function rotateCredentials(bytes16 deviceId, bytes32 newCredentialsHash)",
  "function setDeviceStatus(bytes16 deviceId, uint8 status, bytes32 reasonCode)",
  "function updateFirmwareHash(bytes16 deviceId, bytes32 newFirmwareHash)"
];
