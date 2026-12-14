# Functions and CASE
> Cleaning text, rounding numbers, counting days between dates, handling NULL, and teaching a query to say "if this, then that".
---
## Small machines for your data
A function is a small machine. You put a value in, something happens inside, and a new value comes out. A mixer takes mangoes and gives juice. `UPPER` takes `asha` and gives `ASHA`.

```run
SELECT name, UPPER(name) AS loud, CHAR_LENGTH(name) AS letters
FROM students
WHERE id <= 3;
```

The functions in this chapter work on **one row at a time**: eight rows in, eight rows out. The next chapter has the other kind, which squeezes many rows into one answer.

The data in the table never changes. The machine works on a copy.

## Text functions
| Function | What it does | Example gives |
|---|---|---|
| `CONCAT(a, b)` | Joins text | `CONCAT('Asha', ' - ', 'Indore')` → `Asha - Indore` |
| `UPPER`, `LOWER` | Changes the case | `LOWER('INDORE')` → `indore` |
| `TRIM(x)` | Removes spaces at both ends | `TRIM('  Asha ')` → `Asha` |
| `CHAR_LENGTH(x)` | Counts letters | `CHAR_LENGTH('Asha')` → `4` |
| `SUBSTRING(x, from, how many)` | Cuts a piece. Counting starts at **1** | `SUBSTRING('Indore', 1, 3)` → `Ind` |
| `REPLACE(x, old, new)` | Swaps text | `REPLACE('98-26', '-', '')` → `9826` |
| `LEFT(x, n)`, `RIGHT(x, n)` | First or last n letters | `RIGHT('9826012345', 4)` → `2345` |

Machines can feed each other. The inner one runs first:

```run
SELECT name,
       CONCAT(UPPER(LEFT(name, 2)), '-', id) AS code
FROM students
WHERE city = 'Indore';
```

::: mistake
`CONCAT` with a NULL gives NULL, so one missing city can wipe out a whole sentence. `CONCAT_WS(', ', name, city)` is kinder. It puts the separator between the values and skips the missing ones.
:::

```run
SELECT CONCAT(name, ', ', city)      AS with_concat,
       CONCAT_WS(', ', name, city)   AS with_concat_ws
FROM students
WHERE id IN (4, 5);
```

## Number functions
```run
SELECT ROUND(82.567, 1) AS rounded,
       CEIL(82.1)       AS up,
       FLOOR(82.9)      AS down,
       MOD(17, 5)       AS remainder,
       ABS(-40)         AS distance;
```

`CEIL` always goes up and `FLOOR` always goes down. If 33 students travel in vans of 10, you need `CEIL(33 / 10)`, which is 4 vans. With `ROUND` you'd leave three students standing on the road.

In MySQL, `/` gives a decimal answer, and `DIV` gives the whole part only:

```run
SELECT 7 / 2 AS divided, 7 DIV 2 AS whole_part;
```

In PostgreSQL and SQL Server, `7 / 2` is `3`, because both numbers are whole. Write `7 / 2.0` there. This is one of the first surprises when you move between databases.

## Date functions
Dates look like text, but MySQL understands them as real days. It knows months have different lengths and that leap years exist.

```run
SELECT name,
       joined,
       YEAR(joined)                     AS yr,
       MONTHNAME(joined)                AS mon,
       DATE_FORMAT(joined, '%d %b %Y')  AS pretty
FROM students
WHERE id <= 3;
```

| You want | Write |
|---|---|
| Today | `CURDATE()` |
| Now, with time | `NOW()` |
| Days between two dates | `DATEDIFF(later, earlier)` |
| Full months or years between | `TIMESTAMPDIFF(MONTH, earlier, later)` |
| 30 days later | `DATE_ADD(d, INTERVAL 30 DAY)` |
| A part of it | `YEAR(d)`, `MONTH(d)`, `DAYNAME(d)` |

When is each student's second fee due, 30 days after they joined?

```run
SELECT name, joined,
       DATE_ADD(joined, INTERVAL 30 DAY)       AS second_fee_on,
       DATEDIFF('2026-04-30', joined)          AS days_with_us
FROM students
WHERE id <= 3;
```

Asha joined on 10 January and gets 9 February, because MySQL knows January has 31 days.

::: mistake
`DATEDIFF` takes the **later** date first. Swap them and you get a minus number. `TIMESTAMPDIFF` does the opposite and takes the earlier date first. Yes, it's annoying. Everyone looks it up.
:::

Date functions have different names in other databases. The ideas are the same, so learn the idea and look up the spelling.

## Filling the gaps: COALESCE
Showing the word NULL to a parent looks broken. `COALESCE` takes a list and gives you the **first value that isn't NULL**.

```run
SELECT name, COALESCE(city, 'Not given') AS city
FROM students
WHERE id IN (4, 5);
```

::: class
You ask a shopkeeper for Amul butter. If there's none, Mother Dairy. If that's out too, any butter at all. COALESCE walks along the shelf and takes the first one that's there.
:::

Its opposite is `NULLIF(a, b)`, which gives NULL when the two are equal. The classic use is avoiding division by zero:

```run
SELECT 100 / NULLIF(0, 0) AS safe_division;
```

MySQL would give NULL here by itself, but PostgreSQL and SQL Server stop with an error.

## CASE: if this, then that
Marks come as numbers, but the report card needs grades. `CASE` is the if-else of SQL:

```run
SELECT student_id, marks,
       CASE
         WHEN marks >= 80 THEN 'A'
         WHEN marks >= 60 THEN 'B'
         WHEN marks >= 40 THEN 'C'
         WHEN marks IS NULL THEN 'Waiting'
         ELSE 'Fail'
       END AS grade
FROM enrollments
ORDER BY marks DESC;
```

MySQL reads the conditions from the top and stops at the **first** one that's true. 91 is more than 80 and also more than 60 and 40, but it stops at A.

@art flow
{"items":[["marks >= 80 ?","Yes: A, stop here"],["marks >= 60 ?","Yes: B, stop here"],["marks >= 40 ?","Yes: C, stop here"],["marks IS NULL ?","Yes: Waiting, stop here"],["ELSE","Nobody said yes: Fail"]]}
Like a line of counters. The first one that can serve you does, and you never reach the rest.
@end

::: mistake
Putting the smallest condition first. With `marks >= 40` at the top, everyone who passed gets a C, even the student with 91.
:::

And always think about NULL. Without the "Waiting" line, students whose exam hasn't been checked would be marked **Fail**. Imagine that phone call.

### CASE works anywhere
You can sort by it. Here cash comes first, because someone has to walk to the bank with it:

```run
SELECT id, method, amount
FROM payments
WHERE id <= 5
ORDER BY CASE WHEN method = 'Cash' THEN 0 ELSE 1 END, id;
```

## Changing types: CAST
Sometimes a number arrives as text, usually from an Excel file. `CAST` converts it:

```run
SELECT CAST('450' AS SIGNED) + 50    AS number_now,
       CAST('2026-04-10' AS DATE)    AS date_now;
```

## Practice
::: try Print a line for every course like: "Python costs Rs 8000".
```run
SELECT CONCAT(name, ' costs Rs ', fee) AS line FROM courses;
```
:::
::: try Label each student Teen (under 20), Young (20 to 22) or Senior (above 22).
```run
SELECT name, age,
       CASE WHEN age < 20 THEN 'Teen'
            WHEN age <= 22 THEN 'Young'
            ELSE 'Senior' END AS age_group
FROM students
ORDER BY age, name;
```
The second line doesn't need `age >= 20`, because anyone under 20 has already stopped at the first.
:::
::: try Find everyone who joined in March.
```run
SELECT name, joined FROM students WHERE MONTH(joined) = 3;
```
It works, but it would find March of every year. `joined >= '2026-03-01' AND joined < '2026-04-01'` is exact, and the chapter on indexes shows why it's also much faster.
:::
