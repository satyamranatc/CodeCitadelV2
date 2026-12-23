# Seaborn
part: Charts
> Statistical charts in one line: which one to use when, and how it works together with Matplotlib.
---
## The tailor and the shop
Matplotlib is a tailor. You can have everything: every stitch, every button. But you also have to *say* it, stitch by stitch.

Seaborn is a good clothes shop. You say "Something for a wedding, in blue", and it fits nearly always. And if the sleeve is too long? Then you take it to the tailor. Because under every Seaborn chart there's a Matplotlib chart.

```run away
#: Bars of average waiting time for each hour, made with one line, with small lines showing how sure each average is
import seaborn as sns

ax = sns.barplot(data=year, x="hour", y="wait", color="#4f46e5")
ax.set(title="After five it takes longer", xlabel="Hour", ylabel="Minutes waited")
plt.show()
```

You only named the table and two columns. Seaborn grouped it, took the average, and even added thin lines: "The true average probably lies in here." With Matplotlib that would have been twelve lines.

## The words are always the same
```text
sns.<chart>(data=table, x="column", y="column", hue="column for colour")
```

`hue` is the magic word. One more column, as a colour:

```run away
#: Dots of temperature against waiting time for orders after four in the afternoon, coloured by cold coffee and masala chai
import seaborn as sns

evening = year[(year["hour"] >= 16) & year["item"].isin(["Cold Coffee", "Masala Chai"])]
ax = sns.scatterplot(data=evening, x="temp", y="wait", hue="item", alpha=0.6)
ax.set(title="Cold coffee is ordered on hot days", xlabel="Temperature in °C", ylabel="Minutes waited")
sns.move_legend(ax, "upper left", frameon=False, title=None)
plt.show()
```

## Which chart for which question?
| The question | Seaborn |
|---|---|
| How is it spread? | `histplot`, `kdeplot` |
| How do groups differ? | `boxplot`, `violinplot`, `stripplot` |
| How large, per group? | `barplot` (average), `countplot` (number) |
| Do two things go together? | `scatterplot`, `regplot` |
| How over time? | `lineplot` |
| Everything with everything? | `heatmap`, `pairplot` |

### How is it spread?
```run away
#: Two overlapping hills of waiting time: the one for the evening lies clearly to the right of the one for the rest of the day
import seaborn as sns

year["part"] = np.where(year["hour"].between(17, 18), "5 to 7 pm", "Rest of the day")
ax = sns.kdeplot(data=year, x="wait", hue="part", fill=True, common_norm=False, clip=(0, None))
ax.set(title="In the evening the whole hill moves", xlabel="Minutes waited", ylabel="")
ax.set_yticks([])
plt.show()
```

`kdeplot` is a histogram with the steps smoothed out. Good for comparing. `common_norm=False` makes both hills equally large, so that you compare the *shape* and not the number of guests.

### How do groups differ?
```run away
#: One box for each rating from 2 to 5. The higher the rating, the lower the box: happy guests waited less
import seaborn as sns

ax = sns.boxplot(data=year, x="rating", y="wait", color="#c7d2fe", fliersize=2)
ax.set(title="Whoever waits, gives fewer stars", xlabel="Stars", ylabel="Minutes waited")
plt.show()
```

### Everything with everything
```run away
#: A coloured table of how strongly numbers go together. Waiting and rating share a clearly red square, minus 0.64, so they pull against each other
import seaborn as sns

numbers = year[["temp", "hour", "quantity", "wait", "rating"]].corr()
ax = sns.heatmap(numbers, annot=True, fmt=".2f", cmap="coolwarm_r", center=0, vmin=-1, vmax=1, square=True)
ax.set_title("Waiting and stars pull in opposite directions")
plt.show()
```

`center=0` matters: white must mean "nothing". Without it, the colours invent something.

`sns.pairplot(table)` draws *all* pairs at once. A wonderful first look with four or five columns. With twenty, wallpaper.

## The same chart, once for each group
```run away
#: Three small charts side by side with bars per hour, one for each drink. All three have a hill in the morning and a higher one in the evening
import seaborn as sns

some = year[year["item"].isin(["Masala Chai", "Cold Coffee", "Filter Coffee"])]
g = sns.displot(data=some, x="hour", col="item", discrete=True, height=3, aspect=0.8, color="#4f46e5")
g.set_titles("{col_name}").set_axis_labels("Hour", "Orders")
plt.show()
```

`col="item"`, and there are three. They all have the same scales, so they can be compared honestly.

::: mistake
Forgetting that `barplot` shows the *average*. Somebody asks "How much money per item?", you draw `barplot(y="total")`, and what you see is the average order. For sums, group first, or say `estimator="sum"`.
:::

::: class
If you ask a photographer for a picture of the whole family, he puts the tall ones at the back by himself. You don't have to know about it. But you should look whether somebody's eyes are closed.
:::

### A "stupid" question: Matplotlib or Seaborn, which do I learn?
Matplotlib first, and just enough: `fig, ax`, titles, axes. Then Seaborn for the everyday. Then each evening you'll thank yourself for the first, when you want to move *one* label.

## Check yourself
::: ask What does hue do?
It colours by a further column and adds a legend.
:::
::: ask What does sns.barplot show if you say nothing else?
The average per group, with a line for the uncertainty.
:::
::: ask How do you change the title of a Seaborn chart?
It gives back the Matplotlib `ax`: `ax.set(title="…")`.
:::
::: ask Interview: when do you prefer a violin plot to a box plot?
When the shape matters, for example two hills. A box plot hides those. With few values I'd rather show the points themselves.
:::
::: try Draw "stars per item" in three ways: barplot, boxplot, countplot with hue. Which one tells the truth best?
Then show it to somebody without a title. What do they say it shows?
:::

::: remember
Data, x, y, hue. One line, but look at what it calculated by itself. And for the last sleeve, to the tailor.
:::
