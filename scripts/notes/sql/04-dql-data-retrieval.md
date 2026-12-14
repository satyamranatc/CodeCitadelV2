# Asking Questions with SELECT
> Choosing columns, filtering with WHERE, patterns, NULL, sorting and limits, and the order in which MySQL really reads your query.
---
## SELECT is a question
Nearly all the SQL you write in your life will be `SELECT`. It never changes anything. It only asks, so you can experiment without fear.

Every question has the same skeleton:

```sql
SELECT   which columns?
FROM     which table?
WHERE    which rows?
ORDER BY in what order?
LIMIT    how many?
```

Only `SELECT` is compulsory. The rest you add when you need them, always in this order.

## Choosing columns
`*` means every column. It's handy when you're exploring:

```run
SELECT * FROM teachers;
```

But in real work, ask only for what you need:

```run
SELECT name, city FROM students;
```

::: mistake
`SELECT *` inside an app. It carries columns nobody uses across the network, and when someone adds a password column next year, you're suddenly sending that too.
:::

### Calculations and nicknames
A column can be worked out on the spot. `AS` gives it a readable name, called an **alias**:

```run
SELECT name,
       fee,
       fee * 0.18       AS gst,
       fee * 1.18       AS total
FROM courses;
```

The table hasn't changed. These columns exist only in this answer.

### DISTINCT: each value once
```run
SELECT DISTINCT city FROM students;
```

Eight students, but only four cities, plus the one we don't know. DISTINCT looks at the whole row you selected, so `SELECT DISTINCT city, age` gives each different *pair*.

## WHERE: keeping the rows you want
WHERE is a security guard at the gate. Every row walks up, the guard asks one question, and only rows that answer "true" get in.

@art grids
{"items":[{"name":"students","head":["name","city","age"],"rows":[["Asha","Indore","20"],["Ravi","Bhopal","22"],["Meera","Indore","19"],["Kabir","Ujjain","24"],["Arjun","Indore","23"]],"on":[0,2,4],"off":[1,3]},{"name":"the answer","head":["name","city","age"],"rows":[["Asha","Indore","20"],["Meera","Indore","19"],["Arjun","Indore","23"]],"on":[0,1,2]}],"arrows":["WHERE city = 'Indore'"]}
Each row is checked on its own. Ravi and Kabir are turned away.
@end

```run
SELECT name, city, age
FROM students
WHERE city = 'Indore';
```

| Sign | Means | Example |
|---|---|---|
| `=` | Equal | `city = 'Indore'` |
| `<>` or `!=` | Not equal | `method <> 'Cash'` |
| `>` `<` | More than, less than | `age > 21` |
| `>=` `<=` | At least, at most | `marks >= 40` |

A single `=` here, unlike most programming languages. SQL has no `==`.

### AND, OR, NOT
`AND` needs both to be true. `OR` needs at least one.

```run
SELECT name, city, age
FROM students
WHERE city = 'Indore' AND age > 20;
```

Now be careful. You want students from Indore or Bhopal who are over 20:

```run
SELECT name, city, age
FROM students
WHERE city = 'Indore' OR city = 'Bhopal' AND age > 20;
```

Asha is 20 and Meera is 19. Why are they here? Because MySQL does **AND before OR**, just as maths does × before +. It understood "Indore (any age), or Bhopal over 20". Brackets say what you mean:

```run
SELECT name, city, age
FROM students
WHERE (city = 'Indore' OR city = 'Bhopal') AND age > 20;
```

::: remember
Whenever AND and OR appear together, use brackets. Even when you don't need them, the next reader does.
:::

## Shorter ways to filter
**IN** replaces a chain of ORs:

```run
SELECT name, city FROM students
WHERE city IN ('Bhopal', 'Ujjain');
```

**BETWEEN** covers a range, and **includes both ends**:

```run
SELECT name, joined FROM students
WHERE joined BETWEEN '2026-02-01' AND '2026-03-05';
```

Meera joined exactly on 1 February and Neha exactly on 5 March. Both are in.

**LIKE** finds a pattern. It has two special signs: `%` is any number of characters, even none, and `_` is exactly one.

| Pattern | Finds |
|---|---|
| `'A%'` | Starts with A |
| `'%a'` | Ends with a |
| `'%av%'` | Has "av" anywhere |
| `'_e%'` | Second letter is e |

```run
SELECT name FROM students WHERE name LIKE 'A%';
SELECT name FROM students WHERE name LIKE '_e%';
```

MySQL normally ignores capital and small letters here, so `'a%'` finds Asha too. PostgreSQL doesn't, and gives you `ILIKE` for that.

## NULL: the value that isn't there
Neha has no city. Let's find her:

```run
SELECT name FROM students WHERE city = NULL;
```

Nothing. No error either, which is the cruel part. Remember, NULL means "I don't know".

::: class
I ask you, "Is the number in my left pocket equal to the number in my right pocket?" You can't say yes. You can't say no either. You say, "I don't know." That's what `NULL = NULL` gives. And the guard at the gate lets in only those who say "yes".
:::

There's a special phrase for it:

```run
SELECT name FROM students WHERE city IS NULL;
```

The opposite is `IS NOT NULL`. And here's the trap that catches even experienced people. Find everyone who is **not** from Indore:

```run
SELECT name, city FROM students WHERE city <> 'Indore';
```

Where's Neha? She isn't from Indore… as far as we know. MySQL can't say "true", so it leaves her out. If you want her, ask for her:

```run
SELECT name, city FROM students
WHERE city <> 'Indore' OR city IS NULL;
```

## Sorting and limiting
Without `ORDER BY`, MySQL promises **nothing** about the order. It often looks sorted by id, until one day it doesn't.

```run
SELECT name, fee FROM courses
ORDER BY fee DESC;
```

`DESC` is high to low. `ASC`, low to high, is what you get if you say nothing. You can sort by several columns, and the second decides when the first one ties:

```run
SELECT name, city, age FROM students
WHERE city IS NOT NULL
ORDER BY city, age DESC;
```

Cities go A to Z, and inside each city the oldest comes first.

**LIMIT** keeps only the first few. With ORDER BY, it answers "top 3" questions:

```run
SELECT name, fee FROM courses
ORDER BY fee DESC
LIMIT 3;
```

**OFFSET** skips some first. This is how pages work in an app: page 2, with 3 on each page, skips the first 3.

```run
SELECT id, name FROM students
ORDER BY id
LIMIT 3 OFFSET 3;
```

SQL Server writes `SELECT TOP 3`, and Oracle writes `FETCH FIRST 3 ROWS ONLY`.

## The order MySQL really works in
You write SELECT first, but MySQL doesn't read it first. This one picture explains half of all beginner errors.

@art flow
{"items":[["1. FROM","Pick up the table"],["2. WHERE","Throw out rows"],["3. GROUP BY","Make piles"],["4. HAVING","Throw out piles"],["5. SELECT","Work out the columns"],["6. ORDER BY","Sort"],["7. LIMIT","Cut"]]}
We'll meet GROUP BY and HAVING two chapters from now. The other five you already know.
@end

Here's why you care. This looks perfectly reasonable:

```run fails
SELECT name, fee * 1.18 AS total
FROM courses
WHERE total > 7000;
```

"Unknown column 'total'"? But it's right there! Yes, but WHERE is step 2 and `total` is born in step 5. When the guard is checking rows, nobody has heard of `total` yet. So repeat the calculation:

```run
SELECT name, fee * 1.18 AS total
FROM courses
WHERE fee * 1.18 > 7000
ORDER BY total DESC;
```

And `ORDER BY total` works, because sorting is step 6, after the name exists.

## Practice
::: try Show the name and age of the two youngest students.
```run
SELECT name, age FROM students
ORDER BY age, name
LIMIT 2;
```
Asha and Sana are both 20. Without `name` in the ORDER BY, MySQL could give you either. Always break ties.
:::
::: try Find payments of ₹5,000 or more that were not made in cash.
```run
SELECT id, student_id, amount, method FROM payments
WHERE amount >= 5000 AND method <> 'Cash';
```
:::
::: try Which enrolments are still waiting for marks?
```run
SELECT * FROM enrollments WHERE marks IS NULL;
```
:::
::: ask What does `WHERE city NOT IN ('Indore', NULL)` return?
Nothing, ever. For Ravi it asks "Bhopal isn't Indore **and** Bhopal isn't unknown". The second half is "I don't know", so the whole thing is never true. Keep NULL out of a NOT IN list.
:::
