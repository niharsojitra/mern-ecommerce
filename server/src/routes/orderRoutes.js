import { Router } from "express";
import { createCheckout, verifyPayment, getMyOrders, getOrder } from "../controllers/orderController.js";
import { protect } from "../middleware-1/auth.js";

const router = Router();
router.use(protect);

router.post("/checkout", createCheckout);
router.post("/verify", verifyPayment);
router.get("/mine", getMyOrders); // must be above "/:id"
router.get("/:id", getOrder);

export default router;