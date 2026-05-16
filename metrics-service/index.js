import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { initDb } from "./db/db.js";
import metricsRoutes from "./routes/metrics.routes.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use("/api", metricsRoutes);

app.get("/", (_, res) => res.send("Metrics Service running..."));
app.get("/health", (_, res) =>
  res.json({ status: "healthy", service: "metrics-service", port: process.env.PORT || 5003 })
);
app.use((_, res) => res.status(404).json({ error: "Route not found" }));

const PORT = process.env.PORT || 5003;

// Init DB first, then start server
initDb().then(() => {
  app.listen(PORT, () => console.log(`📊 Metrics Service running on http://localhost:${PORT}`));
}).catch(err => {
  console.error("Failed to init database:", err.message);
  process.exit(1);
});
