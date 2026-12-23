# Testing an Idea
part: Statistics
> Is the difference real, or was it chance? Hypothesis tests, p-values and A/B tests without fear.
---
## The lady and the tea
Around 1920 in England a lady said: "I can taste whether the milk or the tea was poured in first." The gentlemen laughed. One of them, Ronald Fisher, didn't laugh. He said: "Let's test it." Eight cups, mixed up, four of each kind. She tasted. The story goes that she got them all right.

Could she really do it, or was she lucky? Someone who *only guesses* gets all eight right in one of 70 cases. That's so rare that you'd rather believe her.

**There's nothing more to it than that.** Every statistical test asks this one question: "If it were only chance, how surprising would this be?"

## Let's do it by hand
Somebody in our café says: "At weekends the guests are in a better mood. They give more stars." Really?

```run
year["weekend"] = year["day"].dt.dayofweek >= 5
print(year.groupby("weekend")["rating"].agg(["size", "mean"]).round(3))
```

The weekend is ahead, by a hair. But there's *always* some difference. Take two handfuls of rice, and they never weigh the same.

So let's play "only chance". We shuffle the labels *weekend* and *weekday* at random, a few thousand times, and see how large the difference is then:

```run more
#: A hill of differences that arise by pure chance, centred on zero, with a red line where the real difference lies
real = year.loc[year["weekend"], "rating"].mean() - year.loc[~year["weekend"], "rating"].mean()
rng, stars, is_weekend = np.random.default_rng(0), year["rating"].to_numpy(), year["weekend"].to_numpy()

chance = []
for _ in range(5000):
    mixed = rng.permutation(is_weekend)
    chance.append(stars[mixed].mean() - stars[~mixed].mean())
chance = np.array(chance)

fig, ax = plt.subplots()
ax.hist(chance, bins=50, color="#c7d2fe")
ax.axvline(real, color="#e11d48", linewidth=2)
ax.set(title="Where does the real difference lie among the chance ones?", xlabel="Difference in stars", ylabel="")
ax.set_yticks([])
plt.show()
print(f"real: {real:.3f}   as large by chance: {(np.abs(chance) >= abs(real)).mean():.1%}")
```

The blue hill is the world in which weekends make no difference. The red line is what we saw. If it's far out: something's going on. But here it lies right in the middle of the hill. Pure chance makes differences like that all the time. The better mood is a nice story, and nothing more.

The percentage has a famous name: **p-value**.

## The words for it
| Word | Here |
|---|---|
| **Null hypothesis** | "It makes no difference." The boring world |
| **Alternative** | "It does." |
| **p-value** | In the boring world, how often would we see something at least this extreme? |
| **Significance level** | The line you draw *beforehand*, usually 5 percent |

p below 5 percent: "This would be surprising in the boring world. I don't believe in it any more." p above: "This might well have been chance." **Not**: "There's no difference." Someone who isn't found guilty hasn't been proved innocent.

## With SciPy in one line
```run away
from scipy import stats

evening = year[year["hour"].between(17, 18)]["wait"]
other = year[~year["hour"].between(17, 18)]["wait"]

result = stats.ttest_ind(evening, other, equal_var=False)
print(f"{evening.mean():.1f} against {other.mean():.1f} minutes")
print(f"p below 0.001: {result.pvalue < 0.001}")
```

That one's clear: in the evening it takes longer, and that isn't chance.

| Question | Test |
|---|---|
| Two groups, an average | `ttest_ind(a, b, equal_var=False)` |
| The same people, before and after | `ttest_rel(before, after)` |
| More than two groups | `f_oneway(a, b, c)`, called ANOVA |
| Two categories, for example city and payment | `chi2_contingency(table)` |
| Very crooked values, few of them | `mannwhitneyu(a, b)` |

```run away
from scipy import stats

table = pd.crosstab(sales["pay_by"], sales["item"].isin(["Samosa", "Poha", "Cookie"]))
print(table)
print(f"p = {stats.chi2_contingency(table).pvalue:.2f}")
```

p is far above 5 percent: no sign that snacks are paid for differently. And with only twenty orders, you couldn't have seen a small effect anyway.

## The A/B test: the same thing at work
"Does a green button bring more bookings?" Half of the visitors see blue, half green, chosen by chance:

```run away
from scipy import stats

visitors, booked = np.array([2000, 2000]), np.array([120, 156])
table = [booked, visitors - booked]
print("Rates:", booked / visitors)
print(f"p = {stats.chi2_contingency(table).pvalue:.3f}")
```

6 percent against 7.8. p is below 5 percent, so probably real. But before you celebrate:

1. **Decide beforehand** how many visitors you need. Then *wait*.
2. Don't look every hour and stop when it's just good. That's how you make chance into a result.
3. Ask: is it *large* enough? With a million visitors, 0.01 percent is "significant" too, and nobody cares.

::: mistake
Testing 20 things and reporting the one that worked. At 5 percent, one in 20 comes out by pure chance! It's called **p-hacking**. You find such studies in the newspaper every week: "Chocolate makes you slim."
:::

::: mistake
"p = 0.03, so I'm 97 percent sure." No. The p-value says how strange the data would be *if* nothing were going on. It doesn't say how likely your idea is.
:::

::: class
In court they begin with "innocent". The prosecutor has to bring so much that no sensible person believes in chance any more. If they can't, that doesn't mean "innocent for certain". It means: "Not proved."
:::

### A "stupid" question: why 5 percent of all things?
Because Fisher once found it practical. It isn't a law of nature. For a green button 5 percent is fine. For a new medicine you'd want to be stricter. Set the line according to what a mistake costs.

## Check yourself
::: ask What is a p-value?
How often you'd see a result at least this extreme if in truth there were no effect.
:::
::: ask p = 0.4. Have you proved that there's no difference?
No. You only couldn't show one. Perhaps there was too little data.
:::
::: ask Which test for average waiting times in two groups?
A t-test for two independent groups, best the version for unequal spreads.
:::
::: ask Interview: how do you run an A/B test properly?
One question, one measure, decided beforehand. The number of visitors worked out from the smallest effect that matters. Split at random, wait until the end, then judge: is it significant, and is it large enough to matter?
:::
::: try Toss a coin 20 times and write down your theory: is it fair? Calculate how rare your result would be with a fair one.
Shuffle or simulate. No formula needed. If you can do this, you've understood every test.
:::

::: remember
If it were only chance, how surprising would this be? Draw the line beforehand. Not proved doesn't mean disproved. And small and certain is still small.
:::
