import { ArrowLeft, ClipboardList, FileText, Package, TrendingUp, User } from "lucide-react";
import { StatusBar } from "./phone-frame";
import { useNavigate } from "react-router";
import { useSelector } from "react-redux";
import { RootState } from "../../redux/store";
import { useAppData } from "../useAppData";
import { fmt } from "../utility";

export function ProfileDashboardScreen() {
  const navigate = useNavigate();
  const { orders, traders } = useAppData();
  const mode = useSelector((s: RootState) => s.mode);
  const traderId = useSelector((s: RootState) => s.trader.traderId);
  const trader = traders.find(t => t.id === traderId);
  const scoped = orders.filter(o => o.mode === mode && (mode === "retail" || o.traderId === traderId));
  const delivered = scoped.filter(o => o.status === "delivered");
  const now = new Date();
  const month = now.toISOString().slice(0, 7);
  const stats = [
    { label: "Active orders", value: String(scoped.filter(o => o.status !== "delivered").length), icon: <ClipboardList size={19} /> },
    { label: "Total orders", value: String(scoped.length), icon: <Package size={19} /> },
    { label: "Delivered revenue", value: fmt(delivered.reduce((n,o) => n + o.total, 0)), icon: <FileText size={19} /> },
    { label: "Monthly revenue", value: fmt(delivered.filter(o => o.date.startsWith(month)).reduce((n,o) => n + o.total, 0)), icon: <TrendingUp size={19} /> }
  ];
  return <div className="flex flex-col h-full bg-[#F0F4FF]">
    <div className="bg-[#1B4FD8] text-white">
      <StatusBar light />
      <div className="flex items-center gap-3 px-4 py-3">
        <button onClick={() => navigate(mode === "wholesale" && traderId ? `/home/${traderId}` : "/home")}><ArrowLeft size={18} /></button>
        <h1 className="font-bold">Profile Dashboard</h1>
      </div>
      <div className="flex flex-col items-center pb-5 gap-2"><User size={30} />
        <p className="font-bold">{mode === "retail" ? "Retail Store" : trader?.name || "Trader"}</p>
        <p className="text-sm">{mode === "retail" ? "Retail" : trader?.company}</p>
      </div>
    </div>
    <div className="grid grid-cols-2 gap-3 p-4">{stats.map(s =>
      <div key={s.label} className="bg-white rounded-2xl p-4">
        <span className="text-[#1B4FD8]">{s.icon}</span>
        <p className="text-xs text-gray-500">{s.label}</p><p className="font-bold">{s.value}</p>
      </div>)}</div>
  </div>;
}
