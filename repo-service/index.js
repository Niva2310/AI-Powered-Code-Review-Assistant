import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import repoRoutes from "./routes/repo.routes.js";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());
app.use("/api", repoRoutes);

app.get("/", (_, res) => res.send("Repo Service running..."));
app.get("/health", (_, res) => res.json({ status: "healthy", service: "repo-service" }));

app.listen(process.env.PORT || 5001, () => console.log(`🚀 Repo Service on ${process.env.PORT || 5001}`));
