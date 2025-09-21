import fs from "fs";
import https from "https";
import app from "./app.js";
import connectDB from "./config/database.js";

const PORT = process.env.PORT || 5000;

// Handle uncaught exceptions
process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception! Shutting down...");
  console.error(err.name, err.message);
  process.exit(1);
});

const options = {
  key: fs.readFileSync("./10.50.253.109-key.pem"), // private key
  cert: fs.readFileSync("./10.50.253.109.pem"),    // certificate
};

// Connect to database and start server
const startServer = async () => {
  try {
    await connectDB();

    const server = https.createServer(options, app).listen(PORT, () => {
      console.log(
        `✅ Server running in ${process.env.NODE_ENV || "development"} mode on https://10.50.253.109:${PORT}`
      );
    });

    // Handle unhandled promise rejections
    process.on("unhandledRejection", (err) => {
      console.error("Unhandled Promise Rejection! Shutting down...");
      console.error(err.name, err.message);
      server.close(() => {
        process.exit(1);
      });
    });

    // Graceful shutdown
    process.on("SIGTERM", () => {
      console.log("SIGTERM received. Shutting down gracefully...");
      server.close(() => {
        console.log("Process terminated");
      });
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

startServer();
