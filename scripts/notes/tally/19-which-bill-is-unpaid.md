# Which Bill Is Unpaid?
part: Stock and bills
> A customer pays 8,000. For which bill? Bill-by-bill keeps the answer, and tells you whom to call.
---
## A balance is not enough
Nagpur Book Depot owes Asha 4,980. Good to know. But when she calls, they ask: *which bill?* If she says "all together", she'll wait another month.

So Tally can keep every bill separate until it's fully paid. This is called **bill-wise details**, or bill-by-bill.

1. **F11:** set **Enable Bill-wise entry** to Yes.
2. Open the ledger of the customer and set **Maintain balances bill-by-bill** to Yes.
3. Next to it, type the **default credit period**, for example 15 days.

Do the same for suppliers. You don't want to be the one who is called.

## Four words for every amount
Each time a customer's page changes, Tally asks which bill the amount belongs to. There are four answers.

@art family
{"items":[["New Ref","A new bill is born","On a sale or a purchase",""],["Agst Ref","It pays or reduces an old bill","On a receipt, a payment, a return",""],["Advance","Money before there's a bill","On an early payment",""],["On Account","We don't know yet","Sort it out later",""]]}
Ref is short for reference, which here means the number of a bill. Agst means against.
@end

### Follow one bill through its life
@art flow
{"items":[["8 December, sale AS/4","New Ref AS/4: 12,980, due in 15 days"],["14 December, they send 8,000","Agst Ref AS/4: 8,000"],["Still open","AS/4: 4,980"],["When the rest comes","Agst Ref AS/4: 4,980, and the bill disappears"]]}
A paid bill leaves the list. What remains is exactly the list of calls you have to make.
@end

And an advance: a school pays 5,000 today for books it'll take next week. The receipt gets **Advance** with a name, such as ADV-1. When you make the bill next week, you choose **Agst Ref** ADV-1 for 5,000 and **New Ref** for the rest.

::: class
A tea stall keeps a page for each regular. Every tea is a line, and when you pay, he crosses out the lines you paid for. If you give him 100 and walk away, he writes "100, will see". That's On Account.
:::

::: mistake
Pressing Enter through the bill window, so that everything becomes a New Ref or On Account. Then the paid bill stays "open" forever, next to a payment that belongs to nobody. The balance is right, and the list is useless.
:::

## The list of dues
Press **Alt G** and type **Bills Receivable** for what customers owe, or **Bills Payable** for what you owe. Here are Asha's two lists on the evening of 31 December. You'll make them yourself in the last project.

**They owe us:**

| Date | Bill | Customer | Still open | Days since the bill |
|---|---|---|---|---|
| 8 Dec | AS/4 | Nagpur Book Depot | 4,980 | 23 |
| 29 Dec | AS/9 | Sunrise School | 6,416 | 2 |

**We owe them:**

| Date | Bill | Supplier | Still open |
|---|---|---|---|
| 1 Dec | GT/118 | Gupta Traders | 8,300 |
| 19 Dec | GT/131 | Gupta Traders | 8,000 |

Nagpur was given 15 days, and 23 have passed. That's the call for tomorrow morning. Sunrise School bought two days ago, so leave them in peace.

## Old dues are dangerous dues
The longer a bill is open, the less likely you'll see the money. So accountants sort the dues by age. This is an **ageing analysis**.

@art bars
{"items":[["Up to 15 days",6416,"6,416, normal"],["16 to 30 days",4980,"4,980, call them"],["31 to 60 days",0,"0"],["More than 60 days",0,"0, let's keep it that way"]]}
In the report Bills Receivable, F6 sorts the dues by age. You choose the limits.
@end

If a customer is gone for good, their due becomes a **bad debt**. It's an expense: a journal, debit Bad debts, credit the customer. Sad, but honest. An asset that nobody will ever pay isn't an asset.

## A friendly reminder
From the outstanding report of a customer, you can print or send a **reminder letter**. Keep it short and give the facts: number, date, amount, and how to pay. Most people simply forgot.

### A "stupid" question: isn't it rude to remind people?
No, if you're friendly and exact: "Bill 12, 4,980, due on the 10th." Most people have simply forgotten. *Yaad dilana udhaar maangna nahi hai.* The longer you wait, the harder it gets, for both.

## Check yourself
::: ask Sunrise School pays 20,000 for three bills of 8,000, 7,000 and 6,000. How do you split it?
Ask them. If they don't say, take the oldest first: 8,000, 7,000, and 5,000 of the third. 1,000 stays open.
:::
::: ask Which reference do you use for a credit note after a return?
Agst Ref, with the number of the bill the goods came from.
:::
::: ask Interview: What are the four types of reference in bill-wise details?
New Ref, Agst Ref, Advance and On Account.
:::

## Practice
::: try In Asha Stock, switch on bill-wise details, set Sunrise School to 15 days, and make a new bill of 3,000. Then let them pay 1,000. What does Bills Receivable show?
One line with your new bill and 2,000 still open. If it shows 3,000 and a loose 1,000, the receipt was saved as On Account. Open it and choose Agst Ref.
:::

::: remember
New Ref when a bill is born, Agst Ref when it's paid. Then the list of dues writes itself.
:::
