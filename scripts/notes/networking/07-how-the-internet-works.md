# How the Internet Works
part: Internet and DNS
> The whole journey in one chapter: what happens between pressing Enter and seeing the page. It's also the most popular interview question of all.
---
You ring a friend in Delhi and say "Hello?". In the same second, she hears it. Between you are a hundred boxes, and none of them knows both of you. Let's follow one such hello, slowly.

## How the Internet Works
You type `https://codecitadel.in` and press Enter. Go through it once, step by step. You don't have to understand every word yet. Each step has a chapter of its own.

@art wire
{"actors":[["Browser","browser"],["DNS","book"],["Server","server"]],"steps":[[0,0,"reads the address","It takes it apart: protocol https, name codecitadel.in, path /. And it looks whether it has the page already."],[0,1,"where is it?","A name is no address. DNS is the phone book. Chapter 8."],[1,0,"216.198.79.1","Now the browser knows which machine it has to talk to."],[0,2,"SYN, SYN-ACK, ACK","TCP: a short greeting, so that both know the other one is there. Chapter 12."],[0,2,"agree on a secret","TLS: from here on nobody on the way can read along. Chapter 17.","lock"],[0,2,"GET /","HTTP: only now does it ask for the page. Chapter 14.","lock"],[2,0,"200 OK + HTML","The server answers with a text: the HTML.","lock"],[0,2,"CSS, JS, pictures","The HTML mentions more files. The browser fetches them, many at a time.","lock"],[0,0,"draws the page","HTML becomes a tree, CSS gives it colours, JavaScript brings it to life."]]}
The address in step 3 is only an example. All this usually takes less than a second.
@end

The whole list, short enough to learn. Cover it and say it from memory.

@art order
{"items":["The browser takes the address apart","DNS finds the IP address","TCP opens a connection","TLS agrees on a secret","The browser sends GET /","The server answers with HTML","CSS, JavaScript and pictures are fetched","The page is drawn"]}
If you can say it without a mistake, you've understood more than most people who use the web every day.
@end

## Packets: cutting data into pieces
A photo of 3 MB never travels in one piece. It's cut into about two thousand small **packets** of at most 1,500 bytes. Each has its own number and address, and each finds its own way.

@art net
{"nodes":[["a","Phone","phone",30,110],["r1","Indore","router",100,110],["r2","Mumbai","router",176,46],["r3","Delhi","router",176,174],["r4","Chennai","router",252,110],["s","Server","server",328,110]],"links":[["a","r1"],["r1","r2"],["r1","r3"],["r2","r4"],["r3","r4"],["r4","s"]],"routes":[{"name":"Packet 1","path":["a","r1","r2","r4","s"],"say":"Over Mumbai, because that line is free right now."},{"name":"Packet 2","path":["a","r1","r3","r4","s"],"say":"Over Delhi. It may even overtake packet 1. The numbers on them put everything back in order."}]}
Two packets of the same photo on two different ways.
@end

Why so complicated?

- **Nobody blocks the line.** Between two of your packets, others have room too.
- **If something is lost, only a piece is lost.** It's sent again, not the whole photo.
- **If a line breaks,** the next packet takes another way.

::: class
A wedding party of 200 people travels to Goa. Not in one giant bus, but in 40 cars. Each takes its own road, and at the hotel the list is checked to see who's still missing.
:::

## The cables are real
The internet isn't in the sky. About 99% of the traffic between continents runs through glass fibres as thick as a hair, in cables on the sea floor. In India many of them come ashore in Mumbai and Chennai. Mobile data also goes only the first few hundred metres through the air, to the next tower. From there it's cable.

::: mistake
In an interview, answering "the browser sends a request and the server sends a page". That's not wrong, but it's one step out of eight. Name DNS, TCP, TLS, HTTP and drawing the page, and then offer: "Where should I go deeper?"
:::

### Cut, shuffle, put together
Packets take different ways and arrive in any order. A number on each is enough to fix that.

```run
import random
text = "The notes for tomorrow are online."
size = 8
packets = [(n, text[n:n + size]) for n in range(0, len(text), size)]
random.seed(4); random.shuffle(packets)
print("arrives as:", packets)
print("put right: ", "".join(piece for _, piece in sorted(packets)))
```

### A "stupid" question: who owns the internet?
Nobody. It's thousands of networks whose owners have agreed to pass on each other's packets. Everybody owns a piece of road, and nobody owns the traffic.

## Check yourself
::: ask Why isn't a file sent in one piece?
One lost bit would mean sending everything again, and the line would be blocked for everyone else. Small packets can be repeated one by one and can take different ways.
:::
::: ask The second visit to a page is much faster. Which steps may be left out?
DNS (it's remembered), often TCP and TLS (the connection is still open), and many files (they're in the cache).
:::
::: ask Why do two pings to the same server take different times?
Each packet may take another way, and at every router it may have to queue.
:::
::: ask A ship cuts a sea cable near Egypt. Why does the internet in India still work?
There are other cables and other ways. Routers find them by themselves. It only gets slower, as the remaining ones are fuller.
:::
::: ask Interview: what's packet switching, and what came before?
Data is cut into packets, and many share the same lines. Before that a phone call had a line of its own from end to end, even while nobody was speaking.
:::
::: try Open the Network tab of your browser (F12), load a page and click the first line, then Timing.
You'll see: DNS Lookup, Initial connection, SSL, Waiting for server response, Content Download. It's the drawing above, with your own times.
:::

::: remember
Name, address, greeting, secret, question, answer, drawing. And everything travels in small numbered pieces.
:::
