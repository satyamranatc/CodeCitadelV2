# Subqueries and Set Operations
> A question inside a question, IN against EXISTS, correlated subqueries, and joining results with UNION, INTERSECT and EXCEPT.
---
## A question inside a question
"Which students are older than average?" You can't answer it in one step. First you find the average. Then you compare everyone with it.

By hand you'd run two queries and carry the number across on paper. A **subquery** lets SQL carry it for you:

```run
SELECT name, age
FROM students
WHERE age > (SELECT AVG(age) FROM students);
```

@art nest
{"layers":[["Outer question","Who is older than ___ ?"],["Inner question, answered first","SELECT AVG(age) FROM students → 21.4"]]}
MySQL answers the inner one, puts 21.4 in its place, and then runs the outer one.
@end

::: class
"Beta, ask your mother what she needs from the shop, and then bring it." You can't go to the shop first. The inner question comes first.
:::

Always write the inner query by itself and run it. When its answer looks right, put it in brackets inside the other one.

## Three shapes of answer
What you can do with a subquery depends on what it gives back.

| It gives back | Use it with | Example |
|---|---|---|
| One value | `=`, `>`, `<` | Above the average |
| A list | `IN`, `NOT IN`, `ANY`, `ALL` | In any of these courses |
| A whole table | `FROM` or `JOIN` | Totals for each student |

### A list
Who has enrolled in anything taught by teacher 1?

```run
SELECT name
FROM students
WHERE id IN (
  SELECT student_id FROM enrollments
  WHERE course_id IN (SELECT id FROM courses WHERE teacher_id = 1)
);
```

Read it from the inside: Anita's courses, then the students in them, then their names. And nobody appears twice, even if they take two of her courses. With a JOIN you'd have needed DISTINCT.

If you use `=` where the subquery gives many rows, MySQL complains:

```run fails
SELECT name FROM students
WHERE id = (SELECT student_id FROM enrollments WHERE course_id = 1);
```

Change `=` to `IN` and it works.

### A whole table
A subquery in FROM behaves like a temporary table. It must have a nickname. Remember Asha's payments being counted twice? Total each side **first**, and then join. No row can meet two partners now:

```run
SELECT s.name, p.paid, e.fees
FROM students s
JOIN (SELECT student_id, SUM(amount) AS paid
      FROM payments GROUP BY student_id) p ON p.student_id = s.id
JOIN (SELECT en.student_id, SUM(c.fee) AS fees
      FROM enrollments en JOIN courses c ON c.id = en.course_id
      GROUP BY en.student_id) e ON e.student_id = s.id
WHERE p.paid < e.fees;
```

That's a real and useful report: everyone who still owes fees. Asha isn't in it, because she has paid in full.

### In the SELECT line
A subquery that gives one value can also be a column:

```run
SELECT name, fee,
       fee - (SELECT AVG(fee) FROM courses) AS compared_to_average
FROM courses;
```

## Correlated subqueries
So far the inner query could run alone. A **correlated** subquery can't, because it uses something from the outer row.

"Who scored above the average **of their own course**?" The average to beat is different for each row:

```run
SELECT e.student_id, e.course_id, e.marks
FROM enrollments e
WHERE e.marks > (
  SELECT AVG(x.marks) FROM enrollments x
  WHERE x.course_id = e.course_id
);
```

Look at `e.course_id` inside the brackets. It belongs to the outer query. For every enrolment, MySQL asks: "What's the average of *this one's* course?"

That also makes it slower on big tables, since the inner question may run once for each row. The next chapter solves the same thing with a window function in one pass.

## EXISTS: is there at least one?
`EXISTS` doesn't care what the subquery returns, only **whether it returns anything**. It can stop at the first match, like checking if a shop is open: you don't count the customers.

```run
SELECT c.name
FROM courses c
WHERE EXISTS (
  SELECT 1 FROM enrollments e WHERE e.course_id = c.id
);
```

`SELECT 1` is just a habit. Nobody looks at what's inside, only whether a row came.

### The NOT IN trap
Which students never brought a friend? The obvious way:

```run
SELECT name FROM students
WHERE id NOT IN (SELECT referred_by FROM students);
```

Nobody? That can't be right, because Neha never brought anyone. The list inside contains **NULL**, for those who came directly. "Is 5 different from NULL?" I don't know. So nobody gets through.

`NOT EXISTS` doesn't have this problem:

```run
SELECT s.name FROM students s
WHERE NOT EXISTS (
  SELECT 1 FROM students f WHERE f.referred_by = s.id
);
```

::: remember
For "has none", use `NOT EXISTS`, or `LEFT JOIN … IS NULL`. Use `NOT IN` only when you're certain the list has no NULL.
:::

## Subquery or join?
Often both give the same answer. A simple way to choose:

- You need **columns from both** tables: use a JOIN.
- You only need to **check** something in the other table: use EXISTS or IN.
- You must **total first**, then combine: use a subquery in FROM, or a CTE from the next chapter.

Don't worry much about speed here. MySQL 8 often turns one into the other by itself.

## UNION: stacking results
A join puts tables **side by side**. A union puts them **one below the other**.

```run
SELECT name, 'Teacher' AS role FROM teachers
UNION ALL
SELECT name, 'Student' FROM students WHERE city = 'Indore'
ORDER BY role, name;
```

Both halves need the same number of columns, in the same order. The names come from the first one.

`UNION` removes duplicates. `UNION ALL` keeps them, and is faster because it has nothing to check. Use `UNION ALL` unless you really want duplicates gone.

### INTERSECT and EXCEPT
These came to MySQL in version 8.0.31. Students in **both** Python (1) and SQL (2):

```run
SELECT student_id FROM enrollments WHERE course_id = 1
INTERSECT
SELECT student_id FROM enrollments WHERE course_id = 2;
```

Students in Python but **not** in SQL:

```run
SELECT student_id FROM enrollments WHERE course_id = 1
EXCEPT
SELECT student_id FROM enrollments WHERE course_id = 2;
```

@art venn
{"items":[["UNION","full","In either one"],["INTERSECT","inner","In both"],["EXCEPT","leftonly","In the first, not the second"]]}
Set operations compare whole rows. Joins match columns.
@end

Oracle's older versions call EXCEPT `MINUS`.

## Practice
::: try Find the second highest course fee with a subquery.
```run
SELECT MAX(fee) AS second_highest
FROM courses
WHERE fee < (SELECT MAX(fee) FROM courses);
```
The highest fee among those lower than the highest. This is probably the most asked SQL question in Indian interviews.
:::
::: try Show the names of students who have both a UPI and a cash payment.
```run
SELECT name FROM students
WHERE id IN (SELECT student_id FROM payments WHERE method = 'UPI')
  AND id IN (SELECT student_id FROM payments WHERE method = 'Cash');
```
:::
::: try Which course has the highest average marks? Use a subquery in FROM.
```run
SELECT c.name, a.average
FROM (SELECT course_id, AVG(marks) AS average
      FROM enrollments GROUP BY course_id) a
JOIN courses c ON c.id = a.course_id
ORDER BY a.average DESC
LIMIT 1;
```
:::
