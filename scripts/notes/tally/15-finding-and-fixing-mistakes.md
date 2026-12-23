# Find It, Fix It
part: Vouchers
> Everybody types wrong numbers. Learn where to look, how to correct safely, and what never to do.
---
You're looking for your glasses. They're on your nose. An entry that's "gone" in Tally is mostly there as well: with a wrong date, in a wrong ledger. Today we learn to look for it, without panic.

## The Day Book shows every entry
The **Day Book** lists all vouchers of a day, whatever their kind. It's Tally's diary, the journal from the paper chapters.

1. **Alt G**, type `day book`, Enter.
2. **F2** for one day, or **Alt F2** for a period, such as 1-7-2026 to 31-7-2026.
3. Press **Enter** on a line. The voucher opens, and you can change it.
4. **Ctrl A** saves the change.

Asha's July shows eleven lines there. Count them. If there are ten, one is missing. If there are twelve, you typed one twice.

## Look at one account
Often you know *whose* page looks wrong, not which day. Then open the ledger itself: **Alt G**, type `ledger vouchers`, and choose the name.

@art taccounts
{"items":[{"name":"Cash, as it should be","left":[["Capital",100000],["Sales",25000]],"right":[["Bank",60000],["Furniture",12000],["Rent",5000],["Salary",4000],["Drawings",3000]]},{"name":"Cash, as Ravi typed it","left":[["Capital",100000],["Sales",25000]],"right":[["Bank",60000],["Furniture",12000],["Rent",500],["Salary",4000],["Drawings",3000]]}]}
The box holds 41,000 and Tally says 45,500. The difference is 4,500. Which line can make 4,500? The rent: 5,000 became 500.
@end

### The difference is a clue
Work out the difference first, and then hunt.

| The difference | Look for |
|---|---|
| The same as one entry, such as 3,000 | That entry is missing, or typed twice |
| Twice an amount, such as 6,000 | An entry of 3,000 on the wrong side |
| Can be divided by 9, such as 450 or 4,500 | Digits swapped, 540 for 450, or a zero lost, 500 for 5,000 |

The last one looks like a trick, but it's plain maths. Swap two digits or lose a zero, and the difference can always be divided by 9. Accountants found this out long before computers.

## Drill down: from the total to the slip
You're in the Balance Sheet, and Sundry Debtors looks too big. Press **Enter** on it. You see the customers. Enter on one: the months. Enter on a month: the vouchers. Enter on a voucher: the voucher itself. This is called **drill down**, and it's the best thing about Tally.

@art nest
{"layers":[["Balance Sheet","Current Assets"],["Sundry Debtors","All customers"],["Sunrise School","Their balance"],["The voucher of 2 July","Open it and change it"]]}
Four times Enter, and from the biggest report you stand in front of one small entry.
@end

## Change, delete or cancel?
@art compare
{"left":{"title":"Delete","sub":"Alt D","points":["The voucher is gone","Its number is gone too","For a draft or a double entry"]},"right":{"title":"Cancel","sub":"Alt X","points":["The number stays, with no amount","Everyone sees that it existed","For a bill that was already printed"]}}
A missing bill number makes the tax officer curious. A cancelled one doesn't.
@end

Bill AS/5 was printed with a wrong name, and the customer never took it. Cancel it, and write AS/6. If you delete it, your numbers jump from AS/4 to AS/6, and someone will ask what you're hiding.

@art keycaps
{"items":[["Alt+D","Delete a voucher"],["Alt+X","Cancel a voucher"],["Alt+2","Make a copy of a voucher"],["Ctrl+D","Remove one line inside a voucher"],["Alt+F2","Change the period"],["Enter","Go one level deeper"]]}
Tally asks before it deletes. Read the question. There is no recycle bin.
@end

## Who may change what?
In your practice company, change whatever you like. In a real office, ask first.

- A month whose tax return has been filed shouldn't change silently. Correct it with a new entry, or tell the accountant.
- A year that has been audited is closed.
- With the **Edit Log** on, Tally remembers every change, with the user's name.

::: mistake
"Repairing" the cash by adding a fake expense, because the box has 200 less than Tally. That hides the reason, and next week it's 500. Find the entry. If you really can't, write it under a ledger named *Cash short*, where everybody can see it.
:::

::: class
Rubbing out a wrong answer and drawing over it leaves a dirty page. Your teacher would rather see one clean line through it and the right answer below. An auditor is a teacher who gets paid for it.
:::

## Five checks before you go home
1. Does the cash in Tally match the cash in the box?
2. Is any cash or bank balance negative? You can't take out money that isn't there.
3. Are there customers with a credit balance? Perhaps a sale is missing.
4. Is anything still in the Suspense account?
5. Do the numbers of today's bills follow each other?

### A "stupid" question: can I simply delete a wrong bill?
Better not. Then number 14 is missing between 13 and 15, and somebody will ask about it. *Cancel* it: the number stays, the amount becomes nothing. Everybody can see that nothing's hidden.

## Check yourself
::: ask Tally shows 41,360 in cash, the box holds 41,000. What do you try first?
360 can be divided by 9, so look for swapped digits, for example 480 typed for 840. Then look for one entry of 360, or one of 180 on the wrong side.
:::
::: ask What is the difference between deleting and cancelling?
A deleted voucher disappears with its number. A cancelled one stays in the list with its number and no amount.
:::
::: ask Interview: How do you find all entries of one customer in Tally?
Alt G, Ledger Vouchers, choose the customer and set the period. Or drill down from the Balance Sheet through Sundry Debtors.
:::

## Practice
::: try Ask a friend to change three entries of your July in secret: one amount, one ledger and one date. Find all three with the Trial Balance and the Day Book.
Compare the Trial Balance with the drawing in the last chapter. A wrong amount changes two lines. A wrong ledger moves money from one line to another. A wrong date changes nothing in the total for the month, and you'll find it only in the Day Book. Nice, isn't it? Some mistakes hide very well.
:::

::: remember
Work out the difference first, then search. Cancel printed bills, never delete them, and never invent an entry to make the cash fit.
:::
