# Variables, IF and SWITCH
> Formulas that people can read: VAR and RETURN, decisions, good or bad in colour, and why a variable isn't as variable as it sounds.
---
## Who is supposed to read this?
```dax-measure
Margin Text =
IF ( DIVIDE ( [Total Sales] - [Total Cost], [Total Sales] ) > 0.59, "Good: " & FORMAT ( DIVIDE ( [Total Sales] - [Total Cost], [Total Sales] ), "0.0%" ), "Check: " & FORMAT ( DIVIDE ( [Total Sales] - [Total Cost], [Total Sales] ), "0.0%" ) )
```

The same division stands there three times. The same thing with **variables**:

```dax-measure
Margin Text =
VAR Margin = DIVIDE ( [Total Sales] - [Total Cost], [Total Sales] )
VAR Shown  = FORMAT ( Margin, "0.0%" )
RETURN
    IF ( Margin > 0.59, "Good: ", "Check: " ) & Shown
```

@art matrix
{"title":"Much easier to trust","head":["Product","Margin Text"],"rows":[["Masala Chai","Good: 60.0%"],["Cold Coffee","Check: 58.3%"],["Samosa","Good: 60.0%"],["Sandwich","Check: 56.0%"]]}
Same result, a third of the length, and calculated only once.
@end

`VAR` gives a name to something. After `RETURN` comes the answer. You can have as many variables as you like, and one may use the ones above it.

::: class
In a recipe you don't write "the onions that were peeled, washed, cut and fried" five times. You write once: "Fry the onions. Put them aside." After that they're simply "the onions".
:::

## A variable is fixed
Here the name is misleading. A variable is calculated **once, where it's written**. After that it doesn't change any more:

```dax-measure
Doesn't Work =
VAR AllSales = [Total Sales]
RETURN
    CALCULATE ( AllSales, Shops[City] = "Indore" )
```

This gives 4,000, not 3,100. `AllSales` is already a finished number. CALCULATE can change filters as much as it likes, a 4,000 stays a 4,000.

@art flow
{"items":[["VAR AllSales = [Total Sales]","Calculated now: 4,000. Photo taken"],["CALCULATE ( AllSales, Indore )","Changes the filters, but looks at the photo"],["Result","4,000"]]}
A variable is a photo, not a window.
@end

Often that's just what you need: remember something *before* the filters change. Chapter 14 uses it for running totals.

## IF
```dax-measure
Goal Reached = IF ( [Total Sales] >= 1000, "Yes", "No" )
```

Without a third part you get a blank, and the row disappears if nothing else is in it.

| Sign | Means |
|---|---|
| `=`, `<>` | equal, not equal |
| `>`, `>=`, `<`, `<=` | greater, less |
| `&&` | and |
| `\|\|` | or |
| `NOT` | the opposite |
| `IN { 1, 2 }` | one of these |
| `&` | joins texts |

## SWITCH: more than two ways
An IF in an IF in an IF is a headache. `SWITCH ( TRUE (), ... )` goes through your conditions from top to bottom, and takes the first one that's true:

```dax-measure
Rating =
VAR S = [Total Sales]
RETURN
    SWITCH (
        TRUE (),
        S >= 1200, "Star",
        S >= 1000, "Good",
        S > 0,     "Push",
        "No sales"
    )
```

@art matrix
{"title":"Ratings","head":["Product","Total Sales","Rating"],"rows":[["Masala Chai","1,200","Star"],["Cold Coffee","1,200","Star"],["Sandwich","1,000","Good"],["Samosa","600","Push"]]}
The order matters. If S >= 1000 came first, nobody would be a star.
@end

And with a value in front, it compares with each one:

```dax-column
Season = SWITCH ( MONTH ( Sales[Date] ), 1, "Winter", 2, "Winter", 3, "Spring", "Other" )
```

## Colours that follow the numbers
A measure can give back a colour. Then use it under *Format*, at the **fx** button of a colour:

```dax-measure
Growth Colour = IF ( [Growth %] >= 0, "#0B7050", "#B4232C" )
```

Never rely on colour alone. Some people can't tell red from green. Add an arrow:

```dax-measure
Growth Arrow = IF ( [Growth %] >= 0, "▲ ", "▼ " ) & FORMAT ( [Growth %], "0%" )
```

## The trap with FORMAT
`FORMAT` makes a **text**. "1,200" as text looks like a number, but a chart can't draw it, and it sorts strangely: "1,200" comes before "600", because 1 comes before 6.

::: mistake
Writing `FORMAT ( [Total Sales], "#,##0" )` just to have a comma. Set the format of the measure on the ribbon instead. Use FORMAT only in titles and sentences. If the format must change by itself, look for *dynamic format strings* on the ribbon. They keep the number a number.
:::

## Find mistakes with variables
Your measure shows nonsense? Return one step instead of the result:

```dax-measure
Margin Text =
VAR Margin = DIVIDE ( [Total Sales] - [Total Cost], [Total Sales] )
VAR Shown  = FORMAT ( Margin, "0.0%" )
RETURN
    Margin          // look at this step first, then change it back
```

Step by step, you'll find the line where it goes wrong. It's the simplest and best debugger in DAX.

## Comments
`//` for one line, `/* ... */` for several. Write *why*, not *what*: `// without March, because the shop was closed`.

### A "stupid" question: I changed the filter, but my variable doesn't care. Why?
A variable is a photo. It was taken when `VAR` was run. After that you may change whatever you like, the photo stays the same. Good for speed, surprising the first time.

## Check yourself
::: ask Why are variables good, apart from the readability?
A part is calculated once instead of several times. And you can look at each step on its own.
:::
::: ask `VAR X = [Total Sales] RETURN CALCULATE ( X, Products[Category] = "Drinks" )` on a card: 2,400 or 4,000?
4,000. X was already calculated before the filter came.
:::
::: try Write a measure that says "Mostly drinks" if drinks have more than half of the sales, and "Mostly snacks" otherwise.
`VAR Share = DIVIDE ( [Drinks Sales], [Total Sales] ) RETURN IF ( Share > 0.5, "Mostly drinks", "Mostly snacks" )`.
:::

::: remember
VAR is a photo, taken where it's written. SWITCH ( TRUE () ) instead of nested IFs. FORMAT makes text.
:::
