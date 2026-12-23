# Dates and Times
part: Formulas
> When is the bill due, how old is somebody, how many working days are left? Counting with days.
---
## Once more: a date is a number
You saw it in the chapter on formats. Excel counts days, and the 5th of January 2026 is day number 46027. Everything in this chapter follows from that.

@art lanes
{"lanes":[{"name":"Asha's bill","parts":[[0,2,"5 Jan","run"],[2,8,"30 days","soft"],[8,10,"4 Feb","run"]]}],"time":"days"}
Bill date plus days is the due date. You simply add.
@end

@art shot
{"shot":"dates-plus-days","alt":"Bill dates in column B, days in column C, and the due dates in column D. The formula bar shows B2 plus C2.","marks":[[425,180,"The formula is just B2+C2."],[420,302,"5 January plus 30 days is 4 February. Excel knows how long each month is."]]}
You never have to think about whether January has 30 or 31 days.
@end

And how many days lie between two dates? Subtract.

```excel Dates
=B3-B2
>> 26
```

If the answer looks like a date, such as 26-01-1900, set the format to General. The number was right, only the clothes were wrong.

## Today
`=TODAY()` always gives today's date. The brackets are empty, because it needs nothing from you. It changes by itself every day.

@art compare
{"left":{"title":"=TODAY()","sub":"A clock","points":["Tomorrow it shows tomorrow","Good for: days left, age"]},"right":{"title":"Ctrl ;","sub":"A stamp","points":["Writes today's date once, and it stays","Good for: date of a bill or an entry"]}}
For the date on a bill, take the stamp. Otherwise last year's bills all get today's date.
@end

Days until a due date in D2: `=D2-TODAY()`. If the answer is below zero, the customer is late.

## Taking a date apart
```excel Dates
=YEAR(B4)
>> 2026
```

```excel Dates
=MONTH(B4)
>> 2
```

```excel Dates
=DAY(B4)
>> 14
```

And as words, with `TEXT`:

```excel Dates
=TEXT(B4,"dddd")
>> Saturday
```

```excel Dates
=TEXT(B4,"mmm yyyy")
>> Feb 2026
```

`d` is the day, `m` the month, `y` the year. More letters mean more detail: `m` gives 2, `mmm` gives Feb, `mmmm` gives February.

## Putting one together
`DATE(year, month, day)` builds a real date. It's the safest way to write a date in a formula, because no country reads it differently.

```excel Dates
=B2-DATE(2026,1,1)
>> 4
```

## Months are tricky
"One month later" isn't "30 days later". `EDATE` moves by whole months, and `EOMONTH` goes to the last day of a month.

```excel Dates
=TEXT(EDATE(B3,1),"d mmm yyyy")
>> 28 Feb 2026
```

One month after the 31st of January? There's no 31st of February, so Excel takes the last day it can find.

```excel Dates
=TEXT(EOMONTH(B2,0),"d mmm yyyy")
>> 31 Jan 2026
```

The `0` means "this month". With `1` you get the end of next month. Rent, salaries and GST dates all love this function.

## Only working days
`NETWORKDAYS` counts the days between two dates and leaves out Saturdays and Sundays. It counts both the first and the last day.

```excel Dates
=NETWORKDAYS(B2,B3)
>> 20
```

From Monday the 5th to Saturday the 31st there are 20 working days. If you also have holidays, write them in a small list and give it as the third part: `=NETWORKDAYS(B2,B3,H2:H5)`.

Does your office work on Saturdays? Many in India do. Then use `NETWORKDAYS.INTL` and say which days are free. `11` means only Sunday:

```excel Dates
=NETWORKDAYS.INTL(B2,B3,11)
>> 24
```

::: class
Your boss says: "ten working days". Your calendar app counts Sundays too, and you look late on day ten. NETWORKDAYS is the colleague who has already crossed out the holidays.
:::

## How old is Asha?
`DATEDIF(from, to, "Y")` gives full years. Excel doesn't offer it while you type, and still it works. It's an old function from another program.

```excel Dates
=DATEDIF(DATE(2004,8,20),DATE(2026,1,5),"Y")
>> 21
```

Her birthday is in August. In January she's still 21, not 22. Put `TODAY()` in the second place, and the age is always right. With `"M"` you get full months.

::: mistake
Finding the age with `2026-2004`. It's wrong for everyone whose birthday is still to come this year. That's how people lose a pension or an exam form.
:::

## Time is a piece of a day
One day is 1. So 12 noon is 0.5, and 6 in the evening is 0.75. From 9:30 to 18:00, minus half an hour for lunch:

```excel Dates
=(TIME(18,0,0)-TIME(9,30,0))*24-0.5
>> 8
```

The difference is a piece of a day. Times 24 makes hours out of it.

::: mistake
Adding many hours and getting too little. A total of 26 hours shows as `2:00`, because the clock starts again after 24. Give the cell the custom format `[h]:mm`, and it shows `26:00`.
:::

## When the date is only text
A date from a website or an old program often stands on the left: it's text. `=ISNUMBER(B2)` tells you. TRUE means it's a real date.

```excel Dates
=ISNUMBER(B2)
>> TRUE
```

How to repair text dates is a part of the chapter on cleaning data.

## Practice
::: ask How do you find the last day of the month in which a bill was written?
`=EOMONTH(B2,0)`. Give the cell a date format afterwards.
:::
::: ask Why does =TODAY() not belong in the date column of a bill?
Because it changes every day. Next week the bill would show next week's date. Press Ctrl and ; to write a fixed date.
:::
::: ask Interview: how do you calculate working days without weekends and holidays?
`=NETWORKDAYS(start, end, holidays)`, where the third part is a range with the holiday dates. For other weekends, use NETWORKDAYS.INTL.
:::
::: ask Interview: how do you calculate someone's age in full years?
`=DATEDIF(birthdate, TODAY(), "Y")`. It counts a year only after the birthday has passed.
:::
::: try A course starts on 14 February 2026 and lasts 45 days. When does it end, and which weekday is that?
`=B4+C4` gives 31 March 2026, and `=TEXT(B4+C4,"dddd")` says Tuesday.
:::

### A "stupid" question: I typed 5/1 and got a date. Can't I write anything?
Excel means well and thinks of 5 January. If you want the text, write a `'` in front. If you want the sum, begin with `=`.

::: remember
Plus days, minus dates. **TODAY()** is a clock, **Ctrl ;** is a stamp. **EDATE** for months, **NETWORKDAYS** for work.
:::
