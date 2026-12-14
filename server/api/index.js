
import "dotenv/config";
import app from "../src/app.js";
import { connectDB } from "../src/config/db.js";

// Cache the connection promise across warm invocations.
let dbPromise;

export default async function handler(req, res) {
  try {
    if (!dbPromise) {
      dbPromise = connectDB().catch((error) => {
        dbPromise = undefined;
        throw error;
      });
    }

    await dbPromise;
    return app(req, res);
  } catch (error) {
    console.error("API initialization failed:", error);
    return res.status(500).json({
      message: "Server initialization failed",
    });
  }
}
