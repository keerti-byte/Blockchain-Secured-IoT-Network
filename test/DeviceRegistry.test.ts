import { expect } from "chai";
import { ethers } from "hardhat";
import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";

const DEVICE_ID = "0x11111111111111111111111111111111";
const FIRMWARE_HASH = ethers.keccak256(ethers.toUtf8Bytes("fw-v1"));
const CREDS_HASH = ethers.keccak256(ethers.toUtf8Bytes("creds-v1"));
const NEW_CREDS_HASH = ethers.keccak256(ethers.toUtf8Bytes("creds-v2"));
const NEW_FIRMWARE_HASH = ethers.keccak256(ethers.toUtf8Bytes("fw-v2"));

describe("DeviceRegistry", function () {
  async function deployFixture() {
    const [admin, registrar, owner, outsider] = await ethers.getSigners();
    const DeviceRegistry = await ethers.getContractFactory("DeviceRegistry");
    const registry = await DeviceRegistry.deploy([registrar.address]);
    await registry.waitForDeployment();

    return { registry, admin, registrar, owner, outsider };
  }

  it("registers a device via registrar", async function () {
    const { registry, registrar, owner } = await loadFixture(deployFixture);

    await expect(
      registry
        .connect(registrar)
        .registerDevice(DEVICE_ID, owner.address, "did:example:mfg", FIRMWARE_HASH, CREDS_HASH)
    )
      .to.emit(registry, "DeviceRegistered")
      .withArgs(DEVICE_ID, owner.address);

    const [record, storedOwner] = await registry.getDevice(DEVICE_ID);
    expect(record.manufacturerId).to.equal("did:example:mfg");
    expect(record.status).to.equal(1); // Active
    expect(record.firmwareHash).to.equal(FIRMWARE_HASH);
    expect(record.credentialsHash).to.equal(CREDS_HASH);
    expect(storedOwner).to.equal(owner.address);
  });

  it("rejects registration from non-registrar", async function () {
    const { registry, outsider, owner } = await loadFixture(deployFixture);
    await expect(
      registry
        .connect(outsider)
        .registerDevice(DEVICE_ID, owner.address, "did:example:mfg", FIRMWARE_HASH, CREDS_HASH)
    ).to.be.revertedWith("NOT_REGISTRAR");
  });

  it("rotates credentials and firmware hashes", async function () {
    const { registry, registrar, owner } = await loadFixture(deployFixture);
    await registry
      .connect(registrar)
      .registerDevice(DEVICE_ID, owner.address, "did:example:mfg", FIRMWARE_HASH, CREDS_HASH);

    await expect(registry.connect(registrar).rotateCredentials(DEVICE_ID, NEW_CREDS_HASH))
      .to.emit(registry, "CredentialsRotated")
      .withArgs(DEVICE_ID, NEW_CREDS_HASH);

    await expect(registry.connect(registrar).updateFirmwareHash(DEVICE_ID, NEW_FIRMWARE_HASH))
      .to.emit(registry, "FirmwareHashUpdated")
      .withArgs(DEVICE_ID, NEW_FIRMWARE_HASH);

    const [record] = await registry.getDevice(DEVICE_ID);
    expect(record.firmwareHash).to.equal(NEW_FIRMWARE_HASH);
    expect(record.credentialsHash).to.equal(NEW_CREDS_HASH);
  });

  it("updates device status with reason code", async function () {
    const { registry, registrar, owner } = await loadFixture(deployFixture);
    await registry
      .connect(registrar)
      .registerDevice(DEVICE_ID, owner.address, "did:example:mfg", FIRMWARE_HASH, CREDS_HASH);

    const reason = ethers.keccak256(ethers.toUtf8Bytes("attestation-failed"));
    await expect(registry.connect(registrar).setDeviceStatus(DEVICE_ID, 2, reason))
      .to.emit(registry, "DeviceStatusChanged")
      .withArgs(DEVICE_ID, 2, reason);

    const [record] = await registry.getDevice(DEVICE_ID);
    expect(record.status).to.equal(2); // Suspended
  });

  it("prevents duplicate registrations", async function () {
    const { registry, registrar, owner } = await loadFixture(deployFixture);
    await registry
      .connect(registrar)
      .registerDevice(DEVICE_ID, owner.address, "did:example:mfg", FIRMWARE_HASH, CREDS_HASH);

    await expect(
      registry
        .connect(registrar)
        .registerDevice(DEVICE_ID, owner.address, "did:example:mfg", FIRMWARE_HASH, CREDS_HASH)
    ).to.be.revertedWith("DEVICE_EXISTS");
  });
});
