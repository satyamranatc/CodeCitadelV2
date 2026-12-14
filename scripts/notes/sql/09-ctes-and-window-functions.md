# CTEs and Window Functions
> Writing long queries in readable steps with WITH, then ranking, running totals and comparing rows without losing any of them.
---
## CTE: give each step a name
By the last chapter our queries had brackets inside brackets. They worked, but reading them was like eating a burger from the middle.

A **CTE**, Common Table Expression, lets you write the steps from top to bottom and name each one. It starts with `WITH`:

```run
WITH paid AS (
  SELECT student_id, SUM(amount) AS total
  FROM payments
  GROUP BY student_id
)
SELECT s.name, paid.total
FROM paid
JOIN students s ON s.id = paid.student_id
WHERE paid.total >= 8000
ORDER BY paid.total DESC, s.name;
```

::: class
A recipe doesn't say "fry the thing you get by grinding the thing you soaked". It says: make the paste. Keep it aside. Now heat the oil. `paid` is the bowl you kept aside.
:::

You can have several, separated by commas, and later ones can use earlier ones. Here's "who still owes fees" again. Compare it with the version in the last chapter:

```run
WITH paid AS (
  SELECT student_id, SUM(amount) AS paid
  FROM payments GROUP BY student_id
),
fees AS (
  SELECT e.student_id, SUM(c.fee) AS fees
  FROM enrollments e JOIN courses c ON c.id = e.course_id
  GROUP BY e.student_id
)
SELECT s.name, fees.fees, paid.paid, fees.fees - paid.paid AS due
FROM students s
JOIN fees ON fees.student_id = s.id
JOIN paid ON paid.student_id = s.id
WHERE fees.fees > paid.paid
ORDER BY due DESC;
```

A CTE lives only for that one query. Nothing is saved.

## The problem window functions solve
"Show every student's marks **beside the average of their course**." Try GROUP BY and you lose the students, because each pile becomes one row.

A **window function** calculates over a group but **keeps every row**.

@art grids
{"items":[{"name":"GROUP BY","head":["course","average"],"rows":[["Python","64.7"],["Java","64.0"]],"tone":[0,1]},{"name":"Window function","head":["course","student","marks","average"],"rows":[["Python","Asha","82","64.7"],["Python","Ravi","67","64.7"],["Python","Kabir","45","64.7"],["Java","Neha","73","64.0"],["Java","Ravi","55","64.0"]],"tone":[0,0,0,1,1]}],"arrows":["against"]}
GROUP BY squeezes each pile into one row. A window function writes the pile's answer beside every row in it.
@end

```run
SELECT c.name AS course, s.name AS student, e.marks,
       ROUND(AVG(e.marks) OVER (PARTITION BY e.course_id), 1) AS course_average
FROM enrollments e
JOIN students s ON s.id = e.student_id
JOIN courses  c ON c.id = e.course_id
WHERE e.marks IS NOT NULL
ORDER BY c.id, e.marks DESC;
```

The magic word is `OVER`. It says "don't squeeze the rows, just look **over** them".

- `OVER ()` looks at all the rows.
- `OVER (PARTITION BY course_id)` looks only at rows of the same course.
- `OVER (ORDER BY …)` looks at rows in an order, which gives us ranks and running totals.

::: class
In an exam hall, you stay in your own seat. But you can look through a window at your whole class and say, "I'm third." GROUP BY calls the entire class to the front and sends back one person. A window function lets everybody stay seated.
:::

## Ranking: three functions, one difference
Meera and Arjun both scored 78 in SQL. What's their rank, and what comes after them? Let's rank all marks:

```run
SELECT s.name, e.marks,
       ROW_NUMBER() OVER (ORDER BY e.marks DESC) AS row_num,
       RANK()       OVER (ORDER BY e.marks DESC) AS rnk,
       DENSE_RANK() OVER (ORDER BY e.marks DESC) AS dense
FROM enrollments e
JOIN students s ON s.id = e.student_id
WHERE e.marks IS NOT NULL
ORDER BY e.marks DESC, row_num
LIMIT 7;
```

| Function | On a tie | After the tie | Like |
|---|---|---|---|
| `ROW_NUMBER()` | Different numbers anyway | 1, 2, 3, 4, 5, 6 | Tokens at a bank |
| `RANK()` | Same number | Skips: 4, 4, **6** | Olympic medals |
| `DENSE_RANK()` | Same number | Doesn't skip: 4, 4, **5** | Salary levels |

In the Olympics, if two people share gold, nobody gets silver. That's `RANK`.

::: mistake
Calling your column `rank`. It's a reserved word in MySQL 8 and gives a confusing syntax error. Use `rnk` or `place`.
:::

### Top one in every group
"Show the topper of each course." This is the question window functions were born for. Rank inside each course, then keep the 1s:

```run
WITH ranked AS (
  SELECT e.*, RANK() OVER (PARTITION BY course_id ORDER BY marks DESC) AS place
  FROM enrollments e
  WHERE marks IS NOT NULL
)
SELECT c.name AS course, s.name AS topper, r.marks
FROM ranked r
JOIN courses  c ON c.id = r.course_id
JOIN students s ON s.id = r.student_id
WHERE r.place = 1
ORDER BY c.id;
```

Why the CTE? Because windows are worked out in the SELECT step, **after** WHERE. You can't write `WHERE RANK() … = 1` directly. Change `= 1` to `<= 3` and you have the top three.

## Running totals
"How much had we collected by the end of each payment?" Add `ORDER BY` inside OVER, and SUM grows as it goes down:

@art window
Each total adds its own row and everything above it.
@end

```run
SELECT paid_on, amount,
       SUM(amount) OVER (ORDER BY paid_on, id) AS so_far
FROM payments
ORDER BY paid_on, id;
```

Your bank passbook works exactly like this. The balance column is a running total.

### Choosing the window's size
By default the window runs from the first row to the current one. You can set it yourself. An average of this payment and the two before it, called a **moving average**:

```run
SELECT paid_on, amount,
       ROUND(AVG(amount) OVER (
         ORDER BY paid_on, id
         ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
       )) AS last_three
FROM payments
ORDER BY paid_on, id
LIMIT 5;
```

Share market charts use this to smooth out daily jumps.

## LAG and LEAD: looking at the neighbour
`LAG` gives you the value from the row **before**. `LEAD` gives the one **after**. Month-on-month growth becomes simple:

```run
WITH monthly AS (
  SELECT MONTH(paid_on) AS m, SUM(amount) AS collected
  FROM payments GROUP BY MONTH(paid_on)
)
SELECT m, collected,
       LAG(collected) OVER (ORDER BY m)             AS last_month,
       collected - LAG(collected) OVER (ORDER BY m) AS change_in_rs
FROM monthly
ORDER BY m;
```

January has nothing before it, so it gets NULL.

## Recursive CTE: following a chain
Asha brought Ravi, Ravi brought Kabir, Kabir brought Dev. Who came because of Asha, directly or through others? You don't know how many steps there are, so a normal join can't do it. A **recursive** CTE calls itself until there's nothing new:

```run
WITH RECURSIVE chain AS (
  SELECT id, name, 0 AS step
  FROM students WHERE name = 'Asha'

  UNION ALL

  SELECT s.id, s.name, chain.step + 1
  FROM students s
  JOIN chain ON s.referred_by = chain.id
)
SELECT step, name FROM chain
ORDER BY step, name;
```

Two parts, joined by UNION ALL:

1. **The start.** Asha, step 0.
2. **The next step.** Anyone brought by someone already in the chain.

MySQL repeats part 2 until it finds nobody new. Company hierarchies, folders inside folders, and family trees all work like this.

::: mistake
A chain that loops, where A brought B and B brought A. It would never end, so MySQL stops after 1,000 rounds with an error. Keep a step limit, such as `WHERE chain.step < 20`.
:::

## Practice
::: try Number each student's payments 1, 2, 3 in order of date.
```run
SELECT student_id, paid_on, amount,
       ROW_NUMBER() OVER (PARTITION BY student_id ORDER BY paid_on) AS payment_no
FROM payments
ORDER BY student_id, payment_no;
```
:::
::: try Find the second highest marks in each course. Equal marks count once.
```run
WITH ranked AS (
  SELECT course_id, marks,
         DENSE_RANK() OVER (PARTITION BY course_id ORDER BY marks DESC) AS place
  FROM enrollments WHERE marks IS NOT NULL
)
SELECT DISTINCT course_id, marks FROM ranked WHERE place = 2
ORDER BY course_id;
```
DENSE_RANK, because after a tie for first, RANK would jump to 3 and there would be no 2.
:::
::: try What share of the total collection came by each method?
```run
SELECT method, SUM(amount) AS collected,
       ROUND(100 * SUM(amount) / SUM(SUM(amount)) OVER (), 1) AS percent
FROM payments
GROUP BY method
ORDER BY collected DESC;
```
`SUM(SUM(amount)) OVER ()` looks strange. The inner SUM totals each pile, and the outer one adds up the piles.
:::
