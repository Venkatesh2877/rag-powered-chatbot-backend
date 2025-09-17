const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
require("dotenv").config();

const { redisClient } = require("./config/redis");
const errorHandler = require("./middleware/errorHandler");
const apiRoutes = require("./routes");

const app = express();
const PORT = process.env.PORT || 5000;
console.log(PORT);

app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  })
);

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: "Too many requests from this IP, please try again later.",
});
app.use(limiter);

app.use(morgan("combined"));

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

app.get("/health", async (req, res) => {
  try {
    await redisClient.ping();
    res.status(200).json({
      status: "OK",
      timestamp: new Date().toISOString(),
      redis: "Connected",
      uptime: process.uptime(),
    });
  } catch (error) {
    res.status(503).json({
      status: "Error",
      timestamp: new Date().toISOString(),
      redis: "Disconnected",
      error: error.message,
    });
  }
});

app.use("/api", apiRoutes);

app.use(errorHandler);

app.use("*", (req, res) => {
  res.status(404).json({
    error: "Route not found",
    path: req.originalUrl,
  });
});

const startServer = async () => {
  try {
    if (redisClient.connect) {
      await redisClient.connect();
    }
    console.log("Redis client ready- Start server");

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/health`);
      console.log(`Environment: ${process.env.NODE_ENV}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

process.on("SIGTERM", async () => {
  console.log("SIGTERM received, shutting down gracefully");
  await redisClient.quit();
  process.exit(0);
});

process.on("SIGINT", async () => {
  console.log("SIGINT received, shutting down gracefully");
  await redisClient.quit();
  process.exit(0);
});

startServer();
