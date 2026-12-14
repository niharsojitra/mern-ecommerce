import { Router } from "express";
import { getStats, getAllOrders, updateOrderStatus } from "../controllers/adminController.js";
import { protect, adminOnly } from "../middleware-1/auth.js";

const router = Router();
router.use(protect, adminOnly);

router.get("/stats", getStats);
router.get("/orders", getAllOrders);
router.put("/orders/:id/status", updateOrderStatus);

export default router;