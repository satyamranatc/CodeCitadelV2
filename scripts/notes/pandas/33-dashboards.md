# Dashboards: Streamlit and Dash
part: The analyst's day
> From a notebook to a page with buttons that your boss can use alone.
---
## "Could you quickly..."
Monday: "Could you quickly do that for February too?" Tuesday: "And only for chai?" Wednesday: "And without weekends?"

You're a good analyst, and you spend your days turning small knobs for others. Give them the knobs.

A **dashboard** is your notebook with knobs, for people who don't know what a notebook is.

## Streamlit: a page from top to bottom
```bash
pip install streamlit
streamlit run cafe.py
```

```python
# cafe.py
import pandas as pd
import plotly.express as px
import streamlit as st

st.set_page_config(page_title="The café", layout="wide")

@st.cache_data
def load():
    return pd.read_parquet("year.parquet")

year = load()

st.title("How is the café doing?")

items = st.multiselect("Items", sorted(year["item"].unique()), default=["Masala Chai", "Cold Coffee"])
months = st.slider("Months", 1, 12, (1, 12))

view = year[year["item"].isin(items) & year["day"].dt.month.between(*months)]
if view.empty:
    st.info("Nothing in this selection. Choose at least one item.")
    st.stop()

a, b, c = st.columns(3)
a.metric("Money", f"₹{view['total'].sum():,}")
b.metric("Orders", f"{len(view):,}")
c.metric("Typical wait", f"{view['wait'].median():.1f} min")

per_month = view.groupby([view["day"].dt.month, "item"])["total"].sum().reset_index()
st.plotly_chart(px.line(per_month, x="day", y="total", color="item", labels={"day": "Month", "total": "₹"}))
st.dataframe(view.head(100))
```

Save it, run it, and there's a page in your browser. No HTML, no JavaScript.

## The one thing you have to understand
@art flow
{"items":[["Somebody moves the slider","That's all they do"],["The WHOLE file runs again","From line 1 to the end"],["st.slider(…) now gives the new value","So everything below it is new"],["The page shows the result","Usually in less than a second"]],"back":"and again with every touch"}
Streamlit has no events. It simply starts afresh each time.
@end

That's why `@st.cache_data` is so important. Without it, the file would be loaded anew at *every* touch. With it, only once.

And if something should be *remembered* between two runs, such as a shopping basket or a counter: `st.session_state`.

## Dash
**Dash** is by the makers of Plotly and works differently: you first describe the page, then you write *which* part reacts to *which* knob.

```python
from dash import Dash, Input, Output, callback, dcc, html
import pandas as pd
import plotly.express as px

year = pd.read_parquet("year.parquet")
app = Dash()
app.layout = html.Main([
    html.H1("How is the café doing?"),
    dcc.Dropdown(sorted(year["item"].unique()), "Masala Chai", id="item"),
    dcc.Graph(id="chart"),
])

@callback(Output("chart", "figure"), Input("item", "value"))
def draw(item):
    d = year[year["item"] == item].groupby("day", as_index=False)["total"].sum()
    return px.bar(d, x="day", y="total")

if __name__ == "__main__":
    app.run(debug=True)
```

| | Streamlit | Dash | Power BI |
|---|---|---|---|
| Finished in | An hour | A day | An hour, without code |
| Works like | A script that starts again | Knobs with wires | Clicking together |
| Freedom in the layout | Medium | Large | Medium |
| Good for | Quick tools, prototypes | Larger apps with many parts | Companies with Microsoft |

If your boss uses Power BI already, don't be proud: take that. [DAX](/notes/power-bi-dax) you can learn here too.

## What makes a dashboard good?
Before you draw a chart: *who* looks at it, *when*, and *what do they do differently afterwards?* If nobody does anything differently, it's wallpaper.

1. On top the answer: three or four large numbers, each with a comparison. "₹94,000" says nothing. "₹94,000, 12 percent more than in April" does.
2. Then *one* chart that explains why.
3. Details below, for those who want to check.
4. Few knobs. Each one is a question the reader has to answer.
5. When was the data last updated? Write it there.

## Putting it online
Streamlit has a free place for it, the Community Cloud: push to GitHub, connect, done. **But careful:** what's online there can be seen by others. Real customer data doesn't go there. For that you need a server with a login.

::: mistake
Twelve charts on one page, "so that everything's there". Then nobody looks at any of them. In a car there are four displays, although it measures four hundred things.
:::

::: class
A good dashboard is like the fuel gauge. One look, one decision: stop at the pump, or drive on. Nobody wants to know how the float in the tank is doing.
:::

### A "stupid" question: is a dashboard always better than a report?
No. A dashboard is for questions that come *again*. For a question that comes once, write one page with one chart and one sentence. That will be read.

## Check yourself
::: ask What happens in Streamlit when somebody moves a slider?
The whole script runs again from the top, with the new value.
:::
::: ask What does @st.cache_data do?
It keeps the result of a function so that it isn't calculated or loaded anew with every run.
:::
::: ask What do you clear up before you build a dashboard?
Who uses it, when, and which decision depends on it.
:::
::: ask Interview: Streamlit or Dash?
Streamlit for quick internal tools, because it's only a script. Dash when many parts depend on one another and layout and speed have to be controlled exactly.
:::
::: try Build the café page, and give it to somebody without saying anything. Watch. Be silent.
Where do they click first? What do they look for in vain? It's the most honest feedback there is.
:::

::: remember
Give them the knobs. The whole script, every time, so cache. And without a decision, it's wallpaper.
:::
