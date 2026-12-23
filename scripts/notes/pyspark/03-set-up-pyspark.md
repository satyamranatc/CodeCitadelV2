# Installing PySpark and Your First Program
part: The idea
> Three ways to begin, from "nothing to install" to your own laptop, and the errors everyone meets on day one.
---
You've bought a pressure cooker. In the shop it whistled at once. At home you first look for the rubber ring. Installing is always the least pretty part. So let's take the way with the fewest rings.

## The quickest way: a notebook in the browser
You don't have to install anything to learn PySpark.

| Where | What you do | Good to know |
|---|---|---|
| **Google Colab** | Open a new notebook. Type `!pip install pyspark` if it's missing | Free. Files disappear when you close it |
| **Databricks Free Edition** | Sign up, make a notebook | Free, with a daily limit. This is what many companies use |
| **Your laptop** | The steps below | Works without internet |

Start with Colab today. You can install it on your laptop on a rainy Sunday.

## On your own laptop
Spark 4.3 needs two things first: **Python 3.11** or newer, and **Java 17, 21 or 25**. Java? Yes. The engine under the bonnet runs on it, even if you never write a line of Java.

1. Look at what you have.

```bash
python3 --version
java -version
```

2. Install Java if it's missing. On a Mac: `brew install openjdk@21`. On Ubuntu: `sudo apt install openjdk-21-jdk`. On Windows: download *Temurin 21* from `adoptium.net` and tick "Set JAVA_HOME".
3. Make a folder with its own Python, and install PySpark into it.

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install pyspark
```

On Windows the second line is `.venv\Scripts\activate`. The download is about 450 MB, because the whole of Spark comes with it. Make a cup of tea.

::: class
PySpark is a remote control. Java is the electricity in the wall. You only ever hold the remote, but without electricity nothing happens.
:::

## The first program
Save this as `hello.py`, and run it with `python hello.py`.

```run lone
from pyspark.sql import SparkSession

spark = (
    SparkSession.builder
    .appName("hello")
    .master("local[4]")
    .getOrCreate()
)

data = [("Asha", 82), ("Ravi", 67), ("Meera", 91)]
marks = spark.createDataFrame(data, ["name", "marks"])

marks.filter(marks.marks > 70).show()
spark.stop()
```

Line by line:

@art lines
{"title":"SparkSession","rows":[["SparkSession","The front door. Every program has exactly one"],[".appName(\"hello\")","A name, so you find it again in the Spark UI"],[".master(\"local[4]\")","Use four cores of this computer. local[*] takes all of them"],[".getOrCreate()","Is there one already? Take it. Otherwise make one"],["createDataFrame","Turns a Python list into a Spark table"],["show()","The action. Only now does something happen"],["spark.stop()","Lights off, door locked"]]}
You'll write these lines so often that your fingers learn them.
@end

::: mistake
Leaving `.master("local[4]")` in a program that goes to a cluster. Then it uses one machine out of fifty, and nobody understands why it's slow. In the cloud, leave that line out. The cluster knows by itself who the boss is.
:::

## The Spark UI
While your program runs, open `http://localhost:4040`. You see every job, every stage, and how long each took. When the program ends, the page is gone too. In a small script you can add `input("Enter to finish")` before `spark.stop()`, so you have time to look around.

## Errors of the first day
| What you see | What it means | What helps |
|---|---|---|
| `JAVA_GATEWAY_EXITED` | Spark can't find Java, or it's too old | Install Java 21 and set `JAVA_HOME` |
| `PYTHON_VERSION_MISMATCH` | The driver and the workers use two different Pythons | Set `PYSPARK_PYTHON` to the Python of your `.venv` |
| `NameError: name 'spark' is not defined` | There's no session yet | Make the SparkSession first |
| Many lines with `WARN` | Spark likes to talk | Usually harmless. Look for `ERROR` |

The second one happens when you have several Pythons on one computer. This cures it:

```bash
export PYSPARK_PYTHON=$(which python)
```

## Pocket card
| Task | Command |
|---|---|
| Install | `pip install pyspark` |
| Which version? | `spark.version` |
| Run a file | `python hello.py` |
| Run it the way a cluster does | `spark-submit hello.py` |
| Try something quickly | `pyspark`, which gives you a prompt with `spark` ready |

### A "stupid" question: why does it need Java if I write Python?
Spark itself is written in Scala and runs on Java's engine. Your Python only passes on your wishes. No Java, no engine. That's why it's the first error everybody sees.

## Check yourself
::: ask Why does PySpark need Java?
Spark's engine runs on the Java machine (JVM). Your Python only tells it what to do.
:::
::: ask What does local[*] mean?
Run everything on this computer and use all its cores.
:::
::: ask Interview: what is a SparkSession?
The entry point of a Spark program. With it you read data, make DataFrames, run SQL and change settings. `getOrCreate()` returns the running one if there is one.
:::
::: try Change the program: five students, and show only those under 70.
Add two more pairs to the list and write `marks.filter(marks.marks < 70)`. Then try `local[1]`. Is it slower? With five rows you won't notice, and now you know why.
:::

::: remember
Java underneath, `pip install pyspark` on top, one `SparkSession` as the front door.
:::
