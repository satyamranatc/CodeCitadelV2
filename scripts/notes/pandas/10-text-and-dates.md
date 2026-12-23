# Working With Text and Dates
part: Pandas
> Two small keywords, .str and .dt, that take names, phone numbers and calendars apart.
---
"Let's meet on 03/04!" One of them comes in March, the other in April, and both are offended. To a computer, a date is only a few characters until somebody tells it which way round to read them.

## .str: a tool for every word
```run
sales["item"].str.upper().head(3)
```

Everything you know from normal Python strings works on a whole column, with `.str` in front.

```run
mails = pd.DataFrame({"mail": ["asha@gmail.com", "ravi.k@primestep.in", "MEERA@Gmail.com", None]})
mails["mail"] = mails["mail"].str.lower()
mails[["user", "site"]] = mails["mail"].str.split("@", expand=True)
mails["is_gmail"] = mails["site"].eq("gmail.com")
mails
```

`expand=True` turns the pieces into columns of their own. A gap stays a gap, without an error.

## Searching inside words
```run
sales.loc[sales["item"].str.contains("coffee", case=False), ["customer", "item"]]
```

`case=False` means: big or small letters, I don't care. If the column has gaps, add `na=False`, so that a gap counts as "no".

## Taking out a pattern
```run
notes = pd.Series(["Order 1042 paid 350", "order 77 paid 90", "no number here"])
notes.str.extract(r"[Oo]rder (?P<order>\d+) paid (?P<amount>\d+)")
```

`\d+` means "one or more digits", and the brackets say "I want this part". This is a **regular expression**. You don't have to know it by heart. You only have to know that it exists.

## .dt: a calendar for every date
First it has to be a real date. Then you can ask it anything.

```run
when = sales[["day"]].copy()
when["month"] = when["day"].dt.month_name()
when["weekday"] = when["day"].dt.day_name()
when["weekend"] = when["day"].dt.dayofweek >= 5
when.head(4)
```

`dayofweek` starts at 0 for Monday. So 5 and 6 are Saturday and Sunday.

::: class
A date as a word is a photo of a calendar. You can look at it, but not turn the page. `pd.to_datetime` gives you the real calendar.
:::

## The Indian date trap
What is 03/04/2026? In Indore it's 3 April. For Pandas it's March 4, because it learned from Americans.

```run
print(pd.to_datetime("03/04/2026"))
print(pd.to_datetime("03/04/2026", dayfirst=True))
print(pd.to_datetime("03-Apr-26", format="%d-%b-%y"))
```

@art lines
{"title":"format=\"%d-%m-%Y %H:%M\"","rows":[["%d","Day, 01 to 31"],["%m","Month as a number. %b is Apr, %B is April"],["%Y","Year with four digits. %y has two"],["%H:%M","Hour and minute, 24 hours"]]}
If you know the format, write it down. It's faster, and nothing is guessed.
@end

::: mistake
Trusting a guess when the day comes first. The 13th to the 31st are read correctly, because there's no 13th month. The 1st to the 12th are silently swapped. So half of your dates are right, and nobody notices for weeks.
:::

## Calculating with dates
```run
day = pd.Timestamp("2026-03-21")
print(day + pd.Timedelta(days=30))
print(day + pd.DateOffset(months=1))
print((day - sales["day"].min()).days, "days since the first order")
```

How long since each customer's last visit?

```run more
last = sales.groupby("customer")["day"].max()
(day - last).dt.days.sort_values(ascending=False)
```

The one at the top has been away the longest. Perhaps send them a kind message?

## Choosing a time
```run
march = sales[sales["day"].between("2026-03-01", "2026-03-31")]
print(len(march), "orders in March")
print(len(sales[sales["day"].dt.month == 2]), "in February")
```

If the date is the index, it's even shorter: `sales.set_index("day").loc["2026-03"]`.

## Pocket card
| You want | You write |
|---|---|
| Small letters | `s.str.lower()` |
| Contains | `s.str.contains("tea", case=False, na=False)` |
| Split | `s.str.split("@", expand=True)` |
| First 3 letters | `s.str[:3]` |
| Always 4 digits | `s.str.zfill(4)` |
| Word to date | `pd.to_datetime(s, dayfirst=True)` |
| Year, month | `s.dt.year`, `s.dt.month` |
| Weekday | `s.dt.day_name()` |
| Date to word | `s.dt.strftime("%d %b %Y")` |
| Days between | `(b - a).dt.days` |

### A "stupid" question: why do I have to write .str in front each time?
Because you mean the *words in* the column and not the column itself. `.str` says: go in, and do it to every word. With dates it's `.dt`.

## Check yourself
::: ask AttributeError: Can only use .dt accessor with datetimelike values. What happened?
The column still holds words. First `df["day"] = pd.to_datetime(df["day"])`.
:::
::: ask How do you find all names that begin with A?
`df[df["name"].str.startswith("A", na=False)]`.
:::
::: ask Interview: how do you treat dates in different formats in one column?
`pd.to_datetime(s, format="mixed", dayfirst=True, errors="coerce")`, then look at what became `NaT`. Better: find out where the two formats come from, and read each part with its own format.
:::
::: try On which weekday does the café get the most orders?
`sales["day"].dt.day_name().value_counts()`. Is it the weekend? Do 20 orders prove it? Try it with `year`, which has 1,500.
:::

::: remember
`.str` for words, `.dt` for dates. And for Indian dates always `dayfirst=True`.
:::
