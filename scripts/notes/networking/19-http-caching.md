# HTTP Caching
part: HTTP and HTTPS
> The fastest request is the one that's never sent. Two questions decide everything: may I keep it, and is it still good?
---
You've once looked up your friend's number, and wrote it on the fridge. Quicker than searching each time. Until she gets a new one. Caching is exactly that: wonderfully fast, and sometimes yesterday's.

## HTTP Caching
A **cache** is a copy that lies closer. Between your user and your database there are several, and the first one that has an answer wins.

@art net
{"nodes":[["b","Browser","browser",36,90],["c","CDN","store",130,90],["s","Server","server",228,90],["d","Database","database",324,90]],"links":[["b","c","20 ms"],["c","s","100 ms"],["s","d","5 ms"]],"routes":[{"name":"In the browser","path":["b"],"say":"0 ms. No network at all. This is the best that can happen."},{"name":"In the CDN","path":["b","c"],"back":true,"say":"About 20 ms. Your server doesn't notice anything."},{"name":"Nowhere","path":["b","c","s","d"],"back":true,"say":"The whole way there and back, about 125 ms, and work for everyone."}]}
The further to the left, the better. The times are examples.
@end

::: class
Milk. First you look in your fridge, then at the shop on the corner, and only then would you go to the dairy. And on each carton there's a date that says how long it's good.
:::

## Cache-Control
This date is written by **your server**, in a single header:

| Value | Means |
|---|---|
| `max-age=60` | good for 60 seconds, don't even ask |
| `public` | the CDN may keep it too |
| `private` | only this one browser |
| `no-cache` | keep it, but ask each time whether it's still good |
| `no-store` | don't keep it at all |
| `immutable` | will never change |
| `s-maxage=300` | for the CDN, another time than for the browser |
| `stale-while-revalidate=60` | show the old one for now, and fetch the new one in the background |

**Careful, trap:** `no-cache` doesn't mean "don't keep". It means "ask first". For "don't keep", it's `no-store`.

### Is it still good?
When the time is over, the copy isn't thrown away. The browser asks politely. For that there's the **ETag**, a label for exactly this version:

@art wire
{"actors":[["Browser","browser"],["Server","server"]],"steps":[[0,1,"GET /api/notes","The first time."],[1,0,"200, ETag: \"v1\", max-age=60, 40 KB","The notes, with a label and a date."],[0,0,"uses the copy","For 60 seconds nothing is sent at all."],[0,1,"If-None-Match: \"v1\"","After a minute: I have version v1. Is it still the right one?"],[1,0,"304 Not Modified, 0 KB","Yes. The server sends no body, and the browser takes its copy for another minute."],[0,1,"If-None-Match: \"v1\"","Later it asks again. But in between somebody has added a note."],[1,0,"200, ETag: \"v2\", 41 KB","Now the new version comes, with a new label."]]}
A 304 saves the content, but not the trip. Only max-age saves the trip.
@end

Instead of the label, there's also a date: `Last-Modified` and `If-Modified-Since`. It works in the same way.

## Which setting for what?
@art graph
{"nodes":["What is it?","A file with a code in its name","The HTML of a public page","Personal data","max-age=1 year, immutable","no-cache, or a short s-maxage","private, no-store"],"links":[[0,1,""],[0,2,""],[0,3,""],[1,4,""],[2,5,""],[3,6,""]]}
With these three lines you get almost every case right.
@end

Why does this work so well together? The HTML is always asked for fresh. In it stands `app.a81f3c.js`. If the code changes, the HTML names another file, which nobody has in their cache yet. So it's loaded at once, and everything else stays.

In Express:

```js
app.use("/assets", express.static("dist/assets", { maxAge: "1y", immutable: true }));

app.get("/api/me", (req, res) => {
  res.set("Cache-Control", "private, no-store");
  res.json(req.user);
});
```

::: mistake
`max-age=31536000` on `index.html`. Now your users have the old page for a year, and you can't reach them any more: their browser doesn't even ask. Long times **only** for files whose name changes.
:::

### Force a fresh one
- **Reload** (F5): the browser asks about the page again.
- **Hard reload** (Ctrl + Shift + R, or Cmd + Shift + R): ignores the cache.
- In the Network tab: tick **Disable cache** while you're developing.

In the Size column you can see where it came from: *memory cache*, *disk cache*, or a number of bytes.

### A cache that asks politely
This is an ETag at work: the fingerprint of a file. Only if it has changed does the whole file travel.

```run
import hashlib
page = {"body": "<h1>Notes</h1>" * 200}
tag = lambda: hashlib.sha256(page["body"].encode()).hexdigest()[:8]
def server(if_none_match=None):
    return (304, None, 0) if if_none_match == tag() else (200, tag(), len(page["body"]))

status, etag, size = server();      print("first visit:   ", status, size, "bytes")
status, _, size = server(etag);     print("second visit:  ", status, size, "bytes")
page["body"] += "<p>new</p>"
status, etag, size = server(etag);  print("after a change:", status, size, "bytes")
```

### A "stupid" question: how do I know whether what I see is old?
Open the Network tab, tick "Disable cache", and reload. If it's right now, it was the cache. That saves you an hour of searching for a mistake that isn't there.

## Check yourself
::: ask What is faster: max-age or a 304?
max-age. Nothing is sent at all. With a 304, the trip there and back remains, and only the content is saved.
:::
::: ask A page shows the user's bank balance. Which header?
`Cache-Control: private, no-store`. No CDN may have it, and the Back button after logging out shouldn't show it either.
:::
::: ask What's the difference between `no-cache` and `no-store`?
`no-cache`: you may keep it, but ask each time whether it's still valid. `no-store`: don't keep it at all.
:::
::: ask Your JavaScript has a fingerprint in its name, `app.3f9c.js`. Which header?
`public, max-age=31536000, immutable`. The name changes with the content, so it may stay for a year.
:::
::: ask Interview: how does a browser ask whether its copy is still good?
It sends `If-None-Match` with the ETag, or `If-Modified-Since` with the date. The answer is 304, or a new file with 200.
:::
::: try Load a page twice with the Network tab open. How many files come from the cache the second time?
Often more than half. Click on one of them, and look for its `Cache-Control`.
:::

::: remember
May I keep it? Cache-Control. Is it still good? ETag and 304. New content, new name. And personal things: no-store.
:::
