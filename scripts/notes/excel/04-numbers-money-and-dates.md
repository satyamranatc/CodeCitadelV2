# Number Formats: Money, Percent and Dates
part: First steps
> The same number can look like money, a percent or a date. What you see and what is inside are two things.
---
You have the same friend at a wedding and at the gym. Different clothes, the same person. Numbers in Excel are like that. Change the clothes as often as you like, the person inside stays the same.

## What you see is only the clothing
Type `0.5` in a cell. Now make it a percent, and you see `50%`. Make it money, and you see `₹0.50`. The number inside is still 0.5. Only its clothes have changed.

@art family
{"items":[["8000","General","As you typed it","8000"],["₹8,000","Currency","With the rupee sign and commas","8000"],["800000%","Percentage","Times 100, with a sign. Not what you want here","8000"],["25-11-1921","Short Date","The 8000th day since 1900","8000"]]}
Four looks, one number. The small line at the bottom of each card is what the cell really holds.
@end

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

::: mistake
Believing that hiding digits also rounds the number. Two cells with 2.4 show as 2 and 2 without decimals. Their sum is 4.8, and Excel shows 5. On paper it looks as if 2 + 2 = 5. If the number itself must be rounded, use `=ROUND(B2,0)`.
:::

## Percent without tears
A percent is a part of 100. 5% is 5 out of 100, and as a normal number that's 0.05. Excel keeps it as **0.05** and shows `5%`.

@art flow
{"items":[["You type 5%","With the sign, straight into the cell"],["Excel keeps 0.05","The real number"],["Price × 0.05","So =B2*5% gives 5 rupees out of 100"]]}
Type the percent sign yourself, and it goes right the first time.
@end

The usual accident goes like this. The cell already holds 5, and you press the percent button. Now it says **500%**, because 5 is five whole ones. Type `5%` again and it's fine.

## A date is a number in disguise
This is the biggest surprise for beginners, so take a minute for it.

For Excel, day 1 is the 1st of January 1900. Then it counts on: 2, 3, 4. The 1st of January 2026 is day number **46023**. When you type a date, Excel keeps that number and puts the date clothing on it.

@art compare
{"left":{"title":"What you see","sub":"Clothing: Short Date","points":["01-01-2026","05-01-2026","31-01-2026"]},"right":{"title":"What is inside","sub":"Clothing: General","points":["46023","46027","46053"]}}
From the 5th to the 31st there are 26 days, because 46053 minus 46027 is 26. That is all the magic there is.
@end

Why so complicated? Because now Excel can count with days. Bill date plus 30 is the day the money is due. You'll use this in the chapter on dates.

So if a date suddenly shows as `46027`, don't panic. It only lost its clothes. Choose **Short Date**, and it's a date again.

## Is it a real date?
Type a date and look at the side it stands on.

- **Right side:** a real date. You can count and sort with it.
- **Left side:** only text that looks like a date. Sorting will put it in the wrong place.

India writes day, month, year. America writes month, day, year. A computer with an American setting reads `05-01-2026` as the 1st of May, and it can't read `25-01-2026` as a date at all, because there's no month 25.

The safe way that everyone understands is to type the month as a word: `5-Jan-2026`.

## Numbers that aren't numbers
A phone number, a PIN code, a roll number, an account number. You never add them up, so they're not really numbers. If you type `0731` for Indore, Excel throws the zero away and keeps `731`.

Two ways to keep it as it is:

1. Set the format of the column to **Text** *before* you type.
2. Or type a small `'` in front: `'0731`. The sign doesn't show in the cell.

::: mistake
Setting the format to Text *after* typing. The lost zero doesn't come back, because Excel had already thrown it away. The clothing can't bring back what's no longer inside. First the format, then the typing.
:::

## Practice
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
