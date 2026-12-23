from datetime import date
from pyspark.sql import SparkSession, functions as F
from pyspark.sql.window import Window

# On Databricks, spark is already there. Leave out this line.
spark = SparkSession.builder.master("local[4]").appName("cafe").getOrCreate()

MENU = {"Masala Chai": ("Drink", 20), "Filter Coffee": ("Drink", 40), "Cold Coffee": ("Drink", 80), "Samosa": ("Snack", 15), "Poha": ("Snack", 30), "Cookie": ("Snack", 25), "Green Tea": ("Drink", 35)}
PEOPLE = [("Asha", "Palasia", 20), ("Ravi", "Rajwada", 34), ("Meera", "Palasia", 27), ("Kabir", "Bhawarkua", 22), ("Neha", None, 29), ("Arjun", "Palasia", 41), ("Sana", "Rajwada", 20), ("Dev", "Vijay Nagar", 25)]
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
items = spark.createDataFrame([(n, k, p) for n, (k, p) in MENU.items()], "item string, category string, price int")
customers = spark.createDataFrame(PEOPLE, "customer string, area string, age int")
orders = spark.createDataFrame([(i, date.fromisoformat(d), *rest) for i, d, *rest in ORDERS], "id int, day date, customer string, item string, quantity int, pay_by string, rating int")
sales = spark.createDataFrame([(i, date.fromisoformat(d), who, item, *MENU[item], n, pay, stars) for i, d, who, item, n, pay, stars in ORDERS], "id int, day date, customer string, item string, category string, price int, quantity int, pay_by string, rating int")
