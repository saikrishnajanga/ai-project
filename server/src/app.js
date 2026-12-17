import cors from "cors";
import express from "express";
import mongoose from "mongoose";
import tasksRouter from "./routes/tasks.js";
import { InputError } from "./utils/taskValidation.js";

const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "16kb" }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", database: mongoose.connection.readyState === 1 ? "connected" : "disconnected" });
});

app.use("/api/tasks", tasksRouter);

app.use((_req, res) => {
  res.status(404).json({ error: { message: "Route not found." } });
});

app.use((error, _req, res, _next) => {
  if (error instanceof InputError) {
    return res.status(error.statusCode).json({ error: { message: error.message } });
  }
  if (error instanceof SyntaxError && "body" in error) {
    return res.status(400).json({ error: { message: "Request body contains invalid JSON." } });
  }
  if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
    return res.status(400).json({ error: { message: error.message } });
  }

  console.error(error);
  res.status(500).json({ error: { message: "An unexpected server error occurred." } });
});

export default app;
