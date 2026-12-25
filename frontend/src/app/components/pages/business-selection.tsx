import { useState } from "react";
import { Archive, ArrowLeft, LogOut, Store, Truck, Users } from "lucide-react";
import { useLocation, useNavigate } from "react-router";
import { useDispatch } from "react-redux";
import { StatusBar } from "./phone-frame";
import { useTraders } from "../../api/traders";
import { setMode } from "../../redux/slices/modeSlice";
import { setSelectedTrader, setTraderId } from "../../redux/slices/traderSlice";
import { Trader } from "../models";
import { useLogout } from "../useLogout";

export function BusinessSelectScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const logout = useLogout();
  const { data: traders = [], isLoading, isError, refetch } = useTraders();
  const [selectedId, setSelectedId] = useState(location.state?.traderId || "");

  function enterWholesale(trader: Trader) {
    dispatch(setMode("wholesale"));
    dispatch(setTraderId(trader.id));
    dispatch(setSelectedTrader(trader));
    navigate(`/home/${trader.id}`);
  }
  function enterRetail() {
    dispatch(setMode("retail"));
    dispatch(setTraderId(""));
    dispatch(setSelectedTrader(null));
    navigate("/home");
  }

  return <div className="flex flex-col h-full min-h-0 bg-[#F0F4FF]">
    <StatusBar />
    <header className="flex items-center gap-3 px-4 py-4 bg-white border-b border-gray-100">
      <button aria-label="Back to login" onClick={logout} className="p-3 rounded-xl bg-gray-100"><ArrowLeft size={18} /></button>
      <div className="flex-1 min-w-0"><h1 className="text-lg font-bold">Select Business</h1><p className="text-xs text-gray-500">Choose how to continue</p></div>
      <button onClick={logout} className="flex items-center gap-1 text-sm font-semibold text-red-600 p-2"><LogOut size={16} /> Logout</button>
    </header>
    <main className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4 content-start">
      <section className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="bg-[#1B4FD8] text-white p-4 flex items-center gap-3"><Truck size={24} /><div><h2 className="font-bold">Wholesale</h2><p className="text-xs text-blue-100">Dealer and distributor management</p></div></div>
        <div className="p-4 space-y-3">
          <label className="block text-sm font-semibold" htmlFor="trader">Trader account</label>
          {isLoading && <p className="text-sm text-gray-500">Loading traders…</p>}
          {isError && <p className="text-sm text-red-600">Could not load traders. <button onClick={() => refetch()} className="underline">Retry</button></p>}
          <select id="trader" value={selectedId} onChange={e => setSelectedId(e.target.value)}
            className="w-full rounded-xl border border-gray-300 bg-white px-3 py-3 text-base">
            <option value="">{traders.length ? "Choose a trader" : "No traders yet"}</option>
            {traders.map(t => <option key={t.id} value={t.id}>{t.name} · {t.company}</option>)}
          </select>
          <button disabled={!traders.some(t => t.id === selectedId)} onClick={() => {
            const trader = traders.find(t => t.id === selectedId);
            if (trader) enterWholesale(trader);
          }} className="w-full py-3 rounded-xl bg-[#1B4FD8] text-white font-bold disabled:opacity-40">Enter Trader Account</button>
          <button onClick={() => navigate("/manage-traders")} className="w-full py-3 rounded-xl border border-[#1B4FD8] text-[#1B4FD8] font-semibold flex items-center justify-center gap-2"><Users size={17} /> Manage Traders</button>
        </div>
      </section>
      <section className="bg-white rounded-2xl border border-gray-100 p-4 space-y-3">
        <div className="flex items-center gap-3"><Store size={24} className="text-amber-600" /><div><h2 className="font-bold">Retail</h2><p className="text-xs text-gray-500">Direct customer sales</p></div></div>
        <button onClick={enterRetail} className="w-full py-3 rounded-xl bg-amber-500 text-white font-bold">Enter Retail Mode</button>
      </section>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:col-span-2 gap-3">
        <button onClick={() => navigate("/manage-customers")} className="bg-white rounded-xl p-4 flex items-center gap-3 font-semibold"><Users size={19} /> Manage Customers</button>
        <button onClick={() => navigate("/manage-inventory", { state: { from: "/business-select" } })} className="bg-white rounded-xl p-4 flex items-center gap-3 font-semibold"><Archive size={19} /> Manage Inventory</button>
      </div>
    </main>
    <footer className="bg-white px-4 py-3 flex justify-center gap-5 text-sm text-[#1B4FD8] font-semibold">
      <button onClick={logout}>Switch account</button>
      <button onClick={() => navigate("/register")}>Register</button>
    </footer>
  </div>;
}
