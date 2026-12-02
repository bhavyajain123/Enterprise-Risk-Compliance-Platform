import { api } from "./api";
export const vendorService = {
  async list() {
    const { data } = await api.get("/vendors");
    return data;
  },
  async assess(id: string) {
    const { data } = await api.post(`/vendors/${id}/assess`);
    return data;
  },
};
