// idx-internship/backend/src/db.js

import express from "express";
import cors from "cors";
import pool from "./db.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", async (request, response) => {
  try {
    await pool.query("SELECT 1");

    return response.status(200).json({
      status: "ok",
      database: "connected",
    });
  } catch (error) {
    console.error("Database health check failed:", error.message);

    return response.status(500).json({
      status: "error",
      database: "disconnected",
    });
  }
});

export default app;