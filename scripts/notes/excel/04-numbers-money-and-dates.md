# Number Formats: Money, Percent and Dates
part: First steps
> The same number can look like money, a percent or a date. What you see and what is inside are two things.
---
You have the same friend at a wedding and at the gym. Different clothes, the same person. Numbers in Excel are like that. Change the clothes as often as you like, the person inside stays the same.

Beginners fight with this chapter's topic without knowing it. They type 5 percent and see 500%. They type a date and see 46027. They hide the paise, and suddenly 2 + 2 is 5. Each time they think that Excel is broken. It isn't. They're looking at the clothes and talking about the person.

So for the next ten minutes, keep asking one question: **what's inside, and what do I only see?**

## What you see is only the clothing
Type `0.5` in a cell. Now make it a percent, and you see `50%`. Make it money, and you see `₹0.50`. The number inside is still 0.5. Only its clothes have changed.

@art family
{"items":[["8000","General","As you typed it","8000"],["₹8,000","Currency","With the rupee sign and commas","8000"],["800000%","Percentage","Times 100, with a sign. Not what you want here","8000"],["25-11-1921","Short Date","The 8000th day since 1900","8000"]]}
Four looks, one number. The small line at the bottom of each card is what the cell really holds.
@end

@art show
{"rows":[["What you see"],["8000"]],"cols":[1],"steps":[{"say":"The cell holds 8000. The formula bar shows what is really inside.","at":"A2","bar":"8000"},{"say":"Choose Currency, and it wears a rupee sign and a comma. Look at the bar: still 8000.","set":{"A2":"₹8,000"},"at":"A2","bar":"8000"},{"say":"Choose Percentage. It looks shocking, and inside nothing has changed.","set":{"A2":"800000%"},"at":"A2","bar":"8000"},{"say":"Choose Short Date. Day number 8000 since 1900 was in November 1921.","set":{"A2":"25-11-1921"},"at":"A2","bar":"8000"},{"say":"Back to General. It was the same number the whole time.","set":{"A2":"8000"},"at":"A2","bar":"8000"}]}
Watch the bar at the top, not the cell. The bar never changes its story.
@end

(For a date, the real formula bar is so kind as to show the date and not the number. We left the number in, so that you can see what's underneath.)

::: class
A friend in a wedding suit and in a cricket shirt is the same friend. The **format** is the clothing. Formulas always see the person, never the suit.
:::

## Where the clothes hang
Select your numbers. On the Home tab there's a box that says **General**. Open it.

@art shot
{"shot":"number-formats","alt":"The list of number formats on the Home tab: General, Number, Currency, Accounting, dates, Time, Comma, Percentage, Fraction, Scientific and Text.","marks":[[1075,109,"The box on the Home tab. It always tells you the format of the cell you are in."],[1124,249,"Currency adds the money sign and two digits after the point."],[1124,330,"Short Date shows a date like 05-01-2026."],[1124,490,"Percentage multiplies what you see by 100 and adds the sign."],[1124,611,"Text tells Excel: don't count with this, show it as I typed it."]]}
Ten looks on one list. More of them are behind the last line, More Number Formats.
@end

## Money, the Indian way
**Currency** uses the money sign of your computer's region. If you see `$` or `£`, open **More Number Formats**, then **Currency**, and choose the rupee sign.

Indian commas stand in other places than the international ones: `12,34,567`, not `1,234,567`. This doesn't come from the cell. It comes from the region your computer or your Microsoft account is set to. With India as the region, Excel puts the commas in lakhs and crores by itself.

Many offices show no paise. The buttons **Increase Decimal** and **Decrease Decimal** change how many digits you *see*.

What's the difference between **Currency** and **Accounting**, by the way? With Currency the rupee sign stands right next to the number. With Accounting all rupee signs stand in a line on the left edge of the cell, and a zero becomes a small dash. For one price take Currency. For a long column of money, Accounting looks calmer.

::: mistake
Believing that hiding digits also rounds the number. Two cells with 2.4 show as 2 and 2 without decimals. Their sum is 4.8, and Excel shows 5. On paper it looks as if 2 + 2 = 5. If the number itself must be rounded, use `=ROUND(B2,0)`.
:::

@sheet Rounding A1:C5
{"rows":[["Item","Price","Rounded"],["Tea",2.4],["Biscuit",2.4],["Sum"],[]],"q":"Give the sum of the two prices in B4. Then round each price in C2 and C3 to whole rupees, and add those in C4.","do":{"B4":"=B2+B3","C2":"=ROUND(B2,0)","C3":"=ROUND(B3,0)","C4":"=C2+C3"},"hints":{"B4":"=B2+B3, or SUM.","C2":"=ROUND(number, digits). 0 digits means whole rupees.","C3":"The same as in C2, one row lower.","C4":"Add the two rounded ones, C2 and C3."}}
4.8 on one side and 4 on the other. Both are right, they only answer different questions. A shop that bills whole rupees needs the second one.
@end

## Percent without tears
A percent is a part of 100. 5% is 5 out of 100, and as a normal number that's 0.05. Excel keeps it as **0.05** and shows `5%`.

@art flow
{"items":[["You type 5%","With the sign, straight into the cell"],["Excel keeps 0.05","The real number"],["Price × 0.05","So =B2*5% gives 5 rupees out of 100"]]}
Type the percent sign yourself, and it goes right the first time.
@end

The usual accident goes like this. The cell already holds 5, and you press the percent button. Now it says **500%**, because 5 is five whole ones. Type `5%` again and it's fine.

Why does Excel do that? The percent button doesn't ask what you meant. It only changes the clothes, and the percent clothes say: "show me 100 times as much, with a sign". 0.05 becomes 5%. And 5 becomes 500%. In an *empty* cell it's different. If you press the button first and type 5 afterwards, Excel understands 5%. So there are two safe ways: type the sign, or dress the empty cell first.

How much is 5% of a price, how much is the price plus 5%, how much is it minus 5%? These three get mixed up all the time. With 240 rupees:

| You want | You write | You get |
|---|---|---|
| 5% of it | `=240*5%` | 12 |
| the price plus 5% | `=240*(1+5%)` | 252 |
| the price minus 5% | `=240*(1-5%)` | 228 |

## A date is a number in disguise
This is the biggest surprise for beginners, so take a minute for it.

For Excel, day 1 is the 1st of January 1900. Then it counts on: 2, 3, 4. The 1st of January 2026 is day number **46023**. When you type a date, Excel keeps that number and puts the date clothing on it.

@art compare
{"left":{"title":"What you see","sub":"Clothing: Short Date","points":["01-01-2026","05-01-2026","31-01-2026"]},"right":{"title":"What is inside","sub":"Clothing: General","points":["46023","46027","46053"]}}
From the 5th to the 31st there are 26 days, because 46053 minus 46027 is 26. That is all the magic there is.
@end

Why so complicated? Because now Excel can count with days. Bill date plus 30 is the day the money is due. You'll use this in the chapter on dates.

So if a date suddenly shows as `46027`, don't panic. It only lost its clothes. Choose **Short Date**, and it's a date again.

And what about the time of day? It's the part after the point. 46027 is the 5th of January at midnight. 46027.5 is the same day at noon, because half of the day is over. 46027.75 is six in the evening. *Bas, itna hi.* Nothing more is hidden in there.

## Is it a real date?
Type a date and look at the side it stands on.

- **Right side:** a real date. You can count and sort with it.
- **Left side:** only text that looks like a date. Sorting will put it in the wrong place.

India writes day, month, year. America writes month, day, year. A computer with an American setting reads `05-01-2026` as the 1st of May, and it can't read `25-01-2026` as a date at all, because there's no month 25.

The safe way that everyone understands is to type the month as a word: `5-Jan-2026`.

## Numbers that aren't numbers
A phone number, a PIN code, a roll number, an account number. You never add them up, so they're not really numbers. If you type `0731` for Indore, Excel throws the zero away and keeps `731`.

Two ways to keep it as it is:

How do you decide what's a number and what isn't? Ask yourself: **would it make sense to add two of them?** Two prices, yes. Two weights, yes. Two phone numbers? That gives a third phone number that belongs to nobody. So a phone number is a name made of digits, and names are text.

1. Set the format of the column to **Text** *before* you type.
2. Or type a small `'` in front: `'0731`. The sign doesn't show in the cell.

::: mistake
Setting the format to Text *after* typing. The lost zero doesn't come back, because Excel had already thrown it away. The clothing can't bring back what's no longer inside. First the format, then the typing.
:::

## Practice

::: quiz
? A cell holds 0.25 and has the format Percentage. What do you see?
- 0.25%
+ 25%
- 2.5%
- 250%
= The look multiplies by 100 and adds the sign.
? You type 7 in a cell and *then* press the percent button. What do you see?
- 7%
- 0.07%
+ 700%
- 70%
= 7 is seven whole ones, and that's 700%. Type `7%` with the sign instead.
? What is 5% as a normal number?
# 0.05|.05
= 5 out of 100.
? A date suddenly shows as 46053. What happened?
- The date is lost
+ Only the format is gone, and the number of days shows
- Excel has made a mistake
- The year is wrong
= Choose Short Date, and it's 31 January 2026 again.
? Two cells hold 1.5 and 1.4. Both are shown without decimals. What does their sum show, also without decimals?
- 2
+ 3
- 4
- 2.9
= You see 2 and 1. Inside they are 1.5 and 1.4, together 2.9, and that shows as 3.
? Which of these should be stored as text?
- A price
- A number of pieces
+ A PIN code
- A weight
= You'll never add two PIN codes. And some codes begin with a zero that has to stay.
? How many days lie between day 46027 and day 46053?
# 26
! Bill =46053-46027
= Dates are numbers, so you simply subtract.
:::

@file tasks
::: ask A cell should show 12 percent, but it says 1200%. What happened, and how do you fix it?
The cell held 12, and 12 is 1200%. Type `12%` into it, or type `0.12`.
:::
::: ask Your date shows as 46053. What is it, and what do you do?
It's a real date without its format, the 31st of January 2026. Choose Short Date in the format list.
:::
::: ask Interview: how does Excel store dates, and why?
As serial numbers that count days, with 1 for 1 January 1900. The time of day is the part after the point. This way dates can be sorted, subtracted and added like any number.
:::
::: ask Interview: does changing the number format change the value?
No. The format only changes how the value is shown. Formulas still use the value itself. To change the value, use a function such as ROUND.
:::
::: try Make a price list with five items: name, price in rupees, discount in percent, and the date of the price.
Type plain numbers for the prices and give them Currency. Type the discounts with the sign, such as `10%`. Type the dates as `5-Jan-2026`.
:::

### A "stupid" question: it says 33, but the total is wrong by one! Why?
Because it only *looks* like 33. Inside there's perhaps 33.4. Three of them show 33, 33, 33, and below it says 100. Excel adds up what's true, not what you see.

::: remember
The format is clothing. Percent is a number out of one: **5% is 0.05**. A date is a number of days.
:::
