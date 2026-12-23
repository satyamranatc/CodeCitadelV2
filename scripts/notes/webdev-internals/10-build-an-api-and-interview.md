# Build an API From Nothing, and the Interview
part: APIs from the Inside
> Put the whole part together: a real JSON API with Python's standard library only, called with real HTTP. Then a checklist and the questions interviewers ask.
---
## No framework, just the pieces
Express, FastAPI and Spring hide the machinery. Once, it's worth building it all with your own hands. You'll see that every chapter of this part is just a few lines of code.

Python's standard library has a small HTTP server. Here's a complete API: a list of notes you can read and add to, with JSON, status codes, validation, and a router. It starts the server in the background, calls it with real HTTP requests, and prints what comes back:

```python
import json, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import Request, urlopen
from urllib.error import HTTPError

notes = [{"id": 1, "text": "Learn HTTP"}]

class API(BaseHTTPRequestHandler):
    def send(self, status, data=None):                     # plate it: status, headers, JSON body
        body = b"" if data is None else json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):                                      # the router, for GET
        if self.path == "/notes": return self.send(200, notes)
        if self.path.startswith("/notes/") and self.path[7:].isdigit():
            found = [n for n in notes if n["id"] == int(self.path[7:])]
            return self.send(200, found[0]) if found else self.send(404, {"error": "No such note"})
        self.send(404, {"error": "Not on the menu"})

    def do_POST(self):                                     # the router, for POST
        if self.path != "/notes": return self.send(404, {"error": "Not on the menu"})
        if self.headers.get("Content-Type") != "application/json":
            return self.send(415, {"error": "Send JSON"})
        try:
            data = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        except ValueError:
            return self.send(400, {"error": "That isn't valid JSON"})
        text = data.get("text") if isinstance(data, dict) else None
        if not isinstance(text, str) or not text.strip():   # never trust the client
            return self.send(422, {"error": "text must be a non-empty string"})
        note = {"id": len(notes) + 1, "text": text.strip()[:200]}
        notes.append(note)
        self.send(201, note)

    def log_message(self, *args): pass                     # keep the output quiet

server = ThreadingHTTPServer(("127.0.0.1", 0), API)       # port 0: any free port
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}"

def call(method, path, body=None, ctype="application/json"):
    data = None if body is None else (body if isinstance(body, bytes) else json.dumps(body).encode())
    req = Request(base + path, data=data, method=method, headers={"Content-Type": ctype} if data else {})
    try:
        with urlopen(req, timeout=5) as r: status, raw, kind = r.status, r.read(), r.headers.get_content_type()
    except HTTPError as e: status, raw, kind = e.code, e.read(), e.headers.get_content_type()
    return status, json.loads(raw) if kind == "application/json" else f"not JSON, but {kind}"

print(call("GET", "/notes"))
print(call("POST", "/notes", {"text": "  Learn REST  "}))
print(call("GET", "/notes/2"))
print(call("GET", "/notes/9"))
print(call("POST", "/notes", {"text": ""}))
print(call("POST", "/notes", b"{oops", ctype="application/json"))
print(call("POST", "/notes", b"text=hi", ctype="application/x-www-form-urlencoded"))
print(call("DELETE", "/notes/1"))
server.shutdown()
```

This one opens a real network port, so it runs on your own computer (save it as `api.py`, then `python api.py`), not in the box on this page. This is exactly what it printed on ours:

```text
(200, [{'id': 1, 'text': 'Learn HTTP'}])
(201, {'id': 2, 'text': 'Learn REST'})
(200, {'id': 2, 'text': 'Learn REST'})
(404, {'error': 'No such note'})
(422, {'error': 'text must be a non-empty string'})
(400, {'error': "That isn't valid JSON"})
(415, {'error': 'Send JSON'})
(501, 'not JSON, but text/html')
```

Look at the last line. We never wrote a DELETE, so Python's server answered **501 Not Implemented** by itself, as an HTML page. That's why `call` looks at `Content-Type` before parsing: blindly calling `json.loads` on it would crash, the same `Unexpected token '<'` you met in chapter 2. Every other line is something from this part:

| Line | Chapter |
|---|---|
| `send()`: status, Content-Type, Content-Length, body | 3, 4 |
| `do_GET`, `do_POST` and the `if self.path` checks: a router | 2, 5 |
| `/notes` and `/notes/2`, 200, 201, 404 | 5 |
| 415 for the wrong Content-Type, 400 for broken JSON | 4 |
| 422 and the `strip()[:200]`: never trust the client | 4 |
| `timeout=5` in `urlopen` | 9 |

**Make it better yourself:** add `DELETE /notes/<id>` with 204. Add a token check that answers 401. Add an `ETag` and answer 304. Add a rate limit with the bucket from chapter 9. Each is 5 to 10 lines.

## The checklist for any API you build
| Area | Ask yourself |
|---|---|
| **Addresses** | Nouns, plural, at most one level of nesting? |
| **Methods** | GET never changes anything? |
| **Status codes** | 201 on create, 4xx for the client's mistakes, 5xx only for mine? |
| **Input** | Every field checked on the server: type, length, range? |
| **Errors** | Same shape everywhere, with a message a person can act on? |
| **Lists** | Paginated, with a total? |
| **Auth** | Who is it (401), may they (403), checked in middleware? |
| **Secrets** | No keys in the frontend, no passwords in URLs, HTTPS only? |
| **Failures** | Timeouts set, retries only where safe, idempotency for money? |
| **Limits** | A rate limit, and a maximum body size? |
| **Docs** | Could a stranger use it from the docs alone? |

### A "stupid" question: if nobody builds like this, why should I?
Because afterwards you'll look at Express and see what it *does* instead of what it's called. You don't have to grow your own wheat for ever. But once, it makes you respect bread.

## Interview questions
Say your answer aloud before you open each one.

::: ask What is an API? Explain it to a non-programmer.
A menu and a waiter between two programs. One program asks from a fixed list of things it may ask for, in a fixed way, and gets a predictable answer, without knowing how the other program works inside.
:::
::: ask Walk me through what happens when the frontend calls fetch("/api/users").
URL parsed, DNS lookup (often cached), TCP and TLS handshakes (or a reused connection), HTTP request sent. On the server: proxy or load balancer, router, middleware for auth, the handler queries the database, the result is serialized to JSON and sent with a status. The browser parses it with res.json().
:::
::: ask What's the difference between PUT, PATCH and POST?
POST creates something new, not idempotent. PUT replaces a whole resource at a known address, idempotent. PATCH changes some fields of it.
:::
::: ask What do 401, 403, 404, 409, 422, 429, 500, 502 mean?
Not signed in; signed in but not allowed; doesn't exist; conflicts with existing data; valid shape but invalid values; too many requests; the server crashed; the proxy couldn't get a good answer from the app.
:::
::: ask What does stateless mean, and why is it useful?
Each request carries everything needed to handle it, and the server keeps nothing between requests. Any server in a group can handle any request, so you can add servers freely.
:::
::: ask REST vs GraphQL vs gRPC: when would you use each?
REST for most public and app APIs: simple and cacheable. GraphQL when many clients need different slices of connected data in one trip. gRPC for fast, strictly typed service-to-service calls inside a system.
:::
::: ask How would you design pagination, and what's the problem with page numbers?
Return a slice plus metadata (total, next). Offset pages shift when new rows are added, causing duplicates or misses, and get slow deep in big tables. Cursor pagination ("after this id") avoids both.
:::
::: ask Session or JWT for a college project's login?
A session in an HttpOnly cookie: simple, safe and easy to revoke. A JWT shines when many separate services must check identity without a shared store.
:::
::: ask How do you make a payment API safe against retries?
Idempotency keys: the client sends a unique key per action, the server stores the result per key and returns the stored result for repeats instead of charging again.
:::
::: ask How do you know a webhook really came from Razorpay?
Verify its signature: compute an HMAC of the raw body with the shared secret and compare it to the signature header, using a constant-time comparison. Also handle duplicates by event id.
:::
::: ask Your API is slow. How do you find out why?
Measure first. Network tab timing: is it the connection or waiting for the server? On the server, log how long each part takes. Usually it's the database: look for missing indexes and N+1 queries. Then cache what can be cached.
:::

## Where to go from here
@art years
{"items":[["Day 1","Chapters 1 to 3","Read ten API calls of a site you like in the Network tab"],["Day 2","Chapters 4 to 6","Design the REST API of a library on paper"],["Day 3","Chapters 7 to 9","Add a timeout, a retry and an idempotency key to your own project"],["Day 4","This chapter","Build the server above, then add DELETE, a token and a rate limit"]]}
Then read the Networking notes for what's under all of this.
@end

::: remember
Every API is the same few pieces: an address, a verb, some notes, a body and an honest number. Once you've built one from nothing, no framework can surprise you.
:::
