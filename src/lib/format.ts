export function money(n: number, currency = "USD") {
  try { return new Intl.NumberFormat("en", { style: "currency", currency }).format(n); }
  catch { return `${n.toFixed(2)} ${currency}`; }
}
export const digits = (s: string | null | undefined) => (s ?? "").replace(/\D/g, "");
