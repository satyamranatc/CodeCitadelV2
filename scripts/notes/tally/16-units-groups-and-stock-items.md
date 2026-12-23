# Stock: Units, Groups and Items
part: Stock and bills
> Teach Tally what is on your shelf, so it can count for you after every bill.
---
## What stock means in Tally
Until now you wrote "goods for 40,000". A shopkeeper wants to know more: *how many notebooks do I still have?* For this, Tally keeps a second book next to the accounts, the **inventory**. One bill writes in both.

@art flow
{"items":[["Unit","How do we count it? Nos, Kg, Box"],["Stock group","Which family? Paper, Writing"],["Stock item","The thing itself: Notebook"],["Opening stock","How many are there today?"]]}
Create them in this order. An item needs its group and its unit first.
@end

## A new company for this part
Make a company called **Asha Stock**, with books from **1-Aug-2026**. August has 31 days, so it works in Educational Mode too. In **F11** set **Maintain Inventory** to Yes, and leave GST off for now. Create the ledgers Sales, Purchases, Gupta Traders and Sunrise School again. You know how.

## Units
1. **Alt G > Create Master > Unit**.
2. **Type:** Simple.
3. **Symbol:** Nos.
4. **Formal name:** Numbers.
5. **Number of decimal places:** 0. Nobody buys half a pen.
6. **Ctrl A**.

For sugar you'd make Kg with 3 decimals, because 1.250 kg is normal.

A **compound unit** joins two: one Box is 10 Nos. Create both simple units first, then a new one with Type: Compound, first unit Box, conversion 10, second unit Nos. Now you can buy in boxes and sell by the piece.

If GST is on, there's one more field, the **Unit Quantity Code**. It's the government's name for your unit. Choose it from the list.

## Stock groups
A group is a family of goods, so that a report can say "Paper: 240 pieces" instead of a hundred lines.

**Alt G > Create Master > Stock Group**. Name: Paper. Under: Primary. Make a second one called Writing, and a third called Instruments.

The question *Should quantities of items be added?* wants to know if a total makes sense. Notebooks and registers are both counted in Nos: Yes. Oil in litres and soap in pieces: No.

## Stock items
**Alt G > Create Master > Stock Item**.

@art lines
{"title":"The first item","rows":[["Name","Notebook"],["Under","Paper"],["Units","Nos"],["Opening quantity","200"],["Rate","40, what it cost you, not the selling price"],["Value","8,000. Tally multiplies"]]}
Tally fills the last line by itself.
@end

Create all four. We'll use them until the last chapter.

| Item | Under | Opening quantity | Cost | Value | We sell it for |
|---|---|---|---|---|---|
| Notebook | Paper | 200 | 40 | 8,000 | 50 |
| Pen | Writing | 500 | 8 | 4,000 | 12 |
| Geometry box | Instruments | 50 | 100 | 5,000 | 140 |
| Calculator | Instruments | 20 | 400 | 8,000 | 500 |

The shelf is worth 25,000. Open **Stock Summary** with Alt G and check it.

::: mistake
Typing the *selling* price as the opening rate. Then your stock looks more valuable than it is, and so does your profit. Stock is always written at its cost, until it's sold.
:::

## What does "cost" mean when the price changes?
You buy 100 notebooks at 40, and next week 100 more at 44. You sell 120. What did *those* 120 cost you? There are two common answers.

@art compare
{"left":{"title":"First in, first out","sub":"FIFO","points":["100 at 40 and 20 at 44","Sold goods cost 4,880","80 left at 44: 3,520"]},"right":{"title":"Average cost","sub":"The usual one in Tally","points":["200 for 8,400, so 42 each","Sold goods cost 5,040","80 left at 42: 3,360"]}}
Both add up to 8,400, the money you really paid. They only split it differently between "sold" and "left".
@end

Tally takes the average unless you change it in the item. Choose one way, and stay with it. If you change it every year, your profits can't be compared.

::: class
Two friends share ten samosas from two shops, one plate cost 100 and one cost 120. "I ate the first plate, so I pay 100", says one. "Let's say 110 each", says the other. FIFO and average. Nobody is wrong, but decide before you eat.
:::

### A "stupid" question: why does Tally want to know the unit? A notebook is a notebook!
Until you buy in boxes and sell in pieces. Then Tally must know that a box has 12 of them. Otherwise you sell a dozen for the price of one.

## Check yourself
::: ask Why does an item need a unit before you can create it?
Because a quantity without a unit means nothing. "Five sugar" could be five kilos or five packets.
:::
::: ask You buy pens in packets of 20 and sell single pens. What do you create?
Two simple units, Packet and Nos, and a compound unit: 1 Packet is 20 Nos.
:::
::: ask Interview: What is the difference between a stock group and a stock category?
A group is what the item *is*, such as Paper. A category cuts across the groups, such as the brand or the size, so that you can compare items from different groups. You can work without categories.
:::

## Practice
::: try Walk to a shelf at home or in a shop and plan eight items on paper: name, group, unit, cost. Then create them.
The usual discovery is that two items need different units, and that some have no clear group. Solving that on paper takes a minute. Solving it after 200 bills takes a day.
:::

::: remember
Unit, group, item, opening stock. And stock is always written at cost.
:::
