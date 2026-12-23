# Godowns, Counting and Ordering Again
part: Stock and bills
> Where the goods are, whether they are really there, and when to buy more.
---
## What is a godown?
A **godown** is any place where goods lie. A warehouse, the store room behind the shop, a second branch, even the delivery van. Tally calls the first one **Main Location**.

Asha keeps cartons in a rented room round the corner. "240 notebooks" doesn't help the helper much, if he looks in the shop and 100 are in the room.

1. **F11:** set **Enable multiple Godowns** to Yes. If you don't see it, choose Show more features.
2. **Alt G > Create Master > Godown**. Name: Store room. Under: Primary.

From now on each line of a bill asks *from which godown?*

## Move goods from one place to another
Nothing is sold and nothing is bought. So this isn't a sale. It's a **stock journal**, and it touches no money account.

1. **Alt F7**, or **Alt G > Create Voucher** and then Alt F7.
2. **Source,** the left side: Notebook, Main Location, 100.
3. **Destination,** the right side: Notebook, Store room, 100.
4. **Ctrl A**.

@art compare
{"left":{"title":"Before","sub":"240 notebooks","points":["Shop: 240","Store room: 0"]},"right":{"title":"After","sub":"Still 240 notebooks","points":["Shop: 140","Store room: 100"]}}
A stock journal changes the place, not the total and not the profit.
@end

It can do one more thing: turn goods into other goods. Asha packs 1 notebook, 2 pens and 1 geometry box as a gift set. The three stand on the source side, the gift set on the destination side.

## Count the shelf for real
Tally knows what *should* be there. Only your eyes know what *is* there. Pens fall behind the rack, notebooks get wet, and sometimes hands are quicker than bills.

So once a month, or at least once a year, you count. It's called **stock-taking**.

@art flow
{"items":[["Print the Stock Summary","What should be there: 240"],["Count with a pencil","What is there: 238"],["Find the reason","Two got wet in the rain"],["Write it in Tally","Physical Stock, Ctrl F7"]],"back":""}
Do it on a quiet evening, when nothing is sold while you count.
@end

In the **Physical Stock** voucher you type what you counted, 238, not the difference. Tally sets the quantity of that day to your number. The two missing notebooks had cost 80 rupees, and the profit becomes 80 smaller, because the closing stock is smaller.

::: mistake
Correcting a difference with a fake sale. It makes the shelf right and three other things wrong: sales, cash and tax. A loss is a loss. Write it as one.
:::

::: class
Your mother knows that ten laddoos were in the box last night. There are seven now. The book says ten, the count says seven. The physical stock voucher is what she writes. Finding the reason is what she does next, and you should leave the room.
:::

## When should I buy more?
If you order when the shelf is empty, the customer goes next door. The **reorder level** is the quantity at which you act.

Asha sells about 20 notebooks a day. Gupta needs 3 days to deliver. She'd need 60 to get through, and keeps 40 more for safety: reorder level 100.

@art bars
{"items":[["Today",240,"240, all is fine"],["Reorder level",100,"100, order now"],["Used while waiting",60,"60, three days"],["Safety",40,"40, for a surprise"]]}
Order at 100, and the new goods arrive when about 40 are left.
@end

To set it, open the list of stock items in the Chart of Accounts, choose the item and use the button for **reorder levels**. You type the level and the smallest quantity you'd order. The report **Reorder Status**, through Alt G, then shows what to buy today.

## Goods with a date
A medical shop must know which strips expire in March. In F11 there is a feature for **batches** with expiry dates. Each purchase then gets a batch number, and the older batch is sold first. For notebooks you don't need it.

### A "stupid" question: if Tally knows my stock, why should I still count?
Because Tally only knows what somebody told it. It doesn't know about the torn one, the gift for the neighbour, or the mouse. Count once a month, and correct it with a stock journal.

## Check yourself
::: ask A stock journal moves 50 pens to the store room. What changes in the Balance Sheet?
Nothing. The pens still belong to the shop, at the same cost.
:::
::: ask Pens: you sell 30 a day, the delivery takes 5 days, and you want 50 as safety. What is the reorder level?
30 × 5 + 50 = 200.
:::
::: ask Interview: What is the difference between a stock journal and a physical stock voucher?
A stock journal moves goods between places or turns them into other goods. A physical stock voucher sets the quantity to what was really counted.
:::

## Practice
::: try In Asha Stock, move 100 notebooks to the store room. Then record a count of 138 in the shop. How many notebooks does Tally show in all, and what are they worth?
238 in all: 138 in the shop and 100 in the store room. At 40 each that is 9,520, which is 80 less than before.
:::

::: remember
Stock journal for moving, physical stock for counting. And order while there's still something left.
:::
