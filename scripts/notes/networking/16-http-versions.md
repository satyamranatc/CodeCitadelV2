# HTTP/1.1, HTTP/2 and HTTP/3
part: HTTP and HTTPS
> The same words, but another way of carrying them. Why the web became faster three times, and what that changes in your code.
---
One counter, one queue. In front of you is somebody with forty forms. You only want a stamp. At some point the bank has an idea: number tokens, and several people served side by side. HTTP had exactly this idea, twice.

## Persistent Connections
In the first version of HTTP, every file needed its own connection. A page with 30 pictures: greet thirty times, say goodbye thirty times.

Since HTTP/1.1 the line simply stays open. That's a **persistent connection**, or *keep-alive*.

@art timeline
{"max":700,"unit":"ms","lanes":[{"name":"A new connection each time","note":"3 files: 600 ms","blocks":[["TCP",0,100,1],["file 1",100,100,4],["TCP",200,100,1],["file 2",300,100,4],["TCP",400,100,1],["file 3",500,100,4]]},{"name":"Keep-alive","note":"3 files: 400 ms","blocks":[["TCP",0,100,1],["file 1",100,100,4],["file 2",200,100,4],["file 3",300,100,4]]}]}
With a round trip of 100 ms. With TLS the saving would be even greater.
@end

You've seen it in chapter 14: `Connection: keep-alive` and `Keep-Alive: timeout=5`. After five seconds of silence the server hangs up.

## HTTP Versions: HTTP/1.1, HTTP/2, HTTP/3
### HTTP/1.1: one after the other
On one connection there's only one request at a time. If the first file is large, all the others wait behind it. So browsers cheat, and open up to **six** connections for each website.

### HTTP/2: all at once
HTTP/2 cuts every file into small pieces, writes a number on each, and mixes them on **a single** connection. That's called **multiplexing**.

@art timeline
{"max":700,"unit":"ms","lanes":[{"name":"HTTP/1.1, one connection","note":"6 files one by one","blocks":[["1",0,100,0],["2",100,100,0],["3",200,100,0],["4",300,100,0],["5",400,100,0],["6",500,100,0]]},{"name":"HTTP/2, one connection","note":"6 files together","blocks":[["1",0,110,4],["2",5,112,4],["3",10,114,4],["4",15,116,4],["5",20,118,4],["6",25,120,4]]}]}
Six questions leave at once, and so do the answers. Only small files here, so the waiting counts.
@end

In addition, headers are compressed. With a hundred requests that all carry the same cookies, that saves a lot.

::: class
HTTP/1.1 is a till where you pay for one thing, go back, and fetch the next. HTTP/2 is a shopping trolley.
:::

### The problem that was left
HTTP/2 runs on TCP. And you remember: if one TCP packet gets lost, **everything** behind it waits. Even the pieces of completely different files. On a bad mobile line, that hurts.

### HTTP/3: without TCP
HTTP/3 therefore uses **QUIC**, which is built on UDP. Each file has its own stream. If one loses something, the others go on.

@art timeline
{"max":500,"unit":"ms","lanes":[{"name":"HTTP/2: a packet of file 1 is lost","note":"all three wait","blocks":[["1",0,100,4],["lost, wait",100,180,3],["1",280,80,4],["2",0,100,4],["waits too",100,180,1],["2",280,80,4],["3",0,100,4],["waits too",100,180,1],["3",280,80,4]]},{"name":"HTTP/3: the same packet is lost","note":"only file 1 waits","blocks":[["1",0,100,4],["lost, wait",100,180,3],["1",280,80,4],["2",0,180,4],["3",0,180,4]]}]}
Head-of-line blocking, and how it disappears.
@end

| | HTTP/1.1 | HTTP/2 | HTTP/3 |
|---|---|---|---|
| Since | 1997 | 2015 | 2022 |
| Looks like | text | binary | binary |
| At the same time | 1 per connection | many | many |
| Runs on | TCP | TCP | QUIC (UDP) |
| Greeting until the first request | 2 round trips with TLS 1.3 | 2 | 1, sometimes 0 |

### How does the browser know?
With HTTP/2 both agree during the TLS greeting. For HTTP/3, the server advertises it in a header. `example.com` sends this:

```text
alt-svc: h3=":443"; ma=86400
```

"I also speak h3, on port 443. Remember it for a day." The next visit tries it.

## What does that mean for my code?
Almost nothing, and that's the beauty of it. Methods, headers and status codes are the same in all three. You usually get HTTP/2 and HTTP/3 for free from Vercel, Cloudflare or Nginx.

But old tricks have turned into mistakes:

| Trick from the old days | Today |
|---|---|
| one giant file with all the JavaScript | several small ones, loaded when needed |
| many icons in one picture (sprites) | single SVGs |
| files spread over several domains | one domain, or you pay for more greetings |

::: mistake
"We have HTTP/2, so the number of files doesn't matter at all." Asking is cheap now, but a chain isn't. If file A only loads file B, and B loads C, those are still three round trips, one after the other. Look in the Network tab for stairs.
:::

### Count the round trips
30 small files, each costs one round trip of 100 ms. The three versions side by side:

```run
import math
trip, files = 0.1, 30
old = (2 + math.ceil(files / 1)) * trip          # 1 connection, one after the other
six = (2 + math.ceil(files / 6)) * trip          # HTTP/1.1 in a browser: 6 connections
two = (2 + 1) * trip                             # HTTP/2: TCP, TLS, then all at once
three = (1 + 1) * trip                           # HTTP/3: one hello for both, then all at once
for name, s in [("one by one", old), ("HTTP/1.1, six lines", six), ("HTTP/2", two), ("HTTP/3", three)]:
    print(f"{name:<20} {s:.1f} s {'#' * round(s * 10)}")
```

A simple sum, without the size of the files and without losses. But the order is right, and the biggest step is from one to many at a time.

### A "stupid" question: do I have to change my code for HTTP/2?
No. Browser and server agree on it among themselves. You switch it on in Nginx or at the CDN, and you may forget a few old tricks, such as gluing all files together.

## Check yourself
::: ask Why do browsers open six connections with HTTP/1.1?
Because only one request at a time fits on each. Six connections mean six files at once.
:::
::: ask Both HTTP/2 and HTTP/3 can do many things at once. What does HTTP/3 do better?
If a packet is lost, only the file it belongs to waits. And the greeting is shorter.
:::
::: ask Is it still worth putting all pictures into one large file, as people used to?
Hardly. With HTTP/2 many small files are cheap. And if one changes, only that one has to be loaded again.
:::
::: ask What does head-of-line blocking mean, with an example from a shop?
The first person in the queue looks for coins, and everyone behind them waits, though they have the right money in hand.
:::
::: ask Interview: what does HTTP/2 do with headers, and why?
It squeezes them (HPACK). Cookies and User-Agent are the same each time, so later only a short number is sent.
:::
::: try Find out which version a website uses: in the Network tab, right-click the column names and switch on *Protocol*.
You'll see `http/1.1`, `h2` or `h3`. In the terminal: `curl -sI https://example.com` shows it in the first line.
:::

::: remember
1.1: one after the other. 2: all in one trolley. 3: and if one falls out, the others roll on.
:::
