# QUIC and HTTP/3 From the Inside
part: Advanced Networking Concepts
> After forty years someone dared to replace TCP on the web. What QUIC does differently, and why you keep your video call when you leave the house.
---
## QUIC Protocol
TCP has two weaknesses that nobody can repair, because it's built into every operating system and every router in the world:

1. **The greeting takes time:** first TCP, then TLS.
2. **One lost packet stops everything:** head-of-line blocking.

So Google built something new, on top of UDP: **QUIC**. It's everything TCP can do, plus encryption, in **one** protocol, and it lives in the browser and not in the operating system.

@art graph
{"nodes":["HTTP/2","HTTP/3","TLS","TCP","QUIC, with TLS 1.3 inside","UDP","IP"],"links":[[0,2,""],[2,3,""],[1,4,""],[4,5,""],[3,6,""],[5,6,""]]}
Left the old tower, right the new one. Two floors have become one.
@end

## Quicker hello
@art wire
{"actors":[["Browser","browser"],["Server","server"]],"steps":[[0,1,"hello + my half of the key","Both greetings in a single packet."],[1,0,"hello + my half + certificate","After one round trip, everything is settled."],[0,1,"GET /","With TCP and TLS 1.3 it would have been two round trips before this."],[0,1,"GET /, at once","On the next visit the browser still knows the key. It sends the question along with the hello: 0-RTT."]]}
One round trip for strangers, none for old friends.
@end

@art timeline
{"max":500,"unit":"ms","lanes":[{"name":"HTTP/2, TLS 1.2","note":"4 round trips until the first byte","blocks":[["TCP",0,100,1],["TLS",100,200,0],["GET",300,100,4]]},{"name":"HTTP/2, TLS 1.3","note":"3","blocks":[["TCP",0,100,1],["TLS",100,100,0],["GET",200,100,4]]},{"name":"HTTP/3","note":"2","blocks":[["QUIC",0,100,2],["GET",100,100,4]]},{"name":"HTTP/3, visited before","note":"1","blocks":[["GET",0,100,4]]}]}
With a round trip of 100 ms. The first line counts 400 ms, the last one 100.
@end

**0-RTT has a catch.** Someone could record this first packet and send it again. So it's only allowed for things that may happen twice: a GET, yes, and an order, no. You remember the word: *idempotent*.

## HTTP/3 Internals
In QUIC there are real **streams**. Each file has its own, with its own numbering. If a packet of stream 2 is lost, only stream 2 waits.

| | HTTP/2 | HTTP/3 |
|---|---|---|
| Who knows about the streams? | only HTTP. TCP sees one long row | QUIC itself |
| A packet is lost | all wait | only the one stream |
| Headers are compressed with | HPACK | QPACK |
| Where does it run? | operating system | in the program |
| Can be read on the way | TCP headers, yes | almost nothing |

### Moving house during the call
A TCP connection hangs on four values: both addresses and both ports. If you leave the house, your phone changes from Wi-Fi to 5G, gets another address, and all connections break.

QUIC gives each connection a **number of its own**, the *connection ID*.

@art wire
{"actors":[["Phone","phone"],["Server","server"]],"steps":[[0,1,"ID 7c1e, from the Wi-Fi","A video is loading."],[0,0,"leaves the house","Wi-Fi gone, 5G on. The address is now a completely different one."],[0,1,"ID 7c1e, from the 5G","The same number, from another address."],[1,0,"ah, it's you. Go on","The server recognises the connection, checks the new way once, and continues."]]}
Like a booking number: it's still valid, even if you call from another phone.
@end

::: class
TCP is a landline: if you go out, the call is over. QUIC is your mobile number: it moves along with you.
:::

## What do I have to do?
Almost nothing. Vercel and Cloudflare switch it on for you, and in Nginx it's a few lines (from version 1.25). One thing is often forgotten: HTTP/3 runs over **UDP port 443**. If only TCP 443 is open in the firewall, everything goes on working, only always with HTTP/2. Nobody notices, and nobody gets the benefit.

A browser first tries HTTP/2 and learns from the `alt-svc` header that there's more. And some company networks block UDP. So HTTP/2 always stays there as a safety net.

::: mistake
Expecting wonders from HTTP/3. On a good line near the server, you'll hardly measure a difference. It shines on weak mobile lines and over long distances. A slow database query remains slow with every protocol.
:::

## Check yourself
::: ask Why was QUIC built on UDP, and not as something completely new beside TCP?
Many routers and firewalls only let TCP and UDP through. A third protocol would have been thrown away everywhere. UDP is let through, and adds practically nothing.
:::
::: ask Why can QUIC be improved faster than TCP?
It's inside the browser and the server program. An update is enough. TCP is in the operating system of billions of devices.
:::
::: try In the Network tab, switch on the column *Protocol* and open YouTube or google.com. How many lines show `h3`?
If not a single one does, your network may be blocking UDP on port 443.
:::

::: remember
QUIC = TCP + TLS, newly built on UDP. One hello, separate streams, and a number that moves with you.
:::
