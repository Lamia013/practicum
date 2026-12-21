
import dotenv from "dotenv";
import mongoose from "mongoose";
import dns from "node:dns";
import app from "./app.js";

dotenv.config();

// Use Cloudflare DNS
dns.setServers(["1.1.1.1", "1.0.0.1"]);

const port = process.env.PORT || 5000;
const databaseUrl = process.env.DATABASE_URL;

async function main() {
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is missing from .env");
  }

  await mongoose.connect(databaseUrl);

  console.log("MongoDB Atlas connected successfully!");

  app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });
}

main().catch((error) => {
  console.error("Server startup failed:", error);
  process.exit(1);
});
