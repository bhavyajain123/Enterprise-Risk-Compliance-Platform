import { configureStore } from "@reduxjs/toolkit";
import uiReducer from "./uiSlice";
import risksReducer from "./risksSlice";
export const store = configureStore({
  reducer: { ui: uiReducer, risks: risksReducer },
});
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
