import Cart from "../models/Cart.js";
import Product from "../models/Product.js";

const POPULATE = { path: "items.product", select: "name price discountPrice images stock" };

const unitPriceOf = (p) =>
  p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price;

// Shape the response and calculate totals on the server
const formatCart = (cart) => {
  const items = cart.items
    .filter((i) => i.product) // skip products deleted by admin
    .map((i) => {
      const unitPrice = unitPriceOf(i.product);
      return { product: i.product, qty: i.qty, unitPrice, lineTotal: unitPrice * i.qty };
    });
  return {
    items,
    totalItems: items.reduce((s, i) => s + i.qty, 0),
    totalPrice: items.reduce((s, i) => s + i.lineTotal, 0),
  };
};

const getOrCreateCart = async (userId) =>
  (await Cart.findOne({ user: userId })) || new Cart({ user: userId, items: [] });

const respond = async (cart, res) => {
  await cart.populate(POPULATE);
  res.json(formatCart(cart));
};

const fail = (res, status, message) => {
  res.status(status);
  throw new Error(message);
};

// GET /api/cart
export const getCart = async (req, res, next) => {
  try {
    const cart = await getOrCreateCart(req.user._id);
    await respond(cart, res);
  } catch (err) {
    next(err);
  }
};

// POST /api/cart/items   { productId, qty }
export const addToCart = async (req, res, next) => {
  try {
    const { productId, qty = 1 } = req.body;
    const quantity = Number(qty);
    if (!productId || !Number.isInteger(quantity) || quantity < 1) {
      fail(res, 400, "Valid productId and qty are required");
    }

    const product = await Product.findById(productId);
    if (!product) fail(res, 404, "Product not found");
    if (product.stock < 1) fail(res, 400, "Product is out of stock");

    const cart = await getOrCreateCart(req.user._id);
    const existing = cart.items.find((i) => i.product.toString() === productId);
    const newQty = (existing?.qty || 0) + quantity;

    if (newQty > product.stock) {
      fail(res, 400, `Only ${product.stock} available in stock`);
    }

    if (existing) existing.qty = newQty;
    else cart.items.push({ product: product._id, qty: quantity });

    await cart.save();
    await respond(cart, res);
  } catch (err) {
    next(err);
  }
};

// PUT /api/cart/items/:productId   { qty }
export const updateCartItem = async (req, res, next) => {
  try {
    const quantity = Number(req.body.qty);
    if (!Number.isInteger(quantity) || quantity < 1) {
      fail(res, 400, "qty must be a whole number of at least 1");
    }

    const product = await Product.findById(req.params.productId);
    if (!product) fail(res, 404, "Product not found");
    if (quantity > product.stock) fail(res, 400, `Only ${product.stock} available in stock`);

    const cart = await getOrCreateCart(req.user._id);
    const item = cart.items.find((i) => i.product.toString() === req.params.productId);
    if (!item) fail(res, 404, "Item not in cart");

    item.qty = quantity;
    await cart.save();
    await respond(cart, res);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/cart/items/:productId
export const removeCartItem = async (req, res, next) => {
  try {
    const cart = await getOrCreateCart(req.user._id);
    cart.items = cart.items.filter((i) => i.product.toString() !== req.params.productId);
    await cart.save();
    await respond(cart, res);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/cart  (we'll also use this after a successful order)
export const clearCart = async (req, res, next) => {
  try {
    const cart = await getOrCreateCart(req.user._id);
    cart.items = [];
    await cart.save();
    await respond(cart, res);
  } catch (err) {
    next(err);
  }
};