import dotenv from "dotenv";

dotenv.config();

const required = [
  "DATABASE_URL",
  "JWT_ACCESS_SECRET",
  "JWT_REFRESH_SECRET",
  "JWT_ACCESS_EXPIRES_IN",
  "JWT_REFRESH_EXPIRES_IN"
] as const;

for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

// Validate numeric environment variables
const bcryptSaltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS ?? "12", 10);
if (isNaN(bcryptSaltRounds) || bcryptSaltRounds < 4) {
  throw new Error("BCRYPT_SALT_ROUNDS must be a valid number greater than or equal to 4");
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: process.env.DATABASE_URL as string,
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET as string,
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET as string,
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN as string,
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN as string,
  passwordResetExpiresIn: process.env.PASSWORD_RESET_EXPIRES_IN ?? "1h",
  bcryptSaltRounds: bcryptSaltRounds,
  corsOrigin: (process.env.CORS_ORIGIN ?? "http://localhost:4200")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
};
