# Cost Centres and Budgets
part: Bank, people and plans
> Two shops, one set of books. Which one earns? And are we spending more than we planned?
---
## One total hides two stories
Asha's business grows. A year later she has a second shop in Vijay Nagar. Together they earn 24,000 a month. She's happy, until somebody asks: *which one?*

@art compare
{"left":{"title":"Rajwada","sub":"The old shop","points":["Gross profit 32,000","Costs 10,000","Earns 22,000"]},"right":{"title":"Vijay Nagar","sub":"The new shop","points":["Gross profit 20,000","Costs 18,000","Earns 2,000"]}}
The total says 24,000. It doesn't say that the new shop nearly works for nothing.
@end

A **cost centre** is a label on an amount: *this rent was for Vijay Nagar*. It can be a branch, a person, a vehicle or a project. The ledger says **what** the money was for. The cost centre says **for whom**.

## Use them
1. **F11:** set **Enable Cost Centres** to Yes.
2. **Alt G > Create Master > Cost Centre**. Name: Rajwada. Under: Primary. The same for Vijay Nagar.
3. In the ledgers for income and expenses, set **Cost centres are applicable** to Yes.
4. Enter a payment as always. After the amount Tally asks how to split it.

An electricity bill of 5,000 for both shops: 2,000 for Rajwada, 3,000 for Vijay Nagar. The ledger Electricity still shows 5,000.

| Cost | Rajwada | Vijay Nagar | Ledger shows |
|---|---|---|---|
| Rent | 0 | 9,000 | 9,000 |
| Salary | 8,000 | 6,000 | 14,000 |
| Electricity | 2,000 | 3,000 | 5,000 |
| **Together** | **10,000** | **18,000** | **28,000** |

The answers are in **Cost Centre Summary** and **Cost Centre Breakup**, through Alt G.

::: class
A family spends 6,000 on phones. "Phones" is the ledger. Whose phone? Papa 500, Mummy 500, and you 5,000. That second list is the cost centre, and it's the reason nobody showed it to you.
:::

::: mistake
Making a ledger for each shop: Rent Rajwada, Rent Vijay Nagar, Salary Rajwada, and so on. With ten costs and five branches you have fifty ledgers. Ten ledgers and five cost centres do the same job.
:::

## Budgets: a plan to compare with
A **budget** is what you *plan* to spend or sell. Tally puts it next to what really happened. The difference is called the **variance**.

1. **Alt G > Create Master > Budget**. Name: December 2026.
2. **Period:** 1-12-2026 to 31-12-2026.
3. Set/Alter Budgets of: **Ledgers**, Yes. Then type each ledger and its amount, with the type **On Nett Transactions**, which means the movement of this period.
4. Open the **Trial Balance**, press **F10** for **Budget Variance**, and choose the budget.

Here is Asha's plan for December next to the truth:

| Cost | Plan | Really | Difference |
|---|---|---|---|
| Electricity | 2,000 | 1,800 | 200 less |
| Tea and cleaning | 400 | 600 | 200 more |
| Advertisement | 2,000 | 2,000 | none |
| Internet | 600 | 600 | none |

200 more for tea sounds like nothing. But it's **50% above** the plan, while the 200 saved on electricity are only 10%. Look at the share, not only at the rupees.

@art flow
{"items":[["Plan","Before the month"],["Spend","During the month"],["Compare","Every week, not in March"],["Ask why","And change the plan or the habit"]],"back":"next month"}
A budget that nobody looks at is only a wish.
@end

## Can it stop me?
A budget only reports. It doesn't block a payment. If you want a warning, a customer's ledger can have a **credit limit**: Tally then speaks up when a bill would take them above it. That's useful for shops that find it hard to say no.

### A "stupid" question: two shops, two companies in Tally?
Only if they really are two businesses before the law. Otherwise: *one* company and two cost centres. Then you see both of them singly *and* together, without adding up by hand.

## Check yourself
::: ask A delivery scooter needs petrol, a driver and repairs. How do you find out what the scooter costs in a month?
Make a cost centre Scooter, and give each of these amounts that label. The Cost Centre Breakup shows the sum of all three.
:::
::: ask Plan 10,000, really 11,500. What is the variance, in rupees and in percent?
1,500 above the plan, which is 15%.
:::
::: ask Interview: What is the difference between a group and a cost centre?
A group sorts ledgers by their kind for the final accounts. A cost centre shows for which branch, person or project an amount was, across many ledgers.
:::

## Practice
::: try Your home has 30,000 a month. Make a budget with six lines. Next month, write what was really spent, and find the line with the biggest difference in percent.
Nearly always it's a small line, such as snacks or mobile data, not the rent. Big costs are fixed and watched. Small ones grow quietly.
:::

::: remember
The ledger says what, the cost centre says for whom. A budget is only worth something if you look at the difference.
:::
