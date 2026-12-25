import { useState } from "react";
import { ArrowLeft, Building2, Edit, Eye, MoreVertical, Plus, Search, Trash2, Truck } from "lucide-react";
import { useNavigate, useParams } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import { useDeleteTrader, useTraders, useUpdateTrader } from "../../api/traders";
import { setSelectedTrader, setTraderId } from "../../redux/slices/traderSlice";
import { RootState } from "../../redux/store";
import { Trader } from "../models";
import { StatusBar } from "./phone-frame";
import { useConfirm } from "../feedback";

export function ManageTradersScreen() {
  const navigate = useNavigate();
  const { data: traders = [], isLoading, isError, refetch } = useTraders();
  const remove = useDeleteTrader();
  const confirm = useConfirm();
  const dispatch = useDispatch();
  const selectedId = useSelector((s: RootState) => s.trader.traderId);
  const [search, setSearch] = useState("");
  const [menu, setMenu] = useState<string | null>(null);
  const filtered = traders.filter(t => `${t.name} ${t.company}`.toLowerCase().includes(search.toLowerCase()));
  async function deleteTrader(trader: Trader) {
    setMenu(null);
    if (!await confirm({ title: "Delete trader?", message: `Delete ${trader.name}? This cannot be undone.` })) return;
    try {
      await remove.mutateAsync(trader.id);
      if (selectedId === trader.id) {
        dispatch(setTraderId(""));
        dispatch(setSelectedTrader(null));
      }
    } catch { /* The snackbar displays the error. */ }
  }
  return <div className="flex flex-col h-full min-h-0 bg-[#F0F4FF]">
    <StatusBar />
    <header className="flex items-center gap-3 px-4 py-3 bg-white border-b border-gray-100">
      <button aria-label="Back to business selection" onClick={() => navigate("/business-select")} className="p-3 rounded-xl bg-gray-100"><ArrowLeft size={17} /></button>
      <h1 className="flex-1 font-bold text-lg">Traders</h1>
      <button aria-label="Add trader" onClick={() => navigate("/add-trader")} className="p-3 rounded-xl bg-[#1B4FD8] text-white"><Plus size={18} /></button>
    </header>
    <div className="px-4 py-3 bg-white">
      <label className="flex items-center gap-2 bg-gray-50 border rounded-xl px-3">
        <Search size={16} className="text-gray-400" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name or company" className="w-full min-w-0 py-3 bg-transparent outline-none" />
      </label>
    </div>
    <main className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3" onClick={() => setMenu(null)}>
      <p className="text-xs font-bold uppercase tracking-wide text-gray-500">{filtered.length} traders</p>
      {isLoading && <p>Loading traders…</p>}
      {isError && <p className="text-red-600">Could not load traders. <button onClick={() => refetch()} className="underline">Retry</button></p>}
      {!isLoading && !isError && !filtered.length && <p className="text-gray-500">No traders found.</p>}
      {filtered.map(t => <article key={t.id} className="bg-white rounded-2xl p-4 shadow-sm relative" onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-blue-50 text-[#1B4FD8]"><Truck size={20} /></div>
          <button onClick={() => navigate(`/view-trader/${encodeURIComponent(t.id)}`)} className="flex-1 min-w-0 text-left">
            <p className="font-bold break-words">{t.name}</p><p className="text-sm text-gray-500 break-words">{t.company}</p>
          </button>
          <button aria-label={`Actions for ${t.name}`} aria-expanded={menu === t.id} onClick={() => setMenu(menu === t.id ? null : t.id)} className="p-2 text-gray-500"><MoreVertical size={18} /></button>
        </div>
        {menu === t.id && <div className="absolute right-4 top-12 bg-white border border-gray-100 rounded-2xl shadow-2xl z-30 overflow-hidden w-40">
          <button onClick={() => navigate(`/view-trader/${encodeURIComponent(t.id)}`)} className="w-full flex items-center gap-3 px-4 py-3 text-sm border-b border-gray-100 font-medium text-gray-700"><Eye size={13} /> View Details</button>
          <button onClick={() => navigate(`/edit-trader/${encodeURIComponent(t.id)}`)} className="w-full flex items-center gap-3 px-4 py-3 text-sm border-b border-gray-100 font-medium text-gray-700"><Edit size={13} /> Edit</button>
          <button disabled={remove.isPending} onClick={() => deleteTrader(t)} className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-red-500"><Trash2 size={13} /> Delete</button>
        </div>}
      </article>)}
    </main>
  </div>;
}

export function ViewTraderScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: traders = [], isLoading, isError } = useTraders();
  const trader = traders.find(t => t.id === id);
  return <div className="flex flex-col h-full bg-[#F0F4FF]">
    <header className="flex items-center gap-3 px-4 py-3 bg-white">
      <button aria-label="Back to traders" onClick={() => navigate("/manage-traders")} className="p-3 rounded-xl bg-gray-100"><ArrowLeft size={17} /></button>
      <h1 className="flex-1 font-bold">Trader Details</h1>
      {trader && <button onClick={() => navigate(`/edit-trader/${encodeURIComponent(trader.id)}`)} className="flex items-center gap-1 text-[#1B4FD8] font-semibold"><Edit size={16} /> Edit</button>}
    </header>
    <main className="p-4 space-y-3 overflow-y-auto">
      {!trader ? <p>{isLoading ? "Loading trader…" : isError ? "Could not load trader." : "Trader not found."}</p> : <>
        <div className="bg-[#1B4FD8] rounded-2xl p-5 text-white"><Truck size={26} /><h2 className="text-xl font-bold mt-2">{trader.name}</h2></div>
        <div className="bg-white rounded-2xl p-4 flex items-center gap-3"><Building2 size={20} className="text-[#1B4FD8]" /><div><p className="text-xs text-gray-500">Company</p><p className="font-semibold">{trader.company}</p></div></div>
      </>}
    </main>
  </div>;
}

export function EditTraderScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: traders = [], isLoading, isError } = useTraders();
  const trader = traders.find(t => t.id === id);
  if (!trader) return <div className="p-4"><p>{isLoading ? "Loading trader…" : isError ? "Could not load trader." : "Trader not found."}</p><button onClick={() => navigate("/manage-traders")}>Back to traders</button></div>;
  return <TraderEditor key={trader.id} trader={trader} />;
}

function TraderEditor({ trader }: { trader: Trader }) {
  const navigate = useNavigate();
  const update = useUpdateTrader();
  const dispatch = useDispatch();
  const selectedId = useSelector((s: RootState) => s.trader.traderId);
  const [name, setName] = useState(trader.name);
  const [company, setCompany] = useState(trader.company);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !company.trim()) return;
    try {
      const saved = await update.mutateAsync({ id: trader.id, trader: { ...trader, name: name.trim(), company: company.trim() } });
      if (selectedId === trader.id) dispatch(setSelectedTrader(saved));
      navigate("/manage-traders", { replace: true });
    } catch { /* Keep the form open. */ }
  }
  return <div className="flex flex-col h-full bg-[#F0F4FF]">
    <header className="flex items-center gap-3 px-4 py-3 bg-white">
      <button aria-label="Back to traders" onClick={() => navigate("/manage-traders")} className="p-3 rounded-xl bg-gray-100"><ArrowLeft size={17} /></button>
      <h1 className="font-bold">Edit Trader</h1>
    </header>
    <main className="p-4 overflow-y-auto">
      <form onSubmit={save} className="bg-white rounded-2xl p-5 space-y-4 max-w-xl mx-auto">
        <label className="block font-semibold text-sm">Trader name<input required value={name} onChange={e => setName(e.target.value)} className="block w-full border rounded-xl p-3 mt-1" /></label>
        <label className="block font-semibold text-sm">Company<input required value={company} onChange={e => setCompany(e.target.value)} className="block w-full border rounded-xl p-3 mt-1" /></label>
        <button disabled={update.isPending || !name.trim() || !company.trim()} className="w-full bg-[#1B4FD8] text-white rounded-xl py-3 font-bold disabled:opacity-50">Save Changes</button>
      </form>
    </main>
  </div>;
}
