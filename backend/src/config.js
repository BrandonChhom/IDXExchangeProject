// idx-internship/backend/src/config.js

// load environment variables from .env file
import "dotenv/config";

// converts env variable to positive whole number
// or use a defualt one
function readPositiveInteger(name, fallback) {
  const rawValue = process.env[name];

  // use fallback if the environment variable is missing or empty
  if (rawValue === undefined || rawValue === "") {
    return fallback;
  }

  // converts string to number: "5000" -> 5000
  const parsedValue = Number(rawValue);

  // rejects bad values: "abc", 3.14, -1, 0
  if (!Number.isInteger(parsedValue) || parsedValue <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }

  return parsedValue;
}

// chekcs required database settings
// must exist for the backend to connect to mysql
const requiredEnvironmentVariables = [
  "DB_HOST",
  "DB_USER",
  "DB_PASSWORD",
  "DB_NAME",
];

// stop startup immediately if any required database settings are missing
for (const variableName of requiredEnvironmentVariables) {
  if (!process.env[variableName]) {
    throw new Error(`Missing required environment variable: ${variableName}`);
  }
}

// stores validated configuration values for the backend
// into one object that can be shared
const config = {
  port: readPositiveInteger("PORT", 5000),

  database: {
    host: process.env.DB_HOST,
    port: readPositiveInteger("DB_PORT", 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    name: process.env.DB_NAME,
    connectionLimit: readPositiveInteger("DB_CONNECTION_LIMIT", 10),
  },
};

export default config;
