
import dotenv from "dotenv";

// Step 1: Load environment variables first
dotenv.config({
  path: new URL("./.env", import.meta.url),
});

// Step 2: Validate environment variables after loading .env
await import("./src/config/env.js");

// Step 3: Import application modules
const { default: app } = await import("./src/app.js");
const { connectDB } = await import("./src/config/db.js");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

startServer();
