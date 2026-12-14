# Project and Interview Questions
> Design and build a small library database from a conversation, then answer the SQL questions that placement interviews really ask.
---
## How to use this chapter
You've learnt the words. Now you'll make sentences. First we build something from nothing, the way you would at work. Then come the interview questions.

Don't open an answer until you've written your own, even a wrong one. Ten minutes of being stuck teaches more than an hour of reading.

## Project: a library
A librarian tells you, "We have books. Some books have several copies. Members borrow a copy and return it. If they're late we charge ₹2 a day. And I want to know which books are popular."

### Step 1: underline the nouns
Nouns usually become tables: **books**, **copies**, **members**, **loans**. Verbs usually become relationships: a member *borrows* a copy.

Why separate books and copies? "Let Us C" is one book with one author. But three copies of it stand on the shelf, and each can be with a different member. If you put `is_borrowed` on the book, you can lend only one.

### Step 2: ask about each pair
| Pair | Relationship | So |
|---|---|---|
| Book and copy | One book, many copies | `copies.book_id` |
| Member and copy | Many to many, over time | A middle table, `loans` |

### Step 3: build it
```run lone
CREATE TABLE books (
  id     INT PRIMARY KEY,
  title  VARCHAR(100) NOT NULL,
  author VARCHAR(50)
);
CREATE TABLE copies (
  id      INT PRIMARY KEY,
  book_id INT NOT NULL,
  FOREIGN KEY (book_id) REFERENCES books(id)
);
CREATE TABLE members (
  id   INT PRIMARY KEY,
  name VARCHAR(50) NOT NULL
);
CREATE TABLE loans (
  id          INT PRIMARY KEY,
  copy_id     INT NOT NULL,
  member_id   INT NOT NULL,
  taken_on    DATE NOT NULL,
  due_on      DATE NOT NULL,
  returned_on DATE,
  FOREIGN KEY (copy_id)   REFERENCES copies(id),
  FOREIGN KEY (member_id) REFERENCES members(id),
  CHECK (due_on > taken_on)
);

INSERT INTO books VALUES
  (1, 'Let Us C', 'Yashavant Kanetkar'), (2, 'Godan', 'Premchand'), (3, 'Gitanjali', 'Rabindranath Tagore');
INSERT INTO copies VALUES (1, 1), (2, 1), (3, 2), (4, 3);
INSERT INTO members VALUES (1, 'Asha'), (2, 'Ravi'), (3, 'Meera');
INSERT INTO loans VALUES
  (1, 1, 1, '2026-04-01', '2026-04-15', '2026-04-12'),
  (2, 2, 2, '2026-04-03', '2026-04-17', '2026-04-22'),
  (3, 3, 1, '2026-04-10', '2026-04-24', NULL),
  (4, 1, 3, '2026-04-14', '2026-04-28', NULL);

-- Which copies are out, with whom?
SELECT b.title, l.copy_id, m.name, l.due_on
FROM loans l
JOIN copies  c ON c.id = l.copy_id
JOIN books   b ON b.id = c.book_id
JOIN members m ON m.id = l.member_id
WHERE l.returned_on IS NULL
ORDER BY l.due_on;

-- Late fines, at Rs 2 a day
SELECT m.name, DATEDIFF(l.returned_on, l.due_on) * 2 AS fine
FROM loans l
JOIN members m ON m.id = l.member_id
WHERE l.returned_on > l.due_on;

-- Most popular books, including those nobody took
SELECT b.title, COUNT(l.id) AS times_taken
FROM books b
JOIN copies c     ON c.book_id = b.id
LEFT JOIN loans l ON l.copy_id = c.id
GROUP BY b.id, b.title
ORDER BY times_taken DESC, b.title;
```

Look how `returned_on` being NULL carries meaning here: the book is still out. A good design lets a missing value say something true.

### Step 4: make it your own
- Add a `reservations` table, for members waiting for a book.
- Write a view called `books_out`.
- Show members who have never borrowed anything.
- Stop a copy from being lent twice at once. Think about what you'd check first, and why it needs a transaction.

## Query questions
These use our institute's tables.

::: try 1. Find the second highest fee. Then the third. Then the Nth.
```run
SELECT fee
FROM (SELECT fee, DENSE_RANK() OVER (ORDER BY fee DESC) AS place FROM courses) r
WHERE place = 2;
```
Change 2 to any N. The other classic is `ORDER BY fee DESC LIMIT 1 OFFSET 1`, but that needs DISTINCT when two courses cost the same. Mention that and you'll stand out.
:::
::: try 2. Find duplicates: which ages belong to more than one student?
```run
SELECT age, COUNT(*) AS how_many
FROM students
GROUP BY age
HAVING COUNT(*) > 1
ORDER BY age;
```
Group by whatever should have been unique, and keep the groups bigger than one.
:::
::: try 3. Delete duplicates but keep one of each.
```run lone
CREATE TABLE leads (id INT PRIMARY KEY, phone VARCHAR(15));
INSERT INTO leads VALUES (1, '98260'), (2, '98261'), (3, '98260'), (4, '98260');

DELETE a FROM leads a
JOIN leads b ON a.phone = b.phone AND a.id > b.id;

SELECT * FROM leads;
```
A row is deleted when a twin with a **smaller id** exists. So the first one always survives.
:::
::: try 4. Show students who have no enrolment, in two ways.
```run
SELECT s.name FROM students s
LEFT JOIN enrollments e ON e.student_id = s.id
WHERE e.id IS NULL;

SELECT s.name FROM students s
WHERE NOT EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = s.id);
```
:::
::: try 5. Show the top scorer of each course, with ties.
```run
WITH ranked AS (
  SELECT course_id, student_id, marks,
         RANK() OVER (PARTITION BY course_id ORDER BY marks DESC) AS place
  FROM enrollments WHERE marks IS NOT NULL
)
SELECT c.name AS course, s.name AS student, r.marks
FROM ranked r
JOIN courses  c ON c.id = r.course_id
JOIN students s ON s.id = r.student_id
WHERE place = 1
ORDER BY c.id, s.name;
```
With ROW_NUMBER one of the tied students would be dropped at random.
:::
::: try 6. Find students enrolled in every course that Anita teaches.
```run
SELECT s.name
FROM students s
JOIN enrollments e ON e.student_id = s.id
JOIN courses c     ON c.id = e.course_id
WHERE c.teacher_id = 1
GROUP BY s.id, s.name
HAVING COUNT(DISTINCT c.id) = (SELECT COUNT(*) FROM courses WHERE teacher_id = 1);
```
"In every" questions are solved by counting: how many did they take, and how many are there?
:::
::: try 7. Swap all UPI payments to Card and all Card payments to UPI, in one statement.
```run
UPDATE payments
SET method = CASE method WHEN 'UPI' THEN 'Card' WHEN 'Card' THEN 'UPI' ELSE method END;

SELECT method, COUNT(*) AS payments FROM payments GROUP BY method ORDER BY method;
```
Two separate UPDATEs would fail: after the first one, everything is Card. And don't forget ELSE, or cash becomes NULL.
:::
::: try 8. Show the total collected each month, with the running total beside it.
```run
WITH monthly AS (
  SELECT MONTH(paid_on) AS m, SUM(amount) AS collected
  FROM payments GROUP BY MONTH(paid_on)
)
SELECT m, collected, SUM(collected) OVER (ORDER BY m) AS so_far
FROM monthly
ORDER BY m;
```
:::
::: try 9. Who paid this month but not last month? Use April and March 2026.
```run
SELECT DISTINCT s.name
FROM payments p
JOIN students s ON s.id = p.student_id
WHERE p.paid_on >= '2026-04-01' AND p.paid_on < '2026-05-01'
  AND NOT EXISTS (
    SELECT 1 FROM payments old
    WHERE old.student_id = p.student_id
      AND old.paid_on >= '2026-03-01' AND old.paid_on < '2026-04-01'
  );
```
:::
::: try 10. Show each student beside the next person to join after them.
```run
SELECT name, joined,
       LEAD(name) OVER (ORDER BY joined) AS next_person
FROM students
ORDER BY joined;
```
:::

## Theory questions
::: ask What's the difference between WHERE and HAVING?
WHERE filters rows before they're grouped. HAVING filters groups after. Only HAVING can use COUNT or SUM.
:::
::: ask DELETE, TRUNCATE and DROP?
DELETE removes chosen rows and can be rolled back. TRUNCATE empties the table in one go and restarts AUTO_INCREMENT. DROP removes the table itself. The first is DML, the other two are DDL.
:::
::: ask Primary key and unique key?
Both stop duplicates. A table has one primary key, and it can't be NULL. It can have many unique keys, and they allow NULL.
:::
::: ask UNION and UNION ALL?
UNION removes duplicate rows, which takes extra work. UNION ALL keeps everything and is faster.
:::
::: ask RANK, DENSE_RANK and ROW_NUMBER?
After two people tie for first, RANK gives 3 to the next one and DENSE_RANK gives 2. ROW_NUMBER never gives the same number twice.
:::
::: ask What is an index, and what does it cost?
A sorted copy of one or more columns that lets MySQL find rows without reading the whole table. It costs space and makes every insert, update and delete a little slower.
:::
::: ask Explain ACID with an example.
Use a bank transfer. Atomicity: both accounts change, or neither. Consistency: the rules still hold after. Isolation: nobody sees it half done. Durability: once it says done, a power cut can't undo it.
:::
::: ask CHAR and VARCHAR?
CHAR has a fixed length, good for codes like `MP`. VARCHAR uses only what it needs, up to a limit, and is right for names and emails.
:::
::: ask What's a correlated subquery?
One that uses a column from the outer query, so it's worked out again for each outer row. "Above the average of their own course" is the usual example.
:::
::: ask What is SQL injection and how do you stop it?
A user types SQL into an input, and the app runs it because it joined strings together. Stop it with placeholders, also called prepared statements.
:::

## How to answer in the room
1. **Repeat the question** in your own words. "So equal fees should count once, right?" Half of all wrong answers are right answers to a different question.
2. **Say the plan before the code.** "I'll group by student, then keep groups with more than one."
3. **Check it on two rows** aloud.
4. **Mention the edge.** What if there's a tie? What if it's NULL? What if there are no rows? This one habit separates people who've memorised SQL from people who understand it.

## Where you stand now
You started with a notebook of five names. You can now design tables that don't repeat themselves, ask them almost anything, keep the data safe, and make it fast.

Nobody remembers every function. Working developers look things up every day. What they keep in their head is the *picture*: rows walking past a guard, coins sorted into piles, a finger moving between two lists. If those pictures are clear to you, the rest is spelling.

Now go and build the library. Then build something of your own.
