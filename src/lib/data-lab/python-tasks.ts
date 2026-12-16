import type { PythonTask } from ".";

/** The notebook questions, in the order they are done. A question keeps its id for good, because a student's progress is stored under it. */
export const PYTHON_TASKS: PythonTask[] = [
  /* ---- Level 1: Meet pandas ---- */
  {
    id: "pd-read", level: 1,
    title: "Open your first file",
    dataset: "students", fresh: true,
    ask: "Your teacher sent you a marks sheet called `students.csv`. Open it with pandas, keep it in a variable called `df`, then **print** it. `pd` is already there for you: it is the short name everyone uses for pandas.",
    hints: ["A CSV is a plain sheet: rows, and commas between the cells. pandas has a command that reads one, and its name says so: `read_csv`.", "Write `df = pd.read_csv('students.csv')`, and on the next line `print(df)`."],
    starter: "# 1. Read the file into df\n\n# 2. Print it\n",
    check: `
ans = user_ns.get("answer")
checks = [
  {"label": "df holds the sheet", "ok": same(user_ns.get('df'), raw), "note": "Start the line with df = and read 'students.csv'. Mind the quotes around the name."},
  {"label": "You printed it", "ok": shown(raw), "note": "Add print(df) on the last line."},
]
`,
  },
  {
    id: "pd-head", level: 1,
    title: "Look at the top",
    dataset: "students",
    ask: "A real file can have a lakh rows, so nobody reads all of it. They look at the top. Show the **first 5 rows** of `df`.",
    hints: ["The top of a table is called its head.", "Write `print(df.head())`. With nothing in the brackets you get 5 rows."],
    starter: "# df is already loaded from students.csv\n",
    check: `
ans = user_ns.get("answer")
checks = [
  {"label": "The first 5 rows are on the screen", "ok": shown(raw.head()), "note": "Use df.head() and print it, or leave it alone on the last line."},
]
`,
  },
  {
    id: "pd-tail", level: 1,
    title: "Look at the bottom",
    dataset: "students",
    ask: "New rows are added at the bottom, so that is where you check whether today's entry was saved. Show only the **last 3 rows** of `df`.",
    hints: ["If the top is the head, the bottom is the tail. You can say how many rows you want inside the brackets.", "Write `print(df.tail(3))`."],
    starter: "# df is already loaded from students.csv\n",
    check: `
ans = user_ns.get("answer")
checks = [
  {"label": "The last 3 rows are on the screen", "ok": shown(raw.tail(3)), "note": "Use df.tail with 3 inside the brackets, and print it."},
]
`,
  },
  {
    id: "pd-1-shape", level: 1,
    title: "Count rows and columns",
    dataset: "orders",
    ask: "Find the total number of rows in `df` and store it as an integer in `answer`.",
    hints: ["A DataFrame knows its own size. Which Python function tells you how long something is?", "Use `len(df)` or `df.shape[0]`."],
    starter: `# df is already loaded from orders.csv\n# Store the number of rows in answer\nanswer = ...\nprint(answer)\n`,
    check: `
ans = user_ns.get("answer")
checks = [
  {"label": "answer is defined", "ok": ans is not None, "note": "Assign your result to the variable named answer."},
  {"label": "Correct row count (12)", "ok": ans == 12, "note": f"Expected 12, got {ans!r}."},
]
`,
  },
  {
    id: "pd-columns", level: 1,
    title: "What is in this sheet?",
    dataset: "students",
    ask: "Before you use a column you must know its exact name. Store the **names of all the columns** as a list in `answer`.",
    hints: ["`df.columns` holds the names. It is not a plain list yet.", "Use `df.columns.tolist()`."],
    starter: "answer = ...\nprint(answer)\n",
    check: `
ans = user_ns.get("answer")
checks = [
  {"label": "answer is a list", "ok": isinstance(ans, list), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "It has every column name, in order", "ok": isinstance(ans, list) and ans == raw.columns.tolist(), "note": "There are 6 names, from name to attendance."},
]
`,
  },
  {
    id: "pd-one-col", level: 1,
    title: "Take out one column",
    dataset: "students",
    ask: "You want to call out the names, nothing else. Take the **`name` column** out of `df` and store it in `answer`.",
    hints: ["Think of `df` as a cupboard and the column name as the label on a drawer. Square brackets open the drawer.", "Write `answer = df['name']`."],
    starter: "answer = ...\nprint(answer)\n",
    check: `
ans = user_ns.get("answer")
checks = [
  {"label": "answer is one column (a Series)", "ok": isinstance(ans, pd.Series), "note": f"answer is a {type(ans).__name__} at the moment. One pair of brackets gives one column."},
  {"label": "It is the name column", "ok": same(ans, raw['name']), "note": "Use the exact name: name."},
]
`,
  },
  {
    id: "pd-types", level: 1,
    title: "Numbers or words?",
    dataset: "students",
    ask: "You can add marks, but you can't add names. pandas keeps a **type** for every column: `int64` is a whole number. Store the types of all the columns in `answer`.",
    hints: ["The word for a kind of data is dtype. Every table keeps its own, for all the columns.", "Use `df.dtypes`, with no brackets at the end."],
    starter: "answer = ...\nprint(answer)\n",
    check: `
ans = user_ns.get("answer")
checks = [
  {"label": "answer has the type of every column", "ok": isinstance(ans, pd.Series) and ans.to_dict() == raw.dtypes.to_dict(), "note": "Use df.dtypes. It has no brackets because it is something the table has, not something it does."},
]
`,
  },
  {
    id: "pd-max", level: 1,
    title: "Who scored the most?",
    dataset: "students",
    ask: "Find the **highest `python` mark** in the class and store that number in `answer`.",
    hints: ["Take out the column first, then ask it for its biggest value.", "Use `df['python'].max()`. `min()`, `sum()` and `mean()` work the same way."],
    starter: "answer = ...\nprint(answer)\n",
    check: `
ans = user_ns.get("answer")
checks = [
  {"label": "answer is one number", "ok": np.ndim(ans) == 0 and isinstance(ans, (int, float, np.number)), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "It is the highest Python mark", "ok": same(ans, raw['python'].max()), "note": "Look down the python column in your data. The biggest is above 90."},
]
`,
  },
  {
    id: "pd-average", level: 1,
    title: "The class average",
    dataset: "students",
    ask: "The principal wants one number: the **average `attendance`**. Round it to 1 decimal place and store it in `answer`.",
    hints: ["The average is also called the mean. `round(number, 1)` keeps one digit after the point.", "Use `round(df['attendance'].mean(), 1)`."],
    starter: "answer = ...\nprint(answer)\n",
    check: `
ans = user_ns.get("answer")
checks = [
  {"label": "answer is the average attendance", "ok": np.ndim(ans) == 0 and abs(float(ans) - raw['attendance'].mean()) < 0.06, "note": "Add all the attendance values and divide by 10. mean() does it for you."},
  {"label": "It is rounded to 1 decimal place", "ok": np.ndim(ans) == 0 and float(ans) == round(float(ans), 1), "note": "Put the whole thing inside round( , 1)."},
]
`,
  },
  {
    id: "pd-describe", level: 1,
    title: "Everything in one go",
    dataset: "students",
    ask: "Count, average, lowest, highest: you could ask one by one, or ask once. Store the **summary of all the number columns** in `answer`.",
    hints: ["You want pandas to describe the table to you.", "Use `df.describe()`. The row called 50% is the middle student."],
    starter: "answer = ...\nprint(answer)\n",
    check: `
ans = user_ns.get("answer")
checks = [
  {"label": "answer is the summary table", "ok": isinstance(ans, pd.DataFrame) and same(ans, raw.describe()), "note": "Use df.describe() with nothing inside the brackets."},
]
`,
  },
  {
    id: "pd-build", level: 1,
    title: "Build a table yourself",
    dataset: "none",
    ask: "Make a DataFrame with two columns, `name` and `marks`, and three rows: **Asha 82**, **Ravi 67** and **Meera 91**. Store it in `answer`.",
    hints: ["A DataFrame can be made from a dictionary. Each key becomes a column.", "Use `pd.DataFrame({'name': ['Asha', 'Ravi', 'Meera'], 'marks': [82, 67, 91]})`."],
    starter: `answer = ...\nprint(answer)\n`,
    check: `
ans = user_ns.get("answer")
want = pd.DataFrame({'name': ['Asha', 'Ravi', 'Meera'], 'marks': [82, 67, 91]})
checks = [
  {"label": "answer is a DataFrame", "ok": isinstance(ans, pd.DataFrame), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "Both columns and all three rows are right", "ok": same(ans, want), "note": "Check the spelling of the columns, and keep the rows in the order given."},
]
`,
  },
  {
    id: "pd-save", level: 1,
    title: "Save your work",
    dataset: "students",
    ask: "The other way round: from pandas back to a file. Save `df` as **`backup.csv`**, without the row numbers on the left.",
    hints: ["You read with `read_csv`. Writing is `to_csv`.", "Use `df.to_csv('backup.csv', index=False)`. Without `index=False`, the row numbers become an extra column."],
    starter: "# Save df, then read the new file back to be sure\n",
    check: `
ans = user_ns.get("answer")
import os
back = pd.read_csv("backup.csv") if os.path.exists("backup.csv") else None
checks = [
  {"label": "backup.csv was saved", "ok": back is not None, "note": "Use df.to_csv('backup.csv', index=False)."},
  {"label": "It has the same rows and columns as df", "ok": back is not None and same(back, raw), "note": "There is an extra column of row numbers. Add index=False."},
]
`,
  },

  /* ---- Level 2: Pick, filter and sort ---- */
  {
    id: "pd-pick", level: 2,
    title: "Pick two columns",
    dataset: "orders",
    ask: "Keep only the columns `city` and `price`, in that order. Store the smaller table in `answer`.",
    hints: ["One pair of brackets gives one column. For several columns, pass a list.", "Use `df[['city', 'price']]`, with two pairs of brackets."],
    starter: `# df is already loaded from orders.csv\nanswer = ...\nprint(answer)\n`,
    check: `
ans = user_ns.get("answer")
want = raw[['city', 'price']]
checks = [
  {"label": "answer is a DataFrame", "ok": isinstance(ans, pd.DataFrame), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "It has only city and price, for all 12 orders", "ok": same(ans, want), "note": "Expected two columns, city first."},
]
`,
  },
  {
    id: "pd-row", level: 2,
    title: "Read one row",
    dataset: "orders",
    ask: "Someone calls about the **very first order** in the file. Take that whole row out of `df` and store it in `answer`.",
    hints: ["Rows are picked by their place with `iloc`. Counting starts at 0, not 1.", "Use `df.iloc[0]`."],
    starter: "answer = ...\nprint(answer)\n",
    check: `
ans = user_ns.get("answer")
checks = [
  {"label": "answer is one row", "ok": isinstance(ans, pd.Series) and len(ans) == 7, "note": f"answer is a {type(ans).__name__} at the moment. Use a single number inside the brackets."},
  {"label": "It is the first order, number 101", "ok": isinstance(ans, pd.Series) and ans.get('order_id') == 101, "note": "The first row is number 0."},
]
`,
  },
  {
    id: "pd-1-filter", level: 2,
    title: "Filter orders from Pune",
    dataset: "orders",
    ask: "Filter `df` to keep only rows where `city` is `'Pune'`, and store the filtered DataFrame in `answer`.",
    hints: ["First ask a yes or no question of the whole column, then use the answers to pick rows.", "Use boolean indexing: `df[df['city'] == 'Pune']`."],
    starter: `# Filter rows where city is 'Pune'\nanswer = ...\nprint(answer)\n`,
    check: `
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
    id: "pd-cheap", level: 2,
    title: "Orders under ₹800",
    dataset: "orders",
    ask: "Keep only the orders where `price` is **less than 800**. Store them in `answer`.",
    hints: ["Ask the column a yes or no question: `df['price'] < 800`.", "Put the question inside the brackets: `df[df['price'] < 800]`."],
    starter: "answer = ...\nprint(answer)\n",
    check: `
ans = user_ns.get("answer")
checks = [
  {"label": "answer is a table", "ok": isinstance(ans, pd.DataFrame), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "Only prices below 800 are left", "ok": isinstance(ans, pd.DataFrame) and same(ans, raw[raw['price'] < 800]), "note": "Five orders should stay. An order of exactly 800 does not count."},
]
`,
  },
  {
    id: "pd-isin", level: 2,
    title: "Two cities at once",
    dataset: "orders",
    ask: "The delivery van only goes to **Pune and Delhi**. Keep the orders from those two cities and store them in `answer`.",
    hints: ["Writing two questions works, but there is a shorter way: ask whether the city is in a list.", "Use `df[df['city'].isin(['Pune', 'Delhi'])]`."],
    starter: "answer = ...\nprint(answer)\n",
    check: `
ans = user_ns.get("answer")
checks = [
  {"label": "answer is a table", "ok": isinstance(ans, pd.DataFrame), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "Every order from Pune and Delhi is there, and no other", "ok": isinstance(ans, pd.DataFrame) and same(ans.sort_index(), raw[raw['city'].isin(['Pune', 'Delhi'])]), "note": "Six orders should stay."},
]
`,
  },
  {
    id: "pd-1-top-price", level: 2,
    title: "Top 3 most expensive items",
    dataset: "orders",
    ask: "Sort `df` by `price` from highest to lowest and store the top 3 rows in `answer`.",
    hints: ["Sort by price with the biggest first, then keep the first three rows.", "Use `df.sort_values('price', ascending=False).head(3)` or `df.nlargest(3, 'price')`."],
    starter: `# Get the 3 rows with the highest price\nanswer = ...\nprint(answer[["order_id", "category", "price"]])\n`,
    check: `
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
    id: "pd-1-unique", level: 2,
    title: "Count orders per category",
    dataset: "orders",
    ask: "Count how many orders belong to each `category` using `value_counts()` and store the resulting Series in `answer`.",
    hints: ["pandas has one method that counts how often each value appears.", "Call `df['category'].value_counts()`."],
    starter: `# Count orders in each category\nanswer = ...\nprint(answer)\n`,
    check: `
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
  {
    id: "pd-new-col", level: 2,
    title: "Add a column of your own",
    dataset: "orders",
    ask: "Every order also pays **₹50 for delivery**. Add a new column to `df` called `to_pay`, which is `price` plus 50.",
    hints: ["Write to a column that doesn't exist yet, and pandas makes it.", "Use `df['to_pay'] = df['price'] + 50`."],
    starter: "# Add the column, then look at the top rows\n\nprint(df.head())\n",
    check: `
ans = user_ns.get("answer")
checks = [
  {"label": "df has a column called to_pay", "ok": df is not None and 'to_pay' in df.columns, "note": "Check the spelling: to_pay, with an underscore."},
  {"label": "It is price plus 50 in every row", "ok": df is not None and 'to_pay' in df.columns and same(df['to_pay'], raw['price'] + 50), "note": "The first order costs 1200, so it should be 1250."},
]
`,
  },

  /* ---- Level 3: NumPy ---- */
  {
    id: "np-from-df", level: 3,
    title: "What is inside a column?",
    dataset: "students",
    ask: "Surprise: you have been using NumPy all along. Under every pandas column of numbers sits a **NumPy array**, a fast row of values. Take it out of the `python` column and store it in `answer`.",
    hints: ["pandas can hand you the plain values, without the row numbers on the left.", "Use `df['python'].to_numpy()`."],
    starter: "# np is the short name for NumPy. It is ready, like pd.\nanswer = ...\nprint(answer)\n",
    check: `
ans = user_ns.get("answer")
checks = [
  {"label": "answer is a NumPy array", "ok": isinstance(ans, np.ndarray), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "It has the 10 Python marks", "ok": same(ans, raw['python'].to_numpy()), "note": "Take the python column, and nothing else."},
]
`,
  },
  {
    id: "np-build", level: 3,
    title: "Make an array yourself",
    dataset: "none",
    ask: "Turn the list `steps`, the steps you walked each day, into a **NumPy array**. Store it in `answer`.",
    hints: ["There is one function for it, and it is simply called `array`.", "Use `np.array(steps)`."],
    starter: "steps = [4200, 7800, 6100, 9000, 5300]\n\nanswer = ...\nprint(answer)\n",
    check: `
ans = user_ns.get("answer")
checks = [
  {"label": "answer is a NumPy array", "ok": isinstance(ans, np.ndarray), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "It has all five values", "ok": same(ans, np.array([4200, 7800, 6100, 9000, 5300])), "note": "Give np.array the whole list."},
]
`,
  },
  {
    id: "np-discount", level: 3,
    title: "Ten percent off every price",
    dataset: "none",
    ask: "Turn the list `prices` into a NumPy array, then take **10% off every price** in one line. Store the new array in `answer`.",
    hints: ["An array does maths on all its values at once, so you don't need a loop.", "Use `np.array(prices) * 0.9`."],
    starter: `prices = [1200, 450, 800, 350]\n\nanswer = ...\nprint(answer)\n`,
    check: `
ans = user_ns.get("answer")
want = np.array([1080.0, 405.0, 720.0, 315.0])
checks = [
  {"label": "answer is a NumPy array", "ok": isinstance(ans, np.ndarray), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "Every price is 10% lower", "ok": same(ans, want), "note": "1200 should become 1080. Multiply the whole array by 0.9."},
]
`,
  },
  {
    id: "np-slice", level: 3,
    title: "Only the first three days",
    dataset: "none",
    ask: "From the array `steps`, take the **first three values** and store them in `answer`.",
    hints: ["Square brackets with a colon cut out a piece: `[from:to]`. The end is not included.", "Use `steps[:3]`."],
    starter: "steps = np.array([4200, 7800, 6100, 9000, 5300])\n\nanswer = ...\nprint(answer)\n",
    check: `
ans = user_ns.get("answer")
checks = [
  {"label": "The first three values are there", "ok": same(ans, np.array([4200, 7800, 6100])), "note": "You should get 4200, 7800 and 6100."},
]
`,
  },
  {
    id: "np-range", level: 3,
    title: "The table of 5",
    dataset: "none",
    ask: "Make the numbers **5, 10, 15 and so on up to 50** without typing them. Store the array in `answer`.",
    hints: ["`np.arange(start, stop, step)` counts for you. It stops just before the stop.", "Use `np.arange(5, 51, 5)`."],
    starter: "answer = ...\nprint(answer)\n",
    check: `
ans = user_ns.get("answer")
checks = [
  {"label": "answer is a NumPy array", "ok": isinstance(ans, np.ndarray), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "It goes from 5 to 50 in steps of 5", "ok": same(ans, np.arange(5, 51, 5)), "note": "If 50 is missing, your stop is too early. It must be a little past 50."},
]
`,
  },
  {
    id: "np-above", level: 3,
    title: "Marks above the average",
    dataset: "none",
    ask: "Make a NumPy array from `marks`. Store only the marks that are **higher than the average** in `answer`, in the same order.",
    hints: ["Ask `arr > arr.mean()`. It answers True or False for each value.", "Put that question inside square brackets: `arr[arr > arr.mean()]`."],
    starter: `marks = [82, 67, 91, 55, 78, 88]\narr = np.array(marks)\n\nanswer = ...\nprint(answer)\n`,
    check: `
ans = user_ns.get("answer")
want = np.array([82, 91, 78, 88])
checks = [
  {"label": "answer is a NumPy array", "ok": isinstance(ans, np.ndarray), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "Only the marks above the average are kept", "ok": same(ans, want), "note": "The average is about 76.8, so four marks should stay."},
]
`,
  },
  {
    id: "np-where", level: 3,
    title: "Pass or fail",
    dataset: "none",
    ask: "Give each mark a label: `'Pass'` for **60 or more**, `'Fail'` for less. Store the array of labels in `answer`.",
    hints: ["`np.where(question, if_yes, if_no)` answers for every value at once.", "Use `np.where(marks >= 60, 'Pass', 'Fail')`."],
    starter: "marks = np.array([82, 45, 60, 91, 38])\n\nanswer = ...\nprint(answer)\n",
    check: `
ans = user_ns.get("answer")
checks = [
  {"label": "There is a label for each mark", "ok": np.shape(ans) == (5,), "note": "You should have five labels."},
  {"label": "60 and above is Pass, the rest Fail", "ok": np.shape(ans) == (5,) and list(ans) == ['Pass', 'Fail', 'Pass', 'Pass', 'Fail'], "note": "Exactly 60 is a Pass, so use >= and not >."},
]
`,
  },
  {
    id: "np-grid", level: 3,
    title: "Rows and columns",
    dataset: "none",
    ask: "`marks` is a small grid: **3 students** in rows, **2 tests** in columns. Store the average of **each student** in `answer`.",
    hints: ["`mean()` takes an `axis`. 0 goes down the columns, 1 goes across each row.", "Use `marks.mean(axis=1)`."],
    starter: "marks = np.array([[80, 90], [60, 70], [50, 100]])\n\nanswer = ...\nprint(answer)\n",
    check: `
ans = user_ns.get("answer")
checks = [
  {"label": "There is one average for each student", "ok": np.shape(ans) == (3,), "note": "Three students, so three numbers. With axis=0 you get one for each test instead."},
  {"label": "The averages are right", "ok": same(ans, np.array([85.0, 65.0, 75.0])), "note": "The first student has 80 and 90, so 85."},
]
`,
  },

  /* ---- Level 4: Cleaning: the simple part ---- */
  {
    id: "cl-count-missing", level: 4,
    title: "Find the gaps first",
    dataset: "signups",
    ask: "Before you clean anything, look at the damage. Count the **missing values in every column** of `df` and store the Series in `answer`.",
    hints: ["`df.isna()` marks every empty cell with True. True counts as 1 when you add.", "Use `df.isna().sum()`."],
    starter: `# df is loaded from signups.csv. Open the Data tab and read it first.\nanswer = ...\nprint(answer)\n`,
    check: `
ans = user_ns.get("answer")
want = raw.isna().sum()
checks = [
  {"label": "answer is a Series", "ok": isinstance(ans, pd.Series), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "The count is right for every column", "ok": same(ans, want), "note": "There are gaps in age, fee and marks."},
]
`,
  },
  {
    id: "cl-duplicates", level: 4,
    title: "Remove repeated rows",
    dataset: "signups",
    ask: "Two students were typed in twice. Remove the **repeated rows** and store the clean table in `answer`.",
    hints: ["pandas has one method for this, and it compares whole rows.", "Use `df.drop_duplicates()`."],
    starter: `answer = ...\nprint(len(df), 'rows before')\nprint(answer)\n`,
    check: `
ans = user_ns.get("answer")
want = raw.drop_duplicates()
checks = [
  {"label": "answer is a DataFrame", "ok": isinstance(ans, pd.DataFrame), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "10 rows are left, one for each student", "ok": same(ans, want), "note": "Ravi and Kabir should appear once each."},
]
`,
  },
  {
    id: "cl-names", level: 4,
    title: "Tidy up the names",
    dataset: "signups",
    ask: "Names have extra spaces and random capitals. Make them look like `Asha Verma`: **no spaces at the ends, and a capital for each word**. Store the cleaned `name` column in `answer`.",
    hints: ["Text columns have a `.str` toolbox. Two of its tools, one after the other, do this job.", "Use `df['name'].str.strip().str.title()`."],
    starter: `answer = ...\nprint(answer.tolist())\n`,
    check: `
ans = user_ns.get("answer")
want = raw['name'].str.strip().str.title()
checks = [
  {"label": "answer is a Series", "ok": isinstance(ans, pd.Series), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "Every name is tidy", "ok": same(ans, want), "note": "' asha verma' should become 'Asha Verma', and 'RAVI KUMAR' should become 'Ravi Kumar'."},
]
`,
  },
  {
    id: "cl-rename", level: 4,
    title: "Give columns clearer names",
    dataset: "signups",
    ask: "Rename `joined` to `joined_on` and `fee` to `fee_paid`. Leave every other column as it is, and store the table in `answer`.",
    hints: ["`rename` takes a dictionary: old name first, new name second.", "Use `df.rename(columns={'joined': 'joined_on', 'fee': 'fee_paid'})`."],
    starter: `answer = ...\nprint(answer.columns.tolist())\n`,
    check: `
ans = user_ns.get("answer")
want = raw.rename(columns={'joined': 'joined_on', 'fee': 'fee_paid'})
checks = [
  {"label": "answer is a DataFrame", "ok": isinstance(ans, pd.DataFrame), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "Both columns have their new names and nothing else changed", "ok": same(ans, want), "note": "Check the spelling, and that all 9 columns are still there."},
]
`,
  },
  {
    id: "cl-drop-missing", level: 4,
    title: "Keep rows that have marks",
    dataset: "signups",
    ask: "A report needs marks. Keep only the rows where `marks` is **not missing** and store them in `answer`. A gap in another column is fine.",
    hints: ["`dropna` removes rows with any gap. Tell it which column you care about.", "Use `df.dropna(subset=['marks'])`."],
    starter: `answer = ...\nprint(answer[['name', 'marks']])\n`,
    check: `
ans = user_ns.get("answer")
want = raw.dropna(subset=['marks'])
checks = [
  {"label": "answer is a DataFrame", "ok": isinstance(ans, pd.DataFrame), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "Only the rows without marks are gone", "ok": same(ans, want), "note": "10 rows should be left. If you have fewer, you also dropped rows with a missing age or fee."},
]
`,
  },
  {
    id: "pd-2-missing", level: 4,
    title: "Fill missing ratings",
    dataset: "orders",
    ask: "One order has a missing `rating` (`NaN`). Fill missing values in `df['rating']` with the mean of `df['rating']`, then store the updated `rating` Series in `answer`.",
    hints: ["Work out the average first, then put it wherever a value is missing.", "Use `df['rating'].fillna(df['rating'].mean())`."],
    starter: `# Fill NaN in df['rating'] with the column mean\nanswer = ...\nprint(answer)\n`,
    check: `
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
    id: "cl-age-int", level: 4,
    title: "Fill ages and make them whole numbers",
    dataset: "signups",
    ask: "Missing ages turned the column into decimals. Fill the gaps in `age` with the column's **median**, then change the type to **int**. Store the column in `answer`.",
    hints: ["Two steps: `fillna`, then `astype`. The other order fails, because a gap can't be a whole number.", "Use `df['age'].fillna(df['age'].median()).astype(int)`."],
    starter: `answer = ...\nprint(answer)\n`,
    check: `
ans = user_ns.get("answer")
want = raw['age'].fillna(raw['age'].median()).astype(int)
checks = [
  {"label": "answer is a Series", "ok": isinstance(ans, pd.Series), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "The type is a whole number", "ok": bool(isinstance(ans, pd.Series) and pd.api.types.is_integer_dtype(ans)), "note": "Finish with .astype(int)."},
  {"label": "The gaps are filled with the median, 22", "ok": same(ans, want), "note": "Use median() here. One impossible age pulls the mean far too high."},
]
`,
  },

  /* ---- Level 5: Cleaning: the hard part ---- */
  {
    id: "cl-money", level: 5,
    title: "Turn ₹8,000 into a number",
    dataset: "signups",
    ask: "`fee` is text like `₹8,000`, so it can't be added. Remove the **₹ sign and the comma**, make the column numeric, count a missing fee as **0**, and store the cleaned column in `answer`.",
    hints: ["`.str.replace` can remove one character at a time. Do it twice, then convert the type.", "Try `df['fee'].str.replace('₹', '').str.replace(',', '')`, then `.astype(float)`, then `.fillna(0)`."],
    starter: `answer = ...\nprint(answer.sum())\n`,
    check: `
ans = user_ns.get("answer")
want = raw['fee'].str.replace('₹', '').str.replace(',', '').astype(float).fillna(0)
checks = [
  {"label": "answer is a Series", "ok": isinstance(ans, pd.Series), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "The column can be added up", "ok": bool(isinstance(ans, pd.Series) and pd.api.types.is_numeric_dtype(ans)), "note": "It is still text. Convert it with .astype(float)."},
  {"label": "Every fee is a number and the gap is 0", "ok": same(ans, want), "note": "'₹8,000' should become 8000."},
]
`,
  },
  {
    id: "cl-cities", level: 5,
    title: "One city, four spellings",
    dataset: "signups",
    ask: "`Indore`, `indore `, `INDORE` and `Indor` are the same place. Clean `city` so there are only **Indore, Bhopal and Ujjain**. Store the cleaned column in `answer`.",
    hints: ["Spaces and capitals go the same way as the names did. One real spelling mistake is left after that.", "Finish with `.replace({'Indor': 'Indore'})`. Without `.str`, replace matches the whole cell."],
    starter: `answer = ...\nprint(answer.value_counts())\n`,
    check: `
ans = user_ns.get("answer")
want = raw['city'].str.strip().str.title().replace({'Indor': 'Indore'})
checks = [
  {"label": "answer is a Series", "ok": isinstance(ans, pd.Series), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "Only three clean city names are left", "ok": same(ans, want), "note": "Print answer.unique() to see what is still different."},
]
`,
  },
  {
    id: "cl-dates", level: 5,
    title: "Dates written two ways",
    dataset: "signups",
    ask: "Some dates look like `2026-01-10` and others like `15/01/2026`, where the **day comes first**. Turn `joined` into real dates and store the column in `answer`.",
    hints: ["Read each style on its own with `pd.to_datetime(..., format=..., errors='coerce')`. What doesn't fit becomes a gap.", "Read the first style with `format='%Y-%m-%d'`, then fill its gaps with the second, read with `format='%d/%m/%Y'`."],
    starter: `# Read one style first. errors='coerce' leaves a gap where it doesn't fit.\nfirst = ...\n\nanswer = ...\nprint(answer)\n`,
    check: `
ans = user_ns.get("answer")
want = pd.to_datetime(raw['joined'], format='%Y-%m-%d', errors='coerce').fillna(pd.to_datetime(raw['joined'], format='%d/%m/%Y', errors='coerce'))
checks = [
  {"label": "answer is a Series", "ok": isinstance(ans, pd.Series), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "They are real dates, with none missing", "ok": bool(isinstance(ans, pd.Series) and pd.api.types.is_datetime64_any_dtype(ans) and ans.notna().all()), "note": "Use pd.to_datetime, and check that no value became NaT."},
  {"label": "Every date is right, with the day and month the correct way round", "ok": same(ans, want), "note": "05/02/2026 is 5 February, not 2 May."},
]
`,
  },
  {
    id: "cl-outlier", level: 5,
    title: "Nobody is 210 years old",
    dataset: "signups",
    ask: "An age above 100 is a typing mistake. Replace **impossible and missing ages** with the median of the **sensible** ages only. Store the column in `answer`.",
    hints: ["Make impossible ages into gaps first. Then there is only one problem left to fix.", "Use `ok = df['age'].where(df['age'] <= 100)`, then `ok.fillna(ok.median())`."],
    starter: `answer = ...\nprint(answer.tolist())\n`,
    check: `
ans = user_ns.get("answer")
want = raw['age'].where(raw['age'] <= 100).fillna(raw['age'][raw['age'] <= 100].median())
checks = [
  {"label": "answer is a Series", "ok": isinstance(ans, pd.Series), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "Impossible and missing ages are both replaced", "ok": same(ans, want), "note": "210 should be gone, and the other ages should not change."},
]
`,
  },
  {
    id: "cl-split", level: 5,
    title: "Two facts in one cell",
    dataset: "signups",
    ask: "`course` holds two things, like `Python - Basic`. Split it into two new columns called `subject` and `stage`, and store a table with **just those two** in `answer`.",
    hints: ["`.str.split` with `expand=True` gives a column for each part.", "Use `parts = df['course'].str.split(' - ', expand=True)`, then name them with `parts.columns = ['subject', 'stage']`."],
    starter: `answer = ...\nprint(answer)\n`,
    check: `
ans = user_ns.get("answer")
want = raw['course'].str.split(' - ', expand=True).set_axis(['subject', 'stage'], axis=1)
checks = [
  {"label": "answer is a DataFrame", "ok": isinstance(ans, pd.DataFrame), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "subject and stage are split cleanly", "ok": same(ans, want), "note": "Split on ' - ' with its spaces, or they stay attached to the words."},
]
`,
  },
  {
    id: "cl-group-fill", level: 5,
    title: "Fill a gap with the right average",
    dataset: "signups",
    ask: "A missing mark is best guessed from the student's **own batch**. Remove the repeated rows, then fill each missing mark with the **average of that batch**. Store the `marks` column in `answer`.",
    hints: ["`groupby(...).transform('mean')` gives every row the average of its own group.", "Use `d = df.drop_duplicates()`, then `d['marks'].fillna(d.groupby('batch')['marks'].transform('mean'))`."],
    starter: `d = df.drop_duplicates()\n\nanswer = ...\nprint(answer.round(1).tolist())\n`,
    check: `
ans = user_ns.get("answer")
clean = raw.drop_duplicates()
want = clean['marks'].fillna(clean.groupby('batch')['marks'].transform('mean'))
checks = [
  {"label": "answer is a Series", "ok": isinstance(ans, pd.Series), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "Each gap has the average of its own batch", "ok": same(ans, want), "note": "Arjun is in the morning batch and Meera is in the evening one, so their numbers differ."},
]
`,
  },
  {
    id: "cl-pipeline", level: 5,
    title: "Clean the whole file",
    dataset: "signups",
    ask: "Put it together. Remove repeated rows, tidy `name` and `city` (with `Indor` fixed), and make `fee` a number with a missing fee as **0**. Store a table with only `name`, `city` and `fee` in `answer`.",
    hints: ["Work on a copy, one column at a time, and print after each step.", "Start with `d = df.drop_duplicates().copy()`. Reuse your lines from the questions before this one, and end with `answer = d[['name', 'city', 'fee']]`."],
    starter: `d = df.drop_duplicates().copy()\n\n# 1. name\n# 2. city\n# 3. fee\n\nanswer = ...\nprint(answer)\n`,
    check: `
ans = user_ns.get("answer")
clean = raw.drop_duplicates().copy()
clean['name'] = clean['name'].str.strip().str.title()
clean['city'] = clean['city'].str.strip().str.title().replace({'Indor': 'Indore'})
clean['fee'] = clean['fee'].str.replace('₹', '').str.replace(',', '').astype(float).fillna(0)
want = clean[['name', 'city', 'fee']]
checks = [
  {"label": "answer is a DataFrame", "ok": isinstance(ans, pd.DataFrame), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "10 students, with name, city and fee", "ok": bool(isinstance(ans, pd.DataFrame) and len(ans) == 10 and list(ans.columns) == ['name', 'city', 'fee']), "note": "Drop the repeats first, and keep the three columns in that order."},
  {"label": "Names, cities and fees are all clean", "ok": same(ans, want), "note": "Compare your table with the Data tab, one column at a time."},
]
`,
  },

  /* ---- Level 6: Group and compare ---- */
  {
    id: "pd-2-revenue", level: 6,
    title: "Add a revenue column",
    dataset: "orders",
    ask: "Create a new column `revenue` on `df` equal to `price * qty`, then store the total revenue across all orders in `answer`.",
    hints: ["Two columns can be multiplied like two numbers. pandas does it row by row.", "Write `df['revenue'] = df['price'] * df['qty']` and `answer = df['revenue'].sum()`."],
    starter: `# 1. Add a 'revenue' column (price * qty)\n# 2. Store the total sum of revenue in answer\n\nanswer = ...\nprint(answer)\n`,
    check: `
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
    id: "pd-2-multi-filter", level: 6,
    title: "High-scoring Morning students",
    dataset: "students",
    ask: "From `students.csv`, find students in the `'Morning'` batch who scored **85 or higher** in `python`. Store their names as a Python list in `answer`.",
    hints: ["You need two conditions that are both true. pandas joins them with a symbol, not the word and.", "Combine conditions with `&` and wrap each condition in parentheses: `df[(df['batch'] == 'Morning') & (df['python'] >= 85)]['name'].tolist()`."],
    starter: `# Find Morning batch students with python >= 85\nanswer = ...\nprint(answer)\n`,
    check: `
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
    id: "pd-2-average-score", level: 6,
    title: "Student average score column",
    dataset: "students",
    ask: "Add a column `avg` equal to the mean of `python`, `sql`, and `stats` for each student. Store the **highest** `avg` score rounded to 2 decimal places in `answer`.",
    hints: ["An average across columns, not down them. Look for the axis setting.", "Compute `df['avg'] = df[['python', 'sql', 'stats']].mean(axis=1)` then `round(df['avg'].max(), 2)`."],
    starter: `# Add 'avg' column across python, sql, stats\n# Store the highest avg rounded to 2 decimals in answer\n\nanswer = ...\nprint(answer)\n`,
    check: `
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
  {
    id: "pd-3-city-revenue", level: 6,
    title: "Total revenue by city",
    dataset: "orders",
    ask: "Compute `revenue = price * qty`, then group by `city` to get the **total revenue per city** sorted from highest to lowest. Store the Series in `answer`.",
    hints: ["Make one pile for each city, then add up each pile.", "Create `df['revenue'] = df['price'] * df['qty']`, then `df.groupby('city')['revenue'].sum().sort_values(ascending=False)`."],
    starter: `# Total revenue per city, highest first\ndf["revenue"] = df["price"] * df["qty"]\nanswer = ...\nprint(answer)\n`,
    check: `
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
    id: "pd-3-category-rating", level: 6,
    title: "Average rating per category",
    dataset: "orders",
    ask: "Find the **mean rating** for each `category` rounded to 2 decimal places, and store the Series in `answer`.",
    hints: ["Same idea as city totals, with a mean in place of a sum.", "Use `df.groupby('category')['rating'].mean().round(2)`."],
    starter: `# Mean rating per category, rounded to 2 decimals\nanswer = ...\nprint(answer)\n`,
    check: `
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
    id: "pd-3-batch-agg", level: 6,
    title: "Batch comparison summary",
    dataset: "students",
    ask: "Group `students.csv` by `batch` and compute the **mean** of `python`, `sql`, and `attendance` in a single DataFrame. Store it in `answer`.",
    hints: ["groupby can work on a list of columns at once.", "Use `df.groupby('batch')[['python', 'sql', 'attendance']].mean()`."],
    starter: `# Compare Morning vs Evening average python, sql, and attendance\nanswer = ...\nprint(answer)\n`,
    check: `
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
    id: "pd-3-top-month", level: 6,
    title: "Best revenue month",
    dataset: "orders",
    ask: "Calculate `revenue = price * qty`, group by `month`, and find the **name of the month** (e.g. `'Mar'`) with the highest total revenue. Store that string in `answer`.",
    hints: ["Get the total for each month, then ask for the label of the biggest one, not its value.", "Use `.groupby('month')['revenue'].sum().idxmax()`."],
    starter: `# Find the month name with the highest total revenue\ndf["revenue"] = df["price"] * df["qty"]\nanswer = ...\nprint(answer)\n`,
    check: `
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

  /* ---- Level 7: Analytics ---- */
  {
    id: "an-merge", level: 7,
    title: "Did each city reach its target?",
    dataset: "orders",
    ask: "Merge the total revenue of each city with `targets`. Store a table with `city`, `revenue`, `target` and a True or False column `hit` in `answer`, **sorted by city**. A city hits its target when revenue is **at least** the target.",
    hints: ["Two steps: make a table of city totals, then join `targets` to it on the column they share.", "Use `totals = df.groupby('city', as_index=False)['revenue'].sum()`, then `totals.merge(targets, on='city')`."],
    starter: `targets = pd.DataFrame({'city': ['Pune', 'Mumbai', 'Delhi', 'Bengaluru'], 'target': [5000, 5000, 6000, 5000]})\ndf['revenue'] = df['price'] * df['qty']\n\nanswer = ...\nprint(answer)\n`,
    check: `
ans = user_ns.get("answer")
targets = pd.DataFrame({'city': ['Pune', 'Mumbai', 'Delhi', 'Bengaluru'], 'target': [5000, 5000, 6000, 5000]})
totals = raw.assign(revenue=raw['price'] * raw['qty']).groupby('city', as_index=False)['revenue'].sum().merge(targets, on='city')
want = totals.assign(hit=totals['revenue'] >= totals['target'])
checks = [
  {"label": "answer is a DataFrame", "ok": isinstance(ans, pd.DataFrame), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "Revenue, target and hit are right for all four cities", "ok": same(ans, want), "note": "Sort by city, and keep the columns in the order city, revenue, target, hit."},
]
`,
  },
  {
    id: "pd-4-pivot", level: 7,
    title: "City × Category revenue pivot table",
    dataset: "orders",
    ask: "Build a pivot table with `city` as rows (index), `category` as columns, total `revenue` (`price * qty`) as values, and `0` where a city had no orders in a category. Store the DataFrame in `answer`.",
    hints: ["This is a groupby on two columns, laid out like a spreadsheet. pandas has a function named after the Excel tool.", "Use `pd.pivot_table(df, values='revenue', index='city', columns='category', aggfunc='sum', fill_value=0)`."],
    starter: `df["revenue"] = df["price"] * df["qty"]\n# Build the city x category revenue pivot table\nanswer = ...\nprint(answer)\n`,
    check: `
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
    id: "pd-4-share", level: 7,
    title: "Category percentage share of revenue",
    dataset: "orders",
    ask: "Compute each category's **percentage share** of total revenue (0–100, rounded to 1 decimal place). Store the Series in `answer`.",
    hints: ["Share means one part divided by the whole, times 100.", "Divide `cat_rev / cat_rev.sum() * 100` and call `.round(1)`."],
    starter: `df["revenue"] = df["price"] * df["qty"]\n# Percentage share of total revenue per category (rounded to 1 decimal)\nanswer = ...\nprint(answer)\n`,
    check: `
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
    id: "pd-4-profit-margin", level: 7,
    title: "Monthly profit margin analysis",
    dataset: "sales",
    ask: "Using `sales.csv`, calculate `profit = revenue - cost` and `margin = (profit / revenue) * 100`. Find which **months** had a profit margin above **40%**, and store those month names as a list in `answer`.",
    hints: ["Make the margin a column of its own. The rest is a filter.", "Compute `df['margin'] = (df['revenue'] - df['cost']) / df['revenue'] * 100`, then `df[df['margin'] > 40]['month'].tolist()`."],
    starter: `# Find months where profit margin ((revenue - cost) / revenue * 100) > 40%\nanswer = ...\nprint(answer)\n`,
    check: `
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
    id: "an-growth", level: 7,
    title: "Growth from month to month",
    dataset: "sales",
    ask: "How fast is revenue growing? Work out the **percentage change from the month before**, rounded to **1 decimal place**, with `month` as the index. Store the Series in `answer`. January has nothing before it, so it stays `NaN`.",
    hints: ["pandas has a method for the change from the row above, given as a fraction.", "Use `df.set_index('month')['revenue'].pct_change() * 100`, then round it."],
    starter: `answer = ...\nprint(answer)\n`,
    check: `
ans = user_ns.get("answer")
want = (raw.set_index('month')['revenue'].pct_change() * 100).round(1)
checks = [
  {"label": "answer is a Series", "ok": isinstance(ans, pd.Series), "note": f"answer is a {type(ans).__name__} at the moment."},
  {"label": "Growth is right for every month", "ok": same(ans, want), "note": "February grew by 20.8%. Multiply by 100 and round to 1 place."},
]
`,
  },
  {
    id: "pd-4-at-risk", level: 7,
    title: "Identify students needing support",
    dataset: "students",
    ask: "Find students whose average score across `python`, `sql`, and `stats` is **below 75** OR whose `attendance` is **below 80**. Store a DataFrame with only `['name', 'batch', 'attendance']` sorted by `attendance` ascending in `answer`.",
    hints: ["Either condition is enough here, so this is an or. Keep the filter and the choice of columns as separate steps.", "Use `|` for OR between two conditions, select `['name', 'batch', 'attendance']`, and sort by `'attendance'`."],
    starter: `# Students with avg score < 75 OR attendance < 80\n# Keep ['name', 'batch', 'attendance'] sorted by attendance ascending\nanswer = ...\nprint(answer)\n`,
    check: `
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

  /* ---- Level 8: Matplotlib: first charts ---- */
  {
    id: "mpl-1-line", level: 8,
    title: "Monthly revenue line chart",
    dataset: "sales", plot: true,
    ask: "Plot `month` on the x-axis and `revenue` on the y-axis as a **line chart** using `plt.plot(...)`. Add a clear **title**, **x-axis label**, and **y-axis label**.",
    hints: ["The line is drawn for you. Three more calls name the chart and its two axes.", "Use `plt.plot(df['month'], df['revenue'], marker='o')`, then `plt.title(...)`, `plt.xlabel(...)`, `plt.ylabel(...)`."],
    starter: `# df is already loaded from sales.csv, and plt (matplotlib.pyplot) is imported\nplt.plot(df["month"], df["revenue"], marker="o")\n# Add title, xlabel, and ylabel below\n\nplt.show()\n`,
    check: `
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
    id: "mpl-1-bar", level: 8,
    title: "Monthly orders bar chart",
    dataset: "sales", plot: true,
    ask: "Create a **vertical bar chart** (`plt.bar`) showing `orders` for each `month`. Include a **title** and **y-axis label**.",
    hints: ["Same two columns as a line chart, with a different plt function.", "Call `plt.bar(df['month'], df['orders'])`, `plt.title(...)`, and `plt.ylabel(...)`."],
    starter: `# Create a vertical bar chart of month vs orders\n\nplt.show()\n`,
    check: `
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
    id: "mpl-1-barh", level: 8,
    title: "Horizontal bar chart of student Python scores",
    dataset: "students", plot: true,
    ask: "Sort `students.csv` by `python` score ascending and draw a **horizontal bar chart** (`plt.barh`) with `name` on the y-axis and `python` on the x-axis. Add a title and x-axis label.",
    hints: ["Sort first, so the longest bar ends up on top. The h stands for horizontal.", "Sort with `s = df.sort_values('python')`, then `plt.barh(s['name'], s['python'])`."],
    starter: `# Sort students by python score and plot a horizontal bar chart\ns = df.sort_values("python")\n\nplt.show()\n`,
    check: `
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
  {
    id: "mpl-2-multiline", level: 8,
    title: "Revenue vs Cost comparison",
    dataset: "sales", plot: true,
    ask: "Plot **both** `revenue` and `cost` against `month` on the same chart. Give each line a `label=...`, display a **legend** (`plt.legend()`), and add a title.",
    hints: ["Call plt.plot twice before showing. The legend reads the label of each line.", "Call `plt.plot(df['month'], df['revenue'], label='Revenue')` and `plt.plot(df['month'], df['cost'], label='Cost')`, then `plt.legend()`."],
    starter: `# Plot revenue and cost on the same chart with a legend\n\nplt.show()\n`,
    check: `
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
    id: "mpl-2-hist", level: 8,
    title: "Distribution of Python scores",
    dataset: "students", plot: true,
    ask: "Plot a **histogram** (`plt.hist`) of the `python` scores using `bins=5` and `edgecolor='white'`. Add a title and x-axis label.",
    hints: ["A histogram takes one column and counts how many values fall in each range.", "Use `plt.hist(df['python'], bins=5, edgecolor='white')`."],
    starter: `# Draw a histogram of df['python'] with 5 bins\n\nplt.show()\n`,
    check: `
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
    id: "mpl-2-scatter", level: 8,
    title: "Ad Spend vs Revenue scatter plot",
    dataset: "sales", plot: true,
    ask: "Draw a **scatter plot** (`plt.scatter`) with `ad_spend` on the x-axis and `revenue` on the y-axis. Add a title, x-axis label, y-axis label, and grid lines (`plt.grid(True)`).",
    hints: ["One dot for each month. The first column goes across, the second goes up.", "Use `plt.scatter(df['ad_spend'], df['revenue'], s=80)` and `plt.grid(True)`."],
    starter: `# Scatter plot of ad_spend vs revenue with grid and labels\n\nplt.show()\n`,
    check: `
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

  /* ---- Level 9: Matplotlib: tell the story ---- */
  {
    id: "mpl-3-pie", level: 9,
    title: "Revenue share pie chart",
    dataset: "orders", plot: true,
    ask: "Group `orders.csv` by `category` to get total revenue (`price * qty`), then plot a **pie chart** (`plt.pie`) with category labels and percentage text (`autopct='%1.1f%%'`). Add a title.",
    hints: ["Do the pandas part first, so you have one total for each category. Then draw it.", "Compute `cat = df.groupby('category')['revenue'].sum()`, then `plt.pie(cat.values, labels=cat.index, autopct='%1.1f%%')`."],
    starter: `df["revenue"] = df["price"] * df["qty"]\ncat = df.groupby("category")["revenue"].sum()\n# Draw a pie chart with labels and autopct percentages\n\nplt.show()\n`,
    check: `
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
    id: "mpl-3-boxplot", level: 9,
    title: "Compare subject scores with a box plot",
    dataset: "students", plot: true,
    ask: "Create a **box plot** (`plt.boxplot`) comparing the distributions of `python`, `sql`, and `stats` side by side. Label the 3 boxes on the x-axis and add a title.",
    hints: ["Give it a list of three columns and you get three boxes.", "Use `plt.boxplot([df['python'], df['sql'], df['stats']], tick_labels=['Python', 'SQL', 'Stats'])` (or `labels=...`)."],
    starter: `# Compare python, sql, and stats distributions using plt.boxplot\n\nplt.show()\n`,
    check: `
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
    id: "mpl-3-styled", level: 9,
    title: "Styled profit trend with markers & reference line",
    dataset: "sales", plot: true,
    ask: "Compute `profit = revenue - cost`. Plot monthly `profit` as a **styled line** with markers (`marker='o'`), add a horizontal dashed **average line** (`plt.axhline(profit.mean(), linestyle='--')`), add a legend and title.",
    hints: ["The average is one number, so it needs a line across the whole chart at that height.", "Use `profit = df['revenue'] - df['cost']`, `plt.plot(df['month'], profit, marker='o', label='Profit')`, `plt.axhline(profit.mean(), linestyle='--', label='Average')`, `plt.legend()`."],
    starter: `profit = df["revenue"] - df["cost"]\n# Plot monthly profit with markers + dashed average line + legend\n\nplt.show()\n`,
    check: `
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
  {
    id: "mpl-heatmap", level: 9,
    title: "Which subjects go together?",
    dataset: "students", plot: true,
    ask: "Draw a **heatmap** of how `python`, `sql` and `stats` move together. Work out their correlation, show it with `plt.imshow`, add a **colour bar**, and name the rows and columns. Add a title.",
    hints: ["`df[[...]].corr()` gives a 3 by 3 table. imshow colours each cell by its value.", "Use `c = df[['python', 'sql', 'stats']].corr()`, `plt.imshow(c)`, `plt.colorbar()`, then `plt.xticks(range(3), c.columns)` and the same for `plt.yticks`."],
    starter: `cols = ["python", "sql", "stats"]\nc = ...\n\nplt.show()\n`,
    check: `
axes = plt.gcf().axes if plt.get_fignums() else []
main = axes[0] if axes else None
img = main.images[0] if main is not None and main.images else None
names = [t.get_text() for t in main.get_xticklabels()] if main is not None else []
checks = [
  {"label": "The heatmap shows the three correlations", "ok": img is not None and np.asarray(img.get_array()).shape == (3, 3) and np.allclose(np.asarray(img.get_array(), dtype=float), raw[["python", "sql", "stats"]].corr().values), "note": "Pass the result of .corr() to plt.imshow."},
  {"label": "There is a colour bar", "ok": len(axes) >= 2, "note": "Add plt.colorbar()."},
  {"label": "Each column is named", "ok": all(n in names for n in ["python", "sql", "stats"]), "note": "Use plt.xticks(range(3), c.columns)."},
  {"label": "The chart has a title", "ok": main is not None and bool(main.get_title().strip()), "note": "Add plt.title(...)."},
]
`,
  },
  {
    id: "mpl-4-subplots", level: 9,
    title: "1×2 side-by-side dashboard",
    dataset: "sales", plot: true,
    ask: "Use `fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10, 4))`. On `ax1`, draw a **line chart** of `revenue` by `month`. On `ax2`, draw a **bar chart** of `orders` by `month`. Give both subplots titles!",
    hints: ["Each half of the figure has its own axes. Draw on ax1 and ax2 in place of plt.", "Use `ax1.plot(...)`, `ax1.set_title(...)`, `ax2.bar(...)`, `ax2.set_title(...)`, and `plt.tight_layout()`."],
    starter: `fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10, 4))\n# Left subplot: line chart of revenue\n# Right subplot: bar chart of orders\n\nplt.tight_layout()\nplt.show()\n`,
    check: `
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
    id: "mpl-4-annotate", level: 9,
    title: "Highlight peak revenue with annotation",
    dataset: "sales", plot: true,
    ask: "Plot `revenue` by `month` as a line chart, then add an **annotation** (`plt.annotate`) or text label pointing out the peak month (`Jun`, revenue `220`). Include a title and axis labels.",
    hints: ["An annotation needs the point it is about and the place its words go.", "Call `plt.annotate('Peak: 220', xy=('Jun', 220), xytext=('Apr', 210), arrowprops=dict(arrowstyle='->'))`."],
    starter: `# Plot revenue by month and annotate the peak month (Jun = 220)\n\nplt.show()\n`,
    check: `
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
    id: "mpl-4-pandas-combo", level: 9,
    title: "Pandas + Matplotlib: City revenue bar chart",
    dataset: "orders", plot: true,
    ask: "First use Pandas to compute `revenue = price * qty` and group by `city` (sorted highest to lowest). Then plot a **bar chart** of total revenue per city with a title, y-axis label, and value labels on top of each bar (or grid).",
    hints: ["Two jobs you have done before: totals by city, then a bar chart of them.", "Compute `city_rev = df.groupby('city')['revenue'].sum().sort_values(ascending=False)` and plot `plt.bar(city_rev.index, city_rev.values)` with `plt.grid(axis='y')`."],
    starter: `df["revenue"] = df["price"] * df["qty"]\n# 1. Group total revenue by city (highest first)\n# 2. Plot a bar chart with title, ylabel, and grid or bar labels\n\nplt.show()\n`,
    check: `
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
