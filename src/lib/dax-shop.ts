/** The little tea shop every DAX chapter works with. Small enough to check each number by hand. */
export const PRODUCTS = [[1, "Masala Chai", "Drinks", 20, 8], [2, "Cold Coffee", "Drinks", 60, 25], [3, "Samosa", "Snacks", 15, 6], [4, "Sandwich", "Snacks", 50, 22]] as const;
export const SHOPS = [[1, "Vijay Nagar", "Indore"], [2, "Palasia", "Indore"], [3, "MP Nagar", "Bhopal"]] as const;
const ORDERS = [["2025-01-05", 1, 1, 10], ["2025-01-20", 3, 3, 20], ["2025-02-08", 2, 1, 5], ["2025-02-21", 4, 2, 4], ["2025-03-03", 1, 3, 15], ["2025-03-18", 4, 1, 6], ["2026-01-06", 1, 2, 20], ["2026-01-22", 2, 3, 5], ["2026-02-10", 3, 1, 20], ["2026-02-25", 4, 1, 10], ["2026-03-07", 2, 2, 10], ["2026-03-19", 1, 1, 15]] as const;
const MONTHS = ["Jan", "Feb", "Mar"];
export interface Order { id: number; date: string; Year: string; Month: string; Product: string; Category: string; Shop: string; City: string; Qty: number; Amount: number; Cost: number }
export const SALES: Order[] = ORDERS.map(([d, p, s, q], i) => { const [, name, cat, price, cost] = PRODUCTS[p - 1]!, [, shop, city] = SHOPS[s - 1]!, [y, m, day] = d.split("-") as [string, string, string]; return { id: i + 1, date: `${Number(day)} ${MONTHS[Number(m) - 1]} ${y.slice(2)}`, Year: y, Month: MONTHS[Number(m) - 1]!, Product: name, Category: cat, Shop: shop, City: city, Qty: q, Amount: q * price, Cost: q * cost }; });

/** A filter as it stands in the notes: a column and the values that may stay. `>=400` works for numbers. */
export type Filter = [column: string, value: string];
export function passes(o: Order, filters: Filter[]) {
  return filters.every(([c, v]) => { const x = o[c as keyof Order]; if (x === undefined) throw new Error(`The shop has no column ${c}`); return v.startsWith(">=") ? Number(x) >= Number(v.slice(2)) : v.split(" or ").includes(String(x)); });
}
export const total = (filters: Filter[]) => SALES.filter((o) => passes(o, filters)).reduce((n, o) => n + o.Amount, 0);
export const money = (n: number) => n.toLocaleString("en-IN");
