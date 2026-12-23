# Finding the Rows You Want
> Keeping only the rows that matter with WHERE, joining conditions with AND and OR, and searching inside text with LIKE.
part: First steps
---
## Most questions begin with "only"
"Only the cash sales." "Only February." "Only bills above ₹50." In Excel you'd click the little filter arrow. In SQL you write `WHERE`:

```run
SELECT id, customer, item
FROM sales
WHERE pay_by = 'Cash';
```

Twenty sales went in, and five came out.

@art gate
{"ask":"pay_by = 'Cash' ?","pass":[["samosa","Ravi","Cash"],["chai","No name","Cash"],["chai","Sana","Cash"]],"stop":[["coffee","Meera","paid by UPI"],["cold","Kabir","paid by Card"],["cookie","Asha","paid by UPI"]]}
WHERE is a friendly guard at the door. Every row gets the same question. Only a "yes" gets in.
@end

## Text wears quotes, numbers don't
This one rule saves beginners hours:

- Text and dates go inside **single quotes**: `'Cash'`, `'2026-02-14'`
- Numbers go without quotes: `50`

```run
SELECT item, quantity, price
FROM sales
WHERE price = 80;
```

What if you forget the quotes?

```run fails
SELECT item FROM sales WHERE pay_by = Cash;
```

Without quotes, SQL thinks `Cash` is the name of a column. It looks for one, can't find it, and tells you.

## More than "equal to"
| Sign | Say it as | Example |
|---|---|---|
| `=` | is | `pay_by = 'UPI'` |
| `<>` | is not | `pay_by <> 'UPI'` |
| `>` | more than | `price > 30` |
| `<` | less than | `price < 30` |
| `>=` | this much or more | `rating >= 4` |
| `<=` | this much or less | `rating <= 3` |

Who was not so happy with us? These people deserve a free cookie:

```run
SELECT customer, item, rating
FROM sales
WHERE rating <= 3;
```

You can use a sum inside WHERE too. The big bills, ₹80 or more:

```run
SELECT customer, item, quantity * price AS bill
FROM sales
WHERE quantity * price >= 80;
```

## AND, OR: two questions at the door
`AND` is strict. **Both** answers must be yes. Snacks that were paid in cash:

```run
SELECT customer, item, category, pay_by
FROM sales
WHERE category = 'Snack' AND pay_by = 'Cash';
```

`OR` is relaxed. **One** yes is enough. Sales by Asha or by Meera:

```run
SELECT customer, item
FROM sales
WHERE customer = 'Asha' OR customer = 'Meera';
```

::: mistake
In English we say "show me Asha **and** Meera". In SQL that must be **OR**. One sale can't belong to both of them, so `customer = 'Asha' AND customer = 'Meera'` gives you nothing at all.
:::

### When both appear, use brackets
You want people who bought chai or cold coffee, and paid by card. Without brackets, SQL does AND first, the way maths does × before +, and you get a surprise. With brackets, everybody understands:

```run
SELECT customer, item, pay_by
FROM sales
WHERE (item = 'Masala Chai' OR item = 'Cold Coffee')
  AND pay_by = 'Card';
```

## Shortcuts you'll love
**IN** is for a list. Much nicer than writing OR many times:

```run
SELECT customer, item
FROM sales
WHERE item IN ('Samosa', 'Poha');
```

**BETWEEN** is for a range, and it keeps both ends. February's sales:

```run
SELECT id, sold_on, item
FROM sales
WHERE sold_on BETWEEN '2026-02-01' AND '2026-02-28';
```

Dates are written year, month, day: `'2026-02-28'`. Biggest part first, always two digits for the month and the day.

## Searching with LIKE
You remember it was some kind of coffee, but not the full name. `%` means "anything can be here":

```run
SELECT DISTINCT item
FROM sales
WHERE item LIKE '%Coffee%';
```

| Pattern | Finds |
|---|---|
| `'C%'` | Starts with C |
| `'%a'` | Ends with a |
| `'%ee%'` | Has "ee" somewhere |

::: class
`%` is the person who says "whatever, anything works for me". `'Cold%'` means: the first word must be Cold, and after that, whatever.
:::

## Practice
::: try Show all sales where someone bought 3 or more of one thing.
```run
SELECT customer, item, quantity
FROM sales
WHERE quantity >= 3;
```
:::
::: try Which items on the menu cost between ₹20 and ₹40? Use the items table.
```run
SELECT name, price
FROM items
WHERE price BETWEEN 20 AND 40;
```
Both ₹20 and ₹40 are in, because BETWEEN keeps its ends.
:::
::: try Find the drinks sold in March that were not paid by UPI.
```run
SELECT sold_on, customer, item, pay_by
FROM sales
WHERE category = 'Drink'
  AND sold_on BETWEEN '2026-03-01' AND '2026-03-31'
  AND pay_by <> 'UPI';
```
Three small questions, joined by AND. Build it one line at a time and run it after each line.
:::

### A "stupid" question: why one equals sign, when other languages use two?
Because in SQL you ask, "Is it the same?", and nearly never "Put this in here". There was nothing to mix it up with, so one was enough.

