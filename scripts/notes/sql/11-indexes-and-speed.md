# Indexes and Fast Queries
> Why the same query can take a second or a minute, how an index works inside, and how to read EXPLAIN.
---
## Finding a word without a dictionary's order
Find "mango" in a dictionary. Ten seconds. You open near the middle, see "L", move right, and you're there.

Now imagine the same dictionary with the words in **random order**. To find "mango", you'd read every page from the first. And to be sure it's *not* there, you'd read all of them.

A table without an index is that second dictionary. MySQL reads every row. This is called a **full table scan**. With eight students nobody notices. With eight crore, the customer closes the app.

An **index** is a separate, sorted list of one column's values, with the address of each row. It's the index at the back of a textbook: "Joins, page 84".

## How it works inside: the B-tree
MySQL keeps an index as a tree that is always sorted and always balanced, called a **B-tree** (its exact type is a B+ tree).

@art tree
Looking for 64. Is it below 40? No. Below 70? Yes, so take the middle branch. Two steps, and everything else was never opened.
@end

Each block of the tree holds hundreds of values, not two or three as in the picture. So the tree grows wide, not tall:

| Rows in the table | Full scan reads up to | Index reads about |
|---|---|---|
| 1,000 | 1,000 rows | 2 blocks |
| 10 lakh | 10,00,000 rows | 3 blocks |
| 100 crore | 1,00,00,00,000 rows | 4 or 5 blocks |

The exact count depends on how big the values are. But look at the shape of it: the table grew ten lakh times, and the index needed two or three more steps.

## Creating an index
```run
CREATE INDEX idx_students_city ON students (city);

SHOW INDEX FROM students;
```

You never have to mention the index in your queries. MySQL decides when to use it.

And some come free. The **primary key** and **UNIQUE** columns always have an index, and MySQL adds one for each **foreign key**. That's why finding by id is always fast.

## EXPLAIN: ask MySQL for its plan
Put `EXPLAIN` before a SELECT. MySQL won't give you the answer. It tells you **how it would find it**. Let's make a table big enough to matter, with 10,000 rows, and search it without an index:

```run lone
SET SESSION cte_max_recursion_depth = 10000;
CREATE TABLE visits (id INT PRIMARY KEY, student_id INT, page VARCHAR(20));
INSERT INTO visits
WITH RECURSIVE n AS (SELECT 1 AS i UNION ALL SELECT i + 1 FROM n WHERE i < 10000)
SELECT i, i % 500, 'notes' FROM n;
ANALYZE TABLE visits;

EXPLAIN SELECT * FROM visits WHERE student_id = 42;
```

Look at two columns. `type` is **ALL**: it will read the entire table. `rows` is its guess of how many, about ten thousand. Now add the index and ask again:

```run lone
SET SESSION cte_max_recursion_depth = 10000;
CREATE TABLE visits (id INT PRIMARY KEY, student_id INT, page VARCHAR(20));
INSERT INTO visits
WITH RECURSIVE n AS (SELECT 1 AS i UNION ALL SELECT i + 1 FROM n WHERE i < 10000)
SELECT i, i % 500, 'notes' FROM n;

CREATE INDEX idx_visits_student ON visits (student_id);
ANALYZE TABLE visits;

EXPLAIN SELECT * FROM visits WHERE student_id = 42;
```

`type` is now **ref**, `key` names our index, and `rows` is 20.

@art bars
{"items":[["Without an index",10000,"about 10,000 rows"],["With an index",20,"20 rows"]]}
Rows MySQL expects to read for the same question. The second bar is there, if you look closely.
@end

| `type` | Meaning | |
|---|---|---|
| `const` | One row, by its key | Best |
| `ref` | A few rows, through an index | Good |
| `range` | A slice of an index, such as between two dates | Good |
| `index` | The whole index, from end to end | Hmm |
| `ALL` | The whole table | Fine if small, a problem if big |

## An index on two columns
A phone book is sorted by surname, and then by first name. Finding "Sharma" is easy. Finding "Sharma, Asha" is easy. Finding everyone called "Asha", with any surname? Useless. You'd read the whole book.

An index on several columns works the same way:

```sql
CREATE INDEX idx_pay ON payments (student_id, paid_on);
```

| Question | Does this index help? |
|---|---|
| `WHERE student_id = 1` | Yes |
| `WHERE student_id = 1 AND paid_on > '2026-02-01'` | Yes, fully |
| `WHERE paid_on > '2026-02-01'` | Hardly. The first column is missing |

This is the **leftmost rule**: an index helps from its first column onwards. So `(student_id, paid_on)` also does the job of an index on `student_id` alone, and you don't need both.

## Queries that refuse to use an index
You made the index, and it's still slow. Usually the query is written so that the index can't help.

| Slow | Fast | Why |
|---|---|---|
| `WHERE YEAR(joined) = 2026` | `WHERE joined >= '2026-01-01' AND joined < '2027-01-01'` | The index is sorted by date, not by the year worked out from it |
| `WHERE name LIKE '%sha'` | `WHERE name LIKE 'As%'` | You can't look up a word if you don't know how it starts |
| `WHERE phone = 9826012345` | `WHERE phone = '9826012345'` | phone is text. Given a number, MySQL converts every row first |
| `WHERE fee * 2 > 10000` | `WHERE fee > 5000` | Keep the column alone on its side |

::: remember
Keep the indexed column **bare**. No function around it, no maths on it.
:::

## Why not index everything?
An index isn't free. Every INSERT, UPDATE and DELETE must also update each index. Ten indexes mean ten extra notebooks to correct for every new student. They take up space as well.

Good candidates:

- Columns you often use in `WHERE`, `JOIN … ON` and `ORDER BY`
- Columns with many different values, such as email or phone

Poor candidates:

- Columns with two or three values, such as yes or no. Half the table matches anyway
- Small tables
- Columns you never search by

## A calm method for a slow query
1. Run it with **EXPLAIN**. Look for `ALL` on a big table.
2. Is the WHERE or ON column indexed? If not, add one.
3. Is the column bare? If not, rewrite the condition.
4. Are you asking for too much? Choose columns, add LIMIT.
5. Run EXPLAIN again and compare. Never guess. Measure.

::: class
A doctor doesn't give ten medicines at once. One test, one change, test again.
:::

## Practice
::: ask You have an index on (city, age). Which of these can use it well: `city = 'Indore'`, `age = 20`, or `city = 'Indore' AND age > 20`?
The first and the third. `age = 20` alone skips the first column, like searching a phone book by first name.
:::
::: ask Why is `SELECT * FROM students WHERE id = 5` fast even if you never created an index?
Because `id` is the primary key, and a primary key always has an index. In fact MySQL stores the whole table in the order of its primary key.
:::
::: try Rewrite this so an index on paid_on can help: `WHERE MONTH(paid_on) = 3 AND YEAR(paid_on) = 2026`
```run
SELECT id, paid_on, amount FROM payments
WHERE paid_on >= '2026-03-01' AND paid_on < '2026-04-01';
```
Less than 1 April is safer than `<= '2026-03-31'`, because it still works if the column also has a time.
:::
