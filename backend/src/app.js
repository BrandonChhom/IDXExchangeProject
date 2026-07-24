// idx-internship/backend/src/app.js

import express from "express";
import cors from "cors";
import pool from "./db.js";
import propertiesRouter from "./routes/propertiesRoutes.js";
import requestLogger from "./middleware/requestLogger.js";

// created express application that will recieve and handle API requests
const app = express();

// applied middlware to allow cross origin frontend requests
// and parse incoming JSON requests
app.use(cors());
app.use(express.json());
app.use(requestLogger);

// send requests with the path /api/properties to the propertiesRouter
app.use("/api/properties", propertiesRouter);

// check that both the api and mysql connection are working
app.get("/api/health", async (request, response) => {
  try {
    // runs a minimal query to verify the mysql is reachable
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
