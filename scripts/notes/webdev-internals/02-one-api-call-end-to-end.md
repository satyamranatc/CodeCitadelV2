# One API Call, From Click to JSON
part: APIs from the Inside
> You write one line, fetch("/api/products"). Behind it are a dozen stops across the network and the server. Follow it all the way, and learn what breaks at each stop.
---
## One line, a long road
In your React app you write:

```js
const res = await fetch("https://api.shop.in/products?category=rain");
const products = await res.json();
```

Two lines, and 200 milliseconds later you have a list. It feels like magic. It isn't. It's a relay race with about twelve runners, and each one hands the baton to the next. If you know the runners, no error can scare you.

@art flow
{"items":[["1. Read the address","The browser takes the URL apart"],["2. Find the server","DNS turns api.shop.in into an IP address"],["3. Open a line","A TCP handshake with that address"],["4. Lock the line","TLS agrees on a secret key and checks the certificate"],["5. Send the order","An HTTP request, as text"],["6. Pass the door","A CDN, a load balancer or Nginx takes it first"],["7. Find the code","Your app's router finds the right function"],["8. Check the guest","Middleware: who are you, may you do this?"],["9. Cook","The handler asks the database"],["10. Plate it","The result is turned into JSON"],["11. Carry it back","The same line, the other way"],["12. Unpack","res.json() turns text into objects"]]}
Twelve stops. Each one can fail, and each failure has its own name.
@end

The first five happen in the **network**. The last seven happen **inside the server**. Let's walk through them.

## Part 1: getting there
### Stop 1: reading the address
The browser takes the URL apart. Every piece has a job:

```run
from urllib.parse import urlsplit, parse_qs

url = "https://api.shop.in:443/products?category=rain&page=2"
u = urlsplit(url)
print("scheme:", u.scheme, "  -> which protocol, and how to lock it")
print("host:  ", u.hostname, "  -> which machine (still a name)")
print("port:  ", u.port, "  -> which door on that machine")
print("path:  ", u.path, "  -> which dish on the menu")
print("query: ", parse_qs(u.query), "  -> extra wishes")
```

### Stop 2: from a name to a number
Machines are found by number, not by name. So the browser asks **DNS**: what's the IP address of `api.shop.in`? Usually the answer is already remembered from a minute ago, and this takes 0 ms. The first time, perhaps 20 to 50 ms.

If the name doesn't exist, you get `ENOTFOUND`, or in the browser `ERR_NAME_NOT_RESOLVED`. A typing mistake in the address looks exactly like this.

### Stops 3 and 4: opening and locking the line
Now the browser knocks on that IP address at port 443. **TCP** makes sure both sides can hear each other (one trip there and back). Then **TLS** agrees on a secret key, so nobody on the way can read along, and checks the certificate, so you know it's really `api.shop.in` (one more trip).

@art wire
{"actors":[["Browser","browser"],["api.shop.in","server"]],"steps":[[0,1,"SYN: can you hear me?","TCP, part one."],[1,0,"SYN-ACK: yes, and you?","TCP, part two."],[0,1,"ACK + TLS hello","The browser confirms, and starts the TLS greeting in the same breath."],[1,0,"Certificate + key share","The server proves who it is.","lock"],[0,1,"GET /products?category=rain","Only now does the real order go out, already locked.","lock"],[1,0,"200 OK + JSON","The answer.","lock"]]}
Two round trips of greeting before the first word of your order. Far away servers feel slow because of this.
@end

The good news: the line stays open. The next `fetch` to the same server skips all of this and starts at stop 5.

### Stop 5: the order itself
Now your request goes out. It's plain text, inside the locked line:

```text
GET /products?category=rain HTTP/1.1
Host: api.shop.in
Accept: application/json
Authorization: Bearer eyJhbGciOi...
```

Chapter 3 is about every line of this.

## Part 2: inside the server
### Stop 6: the front door
Big apps don't let your request reach the code directly. First there's a **door**: a CDN (copies close to you), a **load balancer** (shares the work among several servers) or **Nginx** (a reverse proxy that handles HTTPS). It passes your request to one copy of the app, often on a private address such as `10.0.1.7:3000`.

If the app behind the door is down, the door answers for it: **502 Bad Gateway**. If the app is too slow: **504 Gateway Timeout**.

### Stops 7 to 10: the app itself
Now your own code runs. In Express it looks like this, and every framework has the same four parts:

```js
app.use(express.json());            // 8. middleware: read the body
app.use(checkLogin);                // 8. middleware: who is this?
app.get("/products", async (req, res) => {          // 7. the router found this function
  const list = await db.products.find({ category: req.query.category });  // 9. cook
  res.json(list);                                    // 10. plate it as JSON
});
```

Here is the same thing in miniature, so you can watch each stop:

```run
import json, time

db = [{"id": 1, "name": "Blue umbrella", "category": "rain"}, {"id": 2, "name": "Sunglasses", "category": "summer"}, {"id": 3, "name": "Raincoat", "category": "rain"}]

def check_login(req):                              # middleware
    if req["headers"].get("Authorization") != "Bearer good-token":
        return 401, {"error": "Who are you?"}

def list_products(req):                            # the handler
    return 200, [p for p in db if p["category"] == req["query"]["category"]]

routes = {("GET", "/products"): list_products}     # the router

def server(req):
    for step in (check_login,):
        stop = step(req)
        if stop: return stop                       # middleware can end it early
    handler = routes.get((req["method"], req["path"]))
    if not handler: return 404, {"error": "Not on the menu"}
    status, data = handler(req)
    return status, json.dumps(data)                # plate it: objects become text

req = {"method": "GET", "path": "/products", "query": {"category": "rain"}, "headers": {"Authorization": "Bearer good-token"}}
print(server(req))
print(server({**req, "headers": {}}))
print(server({**req, "path": "/orders"}))
```

Notice the order. A request without a token never reaches the database: middleware stopped it at the door. That's why authentication is middleware, and not code inside each handler.

### Stops 11 and 12: back home
The JSON text travels back over the same open line. The browser gets bytes, and `res.json()` turns them into JavaScript objects. If the text isn't valid JSON (for example an HTML error page from Nginx), this line throws: `Unexpected token '<'`. Now you know why: you got HTML, which starts with `<`.

## Where the 200 ms go
Let's put numbers on a typical call from Indore to a server in Mumbai. First call, and the next one:

@art timeline
{"max":200,"unit":"ms","lanes":[{"name":"First call","note":"new line","blocks":[["DNS",0,25,1],["TCP",25,15,2],["TLS",40,15,2],["send",55,8,1],["server + DB",63,90,4],["back",153,12,1]]},{"name":"Next call","note":"line reused","blocks":[["send",0,8,1],["server + DB",8,90,4],["back",98,12,1]]}]}
A sketch with typical numbers. The server's own work is often the biggest piece.
@end

| Stop | First call | Next call | If it's slow, look at |
|---|---|---|---|
| DNS | 25 ms | 0 | the DNS provider |
| TCP + TLS | 30 ms | 0 | distance to the server, CDN |
| Server and database | 90 ms | 90 ms | slow queries, missing index |
| Download | 12 ms | 12 ms | size of the JSON |

So: a faster internet line rarely makes an API faster. A missing database index often does.

## A map of what breaks where
| What you see | Which stop | What it means |
|---|---|---|
| `ENOTFOUND`, `ERR_NAME_NOT_RESOLVED` | 2 | The name couldn't be found |
| `ECONNREFUSED` | 3 | The machine is there, nobody listens at that port |
| `ETIMEDOUT` | 3 | No answer at all, often a firewall |
| `ERR_CERT_...` | 4 | Certificate expired or wrong name |
| CORS error | 5 and 12 | The browser blocks reading the answer |
| 502, 504 | 6 | The door is fine, the app behind isn't |
| 401, 403 | 8 | Not signed in, or not allowed |
| 404 | 7 | The router knows no such path |
| 500 | 9 | Your code crashed |
| `Unexpected token '<'` | 12 | You got HTML instead of JSON |

::: class
Make it physical. Twelve students stand in a line, each with a card: DNS, TCP, TLS, Nginx, router, middleware, handler, database... One paper "request" is passed along and back. Then call out an error, and the class points at the student where it broke.
:::

::: mistake
Debugging at the wrong stop. "The API is broken!", and you start reading the handler code, while the real error was `ENOTFOUND`, at stop 2. Read the error first, find the stop, and only then open code.
:::

### A "stupid" question: all this for one click? Isn't that slow?
All of it together takes less time than a blink. And most of it isn't thinking, it's *travelling*. That's why the largest gain is often a server that's nearer.

## Check yourself
::: ask Which stops are skipped on the second fetch to the same server?
DNS (remembered), and the TCP and TLS greeting (the line stays open). It starts directly with sending the request.
:::
::: ask A request without a valid token: which stop stops it, and why there?
Middleware, before the router's handler runs. Then no handler needs its own check, and the database is never touched by a stranger.
:::
::: ask Your app says Unexpected token '<' in JSON at position 0. What happened?
The answer was HTML, not JSON. Often an error page from Nginx (502), a 404 page, or the address points at the frontend instead of the API.
:::
::: ask The page is slow, and in the Network tab "Waiting for server response" is 1.8 seconds. Which stop is it?
Stops 7 to 10, inside the server. Usually the database. A faster internet connection won't help.
:::
::: ask Interview: what happens when your frontend calls fetch("/api/users")?
The browser builds the full URL, finds the IP with DNS, opens or reuses a TCP connection, does TLS, sends an HTTP GET. On the server it passes a proxy or load balancer, the router picks the handler, middleware checks the user, the handler queries the database and returns JSON. The browser reads the response and res.json() parses it.
:::
::: try Open your own project with the Network tab open. Click one API call and choose *Timing*. Write down the time for each part.
You'll find the same stops: DNS lookup, initial connection, SSL, waiting for server response, content download. On the second request most of the first three are gone.
:::

::: remember
One fetch is a relay of twelve runners: five in the network, seven inside the server. Read the error, find the runner, then fix that one.
:::
