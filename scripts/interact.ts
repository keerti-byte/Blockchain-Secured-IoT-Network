import { ethers } from "hardhat";

const REGISTRY_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

async function main() {
  console.log("Interacting with DeviceRegistry at:", REGISTRY_ADDRESS);
  
  const [admin, registrar, deviceOwner] = await ethers.getSigners();
  console.log("Admin:", admin.address);
  console.log("Registrar:", registrar.address);
  console.log("Device Owner:", deviceOwner.address);

  // Connect to deployed contract
  const registry = await ethers.getContractAt("DeviceRegistry", REGISTRY_ADDRESS);
  
  // Sample device data
  const deviceId = "0x11111111111111111111111111111111";
  const manufacturerId = "did:example:manufacturer123";
  const firmwareHash = ethers.keccak256(ethers.toUtf8Bytes("firmware-v1.0.0"));
  const credentialsHash = ethers.keccak256(ethers.toUtf8Bytes("device-public-key-2024"));

  console.log("\n=== Registering a new IoT device ===");
  const tx = await registry.registerDevice(
    deviceId,
    deviceOwner.address,
    manufacturerId,
    firmwareHash,
    credentialsHash
  );
  await tx.wait();
  console.log("Device registered successfully!");

  console.log("\n=== Reading device information ===");
  const [device, owner] = await registry.getDevice(deviceId);
  console.log("Device ID:", deviceId);
  console.log("Owner:", owner);
  console.log("Manufacturer:", device.manufacturerId);
  console.log("Firmware Hash:", device.firmwareHash);
  console.log("Credentials Hash:", device.credentialsHash);
  console.log("Registered At:", new Date(Number(device.registeredAt) * 1000));
  console.log("Status:", device.status); // 1 = Active

  console.log("\n=== Rotating device credentials ===");
  const newCredentialsHash = ethers.keccak256(ethers.toUtf8Bytes("device-public-key-2025"));
  await registry.rotateCredentials(deviceId, newCredentialsHash);
  console.log("Credentials rotated!");

  console.log("\n=== Updating firmware ===");
  const newFirmwareHash = ethers.keccak256(ethers.toUtf8Bytes("firmware-v1.1.0"));
  await registry.updateFirmwareHash(deviceId, newFirmwareHash);
  console.log("Firmware updated!");

  console.log("\n=== Verifying updates ===");
  const [updatedDevice] = await registry.getDevice(deviceId);
  console.log("New Credentials Hash:", updatedDevice.credentialsHash);
  console.log("New Firmware Hash:", updatedDevice.firmwareHash);

  console.log("\n=== Changing device status ===");
  const reasonCode = ethers.keccak256(ethers.toUtf8Bytes("maintenance-mode"));
  await registry.setDeviceStatus(deviceId, 2, reasonCode); // 2 = Suspended
  console.log("Device status changed to Suspended");

  console.log("\n=== Final device state ===");
  const [finalDevice] = await registry.getDevice(deviceId);
  console.log("Final Status:", finalDevice.status);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
