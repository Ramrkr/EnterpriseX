import { useState } from "react";
import { ArrowLeft, Edit, Package } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router";
import { useProducts, useUpdateProduct } from "../../api/products";
import { useTraders } from "../../api/traders";
import { Product } from "../models";
import { Metric } from "../types";
import { fmt } from "../utility";
import { StatusBar } from "./phone-frame";
import { METRIC_OPTIONS } from "./add-product";

export function ProductDetailsScreen() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { data: products = [], isLoading, isError } = useProducts();
  const { data: traders = [] } = useTraders();
  const product = products.find(p => p.id === id);
  const back = () => navigate("/view-inventory", { state: location.state?.inventory });
  return <div className="flex flex-col h-full bg-[#F0F4FF]">
    <StatusBar />
    <header className="flex items-center gap-3 px-4 py-3 bg-white">
      <button aria-label="Back to inventory" onClick={back} className="p-2 rounded-xl bg-gray-100"><ArrowLeft size={18} /></button>
      <h1 className="font-bold flex-1">Product Details</h1>
      {product && <button onClick={() => navigate(`/edit-product/${encodeURIComponent(product.id)}`, { state: location.state })} className="flex items-center gap-1 text-[#1B4FD8] font-semibold"><Edit size={16} /> Edit</button>}
    </header>
    <main className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
      {!product ? <p>{isLoading ? "Loading product…" : isError ? "Could not load product." : "Product not found."}</p> : <>
        <div className="bg-[#1B4FD8] rounded-2xl p-5 text-white"><Package size={28} /><h2 className="text-xl font-bold mt-2">{product.name}</h2><p className="text-sm">SKU {product.sku}</p></div>
        {[
          ["Trader", product.traderId ? traders.find(t => t.id === product.traderId)?.name || product.traderId : "Retail"],
          ["Company", product.company], ["Category", product.category], ["Description", product.description || "—"],
          ["Unit", product.metric], ["Units per box", product.unitsPerBox ?? "—"],
          ["Landing price", fmt(product.landingPrice)], ["MRP", fmt(product.mrp)], ["Stock", product.stock]
        ].map(([label, value]) => <div key={label} className="bg-white rounded-xl px-4 py-3"><p className="text-xs text-gray-500">{label}</p><p className="font-semibold break-words">{value}</p></div>)}
      </>}
    </main>
  </div>;
}

export function EditProductScreen() {
  const { id } = useParams();
  const { data: products = [], isLoading, isError } = useProducts();
  const product = products.find(p => p.id === id);
  const location = useLocation();
  const navigate = useNavigate();
  const back = () => navigate("/view-inventory", { state: location.state?.inventory });
  if (!product) return <div className="p-4"><p>{isLoading ? "Loading product…" : isError ? "Could not load product." : "Product not found."}</p><button onClick={back}>Back to inventory</button></div>;
  return <ProductEditor key={product.id} product={product} onBack={back} />;
}

function ProductEditor({ product, onBack }: { product: Product; onBack: () => void }) {
  const update = useUpdateProduct();
  const { data: traders = [] } = useTraders();
  const [form, setForm] = useState(product);
  const [error, setError] = useState("");
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (![form.name, form.sku, form.company, form.category].every(v => v.trim()) ||
        !Number.isFinite(form.landingPrice) || form.landingPrice < 0 ||
        !Number.isFinite(form.mrp) || form.mrp < 0 ||
        (form.metric === "box" && (!Number.isSafeInteger(form.unitsPerBox) || Number(form.unitsPerBox) <= 0))) {
      setError("Complete the required fields and enter valid prices and units."); return;
    }
    setError("");
    try { await update.mutateAsync({ id: product.id, product: form }); onBack(); }
    catch { setError("Could not save product. Please try again."); }
  }
  return <div className="flex flex-col h-full bg-[#F0F4FF]">
    <header className="flex items-center gap-3 px-4 py-3 bg-white">
      <button aria-label="Back to inventory" onClick={onBack} className="p-2 rounded-xl bg-gray-100"><ArrowLeft size={18} /></button>
      <h1 className="font-bold">Edit Product</h1>
    </header>
    <main className="flex-1 min-h-0 overflow-y-auto p-4">
      <form onSubmit={save} className="space-y-4">
        <label className="block text-sm font-semibold">Trader
          <select value={form.traderId || ""} onChange={e => setForm(p => ({ ...p, traderId: e.target.value || null }))} className="block w-full border rounded-xl p-3 bg-white">
            <option value="">Retail</option>{traders.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
        {(["name", "sku", "company", "category", "description"] as const).map(key =>
          <label key={key} className="block text-sm font-semibold capitalize">{key}
            <input required={key !== "description"} value={form[key]} onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))} className="block w-full border rounded-xl p-3 bg-white" />
          </label>)}
        <label className="block text-sm font-semibold">Unit
          <select value={form.metric} onChange={e => setForm(p => ({ ...p, metric: e.target.value as Metric }))} className="block w-full border rounded-xl p-3 bg-white">
            {METRIC_OPTIONS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        </label>
        {form.metric === "box" && <label className="block text-sm font-semibold">Units per box
          <input type="number" min="1" step="1" required value={form.unitsPerBox ?? ""} onChange={e => setForm(p => ({ ...p, unitsPerBox: Number(e.target.value) }))} className="block w-full border rounded-xl p-3 bg-white" />
        </label>}
        {(["landingPrice", "mrp"] as const).map(key => <label key={key} className="block text-sm font-semibold">{key === "mrp" ? "MRP" : "Landing price"} (INR)
          <input type="number" min="0" step="0.01" required value={form[key]} onChange={e => setForm(p => ({ ...p, [key]: Number(e.target.value) }))} className="block w-full border rounded-xl p-3 bg-white" />
        </label>)}
        <p className="text-sm text-gray-600">Current stock {form.stock} · Use Restock Goods to add stock.</p>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button disabled={update.isPending} className="w-full bg-[#1B4FD8] text-white rounded-xl py-3 font-bold">Save Changes</button>
      </form>
    </main>
  </div>;
}
