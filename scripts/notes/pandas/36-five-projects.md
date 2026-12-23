# Five Projects
part: Put it together
> Real problems with messy files, what to pay attention to, and what you can show at the end.
---
## The clients
Imagine five people coming to you, one after another. None of them says "Please do a groupby". They say what's *bothering* them. Finding out what it means in data is your job. Kaam yahin se shuru hota hai.

For each one, make a folder: `raw/`, `clean/`, `notebook.ipynb`, `report.md`. And begin with one sentence: "*Who* decides *what* with it?"

## 1. The shop that's always busy
*"The shop's full, but there's nothing in the till at the end of the month." Beginner. One weekend.*

A CSV with sales: product, price paid, price sold, day, branch.

- Which products bring in *revenue*, and which bring *profit*? They're hardly ever the same.
- Discounts: does the shop sell more with them, or only cheaper?
- Traps: the same product in three spellings, returns as negative amounts, a day that's missing entirely.
- **Shows that you can:** clean, group, one good bar chart.

At the end, one sentence: "Two of the ten best-selling products lose money."

## 2. The people who leave
*"Good people keep resigning. Why?" Beginner to intermediate. A weekend.*

Staff data: department, salary, years, overtime, satisfaction, still there or not.

- Share of leavers per department, *with the number of people*. "50 percent" of two is nothing.
- Compare those who left with those who stayed. Distributions, not only averages.
- Test one difference: could it be chance?
- **Be careful:** these are people. No names in the report. And "people from X leave more often" is a sentence that can do harm. Say what the *company* can change.
- **Shows that you can:** compare fairly, test, write carefully.

## 3. The online shop
*"Many visitors, few customers." Intermediate. Two weekends.*

Orders, customers, products, visits: four tables.

- Join them. Count the rows *before and after*. If there are more, a key was double.
- The funnel: seen, basket, checkout, paid. Where do most people get lost?
- Who comes back? Group customers by the month of their first purchase and see how many are still there after 1, 2, 3 months. It's called a **cohort**, and it's a pivot table.
- RFM: when last, how often, how much? Four groups of customers, one suggestion for each.
- **Shows that you can:** join, pivot, think like a business.

## 4. The weather, every morning
*"How has our city been changing?" Intermediate. Two weekends.*

An API instead of a file. Open-Meteo has decades, free of charge.

- Fetch, save raw, then clean. With a timeout and retries.
- Compare each day with the average for this *time of year*, not with yesterday.
- `rolling`, `resample`, a heatmap of year by month.
- Let it run by itself every morning, and don't let it spoil anything if it runs twice.
- **Shows that you can:** get data, handle time, automate.

## 5. The whole thing
*A complete system for a small business. Advanced. A month.*

@art flow
{"items":[["Several sources","Excel from the branch, an API, a database"],["A clean table","Checked, as Parquet, new every night"],["Analysis","Trends, customers, one test"],["A prediction","What do we have to order next week? Better than \"the same as last week\"?"],["A page","Streamlit: four numbers, two charts"],["A letter","Monday morning, one page, three sentences"]]}
Better all six steps simply than two of them perfectly.
@end

Find a *real* shop for it. Your uncle's. The chai stall downstairs. Ask for the data, promise that you won't show it to anybody, and keep that promise. The first time somebody says "Really? I didn't know that" is better than any certificate.

## The report, for all five
1. **The answer** in one sentence. On top, not at the end.
2. **One chart** that proves it.
3. **What I'd do.**
4. **What I'm not sure about.** Someone who writes that down is believed on the rest.
5. How it was done, for those who want to know.

If somebody only reads the first two lines, they should already know what to do.

## The road, once more
| | Must be able to do it asleep | Then | When needed |
|---|---|---|---|
| Tools | NumPy, **pandas**, Matplotlib, Seaborn, Jupyter, requests | Plotly, SciPy, SQL, scikit-learn, Streamlit | Polars, DuckDB, PySpark, GeoPandas, Airflow |

The first column takes three months. With it you can do projects 1 to 3. Begin project 1 *before* you've finished the column.

::: class
Nobody has ever learnt to cook by reading the whole cookbook first. Make dal. Then make dal again, better.
:::

::: mistake
Titanic and Iris in the portfolio. Everybody has them, and the data's already clean. Take something that belongs to *you*: the electricity bills, your cricket club's scores, the bus that's always late.
:::

### A "stupid" question: what if I find out nothing interesting?
"There's no connection between weather and sales" *is* a finding. It saves somebody a stupid decision. Write it down as proudly as the others.

## Check yourself
::: ask What do you write down before you load the first file?
Who decides what with the result.
:::
::: ask After a merge you've got more rows than before. What's happened?
The key wasn't unique on the other side, and rows were multiplied.
:::
::: ask Where does the answer stand in a report?
On top, in one sentence.
:::
::: ask Interview: tell me about a data project.
The problem and who had it, what was wrong with the data, what I found, what was done because of it, and what I'd do differently. In two minutes, with *one* number they'll remember.
:::
::: try Choose one of the five, and speak to a real person who has this problem.
Ten minutes. Write down their words, not yours. Those are your questions.
:::

::: remember
They tell you what's bothering them, not which function. The answer comes first. And make dal, then make better dal.
:::
