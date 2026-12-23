# Plotly
part: Charts
> Charts you can touch: hover, zoom, choose, and when a still picture is better.
---
## The menu behind glass
At one restaurant the menu hangs outside behind glass. You can read it. At another they put it in your hand, and you leaf through it.

Matplotlib and Seaborn draw pictures behind glass. **Plotly** puts the chart into the reader's hands: move the mouse over it and see the number, drag a box to zoom in, click on a name and it's gone.

```python
import plotly.express as px

per_day = year.groupby("day", as_index=False)["total"].sum()
fig = px.line(per_day, x="day", y="total", title="Money per day")
fig.show()
```

In the notebook you now see a line. Go along it with the mouse: "14 Aug 2025, 640". *That's* what it's for. Nobody has to ask you "What was that spike there?" any more.

`plotly.express`, always shortened to `px`, speaks nearly the same language as Seaborn:

| Seaborn | Plotly Express |
|---|---|
| `data=table` | The table comes first |
| `hue="item"` | `color="item"` |
| `col="item"` | `facet_col="item"` |
| `sns.histplot` | `px.histogram` |
| `sns.boxplot` | `px.box` |
| `sns.scatterplot` | `px.scatter` |
| `sns.heatmap` | `px.imshow` |

## What does the small box say?
The box at the mouse is called **hover**. By default the column names are in it. You can do better:

```python
fig = px.scatter(
    year, x="wait", y="rating", color="item",
    hover_data={"day": "|%d %b", "temp": ":.0f"},
    labels={"wait": "Minutes waited", "rating": "Stars"},
)
fig.update_traces(marker_size=9, marker_opacity=0.6)
fig.show()
```

## Changing something afterwards
A figure has two halves: **traces** are the data that was drawn, **layout** is everything round it.

```python
fig.update_layout(title="Whoever waits gives fewer stars", template="plotly_white", hovermode="closest")
fig.update_xaxes(range=[0, 20])
```

`template="plotly_white"` takes away the grey-blue background. Nearly always the first line you'll want.

## Giving it to others
```python
fig.write_html("waiting.html", include_plotlyjs="cdn")
```

*One* file. Anybody can open it in a browser, without Python. And it can still be touched. For a printed report you need a picture after all: `fig.write_image("waiting.png")`, with the extra package `kaleido`.

For several charts with filters on one page there's **Dash**, by the same people, or Streamlit. Both come in the chapter on dashboards.

## Three libraries side by side
| | Matplotlib | Seaborn | Plotly |
|---|---|---|---|
| Good for | Full control | Quick statistical views | Touching, exploring |
| Result | A picture | A picture | A small web page |
| Print, PDF, a paper | Very good | Very good | Only with a detour |
| On a website | As an image | As an image | At home there |
| Lines for a good chart | 10 | 3 | 3 |
| 100,000 points | Fine | Fine | Gets heavy, use `render_mode="webgl"` |

**Rule of thumb:** Seaborn while you're searching. Matplotlib when it's printed. Plotly when *others* are to search.

::: mistake
Hiding the message in the hover. "You only have to move the mouse there, then you see it!" Nobody does. What's important stands in the title and can be seen without touching anything. Hover is for the *second* question.
:::

::: class
In a museum there are things behind glass and things to touch. If everything can be touched, nobody knows what's important. If nothing can, the children get bored.
:::

### A "stupid" question: is an interactive chart always better?
No. If you want to say *one* thing, a still picture says it more clearly. You give people a toy when you want them to discover something for themselves.

## Check yourself
::: ask What's hue called in Plotly Express?
`color`.
:::
::: ask How do you send somebody a chart they can touch, without Python?
`fig.write_html("chart.html")`, and they open it in the browser.
:::
::: ask What's the difference between traces and layout?
Traces are the data drawn, layout is title, axes, legend and background.
:::
::: ask Interview: when Plotly, and when Matplotlib?
Plotly when people should explore by themselves, in a notebook or on a page. Matplotlib when the result is a fixed picture for a report or print and every detail has to be right.
:::
::: try Build the chart "money per day" and add `fig.update_xaxes(rangeslider_visible=True)`.
Then find the weakest week, only with the mouse. What was the weather like?
:::

::: remember
Behind glass or in the hand? The message goes in the title, the detail in the hover. And `px` speaks nearly like Seaborn.
:::
