# Cleaning Messy Data
part: Analysis
> Real files are dirty. A fixed order of steps that turns any mess into a table you can trust.
---
## This is the real job
People who work with data spend a large part of their time on cleaning. No film shows it, because it isn't pretty. But a wrong number in a beautiful chart is still a wrong number.

@art shot
{"shot":"messy-wide","alt":"A list of eight customers with extra spaces, mixed capital letters, amounts as text, a missing amount and a repeated customer.","marks":[[14,277,"Spaces in front of the name."],[226,303,"indore, Indore, Indor, INDORE. One city, four spellings."],[402,277,"1,200 stands on the left. So it is text, not a number."],[545,277,"05-01-2026 on the left. Also text."],[18,380,"Divya is here twice."],[381,405,"Here an amount is missing."]]}
Eight rows and at least seven problems. Find the last one yourself before you read on. A hint: count the digits of the phone numbers.
@end

(Farhan's phone number has only nine digits. And 95000 for Gauri looks a hundred times too big.)

::: class
Before you cook, you wash the vegetables, take out the stones and throw away what's rotten. Nobody praises you for it. But everyone notices when you forgot.
:::

## Rule zero: keep the original
Right-click on the sheet tab, **Move or Copy**, tick **Create a copy**. Call one `Raw` and the other `Clean`. Never touch `Raw` again. If something goes wrong, you can start over. If somebody asks "what was it before?", you can show it.

@art flow
{"items":[["1. Copy","Raw stays as it came"],["2. Text","Spaces, capitals, spellings"],["3. Numbers","Text into real numbers"],["4. Dates","Text into real dates"],["5. Doubles","Remove what is there twice"],["6. Gaps and strange values","Decide, and write down what you did"],["7. Check","Count and add up before and after"]]}
Always in this order. If you look for doubles before you clean the names, you won't find them.
@end

## Text
Make a new column next to the name and clean it there:

```excel Messy
=PROPER(TRIM(A2))
>> Asha Verma
```

@art shot
{"shot":"proper-trim","alt":"Column G shows the clean names: Asha Verma, Bilal Khan, Chetan Joshi and so on.","marks":[[700,180,"One formula, pulled down over all eight rows."],[730,277,"The dirty name is in A2, the clean one in G2."]]}
Afterwards copy the clean column, paste it with Values only over the old one, and delete the helper column.
@end

Spellings such as `Indor` can't be found by a formula. First see which ones there are. The filter arrow shows every different spelling once, only capitals don't count. In new versions `=SORT(UNIQUE(B2:B9))` does the same. Then use **Ctrl H**, Find and Replace: find `Indor`, replace with `Indore`.

::: mistake
Replacing `Indor` with `Indore` without the tick at **Match entire cell contents**. Then `Indore` turns into `Indoree`, because Indor is inside it. Tick it first. It's behind the Options button.
:::

Sometimes TRIM doesn't help, and the space is still there. Text from websites often has a special space with the number 160. Swap it for a normal one first: `=TRIM(SUBSTITUTE(A2,CHAR(160)," "))`.

## Numbers that are text
The sign is always the same: they stand on the left, and SUM leaves them out.

```excel Messy
=SUM(D2:D9)
>> 99570
```

This sum is wrong. `1,200` and `Rs 640` were left out, and nobody told you. That's what makes text numbers so dangerous.

Take out what disturbs, then turn it into a number with `VALUE`:

```excel Messy
=VALUE(SUBSTITUTE(D2,",",""))
>> 1200
```

```excel Messy
=VALUE(SUBSTITUTE(D4,"Rs ",""))
>> 640
```

If a whole column is plain numbers stored as text, there's a faster way. Select it, click the small warning sign, and choose **Convert to Number**.

## Dates that are text
If the text is always built as day, month, year, cut it and put it together again. This is right in every country:

```excel Messy
=TEXT(DATE(RIGHT(E2,4),MID(E2,4,2),LEFT(E2,2)),"d mmm yyyy")
>> 5 Jan 2026
```

Without the TEXT around it, you get the real date. For a whole column, desktop Excel has a trick: Data, **Text to Columns**, Next, Next, then choose **Date: DMY** and Finish.

## One column into two
Full name into first name and last name, "Indore, MP" into city and state? Select the column, then Data, **Split Text to Columns**. Choose the sign that stands between the pieces: a comma, a space or something else. Leave enough empty columns on the right, or Excel writes over them.

Flash Fill from the text chapter does it too, if the pattern is clear.

## Doubles
First ask: *what makes two rows the same?* The same name alone isn't enough. There are many Rahul Sharmas. The same name, phone, amount and date, that's a double.

Select the data, then Data, **Remove Duplicates**. In a narrow window it's behind the three dots.

@art shot
{"shot":"duplicates-box","alt":"The Remove Duplicates box. All columns and My data has headers are ticked.","marks":[[720,328,"Tick this if the first row holds headings."],[319,328,"All columns: only rows that are equal everywhere count as doubles."],[757,610,"Apply."]]}
Fewer ticks mean a stricter hand. With only Phone ticked, everyone may appear once per phone number.
@end

@art shot
{"shot":"duplicates-gone","alt":"Excel says: 1 duplicate values found and removed; 7 unique values remain."}
Divya was there twice, once in small letters. For this tool, capitals make no difference.
@end

::: mistake
Clicking Remove Duplicates without looking first. The rows are gone, and Excel doesn't show you which ones. Colour them beforehand with Conditional Formatting, Duplicate Values. Write down how many were removed.
:::

## Gaps
Esha has no amount. What now? There are three honest ways:

1. **Ask.** Somebody knows it. It's the best way and the one people forget.
2. **Leave it empty.** SUM and AVERAGE skip it.
3. **Fill it in**, if you're sure, and write in a column beside it that you did.

What you must not do is write 0. Zero means: Esha bought nothing. Empty means: we don't know.

## Strange values
95000, when all others are around 1000? Sort the column and look at both ends. That's where the strange ones sit. It can be a typing mistake for 950. It can also be a real wedding order. Excel can't know, and neither can you. Ask, and don't delete just because it's in the way.

## Count before and after
This takes two minutes and saves your good name:

| Check | Before | After |
|---|---|---|
| Rows | 8 | 7 |
| Different cities | 5 | 3 |
| Real numbers in Amount (`COUNT`) | 5 | 6 |

If the number of rows changed, you must be able to say why.

Five cities, by the way, because Excel makes no difference between Indore, indore and INDORE, but it does see `Indor` and the space in `bhopal `.

## Practice
::: ask SUM gives too little, and there is no error. What do you check?
Whether some numbers are stored as text. They stand on the left. Compare COUNT with COUNTA.
:::
::: ask Why clean the text before you remove doubles?
Because "divya rao " with a space and "divya rao" are different for Excel. Only after cleaning do they look the same and get found.
:::
::: ask Interview: how do you clean a messy dataset in Excel?
Keep a copy of the raw data. Then trim and fix the text, turn text into numbers and dates, make the spellings equal, remove duplicates by a clear key, decide about missing values and outliers, and check row counts and totals before and after. If it comes every month, do it with Power Query.
:::
::: ask Interview: TRIM doesn't remove the space. Why?
It's probably a non-breaking space, character 160, common in text from websites. Replace it with SUBSTITUTE(A2,CHAR(160)," ") and then use TRIM.
:::
::: try Clean the whole sheet Messy, until every column has only one kind of thing and Excel finds three cities.
Names with PROPER and TRIM. Cities with PROPER and TRIM, then replace Indor. Amounts with SUBSTITUTE and VALUE. The first date with DATE. Then remove the double row. The cities are Indore, Bhopal and Ujjain.
:::

### A "stupid" question: can't I just correct it by hand?
Ten cells, yes, do it. But next month the file comes again, just as dirty. Whoever cleans with formulas or Power Query does it *once*.

::: remember
Keep **Raw**. Text, numbers, dates, doubles, gaps. Count before and after, and write down every decision.
:::
