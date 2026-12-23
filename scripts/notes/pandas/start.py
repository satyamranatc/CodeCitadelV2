import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

plt.rcParams.update({"figure.figsize": (7, 4), "axes.spines.top": False, "axes.spines.right": False, "axes.titleweight": "bold", "axes.titlelocation": "left",
                     "axes.prop_cycle": plt.cycler(color=["#4f46e5", "#f59e0b", "#10b981", "#e11d48", "#0ea5e9", "#8b5cf6"])})

# Twenty orders from a small cafe
MENU = {"Masala Chai": ("Drink", 20), "Filter Coffee": ("Drink", 40), "Cold Coffee": ("Drink", 80), "Samosa": ("Snack", 15), "Poha": ("Snack", 30), "Cookie": ("Snack", 25), "Green Tea": ("Drink", 35)}
ORDERS = [
    (1, "2026-01-05", "Asha", "Masala Chai", 2, "UPI", 5), (2, "2026-01-05", "Ravi", "Samosa", 4, "Cash", 4),
    (3, "2026-01-12", "Meera", "Filter Coffee", 1, "UPI", 5), (4, "2026-01-18", "Asha", "Cookie", 2, "UPI", 4),
    (5, "2026-01-18", None, "Masala Chai", 1, "Cash", None), (6, "2026-01-26", "Ravi", "Masala Chai", 3, "UPI", 4),
    (7, "2026-02-02", "Kabir", "Cold Coffee", 1, "Card", 3), (8, "2026-02-07", "Meera", "Poha", 2, "UPI", 5),
    (9, "2026-02-09", "Asha", "Masala Chai", 2, "UPI", 5), (10, "2026-02-14", "Neha", "Cold Coffee", 2, "Card", 4),
    (11, "2026-02-14", "Neha", "Cookie", 2, "Card", None), (12, "2026-02-20", None, "Samosa", 6, "Cash", None),
    (13, "2026-02-21", "Arjun", "Filter Coffee", 2, "UPI", 2), (14, "2026-03-02", "Ravi", "Masala Chai", 2, "UPI", 4),
    (15, "2026-03-07", "Meera", "Cold Coffee", 1, "UPI", 5), (16, "2026-03-08", "Sana", "Masala Chai", 1, "Cash", 4),
    (17, "2026-03-08", "Sana", "Samosa", 2, "Cash", 3), (18, "2026-03-14", "Kabir", "Poha", 1, "UPI", None),
    (19, "2026-03-15", "Asha", "Filter Coffee", 2, "UPI", 5), (20, "2026-03-21", "Arjun", "Masala Chai", 4, "Card", 4),
]
sales = pd.DataFrame(ORDERS, columns=["id", "day", "customer", "item", "quantity", "pay_by", "rating"])
sales["day"] = pd.to_datetime(sales["day"])
sales.insert(4, "price", sales["item"].map(lambda i: MENU[i][1]))
menu = pd.DataFrame([(name, kind, price) for name, (kind, price) in MENU.items()], columns=["item", "category", "price"])
people = pd.DataFrame([("Asha", "Palasia", 20), ("Ravi", "Rajwada", 34), ("Meera", "Palasia", 27), ("Kabir", "Bhawarkua", 22), ("Neha", None, 29), ("Arjun", "Palasia", 41), ("Dev", "Vijay Nagar", 25)], columns=["customer", "area", "age"])
sales.to_csv("cafe.csv", index=False)

# The same cafe, one whole year: 1,500 made-up orders, the same ones every time
rng, n = np.random.default_rng(7), 1500
days = pd.date_range("2025-01-01", "2025-12-31")
heat = 26 + 8 * np.sin((days.dayofyear - 60) / 365 * 2 * np.pi) + rng.normal(0, 2, 365)
busy = (1 + 0.6 * (days.dayofweek >= 5)) * np.linspace(1, 1.6, 365)
at = np.sort(rng.choice(365, n, p=busy / busy.sum()))
year = pd.DataFrame({"day": days[at], "temp": np.round(heat[at], 1)})
year["hour"] = np.where(rng.random(n) < 0.4, rng.normal(10, 1.2, n), rng.normal(17.5, 1.5, n)).clip(8, 21).astype(int)
year["item"] = np.where(rng.random(n) < (year["temp"] - 18) / 45, "Cold Coffee", rng.choice(["Masala Chai", "Filter Coffee", "Samosa", "Poha", "Cookie", "Green Tea"], n, p=[0.36, 0.14, 0.22, 0.13, 0.09, 0.06]))
year["price"] = year["item"].map(lambda i: MENU[i][1])
year["quantity"] = rng.choice([1, 2, 3, 4], n, p=[0.5, 0.3, 0.12, 0.08])
year["total"] = year["price"] * year["quantity"]
year["wait"] = (rng.gamma(3, 1.6, n) + 3 * year["hour"].between(17, 18)).round(1)
year["rating"] = (5.3 - year["wait"] / 6 + rng.normal(0, 0.6, n)).round().clip(1, 5).astype(int)
