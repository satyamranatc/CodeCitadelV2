# Adding, Changing and Deleting Data
> INSERT, UPDATE and DELETE done safely, and transactions: how a database makes sure money is never lost halfway.
---
## INSERT: putting rows in
The table is the cupboard. Now we fill it. Name the columns, then give the values in the same order.

```run
INSERT INTO students (id, name, city, age, joined)
VALUES (9, 'Priya', 'Indore', 21, '2026-04-15');

SELECT * FROM students WHERE id = 9;
```

Text and dates go in single quotes. Numbers don't. We didn't mention `referred_by`, so it became NULL.

Many rows at once is shorter, and much faster than one at a time:

```run
INSERT INTO teachers (id, name)
VALUES (4, 'Kavita'), (5, 'Imran'), (6, 'Deepa');

SELECT * FROM teachers;
```

::: mistake
Leaving out the column names: `INSERT INTO students VALUES (9, 'Priya', …)`. It works today. Next month someone adds a column, and every such line in your program breaks. Always name the columns.
:::

You can also fill a table from a question. This copies every Indore student into a new table:

```run
CREATE TABLE indore_students (id INT PRIMARY KEY, name VARCHAR(50));

INSERT INTO indore_students (id, name)
SELECT id, name FROM students WHERE city = 'Indore';

SELECT * FROM indore_students;
```

## UPDATE: changing what is there
Kabir's city was typed wrong. It should be Dewas.

```run
UPDATE students
SET city = 'Dewas'
WHERE id = 4;

SELECT id, name, city FROM students WHERE id = 4;
```

Read it as: "In students, set the city to Dewas, **where** the id is 4."

You can change several columns together, and use the old value to work out the new one. Here every fee goes up by 10%:

```run
UPDATE courses SET fee = fee * 1.10;

SELECT name, fee FROM courses;
```

That one had no WHERE, so it changed every row. This time we meant it.

## The most dangerous line in SQL
::: mistake
Forgetting `WHERE` in an UPDATE or DELETE. `DELETE FROM students;` is a complete, valid sentence. It means "delete all students". MySQL obeys without asking.
:::

It has happened to people with fifteen years of experience. So follow this habit every single time:

1. Write it as a **SELECT** first.
2. Look at the rows. Are these exactly the ones you want to change?
3. Change `SELECT *` to `DELETE`, or write the UPDATE with the **same WHERE**.

```run
-- Step 1: look
SELECT * FROM payments WHERE student_id = 4;

-- Step 3: the same WHERE, now for real
DELETE FROM payments WHERE student_id = 4;

SELECT COUNT(*) AS payments_left FROM payments;
```

::: class
A surgeon marks the spot with a pen before picking up the knife. The SELECT is your pen mark.
:::

### When DELETE is refused
```run fails
DELETE FROM students WHERE id = 1;
```

Asha has enrolments and payments, so the foreign key protects her. Delete those first, or think again: do you really want to erase someone's history? Many real systems never delete people. They add a column such as `active` and set it to 0. This is called a **soft delete**.

## Insert, or update if it exists
Often you want: "If this teacher is there, change the name. If not, add them." Doing it in two steps leaves a gap where something can go wrong. MySQL does it in one:

```run
INSERT INTO teachers (id, name) VALUES (3, 'Joseph D')
ON DUPLICATE KEY UPDATE name = 'Joseph D';

SELECT * FROM teachers;
```

People call this an **upsert**. PostgreSQL and SQLite write `ON CONFLICT (id) DO UPDATE SET …`.

## Transactions: all or nothing
Ravi sends ₹500 to Meera. For the bank that's two steps:

1. Take ₹500 from Ravi.
2. Add ₹500 to Meera.

Now imagine the power fails after step 1. Ravi has lost ₹500, Meera got nothing, and the money has disappeared. No bank could survive that.

A **transaction** ties several steps into one. Either all of them happen, or none of them do.

@art transaction
Until COMMIT, nothing is final. If anything goes wrong, ROLLBACK takes you back to the start as if nothing happened.
@end

```run lone
CREATE TABLE accounts (name VARCHAR(20) PRIMARY KEY, balance INT);
INSERT INTO accounts VALUES ('Ravi', 2000), ('Meera', 300);

START TRANSACTION;
UPDATE accounts SET balance = balance - 500 WHERE name = 'Ravi';
UPDATE accounts SET balance = balance + 500 WHERE name = 'Meera';
COMMIT;

SELECT * FROM accounts;
```

`COMMIT` means "I'm sure, make it permanent". Now the opposite. We empty a table by mistake, and take it back:

```run
START TRANSACTION;
DELETE FROM payments;
SELECT COUNT(*) AS during FROM payments;

ROLLBACK;
SELECT COUNT(*) AS after_rollback FROM payments;
```

Zero, and then all ten again. That's a good feeling.

::: remember
MySQL normally commits every statement by itself, the moment you run it. This is called **autocommit**. ROLLBACK only helps if you wrote `START TRANSACTION` **before** the mistake.
:::

### SAVEPOINT: a bookmark inside a transaction
In a long transaction you may want to undo only the last part. Put down a bookmark:

```run
START TRANSACTION;
INSERT INTO teachers VALUES (4, 'Kavita');
SAVEPOINT after_kavita;
INSERT INTO teachers VALUES (5, 'Wrong Person');

ROLLBACK TO after_kavita;
COMMIT;

SELECT * FROM teachers;
```

Kavita stayed. The wrong person never happened.

## ACID: the four promises
Every serious database makes four promises about transactions. The first letters spell **ACID**.

| Promise | Simple meaning | In the bank |
|---|---|---|
| **Atomicity** | All steps, or none | Money never leaves one account without reaching the other |
| **Consistency** | The rules hold before and after | A balance that must not be negative never is |
| **Isolation** | Two people at once don't see each other's half-done work | You can't see my transfer while it's halfway |
| **Durability** | Once committed, it stays | The power fails a second later, and the transfer is still there |

Isolation has levels, from loose and fast to strict and slow: `READ UNCOMMITTED`, `READ COMMITTED`, `REPEATABLE READ` and `SERIALIZABLE`. MySQL starts you at `REPEATABLE READ`, which means that if you read the same row twice in one transaction, you see the same thing twice.

::: mistake
Expecting to roll back a `CREATE`, `ALTER`, `DROP` or `TRUNCATE`. In MySQL these commit at once, and they also commit anything you had open before them.
:::

## Practice
::: try Sana has paid ₹2,000 more in cash on 12 April 2026. Record it as payment 11.
```run
INSERT INTO payments (id, student_id, amount, paid_on, method)
VALUES (11, 7, 2000, '2026-04-12', 'Cash');

SELECT * FROM payments WHERE student_id = 7;
```
:::
::: try Kabir's SQL marks have arrived: 61. Update only that one enrolment.
Kabir is student 4, SQL is course 2. Both conditions are needed. With only `student_id = 4`, you'd change his Python marks too.
```run
UPDATE enrollments
SET marks = 61
WHERE student_id = 4 AND course_id = 2;

SELECT * FROM enrollments WHERE student_id = 4;
```
:::
::: ask You ran `UPDATE students SET city = 'Indore';` without WHERE and without a transaction. Can ROLLBACK save you?
No. Autocommit already saved it. Your only way back is a backup. This is why, on a real database, careful people type `START TRANSACTION;` first, look at the result, and only then COMMIT.
:::
