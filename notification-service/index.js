import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import notifyRoutes from "./routes/notify.routes.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use("/api", notifyRoutes);

app.get("/", (_, res) => res.send("Notification Service running..."));
app.get("/health", (_, res) =>
  res.json({ status: "healthy", service: "notification-service", port: process.env.PORT || 5004 })
);
app.use((_, res) => res.status(404).json({ error: "Route not found" }));

const PORT = process.env.PORT || 5004;
app.listen(PORT, () => console.log(`🔔 Notification Service running on http://localhost:${PORT}`));
