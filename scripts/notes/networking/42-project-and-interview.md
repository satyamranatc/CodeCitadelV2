# Project, Cheat Sheet and Interview Questions
part: Advanced Networking Concepts
> Build a web server from nothing but TCP, get everything on one page, and answer what interviewers really ask.
---
You've read about swimming for forty-one chapters. The water's in front of you. It's only knee-deep, I promise. Come in.

## Project: a web server without Express
You've read that HTTP is only text over TCP. Now prove it. Node's module `net` only knows TCP: bytes in, bytes out. Everything else you write yourself.

```js
import { createServer } from "node:net";

const pages = { "/": "<h1>Hello from my own server</h1>", "/about": "<h1>Built with TCP only</h1>" };

createServer((socket) => {
  socket.on("error", () => {});
  socket.once("data", (bytes) => {
    const [first] = bytes.toString().split("\r\n");
    const [method, path] = first.split(" ");
    const body = method === "GET" ? pages[path] : undefined;
    const status = body ? "200 OK" : "404 Not Found";
    const text = body ?? "<h1>Nothing here</h1>";
    socket.end([
      `HTTP/1.1 ${status}`,
      "Content-Type: text/html; charset=utf-8",
      `Content-Length: ${Buffer.byteLength(text)}`,
      "Connection: close",
      "",
      text,
    ].join("\r\n"));
  });
}).listen(8080, "127.0.0.1", () => console.log("http://localhost:8080"));
```

Save it as `server.mjs`, start it with `node server.mjs`, and open `http://localhost:8080`. A real browser shows your page. And this is what curl says:

```text
$ curl -i http://localhost:8080/about
HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
Content-Length: 28
Connection: close

<h1>Built with TCP only</h1>
```

**Go on building:** write out each request (method, path, time). Send files from a folder. Add `Cache-Control` and an `ETag` with 304. It's a toy, and never belongs on the internet. But afterwards no framework can frighten you any more.

### Make it watertight
@art order
{"items":["socket: a client connects (TCP handshake)","The first line is read: GET /about HTTP/1.1","Method and path are taken apart","The right content is found","Status line and headers are written","An empty line, then the body","The connection is closed (FIN)"]}
Seven steps. Express does exactly the same.
@end

## The cheat sheet
### Numbers to know
| What | Value |
|---|---|
| HTTP, HTTPS, SSH, DNS | 80, 443, 22, 53 |
| Private ranges | 10/8, 172.16/12, 192.168/16 |
| Largest packet on Ethernet | 1,500 bytes |
| Round trip in India, to the USA | about 30 ms, about 200 ms |
| OSI: IP, TCP, HTTP | 3, 4, 7 |

### Which tool?
| Question | Command |
|---|---|
| Do I have an address? | `ipconfig`, `ifconfig` |
| Is the machine there? | `ping` |
| Which way? | `traceroute`, `tracert` |
| What does the name say? | `dig`, `nslookup` |
| Is the port open? | `nc -zv host 443` |
| What does it answer? | `curl -i` |
| Who's on my port? | `lsof -i :3000` |

### Error messages
| Message | Look here |
|---|---|
| `ENOTFOUND` | DNS, typing mistake |
| `ECONNREFUSED` | is the program running? Port? |
| `ETIMEDOUT` | firewall, address |
| `ECONNRESET` | the other side hung up |
| `EADDRINUSE` | the port is taken |
| CORS | header in the server's answer |

### A "stupid" question: what if I forget everything again?
Then you'll forget the names and keep the pictures: the postman, the phone book, the crossing. From the picture you'll find your way back to the name in a minute. It was built like that.

## Interview questions
Say your answer aloud before you open it.

::: ask What happens when you type a URL and press Enter?
The browser takes the URL apart and looks in its cache. DNS turns the name into an IP address. A TCP connection is opened with the three-way handshake, then TLS agrees on a key and checks the certificate. The browser sends GET, the server (perhaps behind a CDN and a load balancer) answers with HTML. The browser loads CSS, JavaScript and pictures, builds the page and draws it. Then offer to go deeper at one point.
:::
::: ask TCP or UDP: what is the difference, and when do you use which?
TCP makes a connection, numbers and confirms, and repeats what's lost. UDP just sends. TCP for pages, files and databases. UDP for calls, games and DNS, and as the base of QUIC.
:::
::: ask How does HTTPS protect you?
Encryption, so nobody reads along. Integrity, so nobody changes anything. And identity through the certificate. A key is agreed on with Diffie-Hellman, and after that fast symmetric encryption is used.
:::
::: ask What is CORS, and who enforces it?
A permission from the server that allows another origin to read its answers. The browser enforces it. It doesn't protect the server, but the users.
:::
::: ask 401 and 403, 502 and 504: what's the difference?
401: I don't know who you are. 403: I know, but no. 502: the app behind the proxy isn't there, or answers nonsense. 504: it's there, but too slow.
:::
::: ask What is the difference between a cookie, a session and a JWT?
A cookie is the place in the browser that's sent along. A session is data on the server, with its number in the cookie. A JWT carries the data itself, signed, so the server doesn't need to look anything up, but it's also hard to take back.
:::
::: ask What does a load balancer do, and what has to be true of your app?
It shares requests among several servers and leaves out those that are ill. The app must be stateless: sessions and files belong in shared storage.
:::
::: ask How many devices fit into a /26, and why?
62. Six bits are left for devices, so 64 addresses, minus the network address and the broadcast address.
:::
::: ask WebSocket, SSE or polling for a live cricket score?
SSE. Only the server talks, it's ordinary HTTP, and the browser connects again by itself. WebSocket would work, but can do more than needed.
:::
::: ask A page is slow. How do you go about it?
Measure first: Network tab, waterfall. A long TTFB means server or database. A long download means size. Stairs mean a chain of requests. Slow only for distant users: CDN or region. Then change one thing, and measure again.
:::
::: ask What is ARP, and where does it work?
It finds the MAC address for an IP, by asking everyone in the same network. It never leaves this network.
:::
::: ask What happens when two devices have the same IP address?
The traffic goes now to one and now to the other, so both seem to work only sometimes. `arp -a` shows the MAC changing.
:::
::: ask What is the difference between a hub, a switch and a router?
A hub repeats everything to everyone. A switch knows who sits where, by MAC address. A router connects different networks, by IP address.
:::
::: ask Divide 10.0.0.0/24 for 60, 28 and 10 devices.
Largest first: 10.0.0.0/26 (62), 10.0.0.64/27 (30), 10.0.0.96/28 (14).
:::
::: ask Why is a JWT in localStorage risky?
Every script on the page can read it, so one XSS is enough. An HttpOnly cookie can't be read by scripts.
:::
::: ask You type the address of a private server and it times out, but a colleague in the office can open it. Why?
It's only reachable from inside. You need the VPN.
:::

## Where to go from here
@art years
{"items":[["Week 1","Chapters 1 to 13","Run every command on your own computer"],["Week 2","Chapters 14 to 23","Read the Network tab of three websites you like"],["Week 3","Chapters 24 to 33","Bring a project online, with a domain and HTTPS"],["Week 4","Chapters 34 to 42","This server, and the interview questions aloud"]]}
An hour a day. Explain one drawing to somebody each evening. That's the real test.
@end

::: mistake
Reading everything and typing nothing. You only understand networks when you've seen `connection refused` yourself, and have found the reason yourself.
:::

::: remember
Name, address, port, protocol. If something breaks, go through them one after the other. It's never magic, it's always a stop on the way.
:::
