# Making Your Own Tables
> Creating a database and tables, choosing the right type for each column, adding simple rules, and bringing in a CSV file.
part: Behind the tables
---
## Why an analyst should know this
Most days you'll read tables that someone else made. But soon you'll get a file and want to put it in a database yourself. Also, when you know how a table is made, you understand why it sometimes behaves strangely.

## Make a home, then a cupboard
A **database** is a home for tables. First make the home and step inside:

```sql
CREATE DATABASE my_cafe;
USE my_cafe;
```

You do this once on your own computer. Now a table. You tell SQL three things: the table's name, its columns, and **what kind of thing** goes in each:

```run lone
CREATE TABLE snacks (
  id       INT,
  name     VARCHAR(50),
  price    INT,
  added_on DATE
);

INSERT INTO snacks VALUES
  (1, 'Vada Pav', 25, '2026-04-01'),
  (2, 'Kachori',  20, '2026-04-02');

SELECT * FROM snacks;
```

`CREATE TABLE` built an empty cupboard with four drawers. `INSERT INTO` put two things in. And SELECT you know well.

::: class
In your kitchen, the jar marked "sugar" holds sugar. If someone pours salt into it, the tea tells you. A column's type is that label. Put text into a number column, and MySQL says no before your tea is spoiled.
:::

## Five types are enough to begin
| Type | For | Example |
|---|---|---|
| `INT` | Whole numbers | Quantity, age |
| `DECIMAL(10,2)` | Exact numbers with a point, like money | 149.50 |
| `VARCHAR(50)` | Text, up to 50 letters | A name |
| `DATE` | A day | 2026-04-01 |
| `DATETIME` | A day and a time | 2026-04-01 09:30:00 |

Three tips that save real pain:

- **Phone numbers and PIN codes are text.** You'll never add two phone numbers. And as a number, `098260` loses its first zero.
- **Money is DECIMAL, not FLOAT.** FLOAT keeps *almost* the right number, and the paise go missing.
- **Store the date of birth, not the age.** Age is wrong again after one birthday.

## Rules that protect your data
Rules are called **constraints**. The table itself refuses bad data, so you have less to clean later:

```run lone
CREATE TABLE snacks (
  id       INT PRIMARY KEY AUTO_INCREMENT,
  name     VARCHAR(50) NOT NULL UNIQUE,
  price    INT CHECK (price > 0),
  category VARCHAR(20) DEFAULT 'Snack'
);

INSERT INTO snacks (name, price) VALUES ('Vada Pav', 25), ('Kachori', 20);

SELECT * FROM snacks;
```

We gave only names and prices. The table filled in the rest.

| Rule | It says |
|---|---|
| `PRIMARY KEY` | This is the row's own number. Never empty, never repeated |
| `AUTO_INCREMENT` | Give the next number by yourself |
| `NOT NULL` | This can't be left empty |
| `UNIQUE` | No two rows may have the same value |
| `CHECK (...)` | Only accept values that pass this test |
| `DEFAULT` | If nobody says anything, write this |

Let's try to cheat:

```run lone fails
CREATE TABLE snacks (name VARCHAR(50), price INT CHECK (price > 0));
INSERT INTO snacks VALUES ('Kachori', -20);
```

Caught at the door.

## Connecting tables
A **foreign key** rule says: "This number must exist over there." This is how `orders` was connected to `items`:

```run lone fails
CREATE TABLE items  (id INT PRIMARY KEY, name VARCHAR(50));
CREATE TABLE orders (
  id      INT PRIMARY KEY,
  item_id INT,
  FOREIGN KEY (item_id) REFERENCES items(id)
);
INSERT INTO items  VALUES (1, 'Poha');
INSERT INTO orders VALUES (1, 99);
```

There's no item 99, so MySQL won't take an order for it. No more orders for ghosts.

## Changing or removing a table
```run lone
CREATE TABLE snacks (id INT, name VARCHAR(50));
ALTER TABLE snacks ADD COLUMN price INT;
ALTER TABLE snacks RENAME COLUMN name TO snack_name;
DESCRIBE snacks;
```

`ALTER TABLE` changes the cupboard. `DESCRIBE` shows you how it's built, which is also the fastest way to understand a table you've just met.

::: mistake
`DROP TABLE snacks;` removes the table **and everything in it**. There's no recycle bin. `TRUNCATE TABLE snacks;` keeps the cupboard but empties it. On a real company database, don't type either unless you're asked to, and you've checked twice.
:::

## Bringing in a CSV file
A **CSV** is a simple text file with commas between the values. Excel can save one. The easy way to bring it into MySQL:

1. In Excel: **File**, **Save As**, and choose **CSV UTF-8**.
2. In MySQL Workbench, right-click your database's tables and choose **Table Data Import Wizard**.
3. Pick the file, check the type it guessed for each column, and finish.
4. Check it: `SELECT COUNT(*)` should match the rows in Excel, without the heading row.

The fourth step is the one people skip. Then they find out in front of the boss that 200 rows never arrived.

## Practice
::: try Make a table for your own expenses: what, how much, and when. Add three rows, then show the total.
```run lone
CREATE TABLE expenses (
  id       INT PRIMARY KEY AUTO_INCREMENT,
  what     VARCHAR(50) NOT NULL,
  amount   DECIMAL(10,2) NOT NULL,
  spent_on DATE NOT NULL
);
INSERT INTO expenses (what, amount, spent_on) VALUES
  ('Auto',   60,  '2026-04-01'),
  ('Lunch',  120, '2026-04-01'),
  ('Books',  450, '2026-04-03');
SELECT SUM(amount) AS total FROM expenses;
```
Do this with your real expenses for a week. Your own data is the best teacher.
:::
::: ask Which type would you give to: a bill of ₹149.50, an Aadhaar number, a joining date?
`DECIMAL(10,2)`, `VARCHAR(12)` and `DATE`. Aadhaar has only digits, but you'll never do a sum with it.
:::

### A "stupid" question: why must I say how long a name may be?
It's a promise in both directions. You tell the database what to expect, and it stops the person who pastes a whole letter into the field "city". Choose generously. A surname has never become shorter.

