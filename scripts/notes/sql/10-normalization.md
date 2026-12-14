# Normalization: Designing Good Tables
> How to split one messy sheet into clean tables, step by step, with 1NF, 2NF, 3NF and BCNF in plain words.
---
## One big messy sheet
Here's how most institutes start. One sheet, everything in it:

| student | phone | courses | fee | teacher | teacher_phone |
|---|---|---|---|---|---|
| Asha | 98260 | Python, SQL | 8000, 5000 | Anita, Farhan | 70001, 70002 |
| Ravi | 98261 | Python, Java | 8000, 9000 | Anita, Anita | 70001, 70001 |
| Meera | 98262 | SQL | 5000 | Farhan | 70002 |

It looks convenient. Now live with it for a month, and three kinds of trouble appear. They have names, and examiners like them:

- **Update anomaly.** Anita changes her phone. It's written in three places. You fix two. Now the sheet has two answers and nobody knows which is true.
- **Insert anomaly.** You plan a new course, Data Science. You can't write it anywhere, because no student has joined it yet.
- **Delete anomaly.** Students leave and you delete their rows. When the last SQL student goes, you also lose the SQL fee and Farhan's phone number too.

**Normalization** is the method of splitting tables so that none of this can happen. The whole idea fits in one line:

::: remember
**One fact, one place.** If changing one thing in real life means changing two rows in the table, the design is wrong.
:::

::: class
Your friend changes their number. If you've saved it once in contacts, you change it once. If you've written it in your diary, on the fridge and on a chit in your wallet, one day you'll call the wrong one.
:::

## First, one idea: "depends on"
Everything here rests on one question: **if I know this, do I also know that?**

If I know the student id, I know the name. So name **depends on** student id. Books write it as `student_id → name` and call it a **functional dependency**.

If I know the city, do I know the student? No, since many students live in Indore. So student doesn't depend on city.

That's all. Keep asking "what does this column really depend on?", and the normal forms become common sense.

## 1NF: one value in each cell
**Rule: every cell holds a single value, and every row can be identified.**

"Python, SQL" in one cell breaks it. How would you count Python students? Or find who takes SQL, without also matching "MySQL Basics"? So each course gets its own row:

@art grids
{"items":[{"name":"before","head":["student","courses"],"rows":[["Asha","Python, SQL"],["Ravi","Python, Java"]],"off":[0,1]},{"name":"1NF","head":["student","course"],"rows":[["Asha","Python"],["Asha","SQL"],["Ravi","Python"],["Ravi","Java"]],"tone":[0,0,1,1]}],"arrows":["one value in each cell"]}
A row for each student and course. The key is now the pair: student and course together.
@end

Columns such as `course1`, `course2` and `course3` are the same mistake in disguise. What happens when someone takes a fourth?

## 2NF: the whole key, not half of it
After 1NF, our table's key has two parts: `(student_id, course_id)`.

| student_id | course_id | student_name | course_fee | marks |
|---|---|---|---|---|
| 1 | 1 | Asha | 8000 | 82 |
| 1 | 2 | Asha | 5000 | 91 |
| 2 | 1 | Ravi | 8000 | 67 |

**Rule: be in 1NF, and every other column must depend on the whole key, not a part of it.**

Ask the question for each column:

- `marks` depends on which student **and** which course. Whole key. It stays.
- `student_name` depends only on the student. Half the key. Out.
- `course_fee` depends only on the course. Half the key. Out.

@art grids
{"items":[{"name":"students","head":["id","name"],"rows":[["1","Asha"],["2","Ravi"]],"tone":[0,0]},{"name":"courses","head":["id","name","fee"],"rows":[["1","Python","8000"],["2","SQL","5000"]],"tone":[1,1]},{"name":"enrollments","head":["student_id","course_id","marks"],"rows":[["1","1","82"],["1","2","91"],["2","1","67"]],"tone":[2,2,2]}],"arrows":["and","and"]}
Asha's name is written once now, and Python's fee is written once.
@end

If a table's key is a single column, it can't have half a key. So it's in 2NF already.

## 3NF: nothing depends on a neighbour
Now look at the courses table:

| course_id | name | fee | teacher_name | teacher_phone |
|---|---|---|---|---|
| 1 | Python | 8000 | Anita | 70001 |
| 2 | SQL | 5000 | Farhan | 70002 |
| 3 | Java | 9000 | Anita | 70001 |

The key is one column, so it's in 2NF. But Anita's phone is still written twice. Why? Because the phone doesn't really depend on the course. It depends on the **teacher**, and the teacher depends on the course. It's a fact about a neighbour.

**Rule: be in 2NF, and no column may depend on another column that isn't a key.**

So teachers move to their own table, and courses keeps only `teacher_id`:

@art grids
{"items":[{"name":"courses","head":["id","name","fee","teacher_id"],"rows":[["1","Python","8000","1"],["2","SQL","5000","2"],["3","Java","9000","1"]],"tone":[1,1,1]},{"name":"teachers","head":["id","name","phone"],"rows":[["1","Anita","70001"],["2","Farhan","70002"]],"tone":[0,0]}],"arrows":["teacher_id points to"]}
Anita's phone is written once. This is 3NF, and it's how our institute's tables are built.
@end

There's an old line that helps you remember all three. Every column must depend on **the key, the whole key, and nothing but the key**. 1NF, 2NF, 3NF.

## BCNF: the strict elder brother
BCNF, Boyce-Codd Normal Form, closes one rare gap in 3NF. **Rule: whatever decides something else must itself be a key.**

Suppose a student takes each subject from one teacher, and each teacher teaches only one subject:

| student | subject | teacher |
|---|---|---|
| Asha | Python | Anita |
| Ravi | Python | Anita |
| Meera | Python | Joseph |
| Asha | SQL | Farhan |

The key is (student, subject). But knowing the **teacher** tells you the **subject**, and teacher isn't a key. So "Anita teaches Python" is written again and again. The fix is the same as always, a split: `(teacher, subject)` and `(student, teacher)`.

In practice, if you reach 3NF you're nearly always in BCNF too. Know the definition for exams, and aim for 3NF at work.

## The whole journey
| Form | Ask yourself | Fix |
|---|---|---|
| 1NF | Does any cell hold a list? | One row for each value |
| 2NF | Does any column need only half the key? | Move it to that half's own table |
| 3NF | Does any column depend on a non-key column? | Give that column its own table |
| BCNF | Does something that isn't a key decide something? | Split there |

## When to break the rules
Normalization has a price: more tables, so more joins. Sometimes people keep a copy on purpose. This is called **denormalization**.

- A report that's opened a thousand times a day may keep ready totals.
- An order saves the **price at that time**, even though the product has a price. This isn't a copy at all. Tomorrow the price will change, but what the customer paid will not.

Our `payments.amount` is like that. It records what was really paid, not what the course costs today.

::: mistake
Breaking the rules on day one "for speed". First design it clean. Then measure. Copy data only where there's a real, measured problem, and be ready to keep both copies the same.
:::

## Practice
::: try A shop has one table: order_id, customer_name, customer_phone, product, product_price, quantity. An order can have many products. Split it.
Four tables:
- `customers(id, name, phone)`
- `products(id, name, price)`
- `orders(id, customer_id, ordered_on)`
- `order_items(order_id, product_id, quantity, price_then)`

The last one is the middle table for a many to many relationship. `price_then` keeps the price on the day of the sale.
:::
::: ask A students table has pin_code, city and state. Is it in 3NF?
Strictly, no. If you know the pin code, you mostly know the city and state, so they depend on a column that isn't a key. In real life many people leave it, because pin codes hardly ever change city and the split isn't worth the join. Knowing the rule lets you break it on purpose.
:::
::: ask Can a table be in 3NF but not in 2NF?
No. Each form includes the ones before it. They're steps on a staircase.
:::
