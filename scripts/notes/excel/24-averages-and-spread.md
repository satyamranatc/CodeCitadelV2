# Averages That Lie, and Basic Statistics
part: Analysis
> Mean, median and spread. The few numbers every analyst looks at before they believe anything.
---
## The average salary is 40,000
A small firm looks for people. "Our average salary is 40,000 rupees!" Sounds good. Here are the seven people:

@art ruler
{"values":[18000,19000,20000,20000,21000,22000,160000],"marks":[["middle one",20000],["average",40000]],"to":170000}
Six dots on the left, and one far away on the right: the owner. Nobody in this firm earns 40,000.
@end

```excel Salaries
=AVERAGE(B2:B8)
>> 40000
```

```excel Salaries
=MEDIAN(B2:B8)
>> 20000
```

The **average** (or mean) adds everything and shares it equally. One giant lifts it for all. The **median** puts everyone in a row and takes the one in the middle. The giant is only one person in that row.

::: class
Ten people sit in a bus, and a billionaire gets in. On average, everyone in the bus is now a millionaire many times over. The median hasn't changed at all. Which one tells you more about the bus?
:::

## Which one do I take?
@art compare
{"left":{"title":"Average","sub":"When there are no giants","points":["Marks of a class","Height, temperature","Total ÷ number, good for planning"]},"right":{"title":"Median","sub":"When a few are huge","points":["Salaries, house prices","Size of orders","What is typical?"]}}
Work out both, always. If they are close, take either. If they are far apart, you have found something.
@end

Our shop: is a normal sale 559 rupees?

```excel Sales
=AVERAGE(Sales[Amount])
>> 558.75
```

```excel Sales
=MEDIAN(Sales[Amount])
>> 370
```

No. Half of all sales are 370 or less. The eight big ones pull the average up. If you plan small gifts "for every normal sale", 370 is your number.

There's a third one, the **mode**: the value that appears most often. `=MODE.SNGL(B2:B8)` gives 20000 for the salaries. It's good for shoe sizes. For amounts of money it's rarely useful.

## How far apart are they?
Two students. Both have an average of 60. One has 58, 60, 62. The other has 20, 60, 100. The same average, and yet two completely different people.

**Spread** is the word for that. The simplest measure is the biggest minus the smallest:

```excel Sales
=MAX(Sales[Amount])-MIN(Sales[Amount])
>> 1885
```

The usual one is the **standard deviation**. Don't let the name scare you. It says: *how far from the average is a value, typically?*

```excel Sales
=ROUND(STDEV.S(Sales[Amount]),0)
>> 469
```

An average of 559, and typically 469 away from it. That's a lot. Our sales are all over the place. With 559 and 20, all sales would be nearly the same.

`STDEV.S` is for a **sample**, a part of the whole, and that's nearly always what you have. `STDEV.P` is for when you really have everyone.

## Four quarters
Line all sales up by size and cut the queue into four equal parts. The cuts are called **quartiles**.

```excel Sales
=QUARTILE.INC(Sales[Amount],1)
>> 256.25
```

```excel Sales
=QUARTILE.INC(Sales[Amount],3)
>> 732.5
```

@art flow
{"items":[["The smallest quarter","up to 256"],["The second quarter","256 to 370, and 370 is the median"],["The third quarter","370 to 733"],["The biggest quarter","733 to 1920"]],"plain":true}
The middle half of all sales lies between 256 and 733 rupees. This sentence says more than any average.
@end

## What is "strange"?
Values far away from the others are called **outliers**. A common rule of thumb: take the distance between the two cuts, 732.5 minus 256.25, which is 476.25. Go one and a half times that far beyond the upper cut. What lies outside is worth a look.

```excel Sales
=QUARTILE.INC(Sales[Amount],3)+1.5*(QUARTILE.INC(Sales[Amount],3)-QUARTILE.INC(Sales[Amount],1))
>> 1446.875
```

Five sales are above that: 1,920, three times 1,680, and 1,620.

::: mistake
Deleting outliers because they disturb. Strange doesn't mean wrong. It can be a typing mistake. It can also be your best customer. Look at each one, decide, and write down why.
:::

## Percent, and percent of percent
From 5% to 10% profit: did it grow by 5 or by 100 percent? Both are said, and both can be right.

- By **5 percentage points**: 10 minus 5.
- By **100 percent**: it doubled.

Write "points" when you mean the difference. Newspapers get it wrong every week.

The other trap is averaging percents. One branch has a margin of 10% on 1,000 rupees, the other 50% on 10 rupees. The average isn't 30%. Add up the profits, 105, add up the sales, 1,010, and divide: 10.4%. **Never average percents. Divide the totals.**

## Ranks
Which place did Divya take with her Science mark?

```excel Marks
=RANK.EQ(D5,D2:D11)
>> 1
```

And from which mark on do you belong to the best 10%?

```excel Marks
=PERCENTILE.INC(D2:D11,0.9)
>> 90.2
```

## Is ten enough?
Five customers were asked, and four are happy. "80% are happy!" With one more unhappy one, it would be 67%. Small numbers jump. Always write how many were asked. "4 of 5" is honest. "80%" sounds like more than it is.

## Practice
::: ask The average flat in a street costs 2 crore, the median flat 60 lakh. What does it tell you?
A few very expensive ones pull the average up. A typical flat costs around 60 lakh.
:::
::: ask Two machines fill bags with 1 kg on average. One has a standard deviation of 5 g, the other of 80 g. Which one do you buy?
The one with 5 g. Its bags are nearly all right. With 80 g, many bags are far too light or too heavy.
:::
::: ask Interview: mean, median and mode, when do you use which?
The mean for values without extreme outliers. The median for skewed data such as salaries or prices. The mode for the most frequent value, especially with categories or sizes.
:::
::: ask Interview: what does the standard deviation tell you?
How far the values typically lie from the mean. Small means they are close together, large means they are spread out.
:::
::: ask Interview: what is the difference between STDEV.S and STDEV.P?
STDEV.S is for a sample and divides by n minus 1. STDEV.P is for the whole population and divides by n. With real data you usually have a sample.
:::
::: try Find the average and the median of the ten totals on the sheet Marks. Are they far apart?
The average is 182.1. The median is 179, the middle between 164 and 194. They're close, so this class has no giant.
:::

### A "stupid" question: which one is the *right* average?
The one that would surprise nobody in the room. If you say 40,000 and six out of seven earn less, that was calculated correctly and is still a fib. Take the median, and say so.

::: remember
Always look at **average and median** together. Never average percents. Strange isn't the same as wrong.
:::
