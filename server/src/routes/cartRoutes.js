import { Router } from "express";
import {
  getCart, addToCart, updateCartItem, removeCartItem, clearCart,
} from "../controllers/cartController.js";
import { protect } from "../middleware-1/auth.js";

const router = Router();
router.use(protect); // every cart route needs a logged-in user

router.get("/", getCart);
router.delete("/", clearCart);
router.post("/items", addToCart);
router.put("/items/:productId", updateCartItem);
router.delete("/items/:productId", removeCartItem);

export default router;