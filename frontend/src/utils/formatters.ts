export const formatCurrency = (v: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(v);
export const formatDate = (v: string) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(v));
export const truncate = (v: string, max = 48) =>
  v.length > max ? `${v.slice(0, max - 1)}…` : v;
