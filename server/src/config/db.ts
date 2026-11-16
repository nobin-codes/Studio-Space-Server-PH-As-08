
import { MongoClient, Db } from "mongodb";
import fs from "node:fs";
import path from "node:path";

// Load .env file if process.env.MONGODB_URI is not set
if (!process.env.MONGODB_URI) {
  try {
    if (typeof process.loadEnvFile === "function") {
      if (fs.existsSync(".env")) {
        process.loadEnvFile(".env");
      } else if (fs.existsSync(path.resolve(process.cwd(), "server", ".env"))) {
        process.loadEnvFile(path.resolve(process.cwd(), "server", ".env"));
      }
    }
  } catch {
    // Ignore error if env file is not readable or already set
  }
}

const uri = process.env.MONGODB_URI;
const dbName = process.env.DB_NAME || "studiospace";

if (!uri) {
  throw new Error("MONGODB_URI is missing from environment variables");
}

const client = new MongoClient(uri);
const database: Db = client.db(dbName);

let connectionPromise: Promise<void> | null = null;

export const connectDB = async (): Promise<Db> => {
  if (!connectionPromise) {
    connectionPromise = client.connect().then(async () => {
      await database.command({ ping: 1 });
      console.log("MongoDB connected successfully!");
    });
  }

  try {
    await connectionPromise;
  } catch (error) {
    connectionPromise = null;
    throw error;
  }

  return database;
};

export const getDB = (): Db => {
  return database;
};
