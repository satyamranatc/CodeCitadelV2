# Match Your Books With the Bank
part: Bank, people and plans
> Tally says 89,318 and the bank says 87,676. Nobody is wrong. Find out why, line by line.
---
## Two books about the same money
You write a bank page in Tally. The bank writes one about you. On 31 December Asha compares them.

@art compare
{"left":{"title":"Asha's book","sub":"HDFC Bank in Tally","points":["89,318","Written when she gives a cheque"]},"right":{"title":"The bank statement","sub":"From the bank's website","points":["87,676","Written when the money moves"]}}
1,642 apart. The two books write on different days, and each knows things that the other doesn't.
@end

Comparing them and explaining every rupee is called **bank reconciliation**, and the result is a **BRS**, a bank reconciliation statement. An owner who does it each week finds a wrong charge or a lost cheque in days, not in years.

## Four reasons for a difference
**We know, the bank doesn't yet:**

1. A cheque that a customer gave us and that is still on its way. Bright Academy's cheque of 30 December, **11,782**.
2. A cheque that *we* gave and that nobody has taken to the bank. Cheque 104 for Gupta Traders, **10,000**.

**The bank knows, we don't yet:**

3. Charges that the bank took by itself: **100**.
4. Interest that the bank gave: **240**.

@art flow
{"items":[["Bank statement","87,676"],["Add the cheque on its way","+ 11,782"],["Take off the cheque not cashed","− 10,000"],["That's what our book should say","89,458"]]}
Now our own book: 89,318, less charges 100, plus interest 240, makes 89,458. The same number!
@end

::: class
You told Papa on Sunday that you have 500 left. He looks into your savings box on Monday and finds 450. You had promised 50 to a friend, but gave it only this morning. Both numbers were true, at their own moment.
:::

## What do you do about each one?
The two cheques need **nothing**. They were entered correctly and will arrive in a few days. You only mark them as "not yet in the bank".

The charges and the interest need **two new entries**. They really happened, and our book didn't know.

@art entry
{"kind":"Payment: seen in the bank statement","day":"31 December 2026","rows":[["Bank charges",100,0],["HDFC Bank",0,100]]}
An indirect expense.
@end

@art entry
{"kind":"Receipt: seen in the bank statement","day":"31 December 2026","rows":[["HDFC Bank",240,0],["Bank interest",0,240]]}
An indirect income.
@end

::: mistake
Making the difference disappear with one entry of 1,642 to "Bank difference". You'd hide four different stories under one number, and next month it would be wrong again.
:::

## In TallyPrime
At the Gateway, open **Banking**, or press **Alt G** and type `bank recon`. Choose the bank.

### By hand
1. Press **Alt R** for the manual way.
2. Each entry has an empty box, the **bank date**. Take the statement, find the entry there, and type the day on which the *bank* wrote it.
3. If it isn't in the statement, leave the box empty.
4. **Ctrl A** saves.

At the bottom Tally shows the balance in your books, the amounts not yet in the bank, and the balance as the bank should have it. When the last number is the same as on the statement, 87,676, you're done.

### With a file from the bank
You can download the statement from the bank's website as an **Excel or CSV** file and bring it in: **Alt O** for Import, then **Bank Statement**. Tally finds many matches itself, by amount, date and cheque number. A PDF doesn't work here.

Then you look only at what is left over. Those lines are the interesting ones anyway.

## The same December, in a table
| Entry in our book | Our date | Bank date |
|---|---|---|
| Sunrise School, old bill, 15,000 | 4 Dec | 4 Dec |
| Gupta Traders, cheque 101, 25,000 | 5 Dec | 8 Dec |
| Cash put in, 15,000 | 5 Dec | 5 Dec |
| Delhi Pen House, cheque 102, 22,656 | 15 Dec | 18 Dec |
| Carpenter, cheque 103, 5,000 | 21 Dec | 22 Dec |
| Gupta Traders, cheque 104, 10,000 | 26 Dec | empty |
| Bright Academy, cheque, 11,782 | 30 Dec | empty |

NEFT and UPI usually have the same date in both books. Cheques take their time. If a cheque is empty for three months, the bank won't pay it any more: a cheque in India is good for **three months** from its date. Call the person and ask.

### A "stupid" question: the bank and I don't agree. Who's wrong?
Mostly nobody. The cheque is still on its way, or the bank took a fee and you don't know yet. First tick off what's the same. What's left over tells its own story.

## Check yourself
::: ask The bank statement shows 500 that you don't know, "NEFT from R. Sharma". What do you do?
Don't guess. Enter a receipt to the Suspense account, find out who it is, and then move it with a journal.
:::
::: ask A cheque we gave hasn't been cashed. Is the bank's balance higher or lower than ours?
Higher. We already took it off, the bank hasn't.
:::
::: ask Interview: What is a BRS and why is it made?
A statement that explains the difference between the balance in our bank ledger and the balance in the bank's statement. It finds missing entries, bank charges, cheques in transit, mistakes and fraud.
:::

## Practice
::: try Our book says 50,000. A cheque of 8,000 that we gave isn't cashed. A customer's cheque of 6,000 isn't in the bank yet. The bank took charges of 200, and we haven't entered them. What does the statement say?
Correct our book first: 50,000 − 200 = 49,800. Then add the cheque nobody cashed and take off the one on its way: 49,800 + 8,000 − 6,000 = 51,800.
:::

::: remember
Cheques on the way need patience. Charges and interest need an entry. Never one lump for the difference.
:::
