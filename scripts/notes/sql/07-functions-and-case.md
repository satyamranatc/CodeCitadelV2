# Cleaning Messy Data
> Fixing spaces, capitals and numbers stored as text, filling gaps, finding repeated rows, and making your own labels with CASE.
part: Answers from numbers
---
## Real data is never clean
The café started a feedback form, and people typed their own names. This is what came in:

```run lone
CREATE TABLE feedback (id INT, name VARCHAR(30), phone VARCHAR(20), spent VARCHAR(10));
INSERT INTO feedback VALUES
  (1, 'asha',    '98260-11111', '40'),
  (2, ' Asha ',  '9826011111',  '50'),
  (3, 'RAVI',    '98260 22222', '60'),
  (4, 'Meera',   NULL,          'forty');

SELECT name, COUNT(*) AS times FROM feedback GROUP BY name;
```

We know there are three people. SQL sees four, because `asha` and ` Asha ` with a space in front aren't the same text.

Analysts often say that cleaning takes more time than analysing. It isn't a boring extra. Wrong spelling in, wrong total out.

::: class
Before you cook dal, you spread it on a plate and pick out the small stones. Nobody praises you for it. But everybody notices if you skip it.
:::

## Small machines for text
A **function** is a small machine. Something goes in, something better comes out. The table itself doesn't change.

| Machine | What it does | Example |
|---|---|---|
| `TRIM(x)` | Removes spaces at both ends | `' Asha '` becomes `'Asha'` |
| `UPPER(x)`, `LOWER(x)` | All capitals, or all small | `'RAVI'` becomes `'ravi'` |
| `REPLACE(x, old, new)` | Swaps one thing for another | Remove every `-` |
| `LEFT(x, n)` | The first n letters | `'Masala'`, 3 gives `'Mas'` |
| `CONCAT(a, b)` | Sticks pieces together | `'Hello '` and `'Asha'` |
| `CHAR_LENGTH(x)` | Counts the letters | `'Poha'` gives 4 |

You can put one machine inside another. The inside one works first:

```run lone
SELECT TRIM('  Asha ')                              AS no_spaces,
       LOWER(TRIM('  ASHA '))                       AS small_and_clean,
       REPLACE(REPLACE('98260-11 111', '-', ''), ' ', '') AS only_digits,
       CONCAT('Hello ', 'Asha', '!')                AS greeting;
```

Now make "Asha" out of any kind of typing: first letter big, the rest small.

```run lone
CREATE TABLE feedback (id INT, name VARCHAR(30));
INSERT INTO feedback VALUES (1, 'asha'), (2, ' Asha '), (3, 'RAVI'), (4, 'Meera');

SELECT CONCAT(UPPER(LEFT(TRIM(name), 1)),
              LOWER(SUBSTRING(TRIM(name), 2))) AS clean_name,
       COUNT(*) AS times
FROM feedback
GROUP BY clean_name;
```

`SUBSTRING(x, 2)` means "from the second letter to the end". And now there are three people, as there should be.

## Numbers that are really text
Files often bring numbers as text. Text sorts like words, so `'100'` comes before `'20'`, because 1 comes before 2. `CAST` turns text into a real number:

```run lone
CREATE TABLE t (bill VARCHAR(10));
INSERT INTO t VALUES ('100'), ('20'), ('9');

SELECT bill FROM t ORDER BY bill;
SELECT bill FROM t ORDER BY CAST(bill AS SIGNED);
```

For numbers you already have, `ROUND(x, 2)` rounds, `CEIL(x)` goes up and `FLOOR(x)` goes down.

## Filling the gaps
You met `COALESCE` already. It takes the first value that isn't empty:

```run
SELECT id, COALESCE(customer, 'Walk-in') AS customer, item
FROM sales
WHERE id BETWEEN 3 AND 6;
```

::: mistake
Filling every gap with 0. A missing rating is not a 0-star rating. If you write `COALESCE(rating, 0)` and take the average, your lovely café suddenly looks terrible. Fill a gap only when you know what it means.
:::

## Your own labels with CASE
A list of bills like 20, 60 and 160 is hard to read. People like labels: Small, Medium, Big. `CASE` is SQL's "if this, then that":

```run
SELECT id, quantity * price AS bill,
       CASE
         WHEN quantity * price >= 80 THEN 'Big'
         WHEN quantity * price >= 50 THEN 'Medium'
         ELSE 'Small'
       END AS size
FROM sales
WHERE id <= 8;
```

It reads from the top and stops at the **first** yes. So put the biggest number first. If `>= 50` came first, a ₹160 bill would be called Medium.

Now group by your own label. How many bills of each size?

```run
SELECT CASE
         WHEN quantity * price >= 80 THEN 'Big'
         WHEN quantity * price >= 50 THEN 'Medium'
         ELSE 'Small'
       END AS size,
       COUNT(*)              AS bills,
       SUM(quantity * price) AS money
FROM sales
GROUP BY size
ORDER BY money DESC;
```

Seven big bills bring more than half of the money. The owner will like that sentence.

## A small report with columns side by side
CASE inside SUM is a favourite trick of analysts. It makes columns out of rows, like a pivot table:

```run
SELECT item,
       SUM(CASE WHEN pay_by = 'UPI'  THEN quantity * price ELSE 0 END) AS upi,
       SUM(CASE WHEN pay_by = 'Cash' THEN quantity * price ELSE 0 END) AS cash,
       SUM(CASE WHEN pay_by = 'Card' THEN quantity * price ELSE 0 END) AS card
FROM sales
GROUP BY item
ORDER BY item;
```

Read one line of it: "If this bill was UPI, add the money. If not, add 0."

## Catching repeated rows
The same sale entered twice makes the total too big. Group by what should be different, and look for more than one:

```run lone
CREATE TABLE entries (bill_no INT, item VARCHAR(20), amount INT);
INSERT INTO entries VALUES (101, 'Poha', 30), (102, 'Samosa', 15), (102, 'Samosa', 15), (103, 'Cookie', 25);

SELECT bill_no, COUNT(*) AS copies
FROM entries
GROUP BY bill_no
HAVING COUNT(*) > 1;
```

### A "stupid" question: why don't they simply write it correctly the first time?
Because they're people, on a phone, in a hurry. *Aap bhi aise hi likhte ho.* It won't get better by complaining. Make a form that helps them, and until then: clean.

::: remember
Four checks for every new table: **empty cells** (`IS NULL`), **repeated rows** (`HAVING COUNT(*) > 1`), **strange spellings** (`DISTINCT`) and **strange numbers** (`MIN` and `MAX`).
:::

## Practice
::: try Write one line for each item on the menu, like: "Poha costs Rs 30".
```run
SELECT CONCAT(name, ' costs Rs ', price) AS menu_line
FROM items;
```
:::
::: try Label every customer: under 25 is "Student", 25 to 34 is "Young", and the rest are "Family". How many of each?
```run
SELECT CASE
         WHEN age < 25  THEN 'Student'
         WHEN age <= 34 THEN 'Young'
         ELSE 'Family'
       END AS kind,
       COUNT(*) AS people
FROM customers
GROUP BY kind
ORDER BY people DESC, kind;
```
:::
::: ask A column called city has Indore, indore, INDORE and Indor. Which of these can LOWER fix?
The first three. They all become `indore`. But `Indor` is a spelling mistake, and no machine can guess that safely. You fix it with a CASE, or better, ask the person who owns the data.
:::
