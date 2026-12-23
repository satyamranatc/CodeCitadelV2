# The Data Model
> Why good DAX starts before the first formula: facts and dimensions, the star, one-to-many lines, and filters that run downhill.
---
## One giant sheet, or four small tables?
Many people bring one huge Excel sheet: date, product name, category, price, shop, city, quantity. "Masala Chai, Drinks" stands in it ten thousand times. It works, until you want to compare with last year, or show a product that nobody bought.

Power BI likes another shape better. Separate **what happened** from **what it was about**:

| | Fact table | Dimension table |
|---|---|---|
| Holds | events: orders, payments, visits | things: products, shops, days |
| Our shop | `Sales` | `Products`, `Shops`, `Dates` |
| Rows | very many, grows daily | few |
| You use it for | adding up | rows, columns and slicers |

::: class
A school register. One page lists the pupils: name, class, phone. Another page has the attendance: pupil number 7, Monday, present. Nobody writes Asha's phone number on every day of the attendance page.
:::

## The star
Put the facts in the middle and the dimensions around them. It looks like a star, so it's called a **star schema**.

@art star
{}
Each line joins two tables. The 1 stands at the dimension, the star (*) means "many" at the facts.
@end

**One to many** is easy to read: *one* product appears in *many* orders. So `ProductID` must be unique in `Products`, and may repeat in `Sales`.

### Draw the lines
1. Open the **Model view**, the third icon on the left.
2. Drag `Products[ProductID]` onto `Sales[ProductID]`.
3. The same for `Shops[ShopID]`.
4. `Dates` gets its line in chapter 12. We'll build that table with DAX.

## Filters run downhill
This is the most important picture in these notes. When you click "Snacks" in a slicer, the filter falls on `Products`. Two products are left. Then it runs **down the line** to `Sales`, and only their orders stay.

@art star
{"hot":"Products"}
From the 1 side to the many side. Like water: always down, never up by itself.
@end

@art rows
{"filters":[["Category","Snacks"]],"show":["Product","Category"]}
The slicer is on another table, but the sales obey.
@end

::: mistake
Hoping that a filter runs upwards. Put *Shop* in the rows and count products with `COUNTROWS ( Products )`, and every shop shows 4. The filter goes from Shops down to Sales, and stops there. It doesn't climb up to Products. The right question is asked of the facts: `DISTINCTCOUNT ( Sales[ProductID] )`.
:::

@art matrix
{"title":"How many products does each shop sell?","head":["Shop","COUNTROWS (Products)","DISTINCTCOUNT (Sales[ProductID])"],"rows":[["Vijay Nagar","4","4"],["Palasia","4","3"],["MP Nagar","4","3"]],"total":["Total","4","4"],"hot":[[1,1],[1,2]]}
Palasia never sold a samosa. Only the right column knows that.
@end

## The line you didn't expect: blank
Suppose an order has `ProductID` 9, but there is no product 9. Power BI doesn't lose the order. It shows it in a row called **(Blank)**. When you see that in a report, don't hide it. Somebody forgot to add a product.

## A few rules that save hours
- **Slicers and rows come from dimensions**, never from the fact table.
- **Keep the arrow on "Single"**. "Both" sounds helpful, but it makes results hard to explain and slow. Chapter 15 shows the better way.
- **Hide the ID columns** in `Sales`. Nobody should put them into a chart.
- **One star for each subject.** Sales and stock are two fact tables that share the same `Products`.

::: ask Does it have to be a star? My single sheet works.
For a small report, it's fine. But DAX is made for stars. Formulas get shorter, "last year" works, and the file is often much smaller, because a name is stored once and not ten thousand times.
:::

### A "stupid" question: why shouldn't I put it all into one table? In Excel I do!
It works, until you want to compare with a goal, or count customers who bought *nothing*. In one sales table, people without sales simply don't exist.

## Check yourself
::: ask Which of these are facts and which are dimensions: payments, students, courses, attendance, teachers?
Facts: payments and attendance. They happen, with a date. Dimensions: students, courses and teachers.
:::
::: ask What does the `1` and the `*` mean?
One row on this side belongs to many rows on the other. A value is unique at the 1.
:::
::: try Draw a star for your institute's fees on paper.
In the middle `Payments` with date, student ID, course ID and amount. Around it `Dates`, `Students` and `Courses`.
:::

::: remember
Facts in the middle, dimensions around. Filters run from 1 to many, downhill. A good model makes DAX easy, and a bad one can't be repaired with formulas.
:::
