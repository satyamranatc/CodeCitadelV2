# Choosing the Right Chart
part: Charts
> Excel offers dozens. You need six. Which one fits which question, and how charts lie.
---
## First the question, then the chart
Beginners ask: "Which chart looks nice?" Analysts ask: **"What do I want to show?"** The answer to that already chooses the chart.

@art picks
{"items":[["column","Which one is bigger?","Column"],["bar","The same, with long names","Bar"],["line","How did it change?","Line"],["pie","What part of the whole?","Pie"],["scatter","Do two things belong together?","Scatter"],["histogram","How are they spread?","Histogram"]]}
Six questions, six pictures. These cover almost everything you will ever show.
@end

::: class
You don't choose a vehicle because it's red. You choose it because of the way: a bicycle to the market, a train to Mumbai, a boat across the river. The question is the way.
:::

## Compare: columns or bars
Columns stand, bars lie. They say the same. Take **bars** when the names are long or when there are more than about eight. Lying down, the words have room.

Sort them. An unsorted bar chart is a queue where nobody knows who's first. Only things with an order of their own, such as months or age groups, stay in their order.

## Change over time: a line
Days, months, years: take a line. The eye follows it like a road, up and down. Up to four lines fit in one chart. With ten you get spaghetti, and then ten small charts are better.

::: mistake
Drawing a line between things that have no order. A line from Palasia to Rajwada to Vijay Nagar says "it went up". But nothing went anywhere. They're three places. Take columns.
:::

## Parts of a whole: a pie, but carefully
A pie works when there are two or three parts, and one of them is clearly the biggest. With seven slices nobody can say which one is larger, because eyes are bad at comparing angles.

@art compare
{"left":{"title":"A pie is fine","sub":"Two or three slices","points":["Together they make 100%","One stands out","UPI 70%, cash 30%"]},"right":{"title":"Take bars instead","sub":"Four slices or more","points":["The parts are nearly equal","The names don't fit","You want to compare them"]}}
A sorted bar chart does everything a pie does, and it is easier to read.
@end

And never in 3D. The slice in front looks bigger than it is.

## Do two things belong together? A scatter
The sheet `Ads` holds twelve months: how much was spent on advertising, and how much was sold, both in thousand rupees. Each month is one point.

@art plot
{"dots":[[2,31],[3,34],[5,45],[4,38],[6,47],[8,60],[7,52],[9,63],[8,61],[11,72],[12,80],[10,68]],"x":"Spent on ads","y":"Sales"}
The points climb from left to right. In months with more advertising, more was sold.
@end

How close to a line are they? `CORREL` says it with one number between -1 and 1. 1 means a perfect line up, 0 means no connection, -1 a perfect line down.

```excel Ads
=ROUND(CORREL(B2:B13,C2:C13),2)
>> 1
```

That's rounded. More exactly it's 0.995, which is almost too good to be true. Real data is rarely so tidy. (This data is made up, you remember.)

::: mistake
Believing that one is the *reason* for the other. In summer, more ice cream is sold and more people get sunburnt. Ice cream doesn't burn anybody. A third thing, the sun, is behind both. A scatter shows that two things go together. It never shows why.
:::

## How are they spread? A histogram
What's a normal sale in our shop? Put the sixty sales into boxes: 0 to 250, 250 to 500 and so on. Then count each box.

@art bars
{"items":[["Under 250",15,"15 sales"],["250 to 499",25,"25 sales"],["500 to 749",5,"5 sales"],["750 to 999",7,"7 sales"],["1000 and more",8,"8 sales"]]}
Most sales are below 500 rupees. A few big ones pull the total up.
@end

Desktop Excel 2016 and newer has a ready histogram: Insert, statistical charts, **Histogram**. In every version you can count the boxes with COUNTIFS and draw columns.

## Two scales in one chart
Sales in rupees and profit in percent don't fit on one axis. A **combo chart** draws one as columns and the other as a line with its own scale on the right. Use it rarely, and write clearly which line belongs to which side.

## How charts lie
Sometimes by accident, sometimes on purpose. Learn to see it:

@art family
{"items":[["The cut axis","Starts at 90 instead of 0","2% more looks like double","Columns must start at 0"],["The chosen window","Only the three good months","The bad ones are missing","Ask what came before"],["3D","Things in front look bigger","The numbers don't agree","Always flat"],["The full picture book","Fifteen colours and shadows","You look at the paint","Less"]]}
A line chart may start above 0, because it shows change. For columns it is not allowed, because their length is the message.
@end

## A small test before you show it
1. Can someone understand it in five seconds, without your help?
2. Does the title say what they should see?
3. Is there anything you could take away? Then take it away.
4. Would it still work printed in black and white?

## Practice
::: ask Which chart fits: temperature in Indore on each day of May?
A line. The days have an order, and you want to see the change.
:::
::: ask Which chart fits: do taller children weigh more?
A scatter. Each child is one point, height on one side, weight on the other.
:::
::: ask Which chart fits: marks of 200 students, to see what is typical?
A histogram. It shows how many students are in each group of marks.
:::
::: ask Interview: when would you not use a pie chart?
When there are more than three parts, when the parts are nearly equal, or when they don't make up a whole. A sorted bar chart is easier to read.
:::
::: ask Interview: correlation and causation, what is the difference?
Correlation means that two things move together. Causation means that one brings about the other. A strong correlation can come from a third cause or from chance, so it isn't a proof.
:::
::: try Take a chart from a newspaper or a company report and check it with the four ways to lie.
Look at the left axis first. Does it start at 0? Then at the time shown, then at the size of the pictures. You'll find something sooner than you think.
:::

### A "stupid" question: who decides which chart is right?
Your sentence does. Write down first what you want to say: "Sales are *falling*." There's a time in it, so take a line. If you can't find a sentence, you don't need a chart yet.

::: remember
Compare: **columns**. Time: **line**. Together: **scatter**. Spread: **histogram**. Pie: only for two or three parts.
:::
