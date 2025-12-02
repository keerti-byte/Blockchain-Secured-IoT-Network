"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registryContract = void 0;
const ethers_1 = require("ethers");
const config_1 = require("./config");
const registryAbi_1 = require("./registryAbi");
const provider = new ethers_1.ethers.JsonRpcProvider(config_1.appConfig.rpcUrl);
const registrarWallet = new ethers_1.ethers.Wallet(config_1.appConfig.registrarKey, provider);
exports.registryContract = new ethers_1.ethers.Contract(config_1.appConfig.registryAddress, registryAbi_1.deviceRegistryAbi, registrarWallet);
