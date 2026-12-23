# What If? Trying Out the Future
part: Analysis
> What if the price goes up, the loan runs longer, the ads cost more? Let Excel answer before you spend the money.
---
## The sheet as a playground
Until now we asked: what happened? Now the more exciting question: **what would happen if?**

The trick is older than any menu, and you know it already. Write every assumption into its own cell. The formulas look at those cells. Then you change one number and watch.

@art flow
{"items":[["Input cells","Price, quantity, rate. You change these"],["Formulas","They look only at the inputs"],["Result","Changes at once"]]}
Give the input cells a light yellow colour. Then everyone sees where they may play, and where not.
@end

::: class
A pilot doesn't practise a storm in a real storm. There's a simulator. Your sheet is one too. Crash as often as you like, and nobody loses a rupee.
:::

## A loan of 50,000
You want a scooter and need 50,000 rupees. The bank says 12% a year, for 24 months. What do you pay each month?

@art cellgrid
{"bar":"=PMT(B2/12,B3,-B1)","head":false,"rows":[["Loan","₹50,000"],["Yearly interest","12%"],["Months","24"],["Monthly payment","2,353.67"]],"gold":["B1:B3"],"on":["B4"]}
Three yellow inputs, one answer. The sheet is called Loan.
@end

```excel Loan
=ROUND(PMT(B2/12,B3,-B1),2)
>> 2353.67
```

`PMT` stands for payment. It wants three things, and here's where people stumble:

1. The rate for **one month**. 12% a year is 1% a month, so `B2/12`.
2. The number of months.
3. The loan, with a **minus**. In Excel's eyes, money you get and money you give have different signs. With the minus, the answer comes out positive.

What does the loan cost you altogether?

```excel Loan
=ROUND(PMT(B2/12,B3,-B1)*B3-B1,0)
>> 6488
```

6,488 rupees of interest. Now play. Type 36 months instead of 24. The payment falls to 1,660.72. Feels good! But the interest rises to 9,786. **Smaller payments, a more expensive loan.** That's worth knowing before you sign.

## Goal Seek: from the answer back to the question
You can pay at most 2,000 a month. How big may the loan be? You could try numbers for ten minutes. **Goal Seek** does it for you, backwards.

In desktop Excel: Data, **What-If Analysis**, **Goal Seek**.

| It asks | You give |
|---|---|
| Set cell | B4, the payment |
| To value | 2000 |
| By changing cell | B1, the loan |

After a second B1 says about **42,487**. For loans there's also a direct function, and it works everywhere:

```excel Loan
=ROUND(PV(B2/12,B3,-2000),0)
>> 42487
```

`PV` means present value: what are 24 payments of 2,000 worth today?

The What-If menu wasn't in the free web version in December 2026. There, try numbers by hand and get closer: too much, too little, too much. It's exactly what Goal Seek does, only faster.

::: mistake
Letting Goal Seek change a cell that has a formula in it. It needs a cell with a plain number. And it writes over that number. Note down the old value, or press Ctrl Z afterwards.
:::

## Many answers at once
One payment is good. A whole table is better: months down the side, interest across the top. You know how it works, one formula with nails:

| Months | 10% | 12% | 15% |
|---|---|---|---|
| 12 | 4,396 | 4,442 | 4,513 |
| 24 | 2,307 | 2,354 | 2,424 |
| 36 | 1,613 | 1,661 | 1,733 |

The formula, with the months in column D and the rates in row 1, is `=PMT(E$1/12,$D2,-$B$1)`. Pull it to the right and down.

Desktop Excel has a ready tool for this, **Data Table**, in the same What-If menu. It's useful when the answer comes out of a long chain of formulas and not out of a single one.

## Best, normal, worst
Nobody knows next year. But you can prepare three versions:

@art compare
{"left":{"title":"Careful","sub":"If things go badly","points":["10% fewer customers","Costs up by 5%","Do we survive?"]},"right":{"title":"Hopeful","sub":"If things go well","points":["15% more customers","Costs stay","Do we have enough staff?"]}}
Between them lies the normal case. Plan with the normal one, and check that you survive the careful one.
@end

Write the three versions side by side in columns, and a cell where you choose 1, 2 or 3. `=CHOOSE(B1,E2,F2,G2)` picks the right one. In desktop Excel, the **Scenario Manager** in the What-If menu keeps such versions for you.

## Looking ahead with a line
In the chart chapter you saw advertising and sales, twelve points almost on a line. What if we spend 14 thousand next month?

```excel Ads
=ROUND(FORECAST.LINEAR(14,C2:C13,B2:B13),1)
>> 88.1
```

Excel lays the best straight line through the points and reads off where it is at 14. About 88 thousand.

What does each extra thousand bring?

```excel Ads
=ROUND(SLOPE(C2:C13,B2:B13),1)
>> 4.9
```

Each thousand for ads goes together with about 4.9 thousand more in sales. That's *sales*, not profit. If only a tenth of it stays with you, the ad has cost more than it brought.

::: mistake
Looking too far ahead. Our data goes from 2 to 12 thousand. 14 is just beyond that and still fair. 100 would be nonsense. No line goes on for ever. At some point, everyone in the city has seen your poster.
:::

## Say what you assumed
Every forecast stands on assumptions. Write them beside it: "12% interest, no late payments, same number of customers as last year". Then the discussion is about the right thing, and not about your arithmetic.

## Practice
::: ask Why divide the yearly rate by 12 in PMT?
Because the payments are monthly. The rate and the number of payments must use the same unit of time.
:::
::: ask You sell a snack for 20 rupees. It costs you 12, and the stall costs 400 a day. How many must you sell to lose nothing?
Each one brings 8. 400 divided by 8 is 50 snacks. It's called the break-even point.
:::
::: ask Interview: what is Goal Seek?
A what-if tool that works backwards. You set the result a formula should have, and it finds the input value for one cell that gives this result.
:::
::: ask Interview: what does the PMT function do, and what are its arguments?
It calculates the regular payment of a loan with constant payments and constant interest: rate per period, number of periods, and present value, which is the loan.
:::
::: try Find out how much a phone for 30,000 costs you each month, at 15% a year for 12 months, and how much interest that is.
`=PMT(15%/12,12,-30000)` gives about 2,707.75. Twelve of them minus 30,000 is about 2,493 rupees of interest.
:::

### A "stupid" question: can Excel see into the future?
No. It can only calculate very quickly what would happen *if* you were right. If your guess is wrong, the answer is wrong too, with two decimals.

::: remember
Every assumption gets its own cell. A rate **per month** goes with a number of **months**. And a line doesn't go on for ever.
:::
