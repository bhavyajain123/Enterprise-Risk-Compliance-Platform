import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
const uiSlice = createSlice({
  name: "ui",
  initialState: { sidebarCollapsed: false, theme: "dark" as "dark" | "light" },
  reducers: {
    toggleSidebar(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },
    setTheme(state, action: PayloadAction<"dark" | "light">) {
      state.theme = action.payload;
    },
  },
});
export const { toggleSidebar, setTheme } = uiSlice.actions;
export default uiSlice.reducer;
