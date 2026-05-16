import express from "express";
import { reviewCommit, reviewCode, getStatus } from "../controllers/review.controller.js";

const router = express.Router();

router.get("/review/status", getStatus);        // GET  /api/review/status
router.post("/review", reviewCommit);           // POST /api/review  (commit with files)
router.post("/review/snippet", reviewCode);     // POST /api/review/snippet (paste review)

export default router;
