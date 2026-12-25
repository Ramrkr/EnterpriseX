import { ReactNode } from "react";
import { useLocation } from "react-router";

const formPages = new Set(["add-trader", "edit-trader", "add-product", "restock-goods", "add-customer",
  "edit-customer", "edit-product", "add-order", "edit-order", "cart"]);

// The shell fills the viewport on phones and allows more room on larger screens.
export function PhoneFrame({ children }: { children: ReactNode }) {
  const page = useLocation().pathname.split("/")[1];
  const constrainForm = formPages.has(page);
  return <div className="min-h-dvh bg-[#e8eef9] flex justify-center"
    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
    <div className="relative w-full max-w-[1100px] h-dvh min-h-0 bg-[#F0F4FF] overflow-hidden"
      style={{ paddingTop: "max(8px, env(safe-area-inset-top))", paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div className={`h-full min-h-0 overflow-hidden ${constrainForm ? "w-full max-w-2xl mx-auto" : "w-full"}`}>{children}</div>
    </div>
  </div>;
}

// Real devices provide their own status bar.
export function StatusBar(_props: { light?: boolean }) {
  return null;
}
