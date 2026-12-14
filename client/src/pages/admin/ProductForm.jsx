import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../../api/axios";

const MAX_IMAGES = 5;
const MAX_SIZE = 2 * 1024 * 1024;
const emptyForm = {
  name: "", description: "", price: "", discountPrice: "", category: "", brand: "", stock: "",
};

export default function ProductForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(emptyForm);
  const [existing, setExisting] = useState([]); // images already on the server
  const [files, setFiles] = useState([]);       // new images to upload
  const [loading, setLoading] = useState(isEdit);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/products/${id}`)
      .then(({ data }) => {
        setForm({
          name: data.name,
          description: data.description,
          price: data.price,
          discountPrice: data.discountPrice ?? "",
          category: data.category,
          brand: data.brand ?? "",
          stock: data.stock,
        });
        setExisting(data.images || []);
      })
      .catch((e) => setError(e.response?.data?.message || "Could not load product"))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  // Preview URLs for new files, cleaned up to avoid memory leaks
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });

  const addFiles = (e) => {
    const picked = Array.from(e.target.files);
    e.target.value = "";
    const next = [...files];
    for (const f of picked) {
      if (!f.type.startsWith("image/")) return setError("Only image files are allowed");
      if (f.size > MAX_SIZE) return setError(`${f.name} is larger than 2 MB`);
      next.push(f);
    }
    if (existing.length + next.length > MAX_IMAGES) {
      return setError(`A product can have at most ${MAX_IMAGES} images`);
    }
    setError("");
    setFiles(next);
  };

  const removeExisting = async (publicId) => {
    if (!window.confirm("Delete this image permanently?")) return;
    try {
      const { data } = await api.delete(`/products/${id}/images`, { params: { publicId } });
      setExisting(data.images);
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete image");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.discountPrice !== "" && Number(form.discountPrice) >= Number(form.price)) {
      return setError("Discount price must be lower than the price");
    }
    if (existing.length + files.length === 0) return setError("Add at least one image");

    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    files.forEach((f) => fd.append("images", f));

    setBusy(true);
    try {
      if (isEdit) await api.put(`/products/${id}`, fd);
      else await api.post("/products", fd);
      navigate("/admin/products");
    } catch (err) {
      setError(err.response?.data?.message || "Could not save product");
      setBusy(false);
    }
  };

  if (loading) return <p className="text-gray-500">Loading...</p>;

  const input = "w-full border rounded px-3 py-2 bg-white";

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold">{isEdit ? "Edit product" : "Add product"}</h1>
        <Link to="/admin/products" className="text-sm text-gray-500 hover:underline">Cancel</Link>
      </div>

      {error && <p className="text-red-600 text-sm">{error}</p>}

      <input required placeholder="Product name" value={form.name} onChange={set("name")} className={input} />
      <textarea
        required rows={4} placeholder="Description" value={form.description}
        onChange={set("description")} className={input}
      />

      <div className="grid grid-cols-2 gap-3">
        <input required type="number" min="0" step="0.01" placeholder="Price (₹)" value={form.price} onChange={set("price")} className={input} />
        <input type="number" min="0" step="0.01" placeholder="Discount price (optional)" value={form.discountPrice} onChange={set("discountPrice")} className={input} />
        <input required placeholder="Category" value={form.category} onChange={set("category")} className={input} />
        <input placeholder="Brand (optional)" value={form.brand} onChange={set("brand")} className={input} />
        <input required type="number" min="0" step="1" placeholder="Stock quantity" value={form.stock} onChange={set("stock")} className={input} />
      </div>

      <div>
        <p className="text-sm font-medium mb-2">Images (max {MAX_IMAGES}, 2 MB each)</p>
        <div className="flex flex-wrap gap-3">
          {existing.map((img) => (
            <div key={img.publicId} className="relative w-24 h-24 border rounded overflow-hidden">
              <img src={img.url} alt="" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => removeExisting(img.publicId)}
                className="absolute top-1 right-1 bg-red-600 text-white text-xs w-5 h-5 rounded-full"
              >×</button>
            </div>
          ))}
          {previews.map((src, i) => (
            <div key={src} className="relative w-24 h-24 border-2 border-dashed border-indigo-400 rounded overflow-hidden">
              <img src={src} alt="" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => setFiles(files.filter((_, idx) => idx !== i))}
                className="absolute top-1 right-1 bg-gray-800 text-white text-xs w-5 h-5 rounded-full"
              >×</button>
            </div>
          ))}
          {existing.length + files.length < MAX_IMAGES && (
            <label className="w-24 h-24 border-2 border-dashed rounded flex items-center justify-center text-gray-400 cursor-pointer hover:bg-gray-100 text-2xl">
              +
              <input type="file" accept="image/*" multiple onChange={addFiles} className="hidden" />
            </label>
          )}
        </div>
        {files.length > 0 && <p className="text-xs text-gray-500 mt-2">Dashed images upload when you save.</p>}
      </div>

      <button
        disabled={busy}
        className="bg-indigo-600 text-white px-6 py-2.5 rounded hover:bg-indigo-700 disabled:opacity-60"
      >
        {busy ? "Saving..." : isEdit ? "Save changes" : "Create product"}
      </button>
    </form>
  );
}