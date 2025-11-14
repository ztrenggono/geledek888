const path = require("path");
const fs = require("fs");
const dotenv = require("dotenv");

const envFile = process.env.NODE_ENV === "test" ? ".env.test" : ".env";
const localPath = path.resolve(process.cwd(), envFile);
const fallbackPath = path.resolve(__dirname, "../../", envFile);
const envPath = fs.existsSync(localPath) ? localPath : fallbackPath;
dotenv.config({ path: envPath });

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: parseInt(process.env.PORT || "4000", 10),
  databaseUrl: process.env.DATABASE_URL,
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET,
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET,
  accessTokenTtl: process.env.ACCESS_TOKEN_EXPIRES_IN || "15m",
  refreshTokenTtl: process.env.REFRESH_TOKEN_EXPIRES_IN || "7d",
  emailVerificationTtl: parseInt(
    process.env.EMAIL_VERIFICATION_TOKEN_TTL || "3600",
    10,
  ),
  passwordResetTtl: parseInt(
    process.env.PASSWORD_RESET_TOKEN_TTL || "3600",
    10,
  ),
  twoFactorWindow: parseInt(process.env.TWO_FACTOR_WINDOW || "30", 10),
  corsOrigin: process.env.CORS_ORIGIN || "*",
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "60000", 10),
  rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX || "100", 10),
  financeApprovalThreshold: parseFloat(
    process.env.FINANCE_APPROVAL_THRESHOLD || "1000",
  ),
};

["databaseUrl", "jwtAccessSecret", "jwtRefreshSecret"].forEach((key) => {
  if (!env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
});

module.exports = env;
