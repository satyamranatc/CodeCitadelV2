# Typing, Fixing and Moving Around
part: First steps
> Enter words and numbers without fear, correct them, take back a mistake, and leave the mouse alone.
---
## Your first small list
Let's write down one month of expenses. Click on **A1** and type. After each word press a key:

- **Tab** moves one cell to the right.
- **Enter** goes down. If you came with Tab, it even jumps back to the start of the next row.

So you type: `Item`, Tab, `Amount`, Enter, `Rent`, Tab, `8000`, Enter, and so on.

@art cellgrid
{"rows":[["Item","Amount"],["Rent","8000"],["Food","4500"],["Travel","1200"],["Phone","299"],["Fun","1000"]]}
The first row holds the names of the columns. It is called the header row. Below it, one line for each thing.
@end

Look closely at where things stand. **Words sit on the left, numbers sit on the right.** You didn't do that. Excel did, and it's a secret message to you: "I understood this as a number."

::: class
It's like a security guard who sends visitors to the left and staff to the right. If a number is standing on the left with the words, the guard didn't recognise it. Excel will not count it.
:::

::: mistake
Typing `8000 rs` or `8,000/-`. For Excel that's a word, because it has letters or signs in it. It goes to the left, and no sum will ever include it. Type only `8000`. The rupee sign comes later as a *look*, not as something you type.
:::

## Two ways of changing a cell
| You want | You do |
|---|---|
| Write something completely new | Click the cell and type. The old content is gone at once. |
| Change only one letter | Press **F2**, or double click. Now the cursor blinks inside. |
| Empty the cell | Click it and press **Delete**. |
| Stop in the middle, keep the old content | Press **Esc**. |

On many laptops F2 changes the brightness. Then press **Fn F2**. On a Mac, **Ctrl U** also works in desktop Excel.

## Undo: the most friendly key
Everything broken? Press **Ctrl Z** (Mac: **Cmd Z**). The last step is taken back. Press it again for the step before. **Ctrl Y** brings it forward again.

Now you know why you can try everything in these notes. Nothing you click is final.

## Selecting
Before you do something to cells, you have to show Excel which ones.

| Select | How |
|---|---|
| One cell | Click it |
| A block | Click the first cell, hold, drag to the last one |
| A big block | Click the first cell, scroll, hold **Shift** and click the last one |
| Two separate blocks | Select one, hold **Ctrl** (Mac **Cmd**), select the other |
| A whole column | Click its letter |
| A whole row | Click its number |
| All your data | Click inside it and press **Ctrl A** |

## Moving like the wind
You have 5,000 rows and want to see the last one. Scrolling takes a minute. This takes a blink:

@art cellgrid
{"rows":[["Item","Amount"],["Rent","8000"],["Food","4500"],["…","…"],["Fun","1000"]],"gold":["B2"],"on":["B5"]}
Stand in B2 and press Ctrl and the down arrow. You land on the last filled cell. The arrows run until the data ends.
@end

- **Ctrl ↓ ↑ → ←** jumps to the end of the data in that direction.
- **Ctrl Shift ↓** jumps *and* selects everything on the way.
- **Ctrl Home** takes you back to A1.
- **Ctrl End** goes to the last corner that was ever used.

On a Mac use **Cmd** instead of Ctrl for the arrows.

If Ctrl ↓ stops too early, there's an empty cell in the column. That's useful too. It just found a gap for you.

## Let Excel type for you
Type `1` in one cell and `2` below it. Select both. See the tiny square in the bottom right corner of the selection? It's called the **fill handle**. Pull it down.

@art grids
{"items":[{"name":"You type two","head":["A"],"rows":[["1"],["2"]]},{"name":"Excel goes on","head":["A"],"rows":[["1"],["2"],["3"],["4"],["5"]],"on":[2,3,4]}],"arrows":["pull the small square"]}
Excel looks at the step between your two cells and goes on in the same way. Type 5 and 10, and you get 15, 20, 25.
@end

It also knows days and months. Type `Monday` and pull: Tuesday, Wednesday, Thursday. Type `Jan` and pull: Feb, Mar, Apr. A date goes on day by day.

## Copy, cut and paste
**Ctrl C** copies, **Ctrl X** cuts, **Ctrl V** pastes. You know these from everywhere. In Excel, a green line of ants runs around what you copied. Press **Esc** to send the ants home.

There's one special paste that you'll need often. When a cell has a formula in it, normal paste brings the *formula* along. If you want only the result, right-click and choose **Paste Special**, then **Values only**.

@art shot
{"shot":"paste-values","alt":"The right-click menu with Paste Special open. On the right are Values only, Formulae only, Formatting only and more.","marks":[[573,263,"Right-click where it should go, then point at Paste Special."],[792,272,"Values only: the plain results, without the formulas behind them."]]}
Think of a photo of a cake and the cake itself. Values only takes the photo. It no longer changes when somebody changes the recipe.
@end

## Practice
::: ask You typed 299 and it stands on the left side of the cell. What does that tell you?
Excel took it as text. Maybe there's a space, a letter or a small `'` sign in the cell. Clear the cell and type the number again.
:::
::: ask How do you jump to the last row of a list with 5,000 rows?
Click any filled cell in the list and press Ctrl and the down arrow.
:::
::: ask Interview: what is the difference between Paste and Paste Values?
Paste brings the formula and the look of the cell along. Paste Values brings only the result, as a plain number or text that no longer changes.
:::
::: try Write the days of a week in column A and what you spent each day in column B. Type only Monday yourself.
Type `Monday` in A2, pull the fill handle down six cells, and the week is there. Then type the amounts, with Enter after each one.
:::

### A "stupid" question: what if I ruin something?
Press Ctrl and Z. Once more. Once more. It goes back a hundred steps. With such a friend you may press *any* button, and you should.

::: remember
Numbers right, words left. **F2** to fix, **Ctrl Z** to take back, **Ctrl and an arrow** to fly.
:::
