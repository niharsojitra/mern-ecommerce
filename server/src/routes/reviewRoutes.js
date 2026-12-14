import { Router } from "express";
import { getReviews, getMyReview, saveReview, deleteReview } from "../controllers/reviewController.js";
import { protect } from "../middleware-1/auth.js";
import { validate } from "../middleware-1/validate.js";
import { reviewSchema } from "../validators/schemas.js";

const router = Router({ mergeParams: true }); // gives access to :productId

router.get("/", getReviews);
router.get("/me", protect, getMyReview);
router.post("/", protect, validate(reviewSchema), saveReview);
router.delete("/:reviewId", protect, deleteReview);

export default router;