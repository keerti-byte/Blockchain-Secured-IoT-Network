import { ethers } from "ethers";
import { appConfig } from "./config";
import { deviceRegistryAbi } from "./registryAbi";

const provider = new ethers.JsonRpcProvider(appConfig.rpcUrl);
const registrarWallet = new ethers.Wallet(appConfig.registrarKey, provider);
export const registryContract = new ethers.Contract(
  appConfig.registryAddress,
  deviceRegistryAbi,
  registrarWallet
);
