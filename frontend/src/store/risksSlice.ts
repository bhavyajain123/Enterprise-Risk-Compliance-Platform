import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { risks as initialRisks } from "../data/mockData";
import type { Risk } from "../types";
const risksSlice = createSlice({
  name: "risks",
  initialState: { items: initialRisks as Risk[] },
  reducers: {
    addRisk(state, action: PayloadAction<Risk>) {
      state.items.unshift(action.payload);
    },
    updateRisk(state, action: PayloadAction<Risk>) {
      const i = state.items.findIndex((r) => r.id === action.payload.id);
      if (i >= 0) state.items[i] = action.payload;
    },
    deleteRisk(state, action: PayloadAction<string>) {
      state.items = state.items.filter((r) => r.id !== action.payload);
    },
  },
});
export const { addRisk, updateRisk, deleteRisk } = risksSlice.actions;
export default risksSlice.reducer;
