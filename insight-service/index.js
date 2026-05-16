import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import insightRoutes from "./routes/insight.routes.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use("/api", insightRoutes);

app.get("/", (_, res) => res.send("Insight Service running..."));
app.get("/health", (_, res) =>
  res.json({ status: "healthy", service: "insight-service", port: process.env.PORT || 5005 })
);
app.use((_, res) => res.status(404).json({ error: "Route not found" }));

const PORT = process.env.PORT || 5005;
app.listen(PORT, () => console.log(`💡 Insight Service running on http://localhost:${PORT}`));
