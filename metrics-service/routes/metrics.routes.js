import express from "express";
import { getMetrics, saveMetric, getCommits, getReviews } from "../controllers/metrics.controller.js";

const router = express.Router();

router.get("/metrics", getMetrics);
router.post("/metrics", saveMetric);
router.get("/metrics/commits", getCommits);
router.get("/metrics/reviews", getReviews);

export default router;
