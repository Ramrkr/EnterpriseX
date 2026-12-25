import { useState } from "react";
import { ArrowLeft, Truck } from "lucide-react";
import { useNavigate } from "react-router";
import { useAddTraders } from "../../api/traders";
import { StatusBar } from "./phone-frame";

export function AddTraderScreen() {
  const navigate = useNavigate();
  const create = useAddTraders();
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !company.trim()) return;
    try {
      const trader = await create.mutateAsync({ name: name.trim(), company: company.trim() });
      navigate("/business-select", { replace: true, state: { traderId: trader.id } });
    } catch { /* Keep the form open for retry. */ }
  }
  return <div className="flex flex-col h-full min-h-0 bg-[#F0F4FF]">
    <StatusBar />
    <header className="flex items-center gap-3 px-4 py-4 bg-white border-b border-gray-100">
      <button aria-label="Back to business selection" onClick={() => navigate("/business-select")} className="p-3 bg-gray-100 rounded-xl"><ArrowLeft size={18} /></button>
      <h1 className="text-lg font-bold">Add Trader Account</h1>
    </header>
    <main className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6">
      <div className="bg-white rounded-2xl p-5 max-w-xl mx-auto">
        <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#1B4FD8] flex items-center justify-center mb-3"><Truck size={24} /></div>
        <h2 className="font-bold text-lg">Trader details</h2>
        <p className="text-sm text-gray-500 mb-5">Create an account for wholesale operations.</p>
        <form onSubmit={save} className="space-y-4">
          <label className="block text-sm font-semibold">Trader name
            <input required value={name} onChange={e => setName(e.target.value)} placeholder="Enter trader name" className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-3 text-base" />
          </label>
          <label className="block text-sm font-semibold">Company
            <input required value={company} onChange={e => setCompany(e.target.value)} placeholder="Enter company name" className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-3 text-base" />
          </label>
          {create.isError && <p className="text-sm text-red-600">Could not save trader. Please try again.</p>}
          <button disabled={create.isPending || !name.trim() || !company.trim()} className="w-full rounded-xl bg-[#1B4FD8] text-white py-3 font-bold disabled:opacity-50">{create.isPending ? "Saving…" : "Save Trader"}</button>
        </form>
      </div>
    </main>
  </div>;
}
