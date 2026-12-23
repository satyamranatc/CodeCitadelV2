# Your Notebook and the Road of Data
part: The idea
> Jupyter, the nine steps from a messy file to a decision, and which library does which step.
---
## Thirty thousand rows on a Monday
A shop owner puts a USB stick on your table. "Thirty thousand sales. Am I making a profit or not? I need to know by Friday."

You open the file. "Indore", "indore ", "INDORE". An amount of ₹-400. Dates, half of them in American. And you think: I know `for` loops. *Where do I begin?*

Most courses teach you ten libraries now. But the owner didn't ask about libraries. He asked a question. So first the road, and then the vehicles.

## The road
@art stairs
{"items":[["Collect","Where does the data come from? File, database, website"],["Load","Onto the table"],["Inspect","What do I have here, really?"],["Clean","Make it honest"],["Transform","Into the shape the question needs"],["Analyse","Count, compare, test"],["Visualise","So that others see it too"],["Report","One sentence, one chart, one suggestion"],["Automate","So that next Monday it does it by itself"]]}
Nine steps. In each project you walk along them, and often one step back.
@end

People believe that the analysis is the work. In truth, most of the time goes into steps 3 and 4. Whoever skips them gets answers that look beautiful and are wrong.

## Which vehicle for which stretch?
| Step | Tools | In these notes |
|---|---|---|
| Collect | `requests`, `sqlite3`, Beautiful Soup | Data from outside |
| Load, inspect, clean, transform | **pandas**, on top of **NumPy** | NumPy, Pandas |
| Analyse | pandas, SciPy, statsmodels | Statistics |
| Visualise | **Matplotlib**, Seaborn, Plotly | Charts |
| Report | Excel, Streamlit | Handing over, dashboards |
| Too large | Polars, DuckDB, PySpark | Modern tools |
| Predict | scikit-learn | First machine learning |

Do you need all of them? No. With the bold ones and a notebook, you can do nine out of ten jobs. The others you fetch when a stretch of road asks for them.

## The notebook
In a normal program you write everything, run everything, and see the end. With data that's like cooking without tasting. You want to *look* after every step.

That's what **Jupyter** is for. A page of small boxes, called cells. Write, press Shift with Enter, and the answer is right below it. And everything you've made stays on the table for the next cell.

| Where | Good to know |
|---|---|
| **Google Colab** | In the browser, free, nothing to install. Begin here |
| **VS Code** | Install the Python and Jupyter extensions, create a file `sales.ipynb` |
| **JupyterLab** | `pip install jupyterlab`, then `jupyter lab` |

Five keys are enough. Press Esc first, then:

| Key | Does |
|---|---|
| Shift + Enter | Run, and on to the next |
| `a`, `b` | New cell above, below |
| `m`, `y` | Make it text, make it code |
| `d` `d` | Delete |
| `z` | Bring it back |

Text cells are written in **Markdown**: `# Title`, `**bold**`, `- point`. Write above each question, *in words*, what you want to know. In three weeks you'll thank yourself.

## The trap in every notebook
Look at these two cells. What does the second one print if you run it twice?

```run
price = 100
print(price)
```

```run more
price = price * 0.9
print(price)
```

The first time 90. The second time 81. And 72.9 after that. The notebook doesn't remember what *stands* there, but what you *ran*, and in which order. That's how results come about that nobody can ever repeat.

The cure costs ten seconds: before you show anything to anybody, **Restart and Run All**. If it still works then, it's true.

## Two tricks that save time
```run
sales.head(3)
```

A name on the last line is enough, no `print`. And with a question mark, `sales.merge?`, the notebook shows you the help. If you want to know how long something takes, write `%timeit` in front of it.

::: class
A detective doesn't begin with "It was the gardener". He walks through the house, touches nothing, and writes down what he sees. The theory comes in the evening. Whoever has it in the morning only sees what fits.
:::

::: mistake
Fifty cells called `df`, `df2`, `df_new`, `df_new_final`. Give them names that say what's in them: `raw`, `clean`, `per_month`. And never change `raw`. It's your way back.
:::

### A "stupid" question: isn't Excel enough?
Often it is! For 200 rows and one question, take [Excel](/notes/excel), it's quicker. When the same thing comes again every month, when there are a million rows, or when somebody asks "How did you get that?", you'll be glad of the notebook. In it stands every step.

## Check yourself
::: ask Name the nine steps from the file to the decision.
Collect, load, inspect, clean, transform, analyse, visualise, report, automate.
:::
::: ask Why can a notebook show results that can't be repeated?
Cells can be run in any order and several times. What counts is what was run, not what stands there. "Restart and Run All" uncovers it.
:::
::: ask Which libraries do you learn first?
pandas, with NumPy below it and Matplotlib beside it. In a Jupyter notebook.
:::
::: ask Interview: a client gives you a file. What do you do first?
I ask which decision depends on it. Then I look before I calculate: size, types, gaps, repeats, impossible values. And I keep the raw data untouched.
:::
::: try Write down a question about your own life that data could answer. Then: which nine steps?
"In which week do I spend the most?" is a wonderful first one. Your bank gives you the file.
:::

::: remember
First the question, then the road, then the vehicle. Most of the work is looking and cleaning. And always: Restart and Run All.
:::
