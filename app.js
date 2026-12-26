import express from "express";
import searchRoutes from "./api/routes/search.routes.js";

const app = express();

// Middleware
app.use(express.json());

// Health check
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Telegram scraper API is running.",
  });
});

// API routes
app.use("/api/search", searchRoutes);

// Handle invalid routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found.",
  });
});

export default app;
