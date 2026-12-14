import { Router } from "express";
import {
  createProduct,
  deleteProduct,
  getCategories,
  getProduct,
  getProducts,
  updateProduct,
  deleteProductImage
} from "../controllers/productController.js";
import { protect, adminOnly } from "../middleware-1/auth.js"
import { upload } from "../middleware-1/upload.js"


const router = Router();

router.get("/", getProducts)
router.get("/categories", getCategories)
router.get("/:id", getProduct)

router.post("/", protect, adminOnly, upload.array("images", 5), createProduct)
router.put("/:id", protect, adminOnly, upload.array("images", 5), updateProduct)
router.delete("/:id", protect, adminOnly, deleteProduct)
router.delete("/:id/images", protect, adminOnly, deleteProductImage);

export default router;
