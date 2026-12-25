import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle, Info, X } from "lucide-react";

type Tone = "success" | "error" | "info";
type Notice = { message: string; tone: Tone };
type Confirmation = { title: string; message: string; confirmLabel?: string };
export function notify(message: string, tone: Tone = "info") {
  window.dispatchEvent(new CustomEvent<Notice>("app-notice", { detail: { message, tone } }));
}
export function errorMessage(error: unknown, fallback = "Something went wrong. Please try again.") {
  if (typeof error === "object" && error !== null) {
    const e = error as { response?: { data?: { error?: string; message?: string } }; message?: string };
    if (e.response?.data?.error) return e.response.data.error;
    if (e.response?.data?.message) return e.response.data.message;
    if (e.message) {
      try { return JSON.parse(e.message).error || fallback; } catch { return e.message; }
    }
  }
  return fallback;
}
const ConfirmContext = createContext<(options: Confirmation) => Promise<boolean>>(() => Promise.resolve(false));
export function useConfirm() { return useContext(ConfirmContext); }

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<Notice | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const resolver = useRef<((answer: boolean) => void) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const receive = (event: Event) => {
      setNotice((event as CustomEvent<Notice>).detail);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setNotice(null), 5000);
    };
    window.addEventListener("app-notice", receive);
    return () => {
      window.removeEventListener("app-notice", receive);
      if (timer.current) clearTimeout(timer.current);
      resolver.current?.(false);
    };
  }, []);
  const confirm = useCallback((options: Confirmation) => new Promise<boolean>(resolve => {
    resolver.current?.(false);
    resolver.current = resolve;
    setConfirmation(options);
  }), []);
  function finish(answer: boolean) {
    resolver.current?.(answer);
    resolver.current = null;
    setConfirmation(null);
  }
  useEffect(() => {
    if (!confirmation) return;
    const keydown = (e: KeyboardEvent) => { if (e.key === "Escape") finish(false); };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [confirmation]);
  return <ConfirmContext.Provider value={confirm}>
    {children}
    {notice && <div role={notice.tone === "error" ? "alert" : "status"} className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-[100] w-[calc(100%-2rem)] max-w-md rounded-2xl shadow-xl px-4 py-3 flex items-center gap-3 text-white ${notice.tone === "error" ? "bg-red-700" : notice.tone === "success" ? "bg-emerald-700" : "bg-slate-800"}`}
      style={{ bottom: "max(1rem, env(safe-area-inset-bottom))" }}>
      {notice.tone === "error" ? <AlertTriangle size={20} /> : notice.tone === "success" ? <CheckCircle size={20} /> : <Info size={20} />}
      <span className="flex-1 text-sm font-semibold">{notice.message}</span>
      <button aria-label="Dismiss notification" onClick={() => setNotice(null)}><X size={17} /></button>
    </div>}
    {confirmation && <div className="fixed inset-0 z-[90] bg-black/45 flex items-center justify-center p-4" onClick={() => finish(false)}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" className="w-full max-w-sm bg-white rounded-2xl p-5 shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mb-3"><AlertTriangle size={20} /></div>
        <h2 id="confirm-title" className="font-bold text-lg">{confirmation.title}</h2>
        <p className="text-sm text-gray-600 mt-2">{confirmation.message}</p>
        <div className="flex gap-3 mt-5">
          <button autoFocus onClick={() => finish(false)} className="flex-1 rounded-xl border border-gray-300 py-3 font-semibold">Cancel</button>
          <button onClick={() => finish(true)} className="flex-1 rounded-xl bg-red-600 text-white py-3 font-semibold">{confirmation.confirmLabel || "Delete"}</button>
        </div>
      </div>
    </div>}
  </ConfirmContext.Provider>;
}
