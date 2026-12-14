import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import Pagination from "../../components/Pagination";
import { formatPrice } from "../../utils/format";

export default function AdminProducts() {
  const [data, setData] = useState({ products: [], pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [keywordInput, setKeywordInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    api
      .get("/products", { params: { page, keyword, limit: 10 } })
      .then((r) => setData(r.data))
      .catch((e) => setError(e.response?.data?.message || "Could not load products"))
      .finally(() => setLoading(false));
  }, [page, keyword]);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (p) => {
    if (!window.confirm(`Delete "${p.name}" and its images? This cannot be undone.`)) return;
    setError("");
    try {
      await api.delete(`/products/${p._id}`);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete product");
    }
  };

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
        <h1 className="text-2xl font-semibold">Products ({data.total})</h1>
        <Link to="/admin/products/new" className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700">
          + Add product
        </Link>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); setPage(1); setKeyword(keywordInput); }}
        className="flex gap-2 mb-4"
      >
        <input
          value={keywordInput}
          onChange={(e) => setKeywordInput(e.target.value)}
          placeholder="Search by name..."
          className="flex-1 border rounded px-3 py-2 bg-white"
        />
        <button className="border px-4 rounded bg-white hover:bg-gray-100">Search</button>
      </form>

      {error && <p className="text-red-600 text-sm mb-3">{error}</p>}

      <div className="bg-white border rounded-lg overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-500">
            <tr>
              <th className="p-3">Product</th>
              <th className="p-3">Category</th>
              <th className="p-3">Price</th>
              <th className="p-3">Stock</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan={5} className="p-4 text-gray-500">Loading...</td></tr>
            ) : data.products.length === 0 ? (
              <tr><td colSpan={5} className="p-4 text-gray-500">No products found.</td></tr>
            ) : (
              data.products.map((p) => (
                <tr key={p._id}>
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gray-100 rounded overflow-hidden shrink-0">
                        {p.images?.[0] && <img src={p.images[0].url} alt="" className="w-full h-full object-cover" />}
                      </div>
                      <span className="font-medium line-clamp-1">{p.name}</span>
                    </div>
                  </td>
                  <td className="p-3">{p.category}</td>
                  <td className="p-3">{formatPrice(p.discountPrice || p.price)}</td>
                  <td className={`p-3 ${p.stock <= 5 ? "text-red-600 font-medium" : ""}`}>{p.stock}</td>
                  <td className="p-3 text-right whitespace-nowrap">
                    <Link to={`/admin/products/${p._id}/edit`} className="text-indigo-600 hover:underline mr-3">Edit</Link>
                    <button onClick={() => handleDelete(p)} className="text-red-600 hover:underline">Delete</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} pages={data.pages} onChange={setPage} />
    </div>
  );
}