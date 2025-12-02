import dotenv from "dotenv";

dotenv.config();

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable ${name}`);
  }
  return value;
}

export const appConfig = {
  port: parseInt(process.env.PORT ?? "5001", 10),
  rpcUrl: requireEnv("RPC_URL"),
  registryAddress: requireEnv("DEVICE_REGISTRY_ADDRESS"),
  registrarKey: requireEnv("REGISTRAR_PRIVATE_KEY"),
  dbConnectionString: process.env.DATABASE_URL ?? "postgres://iot:iot@localhost:5432/iot"
};
