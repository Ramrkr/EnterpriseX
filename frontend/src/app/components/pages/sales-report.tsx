import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useNavigate } from "react-router";
import { useSelector } from "react-redux";
import { RootState } from "../../redux/store";
import { useAppData } from "../useAppData";
import { fmt } from "../utility";
import { StatusBar } from "./phone-frame";

export function SalesReportScreen() {
  const [period, setPeriod] = useState<"weekly" | "monthly">("monthly");
  const navigate = useNavigate();
  const { orders } = useAppData();
  const mode = useSelector((s: RootState) => s.mode);
  const traderId = useSelector((s: RootState) => s.trader.traderId);
  const days = period === "weekly" ? 7 : 30;
  const dates = Array.from({ length: days }, (_, i) => {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() - (days - 1 - i));
    return date.toISOString().slice(0, 10);
  });
  const sales = orders.filter(o => o.status === "delivered" && o.mode === mode &&
    (mode === "retail" || o.traderId === traderId) && dates.includes(o.date.slice(0, 10)));
  const revenue = sales.reduce((sum, o) => sum + o.total, 0);
  const trend = dates.map(date => ({ date: date.slice(5), sales: sales
    .filter(o => o.date.slice(0, 10) === date).reduce((sum, o) => sum + o.total, 0) }));
  const categories = new Map<string, number>();
  for (const order of sales) for (const item of order.items) {
    const key = item.product.category;
    categories.set(key, (categories.get(key) || 0) + item.quantity * item.price);
  }
  const kpis = [
    ["Revenue", fmt(revenue)], ["Delivered orders", String(sales.length)],
    ["Average order", fmt(sales.length ? revenue / sales.length : 0)],
    ["Customers", String(new Set(sales.map(o => o.customerId)).size)]
  ];
  return <div className="flex flex-col h-full bg-[#F0F4FF]">
    <div className="bg-[#1B4FD8] text-white"><StatusBar light />
      <div className="flex items-center justify-between px-4 py-3">
        <button onClick={() => navigate("/home")}><ArrowLeft size={18} /></button>
        <h1 className="font-bold">Sales Report</h1>
        <select value={period} onChange={e => setPeriod(e.target.value as typeof period)} className="text-black rounded-lg p-1">
          <option value="weekly">7 days</option><option value="monthly">30 days</option>
        </select>
      </div>
    </div>
    <div className="overflow-y-auto p-4 flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">{kpis.map(([label, value]) =>
        <div key={label} className="bg-white rounded-2xl p-4"><p className="text-xs text-gray-500">{label}</p><p className="font-bold">{value}</p></div>)}</div>
      <div className="bg-white rounded-2xl p-4"><p className="font-bold mb-3">Revenue trend</p>
        <ResponsiveContainer width="100%" height={160}><AreaChart data={trend}>
          <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" tick={{fontSize: 9}} />
          <YAxis tick={{fontSize: 9}} /><Tooltip /><Area dataKey="sales" stroke="#1B4FD8" fill="#b9caf9" />
        </AreaChart></ResponsiveContainer>
      </div>
      <div className="bg-white rounded-2xl p-4"><p className="font-bold mb-3">Revenue by category</p>
        {categories.size === 0 && <p className="text-sm text-gray-500">No delivered orders in this period.</p>}
        {[...categories].sort((a,b) => b[1] - a[1]).map(([name, value]) =>
          <div key={name} className="flex justify-between text-sm py-1"><span>{name}</span><b>{fmt(value)}</b></div>)}
      </div>
    </div>
  </div>;
}
