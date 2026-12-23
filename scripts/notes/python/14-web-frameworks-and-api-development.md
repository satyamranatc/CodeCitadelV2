# Building APIs with FastAPI
> What an API is, and how to make one that checks its own data and writes its own documentation.
---
## What an API is
You open a food app. The app on your phone doesn't know the menu. It asks a server somewhere, and the server answers with data. The door through which programs ask each other is an **API**.

::: class
You're at a table in a restaurant. You don't walk into the kitchen. You tell the waiter, and the waiter brings the food. The API is the waiter. There's a menu of what you can ask for, and you never see how the kitchen works.
:::

@art flow
{"items":[["The app sends a request","GET /students/1"],["FastAPI finds the right function","And checks the 1 is really a number"],["Your function runs","Perhaps it asks the database"],["The answer goes back as JSON","{\"id\": 1, \"name\": \"Asha\"}"]]}
One request, one answer. The server forgets you until the next one.
@end

| Method | Means | Example |
|---|---|---|
| `GET` | Give me something | Read a student |
| `POST` | Make something new | Add a student |
| `PUT`, `PATCH` | Change it | Correct the city |
| `DELETE` | Remove it | Remove a student |

### Flask, Django or FastAPI?
| | Good at | Choose it when |
|---|---|---|
| **FastAPI** | APIs, checking data, speed | A React or phone app needs a backend |
| **Flask** | Being small and simple | You want few rules |
| **Django** | Everything included: admin, login, database | You are building a whole website |

## Your first API
```bash
python3 -m pip install "fastapi[standard]"
```

Save this as `main.py`:

```python
from fastapi import FastAPI

app = FastAPI()

@app.get("/")
def home():
    return {"message": "Namaste"}
```

Start it:

```bash
fastapi dev main.py
```

Open `http://127.0.0.1:8000` and you see `{"message":"Namaste"}`. You returned a dictionary, and FastAPI turned it into JSON. Now open `http://127.0.0.1:8000/docs`. You get a page where you can try every address, and you didn't write a line of it.

## Values in the address
```python
students = {1: "Asha", 2: "Ravi", 3: "Meera"}

@app.get("/students/{student_id}")
def one_student(student_id: int):
    return {"id": student_id, "name": students[student_id]}

@app.get("/students")
def all_students(search: str = "", limit: int = 10):
    found = [name for name in students.values() if search.lower() in name.lower()]
    return found[:limit]
```

- `/students/2`: the 2 is a **path parameter**. It says **which** one.
- `/students?search=as&limit=5`: after the `?` come **query parameters**. They say **how** you want the list.

The type hints do real work here. Ask for `/students/abc` and your function never runs. FastAPI answers for you, with code 422:

```text
{"detail": [{"type": "int_parsing", "loc": ["path", "student_id"], "msg": "Input should be a valid integer, unable to parse string as an integer", "input": "abc"}]}
```

### When something isn't there
```python
from fastapi import HTTPException

@app.get("/students/{student_id}")
def one_student(student_id: int):
    if student_id not in students:
        raise HTTPException(status_code=404, detail="No student with that number")
    return {"id": student_id, "name": students[student_id]}
```

| Code | Means |
|---|---|
| 200, 201 | All good, and made something new |
| 400, 422 | Your request is wrong |
| 401, 403 | I don't know you, and you're not allowed |
| 404 | Not here |
| 500 | My mistake. The server broke |

::: mistake
Answering every problem with 200 and `{"error": "not found"}`. The app believes everything went well. Use the right code.
:::

## Pydantic: the guard at the door
Never trust what arrives from outside. Describe what you expect as a class, and **Pydantic** checks it.

```python
from pydantic import BaseModel, Field

class NewStudent(BaseModel):
    name: str = Field(min_length=2, max_length=50)
    age: int = Field(ge=10, le=100)
    city: str = "Indore"

@app.post("/students", status_code=201)
def add_student(student: NewStudent):
    new_id = max(students, default=0) + 1
    students[new_id] = student.name
    return {"id": new_id, **student.model_dump()}
```

Because the parameter is a Pydantic class, FastAPI reads it from the **body** of the request. `ge` means "greater than or equal", and `le` means "less than or equal". Send an age of 5, and the reply says which field is wrong and why. Your function only ever sees good data.

You can also say what goes **out**, so that a password never leaves by accident:

```python
class PublicStudent(BaseModel):
    id: int
    name: str

@app.get("/me", response_model=PublicStudent)
def me():
    return {"id": 1, "name": "Asha", "password_hash": "..."}
```

Only `id` and `name` are sent.

## Dependencies: things many routes need
Ten routes need a database connection. Five need to know who's signed in. Don't repeat it. Say what you need, and FastAPI brings it.

```python
from fastapi import Depends, Header

def current_user(authorization: str = Header(default="")):
    if authorization != "Bearer let-me-in":
        raise HTTPException(status_code=401, detail="Please sign in")
    return "Asha"

@app.get("/profile")
def profile(user: str = Depends(current_user)):
    return {"user": user}
```

`current_user` runs first. If it refuses, `profile` never runs. In a real app you'd check a proper token here. The idea stays the same.

::: class
In a cinema, the person checking tickets stands at one door. Not every row of seats has its own.
:::

### async or not?
```python
@app.get("/slow")
async def slow():
    await asyncio.sleep(1)
    return "done"
```

Write `async def` when you `await` something inside. With ordinary blocking code, such as `sqlite3` or `requests`, write a plain `def`. FastAPI runs those in a thread, so they don't hold up the others.

### Letting your React app in
A browser stops a page at one address from reading another address, unless that server allows it. This rule is called **CORS**.

```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)
```

Name your own site here. `"*"` as the origin lets everyone in.

## Practice
::: try Add a route that deletes a student, and answers 404 if there's no such student.
```python
@app.delete("/students/{student_id}", status_code=204)
def delete_student(student_id: int):
    if student_id not in students:
        raise HTTPException(status_code=404, detail="No student with that number")
    del students[student_id]
```
204 means "done, and I have nothing to say".
:::
::: try Write a Pydantic class for an order: an item name, a quantity from 1 to 20, and an optional note.
```python
class Order(BaseModel):
    item: str = Field(min_length=1)
    quantity: int = Field(ge=1, le=20)
    note: str | None = None
```
:::
::: ask What is the difference between a path parameter and a query parameter?
A path parameter is part of the address and says which thing: `/students/5`. A query parameter comes after `?`, is often optional, and says how to filter or sort: `/students?city=Indore`.
:::

### A "stupid" question: can't I simply put the password into the code? It's only my project!
Until you push it to GitHub. There, programs look for keys day and night, and they often find them within minutes. Keep it in an environment variable from the first day, then it's a habit.

