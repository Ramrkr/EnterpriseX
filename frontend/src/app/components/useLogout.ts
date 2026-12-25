import { useDispatch } from "react-redux";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { setMode } from "../redux/slices/modeSlice";
import { setSelectedTrader, setTraderId } from "../redux/slices/traderSlice";
import { clearCart } from "../redux/slices/cartSlice";
import { setSelectedOrder, setViewingOrder, setEditingOrder } from "../redux/slices/orderSlice";
import { setSelectedCustomer, setEditingCustomer } from "../redux/slices/customerSlice";
import { notify } from "./feedback";

export function useLogout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const client = useQueryClient();
  return () => {
    dispatch(clearCart());
    dispatch(setSelectedOrder(null));
    dispatch(setViewingOrder(null));
    dispatch(setEditingOrder(null));
    dispatch(setSelectedCustomer(null));
    dispatch(setEditingCustomer(null));
    dispatch(setSelectedTrader(null));
    dispatch(setTraderId(""));
    dispatch(setMode("wholesale"));
    client.clear();
    notify("Signed out.", "success");
    navigate("/login", { replace: true });
  };
}
