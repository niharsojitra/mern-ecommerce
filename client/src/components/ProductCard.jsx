import { Link } from "react-router-dom";

export default function ProductCard({ product }) {
  const { _id, name, price, discountPrice, images, category, ratingAvg, numReviews } = product;
  const hasDiscount = discountPrice && discountPrice < price;

  return (
    <Link
      to={`/product/${_id}`}
      className="bg-white rounded-lg border overflow-hidden hover:shadow-md transition"
    >
      <div className="aspect-square bg-gray-100">
        {images?.[0] && (
          <img src={images[0].url} alt={name} className="w-full h-full object-cover" />
        )}
      </div>
      <div className="p-3">
        <p className="text-xs text-gray-500">{category}</p>
        <h3 className="font-medium truncate">{name}</h3>

        {numReviews > 0 && (
          <p className="text-xs text-amber-500">
            ★ {ratingAvg} <span className="text-gray-400">({numReviews})</span>
          </p>
        )}

        <div className="mt-1 flex items-center gap-2">
          <span className="font-semibold">₹{(hasDiscount ? discountPrice : price).toLocaleString("en-IN")}</span>
          {hasDiscount && (
            <span className="text-sm text-gray-400 line-through">₹{price.toLocaleString("en-IN")}</span>
          )}
        </div>
      </div>
    </Link>
  );
}