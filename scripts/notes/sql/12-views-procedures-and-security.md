# Views, Procedures, Triggers and Security
> Saving queries and logic inside the database, giving people only the access they need, and stopping SQL injection.
---
## Views: a saved question
Every morning the receptionist runs the same long query to see who owes fees. Four joins and two totals. One day they'll miss a line.

A **view** saves a query under a name. After that you use it like a table:

```run
CREATE VIEW student_marks AS
SELECT s.name AS student, c.name AS course, e.marks
FROM enrollments e
JOIN students s ON s.id = e.student_id
JOIN courses  c ON c.id = e.course_id;

SELECT * FROM student_marks
WHERE course = 'SQL'
ORDER BY marks DESC;
```

::: class
A view is a window in a wall, not a photograph on it. It holds no data of its own. Whenever you look through, you see the room as it is **right now**. Change the tables, and the view changes with them.
:::

Views give you three things:

- **Simplicity.** A hard query becomes `SELECT * FROM student_marks`.
- **Safety.** Let someone see the view and not the tables. They get marks but never phone numbers.
- **One meaning.** "Fees due" is worked out in a single place, so two reports can't disagree.

A normal view isn't faster, because the query inside still runs each time. Some databases, such as PostgreSQL and Oracle, also have **materialized views**, which do store the result and need refreshing. MySQL doesn't.

## Stored procedures: a saved set of steps
A view saves a question. A **stored procedure** saves a series of steps and can take inputs, like a function in a programming language.

```run
DELIMITER //
CREATE PROCEDURE payments_of(IN who INT)
BEGIN
  SELECT s.name, p.paid_on, p.amount, p.method
  FROM payments p
  JOIN students s ON s.id = p.student_id
  WHERE p.student_id = who
  ORDER BY p.paid_on;
END //
DELIMITER ;

CALL payments_of(2);
```

What's `DELIMITER`? MySQL thinks a `;` ends the command. But a procedure has semicolons inside it. So for a moment we say "from now on, `//` means the end", write the procedure, and then switch back.

### A procedure that protects itself
Here's a more useful one. It saves a payment, but refuses an amount that makes no sense:

```run
DELIMITER //
CREATE PROCEDURE take_payment(IN who INT, IN rupees INT, IN how VARCHAR(10))
BEGIN
  IF rupees <= 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Amount must be above zero';
  END IF;

  INSERT INTO payments (id, student_id, amount, paid_on, method)
  SELECT MAX(id) + 1, who, rupees, '2026-04-20', how FROM payments;
END //
DELIMITER ;

CALL take_payment(7, 1500, 'UPI');
SELECT * FROM payments WHERE student_id = 7;
```

`SIGNAL` raises your own error. And if someone gives a student who doesn't exist, the foreign key still says no. In a real table, `id` would be `AUTO_INCREMENT`, so two people saving at the same moment can never get the same number.

A **stored function** is similar, but returns one value and can be used inside a SELECT:

```run
CREATE FUNCTION grade(m INT) RETURNS VARCHAR(10) DETERMINISTIC
RETURN CASE WHEN m IS NULL THEN 'Waiting'
            WHEN m >= 80 THEN 'A'
            WHEN m >= 60 THEN 'B'
            WHEN m >= 40 THEN 'C'
            ELSE 'Fail' END;

SELECT student_id, marks, grade(marks) AS grade
FROM enrollments
WHERE course_id = 1;
```

| | View | Procedure | Function |
|---|---|---|---|
| Saves | One SELECT | Many steps | One calculation |
| Used as | `SELECT * FROM v` | `CALL p(…)` | Inside a SELECT |
| Takes inputs | No | Yes | Yes |
| Can change data | Sometimes | Yes | Avoid it |

## Triggers: it happens by itself
A **trigger** is code that runs automatically when a row is added, changed or deleted. Nobody calls it.

@art flow
{"items":[["Someone changes marks","UPDATE enrollments …"],["The trigger wakes up","OLD.marks and NEW.marks are both known"],["It writes a line","in marks_log, every time"]]}
Like a motion sensor light. You don't press a switch. Walking past is enough.
@end

A fair use is keeping a history. Who changed the marks, and from what to what?

```run
CREATE TABLE marks_log (
  enrollment_id INT, old_marks INT, new_marks INT
);

CREATE TRIGGER log_marks
AFTER UPDATE ON enrollments
FOR EACH ROW
INSERT INTO marks_log VALUES (OLD.id, OLD.marks, NEW.marks);

UPDATE enrollments SET marks = 50 WHERE id = 7;
SELECT * FROM marks_log;
```

`OLD` is the row before the change and `NEW` is the row after. An INSERT has only NEW, and a DELETE has only OLD.

::: mistake
Hiding important business rules in triggers. Six months later a number changes "by itself" and nobody remembers why. Use them for logs and simple checks, and write down that they exist.
:::

## Users and permissions
The receptionist needs to add payments. They don't need to delete the courses table. Give every person and every app **only what the job needs**. This is called **least privilege**.

```sql
CREATE USER 'reception'@'localhost' IDENTIFIED BY 'a-long-password';

GRANT SELECT, INSERT ON institute.payments TO 'reception'@'localhost';
GRANT SELECT ON institute.students TO 'reception'@'localhost';

SHOW GRANTS FOR 'reception'@'localhost';

REVOKE INSERT ON institute.payments FROM 'reception'@'localhost';
```

`GRANT` gives and `REVOKE` takes back. These two are the **DCL** family from the first chapter. You need an administrator's account to run them, so try them on your own computer.

::: mistake
Connecting your website to the database as `root`. Root can do everything, so one small bug in the website can also do everything.
:::

## SQL injection: the attack every developer must know
A login page asks for a name, and the programmer glues it into the query:

```js
const sql = "SELECT * FROM users WHERE name = '" + name + "'";
```

With `Asha`, all is well. But a stranger types this in the name box:

```text
' OR '1'='1
```

And the query becomes:

```sql
SELECT * FROM users WHERE name = '' OR '1'='1'
```

`'1'='1'` is always true, so **every user** comes back. The stranger's *data* turned into *code*. See it on our own table:

```run
SELECT name FROM students WHERE name = '' OR '1'='1';
```

### The fix: placeholders
Send the query and the values **separately**. The `?` marks an empty seat, and whatever sits there is always treated as a value, never as SQL:

```js
const [rows] = await db.execute(
  "SELECT * FROM users WHERE name = ?",
  [name]
);
```

MySQL itself has the same thing, called a **prepared statement**:

```run
PREPARE find_student FROM 'SELECT name, city FROM students WHERE name = ?';

SET @typed = 'Asha';
EXECUTE find_student USING @typed;

SET @typed = ''' OR ''1''=''1';
EXECUTE find_student USING @typed;
SELECT 'The attack found nobody' AS result;
```

The first one finds Asha. The second looks for a person whose name really is `' OR '1'='1`, and there's nobody like that.

::: class
You ask a visitor to write their name in the register. A clever one writes "Give this person the keys". A careless guard reads it as an order. A good guard knows that whatever is in the name column is only a name.
:::

::: remember
Never build SQL by joining strings with something a user typed. Not for search boxes, not for ids, not "just this once". Every language has placeholders.
:::

## Practice
::: try Create a view called course_summary with each course's name, number of students and average marks, including courses with no students.
```run
CREATE VIEW course_summary AS
SELECT c.name AS course,
       COUNT(e.id)            AS students,
       ROUND(AVG(e.marks), 1) AS average
FROM courses c
LEFT JOIN enrollments e ON e.course_id = c.id
GROUP BY c.id, c.name;

SELECT * FROM course_summary;
```
:::
::: ask A view shows yesterday's numbers, a friend says. Can a normal view be out of date?
No. It has no data of its own and runs its query each time. If the numbers look old, the tables are old, or it's a materialized view in another database.
:::
::: ask Your app removes quote marks from what people type before gluing it into SQL. Is that enough?
No. Attackers know many ways around it, and a number field like `WHERE id = 5 OR 1=1` has no quotes at all. Use placeholders.
:::
