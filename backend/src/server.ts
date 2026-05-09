import path from "path";
import dotenv from "dotenv";
dotenv.config({ path: path.resolve(__dirname, "../.env") });

import app from "./app";
import { connectDB } from "./config/database";

const PORT = process.env.PORT || 5000;

async function bootstrap() {
  await connectDB();
  const server = app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
  process.on("unhandledRejection", (err: Error) => {
    console.error("Unhandled rejection:", err.message);
    server.close(() => process.exit(1));
  });
}

bootstrap();
