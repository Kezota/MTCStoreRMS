import { Router } from "express";
import { getAuditLogs } from "../controllers/AuditController";
import { protect, restrictTo } from "../middleware/authMiddleware";

const router = Router();

// Get the history of edits and deletes (ADMIN only)
router.get("/", protect, restrictTo("ADMIN"), getAuditLogs);

export default router;
