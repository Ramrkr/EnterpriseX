import { configureStore } from "@reduxjs/toolkit";
import modeReducer from './slices/modeSlice';
import traderReducer from './slices/traderSlice';
import customerReducer from './slices/customerSlice';
import cartReducer from './slices/cartSlice';
import orderReducer from './slices/orderSlice';
import { setMode } from './slices/modeSlice';
import { setTraderId, setSelectedTrader } from './slices/traderSlice';

export const store = configureStore({
    reducer:{
        mode:modeReducer,
        trader:traderReducer,
        customer:customerReducer,
        cart:cartReducer,
        order:orderReducer
    }
});

// Keep the selected business when a page is refreshed in the same tab.
if (typeof window !== 'undefined') {
    try {
        const saved = JSON.parse(window.sessionStorage.getItem('business-selection') || 'null');
        if (saved?.mode === 'retail' || saved?.mode === 'wholesale') {
            store.dispatch(setMode(saved.mode));
            store.dispatch(setTraderId(typeof saved.traderId === 'string' ? saved.traderId : ''));
            store.dispatch(setSelectedTrader(saved.trader || null));
        }
    } catch { /* Storage may be unavailable. */ }
    store.subscribe(() => {
        try {
            const { mode, trader } = store.getState();
            window.sessionStorage.setItem('business-selection', JSON.stringify({
                mode, traderId: trader.traderId, trader: trader.selectedTrader
            }));
        } catch { /* The app can continue without browser storage. */ }
    });
}

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

