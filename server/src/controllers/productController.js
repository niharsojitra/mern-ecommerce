import slugify from "slugify";
import crypto from "crypto";
import Product from "../models/Product.js";
import cloudinary from "../config/cloudinary.js";
import Review from "../models/Review.js";

// Upload one in-memory file to Cloudinary
const uploadToCloudinary = (file) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "ecommerce claude/products" },
      (err, result) => {
        if (err) {
          reject(err);
        } else {
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
          });
        }
      },
    );

    stream.end(file.buffer);
  });
};

// Generate unique product slug
const makeSlug = (name) => {
  return `${slugify(name, {
    lower: true,
    strict: true,
  })}-${crypto.randomBytes(3).toString("hex")}`;
};

// Escape special regex characters
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/products
const getProducts = async (req, res, next) => {
  try {
    const str = (v) => (typeof v === "string" ? v : undefined);
    const keyword = str(req.query.keyword);
    const category = str(req.query.category);
    const brand = str(req.query.brand);
    const minPrice = str(req.query.minPrice);
    const maxPrice = str(req.query.maxPrice);
    const sort = str(req.query.sort);

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);

    const limit = Math.max(
      1,
      Math.min(parseInt(req.query.limit, 10) || 12, 50),
    );

    const filter = {};

    if (keyword) {
      filter.name = {
        $regex: escapeRegex(keyword),
        $options: "i",
      };
    }

    if (category) filter.category = category;
    if (brand) filter.brand = brand;

    if (minPrice || maxPrice) {
      filter.price = {};

      if (minPrice) {
        filter.price.$gte = Number(minPrice);
      }

      if (maxPrice) {
        filter.price.$lte = Number(maxPrice);
      }
    }

    const sortMap = {
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      rating: { ratingAvg: -1 },
      newest: { createdAt: -1 },
    };

    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort(sortMap[sort] || sortMap.newest)
        .skip((page - 1) * limit)
        .limit(limit),

      Product.countDocuments(filter),
    ]);

    res.json({
      products,
      page,
      pages: Math.ceil(total / limit),
      total,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/products/categories
const getCategories = async (req, res, next) => {
  try {
    const categories = await Product.distinct("category");
    res.json(categories);
  } catch (error) {
    next(error);
  }
};

// GET /api/products/:id
const getProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      res.status(404);
      throw new Error("Product not found");
    }

    res.json(product);
  } catch (error) {
    next(error);
  }
};

// POST /api/products
const createProduct = async (req, res, next) => {
  try {
    const { name, description, price, discountPrice, category, brand, stock } =
      req.body;

    if (!name || !description || !price || !category) {
      res.status(400);
      throw new Error("name, description, price and category are required");
    }

    const images = await Promise.all((req.files || []).map(uploadToCloudinary));

    const product = await Product.create({
      name,
      description,
      price,
      discountPrice,
      category,
      brand,
      stock,
      slug: makeSlug(name),
      images,
    });

    res.status(201).json(product);
  } catch (error) {
    next(error);
  }
};

// PUT /api/products/:id
const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (req.files?.length) {
      if (product.images.length + req.files.length > 5) {
        res.status(400);
        throw new Error("A product can have at most 5 images");
      }
      const newImages = await Promise.all(req.files.map(uploadToCloudinary));
      product.images.push(...newImages);
    }
    if (!product) {
      res.status(404);
      throw new Error("Product not found");
    }

    const fields = [
      "name",
      "description",
      "price",
      "discountPrice",
      "category",
      "brand",
      "stock",
    ];

    fields.forEach((field) => {
      if (req.body[field] !== undefined) {
        product[field] = req.body[field];
      }
    });

    if (req.files?.length) {
      const newImages = await Promise.all(req.files.map(uploadToCloudinary));

      product.images.push(...newImages);
    }

    await product.save();

    res.json(product);
  } catch (error) {
    next(error);
  }
};

// DELETE /api/products/:id
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      res.status(404);
      throw new Error("Product not found");
    }

    await Promise.all(
      product.images.map((img) => cloudinary.uploader.destroy(img.publicId)),
    );
    await Review.deleteMany({ product: product._id });
    await product.deleteOne();

    res.json({
      message: "Product deleted",
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/products/:id/images?publicId=...  (admin)
export const deleteProductImage = async (req, res, next) => {
  try {
    const { publicId } = req.query;
    const product = await Product.findById(req.params.id);
    if (!product) {
      res.status(404);
      throw new Error("Product not found");
    }
    if (!product.images.some((i) => i.publicId === publicId)) {
      res.status(404);
      throw new Error("Image not found");
    }
    await cloudinary.uploader.destroy(publicId);
    product.images = product.images.filter((i) => i.publicId !== publicId);
    await product.save();
    res.json(product);
  } catch (err) {
    next(err);
  }
};

export {
  getProducts,
  getProduct,
  getCategories,
  createProduct,
  updateProduct,
  deleteProduct,
};
