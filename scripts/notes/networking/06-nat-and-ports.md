# Ports and NAT
part: IP Addressing
> How one house with a single address serves twenty devices, and how one computer keeps fifty conversations apart.
---
A large block of flats has *one* address. But the letter says: "Flat 443". Without this number it would lie in the hall, and nobody would know whom it's for. In a computer, dozens of programs live behind one address.

## Ports and Port Numbers
The IP address brings the packet to the right **computer**. But there run a browser, WhatsApp, a music player and your Node server. Who gets it?

For that there are **ports**: numbers from 0 to 65535. IP address and port together are written with a colon: `192.168.1.10:3000`.

::: class
The address brings the courier to the right building. The port is the flat number. Without it, they'd stand in the stairwell with the parcel and not know where to ring.
:::

@art net
{"nodes":[["n","Packets","globe",44,110],["o","One computer","laptop",150,110],["a","443: web","lock",300,30],["b","22: SSH","key",300,90],["c","3000: your app","app",300,150],["d","5432: closed","bad",300,206]],"links":[["n","o"],["o","a"],["o","b"],["o","c"],["o","d"]],"routes":[{"name":"Port 443","path":["n","o","a"],"say":"The web server listens here and takes it."},{"name":"Port 3000","path":["n","o","c"],"say":"Your own Node or React server, as long as it's running."},{"name":"Port 5432","path":["n","o","d"],"stop":true,"say":"Nobody listens here. The computer answers: connection refused."}]}
One address, many doors. A door only opens if a program is standing behind it.
@end

A program that waits at a port is **listening**. Only one program can listen at each port. That's the reason for this well-known message:

```text
Error: listen EADDRINUSE: address already in use :::3000
```

It means: somebody's already standing at this door, usually your own server from an hour ago. How to find and stop it comes in chapter 28.

## Well-Known Ports
Some numbers are agreed on around the world. Because of that you can write `https://example.com` and leave out the `:443`.

| Port | For | Port | For |
|---|---|---|---|
| **80** | HTTP | **3306** | MySQL |
| **443** | HTTPS | **5432** | PostgreSQL |
| **22** | SSH | **27017** | MongoDB |
| **53** | DNS | **6379** | Redis |
| **25, 587** | sending e-mail | **3000, 5173** | your dev server |

Ports below 1024 are special: on Linux, only an administrator may listen there. That's why your dev server takes 3000 and not 80.

### You have a port too
When your browser asks a server at port 443, the answer must also find its way back. So your computer takes a free high number, say 52100, for this one conversation. Every tab gets its own. Four values make a connection unique:

@art tokens
{"unit":"part","lines":[{"name":"One connection","items":[["192.168.1.10","your address"],["52100","your port, by chance"],["172.66.147.243","their address"],["443","their port, agreed"]]}]}
If only one of the four is different, it's another connection. That's how fifty tabs stay apart.
@end

## NAT (Network Address Translation)
Back to the house with one public address. Laptop and phone both ask for a page. To the world outside, both come from 203.0.113.7. How does the router know who gets which answer?

It **keeps a notebook**. That's NAT.

@art wire
{"actors":[["Laptop .10","laptop"],["Router","router"],["Website","server"]],"steps":[[0,1,"from .10:52100","The laptop sends its request with its private address."],[1,1,"writes: 40001 = .10:52100","The router notes who it was, and takes a port of its own for it."],[1,2,"from 203.0.113.7:40001","Outside, only the public address is seen. The private one stays at home."],[2,1,"to 203.0.113.7:40001","The website answers the only address it knows."],[1,0,"to .10:52100","The router looks into its notebook, and passes the answer on."]]}
The receptionist of the hotel: from outside everything goes to one number, and inside to the right room.
@end

### What follows from this
From inside to outside works by itself. From **outside to inside** doesn't: for a packet that nobody asked for, there's no line in the notebook, so the router throws it away. That protects you a little. And it's the reason why friends can't simply reach the server on your laptop. For that you'd need **port forwarding** (chapter 30).

Providers in India often do the same thing once more for whole districts (**CGNAT**). Then you share your public address with hundreds of strangers.

::: mistake
Blocking users by IP address after too many wrong passwords. Behind one address there may be a whole college. Count by account *and* by address, and be generous with the address.
:::

### A NAT router in ten lines
The whole trick is a table. On the way out the router writes a line into it. On the way back it looks the line up.

```run
public, table, next_port = "203.0.113.7", {}, 40001
def out(ip, port, to):
    global next_port
    table[next_port] = (ip, port)
    print(f"out:  {ip}:{port} -> {to}   leaves as {public}:{next_port}")
    next_port += 1
def back(port):
    print(f"back: to port {port} ->", "%s:%s" % table[port] if port in table else "nobody asked for this, thrown away")

out("192.168.1.10", 51000, "google:443")
out("192.168.1.11", 51000, "google:443")
back(40002)
back(40001)
back(55555)
```

Two laptops use the same inner port, and there's still no mix-up. And the last line shows why nobody from outside can simply start talking to your laptop.

### A "stupid" question: what does "port already in use" mean?
Somebody already lives in this flat. Usually it's your own program from before, still running in a forgotten window. Stop that, or take the flat next door.

## Check yourself
::: ask Two tabs of your browser are open on the same website. How does your computer keep the answers apart?
Each tab has its own source port. Address and port together are different.
:::
::: ask `connection refused` at port 3000. What does it tell you?
The machine was reached, but no program is listening at that port. Your server isn't running, or it's on another port.
:::
::: ask Two programs both want port 3000. What happens?
The second gets `EADDRINUSE`. A port can belong to only one program at an address.
:::
::: ask How does a friend reach the game server on your PC at home?
With port forwarding. You tell the router: what comes in at port 25565 goes to 192.168.1.20.
:::
::: ask Is NAT a firewall?
It isn't meant as one, but it has a similar effect, since nobody from outside finds a line in the table. Don't rely on it. With IPv6 there's no NAT, so you need a real firewall.
:::
::: ask Interview: how many ports are there, and which are reserved?
65,536, from 0 to 65,535. Up to 1023 are the well-known ones, and on many systems only an administrator may open them.
:::
::: try Which port is meant in `http://example.com`, and which in `https://example.com`?
80 and 443. The browser adds them without showing them.
:::

::: remember
The IP finds the machine, the port finds the program. NAT keeps a notebook, so many can share one address.
:::
