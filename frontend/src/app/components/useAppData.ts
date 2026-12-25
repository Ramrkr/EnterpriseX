import { useCustomers } from "../api/customers";
import { useOrders } from "../api/orders";
import { usePayments } from "../api/payments";
import { useProducts } from "../api/products";
import { useTraders } from "../api/traders";

export function useAppData()
{
    const traderQuery = useTraders();
    const orderQuery = useOrders();
    const customerQuery = useCustomers();
    const productQuery = useProducts();
    const paymentQuery = usePayments();
    const { data: traders = [] } = traderQuery;
    const { data: orders = [] } = orderQuery;
    const { data: customers = [] } = customerQuery;
    const { data: products = [] } = productQuery;
    const { data: payments = {} } = paymentQuery;
    const queries = [traderQuery, orderQuery, customerQuery, productQuery, paymentQuery];

    return {traders,orders,customers,products,payments,
      isLoading: queries.some(q => q.isLoading), isError: queries.some(q => q.isError)}
    
}
