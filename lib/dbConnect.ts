import mongoose from "mongoose";

// Next.js reloads modules in development and reuses them between serverless
// requests, so the connection is kept on globalThis and shared.
const globalCache = globalThis as typeof globalThis & {
  mongooseConnection?: Promise<typeof mongoose>;
};

export async function dbConnect() {
  const uri = process.env.DB_URI;
  if (!uri) {
    throw new Error("Missing DB_URI environment variable");
  }

  globalCache.mongooseConnection ??= mongoose.connect(uri, {
    // Named before the app was. Renaming it would leave existing users behind.
    dbName: process.env.DB_NAME ?? "Perplexity",
    bufferCommands: false,
  });

  try {
    return await globalCache.mongooseConnection;
  } catch (error) {
    // Let the next request try again instead of reusing the failed attempt.
    globalCache.mongooseConnection = undefined;
    throw error;
  }
}
