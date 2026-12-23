# Getting Data: APIs and Web Pages
part: Data from outside
> requests, JSON from a server, reading a page with Beautiful Soup, and what you may and may not take.
---
## The waiter and the kitchen
You're sitting in a restaurant. You don't go into the kitchen yourself. There's a waiter: you say what you want, *from the menu*, he brings it. An **API** is such a waiter for data. The menu is the documentation.

And if a restaurant has no waiter? Then you could look through the window at the plates, and write down what's on them. That's **web scraping**. Sometimes it's allowed, sometimes rude, sometimes forbidden. We'll come to that.

## Asking the waiter
```python
import requests

answer = requests.get(
    "https://api.open-meteo.com/v1/forecast",
    params={"latitude": 22.72, "longitude": 75.86, "daily": "temperature_2m_max", "timezone": "Asia/Kolkata"},
    timeout=10,
)
answer.raise_for_status()
data = answer.json()
weather = pd.DataFrame(data["daily"])
```

Real weather for Indore, free, without an account. Five things in it are worth looking at:

1. `params` builds the address for you. No gluing with `?` and `&`.
2. `timeout=10`. Without it, your program waits *for ever*, if the server's asleep.
3. `raise_for_status()`: a 404 becomes a loud error, not a quiet nothing.
4. `.json()` makes dictionaries and lists out of it.
5. And the rest is pandas.

What comes back looks about like this, and this is how it becomes a table:

```run
data = {"daily": {"time": ["2026-05-01", "2026-05-02", "2026-05-03"], "temperature_2m_max": [39.4, 40.1, 41.0]}}

weather = pd.DataFrame(data["daily"]).rename(columns={"time": "day", "temperature_2m_max": "max"})
weather["day"] = pd.to_datetime(weather["day"])
weather["hot"] = weather["max"] >= 40
weather
```

## The numbers at the top
| Status | Means | You |
|---|---|---|
| 200 | Here you are | Carry on |
| 401, 403 | Who are you? You may not | Check the key |
| 404 | We don't have that | Check the address |
| 429 | Too fast! | Wait, then slower |
| 500 | The kitchen's on fire | Try again later |

## Several pages, politely
A lot of data comes in pages. Ask until nothing comes any more, and take a breath in between:

```python
import time

rows, page = [], 1
while True:
    r = requests.get(URL, params={"page": page}, timeout=10)
    r.raise_for_status()
    new = r.json()["results"]
    if not new:
        break
    rows += new
    page += 1
    time.sleep(1)
```

And **save the raw answer** before you do anything with it. Then you can make ten mistakes while cleaning without asking the server ten more times.

A key belongs in an environment variable: `os.environ["WEATHER_KEY"]`. Not in the notebook. You *will* show that notebook to somebody.

## Looking through the window
A web page is HTML, a tree of elements. Beautiful Soup climbs around in it:

```run away
from bs4 import BeautifulSoup

page = """
<ul class="courses">
  <li><h3>Python</h3><span class="price">₹1,500</span></li>
  <li><h3>SQL</h3><span class="price">₹900</span></li>
  <li><h3>React</h3></li>
</ul>"""

soup = BeautifulSoup(page, "html.parser")
rows = []
for li in soup.select("ul.courses > li"):
    price = li.select_one(".price")
    rows.append({"course": li.h3.get_text(strip=True), "price": price.get_text(strip=True) if price else None})

courses = pd.DataFrame(rows)
courses["price"] = pd.to_numeric(courses["price"].str.replace(r"[₹,]", "", regex=True))
print(courses)
```

`select` takes the same selectors as [CSS](/notes/css). And React has no price here: whoever doesn't check for that gets a crash at line 3,000.

If there are real tables on the page, it's even shorter: `pd.read_html(url)` gives a list of all tables.

And if there's *nothing* in the HTML? Then JavaScript only fills the page in the browser. Look in F12 under *Network*. Often there's an API behind it that brings you the data ready made.

## May I do that?
Before you fetch anything:

1. **Is there an API or a download?** Then take that. Always.
2. **What do the terms of use say?** And `website.com/robots.txt`?
3. **Is it about people?** Names, addresses, profiles: leave it. "It was public" doesn't make it yours.
4. **Slowly.** One question per second at most. Somebody pays for this server.
5. **Texts and pictures belong to somebody.** Looking at them isn't publishing them.

::: class
You may look into a shop window. You may even write down the prices. But you don't stand there a thousand times a minute, and you don't photograph the customers.
:::

::: mistake
Fetching everything again with every run of the notebook. Fetch once, save as a file, and from then on read the file. You're faster, and the server doesn't throw you out.
:::

### A "stupid" question: why does it work in the browser, but not with requests?
The browser brings along cookies, runs JavaScript, and says who it is. Some sites want exactly that, and turn programs away. That's their right. If somebody closes the door, you don't climb through the window.

## Check yourself
::: ask Why timeout?
Without it, a program can hang for ever if the server doesn't answer.
:::
::: ask What does status 429 mean, and what do you do?
Too many requests. Wait, then ask more slowly.
:::
::: ask The HTML contains no data, but the page shows it. Where's it from?
JavaScript loads it afterwards. In the Network tab you can find the request.
:::
::: ask Interview: how do you get data from an API reliably?
With a timeout, status check, retries with growing pauses, paging, and keys from the environment. I save the raw answers so that I can repeat every further step.
:::
::: try Fetch the maximum temperature of the last 30 days for your town, and draw a line.
Open-Meteo has everything in its documentation. Reading it is half the exercise.
:::

::: remember
First look for the waiter. Timeout, status, save raw. And what's visible isn't automatically yours.
:::
