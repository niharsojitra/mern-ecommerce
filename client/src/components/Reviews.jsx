import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuthStore } from "../store/authStore";
import Pagination from "./Pagination";
import StarRating from "./StarRating";

export default function Reviews({ productId, onChanged }) {
  const user = useAuthStore((s) => s.user);
  const base = `/products/${productId}/reviews`;

  const [data, setData] = useState({ reviews: [], pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [me, setMe] = useState(null); // { purchased, review }
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadList = useCallback(
    () => api.get(base, { params: { page, limit: 5 } }).then((r) => setData(r.data)).catch(() => {}),
    [base, page]
  );

  const loadMe = useCallback(() => {
    if (!user) { setMe(null); return Promise.resolve(); }
    return api
      .get(`${base}/me`)
      .then((r) => {
        setMe(r.data);
        setRating(r.data.review?.rating || 0);
        setComment(r.data.review?.comment || "");
      })
      .catch(() => {});
  }, [base, user]);

  useEffect(() => { loadList(); }, [loadList]);
  useEffect(() => { loadMe(); }, [loadMe]);

  const refresh = async () => {
    if (page === 1) await loadList();
    else setPage(1);
    await loadMe();
    onChanged?.();
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return setError("Please select a star rating");
    setBusy(true);
    setError("");
    try {
      await api.post(base, { rating, comment });
      await refresh();
    } catch (err) {
      setError(err.response?.data?.message || "Could not save review");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (reviewId) => {
    if (!window.confirm("Delete this review?")) return;
    try {
      await api.delete(`${base}/${reviewId}`);
      await refresh();
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete review");
    }
  };

  return (
    <section className="mt-10 border-t pt-6">
      <h2 className="text-xl font-semibold mb-4">Reviews ({data.total})</h2>

      {!user ? (
        <p className="text-sm text-gray-600 mb-4">
          <Link to="/login" className="text-indigo-600 hover:underline">Log in</Link> to write a review.
        </p>
      ) : me && !me.purchased ? (
        <p className="text-sm text-gray-500 mb-4">Only customers who bought this product can review it.</p>
      ) : me ? (
        <form onSubmit={submit} className="bg-white border rounded-lg p-4 mb-6 space-y-3 max-w-xl">
          <p className="text-sm font-medium">{me.review ? "Edit your review" : "Write a review"}</p>
          <StarRating value={rating} onChange={setRating} size="text-2xl" />
          <textarea
            rows={3} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)}
            placeholder="Share your experience (optional)"
            className="w-full border rounded px-3 py-2"
          />
          {error && <p className="text-red-600 text-sm">{error}</p>}
          <button
            disabled={busy}
            className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700 disabled:opacity-60"
          >
            {busy ? "Saving..." : me.review ? "Update review" : "Submit review"}
          </button>
        </form>
      ) : null}

      {data.reviews.length === 0 ? (
        <p className="text-sm text-gray-500">No reviews yet.</p>
      ) : (
        <ul className="space-y-4">
          {data.reviews.map((r) => {
            const canDelete = user && (user.role === "admin" || r.user?._id === user.id);
            return (
              <li key={r._id} className="bg-white border rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <StarRating value={r.rating} size="text-base" />
                    <p className="text-sm font-medium mt-1">{r.user?.name || "Deleted user"}</p>
                  </div>
                  <div className="text-xs text-gray-400 text-right">
                    {new Date(r.createdAt).toLocaleDateString("en-IN")}
                    {canDelete && (
                      <button onClick={() => remove(r._id)} className="block ml-auto text-red-600 hover:underline mt-1">
                        Delete
                      </button>
                    )}
                  </div>
                </div>
                {r.comment && <p className="text-sm text-gray-700 mt-2 whitespace-pre-line">{r.comment}</p>}
              </li>
            );
          })}
        </ul>
      )}

      <Pagination page={page} pages={data.pages} onChange={setPage} />
    </section>
  );
}