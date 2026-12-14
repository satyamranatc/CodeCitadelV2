# Databases from Zero
> What a database is, why a notebook or Excel sheet stops being enough, and how tables connect to each other.
---
## Why databases exist
Imagine you run a small coaching institute. On day one you have five students, so you write their names in a notebook. It works perfectly.

Six months later you have 400 students. A parent calls and asks, "Has my daughter paid her second fee?" Now you turn pages. Her phone number is in one notebook, her course is in a second, and her payment is in a third. Someone spelled her name differently in each.

So you move to Excel. That helps for a while, and then new problems arrive:

- Two people open the file and one person's changes wipe out the other's.
- Someone types "twenty" in the age column and your totals break.
- Ravi changes his phone number. It's written in nine rows, and you fix seven of them.
- The file has two lakh rows and takes a minute to open.

A **database** is an organised store of data that solves exactly these problems. It lets many people work at once, refuses wrong data, keeps each fact in one place, and finds one row among crores in a blink.

::: class
Think of a school library. The books are the **data**. The librarian is the **DBMS**. You never walk into the store room and pull out a book yourself. You ask the librarian, who checks whether you're allowed, finds it, and hands it over. **SQL** is the language you ask in.
:::

## DBMS, SQL and MySQL: who is who
Beginners mix these three up all the time, so let's settle it.

| Word | What it is | In the library |
|---|---|---|
| Database | The data itself, neatly arranged | The books |
| DBMS | The software that looks after the data | The librarian |
| SQL | The language you use to ask the DBMS for things | The words you speak |
| MySQL | One company's DBMS. Others are PostgreSQL, Oracle and SQL Server | One particular librarian |

SQL stands for **Structured Query Language**. Some people say "S-Q-L", some say "sequel". Both are fine.

Once you learn SQL, you can talk to almost any of these systems. The accents differ a little, but the language is the same. These notes use MySQL 8, and tell you when another database does it differently.

@art flow
{"items":[["You or an app","Ask a question in SQL"],["MySQL (the DBMS)","Checks it, plans it, does the work"],["Disk","Where the tables really live"]],"back":"The answer comes back as a table"}
You never touch the files on the disk. Every request goes through the DBMS.
@end

## A table, part by part
Databases like MySQL keep everything in **tables**. A table is about one kind of thing: students, or courses, or payments. Never a mixture.

@art anatomy
Every table you will ever meet has these same parts.
@end

- A **row** (also called a record) is one thing. One row, one student.
- A **column** (also called a field) is one fact about that thing. Every row has the same columns.
- A **cell** holds a single value. Not a list, not two values with a comma. One value.
- Each column has a **type**. Age takes numbers, joined takes dates. Type "twenty" into age and MySQL refuses.

And sometimes a cell is empty. Look at Neha's city: it says `NULL`. **NULL means "we don't know"**. It isn't zero, and it isn't an empty word. That small idea causes a surprising number of bugs, and we'll come back to it.

## Primary key: the roll number
Suppose two students are called Neha. You say "update Neha's marks". Which Neha?

This is why schools give roll numbers. A database has the same idea, called the **primary key**: a column whose value is different in every row and is never empty.

::: class
Your name can match someone else's. Your Aadhaar number can't. A primary key is each row's Aadhaar number.
:::

Two rules, and MySQL enforces both:

1. **Unique.** No two rows can share it.
2. **Never NULL.** Every row must have one.

Watch what happens if you try to add a second student with id 1:

```run fails
INSERT INTO students (id, name) VALUES (1, 'Rohan');
```

MySQL didn't quietly accept it. It stopped you. That is the whole point: the rule lives in the database, so nobody can forget it.

::: mistake
Using a phone number or email as the primary key. People change them, and some share them. Use a plain number that has no meaning outside the database, such as `id`.
:::

## Foreign key: how tables hold hands
Asha has paid twice. Where do we write that? If we add her name, city and age again in every payment, we're back to the messy notebook.

Instead, the payments table stores only her **id**.

@art match
{"left":["students",["1  Asha","2  Ravi","3  Meera"]],"right":["payments (student_id)",["1  ₹8,000","1  ₹5,000","2  ₹4,000","3  ₹5,000"]],"links":[[0,0],[0,1],[1,2],[2,3]],"keep":"all"}
student_id in payments points back to id in students. Asha's details are written once and used twice.
@end

A column that points to another table's primary key is called a **foreign key**. It comes with a promise: the thing it points to must exist. Try to record a payment for student 99, who doesn't exist:

```run fails
INSERT INTO payments VALUES (11, 99, 5000, '2026-04-12', 'UPI');
```

Long message, simple meaning: "there is no student 99, so I won't keep a payment for them". Without this rule you'd slowly collect payments that belong to nobody.

## Three kinds of relationship
Ask two questions about any pair of tables: "Can one of these have many of those?" and then the same thing backwards.

| Relationship | Example | Where the key goes |
|---|---|---|
| One to many | One student, many payments | In the "many" table: `payments.student_id` |
| One to one | One student, one ID card | In either table, marked unique |
| Many to many | A student takes many courses, a course has many students | In a third table between them |

The third one needs care. You can't write "Python, SQL" in a student's row, because a cell holds one value. So we create a table in the middle. Ours is called `enrollments`, and each row says "this student joined this course".

@art match
{"left":["students",["Asha","Ravi","Meera"]],"right":["courses",["Python","SQL","Java","Web Design"]],"links":[[0,0],[0,1],[1,0],[1,2],[2,1],[2,3]],"keep":"all"}
Each line here is one row in enrollments. The middle table is also the natural home for facts about the pair, such as marks.
@end

## The institute we will use in every chapter
From here to the last chapter, we work with the same small institute. Five tables, eight students. It's small on purpose: you can check every answer with your own eyes.

@art schema
Follow the lines from a foreign key to the primary key it points to.
@end

```run
SELECT * FROM students;
SELECT * FROM courses;
```

`SELECT * FROM students` means "show me everything in students". You've just read your first SQL.

Notice a few odd things in this data, because they're there to teach you something later:

- **Neha** has no city.
- **Dev** has joined the institute but hasn't taken any course.
- **Tally** has no teacher and no students.
- **Kabir** and **Arjun** each have a course with no marks yet.

Real data is full of gaps like these. Most wrong reports come from forgetting them.

## The five families of SQL commands
SQL has a few dozen commands, but they fall into five families. Interviewers love asking this, and it's also the map of the next chapters.

@art family
{"items":[["DDL","Definition","Build or change the table itself","CREATE, ALTER, DROP, TRUNCATE"],["DML","Manipulation","Change the rows inside","INSERT, UPDATE, DELETE"],["DQL","Query","Read the rows","SELECT"],["TCL","Transaction control","Save a group of changes, or undo it","COMMIT, ROLLBACK, SAVEPOINT"],["DCL","Control","Decide who may do what","GRANT, REVOKE"]]}
DDL builds the cupboard. DML puts things in and takes them out. DQL looks inside.
@end

## Where to practise
You don't need to install anything today. Under every query in these notes there's a **Run it yourself** button. It sends your query to a real MySQL, with our five tables ready. Change it, break it, see what happens. The tables are made fresh every time, so you can't damage anything.

When you want MySQL on your own computer, install **MySQL Community Server** and **MySQL Workbench** from mysql.com.

## Check yourself
::: ask A phone's contact list is a kind of table. What are its rows, its columns, and a good primary key?
Each contact is a row. Name, number and email are columns. The name is a poor key, because you may know two Rahuls. The number is better but can change. The phone itself secretly gives every contact an id number, and that's the real primary key.
:::
::: ask One teacher teaches many courses, and each course has one teacher. Where does the foreign key go?
In `courses`, as `teacher_id`. The key always goes on the "many" side. If you put it in `teachers`, Anita would need several values in one cell.
:::
::: ask Is NULL the same as 0?
No. If marks are 0, the student wrote the exam and scored nothing. If marks are NULL, we don't know the marks: perhaps the exam hasn't happened. Treating one as the other ruins averages.
:::
