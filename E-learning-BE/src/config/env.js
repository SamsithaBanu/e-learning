
import dotenv from "dotenv";

dotenv.config();

const required = ["MONGODB_URI", "JWT_SECRET"];

const missing = required.filter((key) => !process.env[key]);

if (missing.length > 0) {
    console.error(
        `Missing required env variables: ${missing.join(", ")}`
    );
    process.exit(1);
}

export const port = process.env.PORT || 5000;

export const nodeEnv = process.env.NODE_ENV || "development";

export const mongoUri = process.env.MONGODB_URI;

export const jwtSecret = process.env.JWT_SECRET;

export const jwtExpiresIn = process.env.JWT_EXPIRES_IN || "1h";

export const clientOrigin =
    process.env.CLIENT_ORIGIN || "http://localhost:5173";
