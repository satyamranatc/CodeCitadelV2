# HTTP: The Language APIs Speak
part: APIs from the Inside
> A request is a short letter, and so is the answer. Learn to read both line by line: method, path, headers, body and status.
---
## A letter with a fixed shape
Every web API on earth, from a tiny college project to Google, speaks the same language: **HTTP**. And HTTP is just text with a fixed shape. Like a government form: the same boxes, in the same order, every time.

A request has four parts:

@art tokens
{"unit":"part","lines":[{"name":"A request","items":[["POST /orders HTTP/1.1","the wish: verb, address, version"],["Host: api.shop.in","notes about the letter: headers"],["(an empty line)","the border"],["{\"productId\": 7, \"qty\": 2}","the content: body"]]}]}
First line, headers, empty line, body. That's all of HTTP.
@end

And the answer has the same shape:

```text
HTTP/1.1 201 Created
Content-Type: application/json
Location: /orders/5021

{"id": 5021, "status": "placed", "total": 998}
```

A status line, headers, an empty line, a body. Learn this one shape and you can read any API conversation.

## The first line: verb, noun, version
`POST /orders HTTP/1.1` reads like a tiny sentence. **POST** is the verb: what to do. **/orders** is the noun: to what. The version says which edition of the language.

### The verbs
| Method | Means | Restaurant | Changes data? |
|---|---|---|---|
| **GET** | Give me | "Show me the menu" | No |
| **POST** | Make a new one | "One new order, please" | Yes |
| **PUT** | Replace this one completely | "Change my whole order to this" | Yes |
| **PATCH** | Change a part of it | "Same order, but less spicy" | Yes |
| **DELETE** | Remove it | "Cancel my order" | Yes |

Two ideas behind this table are asked in every interview:

- **Safe**: it doesn't change anything. GET is safe. You can call it a thousand times, and the shop looks the same.
- **Idempotent**: doing it twice has the same effect as doing it once. PUT and DELETE are idempotent. POST is not: two POSTs make two orders.

```run
orders, profile = [], {}

def post(item): orders.append(item)              # makes a new one each time
def put(name): profile["name"] = name            # sets it to exactly this
def delete(item):
    if item in orders: orders.remove(item)

for _ in range(2): post("pizza")                 # the network hiccups, the app sends it twice
for _ in range(2): put("Asha")
print("POST twice:  ", orders)
print("PUT twice:   ", profile)
orders = ["pizza", "tea"]
for _ in range(2): delete("pizza")
print("DELETE twice:", orders)
```

Two pizzas from one click. That's why a payment button must never be a plain POST that the app repeats by itself. Chapter 9 shows the fix.

### The noun: path and query
The **path** names *which thing*: `/products/7`. The **query**, after the `?`, adds wishes about *how*: `?sort=price&page=2`.

A simple rule: if leaving it out changes **which thing** you mean, put it in the path. If it only changes **how you see it** (sorted, filtered, which page), put it in the query.

## Headers: notes on the envelope
Headers are `Name: value` lines. They don't carry your data. They describe it, and they carry who you are. Five do most of the work:

| Header | Who sends it | It says |
|---|---|---|
| `Content-Type` | Whoever sends a body | "The body is JSON" (or a form, or a picture) |
| `Accept` | Client | "I'd like the answer as JSON" |
| `Authorization` | Client | "Here's my token, I'm Asha" |
| `Cache-Control` | Server | "You may keep this for 60 seconds" |
| `Location` | Server | "The new thing lives here" (after 201) |

Let's read a raw request like a server does. It really is just splitting text:

```run
raw = ("POST /orders HTTP/1.1\r\n"
       "Host: api.shop.in\r\n"
       "Content-Type: application/json\r\n"
       "Authorization: Bearer abc123\r\n"
       "Content-Length: 27\r\n"
       "\r\n"
       '{"productId": 7, "qty": 2}\n')

head, body = raw.split("\r\n\r\n", 1)          # the empty line is the border
first, *lines = head.split("\r\n")
method, path, version = first.split(" ")
headers = {k.lower(): v for k, v in (l.split(": ", 1) for l in lines)}

print("method:", method, "| path:", path)
print("headers:", headers)
print("body:", body.strip())
print("body length fits:", len(body) == int(headers["content-length"]))
```

Every framework, Express, Django, Spring, does exactly this for you before your code even starts. `req.method`, `req.headers`, `req.body` are these pieces.

::: mistake
Sending JSON without `Content-Type: application/json`. The server sees text of an unknown kind, `express.json()` leaves it alone, and `req.body` is empty. You'll swear you sent the data. You did, but without the label.
:::

## The body: the actual content
GET and DELETE usually have **no body**: everything is in the address. POST, PUT and PATCH carry the data in the body. Why not put everything in the address?

- Addresses are saved in browser history, server logs and analytics. Never put a password there.
- Addresses have length limits (a few thousand characters). Bodies can be megabytes.
- Bodies can hold structured data: lists, objects, files.

## The status: one number, the whole story
The answer starts with a three digit number. The **first digit** tells you who's responsible:

| | Means | Think |
|---|---|---|
| **2xx** | It worked | "Here you go" |
| **3xx** | Look elsewhere | "We moved, go there" |
| **4xx** | Your mistake, client | "I can't do that, you asked wrongly" |
| **5xx** | My mistake, server | "Sorry, something broke in my kitchen" |

The ones you'll use most:

| Code | When |
|---|---|
| **200** OK | It worked, here's the data |
| **201** Created | A POST made something new |
| **204** No Content | Done, nothing to send back (often a DELETE) |
| **304** Not Modified | Your saved copy is still fresh |
| **400** Bad Request | The data makes no sense: missing field, wrong type |
| **401** Unauthorized | I don't know who you are. Sign in |
| **403** Forbidden | I know who you are. Still no |
| **404** Not Found | No such thing |
| **409** Conflict | Clashes with what exists: email already taken |
| **422** Unprocessable | Well-formed, but invalid: age is -5 |
| **429** Too Many Requests | Slow down |
| **500** Internal Server Error | My code crashed |
| **502 / 504** | The proxy couldn't reach the app, or it was too slow |

```run
def who_is_wrong(code):
    return {2: "fine", 3: "look elsewhere", 4: "the client asked wrongly", 5: "the server broke"}[code // 100]

for code in [200, 201, 304, 401, 403, 404, 409, 429, 500, 502]:
    print(code, who_is_wrong(code))
```

::: class
Hand out 12 situation cards: "a student opens another student's report card", "the form has no email", "the database is down"... Teams hold up the status code. 401 vs 403 always starts a good argument.
:::

## Statelessness: the server forgets you
Here's the most surprising rule of HTTP: **every request stands alone.** The server doesn't remember your last one. For HTTP, your second click comes from a stranger.

So how do you stay signed in? You **bring your identity every time**: in a cookie or an `Authorization` header. It feels wasteful, but it's the reason HTTP scales: any of 50 servers can answer your next request, because none of them needs to remember you. Chapter 8 is about this.

### A "stupid" question: who invented these rules, and why does everybody keep to them?
A few people around Tim Berners-Lee, about 1990, so that physicists could share papers. People keep to them because everyone else does. A road works because all drive on the same side.

## Check yourself
::: ask What separates the headers from the body?
One empty line. Everything before it is about the message, everything after it is the message.
:::
::: ask Update only a student's phone number. PUT or PATCH?
PATCH: you send only the part that changes. PUT would replace the whole student with what you send.
:::
::: ask Is DELETE idempotent, even though the second call may return 404?
Yes. Idempotent is about the effect, not the answer. After one call or two, the thing is gone.
:::
::: ask A student is signed in and opens another student's marks. 401 or 403?
403. The server knows who they are (so not 401), but they aren't allowed.
:::
::: ask Why must a password never be in the query string?
URLs are stored in history, logs and analytics tools, and sent along to other sites in some headers. Passwords go in the body of a POST, over HTTPS.
:::
::: ask Interview: what does "HTTP is stateless" mean, and how do sessions still work?
The server treats each request on its own and remembers nothing between them. The client sends its identity with every request, in a cookie or a token, and the server looks it up or checks it each time.
:::
::: try In the Network tab, click any API call. Find: the method, the status, `Content-Type` of the response, and whether there was a request body (*Payload* tab).
Then right-click it, *Copy as cURL*, and paste it in a terminal. The same letter, sent without a browser.
:::

::: remember
A request is a verb, a noun, some notes and maybe a body. An answer is a number, some notes and maybe a body. The first digit tells you whose fault it is.
:::
