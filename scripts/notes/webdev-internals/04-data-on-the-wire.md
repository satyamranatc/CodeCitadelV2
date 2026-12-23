# Data on the Wire: JSON and Friends
part: APIs from the Inside
> Objects can't travel. Only bytes can. How your data is turned into text, sent, and rebuilt on the other side, and the small traps on the way.
---
## You can't post a dictionary
Inside your program, a student is an **object**: something with fields, living in memory. You can't send memory to another computer. It's like trying to post a sofa through a letterbox.

So you take it apart, write it down as text, send the text, and the other side builds a new sofa from the description. Taking apart is called **serializing**. Building again is **deserializing** (or *parsing*).

@art flow
{"items":[["Object in Python","{'name': 'Asha', 'marks': [72, 91]}"],["Serialize","json.dumps: object becomes text"],["Text on the wire","{\"name\": \"Asha\", \"marks\": [72, 91]}"],["Parse","JSON.parse: text becomes object"],["Object in JavaScript","{ name: 'Asha', marks: [72, 91] }"]]}
Python on one side, JavaScript on the other. JSON is what both understand.
@end

## JSON: the language everyone reads
**JSON** (JavaScript Object Notation) won because it's simple: it has only six kinds of values.

| JSON | Example | Python | JavaScript |
|---|---|---|---|
| object | `{"a": 1}` | dict | object |
| array | `[1, 2]` | list | array |
| string | `"Asha"` | str | string |
| number | `91.5` | int / float | number |
| true / false | `true` | True / False | true / false |
| null | `null` | None | null |

That's it. No dates, no money type, no functions, no comments. Everything else has to be squeezed into these six.

```run
import json

student = {"name": "Asha", "marks": [72, 91], "passed": True, "photo": None}
text = json.dumps(student)
print(text, "<- this is just a string,", type(text).__name__)
back = json.loads(text)
print(back == student, "<- rebuilt, the same")
print(len(text.encode("utf-8")), "bytes on the wire")
```

## Five traps everyone falls into
### 1. Dates have no type
JSON has no date. So people send strings, and every team picks a different format: `18/12/2026`, `12-18-2026`, `1797509128`. Pick one for the whole project: **ISO 8601**, in UTC.

```run
import json
from datetime import datetime, timezone

paid = datetime(2026, 12, 18, 9, 30, tzinfo=timezone.utc)
try:
    json.dumps({"paidAt": paid})
except TypeError as e:
    print("Error:", e)
print(json.dumps({"paidAt": paid.isoformat()}))
```

### 2. Big numbers silently change
JavaScript stores every number as a 64-bit float. Whole numbers are only exact up to 9,007,199,254,740,991. Twitter's ids are bigger, which is why their API sends ids as **strings** too.

```run
big = 9007199254740993
as_js_sees_it = int(float(big))        # what a JavaScript number does to it
print(big, "->", as_js_sees_it, "| same?", big == as_js_sees_it)
```

One digit changed, with no error. Send large ids and money in paise as strings, or keep them under that limit.

### 3. Money in decimals
`0.1 + 0.2` is `0.30000000000000004`. Never send ₹19.99 as a float you'll calculate with. Send **1999** (paise, a whole number), and format it only for display.

### 4. Missing, null and empty aren't the same
`{"phone": null}`, `{"phone": ""}` and `{}` mean three different things: "we know there's none", "it's empty text", "we didn't say". With PATCH it matters a lot: does a missing field mean "don't change" or "delete it"? Decide, and write it down.

### 5. Text that isn't English
`Asha` is 4 bytes. `आशा` is 9. Emoji are 4 bytes each. JSON is sent as **UTF-8**, and anything that cuts text by bytes instead of characters can break a word in half.

```run
for name in ["Asha", "आशा", "😀"]:
    print(f"{name}: characters {len(name)}, bytes {len(name.encode('utf-8'))}")
```

## Content-Type: the label on the box
The receiver can't guess what the bytes are. The `Content-Type` header tells it:

| Content-Type | What's inside | Typical use |
|---|---|---|
| `application/json` | JSON text | Almost every API |
| `application/x-www-form-urlencoded` | `name=Asha&age=17` | Old HTML forms |
| `multipart/form-data` | Several parts, files included | Uploading a photo with a form |
| `text/html` | A web page | Pages, and error pages by mistake |
| `image/png`, `application/pdf` | Raw bytes | Downloads |

Here's what a simple form really sends, so you recognise it:

```run
from urllib.parse import urlencode, parse_qs
body = urlencode({"name": "Asha Verma", "city": "Indore", "skills": "python&sql"})
print(body)
print(parse_qs(body))
```

The space became `+` and the `&` inside a value became `%26`, so it doesn't break the format. That's **URL encoding**.

## How big is the answer?
Every byte travels, and on a slow phone every byte costs. Two habits keep answers small:

1. **Send only what's needed.** A list page doesn't need each product's 2,000-word description.
2. **Let the server compress.** Servers send `Content-Encoding: gzip` (or `br`), and the browser unpacks it by itself. JSON shrinks a lot, because it repeats the same keys again and again.

```run
import json, gzip
products = [{"id": i, "name": f"Product {i}", "price": 100 + i, "inStock": True, "category": "rain"} for i in range(500)]
raw = json.dumps(products).encode()
print(f"{len(raw):,} bytes as JSON")
print(f"{len(gzip.compress(raw)):,} bytes after gzip")
```

::: mistake
Trusting what arrives. A JSON body is text that **anybody** can write, with Postman or curl. "The frontend always sends a number" means nothing. Check every field on the server: type, length, range. Libraries such as Zod (JavaScript) or Pydantic (Python) make it one line per field.
:::

## Other formats you'll meet
JSON isn't the only way to write data down:

| Format | Looks like | Where |
|---|---|---|
| **XML** | `<student><name>Asha</name></student>` | Old bank and government APIs, SOAP |
| **Protocol Buffers** | Binary, not readable | gRPC, between Google's services |
| **CSV** | `Asha,72,91` | Exports and reports |
| **YAML** | `name: Asha` | Config files, not usually APIs |

Chapter 6 compares JSON with Protocol Buffers when we meet gRPC.

### A "stupid" question: why did my date turn into a word?
JSON knows only text, numbers, true and false, nothing, lists and objects. No dates! So it goes on the journey as text, and at the other end *you* have to make a date of it again.

## Check yourself
::: ask Your API returns the price as 19.99 and the frontend adds up a cart. What could go wrong, and what's better?
Floating point errors: 0.1 + 0.2 isn't 0.3. Send whole paise (1999) and only format as ₹19.99 when showing it.
:::
::: ask Why does a Twitter-style API send ids as strings?
The ids are larger than 2 to the power of 53, so a JavaScript number would quietly change the last digits. A string keeps them exact.
:::
::: ask You upload a profile photo together with a name. Which Content-Type?
multipart/form-data. It carries several parts in one request, including binary files.
:::
::: ask What's the difference between {"phone": null} and {}?
The first says "there is no phone" explicitly. The second says nothing about the phone. In a PATCH, one could mean "remove it" and the other "leave it alone".
:::
::: ask Interview: what is serialization, and why is it needed?
Turning an object in memory into a sequence of bytes (like JSON text) so that it can be stored or sent over a network. The receiver deserializes it to build its own object. Memory can't be shared between machines, so this is always needed.
:::
::: try In your browser console, type `JSON.stringify({ date: new Date(), big: 9007199254740993 })`.
The date becomes an ISO string, and the big number comes out wrong at the end. Both traps in one line.
:::

::: remember
Objects can't travel, so they're written down as text. JSON has six types: dates, money and big ids need care. Label it with Content-Type, and check it on the server.
:::
