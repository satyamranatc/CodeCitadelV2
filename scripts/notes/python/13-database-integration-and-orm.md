# Python and Databases
> Saving data properly with SQLite, writing queries that can't be attacked, and what an ORM does for you.
---
In your notebook you wrote down who has paid. With twelve students you find it in a second. With twelve hundred, you leaf through it all evening. The notebook isn't bad. It just can't answer questions.

## SQLite: a database in one file
A text file is fine for a few notes. When you want to ask "which students in Indore have unpaid fees?", you want a database. Python comes with one. No installing, no password, no server.

```run
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE students (id INTEGER PRIMARY KEY, name TEXT, city TEXT)")
db.execute("INSERT INTO students (name, city) VALUES ('Asha', 'Indore')")
db.execute("INSERT INTO students (name, city) VALUES ('Ravi', 'Bhopal')")
db.commit()

for row in db.execute("SELECT id, name FROM students"):
    print(row)
```

`":memory:"` keeps it only while the program runs, which is good for trying things out. Write `"institute.db"` and it's a file that stays.

If SQL is new to you, read the SQL notes on this site first. Everything there works here with small changes.

@art flow
{"items":[["connect","Open the database"],["execute","Send one SQL sentence"],["fetchone, fetchall, or a loop","Read the answer"],["commit","Make the changes permanent"],["close","Let go"]]}
Every Python database library follows these same steps. The shared rules are called DB-API 2.0.
@end

::: mistake
Forgetting `commit()`. The row is there while your program runs, you print it, all is well. You start the program again, and it's gone.
:::

## Never build SQL with f-strings
A user types their name into your form, and you write:

```run
import sqlite3
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE users (name TEXT, phone TEXT)")
db.executemany("INSERT INTO users VALUES (?, ?)", [("Asha", "98765"), ("Ravi", "91234")])

name = "nobody' OR '1'='1"
query = f"SELECT * FROM users WHERE name = '{name}'"
print(query)
print(db.execute(query).fetchall())
```

Look at the query. The person typed a quote, and the rest of their text became part of your SQL. `'1'='1'` is always true, so they got **everyone's** phone number. This is **SQL injection**, and it's one of the oldest attacks on the web.

Send the values separately, with a `?` in their place:

```run
import sqlite3
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE users (name TEXT, phone TEXT)")
db.executemany("INSERT INTO users VALUES (?, ?)", [("Asha", "98765"), ("Ravi", "91234")])

name = "nobody' OR '1'='1"
print(db.execute("SELECT * FROM users WHERE name = ?", (name,)).fetchall())
print(db.execute("SELECT * FROM users WHERE name = ?", ("Asha",)).fetchall())
```

Now the strange text is only a strange name, and nobody has it.

::: remember
Values from people go in through `?`, never through `+`, `%` or an f-string. There's no exception to this rule.
:::

The comma in `(name,)` matters. It makes a tuple with one item.

### Rows with names, and all or nothing
```run
import sqlite3
db = sqlite3.connect(":memory:")
db.row_factory = sqlite3.Row
db.execute("CREATE TABLE accounts (name TEXT, balance INTEGER CHECK (balance >= 0))")
db.executemany("INSERT INTO accounts VALUES (?, ?)", [("Ravi", 300), ("Meera", 100)])
db.commit()

try:
    with db:
        db.execute("UPDATE accounts SET balance = balance + 500 WHERE name = 'Meera'")
        db.execute("UPDATE accounts SET balance = balance - 500 WHERE name = 'Ravi'")
except sqlite3.IntegrityError as error:
    print("Cancelled:", error)

for row in db.execute("SELECT * FROM accounts"):
    print(row["name"], row["balance"])
```

Ravi didn't have enough money, so the second step failed, and the first one was undone as well. `with db:` is a transaction. It commits if all goes well, and rolls back if anything fails.

## PostgreSQL and MySQL
A real website has many users at once, so it uses a database server. The steps are the same. The library, the address and the placeholder change.

```python
import os
import psycopg2

db = psycopg2.connect(os.environ["DATABASE_URL"])
with db, db.cursor() as cur:
    cur.execute("SELECT name FROM students WHERE city = %s", ("Indore",))
    for (name,) in cur.fetchall():
        print(name)
db.close()
```

| Database | Library | Placeholder |
|---|---|---|
| SQLite | `sqlite3`, built in | `?` |
| PostgreSQL | `psycopg2`, or the newer `psycopg` | `%s` |
| MySQL | `mysql-connector-python` | `%s` |

`%s` here is not Python's text formatting. The library puts the value in safely.

::: mistake
Writing the password in your code and pushing it to GitHub. Programs search GitHub for passwords day and night. Keep it in an environment variable, as `os.environ["DATABASE_URL"]` does here.
:::

## An ORM: tables as classes
With an **ORM** (object-relational mapper), a table is a class and a row is an object. You write Python, and it writes the SQL. The best known one is **SQLAlchemy**.

```bash
python3 -m pip install sqlalchemy
```

```python
from sqlalchemy import create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column

class Base(DeclarativeBase):
    pass

class Student(Base):
    __tablename__ = "students"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str]
    city: Mapped[str]

engine = create_engine("sqlite:///institute.db")
Base.metadata.create_all(engine)

with Session(engine) as session:
    session.add(Student(name="Asha", city="Indore"))
    session.commit()

    for s in session.scalars(select(Student).where(Student.city == "Indore")):
        print(s.id, s.name)
```

| | Plain SQL | ORM |
|---|---|---|
| You write | SQL in strings | Python classes |
| Good for | Reports, special queries, learning | Everyday adding, reading, changing |
| Watch out for | Injection, if you are careless | Slow queries you can't see |

Set `create_engine(..., echo=True)` while learning. It prints every query it sends, so you can see what your Python turned into.

::: mistake
The **N+1 problem**. You load 100 students, then read `student.course.name` in a loop. The ORM quietly sends one more query for each student, 101 in all. Ask for the courses together with the students, using `selectinload`.
:::

### A "stupid" question: a file or a database, when do I change over?
When you want to *ask*, or when two people write at the same time. SQLite is already in Python and needs no server. The step is smaller than you think.

::: remember
An ORM doesn't replace knowing SQL. When a page is slow, you'll be reading the SQL it made.
:::

## Practice
::: try Store three students' marks and print the average.
```run
import sqlite3
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE marks (name TEXT, score INTEGER)")
db.executemany("INSERT INTO marks VALUES (?, ?)", [("Asha", 88), ("Ravi", 64), ("Meera", 91)])
print(db.execute("SELECT AVG(score) FROM marks").fetchone()[0])
```
:::
::: try Write a safe search that finds names containing a piece of text.
The `%` signs belong to the value, not to the SQL.
```run
import sqlite3
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE students (name TEXT)")
db.executemany("INSERT INTO students VALUES (?)", [("Asha",), ("Ashok",), ("Ravi",)])

def search(text):
    return [r[0] for r in db.execute("SELECT name FROM students WHERE name LIKE ?", (f"%{text}%",))]

print(search("Ash"))
```
:::
::: ask When is SQLite enough, and when do you need PostgreSQL?
SQLite is right for one app on one device, for tests and for small sites. When many people **write** at the same time, or several servers need the same data, use PostgreSQL or MySQL.
:::
