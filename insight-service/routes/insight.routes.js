import express from "express";
import { getInsights, getServiceHealth } from "../controllers/insight.controller.js";

const router = express.Router();

router.get("/insights", getInsights);
router.get("/insights/health", getServiceHealth);

export default router;
