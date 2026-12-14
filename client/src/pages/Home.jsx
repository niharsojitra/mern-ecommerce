import { useEffect, useState } from "react";
import api from "../api/axios";
import ProductCard from "../components/ProductCard";

export default function Home() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [keywordInput, setKeywordInput] = useState("");
  const [filters, setFilters] = useState({ keyword: "", category: "", sort: "newest", page: 1 });

  useEffect(() => {
    api.get("/products/categories").then((r) => setCategories(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    setError("");
    api
      .get("/products", { params: { ...filters, limit: 12 } })
      .then((r) => {
        setProducts(r.data.products);
        setPages(r.data.pages);
      })
      .catch((e) => setError(e.response?.data?.message || "Could not load products"))
      .finally(() => setLoading(false));
  }, [filters]);

  const update = (patch) => setFilters((f) => ({ ...f, page: 1, ...patch }));

  return (
    <div>
      <form
        onSubmit={(e) => { e.preventDefault(); update({ keyword: keywordInput }); }}
        className="flex flex-wrap gap-3 mb-6"
      >
        <input
          value={keywordInput} onChange={(e) => setKeywordInput(e.target.value)}
          placeholder="Search products..." className="flex-1 min-w-48 border rounded px-3 py-2 bg-white"
        />
        <select
          value={filters.category} onChange={(e) => update({ category: e.target.value })}
          className="border rounded px-3 py-2 bg-white"
        >
          <option value="">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select
          value={filters.sort} onChange={(e) => update({ sort: e.target.value })}
          className="border rounded px-3 py-2 bg-white"
        >
          <option value="newest">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="rating">Top rated</option>
        </select>
        <button className="bg-indigo-600 text-white px-4 rounded hover:bg-indigo-700">Search</button>
      </form>

      {error && <p className="text-red-600">{error}</p>}
      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : products.length === 0 ? (
        <p className="text-gray-500">No products found.</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      )}

      {pages > 1 && (
        <div className="flex justify-center items-center gap-4 mt-8">
          <button
            disabled={filters.page <= 1}
            onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
            className="px-3 py-1 border rounded bg-white disabled:opacity-40"
          >Prev</button>
          <span className="text-sm">Page {filters.page} of {pages}</span>
          <button
            disabled={filters.page >= pages}
            onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
            className="px-3 py-1 border rounded bg-white disabled:opacity-40"
          >Next</button>
        </div>
      )}
    </div>
  );
}