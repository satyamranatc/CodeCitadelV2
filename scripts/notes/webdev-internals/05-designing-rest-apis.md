# REST: Designing an API People Enjoy
part: APIs from the Inside
> Nouns in the address, verbs in the method, honest status codes. The handful of rules behind every good REST API, and the mistakes behind every bad one.
---
## A filing cabinet, not a phone call
There are two ways to design a menu. One is a list of **actions**: `/getStudent`, `/createStudent`, `/deleteStudentNow`, `/studentUpdateMarks2`. Every new need gets a new name, and after a year nobody can find anything.

The other is a filing cabinet. Each drawer holds one **kind of thing**: students, classes, results. And there are only a few things you can do to any drawer: look, add, change, remove. That second way is **REST**.

**REST** (Representational State Transfer) isn't a library or a protocol. It's a style, a set of habits for using HTTP the way it was meant to be used. Its core idea fits on one line:

> **Things in the address, actions in the method.**

@art compare
{"left":{"title":"Action style","sub":"A new name for everything","points":["POST /getStudents","POST /createStudent","GET /deleteStudent?id=7","POST /updateStudentMarks"]},"right":{"title":"REST","sub":"One drawer, a few verbs","points":["GET /students","POST /students","DELETE /students/7","PATCH /students/7"]}}
Same features. The right side can be guessed by someone who has never seen it.
@end

## Resources: the drawers
A **resource** is any thing your app has a name for: a student, an order, a class. Each gets an address:

| Address | Means |
|---|---|
| `/students` | The whole drawer: all students (a **collection**) |
| `/students/7` | One file in it: student number 7 |
| `/classes/12/students` | The students **of** class 12 |
| `/students/7/results` | The results **of** student 7 |

Three habits make addresses easy:

1. **Nouns, not verbs.** `/students`, never `/getStudents`. The method is already the verb.
2. **Plural.** `/students/7`, not `/student/7`. The drawer is plural, and so is the collection.
3. **Nest at most once.** `/classes/12/students` is clear. `/schools/1/classes/12/students/7/results/3` is a maze. Use `/results/3` instead.

## The five verbs on every drawer
| | `/students` (the drawer) | `/students/7` (one file) |
|---|---|---|
| **GET** | List them | Show this one |
| **POST** | Add a new one → 201 | (not used) |
| **PUT** | (rarely) | Replace this one |
| **PATCH** | (rarely) | Change some fields |
| **DELETE** | (dangerous, rarely) | Remove this one → 204 |

Let's build exactly this table as a tiny program. A real framework does the same, with nicer syntax:

```run
import re

students = {1: {"name": "Asha", "class": 10}, 2: {"name": "Ravi", "class": 9}}
next_id = 3

def handle(method, path, body=None):
    global next_id
    if path == "/students":
        if method == "GET":  return 200, list(students.values())
        if method == "POST":
            if not body or "name" not in body: return 400, {"error": "name is required"}
            students[next_id] = body; next_id += 1
            return 201, {"id": next_id - 1, **body}
    m = re.fullmatch(r"/students/(\d+)", path)
    if m:
        sid = int(m.group(1))
        if sid not in students: return 404, {"error": f"No student {sid}"}
        if method == "GET":    return 200, students[sid]
        if method == "PATCH":  students[sid].update(body); return 200, students[sid]
        if method == "DELETE": del students[sid]; return 204, None
    return 405 if m or path == "/students" else 404, {"error": "Not on the menu"}

print(handle("GET", "/students"))
print(handle("POST", "/students", {"name": "Meera", "class": 10}))
print(handle("POST", "/students", {"class": 10}))
print(handle("PATCH", "/students/2", {"class": 10}))
print(handle("DELETE", "/students/1"))
print(handle("GET", "/students/1"))
print(handle("PUT", "/students"))
```

Look at the last line: **405 Method Not Allowed**. The drawer exists, but you can't PUT on it. That's different from 404, where the drawer doesn't exist at all.

## Filtering, sorting and pages: the query
A collection can be huge. You don't want all 40,000 students at once. The query string asks for a slice:

```text
GET /students?class=10&sort=-marks&page=2&limit=20
```

| Wish | Common way |
|---|---|
| Filter | `?class=10&city=Indore` |
| Sort | `?sort=marks` (up), `?sort=-marks` (down) |
| Pages | `?page=2&limit=20`, or `?after=last-id` |
| Fields | `?fields=name,class` |

```run
students = [{"id": i, "name": n, "class": c, "marks": m} for i, (n, c, m) in enumerate(
    [("Asha", 10, 91), ("Ravi", 9, 65), ("Meera", 10, 78), ("Arjun", 10, 88), ("Sana", 9, 95), ("Dev", 10, 59)], 1)]

def list_students(query):
    rows = [s for s in students if "class" not in query or s["class"] == int(query["class"])]
    key = query.get("sort", "id")
    rows.sort(key=lambda s: s[key.lstrip("-")], reverse=key.startswith("-"))
    limit, page = int(query.get("limit", 2)), int(query.get("page", 1))
    return {"data": rows[(page - 1) * limit: page * limit], "total": len(rows), "page": page}

print(list_students({"class": "10", "sort": "-marks", "page": "1"}))
print(list_students({"class": "10", "sort": "-marks", "page": "2"}))
```

Notice the answer isn't just a list. It's wrapped with `total` and `page`, so the app can draw "Page 2 of 2". Always send that.

### Two ways to make pages
**Page numbers** (`?page=3`) are easy, but if a new student is added while you scroll, everyone moves one place and you see someone twice. **Cursors** (`?after=1042`, "everything after the last one I saw") don't have this problem, and stay fast on huge tables. Feeds like Instagram use cursors.

## Errors people can act on
A bad error: `500 {"error": "Something went wrong"}`. The developer using your API can do nothing with it.

A good error says **what**, **where** and **what to do**, in the same shape every time:

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Some fields are not valid.",
    "fields": { "email": "Enter a full email address, like asha@gmail.com." }
  }
}
```

And with the right status: 400 or 422 for this one. A program reads the `code`, a person reads the `message`, the form shows the `fields` next to the right boxes.

## Versions: changing the menu without breaking anyone
One day you must change the shape: `name` becomes `firstName` and `lastName`. Thousands of phones still run the old app. If you just change it, they all break.

| Change | Safe? |
|---|---|
| Add a new field | Yes. Old apps ignore it |
| Add a new endpoint | Yes |
| Rename or remove a field | **No** |
| Change a field's type | **No** |
| Make an optional field required | **No** |

For the unsafe ones you publish a new version, and keep the old one alive for a while: `/v1/students` and `/v2/students`. Breaking changes are rare in good APIs because people plan the shape carefully at the start.

::: mistake
`GET /api/deleteNote?id=7`. Three mistakes in one line: a verb in the address, a change done with GET, and... browsers, crawlers and link previews call GET links by themselves. Someone shares the link on WhatsApp, the preview bot opens it, and the note is gone. Changes always need POST, PATCH or DELETE.
:::

## Write it down: the contract
An API nobody can read is an API nobody can use. The common way to describe one is **OpenAPI** (also called Swagger): a file that lists every endpoint, its fields and its answers. From that file, tools draw docs, generate client code and even test your server.

```yaml
/students/{id}:
  get:
    summary: One student
    responses:
      "200": { description: The student }
      "404": { description: No such student }
```

### A "stupid" question: is it wrong if I name it /getStudents?
It works. But `GET` already says "get". Next you'll have `/getStudentsNew` and `/getAllStudents2`, and nobody knows which one's true. Drawers instead of verbs, and it stays tidy.

## Check yourself
::: ask Design the addresses for attendance: list a class's attendance, mark one student present today.
GET /classes/12/attendance?date=2026-12-18 to list. POST /classes/12/attendance with {"studentId": 7, "date": "2026-12-18", "present": true} to mark. Or PUT /classes/12/attendance/2026-12-18/students/7 if marking twice should be safe.
:::
::: ask What's the difference between 404 and 405?
404: the address doesn't exist. 405: the address exists, but not with this method.
:::
::: ask Why do page numbers sometimes show the same item twice?
New items were added before your page while you scrolled, so everything shifted by one. Cursor pagination ("after id 1042") avoids it.
:::
::: ask You want to rename the field name to fullName. How do you avoid breaking old apps?
Add fullName and keep sending name for a while, or publish a /v2. Tell users, watch who still uses the old one, then remove it.
:::
::: ask Interview: what makes an API RESTful?
Resources with addresses (nouns), standard HTTP methods for actions, correct status codes, statelessness (each request carries everything needed), and representations like JSON. Good ones also add consistent errors, pagination and versioning.
:::
::: try Design the API for a library: books, members, loans. Write 8 endpoints with method, path and success status.
For example GET /books, GET /books/12, POST /members, POST /loans (201), PATCH /loans/5 to return a book, GET /members/3/loans, DELETE /books/12 (204), GET /books?author=Premchand.
:::

::: remember
Things in the address, actions in the method, honest numbers in the status. Lists come in pages, errors come in one shape, and the menu only grows: it never breaks.
:::
