# Methods and Status Codes
part: HTTP and HTTPS
> What do you want to do, and how did it go? Five verbs and three-digit numbers that every web developer should be able to say in their sleep.
---
At the library: "May I *see* this book?" "I'd like to *add* one." "This one has a mistake, please *correct* it." "This one can *go*." One and the same book, four quite different wishes. And the librarian nods, or says why not.

## HTTP Methods: GET, POST, PUT, PATCH, DELETE
The **method** is the verb. The path says *what*, the method says *what to do with it*.

| Method | Means | Example | Body? |
|---|---|---|---|
| **GET** | give me | `GET /notes/7` | no |
| **POST** | make a new one | `POST /notes` | yes |
| **PUT** | replace it completely | `PUT /notes/7` | yes |
| **PATCH** | change a part | `PATCH /notes/7` | yes |
| **DELETE** | take it away | `DELETE /notes/7` | usually no |

::: class
A notice board. GET: read a note. POST: pin up a new one. PUT: take it down and hang up another one in the same place. PATCH: correct a word with a pen. DELETE: tear it off.
:::

### PUT or PATCH?
@art compare
{"left":{"title":"PUT","sub":"You send the whole thing","points":["{ title, text, tags }","What you leave out is gone","Replace"]},"right":{"title":"PATCH","sub":"You send the change","points":["{ title }","The rest stays as it was","Repair"]}}
If only the title changes, PATCH is the safer choice.
@end

### Two words that interviewers love
- **Safe:** changes nothing. GET is safe. You can load it a hundred times.
- **Idempotent:** doing it twice has the same effect as doing it once. GET, PUT and DELETE are. **POST isn't.**

Why does that matter? Because networks fail. If no answer comes, was the request lost, or only the answer?

@art wire
{"actors":[["App","phone"],["Shop","server"]],"steps":[[0,1,"POST /orders","The customer taps on Pay."],[1,1,"order 1 is saved","It worked!"],[1,0,"201 Created","But the answer never arrives. The app only sees: no reply.","lost"],[0,1,"POST /orders, again","So it tries once more. It can't know better."],[1,1,"order 2 is saved","Now the customer has bought two pairs of shoes."]]}
Repeating a POST is dangerous. Repeating a PUT isn't.
@end

Payment services solve this with an **idempotency key**: the app sends a random number with each order. If the same number comes twice, the server returns the first result instead of booking again.

## HTTP Status Codes
Each answer begins with a number. The first digit tells you almost everything:

@art family
{"items":[["2xx","It worked","Here you are","200 · 201 · 204"],["3xx","Somewhere else","Go there, or use what you have","301 · 302 · 304 · 308"],["4xx","Your mistake","The request isn't right","400 · 401 · 403 · 404 · 429"],["5xx","Our mistake","The server has stumbled","500 · 502 · 503 · 504"]]}
4 means: change your request. 5 means: look into the server's log.
@end

| Code | Name | In plain words |
|---|---|---|
| **200** | OK | here it is |
| **201** | Created | I made it, the address is in `Location` |
| **204** | No Content | done, nothing to show |
| **301 / 308** | Moved | it lives somewhere else for ever |
| **302 / 307** | Found | only for now somewhere else |
| **304** | Not Modified | your copy is still good |
| **400** | Bad Request | I can't make sense of it |
| **401** | Unauthorized | I don't know who you are |
| **403** | Forbidden | I know who you are, and the answer is no |
| **404** | Not Found | there's nothing here |
| **409** | Conflict | it clashes with what's there |
| **422** | Unprocessable | readable, but the content isn't valid |
| **429** | Too Many Requests | slowly, please |
| **500** | Server Error | our program crashed |
| **502** | Bad Gateway | the app behind Nginx gave nonsense, or isn't running |
| **503** | Unavailable | overloaded, or closed for repairs |
| **504** | Gateway Timeout | the app behind it took too long |

### 301 or 302? Careful
Browsers remember a **301** for a long time. If you send people to the wrong place with it, they'll keep going there, even after you've corrected it. While testing, use 302 or 307.

308 and 307 are the strict brothers: the method stays the same. With 301 and 302, browsers turn a POST into a GET.

::: mistake
Always answering with 200, and putting `{ "error": "not found" }` in the body. Then `fetch`, the cache, the monitoring and every other tool believe that everything is fine. The number is there for machines, and the text for people.
:::

And the other way round, in the frontend: `fetch` does **not** throw an error for a 404 or a 500.

```js
const res = await fetch("/api/notes/99");
if (!res.ok) throw new Error(`The server said ${res.status}`);
const note = await res.json();
```

### What idempotent looks like
The line breaks, and the app sends the same request twice. For which methods is that a problem?

```run
def post(orders, item): orders.append(item)
def put(profile, name): profile["name"] = name
def delete(orders, item):
    if item in orders: orders.remove(item)

orders, profile = [], {}
for _ in range(2): post(orders, "pizza")
for _ in range(2): put(profile, "Asha")
print("POST twice:  ", orders)
print("PUT twice:   ", profile)
shop = ["pizza", "tea"]
for _ in range(2): delete(shop, "pizza")
print("DELETE twice:", shop)
```

Two pizzas. That's why payment services want an **idempotency key** with each POST: a number that you make up, so that they recognise the second one as the same.

### A "stupid" question: 404 or 500, who's to blame?
Begins with 4: something was wrong with the question. Begins with 5: something's broken at the server. Remember it like this: *4, main galat. 5, server galat.*

## Check yourself
::: ask A student opens the page of a teacher. They're signed in. 401 or 403?
403. We know who they are, but they aren't allowed to. 401 would be right if they weren't signed in.
:::
::: ask Is DELETE idempotent, although the second time a 404 may come?
Yes. It's about the effect on the server: after one or two calls the note is gone either way. The answer may be different.
:::
::: ask PUT or PATCH: only the phone number changes.
PATCH, as you send only the part that changes. PUT replaces the whole thing.
:::
::: ask 301 or 302: the shop is closed for one day and shows another page.
302, since it's only for now. Browsers and Google remember a 301 for a long time.
:::
::: ask Which code for "too many attempts, wait a minute"?
429, with the header `Retry-After`.
:::
::: ask Interview: what does 200 with `{"error": "not found"}` do wrong?
Every program that looks at the status thinks it went well: the browser, the cache, the monitoring. Use 404.
:::
::: try Which code do you return: a form without an e-mail, a username that's already taken, a crashed database?
400 or 422, then 409, then 500 (or 503, if you know that it's only for a short time).
:::

::: remember
The method is the verb, the status is the result. 2 good, 3 elsewhere, 4 you, 5 us. And never repeat a POST blindly.
:::
