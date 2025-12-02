"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.appConfig = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
function requireEnv(name) {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Missing required environment variable ${name}`);
    }
    return value;
}
exports.appConfig = {
    port: parseInt(process.env.PORT ?? "5001", 10),
    rpcUrl: requireEnv("RPC_URL"),
    registryAddress: requireEnv("DEVICE_REGISTRY_ADDRESS"),
    registrarKey: requireEnv("REGISTRAR_PRIVATE_KEY"),
    dbConnectionString: process.env.DATABASE_URL ?? "postgres://iot:iot@localhost:5432/iot"
};
