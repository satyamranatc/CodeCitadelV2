# Typing, Fixing and Moving Around
part: First steps
> Enter words and numbers without fear, correct them, take back a mistake, and leave the mouse alone.
---
Watch somebody who's new to Excel. They type a word. They take the mouse, look for the next cell, click it, go back to the keyboard and type again. For five words that's fine. For five hundred it's an evening.

Now watch somebody who has done it for a year. The mouse lies there, bored. Type, key, type, key. They aren't faster thinkers. They only know four or five keys that you'll know in ten minutes.

## Your first small list
Let's write down one month of expenses. Click on **A1** and type. After each word press a key:

- **Tab** moves one cell to the right.
- **Enter** goes down. If you came with Tab, it even jumps back to the start of the next row.

So you type: `Item`, Tab, `Amount`, Enter, `Rent`, Tab, `8000`, Enter, and so on.

@art show
{"rows":[["","",""],["","",""],["","",""],["","",""]],"plain":true,"steps":[{"say":"Click on A1 and type the first word.","at":"A1","type":"Item"},{"say":"Tab goes one to the right, and you type on.","key":"Tab","at":"B1"},{"say":"The hand never leaves the keyboard.","at":"B1","type":"Amount"},{"say":"Enter jumps to the start of the next row. Excel remembers where you came from.","key":"Enter","at":"A2"},{"say":"Rent, Tab, 8000, Enter. And you're in the next row again.","set":{"A2":"Rent","B2":"8000"},"at":"A3"},{"say":"Look where they stand: words on the left, the number on the right.","set":{"A3":"Food","B3":"4500"},"at":"A4","tag":{"B2":"a number"}}]}
Tab for sideways, Enter for the next line. With these two you can type a list of a hundred rows without looking up.
@end

The other way round works too. **Shift Tab** goes one cell back to the left, and **Shift Enter** goes one up. You passed the right cell? One step back, and nobody saw it.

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

### Three small things that surprise everyone
**You typed a long name, and it runs over into the next cell.** Nothing is wrong. Excel lets words spread out as long as the neighbour is empty. As soon as something stands next to it, the word looks cut off. It isn't. Click the cell, and the formula bar shows all of it.

**You typed 1/2, and it became a date.** Excel thinks of the 1st of February. If you want half, type `0.5`. If you want the text, put a small `'` in front.

**You typed a very long number, such as an Aadhaar or an account number, and Excel shows `1.23457E+11`.** That's a short way of writing big numbers. Worse, after 15 digits Excel turns the rest into zeros. Such "numbers" are really names made of digits. Type a `'` in front, and every digit stays. More about this in the chapter on formats.

## Two ways of changing a cell
| You want | You do |
|---|---|
| Write something completely new | Click the cell and type. The old content is gone at once. |
| Change only one letter | Press **F2**, or double click. Now the cursor blinks inside. |
| Empty the cell | Click it and press **Delete**. |
| Stop in the middle, keep the old content | Press **Esc**. |

On many laptops F2 changes the brightness. Then press **Fn F2**. On a Mac, **Ctrl U** also works in desktop Excel.

Why make such a fuss about F2? Because of what happens without it. A cell holds a long address with one wrong letter. You click it and type the correct letter, and the whole address is gone. There's only one letter in the cell now. This happens to everybody in the first week. So remember: *click and type* replaces everything. *F2* opens the cell and lets you repair it.

## Undo: the most friendly key
Everything broken? Press **Ctrl Z** (Mac: **Cmd Z**). The last step is taken back. Press it again for the step before. **Ctrl Y** brings it forward again.

Now you know why you can try everything in these notes. Nothing you click is final.

There's one thing Ctrl Z doesn't know, and that's time travel after closing the file. In desktop Excel the list of steps is forgotten when you close it. So look at your sheet once before you close, while the way back is still open.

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

Two of these deserve a second look, because they save the most time.

**Click, then Shift and click.** Dragging over 2,000 rows is a small torture. The sheet runs away, you go too far, you come back. Instead, click the first cell. Scroll down quietly with the wheel. Hold Shift and click the last cell. Everything between them is selected.

**Ctrl and click** collects pieces that don't touch. Select the names, hold Ctrl, select the amounts. The columns between them stay out. You'll need exactly this for your first chart.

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

Try to picture it as a train. Ctrl and an arrow is the express: it doesn't stop until the rails end. If there's a hole in the rails, an empty cell, it stops before the hole. Press again, and it jumps to the next piece of track.

## Let Excel type for you
Type `1` in one cell and `2` below it. Select both. See the tiny square in the bottom right corner of the selection? It's called the **fill handle**. Pull it down.

@art grids
{"items":[{"name":"You type two","head":["A"],"rows":[["1"],["2"]]},{"name":"Excel goes on","head":["A"],"rows":[["1"],["2"],["3"],["4"],["5"]],"on":[2,3,4]}],"arrows":["pull the small square"]}
Excel looks at the step between your two cells and goes on in the same way. Type 5 and 10, and you get 15, 20, 25.
@end

@art show
{"rows":[["Day","Steps","Next"],["Monday","1000","5"],["","1500","10"],["","",""],["","",""],["","",""]],"steps":[{"say":"One word, Monday. Excel knows the days of the week.","at":"A2"},{"say":"Pull the small square down, and the week goes on.","pull":["A2","A6"],"set":{"A3":"Tuesday","A4":"Wednesday","A5":"Thursday","A6":"Friday"}},{"say":"With numbers you show two, so that Excel can see the step. Here it is 500.","at":"B2","look":["B2:B3"]},{"say":"1000, 1500, and it goes on: 2000, 2500, 3000.","pull":["B2","B6"],"set":{"B2":"1000","B3":"1500","B4":"2000","B5":"2500","B6":"3000"}},{"say":"5 and 10? Then 15, 20, 25. The rule is always the same: the step between the two.","pull":["C2","C6"],"set":{"C2":"5","C3":"10","C4":"15","C5":"20","C6":"25"}}]}
One cell for things that Excel knows by heart, two cells for numbers.
@end

And if you select only the single `1` and pull? Then you get 1, 1, 1, 1. Excel sees no step, so it only copies. In desktop Excel you can hold Ctrl while you pull, and it counts after all.

It also knows days and months. Type `Monday` and pull: Tuesday, Wednesday, Thursday. Type `Jan` and pull: Feb, Mar, Apr. A date goes on day by day.

## Copy, cut and paste
**Ctrl C** copies, **Ctrl X** cuts, **Ctrl V** pastes. You know these from everywhere. In Excel, a green line of ants runs around what you copied. Press **Esc** to send the ants home.

There's one special paste that you'll need often. When a cell has a formula in it, normal paste brings the *formula* along. If you want only the result, right-click and choose **Paste Special**, then **Values only**.

When does that matter? Your sheet has a total made by a formula. You copy the total into an e-mail list or another file. There, the cells it was made from don't exist, and the total turns into nonsense or an error. Paste the *value*, and you carry over the plain number, which needs nobody.

@art shot
{"shot":"paste-values","alt":"The right-click menu with Paste Special open. On the right are Values only, Formulae only, Formatting only and more.","marks":[[573,263,"Right-click where it should go, then point at Paste Special."],[792,272,"Values only: the plain results, without the formulas behind them."]]}
Think of a photo of a cake and the cake itself. Values only takes the photo. It no longer changes when somebody changes the recipe.
@end

## Practice

::: quiz
? You're in B4. Which key takes you one cell to the right?
- Enter
+ Tab
- Esc
- F2
= Tab goes sideways, Enter goes down.
? A cell holds a long address with one wrong letter. What do you do?
- Click and type the letter
+ Press F2 and correct it
- Press Delete
- Make a new column
= F2 opens the cell. If you only click and type, everything that was in it is gone.
? You type `500 rs` in a cell. Where does it stand?
+ On the left, because it's text
- On the right, because it's a number
- In the middle
- Excel refuses it
= With letters in it, Excel takes it as a word. No sum will count it.
? Which keys jump to the last filled cell of a column?
- Ctrl and End
- Shift and Tab
+ Ctrl and the down arrow
- Ctrl and Z
= Ctrl and End goes to the last corner of the whole sheet. Ctrl and the arrow stays in your column.
? You type 10 and 20 below each other, select both and pull down three more cells. Which number stands in the last one?
# 50
= The step is 10, so 30, 40, 50.
? You copy a total that was made with a formula into another file, and it shows an error there. What should you have done?
- Copied it twice
+ Pasted only the value
- Pressed Esc
- Cut it instead
= The formula looks for cells that aren't there. The plain value needs nobody.
:::

@file tasks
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

### Another one: do I really have to learn the keys?
No. Everything here also works with the mouse. But try one week with only three of them: Tab, Enter and Ctrl Z. After that you won't want to go back. *Haath apne aap seekh jaate hain.* The hands learn by themselves.

::: remember
Numbers right, words left. **F2** to fix, **Ctrl Z** to take back, **Ctrl and an arrow** to fly.
:::
