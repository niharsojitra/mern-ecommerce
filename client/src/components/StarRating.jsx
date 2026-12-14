// Display only by default. Pass onChange to make it clickable.
export default function StarRating({ value = 0, onChange, size = "text-lg" }) {
  return (
    <span className={`inline-flex ${size}`} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const star = (
          <span className={n <= Math.round(value) ? "text-amber-500" : "text-gray-300"}>★</span>
        );
        return onChange ? (
          <button type="button" key={n} onClick={() => onChange(n)} aria-label={`${n} stars`} className="px-0.5">
            {star}
          </button>
        ) : (
          <span key={n}>{star}</span>
        );
      })}
    </span>
  );
}