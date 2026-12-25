import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { API } from "./service";
import { PaymentRecord } from "../components/models";

export function usePayments() {
  return useQuery<Record<string, PaymentRecord>>({
    queryKey: ["payments"],
    queryFn: async () => (await API.get("/payments")).data
  });
}

// The server creates the initial payment with the order. Subsequent changes
// use the order ID and the same update endpoint.
export function useUpdatePayment() {
  const client = useQueryClient();
  return useMutation({
    meta: { successMessage: "Payment updated." },
    mutationFn: async ({ id, paymentRecord }: { id: string; paymentRecord: PaymentRecord }) =>
      (await API.put(`/payments/${id}`, paymentRecord)).data,
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["payments"] });
      client.invalidateQueries({ queryKey: ["orders"] });
    }
  });
}
