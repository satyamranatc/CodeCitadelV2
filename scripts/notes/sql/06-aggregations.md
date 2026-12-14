# Counting and Grouping
> COUNT, SUM, AVG, MIN and MAX, making piles with GROUP BY, and filtering those piles with HAVING.
---
## From many rows to one answer
The owner of the institute never asks "show me all payments". They ask, "How much did we collect?" Ten rows go in and **one number** comes out. Functions that do this are called **aggregate functions**.

```run
SELECT COUNT(*)    AS payments,
       SUM(amount) AS collected,
       AVG(amount) AS average,
       MIN(amount) AS smallest,
       MAX(amount) AS biggest
FROM payments;
```

| Function | Answers |
|---|---|
| `COUNT(*)` | How many rows? |
| `SUM(x)` | What's the total? |
| `AVG(x)` | What's the average? |
| `MIN(x)`, `MAX(x)` | Smallest and biggest? Works on dates and names too |

## COUNT has three faces
This small difference is asked in interviews all the time.

```run
SELECT COUNT(*)             AS all_rows,
       COUNT(city)          AS with_a_city,
       COUNT(DISTINCT city) AS different_cities
FROM students;
```

- `COUNT(*)` counts rows. Eight students.
- `COUNT(city)` counts rows where city **isn't NULL**. Neha is skipped, so seven.
- `COUNT(DISTINCT city)` counts different cities. Four.

### Averages skip NULL too
Twelve enrolments, two of them with no marks yet:

```run
SELECT SUM(marks)   AS total,
       COUNT(*)     AS enrolments,
       COUNT(marks) AS marked,
       AVG(marks)   AS average
FROM enrollments;
```

The total is 721. AVG divided it by 10, not 12, and that's fair: we can't count an exam nobody has checked yet. But you should **know** that it did this. If a missing mark should count as zero, say so with `AVG(COALESCE(marks, 0))`.

## GROUP BY: making piles
"How much came by UPI, how much by card, how much in cash?" Now the owner wants one number **for each method**.

Think about how you'd do it by hand. Take all ten receipts. Make a pile for each method. Then add up each pile. That's exactly what GROUP BY does.

@art grids
{"items":[{"name":"payments","head":["method","amount"],"rows":[["UPI","8000"],["UPI","5000"],["Cash","4000"],["UPI","4000"],["Card","5000"],["UPI","6000"],["Cash","8000"],["UPI","5000"],["Card","5000"],["UPI","6000"]],"tone":[0,0,1,0,2,0,1,0,2,0]},{"name":"the answer","head":["method","collected"],"rows":[["UPI","34000"],["Cash","12000"],["Card","10000"]],"tone":[0,1,2]}],"arrows":["GROUP BY method, then SUM each pile"]}
Same colour, same pile. Each pile becomes one row.
@end

```run
SELECT method,
       COUNT(*)    AS payments,
       SUM(amount) AS collected
FROM payments
GROUP BY method
ORDER BY collected DESC;
```

::: class
Sort coins at home: ₹1 in one pile, ₹2 in another, ₹5 in a third. Then count each pile. You've been doing GROUP BY since childhood.
:::

### The golden rule
Every column in SELECT must either be **in GROUP BY**, or be **inside an aggregate function**. Break the rule and see:

```run fails
SELECT method, student_id, SUM(amount)
FROM payments
GROUP BY method;
```

Look at it from MySQL's side. The UPI pile has six receipts from five students, but the answer has only one row for UPI. Which student should it print? There's no right answer, so it refuses.

### Grouping by more than one column
Group by two things, and you get one pile for every **pair**:

```run
SELECT MONTHNAME(paid_on) AS mon, method, SUM(amount) AS collected
FROM payments
GROUP BY MONTH(paid_on), MONTHNAME(paid_on), method
ORDER BY MONTH(paid_on), method;
```

Why is `MONTH` there as well as the name? So we can sort January before April. Sorted by name, April would come first.

### NULL gets its own pile
```run
SELECT city, COUNT(*) AS students
FROM students
GROUP BY city
ORDER BY students DESC, city;
```

Everyone with an unknown city goes into one pile together.

## HAVING: filtering the piles
"Which cities send us at least two students?" Your first thought may be WHERE:

```run fails
SELECT city, COUNT(*) AS students
FROM students
WHERE COUNT(*) >= 2
GROUP BY city;
```

Remember the order. WHERE works on single rows, **before** any piles exist. There's nothing to count yet. For piles we have a second guard, **HAVING**, who stands after GROUP BY:

```run
SELECT city, COUNT(*) AS students
FROM students
WHERE city IS NOT NULL
GROUP BY city
HAVING COUNT(*) >= 2;
```

@art flow
{"items":[["FROM students","8 rows"],["WHERE city IS NOT NULL","7 rows. Neha is out"],["GROUP BY city","4 piles"],["HAVING COUNT(*) >= 2","2 piles. Ujjain and Dewas are out"]]}
WHERE filters rows. HAVING filters piles. Both can appear in one query.
@end

| | WHERE | HAVING |
|---|---|---|
| Works on | Single rows | Whole groups |
| Runs | Before GROUP BY | After GROUP BY |
| Can use `COUNT`, `SUM` | No | Yes |

::: remember
If a condition can go in WHERE, put it in WHERE. Throwing rows away early means smaller piles and less work. Keep HAVING for conditions about counts, totals and averages.
:::

## Counting with conditions
Here's a trick that makes reports look professional. One row for each course, with passes and fails side by side:

```run
SELECT course_id,
       COUNT(*)                                     AS students,
       SUM(CASE WHEN marks >= 60 THEN 1 ELSE 0 END) AS sixty_plus,
       SUM(CASE WHEN marks < 60  THEN 1 ELSE 0 END) AS below_sixty,
       SUM(CASE WHEN marks IS NULL THEN 1 ELSE 0 END) AS waiting
FROM enrollments
GROUP BY course_id;
```

CASE gives 1 to each row that matches and 0 to the others, and SUM adds up the ones. That's counting. It turns rows into columns, which people call a **pivot**.

## Two handy extras
`GROUP_CONCAT` collects a pile into one line of text:

```run
SELECT city, GROUP_CONCAT(name ORDER BY name SEPARATOR ', ') AS names
FROM students
WHERE city IS NOT NULL
GROUP BY city;
```

`WITH ROLLUP` adds a grand total at the bottom, shown with a NULL name:

```run
SELECT method, SUM(amount) AS collected
FROM payments
GROUP BY method WITH ROLLUP;
```

PostgreSQL calls the first one `STRING_AGG`, and writes the second as `GROUP BY ROLLUP (method)`.

## Practice
::: try Which students have paid more than ₹6,000 in total? Show the biggest total first.
```run
SELECT student_id, SUM(amount) AS total
FROM payments
GROUP BY student_id
HAVING SUM(amount) > 6000
ORDER BY total DESC;
```
The condition is about a total, so it belongs in HAVING.
:::
::: try How many students joined in each month?
```run
SELECT MONTHNAME(joined) AS mon, COUNT(*) AS students
FROM students
GROUP BY MONTH(joined), MONTHNAME(joined)
ORDER BY MONTH(joined);
```
:::
::: try Show each course's highest, lowest and average marks, with the average to one decimal place.
```run
SELECT course_id,
       MAX(marks)           AS best,
       MIN(marks)           AS lowest,
       ROUND(AVG(marks), 1) AS average
FROM enrollments
GROUP BY course_id;
```
Course 5, Tally, isn't here at all. It has no enrolments, so no pile was ever made for it. The next chapter shows how to bring it back with a zero.
:::
::: ask What does `SUM(marks)` give when there are no rows at all?
NULL, not 0. COUNT gives 0, but SUM, AVG, MIN and MAX of nothing give NULL. Use `COALESCE(SUM(marks), 0)` in reports.
:::
