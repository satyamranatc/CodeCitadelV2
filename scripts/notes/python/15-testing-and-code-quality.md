# Testing Your Code
> Letting the computer check your program after every change, so you can improve it without fear.
---
## Why write tests
You add a discount to your billing code. It works. Did you break the old part? You could try every case by hand, after every change, for ever. Or you could write the checks **once** and run them in a second.

```run
def bill(price, quantity, discount=0):
    return price * quantity * (1 - discount / 100)

assert bill(100, 2) == 200
assert bill(100, 2, 10) == 180
print("All good")
```

`assert` says: "this must be true". If it is, nothing happens. If it isn't, the program stops:

```run fails
def bill(price, quantity):
    return price + quantity

assert bill(100, 2) == 200, "two items of 100 should cost 200"
```

That's the whole idea of testing. The rest is comfort.

## pytest
```bash
python3 -m pip install pytest
```

Keep tests in their own files. The names matter: files start with `test_`, and so do the functions. That's how pytest finds them.

```python
# billing.py
def bill(price, quantity, discount=0):
    if quantity < 0:
        raise ValueError("Quantity can't be negative")
    return price * quantity * (1 - discount / 100)
```

```python
# test_billing.py
import pytest
from billing import bill

def test_simple_bill():
    assert bill(100, 2) == 200

def test_discount():
    assert bill(100, 2, discount=10) == 180

def test_negative_quantity_is_refused():
    with pytest.raises(ValueError):
        bill(100, -1)
```

```text
$ pytest -q
...                                                          [100%]
3 passed in 0.01s
```

Every dot is a test that passed. When one fails, pytest shows both values, so you can see what went wrong without adding a single `print`.

### A good test has three parts
@art flow
{"items":[["Arrange","Get things ready: a basket with two items"],["Act","Do the one thing you are testing: ask for the total"],["Assert","Check the answer: it should be 200"]]}
One test checks one idea. Its name says which.
@end

What should you test? The normal case, the edges (zero, one, empty, the very largest), and the mistakes people make.

::: mistake
Testing only the case you know works. Bugs live at the edges. An empty list, a zero, a name with a space at the end.
:::

## One test, many cases
```python
import pytest
from billing import bill

@pytest.mark.parametrize("price, quantity, discount, expected", [
    (100, 1, 0, 100),
    (100, 0, 0, 0),
    (50, 4, 50, 100),
    (99, 1, 100, 0),
])
def test_bill(price, quantity, discount, expected):
    assert bill(price, quantity, discount) == expected
```

Four rows, four tests. Adding a case is adding a line.

### Fixtures: the same start every time
Several tests need the same basket. A **fixture** prepares it. Ask for it by name.

```python
import pytest

@pytest.fixture
def basket():
    return {"chai": 15, "poha": 30}

def test_total(basket):
    assert sum(basket.values()) == 45

def test_adding(basket):
    basket["samosa"] = 20
    assert len(basket) == 3
```

Each test gets a **fresh** basket. The samosa from the second test never reaches the first. Pytest also has some ready: `tmp_path` gives you an empty folder to write files in.

## Mocks: a stand-in for the real thing
Your function sends an SMS. You don't want to send fifty messages each time you test. Use a stand-in that only remembers what it was asked to do:

```run
from unittest.mock import Mock

def remind(student, send):
    if student["due"] > 0:
        send(student["phone"], f"₹{student['due']} is due")

send = Mock()
remind({"phone": "98765", "due": 500}, send)
send.assert_called_once_with("98765", "₹500 is due")

send = Mock()
remind({"phone": "91234", "due": 0}, send)
send.assert_not_called()
print("Both checks passed")
```

::: class
In a film, a stunt double jumps off the building instead of the hero. A mock is the double. It stands where the real thing would be, and nobody gets hurt.
:::

When the function fetches something by itself, `patch` swaps it for the length of the test:

```python
from unittest.mock import patch

def test_weather():
    with patch("app.requests.get") as fake:
        fake.return_value.json.return_value = {"temp": 31}
        assert app.temperature("Indore") == 31
```

Patch the name where it's **used** (`app.requests.get`), not where it was made. That's where most people lose an hour.

::: mistake
Mocking so much that the test only tests the mocks. Replace what's slow, costs money or leaves your computer. Use the real thing for everything else.
:::

## How much is tested?
```bash
python3 -m pip install pytest-cov
pytest --cov=billing --cov-report=term-missing
```

**Coverage** shows which lines never ran during your tests. 80% is a good number to aim for. But 100% doesn't mean there are no bugs. A line can run and still give the wrong answer.

## Tools that tidy for you
| Tool | Job |
|---|---|
| `black` | Arranges your code in one standard style. No more arguments |
| `isort` | Sorts the imports |
| `flake8` | Points out unused names and likely mistakes |
| `ruff` | Does the work of all three, very fast |
| `mypy` | Checks the type hints |

```bash
python3 -m pip install ruff
ruff check . --fix
ruff format .
```

For a new project, start with `ruff`. Learn the other names, because older projects and interviewers use them.

## Finding a bug
1. **Make it happen again.** A bug you can repeat is half solved.
2. **Read the last line of the error**, and then the line number above it.
3. **Look at the real values.** `print(f"{total=}")`, or write `breakpoint()` and the program pauses there for you.
4. **Change one thing**, and run it again.
5. **Write a test for it**, so it never comes back.

## Practice
::: try Write checks for a function that says whether a year is a leap year.
1900 is the edge that catches people. It can be divided by 4, but it isn't a leap year.
```run
def is_leap(year):
    return year % 4 == 0 and (year % 100 != 0 or year % 400 == 0)

for year, expected in [(2024, True), (2025, False), (1900, False), (2000, True)]:
    assert is_leap(year) == expected, year
print("All four passed")
```
:::
::: ask What is the difference between a unit test and an integration test?
A unit test checks one small piece alone, such as one function. An integration test checks that pieces work together, such as your code with a real database. Have many of the first and a few of the second.
:::
::: ask What is TDD?
Test-driven development. You write a failing test first, then just enough code to make it pass, and then you tidy up. Red, green, refactor.
:::

### A "stupid" question: who tests the tests?
You do, once: break the code on purpose and see whether the test turns red. A test that has never been red might be sleeping. *Chowkidaar bhi so sakta hai.*

