# Lists and Tables
part: Pictures, lists and tables
> Three kinds of lists, and tables that can still be understood when they're read aloud.
---
Look at your mother's shopping list. Below each other: milk, sugar, tea. Order doesn't matter. Now look at a recipe: first this, *then* that. And the timetable on the fridge: days across, hours down. Three pieces of paper, three shapes, and nobody ever had to explain them to you. HTML has an element for each of them.

## Three lists
```live
<ul>
  <li>Milk</li>
  <li>Sugar</li>
</ul>
<ol>
  <li>Boil the water</li>
  <li>Add the tea</li>
</ol>
<dl>
  <dt>Fees</dt>
  <dd>₹1,500 a month</dd>
  <dt>Timing</dt>
  <dd>6 to 8 pm</dd>
</dl>
```

| List | Take it when |
|---|---|
| `ul`, unordered | You could shuffle it and nothing is lost |
| `ol`, ordered | The order matters: steps, a ranking |
| `dl`, description list | Pairs: word and meaning, question and answer |

Directly inside `ul` and `ol`, only `li` is allowed. Everything else goes *into* an `li`, also another list:

```live
<ol start="3">
  <li>Learn CSS
    <ul>
      <li>Flexbox</li>
      <li>Grid</li>
    </ul>
  </li>
  <li>Build something</li>
</ol>
```

`start` begins at another number, `reversed` counts down.

A menu is a list too. That's why nearly every navigation is `nav`, then `ul`, then `li`, then `a`. A screen reader says "list with 5 items", and people know what's coming.

## A table that makes sense
```live
<table>
  <caption>Marks, unit test 1</caption>
  <thead>
    <tr><th scope="col">Name</th><th scope="col">Maths</th><th scope="col">English</th></tr>
  </thead>
  <tbody>
    <tr><th scope="row">Asha</th><td>92</td><td>81</td></tr>
    <tr><th scope="row">Ravi</th><td>74</td><td>88</td></tr>
  </tbody>
</table>
%%
table { border-collapse: collapse; width: 100%; max-width: 420px; }
caption { text-align: left; font-weight: 600; margin-bottom: 8px; }
th, td { padding: 10px 12px; border-bottom: 1px solid #d5dde0; text-align: left; }
td { font-variant-numeric: tabular-nums; }
```

| Element | Meaning |
|---|---|
| `caption` | The title of the table |
| `thead`, `tbody`, `tfoot` | Top, middle, bottom |
| `tr` | One row |
| `th` | A cell that is a heading |
| `td` | A cell with a value |
| `scope` | Does this heading speak for the column or the row? |

::: class
Somebody reads you a table on the phone: "74". Seventy-four what, for whom? With `scope`, a screen reader says: "Ravi, Maths, 74".
:::

## Cells over several places
```live
<table>
  <tr><th>Day</th><th colspan="2">Batches</th></tr>
  <tr><th rowspan="2">Monday</th><td>Python</td><td>6 pm</td></tr>
  <tr><td>Web</td><td>7 pm</td></tr>
</table>
%%
table { border-collapse: collapse; }
th, td { padding: 8px 14px; border: 1px solid #b9c8cc; }
```

`colspan="2"` goes over two columns, `rowspan="2"` over two rows. Count the cells: each row must reach the same number. In the second row, `rowspan` has already filled the first place of the row below.

## Wide tables on small phones
Put a box around it that scrolls, not the whole page:

```live
<div class="scroll" tabindex="0" role="region" aria-label="Fees">
  <table>
    <tr><th>Course</th><th>January</th><th>February</th><th>March</th><th>April</th><th>May</th><th>June</th></tr>
    <tr><td>Python</td><td>1,500</td><td>1,500</td><td>1,500</td><td>1,600</td><td>1,600</td><td>1,600</td></tr>
  </table>
</div>
%%
.scroll { overflow-x: auto; }
table { border-collapse: collapse; }
th, td { padding: 10px 16px; border-bottom: 1px solid #d5dde0; white-space: nowrap; text-align: left; }
```

`tabindex="0"` lets people scroll it with the arrow keys too.

::: mistake
Building the *layout* of a page with a table: menu left, text right. That was normal in 1999. Today it breaks on every phone, and it's read aloud as nonsense. A table is for data. Layout is for flexbox and grid.
:::

### A "stupid" question: the dots of the list look ugly. May I take a div instead?
Keep the list and take away the dots with CSS: `list-style: none`. What it *is* and what it *looks like* are two different questions. You'll meet this thought again and again.

## Check yourself
::: ask A list of your ten favourite films: ul or ol?
If it's a ranking, `ol`. If you simply like them all, `ul`.
:::
::: ask What may stand directly inside ul?
Only `li`. A `div` or a second `ul` goes into an `li`.
:::
::: ask What is th for?
A heading cell, for a column or for a row. With `scope` you say which.
:::
::: ask Interview: when is a table right?
When the data has rows *and* columns, and a value makes sense only through both. A price list, a timetable. Never for layout.
:::
::: try Build your college timetable with caption, scope and one colspan for the lunch break.
Lunch over all days: `<td colspan="6">Lunch</td>`. Then make the window narrow, and give the table a scrolling box.
:::

::: remember
Order matters: `ol`. It doesn't: `ul`. Rows and columns: `table`. Everything else is layout.
:::
