# Same Origin, CORS and Preflight
part: Browser Networking and Security
> The most famous red error of web development. After this chapter you'll know who is really blocking you, and why it's the right thing to do.
---
## Same-Origin Policy
You're signed in to your bank. In another tab you open a page with funny cat pictures. That page secretly contains this:

```js
const r = await fetch("https://bank.in/api/balance", { credentials: "include" });
sendToThief(await r.text());
```

Without protection, the cat page would read your balance. The browser prevents it with one basic rule: **JavaScript may only read answers from its own origin.**

The **origin** is made of three parts. All of them must be the same:

@art tokens
{"unit":"part","lines":[{"name":"Origin","items":[["https","protocol"],["app.shop.in","host"],["443","port"]]}]}
The path doesn't belong to it. /a and /b on the same website are the same origin.
@end

| Compared with `https://shop.in` | Same origin? | Why |
|---|---|---|
| `https://shop.in/cart` | yes | only another path |
| `http://shop.in` | no | another protocol |
| `https://api.shop.in` | no | another host |
| `https://shop.in:8080` | no | another port |

And now your own project: React on `localhost:5173`, Express on `localhost:3000`. Another port, so **another origin**. That's where everyone meets this error for the first time.

::: class
In a hostel, you may only take letters out of your own pigeonhole. For someone else's, the owner must have put your name on a list.
:::

## Cross-Origin Resource Sharing (CORS)
Sometimes other origins *should* be allowed to read. **CORS** is that list. The **server** writes it, and the **browser** obeys.

@art wire
{"actors":[["React :5173","browser"],["API :3000","server"]],"steps":[[0,1,"GET, Origin: localhost:5173","The browser itself writes down where the request comes from. JavaScript can't fake this."],[1,0,"200 + data, but no CORS header","The server has answered! The data has even reached your computer."],[0,0,"blocks it","The browser finds no permission, so it hides the answer from your JavaScript. The red error appears."],[0,1,"GET, Origin: localhost:5173","The same request, after the server was repaired."],[1,0,"Allow-Origin: localhost:5173","In full: Access-Control-Allow-Origin. The list says yes."],[0,0,"hands it over","Now your code gets the data."]]}
It isn't the server that blocks, but the browser. And it's the server that has to be changed, not the browser.
@end

That explains three mysteries at once:

- **"In Postman it works!"** Of course. Postman isn't a browser, and has no such rule.
- **"I've written it into my fetch, and it doesn't help."** The header belongs in the **answer** of the server.
- **"The note was saved in spite of the error!"** Yes. Only the reading was blocked, not the sending.

The solution in Express:

```js
import cors from "cors";
app.use(cors({ origin: ["http://localhost:5173", "https://codecitadel.in"], credentials: true }));
```

## Preflight Requests
Some requests could do damage, such as a DELETE. There, hiding the answer afterwards would be too late. So the browser **asks first**:

@art wire
{"actors":[["Browser","browser"],["API","server"]],"steps":[[0,1,"OPTIONS: may I send a DELETE?","The preflight. The browser sends it by itself, before your real request."],[1,0,"204: DELETE is fine, for 10 minutes","The server lists what it allows: origins, methods, headers. Max-Age says how long that counts."],[0,1,"DELETE /notes/7","Only now is your request sent."],[1,0,"204, deleted","And if the server had said no, this step would never have happened."]]}
Two requests in the Network tab, although you only wrote one fetch. That's normal.
@end

**When does the browser ask first?** For everything an old HTML form couldn't have sent:

| No preflight | With preflight |
|---|---|
| GET, HEAD, POST | PUT, PATCH, DELETE |
| body as a form or plain text | `Content-Type: application/json` |
| ordinary headers | `Authorization` and your own headers |

So almost every modern API call has one. `Access-Control-Max-Age: 600` saves you from asking each time.

### Two ways to avoid it completely
1. **In development, a proxy.** Vite passes `/api` on to port 3000. For the browser everything then comes from 5173.

```js
export default { server: { proxy: { "/api": "http://localhost:3000" } } };
```

2. **In production, one origin.** Nginx or Next.js serves the page and `/api` under the same name. No other origin, no CORS.

::: mistake
`Access-Control-Allow-Origin: *`, because it makes the error go away. For really public data that's fine. But together with cookies the browser refuses it, and then many people simply send back whatever Origin they receive. With that, the cat page may read everything again. Write down a fixed list.
:::

### Same origin or not?
Scheme, host and port, all three. One function settles every argument:

```run
from urllib.parse import urlsplit
def origin(url):
    u = urlsplit(url)
    return u.scheme, u.hostname, u.port or {"http": 80, "https": 443}[u.scheme]
home = "https://shop.in/cart"
for other in ["https://shop.in/pay?x=1", "https://shop.in:443/", "http://shop.in/", "https://api.shop.in/", "https://shop.in:8443/"]:
    print(f"{other:<26}", "same" if origin(other) == origin(home) else "other origin", origin(other))
```

The path and the question after it don't count. And port 443 is the same as no port, as it's the normal one for https.

### A "stupid" question: it works in Postman, but not in the browser. Is the browser broken?
No, it's protecting your visitors. Postman has no visitors, so it doesn't ask. The *server* has to say that your page is allowed. In the frontend you can't cure it, however often you try.

## Check yourself
::: ask Does CORS protect your server from attackers?
No. It protects your **users** in their browsers. An attacker with curl doesn't care about it. On the server you still need login and permissions.
:::
::: ask Why can an `<img>` load from any website without CORS?
It may be shown, but JavaScript can't read its content. Showing was always allowed. Reading isn't.
:::
::: ask Which requests need no preflight?
Simple ones: GET, HEAD, or a POST of a simple form, without special headers. With JSON or an Authorization header the browser asks first.
:::
::: ask Why doesn't `Access-Control-Allow-Origin: *` work together with cookies?
Otherwise any website could read data of people who are signed in. With cookies the server has to name the origin exactly.
:::
::: ask Interview: your frontend gets a CORS error. Do you change React or the server?
The server. Only it can allow it. In development a proxy helps, as everything then comes from one origin.
:::
::: try Open any page, and type into the console: `fetch("https://example.com").then(r => r.text()).then(console.log)`. What happens?
Very likely a CORS error. Now do the same on `example.com` itself, and it works.
:::

::: remember
Origin = protocol + host + port. The browser blocks the reading, the server gives the permission, and for dangerous things they ask first.
:::
