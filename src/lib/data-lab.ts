/**
 * Data Analytics Practice Labs: separate Pandas and Matplotlib tracks with
 * real datasets, progressive levels, points (XP), and Python verification harnesses.
 */

export type DataTrackId = "pandas" | "matplotlib";

export interface DatasetSpec {
  id: "orders" | "sales" | "students";
  filename: string;
  title: string;
  about: string;
  csv: string;
  columns: { name: string; type: string; note: string }[];
  rows: string[][];
}

export interface DataTask {
  id: string;
  track: DataTrackId;
  level: 1 | 2 | 3 | 4;
  order: number;
  title: string;
  points: number;
  dataset: DatasetSpec["id"];
  ask: string;
  hint: string;
  starter: string;
  /** Python snippet that populates `checks` (list of `{label, ok, note}`). Has access to `df`, `pd`, `np`, `plt`, `user_ns`, `captured_out`. */
  checkCode: string;
}

export interface DataLevel {
  level: 1 | 2 | 3 | 4;
  name: string;
  goal: string;
  pointsEach: number;
}

export interface DataTrack {
  id: DataTrackId;
  name: string;
  short: string;
  tagline: string;
  about: string;
  levels: DataLevel[];
}

export interface CheckItem {
  label: string;
  ok: boolean;
  note?: string;
}

export const DATASETS: Record<DatasetSpec["id"], DatasetSpec> = {
  orders: {
    id: "orders",
    filename: "orders.csv",
    title: "Indian E-Commerce Orders",
    about: "12 customer orders across 4 Indian cities and 4 product categories. One row has a missing rating.",
    csv: [
      "order_id,city,category,price,qty,rating,month",
      "101,Pune,Electronics,1200,2,4.5,Jan",
      "102,Mumbai,Books,450,3,4.8,Jan",
      "103,Delhi,Home,800,1,4.1,Jan",
      "104,Pune,Books,350,4,4.6,Feb",
      "105,Bengaluru,Electronics,2500,1,4.9,Feb",
      "106,Mumbai,Fashion,900,2,,Feb",
      "107,Delhi,Electronics,1800,2,4.2,Mar",
      "108,Pune,Home,650,3,4.4,Mar",
      "109,Bengaluru,Books,500,2,4.7,Mar",
      "110,Mumbai,Electronics,1500,1,4.3,Apr",
      "111,Delhi,Fashion,700,3,3.9,Apr",
      "112,Bengaluru,Home,1100,2,4.6,Apr",
    ].join("\n"),
    columns: [
      { name: "order_id", type: "int", note: "Unique order number" },
      { name: "city", type: "str", note: "Pune, Mumbai, Delhi, Bengaluru" },
      { name: "category", type: "str", note: "Electronics, Books, Home, Fashion" },
      { name: "price", type: "int", note: "Unit price in INR" },
      { name: "qty", type: "int", note: "Units ordered" },
      { name: "rating", type: "float", note: "1-5 rating (1 missing value)" },
      { name: "month", type: "str", note: "Jan to Apr" },
    ],
    rows: [
      ["101", "Pune", "Electronics", "1200", "2", "4.5", "Jan"],
      ["102", "Mumbai", "Books", "450", "3", "4.8", "Jan"],
      ["103", "Delhi", "Home", "800", "1", "4.1", "Jan"],
      ["104", "Pune", "Books", "350", "4", "4.6", "Feb"],
      ["105", "Bengaluru", "Electronics", "2500", "1", "4.9", "Feb"],
      ["106", "Mumbai", "Fashion", "900", "2", "NaN", "Feb"],
      ["107", "Delhi", "Electronics", "1800", "2", "4.2", "Mar"],
      ["108", "Pune", "Home", "650", "3", "4.4", "Mar"],
      ["109", "Bengaluru", "Books", "500", "2", "4.7", "Mar"],
      ["110", "Mumbai", "Electronics", "1500", "1", "4.3", "Apr"],
      ["111", "Delhi", "Fashion", "700", "3", "3.9", "Apr"],
      ["112", "Bengaluru", "Home", "1100", "2", "4.6", "Apr"],
    ],
  },
  sales: {
    id: "sales",
    filename: "sales.csv",
    title: "Monthly Store Sales",
    about: "6 months of store revenue, operating cost, ad spend (in ₹ thousands), and order volume.",
    csv: [
      "month,revenue,cost,ad_spend,orders",
      "Jan,120,80,15,210",
      "Feb,145,88,18,245",
      "Mar,160,95,22,270",
      "Apr,155,92,20,260",
      "May,190,105,28,315",
      "Jun,220,115,32,360",
    ].join("\n"),
    columns: [
      { name: "month", type: "str", note: "Jan through Jun" },
      { name: "revenue", type: "int", note: "Monthly revenue (₹k)" },
      { name: "cost", type: "int", note: "Monthly cost (₹k)" },
      { name: "ad_spend", type: "int", note: "Marketing spend (₹k)" },
      { name: "orders", type: "int", note: "Total orders" },
    ],
    rows: [
      ["Jan", "120", "80", "15", "210"],
      ["Feb", "145", "88", "18", "245"],
      ["Mar", "160", "95", "22", "270"],
      ["Apr", "155", "92", "20", "260"],
      ["May", "190", "105", "28", "315"],
      ["Jun", "220", "115", "32", "360"],
    ],
  },
  students: {
    id: "students",
    filename: "students.csv",
    title: "Data Analytics Batch Scores",
    about: "10 students across Morning and Evening batches with scores in Python, SQL, Stats, and attendance %.",
    csv: [
      "name,batch,python,sql,stats,attendance",
      "Aarav,Morning,84,78,81,92",
      "Diya,Morning,91,88,86,96",
      "Kabir,Evening,67,72,64,78",
      "Meera,Morning,76,85,79,88",
      "Rohan,Evening,58,61,55,70",
      "Ananya,Morning,95,92,90,98",
      "Vikram,Evening,73,69,75,82",
      "Priya,Morning,82,80,84,90",
      "Siddharth,Evening,88,84,79,85",
      "Neha,Evening,62,66,60,74",
    ].join("\n"),
    columns: [
      { name: "name", type: "str", note: "Student name" },
      { name: "batch", type: "str", note: "Morning or Evening" },
      { name: "python", type: "int", note: "Python score (0-100)" },
      { name: "sql", type: "int", note: "SQL score (0-100)" },
      { name: "stats", type: "int", note: "Statistics score (0-100)" },
      { name: "attendance", type: "int", note: "Attendance %" },
    ],
    rows: [
      ["Aarav", "Morning", "84", "78", "81", "92"],
      ["Diya", "Morning", "91", "88", "86", "96"],
      ["Kabir", "Evening", "67", "72", "64", "78"],
      ["Meera", "Morning", "76", "85", "79", "88"],
      ["Rohan", "Evening", "58", "61", "55", "70"],
      ["Ananya", "Morning", "95", "92", "90", "98"],
      ["Vikram", "Evening", "73", "69", "75", "82"],
      ["Priya", "Morning", "82", "80", "84", "90"],
      ["Siddharth", "Evening", "88", "84", "79", "85"],
      ["Neha", "Evening", "62", "66", "60", "74"],
    ],
  },
};

export const TRACKS: Record<DataTrackId, DataTrack> = {
  pandas: {
    id: "pandas",
    name: "Pandas Lab",
    short: "Pandas",
    tagline: "Clean, filter, group, and summarize real tables step by step.",
    about: "Work through 16 hands-on questions across 4 levels using live datasets. Run real Python + Pandas code, check your answer instantly, and earn points to unlock the next level.",
    levels: [
      { level: 1, name: "Level 1 · Explore & Filter", goal: "Inspect shapes, filter rows with conditions, sort values, and count categories.", pointsEach: 10 },
      { level: 2, name: "Level 2 · Columns & Cleaning", goal: "Create calculated columns, compute summary metrics, and fix missing data.", pointsEach: 15 },
      { level: 3, name: "Level 3 · GroupBy & Aggregation", goal: "Summarize metrics by city, category, and batch using groupby and agg.", pointsEach: 20 },
      { level: 4, name: "Level 4 · Pivot & Business Insights", goal: "Build pivot tables, percentage shares, and multi-step analytical answers.", pointsEach: 25 },
    ],
  },
  matplotlib: {
    id: "matplotlib",
    name: "Matplotlib Lab",
    short: "Matplotlib",
    tagline: "Draw real charts from live data and see your plots render instantly.",
    about: "Complete 12 visual challenges across 4 levels — from line and bar charts to multi-line comparisons, histograms, scatter plots, pie charts, and subplots.",
    levels: [
      { level: 1, name: "Level 1 · First Charts", goal: "Plot clean line charts, vertical bars, and horizontal bars with proper titles and labels.", pointsEach: 15 },
      { level: 2, name: "Level 2 · Compare & Distribute", goal: "Compare multiple trends with legends, inspect distributions with histograms, and plot scatter relationships.", pointsEach: 20 },
      { level: 3, name: "Level 3 · Proportions & Styling", goal: "Show percentage shares with pie charts, compare groups with box plots, and style charts clearly.", pointsEach: 25 },
      { level: 4, name: "Level 4 · Subplots & Dashboards", goal: "Combine multiple charts side-by-side and visualize Pandas aggregations directly.", pointsEach: 30 },
    ],
  },
};

export const DATA_TASKS: DataTask[] = [
  /* ===================== PANDAS LEVEL 1 (10 pts each) ===================== */
  {
    id: "pd-1-shape",
    track: "pandas",
    level: 1,
    order: 1,
    title: "Count rows and columns",
    points: 10,
    dataset: "orders",
    ask: "Find the total number of rows in `df` and store it as an integer in `answer`.",
    hint: "Use `len(df)` or `df.shape[0]`.",
    starter: `# df is already loaded from orders.csv\n# Store the number of rows in answer\nanswer = \nprint(answer)\n`,
    checkCode: `
ans = user_ns.get("answer")
checks = [
  {"label": "answer is defined", "ok": ans is not None, "note": "Assign your result to the variable named answer."},
  {"label": "Correct row count (12)", "ok": ans == 12, "note": f"Expected 12, got {ans!r}."},
]
`,
  },
  {
    id: "pd-1-filter",
    track: "pandas",
    level: 1,
    order: 2,
    title: "Filter orders from Pune",
    points: 10,
    dataset: "orders",
    ask: "Filter `df` to keep only rows where `city` is `'Pune'`, and store the filtered DataFrame in `answer`.",
    hint: "Use boolean indexing: `df[df['city'] == 'Pune']`.",
    starter: `# Filter rows where city is 'Pune'\nanswer = \nprint(answer)\n`,
    checkCode: `
ans = user_ns.get("answer")
is_df = isinstance(ans, pd.DataFrame)
expected = df[df["city"] == "Pune"]
ok_rows = is_df and len(ans) == len(expected) and set(ans["order_id"].tolist()) == set(expected["order_id"].tolist())
checks = [
  {"label": "answer is a DataFrame", "ok": is_df, "note": "Keep answer as a Pandas DataFrame."},
  {"label": "Contains exactly the 3 Pune orders", "ok": ok_rows, "note": "Expected order_ids 101, 104, and 108."},
]
`,
  },
  {
    id: "pd-1-top-price",
    track: "pandas",
    level: 1,
    order: 3,
    title: "Top 3 most expensive items",
    points: 10,
    dataset: "orders",
    ask: "Sort `df` by `price` from highest to lowest and store the top 3 rows in `answer`.",
    hint: "Use `df.sort_values('price', ascending=False).head(3)` or `df.nlargest(3, 'price')`.",
    starter: `# Get the 3 rows with the highest price\nanswer = \nprint(answer[["order_id", "category", "price"]])\n`,
    checkCode: `
ans = user_ns.get("answer")
is_df = isinstance(ans, pd.DataFrame)
ok_len = is_df and len(ans) == 3
ok_order = ok_len and ans["order_id"].tolist() == [105, 107, 110]
checks = [
  {"label": "answer is a DataFrame with 3 rows", "ok": ok_len, "note": f"Expected 3 rows, got {len(ans) if is_df else type(ans).__name__}."},
  {"label": "Sorted highest price first (2500, 1800, 1500)", "ok": ok_order, "note": "Check descending order by price."},
]
`,
  },
  {
    id: "pd-1-unique",
    track: "pandas",
    level: 1,
    order: 4,
    title: "Count orders per category",
    points: 10,
    dataset: "orders",
    ask: "Count how many orders belong to each `category` using `value_counts()` and store the resulting Series in `answer`.",
    hint: "Call `df['category'].value_counts()`.",
    starter: `# Count orders in each category\nanswer = \nprint(answer)\n`,
    checkCode: `
ans = user_ns.get("answer")
is_s = isinstance(ans, pd.Series)
expected = df["category"].value_counts()
ok_vals = is_s and ans.to_dict() == expected.to_dict()
checks = [
  {"label": "answer is a Pandas Series", "ok": is_s, "note": "Use df['category'].value_counts()."},
  {"label": "Exact counts for all 4 categories", "ok": ok_vals, "note": f"Expected {expected.to_dict()}."},
]
`,
  },

  /* ===================== PANDAS LEVEL 2 (15 pts each) ===================== */
  {
    id: "pd-2-revenue",
    track: "pandas",
    level: 2,
    order: 5,
    title: "Add a revenue column",
    points: 15,
    dataset: "orders",
    ask: "Create a new column `revenue` on `df` equal to `price * qty`, then store the total revenue across all orders in `answer`.",
    hint: "Write `df['revenue'] = df['price'] * df['qty']` and `answer = df['revenue'].sum()`.",
    starter: `# 1. Add a 'revenue' column (price * qty)\n# 2. Store the total sum of revenue in answer\n\nanswer = \nprint(answer)\n`,
    checkCode: `
has_col = "revenue" in df.columns
ans = user_ns.get("answer")
expected_total = int((df["price"] * df["qty"]).sum())
ok_val = ans is not None and abs(float(ans) - expected_total) < 1e-6
checks = [
  {"label": "Added 'revenue' column to df", "ok": has_col, "note": "Create df['revenue'] = df['price'] * df['qty']."},
  {"label": f"Total revenue equals {expected_total}", "ok": ok_val, "note": f"Expected {expected_total}, got {ans!r}."},
]
`,
  },
  {
    id: "pd-2-missing",
    track: "pandas",
    level: 2,
    order: 6,
    title: "Fill missing ratings",
    points: 15,
    dataset: "orders",
    ask: "One order has a missing `rating` (`NaN`). Fill missing values in `df['rating']` with the mean of `df['rating']`, then store the updated `rating` Series in `answer`.",
    hint: "Use `df['rating'].fillna(df['rating'].mean())`.",
    starter: `# Fill NaN in df['rating'] with the column mean\nanswer = \nprint(answer)\n`,
    checkCode: `
ans = user_ns.get("answer")
is_s = isinstance(ans, pd.Series) and len(ans) == 12
no_na = is_s and int(ans.isna().sum()) == 0
expected_mean = pd.read_csv("orders.csv")["rating"].mean()
ok_fill = no_na and abs(float(ans.iloc[5]) - expected_mean) < 1e-4
checks = [
  {"label": "answer is a Series with 12 ratings", "ok": is_s, "note": "Return the filled df['rating'] Series."},
  {"label": "No missing (NaN) values left", "ok": no_na, "note": "Use .fillna(...) to replace NaN."},
  {"label": "Missing row filled with column mean", "ok": ok_fill, "note": f"Expected row 6 rating to be ~{expected_mean:.3f}."},
]
`,
  },
  {
    id: "pd-2-multi-filter",
    track: "pandas",
    level: 2,
    order: 7,
    title: "High-scoring Morning students",
    points: 15,
    dataset: "students",
    ask: "From `students.csv`, find students in the `'Morning'` batch who scored **85 or higher** in `python`. Store their names as a Python list in `answer`.",
    hint: "Combine conditions with `&` and wrap each condition in parentheses: `df[(df['batch'] == 'Morning') & (df['python'] >= 85)]['name'].tolist()`.",
    starter: `# Find Morning batch students with python >= 85\nanswer = \nprint(answer)\n`,
    checkCode: `
ans = user_ns.get("answer")
expected = ["Diya", "Ananya"]
ok = isinstance(ans, list) and sorted(ans) == sorted(expected)
checks = [
  {"label": "answer is a Python list", "ok": isinstance(ans, list), "note": "Convert the name column with .tolist()."},
  {"label": "Matches Diya and Ananya", "ok": ok, "note": f"Expected {expected}, got {ans!r}."},
]
`,
  },
  {
    id: "pd-2-average-score",
    track: "pandas",
    level: 2,
    order: 8,
    title: "Student average score column",
    points: 15,
    dataset: "students",
    ask: "Add a column `avg` equal to the mean of `python`, `sql`, and `stats` for each student. Store the **highest** `avg` score rounded to 2 decimal places in `answer`.",
    hint: "Compute `df['avg'] = df[['python', 'sql', 'stats']].mean(axis=1)` then `round(df['avg'].max(), 2)`.",
    starter: `# Add 'avg' column across python, sql, stats\n# Store the highest avg rounded to 2 decimals in answer\n\nanswer = \nprint(answer)\n`,
    checkCode: `
has_col = "avg" in df.columns
ans = user_ns.get("answer")
expected = round(float(df[["python", "sql", "stats"]].mean(axis=1).max()), 2)
ok = ans is not None and abs(float(ans) - expected) < 0.011
checks = [
  {"label": "Added 'avg' column to df", "ok": has_col, "note": "Create df['avg'] using mean(axis=1)."},
  {"label": f"Highest average is {expected}", "ok": ok, "note": f"Expected {expected}, got {ans!r}."},
]
`,
  },

  /* ===================== PANDAS LEVEL 3 (20 pts each) ===================== */
  {
    id: "pd-3-city-revenue",
    track: "pandas",
    level: 3,
    order: 9,
    title: "Total revenue by city",
    points: 20,
    dataset: "orders",
    ask: "Compute `revenue = price * qty`, then group by `city` to get the **total revenue per city** sorted from highest to lowest. Store the Series in `answer`.",
    hint: "Create `df['revenue'] = df['price'] * df['qty']`, then `df.groupby('city')['revenue'].sum().sort_values(ascending=False)`.",
    starter: `# Total revenue per city, highest first\ndf["revenue"] = df["price"] * df["qty"]\nanswer = \nprint(answer)\n`,
    checkCode: `
ans = user_ns.get("answer")
tmp = pd.read_csv("orders.csv")
tmp["revenue"] = tmp["price"] * tmp["qty"]
expected = tmp.groupby("city")["revenue"].sum().sort_values(ascending=False)
is_s = isinstance(ans, pd.Series)
ok_vals = is_s and ans.to_dict() == expected.to_dict()
ok_order = is_s and list(ans.index) == list(expected.index)
checks = [
  {"label": "answer is a Series grouped by city", "ok": is_s, "note": "Use groupby('city')['revenue'].sum()."},
  {"label": "Correct revenue totals per city", "ok": ok_vals, "note": f"Expected {expected.to_dict()}."},
  {"label": "Sorted highest revenue first", "ok": ok_order, "note": "Add .sort_values(ascending=False)."},
]
`,
  },
  {
    id: "pd-3-category-rating",
    track: "pandas",
    level: 3,
    order: 10,
    title: "Average rating per category",
    points: 20,
    dataset: "orders",
    ask: "Find the **mean rating** for each `category` rounded to 2 decimal places, and store the Series in `answer`.",
    hint: "Use `df.groupby('category')['rating'].mean().round(2)`.",
    starter: `# Mean rating per category, rounded to 2 decimals\nanswer = \nprint(answer)\n`,
    checkCode: `
ans = user_ns.get("answer")
expected = pd.read_csv("orders.csv").groupby("category")["rating"].mean().round(2)
is_s = isinstance(ans, pd.Series)
ok = is_s and set(ans.index) == set(expected.index) and all(abs(float(ans[k]) - float(expected[k])) < 0.011 for k in expected.index)
checks = [
  {"label": "answer is a Series indexed by category", "ok": is_s, "note": "Use groupby('category')['rating'].mean()."},
  {"label": "Matches average ratings (rounded to 2 decimals)", "ok": ok, "note": f"Expected {expected.to_dict()}."},
]
`,
  },
  {
    id: "pd-3-batch-agg",
    track: "pandas",
    level: 3,
    order: 11,
    title: "Batch comparison summary",
    points: 20,
    dataset: "students",
    ask: "Group `students.csv` by `batch` and compute the **mean** of `python`, `sql`, and `attendance` in a single DataFrame. Store it in `answer`.",
    hint: "Use `df.groupby('batch')[['python', 'sql', 'attendance']].mean()`.",
    starter: `# Compare Morning vs Evening average python, sql, and attendance\nanswer = \nprint(answer)\n`,
    checkCode: `
ans = user_ns.get("answer")
expected = pd.read_csv("students.csv").groupby("batch")[["python", "sql", "attendance"]].mean()
is_df = isinstance(ans, pd.DataFrame)
ok_cols = is_df and set(["python", "sql", "attendance"]).issubset(set(ans.columns))
ok_vals = ok_cols and set(ans.index) == {"Morning", "Evening"} and all(
  abs(float(ans.loc[b, c]) - float(expected.loc[b, c])) < 0.05
  for b in ["Morning", "Evening"] for c in ["python", "sql", "attendance"]
)
checks = [
  {"label": "answer is a grouped DataFrame", "ok": is_df, "note": "Group by 'batch' and select the 3 columns."},
  {"label": "Has python, sql, and attendance columns", "ok": ok_cols, "note": "Select ['python', 'sql', 'attendance']."},
  {"label": "Accurate Morning & Evening means", "ok": ok_vals, "note": "Check your .mean() calculation."},
]
`,
  },
  {
    id: "pd-3-top-month",
    track: "pandas",
    level: 3,
    order: 12,
    title: "Best revenue month",
    points: 20,
    dataset: "orders",
    ask: "Calculate `revenue = price * qty`, group by `month`, and find the **name of the month** (e.g. `'Mar'`) with the highest total revenue. Store that string in `answer`.",
    hint: "Use `.groupby('month')['revenue'].sum().idxmax()`.",
    starter: `# Find the month name with the highest total revenue\ndf["revenue"] = df["price"] * df["qty"]\nanswer = \nprint(answer)\n`,
    checkCode: `
ans = user_ns.get("answer")
tmp = pd.read_csv("orders.csv")
tmp["revenue"] = tmp["price"] * tmp["qty"]
expected = tmp.groupby("month")["revenue"].sum().idxmax()
checks = [
  {"label": "answer is a month string", "ok": isinstance(ans, str), "note": "Use .idxmax() to get the month name."},
  {"label": f"Correct top month ({expected})", "ok": ans == expected, "note": f"Expected {expected!r}, got {ans!r}."},
]
`,
  },

  /* ===================== PANDAS LEVEL 4 (25 pts each) ===================== */
  {
    id: "pd-4-pivot",
    track: "pandas",
    level: 4,
    order: 13,
    title: "City × Category revenue pivot table",
    points: 25,
    dataset: "orders",
    ask: "Build a pivot table with `city` as rows (index), `category` as columns, total `revenue` (`price * qty`) as values, and `0` where a city had no orders in a category. Store the DataFrame in `answer`.",
    hint: "Use `pd.pivot_table(df, values='revenue', index='city', columns='category', aggfunc='sum', fill_value=0)`.",
    starter: `df["revenue"] = df["price"] * df["qty"]\n# Build the city x category revenue pivot table\nanswer = \nprint(answer)\n`,
    checkCode: `
ans = user_ns.get("answer")
tmp = pd.read_csv("orders.csv")
tmp["revenue"] = tmp["price"] * tmp["qty"]
expected = pd.pivot_table(tmp, values="revenue", index="city", columns="category", aggfunc="sum", fill_value=0)
is_df = isinstance(ans, pd.DataFrame)
no_na = is_df and int(ans.isna().sum().sum()) == 0
ok_vals = no_na and set(ans.index) == set(expected.index) and set(ans.columns) == set(expected.columns) and all(
  float(ans.loc[r, c]) == float(expected.loc[r, c]) for r in expected.index for c in expected.columns
)
checks = [
  {"label": "answer is a DataFrame", "ok": is_df, "note": "Use pd.pivot_table(...)."},
  {"label": "Missing cells filled with 0", "ok": no_na, "note": "Pass fill_value=0 to pivot_table."},
  {"label": "All city × category totals match", "ok": ok_vals, "note": "Check index='city', columns='category', values='revenue', aggfunc='sum'."},
]
`,
  },
  {
    id: "pd-4-share",
    track: "pandas",
    level: 4,
    order: 14,
    title: "Category percentage share of revenue",
    points: 25,
    dataset: "orders",
    ask: "Compute each category's **percentage share** of total revenue (0–100, rounded to 1 decimal place). Store the Series in `answer`.",
    hint: "Divide `cat_rev / cat_rev.sum() * 100` and call `.round(1)`.",
    starter: `df["revenue"] = df["price"] * df["qty"]\n# Percentage share of total revenue per category (rounded to 1 decimal)\nanswer = \nprint(answer)\n`,
    checkCode: `
ans = user_ns.get("answer")
tmp = pd.read_csv("orders.csv")
tmp["revenue"] = tmp["price"] * tmp["qty"]
cat = tmp.groupby("category")["revenue"].sum()
expected = (cat / cat.sum() * 100).round(1)
is_s = isinstance(ans, pd.Series)
ok = is_s and set(ans.index) == set(expected.index) and all(abs(float(ans[k]) - float(expected[k])) < 0.15 for k in expected.index)
checks = [
  {"label": "answer is a Series indexed by category", "ok": is_s, "note": "Group by category first."},
  {"label": "Shares sum to ~100%", "ok": is_s and abs(float(ans.sum()) - 100.0) < 0.5, "note": "Multiply the fraction by 100."},
  {"label": "Exact percentage share per category", "ok": ok, "note": f"Expected {expected.to_dict()}."},
]
`,
  },
  {
    id: "pd-4-profit-margin",
    track: "pandas",
    level: 4,
    order: 15,
    title: "Monthly profit margin analysis",
    points: 25,
    dataset: "sales",
    ask: "Using `sales.csv`, calculate `profit = revenue - cost` and `margin = (profit / revenue) * 100`. Find which **months** had a profit margin above **40%**, and store those month names as a list in `answer`.",
    hint: "Compute `df['margin'] = (df['revenue'] - df['cost']) / df['revenue'] * 100`, then `df[df['margin'] > 40]['month'].tolist()`.",
    starter: `# Find months where profit margin ((revenue - cost) / revenue * 100) > 40%\nanswer = \nprint(answer)\n`,
    checkCode: `
ans = user_ns.get("answer")
tmp = pd.read_csv("sales.csv")
tmp["margin"] = (tmp["revenue"] - tmp["cost"]) / tmp["revenue"] * 100
expected = tmp[tmp["margin"] > 40]["month"].tolist()
ok = isinstance(ans, list) and ans == expected
checks = [
  {"label": "answer is a list of month names", "ok": isinstance(ans, list), "note": "Return a Python list using .tolist()."},
  {"label": f"Matches months with margin > 40% ({expected})", "ok": ok, "note": f"Expected {expected}, got {ans!r}."},
]
`,
  },
  {
    id: "pd-4-at-risk",
    track: "pandas",
    level: 4,
    order: 16,
    title: "Identify students needing support",
    points: 25,
    dataset: "students",
    ask: "Find students whose average score across `python`, `sql`, and `stats` is **below 75** OR whose `attendance` is **below 80**. Store a DataFrame with only `['name', 'batch', 'attendance']` sorted by `attendance` ascending in `answer`.",
    hint: "Use `|` for OR between two conditions, select `['name', 'batch', 'attendance']`, and sort by `'attendance'`.",
    starter: `# Students with avg score < 75 OR attendance < 80\n# Keep ['name', 'batch', 'attendance'] sorted by attendance ascending\nanswer = \nprint(answer)\n`,
    checkCode: `
ans = user_ns.get("answer")
tmp = pd.read_csv("students.csv")
tmp["avg"] = tmp[["python", "sql", "stats"]].mean(axis=1)
expected = tmp[(tmp["avg"] < 75) | (tmp["attendance"] < 80)][["name", "batch", "attendance"]].sort_values("attendance")
is_df = isinstance(ans, pd.DataFrame)
ok_cols = is_df and list(ans.columns) == ["name", "batch", "attendance"]
ok_rows = ok_cols and ans["name"].tolist() == expected["name"].tolist()
checks = [
  {"label": "answer is a DataFrame with exact 3 columns", "ok": ok_cols, "note": "Keep columns ['name', 'batch', 'attendance'] in order."},
  {"label": "Correct students sorted by attendance ascending", "ok": ok_rows, "note": f"Expected {expected['name'].tolist()}."},
]
`,
  },

  /* ===================== MATPLOTLIB LEVEL 1 (15 pts each) ===================== */
  {
    id: "mpl-1-line",
    track: "matplotlib",
    level: 1,
    order: 1,
    title: "Monthly revenue line chart",
    points: 15,
    dataset: "sales",
    ask: "Plot `month` on the x-axis and `revenue` on the y-axis as a **line chart** using `plt.plot(...)`. Add a clear **title**, **x-axis label**, and **y-axis label**.",
    hint: "Use `plt.plot(df['month'], df['revenue'], marker='o')`, then `plt.title(...)`, `plt.xlabel(...)`, `plt.ylabel(...)`.",
    starter: `# df is already loaded from sales.csv, and plt (matplotlib.pyplot) is imported\nplt.plot(df["month"], df["revenue"], marker="o")\n# Add title, xlabel, and ylabel below\n\nplt.show()\n`,
    checkCode: `
figs = plt.get_fignums()
ax = plt.gcf().axes[0] if figs and plt.gcf().axes else None
has_line = ax is not None and len(ax.lines) >= 1 and len(ax.lines[0].get_ydata()) == 6
has_title = ax is not None and bool(ax.get_title().strip())
has_labels = ax is not None and bool(ax.get_xlabel().strip()) and bool(ax.get_ylabel().strip())
checks = [
  {"label": "Drew a line chart with 6 monthly points", "ok": has_line, "note": "Call plt.plot(df['month'], df['revenue'])."},
  {"label": "Added a chart title", "ok": has_title, "note": "Add plt.title('Monthly Revenue')."},
  {"label": "Added both X and Y axis labels", "ok": has_labels, "note": "Add plt.xlabel(...) and plt.ylabel(...)."},
]
`,
  },
  {
    id: "mpl-1-bar",
    track: "matplotlib",
    level: 1,
    order: 2,
    title: "Monthly orders bar chart",
    points: 15,
    dataset: "sales",
    ask: "Create a **vertical bar chart** (`plt.bar`) showing `orders` for each `month`. Include a **title** and **y-axis label**.",
    hint: "Call `plt.bar(df['month'], df['orders'])`, `plt.title(...)`, and `plt.ylabel(...)`.",
    starter: `# Create a vertical bar chart of month vs orders\n\nplt.show()\n`,
    checkCode: `
figs = plt.get_fignums()
ax = plt.gcf().axes[0] if figs and plt.gcf().axes else None
bars = [p for p in (ax.patches if ax else []) if hasattr(p, "get_height") and p.get_height() > 0]
has_bars = len(bars) == 6
has_title = ax is not None and bool(ax.get_title().strip())
has_ylabel = ax is not None and bool(ax.get_ylabel().strip())
checks = [
  {"label": "Drew 6 vertical bars (one per month)", "ok": has_bars, "note": "Use plt.bar(df['month'], df['orders'])."},
  {"label": "Added a chart title", "ok": has_title, "note": "Add plt.title(...)."},
  {"label": "Added a Y-axis label", "ok": has_ylabel, "note": "Add plt.ylabel('Orders')."},
]
`,
  },
  {
    id: "mpl-1-barh",
    track: "matplotlib",
    level: 1,
    order: 3,
    title: "Horizontal bar chart of student Python scores",
    points: 15,
    dataset: "students",
    ask: "Sort `students.csv` by `python` score ascending and draw a **horizontal bar chart** (`plt.barh`) with `name` on the y-axis and `python` on the x-axis. Add a title and x-axis label.",
    hint: "Sort with `s = df.sort_values('python')`, then `plt.barh(s['name'], s['python'])`.",
    starter: `# Sort students by python score and plot a horizontal bar chart\ns = df.sort_values("python")\n\nplt.show()\n`,
    checkCode: `
figs = plt.get_fignums()
ax = plt.gcf().axes[0] if figs and plt.gcf().axes else None
bars = [p for p in (ax.patches if ax else []) if hasattr(p, "get_width") and p.get_width() > 0]
has_barh = len(bars) == 10 and all(p.get_width() > p.get_height() for p in bars)
has_title = ax is not None and bool(ax.get_title().strip())
has_xlabel = ax is not None and bool(ax.get_xlabel().strip())
checks = [
  {"label": "Drew 10 horizontal bars", "ok": has_barh, "note": "Use plt.barh(s['name'], s['python'])."},
  {"label": "Added a chart title", "ok": has_title, "note": "Add plt.title(...)."},
  {"label": "Added an X-axis label", "ok": has_xlabel, "note": "Add plt.xlabel('Python Score')."},
]
`,
  },

  /* ===================== MATPLOTLIB LEVEL 2 (20 pts each) ===================== */
  {
    id: "mpl-2-multiline",
    track: "matplotlib",
    level: 2,
    order: 4,
    title: "Revenue vs Cost comparison",
    points: 20,
    dataset: "sales",
    ask: "Plot **both** `revenue` and `cost` against `month` on the same chart. Give each line a `label=...`, display a **legend** (`plt.legend()`), and add a title.",
    hint: "Call `plt.plot(df['month'], df['revenue'], label='Revenue')` and `plt.plot(df['month'], df['cost'], label='Cost')`, then `plt.legend()`.",
    starter: `# Plot revenue and cost on the same chart with a legend\n\nplt.show()\n`,
    checkCode: `
figs = plt.get_fignums()
ax = plt.gcf().axes[0] if figs and plt.gcf().axes else None
two_lines = ax is not None and len(ax.lines) >= 2
has_legend = ax is not None and ax.get_legend() is not None and len(ax.get_legend().get_texts()) >= 2
has_title = ax is not None and bool(ax.get_title().strip())
checks = [
  {"label": "Plotted 2 lines (Revenue & Cost)", "ok": two_lines, "note": "Call plt.plot(...) twice on the same figure."},
  {"label": "Added a legend with 2 labels", "ok": has_legend, "note": "Pass label='...' to each plot and call plt.legend()."},
  {"label": "Added a chart title", "ok": has_title, "note": "Add plt.title(...)."},
]
`,
  },
  {
    id: "mpl-2-hist",
    track: "matplotlib",
    level: 2,
    order: 5,
    title: "Distribution of Python scores",
    points: 20,
    dataset: "students",
    ask: "Plot a **histogram** (`plt.hist`) of the `python` scores using `bins=5` and `edgecolor='white'`. Add a title and x-axis label.",
    hint: "Use `plt.hist(df['python'], bins=5, edgecolor='white')`.",
    starter: `# Draw a histogram of df['python'] with 5 bins\n\nplt.show()\n`,
    checkCode: `
figs = plt.get_fignums()
ax = plt.gcf().axes[0] if figs and plt.gcf().axes else None
bars = [p for p in (ax.patches if ax else []) if hasattr(p, "get_height")]
ok_hist = len(bars) == 5 and sum(p.get_height() for p in bars) == 10
has_title = ax is not None and bool(ax.get_title().strip())
has_xlabel = ax is not None and bool(ax.get_xlabel().strip())
checks = [
  {"label": "Drew a 5-bin histogram covering all 10 students", "ok": ok_hist, "note": "Use plt.hist(df['python'], bins=5)."},
  {"label": "Added a title", "ok": has_title, "note": "Add plt.title(...)."},
  {"label": "Added an X-axis label", "ok": has_xlabel, "note": "Add plt.xlabel('Python Score')."},
]
`,
  },
  {
    id: "mpl-2-scatter",
    track: "matplotlib",
    level: 2,
    order: 6,
    title: "Ad Spend vs Revenue scatter plot",
    points: 20,
    dataset: "sales",
    ask: "Draw a **scatter plot** (`plt.scatter`) with `ad_spend` on the x-axis and `revenue` on the y-axis. Add a title, x-axis label, y-axis label, and grid lines (`plt.grid(True)`).",
    hint: "Use `plt.scatter(df['ad_spend'], df['revenue'], s=80)` and `plt.grid(True)`.",
    starter: `# Scatter plot of ad_spend vs revenue with grid and labels\n\nplt.show()\n`,
    checkCode: `
figs = plt.get_fignums()
ax = plt.gcf().axes[0] if figs and plt.gcf().axes else None
has_scatter = ax is not None and len(ax.collections) >= 1 and len(ax.collections[0].get_offsets()) == 6
has_labels = ax is not None and bool(ax.get_title().strip()) and bool(ax.get_xlabel().strip()) and bool(ax.get_ylabel().strip())
has_grid = ax is not None and (any(l.get_visible() for l in ax.get_xgridlines()) or any(l.get_visible() for l in ax.get_ygridlines()))
checks = [
  {"label": "Drew a scatter plot with 6 points", "ok": has_scatter, "note": "Use plt.scatter(df['ad_spend'], df['revenue'])."},
  {"label": "Added title, xlabel, and ylabel", "ok": has_labels, "note": "Label both axes and set a title."},
  {"label": "Turned on grid lines", "ok": has_grid, "note": "Call plt.grid(True)."},
]
`,
  },

  /* ===================== MATPLOTLIB LEVEL 3 (25 pts each) ===================== */
  {
    id: "mpl-3-pie",
    track: "matplotlib",
    level: 3,
    order: 7,
    title: "Revenue share pie chart",
    points: 25,
    dataset: "orders",
    ask: "Group `orders.csv` by `category` to get total revenue (`price * qty`), then plot a **pie chart** (`plt.pie`) with category labels and percentage text (`autopct='%1.1f%%'`). Add a title.",
    hint: "Compute `cat = df.groupby('category')['revenue'].sum()`, then `plt.pie(cat.values, labels=cat.index, autopct='%1.1f%%')`.",
    starter: `df["revenue"] = df["price"] * df["qty"]\ncat = df.groupby("category")["revenue"].sum()\n# Draw a pie chart with labels and autopct percentages\n\nplt.show()\n`,
    checkCode: `
figs = plt.get_fignums()
ax = plt.gcf().axes[0] if figs and plt.gcf().axes else None
from matplotlib.patches import Wedge
wedges = [p for p in (ax.patches if ax else []) if isinstance(p, Wedge)]
has_pie = len(wedges) == 4
has_pct = ax is not None and any("%" in t.get_text() for t in ax.texts)
has_title = ax is not None and bool(ax.get_title().strip())
checks = [
  {"label": "Drew a 4-slice pie chart", "ok": has_pie, "note": "Use plt.pie(cat.values, labels=cat.index, ...)."},
  {"label": "Displayed percentage labels (autopct)", "ok": has_pct, "note": "Pass autopct='%1.1f%%' to plt.pie."},
  {"label": "Added a chart title", "ok": has_title, "note": "Add plt.title(...)."},
]
`,
  },
  {
    id: "mpl-3-boxplot",
    track: "matplotlib",
    level: 3,
    order: 8,
    title: "Compare subject scores with a box plot",
    points: 25,
    dataset: "students",
    ask: "Create a **box plot** (`plt.boxplot`) comparing the distributions of `python`, `sql`, and `stats` side by side. Label the 3 boxes on the x-axis and add a title.",
    hint: "Use `plt.boxplot([df['python'], df['sql'], df['stats']], tick_labels=['Python', 'SQL', 'Stats'])` (or `labels=...`).",
    starter: `# Compare python, sql, and stats distributions using plt.boxplot\n\nplt.show()\n`,
    checkCode: `
figs = plt.get_fignums()
ax = plt.gcf().axes[0] if figs and plt.gcf().axes else None
# A boxplot of 3 series draws at least 15 lines (boxes, whiskers, caps, medians)
has_box = ax is not None and len(ax.lines) >= 15
ticks = [t.get_text().strip() for t in (ax.get_xticklabels() if ax else []) if t.get_text().strip()]
has_labels = len(ticks) >= 3 and any("python" in t.lower() or "sql" in t.lower() for t in ticks)
has_title = ax is not None and bool(ax.get_title().strip())
checks = [
  {"label": "Drew box plots for all 3 subjects", "ok": has_box, "note": "Pass [df['python'], df['sql'], df['stats']] to plt.boxplot."},
  {"label": "Labeled the 3 subjects on X-axis", "ok": has_labels, "note": "Pass labels=['Python', 'SQL', 'Stats'] or tick_labels=[...]."},
  {"label": "Added a chart title", "ok": has_title, "note": "Add plt.title(...)."},
]
`,
  },
  {
    id: "mpl-3-styled",
    track: "matplotlib",
    level: 3,
    order: 9,
    title: "Styled profit trend with markers & reference line",
    points: 25,
    dataset: "sales",
    ask: "Compute `profit = revenue - cost`. Plot monthly `profit` as a **styled line** with markers (`marker='o'`), add a horizontal dashed **average line** (`plt.axhline(profit.mean(), linestyle='--')`), add a legend and title.",
    hint: "Use `profit = df['revenue'] - df['cost']`, `plt.plot(df['month'], profit, marker='o', label='Profit')`, `plt.axhline(profit.mean(), linestyle='--', label='Average')`, `plt.legend()`.",
    starter: `profit = df["revenue"] - df["cost"]\n# Plot monthly profit with markers + dashed average line + legend\n\nplt.show()\n`,
    checkCode: `
figs = plt.get_fignums()
ax = plt.gcf().axes[0] if figs and plt.gcf().axes else None
has_marker = ax is not None and any(l.get_marker() not in ("None", "none", "", None) for l in ax.lines)
has_ref = ax is not None and len(ax.lines) >= 2
has_legend = ax is not None and ax.get_legend() is not None
has_title = ax is not None and bool(ax.get_title().strip())
checks = [
  {"label": "Plotted profit line with visible markers", "ok": has_marker, "note": "Pass marker='o' (or 's', '^') to plt.plot."},
  {"label": "Added average reference line (axhline)", "ok": has_ref, "note": "Call plt.axhline(profit.mean(), linestyle='--', label='Average')."},
  {"label": "Added legend and title", "ok": has_legend and has_title, "note": "Call plt.legend() and plt.title(...)."},
]
`,
  },

  /* ===================== MATPLOTLIB LEVEL 4 (30 pts each) ===================== */
  {
    id: "mpl-4-subplots",
    track: "matplotlib",
    level: 4,
    order: 10,
    title: "1×2 side-by-side dashboard",
    points: 30,
    dataset: "sales",
    ask: "Use `fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10, 4))`. On `ax1`, draw a **line chart** of `revenue` by `month`. On `ax2`, draw a **bar chart** of `orders` by `month`. Give both subplots titles!",
    hint: "Use `ax1.plot(...)`, `ax1.set_title(...)`, `ax2.bar(...)`, `ax2.set_title(...)`, and `plt.tight_layout()`.",
    starter: `fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10, 4))\n# Left subplot: line chart of revenue\n# Right subplot: bar chart of orders\n\nplt.tight_layout()\nplt.show()\n`,
    checkCode: `
figs = plt.get_fignums()
axes = plt.gcf().axes if figs else []
has_two = len(axes) == 2
ok_left = has_two and len(axes[0].lines) >= 1 and bool(axes[0].get_title().strip())
ok_right = has_two and len([p for p in axes[1].patches if hasattr(p, "get_height") and p.get_height() > 0]) == 6 and bool(axes[1].get_title().strip())
checks = [
  {"label": "Created 2 side-by-side subplots", "ok": has_two, "note": "Use plt.subplots(1, 2, figsize=(10, 4))."},
  {"label": "Left subplot has line chart + title", "ok": ok_left, "note": "Use ax1.plot(...) and ax1.set_title(...)."},
  {"label": "Right subplot has 6-bar chart + title", "ok": ok_right, "note": "Use ax2.bar(...) and ax2.set_title(...)."},
]
`,
  },
  {
    id: "mpl-4-annotate",
    track: "matplotlib",
    level: 4,
    order: 11,
    title: "Highlight peak revenue with annotation",
    points: 30,
    dataset: "sales",
    ask: "Plot `revenue` by `month` as a line chart, then add an **annotation** (`plt.annotate`) or text label pointing out the peak month (`Jun`, revenue `220`). Include a title and axis labels.",
    hint: "Call `plt.annotate('Peak: 220', xy=('Jun', 220), xytext=('Apr', 210), arrowprops=dict(arrowstyle='->'))`.",
    starter: `# Plot revenue by month and annotate the peak month (Jun = 220)\n\nplt.show()\n`,
    checkCode: `
figs = plt.get_fignums()
ax = plt.gcf().axes[0] if figs and plt.gcf().axes else None
has_line = ax is not None and len(ax.lines) >= 1
has_text = ax is not None and len(ax.texts) >= 1 and any(bool(t.get_text().strip()) for t in ax.texts)
has_labels = ax is not None and bool(ax.get_title().strip()) and bool(ax.get_ylabel().strip())
checks = [
  {"label": "Plotted monthly revenue line", "ok": has_line, "note": "Call plt.plot(df['month'], df['revenue'])."},
  {"label": "Added peak annotation / text callout", "ok": has_text, "note": "Use plt.annotate(...) or plt.text(...) to highlight the peak."},
  {"label": "Added title and Y-axis label", "ok": has_labels, "note": "Add plt.title(...) and plt.ylabel(...)."},
]
`,
  },
  {
    id: "mpl-4-pandas-combo",
    track: "matplotlib",
    level: 4,
    order: 12,
    title: "Pandas + Matplotlib: City revenue bar chart",
    points: 30,
    dataset: "orders",
    ask: "First use Pandas to compute `revenue = price * qty` and group by `city` (sorted highest to lowest). Then plot a **bar chart** of total revenue per city with a title, y-axis label, and value labels on top of each bar (or grid).",
    hint: "Compute `city_rev = df.groupby('city')['revenue'].sum().sort_values(ascending=False)` and plot `plt.bar(city_rev.index, city_rev.values)` with `plt.grid(axis='y')`.",
    starter: `df["revenue"] = df["price"] * df["qty"]\n# 1. Group total revenue by city (highest first)\n# 2. Plot a bar chart with title, ylabel, and grid or bar labels\n\nplt.show()\n`,
    checkCode: `
figs = plt.get_fignums()
ax = plt.gcf().axes[0] if figs and plt.gcf().axes else None
bars = [p for p in (ax.patches if ax else []) if hasattr(p, "get_height") and p.get_height() > 0]
heights = sorted([round(p.get_height()) for p in bars], reverse=True)
tmp = pd.read_csv("orders.csv")
tmp["revenue"] = tmp["price"] * tmp["qty"]
expected = sorted(tmp.groupby("city")["revenue"].sum().tolist(), reverse=True)
ok_bars = len(bars) == 4 and heights == expected
has_labels = ax is not None and bool(ax.get_title().strip()) and bool(ax.get_ylabel().strip())
has_extra = ax is not None and (len(ax.texts) >= 4 or any(l.get_visible() for l in ax.get_ygridlines()))
checks = [
  {"label": "Plotted exact total revenue for all 4 cities", "ok": ok_bars, "note": f"Expected bar heights {expected}."},
  {"label": "Added title and Y-axis label", "ok": has_labels, "note": "Add plt.title(...) and plt.ylabel(...)."},
  {"label": "Added grid lines or bar value labels", "ok": has_extra, "note": "Add plt.grid(axis='y') or plt.text(...) above each bar."},
]
`,
  },
];

export const isDataTrack = (v: string): v is DataTrackId => v === "pandas" || v === "matplotlib";
export const tasksFor = (track: DataTrackId) => DATA_TASKS.filter((t) => t.track === track).sort((a, b) => a.order - b.order);
export const taskById = (id: string) => DATA_TASKS.find((t) => t.id === id) ?? null;
export const trackTotalPoints = (track: DataTrackId) => tasksFor(track).reduce((s, t) => s + t.points, 0);
export const ALL_DA_POINTS = DATA_TASKS.reduce((s, t) => s + t.points, 0);

/** How many questions in a level must be solved to unlock the next level (at least 2, or half rounded up). */
export const neededToUnlock = (count: number) => Math.min(count, Math.max(2, Math.ceil(count * 0.5)));

export const CHART_START = "__CC_CHART_START__";
export const CHART_END = "__CC_CHART_END__";
export const TABLE_START = "__CC_TABLE_START__";
export const TABLE_END = "__CC_TABLE_END__";
export const CHECK_START = "__CC_CHECK_START__";
export const CHECK_END = "__CC_CHECK_END__";

export interface TableOutput {
  kind: "dataframe" | "series";
  columns: string[];
  indexName: string;
  rows: { index: string; values: string[] }[];
  shape: [number, number];
  truncated: boolean;
}

/**
 * Wraps the student's Python code with the preloaded dataset, Jupyter-style
 * last-expression display (with rich DataFrame/Series table serialization),
 * and headless Matplotlib PNG capture. Optional `priorCode` runs earlier notebook
 * cells into the shared kernel namespace before running `userCode`.
 */
export function buildDataLabScript(
  task: DataTask,
  userCode: string,
  includeCheck: boolean,
  priorCode = "",
): string {
  const ds = DATASETS[task.dataset];
  const isPlot = task.track === "matplotlib";
  const csvJson = JSON.stringify(ds.csv);
  const priorJson = JSON.stringify(priorCode);
  const userJson = JSON.stringify(userCode);
  const checkJson = JSON.stringify(task.checkCode);

  return [
    "import ast, io, json, base64, contextlib, traceback",
    "import numpy as np",
    "import pandas as pd",
    isPlot ? "import matplotlib\nmatplotlib.use('Agg')\nimport matplotlib.pyplot as plt\nplt.show = lambda *a, **k: None" : "plt = None",
    `_CSV = ${csvJson}`,
    `with open(${JSON.stringify(ds.filename)}, 'w', encoding='utf-8') as _f:\n    _f.write(_CSV)`,
    "df = pd.read_csv(io.StringIO(_CSV))",
    "user_ns = {'pd': pd, 'np': np, 'df': df, 'io': io" + (isPlot ? ", 'plt': plt" : "") + "}",
    "def _to_table(obj):",
    "    if isinstance(obj, pd.DataFrame):",
    "        head = obj.head(30)",
    "        return {",
    "            'kind': 'dataframe',",
    "            'columns': [str(c) for c in head.columns.tolist()],",
    "            'indexName': str(head.index.name or ''),",
    "            'rows': [{'index': str(idx), 'values': ['NaN' if pd.isna(v) else str(v) for v in row]} for idx, row in zip(head.index.tolist(), head.values.tolist())],",
    "            'shape': [int(obj.shape[0]), int(obj.shape[1])],",
    "            'truncated': int(obj.shape[0]) > 30,",
    "        }",
    "    if isinstance(obj, pd.Series):",
    "        head = obj.head(30)",
    "        return {",
    "            'kind': 'series',",
    "            'columns': [str(obj.name or 'value')],",
    "            'indexName': str(head.index.name or ''),",
    "            'rows': [{'index': str(idx), 'values': ['NaN' if pd.isna(v) else str(v)]} for idx, v in zip(head.index.tolist(), head.values.tolist())],",
    "            'shape': [int(len(obj)), 1],",
    "            'truncated': int(len(obj)) > 30,",
    "        }",
    "    return None",
    "def _exec_jupyter(src, ns):",
    "    tree = ast.parse(src, filename='cell.py', mode='exec')",
    "    last_val = None",
    "    if tree.body and isinstance(tree.body[-1], ast.Expr):",
    "        last_expr = ast.Expression(tree.body.pop().value)",
    "        if tree.body:",
    "            exec(compile(tree, 'cell.py', 'exec'), ns)",
    "        last_val = eval(compile(last_expr, 'cell.py', 'eval'), ns)",
    "    else:",
    "        exec(compile(tree, 'cell.py', 'exec'), ns)",
    "    return last_val",
    "_buf = io.StringIO()",
    "_err = None",
    "_last_val = None",
    "try:",
    `    _prior = ${priorJson}`,
    "    if _prior.strip():",
    "        with contextlib.redirect_stdout(io.StringIO()):",
    "            exec(compile(_prior, 'prior_cells.py', 'exec'), user_ns)",
    isPlot ? "        plt.close('all')" : "",
    "    with contextlib.redirect_stdout(_buf):",
    `        _last_val = _exec_jupyter(${userJson}, user_ns)`,
    "except Exception:",
    "    _err = traceback.format_exc()",
    "captured_out = _buf.getvalue()",
    "_table = _to_table(_last_val)",
    "if _table is None and _last_val is None and 'answer' in user_ns:",
    "    _table = _to_table(user_ns.get('answer'))",
    "if _last_val is not None and _table is None and not captured_out.strip():",
    "    captured_out = repr(_last_val) + '\\n'",
    "if captured_out:",
    "    print(captured_out, end='' if captured_out.endswith('\\n') else '\\n')",
    "if _table is not None:",
    `    print('${TABLE_START}' + json.dumps(_table) + '${TABLE_END}')`,
    isPlot
      ? [
          "if plt.get_fignums():",
          "    _img = io.BytesIO()",
          "    plt.gcf().savefig(_img, format='png', dpi=115, bbox_inches='tight')",
          `    print('${CHART_START}' + base64.b64encode(_img.getvalue()).decode('ascii') + '${CHART_END}')`,
        ].join("\n")
      : "",
    includeCheck
      ? [
          "if _err:",
          `    print('${CHECK_START}' + json.dumps({'passed': False, 'checks': [{'label': 'Code runs without errors', 'ok': False, 'note': _err.strip().splitlines()[-1]}]}) + '${CHECK_END}')`,
          "else:",
          "    _chk_ns = {'pd': pd, 'np': np, 'df': user_ns.get('df', df), 'plt': plt, 'user_ns': user_ns, 'captured_out': captured_out, 'checks': []}",
          "    try:",
          `        exec(compile(${checkJson}, 'check.py', 'exec'), _chk_ns)`,
          "        _checks = _chk_ns.get('checks', [])",
          "        _passed = bool(_checks) and all(bool(c.get('ok')) for c in _checks)",
          `        print('${CHECK_START}' + json.dumps({'passed': _passed, 'checks': _checks}) + '${CHECK_END}')`,
          "    except Exception as _ce:",
          `        print('${CHECK_START}' + json.dumps({'passed': False, 'checks': [{'label': 'Verification check', 'ok': False, 'note': str(_ce)}]}) + '${CHECK_END}')`,
        ].join("\n")
      : "if _err:\n    import sys\n    print(_err, file=sys.stderr)",
  ]
    .filter(Boolean)
    .join("\n");
}

/** Parses markers out of Python stdout so the UI gets clean text, optional rich table, optional PNG chart, and optional check results. */
export function parseDataLabOutput(stdout: string): {
  text: string;
  table: TableOutput | null;
  chartPng: string | null;
  check: { passed: boolean; checks: CheckItem[] } | null;
} {
  let text = stdout;
  let table: TableOutput | null = null;
  let chartPng: string | null = null;
  let check: { passed: boolean; checks: CheckItem[] } | null = null;

  const tableRe = new RegExp(`${TABLE_START}([\\s\\S]+?)${TABLE_END}`);
  const tm = text.match(tableRe);
  if (tm) {
    try {
      table = JSON.parse(tm[1]!) as TableOutput;
    } catch {
      // ignore malformed JSON
    }
    text = text.replace(tableRe, "").trim();
  }

  const chartRe = new RegExp(`${CHART_START}([A-Za-z0-9+/=\\s]+?)${CHART_END}`);
  const cm = text.match(chartRe);
  if (cm) {
    chartPng = cm[1]!.replace(/\s+/g, "");
    text = text.replace(chartRe, "").trim();
  }

  const checkRe = new RegExp(`${CHECK_START}([\\s\\S]+?)${CHECK_END}`);
  const km = text.match(checkRe);
  if (km) {
    try {
      const parsed = JSON.parse(km[1]!) as { passed?: boolean; checks?: CheckItem[] };
      if (Array.isArray(parsed.checks)) {
        check = { passed: Boolean(parsed.passed), checks: parsed.checks };
      }
    } catch {
      // ignore malformed JSON
    }
    text = text.replace(checkRe, "").trim();
  }

  return { text, table, chartPng, check };
}
