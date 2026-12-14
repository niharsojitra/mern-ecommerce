import mongoose from "mongoose";
import Review from "../models/Review.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";

const fail = (res, status, message) => {
  res.status(status);
  throw new Error(message);
};

const getProductId = (req, res) => {
  const { productId } = req.params;
  if (!mongoose.isObjectIdOrHexString(productId)) fail(res, 400, "Invalid product id");
  return productId;
};

// Verified buyer: has a paid, non-cancelled order containing this product
const hasPurchased = (userId, productId) =>
  Order.exists({
    user: userId,
    paymentStatus: "paid",
    orderStatus: { $in: ["placed", "shipped", "delivered"] },
    "items.product": productId,
  });

// Keep the average and count on the product in sync
const updateRating = async (productId) => {
  const [r] = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(productId) } },
    { $group: { _id: "$product", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  await Product.updateOne(
    { _id: productId },
    { ratingAvg: r ? Math.round(r.avg * 10) / 10 : 0, numReviews: r?.count || 0 }
  );
};

// GET /api/products/:productId/reviews?page=&limit=
export const getReviews = async (req, res, next) => {
  try {
    const productId = getProductId(req, res);
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 5, 20);

    const [reviews, total] = await Promise.all([
      Review.find({ product: productId })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("user", "name"), // public name only, never the email
      Review.countDocuments({ product: productId }),
    ]);

    res.json({ reviews, page, pages: Math.ceil(total / limit), total });
  } catch (err) {
    next(err);
  }
};

// GET /api/products/:productId/reviews/me  (is this user allowed to review? did they already?)
export const getMyReview = async (req, res, next) => {
  try {
    const productId = getProductId(req, res);
    const [purchased, review] = await Promise.all([
      hasPurchased(req.user._id, productId),
      Review.findOne({ user: req.user._id, product: productId }),
    ]);
    res.json({ purchased: Boolean(purchased), review });
  } catch (err) {
    next(err);
  }
};

// POST /api/products/:productId/reviews   { rating, comment }  (creates or updates your review)
export const saveReview = async (req, res, next) => {
  try {
    const productId = getProductId(req, res);

    if (!(await Product.exists({ _id: productId }))) fail(res, 404, "Product not found");
    if (!(await hasPurchased(req.user._id, productId))) {
      fail(res, 403, "Only customers who bought this product can review it");
    }

    const { rating, comment } = req.body;
    const review = await Review.findOneAndUpdate(
      { user: req.user._id, product: productId },
      { $set: { rating, comment } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    await updateRating(productId);
    res.status(201).json(review);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/products/:productId/reviews/:reviewId  (owner or admin)
export const deleteReview = async (req, res, next) => {
  try {
    const productId = getProductId(req, res);
    const review = await Review.findOne({ _id: req.params.reviewId, product: productId });
    if (!review) fail(res, 404, "Review not found");

    const isOwner = review.user.equals(req.user._id);
    if (!isOwner && req.user.role !== "admin") fail(res, 403, "Not allowed");

    await review.deleteOne();
    await updateRating(productId);
    res.json({ message: "Review deleted" });
  } catch (err) {
    next(err);
  }
};