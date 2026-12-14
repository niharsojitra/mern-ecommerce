import { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import api from "../api/axios";
import { useAuthStore } from "../store/authStore";
import { useCartStore } from "../store/cartStore";
import { formatPrice } from "../utils/format";
import StarRating from "../components/StarRating";
import Reviews from "../components/Reviews";

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const addToCart = useCartStore((s) => s.addToCart);

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeImg, setActiveImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/products/${id}`)
      .then((r) => setProduct(r.data))
      .catch((e) => setError(e.response?.data?.message || "Product not found"))
      .finally(() => setLoading(false));
  }, [id]);

  const refreshRating = () =>
    api
      .get(`/products/${id}`)
      .then((r) => setProduct(r.data))
      .catch(() => {});

  if (loading) return <p className="text-gray-500">Loading...</p>;
  if (error) return <p className="text-red-600">{error}</p>;

  const {
    name,
    description,
    price,
    discountPrice,
    images,
    stock,
    category,
    brand,
    ratingAvg,
    numReviews,
  } = product;
  const hasDiscount = discountPrice && discountPrice < price;
  const finalPrice = hasDiscount ? discountPrice : price;

  const handleAdd = async () => {
    if (!user) return navigate("/login", { state: { from: location } });
    setBusy(true);
    setMessage({ type: "", text: "" });
    try {
      await addToCart(product._id, qty);
      setMessage({ type: "ok", text: "Added to cart" });
    } catch (err) {
      setMessage({
        type: "err",
        text: err.response?.data?.message || "Could not add to cart",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="grid md:grid-cols-2 gap-8">
      <div>
        <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden border">
          {images?.[activeImg] && (
            <img
              src={images[activeImg].url}
              alt={name}
              className="w-full h-full object-cover"
            />
          )}
        </div>
        {images?.length > 1 && (
          <div className="flex gap-2 mt-3">
            {images.map((img, i) => (
              <button
                key={img.publicId}
                onClick={() => setActiveImg(i)}
                className={`w-16 h-16 rounded border overflow-hidden ${i === activeImg ? "ring-2 ring-indigo-600" : ""}`}
              >
                <img
                  src={img.url}
                  alt=""
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      <div>
        <p className="text-sm text-gray-500">
          {category}
          {brand && ` · ${brand}`}
        </p>
        <h1 className="text-2xl font-semibold mt-1">
          {name}
          {numReviews > 0 && (
            <div className="flex items-center gap-2 mt-1 text-sm text-gray-600">
              <StarRating value={ratingAvg} size="text-base" /> {ratingAvg} (
              {numReviews})
            </div>
          )}
        </h1>

        <div className="flex items-baseline gap-3 mt-3">
          <span className="text-3xl font-bold">{formatPrice(finalPrice)}</span>
          {hasDiscount && (
            <span className="text-gray-400 line-through">
              {formatPrice(price)}
            </span>
          )}
        </div>

        <p className="mt-4 text-gray-700 whitespace-pre-line">{description}</p>

        <p
          className={`mt-4 text-sm font-medium ${stock > 0 ? "text-green-600" : "text-red-600"}`}
        >
          {stock > 0 ? `In stock (${stock} available)` : "Out of stock"}
        </p>

        {stock > 0 && (
          <div className="flex items-center gap-4 mt-5">
            <div className="flex items-center border rounded bg-white">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3 py-2 hover:bg-gray-100"
              >
                −
              </button>
              <span className="px-4">{qty}</span>
              <button
                onClick={() => setQty((q) => Math.min(stock, q + 1))}
                className="px-3 py-2 hover:bg-gray-100"
              >
                +
              </button>
            </div>
            <button
              onClick={handleAdd}
              disabled={busy}
              className="bg-indigo-600 text-white px-6 py-2.5 rounded hover:bg-indigo-700 disabled:opacity-60"
            >
              {busy ? "Adding..." : "Add to cart"}
            </button>
          </div>
        )}

        {message.text && (
          <p
            className={`mt-3 text-sm ${message.type === "ok" ? "text-green-600" : "text-red-600"}`}
          >
            {message.text}
          </p>
        )}
      </div>
    </div>
    <Reviews productId={product._id} onChanged={refreshRating} />
    </div>
  );
}
