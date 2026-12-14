# Building Tables
> Creating, changing and removing tables with CREATE, ALTER, DROP and TRUNCATE, choosing data types, and rules that keep bad data out.
---
## Plan on paper first
Before a carpenter builds a cupboard, they ask what will go inside. Do the same with a table. For every column, answer three questions:

1. What is it called?
2. What **type** of value goes in?
3. What **rules** must the value follow?

Ten minutes here saves ten days later, because changing a table that already has a lakh rows is much harder than planning it.

These commands are called **DDL**, Data Definition Language. They deal with the shape of the table, not the rows in it.

## Your first table
First you need a database, which is like a folder for tables. On your own computer, run this once:

```sql
CREATE DATABASE institute;
USE institute;
```

`USE` means "from now on, I'm talking about this one". Now the table:

```run lone
CREATE TABLE students (
  id     INT,
  name   VARCHAR(50),
  age    INT,
  joined DATE
);

DESCRIBE students;
```

Read it aloud: "Create a table called students. It has an id, which is a whole number. It has a name, which is text up to 50 letters…"

Three small things that trip up beginners: columns are separated by commas, there's **no comma after the last one**, and the statement ends with a semicolon.

`DESCRIBE` shows the structure of a table. Use it whenever you meet a new table. The `Null` column says YES, so at the moment MySQL would let you save a student with no name. We'll fix that soon.

## Choosing the right type
A type is a promise about what a column holds. The right one saves space, blocks nonsense and makes sorting work.

| You want to store | Use | Why |
|---|---|---|
| Age, count, id | `INT` | Whole numbers up to about 210 crore |
| A very large id | `BIGINT` | When INT is too small |
| Money, percentage | `DECIMAL(10,2)` | Exact. 10 digits in all, 2 after the point |
| Name, city, email | `VARCHAR(50)` | Text of any length up to the limit |
| Fixed codes such as `MP`, `IN` | `CHAR(2)` | Always the same length |
| Long text | `TEXT` | Descriptions, comments |
| A day | `DATE` | Written as `'2026-04-10'` |
| Day and time | `DATETIME` | `'2026-04-10 18:30:00'` |
| Yes or no | `BOOLEAN` | Stored as 1 or 0 |
| One of a few choices | `ENUM('UPI','Cash','Card')` | Nothing else is accepted |

::: class
Types are like containers in a kitchen. You can keep rice in a water bottle, but you'll regret it at dinner time. Numbers kept as text sort like words, so 100 comes before 20.
:::

Let me prove that last line, because it's a real bug in real projects:

```run lone
CREATE TABLE marks (as_text VARCHAR(10), as_number INT);
INSERT INTO marks VALUES ('9', 9), ('100', 100), ('20', 20);

SELECT as_text FROM marks ORDER BY as_text;
SELECT as_number FROM marks ORDER BY as_number;
```

The same three values, in two different orders. As text, MySQL compares letter by letter, and "1" comes before "2".

### Never keep money in FLOAT
`FLOAT` and `DOUBLE` store numbers approximately, like saying "about one third". That's fine for a temperature. It isn't fine for fees.

```run lone
CREATE TABLE money (f FLOAT, d DECIMAL(10,2));
INSERT INTO money VALUES (0.1, 0.1), (0.2, 0.2);

SELECT SUM(f) AS with_float, SUM(d) AS with_decimal FROM money;
```

### Don't store phone numbers as INT
You never add or multiply phone numbers. They can start with 0 or +91, and they're too big for INT anyway. If you won't do maths with it, it's text: `VARCHAR(15)`.

## Constraints: rules the table enforces
A **constraint** is a rule written into the table. Your app may have a bug, and a tired person may type rubbish, but the table itself will refuse.

| Constraint | What it says |
|---|---|
| `NOT NULL` | This can't be left empty |
| `UNIQUE` | No two rows can have the same value |
| `PRIMARY KEY` | Unique and not empty: the row's identity |
| `FOREIGN KEY` | The value must exist in another table |
| `DEFAULT` | If nobody gives a value, use this one |
| `CHECK` | The value must pass this test |
| `AUTO_INCREMENT` | MySQL fills in the next number for you |

Here's a properly built table:

```run lone
CREATE TABLE students (
  id     INT PRIMARY KEY AUTO_INCREMENT,
  name   VARCHAR(50) NOT NULL,
  email  VARCHAR(100) UNIQUE,
  age    INT CHECK (age >= 10),
  city   VARCHAR(50) DEFAULT 'Indore',
  joined DATE NOT NULL
);

INSERT INTO students (name, email, age, joined)
VALUES ('Asha', 'asha@example.com', 20, '2026-01-10');

SELECT * FROM students;
```

We never gave an id or a city. MySQL filled in `1` and `Indore`.

Now try to break each rule. This is the best way to learn them:

```run lone fails
CREATE TABLE students (id INT PRIMARY KEY, age INT CHECK (age >= 10));
INSERT INTO students VALUES (1, 4);
```

```run lone fails
CREATE TABLE students (id INT PRIMARY KEY, name VARCHAR(50) NOT NULL);
INSERT INTO students VALUES (1, NULL);
```

```run lone fails
CREATE TABLE students (id INT PRIMARY KEY, email VARCHAR(100) UNIQUE);
INSERT INTO students VALUES (1, 'asha@example.com');
INSERT INTO students VALUES (2, 'asha@example.com');
```

Read the messages slowly. Each one names the rule and the column. An error message is a teacher, not a punishment.

::: remember
UNIQUE allows NULL, and it allows many of them, because two unknown emails aren't the same email. PRIMARY KEY doesn't allow NULL at all. A table can have many UNIQUE columns but only one PRIMARY KEY.
:::

## Connecting tables with a foreign key
```run lone
CREATE TABLE teachers (
  id   INT PRIMARY KEY,
  name VARCHAR(50) NOT NULL
);
CREATE TABLE courses (
  id         INT PRIMARY KEY,
  name       VARCHAR(50) NOT NULL,
  teacher_id INT,
  FOREIGN KEY (teacher_id) REFERENCES teachers(id)
);

DESCRIBE courses;
```

**Order matters.** Create `teachers` first, because `courses` points to it. You can't point at something that isn't there yet.

### What if the teacher leaves?
Suppose Anita teaches Python, and you delete Anita. What should happen to Python? You decide, when you create the key:

| Written after the foreign key | When Anita is deleted |
|---|---|
| Nothing, or `ON DELETE RESTRICT` | MySQL refuses. Deal with her courses first |
| `ON DELETE SET NULL` | Python stays, with no teacher |
| `ON DELETE CASCADE` | Python is deleted too |

```run lone
CREATE TABLE teachers (id INT PRIMARY KEY, name VARCHAR(50));
CREATE TABLE courses (
  id INT PRIMARY KEY, name VARCHAR(50), teacher_id INT,
  FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE SET NULL
);
INSERT INTO teachers VALUES (1, 'Anita'), (2, 'Farhan');
INSERT INTO courses VALUES (1, 'Python', 1), (2, 'SQL', 2);

DELETE FROM teachers WHERE id = 1;
SELECT * FROM courses;
```

::: mistake
Adding `ON DELETE CASCADE` everywhere because it makes errors go away. Delete one student by accident, and their payments, marks and attendance vanish too. Use it only when the child rows mean nothing on their own.
:::

## ALTER: changing a table later
Six months in, you need a phone number for every student. You don't rebuild the table, you **alter** it.

```run
ALTER TABLE students ADD COLUMN phone VARCHAR(15);
ALTER TABLE students MODIFY COLUMN city VARCHAR(80);
ALTER TABLE students RENAME COLUMN joined TO joined_on;
ALTER TABLE students DROP COLUMN age;

DESCRIBE students;
```

| You want to | Write |
|---|---|
| Add a column | `ADD COLUMN phone VARCHAR(15)` |
| Change its type | `MODIFY COLUMN city VARCHAR(80)` |
| Rename it | `RENAME COLUMN joined TO joined_on` |
| Remove it, with its data | `DROP COLUMN age` |
| Add a rule | `ADD CONSTRAINT fee_ok CHECK (fee > 0)` |

Existing rows get NULL in a new column, unless you give it a DEFAULT. PostgreSQL writes `ALTER COLUMN city TYPE VARCHAR(80)` in place of `MODIFY`.

## DROP, TRUNCATE and DELETE
Three commands that all "remove things". This is one of the most common interview questions in India, so learn it properly.

@art flow
{"items":[["DELETE","Takes out the books you name. The shelf stays"],["TRUNCATE","Empties the whole shelf in one go. The shelf stays"],["DROP","Throws away the shelf, with the books on it"]],"plain":true}
The library version. Say this in an interview and then give the table below.
@end

| | `DELETE` | `TRUNCATE` | `DROP` |
|---|---|---|---|
| Removes | The rows you choose | Every row | Rows and the table itself |
| Can use `WHERE` | Yes | No | No |
| Can be undone with `ROLLBACK` | Yes | Not in MySQL | Not in MySQL |
| `AUTO_INCREMENT` restarts | No | Yes | The table is gone |
| Family | DML | DDL | DDL |

Here's the AUTO_INCREMENT difference, which most people only read about:

```run lone
CREATE TABLE a (id INT PRIMARY KEY AUTO_INCREMENT, name VARCHAR(20));
CREATE TABLE b (id INT PRIMARY KEY AUTO_INCREMENT, name VARCHAR(20));
INSERT INTO a (name) VALUES ('Asha'), ('Ravi');
INSERT INTO b (name) VALUES ('Asha'), ('Ravi');

DELETE FROM a;
TRUNCATE TABLE b;

INSERT INTO a (name) VALUES ('Meera');
INSERT INTO b (name) VALUES ('Meera');
SELECT 'after DELETE' AS how, id, name FROM a
UNION ALL
SELECT 'after TRUNCATE', id, name FROM b;
```

After DELETE the numbers carry on from 3. After TRUNCATE they start again from 1.

::: mistake
Running `DROP TABLE` on the real database while thinking you're on the test one. There's no "Are you sure?". Check which database you're in with `SELECT DATABASE();` and always have a backup.
:::

## Practice
::: try Create a books table: an automatic id, a title that must be given, a price that must be above 0, and a number of copies that is 1 unless someone says otherwise.
```run lone
CREATE TABLE books (
  id     INT PRIMARY KEY AUTO_INCREMENT,
  title  VARCHAR(100) NOT NULL,
  price  DECIMAL(8,2) CHECK (price > 0),
  copies INT DEFAULT 1
);
INSERT INTO books (title, price) VALUES ('Let Us C', 399.00);
SELECT * FROM books;
```
:::
::: try Which type would you choose for a pin code, a blood group, a fee, and a date of birth?
Pin code: `CHAR(6)`, because you never do maths with it. Blood group: `ENUM` or `VARCHAR(3)`. Fee: `DECIMAL(10,2)`. Date of birth: `DATE`. Don't store age at all if you have the date of birth, because age is wrong again every birthday.
:::
::: ask Why does `DROP TABLE teachers` fail in our institute, while `DROP TABLE payments` works?
`courses` has a foreign key pointing at `teachers`, so dropping it would leave courses pointing at nothing. No table points at `payments`, so it can go.
:::
