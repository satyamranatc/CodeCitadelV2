# Joins: Bringing Tables Together
> INNER, LEFT, RIGHT, FULL, CROSS and self joins, explained by matching rows one at a time, with the mistakes that give wrong totals.
---
## Why we need joins
Ask the payments table who paid on 12 January, and it says "student 1". True, but useless. The receptionist wants a **name**, and names live in another table.

In the first chapter we split the data so every fact is written once. A **join** is how we put it back together, for the length of one question.

```run
SELECT payments.id, payments.student_id, students.name, payments.amount
FROM payments
JOIN students ON payments.student_id = students.id
WHERE payments.id <= 4;
```

Read it aloud: "Take payments. Bring students beside it, **on** the rule that the payment's student_id equals the student's id."

::: class
A wedding has two lists. One says "Guest 14: table 6". The other says "Guest 14: Mr Sharma". To tell Mr Sharma where to sit, you put one finger on 14 in the first list and slide another finger down the second until you find 14. That's a join.
:::

### How to write it comfortably
Writing full table names again and again is tiring, so give each table a nickname:

```sql
SELECT p.id, s.name, p.amount
FROM payments p
JOIN students s ON s.id = p.student_id;
```

When both tables have a column with the same name, like `id` and `name`, the nickname tells MySQL whose you mean. Without it you get "Column 'name' in field list is ambiguous", which means "whose name?"

## INNER JOIN: only the matches
`JOIN` and `INNER JOIN` are the same thing. A row appears only if it has a partner on the other side.

@art match
{"left":["courses",["Python (1)","SQL (2)","Java (1)","Web Design (3)","Tally (NULL)"]],"right":["teachers",["1  Anita","2  Farhan","3  Joseph"]],"links":[[0,0],[1,1],[2,0],[3,2]],"keep":"inner"}
Tally has no teacher, so no line starts from it. An INNER JOIN leaves it out without a word.
@end

```run
SELECT c.name AS course, t.name AS teacher
FROM courses c
INNER JOIN teachers t ON t.id = c.teacher_id
ORDER BY c.id;
```

Four courses, though we have five. Nothing warned you. **Silently missing rows** are the biggest danger of an INNER JOIN.

## LEFT JOIN: keep everyone on the left
"Show **all** courses, with the teacher if there is one." The word *all* is your signal. LEFT JOIN keeps every row of the first table, and fills NULL where there's no partner.

@art match
{"left":["courses",["Python (1)","SQL (2)","Java (1)","Web Design (3)","Tally (NULL)"]],"right":["teachers",["1  Anita","2  Farhan","3  Joseph"]],"links":[[0,0],[1,1],[2,0],[3,2]],"keep":"left"}
Tally stays, and its teacher is NULL.
@end

```run
SELECT c.name AS course, t.name AS teacher
FROM courses c
LEFT JOIN teachers t ON t.id = c.teacher_id
ORDER BY c.id;
```

"Left" simply means the table written first, before the word JOIN.

### Finding what is missing
This is the most useful trick in the chapter. Which students have joined the institute but taken no course? Keep everyone, then pick those whose partner is NULL:

```run
SELECT s.name
FROM students s
LEFT JOIN enrollments e ON e.student_id = s.id
WHERE e.id IS NULL;
```

Dev, as we saw in the first chapter. Customers who never ordered, products never sold, students who haven't paid: it's all this one pattern.

### Counting, with zeros
```run
SELECT c.name AS course, COUNT(e.id) AS students
FROM courses c
LEFT JOIN enrollments e ON e.course_id = c.id
GROUP BY c.id, c.name
ORDER BY students DESC, c.name;
```

Tally is back, with an honest zero. Notice it's `COUNT(e.id)` and not `COUNT(*)`. Tally still has one row, filled with NULLs, and `COUNT(*)` would count it as 1 student.

## RIGHT JOIN and FULL JOIN
**RIGHT JOIN** is LEFT JOIN seen in a mirror: it keeps everyone in the second table. Most people never use it. They swap the tables and write LEFT JOIN, because it's easier to read from top to bottom.

**FULL JOIN** keeps the unmatched rows of **both** sides. MySQL doesn't have it, but you can build it from two halves:

```run
SELECT c.name AS course, t.name AS teacher
FROM courses c LEFT JOIN teachers t ON t.id = c.teacher_id
UNION
SELECT c.name, t.name
FROM courses c RIGHT JOIN teachers t ON t.id = c.teacher_id;
```

Every teacher here has a course, so only Tally shows a gap. In PostgreSQL and SQL Server you'd write `FULL OUTER JOIN`.

@art venn
{"items":[["INNER JOIN","inner","Only the pairs that match"],["LEFT JOIN","left","Everyone on the left"],["RIGHT JOIN","right","Everyone on the right"],["FULL JOIN","full","Everyone"],["LEFT JOIN … IS NULL","leftonly","On the left, with no match"]]}
The picture you'll see in every interview book. It's good for remembering which rows stay. The lines above are better for understanding how.
@end

## Joining three tables and more
"Which student is in which course, and who teaches it?" That needs four tables. Don't panic. Add them one at a time, like coaches to a train:

```run
SELECT s.name AS student, c.name AS course, t.name AS teacher, e.marks
FROM enrollments e
JOIN students s ON s.id = e.student_id
JOIN courses  c ON c.id = e.course_id
JOIN teachers t ON t.id = c.teacher_id
WHERE e.marks >= 75
ORDER BY e.marks DESC;
```

Start from the table in the middle, here `enrollments`, because it knows both sides. Each new JOIN needs its own ON.

## Self join: a table meets itself
The `referred_by` column says who brought each student. It holds an id **from the same table**. To get the name, we use `students` twice and pretend it's two tables:

@art match
{"left":["students s",["2  Ravi (1)","3  Meera (1)","4  Kabir (2)","6  Arjun (3)","8  Dev (4)"]],"right":["students f (the friend)",["1  Asha","2  Ravi","3  Meera","4  Kabir"]],"links":[[0,0],[1,0],[2,1],[3,2],[4,3]],"keep":"all"}
One real table, two nicknames. The number in brackets is referred_by.
@end

```run
SELECT s.name AS student, COALESCE(f.name, 'Came directly') AS brought_by
FROM students s
LEFT JOIN students f ON f.id = s.referred_by
ORDER BY s.id;
```

Employees and their managers, categories inside categories, a comment and its reply: all self joins.

## CROSS JOIN: everything with everything
No ON, no matching. Every row on the left meets every row on the right. Three teachers and five courses make 15 rows. It's useful for building all combinations, such as each student with each day of the week:

```run
SELECT t.name AS teacher, d.day_name
FROM teachers t
CROSS JOIN (SELECT 'Mon' AS day_name UNION ALL SELECT 'Tue') d
ORDER BY t.id, d.day_name;
```

By accident, though, it's a disaster. Forget the ON between two tables of 10,000 rows and you've asked for ten crore rows.

## Two mistakes that give wrong numbers
### A filter that undoes your LEFT JOIN
"All courses, with students who scored 80 or more":

```run
SELECT c.name, e.student_id, e.marks
FROM courses c
LEFT JOIN enrollments e ON e.course_id = c.id
WHERE e.marks >= 80;
```

Where are Java and Tally? The LEFT JOIN kept them, with NULL marks. Then WHERE asked "is NULL at least 80?", got "I don't know", and threw them out. Put the condition in ON, so it decides **who matches** and not **who stays**:

```run
SELECT c.name, e.student_id, e.marks
FROM courses c
LEFT JOIN enrollments e ON e.course_id = c.id AND e.marks >= 80
ORDER BY c.id;
```

### Totals that grow by themselves
How much has Asha paid? ₹13,000: 8,000 and 5,000. Now join her enrolments as well:

```run
SELECT s.name, SUM(p.amount) AS paid
FROM students s
JOIN payments p    ON p.student_id = s.id
JOIN enrollments e ON e.student_id = s.id
WHERE s.id = 1
GROUP BY s.id, s.name;
```

₹26,000! She has 2 payments and 2 enrolments. Each payment met each enrolment, so the join made 2 × 2 = 4 rows and every payment was added twice.

::: mistake
Joining two "many" tables to the same parent and then using SUM. Add up each one **on its own first**, then join the totals. The next two chapters show how.
:::

## Practice
::: try Show the name of every student with the total they've paid, including 0 for those who paid nothing.
```run
SELECT s.name, COALESCE(SUM(p.amount), 0) AS paid
FROM students s
LEFT JOIN payments p ON p.student_id = s.id
GROUP BY s.id, s.name
ORDER BY paid DESC, s.name;
```
:::
::: try Which teachers teach more than one course?
```run
SELECT t.name, COUNT(*) AS courses
FROM teachers t
JOIN courses c ON c.teacher_id = t.id
GROUP BY t.id, t.name
HAVING COUNT(*) > 1;
```
:::
::: try Who brought in the most students?
```run
SELECT f.name, COUNT(*) AS brought
FROM students s
JOIN students f ON f.id = s.referred_by
GROUP BY f.id, f.name
ORDER BY brought DESC
LIMIT 1;
```
:::
::: ask A has 4 rows and B has 3. What's the most an INNER JOIN can return, and the least?
The most is 12, if every row matches every row. The least is 0, if nothing matches. "It can't be more than the bigger table" is a common wrong answer.
:::
