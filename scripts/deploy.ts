import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log(`Deploying DeviceRegistry with account: ${deployer.address}`);

  const DeviceRegistry = await ethers.getContractFactory("DeviceRegistry");
  const registry = await DeviceRegistry.deploy([deployer.address]);
  await registry.waitForDeployment();

  console.log(`DeviceRegistry deployed to: ${registry.target as string}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
