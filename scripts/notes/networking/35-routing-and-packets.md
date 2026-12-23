# Routing, Packets and Their Size
part: Advanced Networking Concepts
> No router knows the whole way. Each only knows the next step. And still it arrives. How that works, and why a packet may be at most 1,500 bytes long.
---
At a crossing in a strange town, you ask: "To Ujjain?" "Left." At the next crossing you ask again. Nobody explains the whole way to you, and still you arrive. That's how each packet travels.

## Packet Switching
In the old telephone network, a call got a line of its own, from end to end. While you were silent, it was still occupied. That's called **circuit switching**.

The internet does it differently. Each packet travels alone, and shares all the lines with everyone else: **packet switching**.

@art timeline
{"max":100,"unit":"ms","lanes":[{"name":"Circuit switching","note":"one line for each of you, mostly empty","blocks":[["Asha",0,20,4],["reserved, silent",20,60,3],["Asha",80,20,4]]},{"name":"Packet switching","note":"one line for everyone","blocks":[["Asha",0,20,4],["Ravi",20,25,1],["Meera",45,20,2],["Dev",65,15,0],["Asha",80,20,4]]}]}
The gaps of one are the room of the others.
@end

The price: nobody has a guarantee. If too many come at once, packets wait in the queue, or are thrown away. The rest is done by TCP, as you know from chapter 13.

## Routing and Routing Tables
A **router** has a table. In it stands: for **this** range, send it to **that** neighbour. It doesn't need to know more than that.

@art lines
{"title":"A small routing table","rows":[["10.0.1.0/24      directly","My own neighbours"],["10.0.0.0/16      via 10.0.1.2","The rest of the company"],["0.0.0.0/0        via 203.0.113.1","Everything else: the default route, to the provider"]]}
For 10.0.1.9 all three lines fit. Which one wins?
@end

**The most precise one wins.** /24 is more exact than /16, and /16 more exact than /0. This rule is called **longest prefix match**, and all of the internet depends on it.

::: class
Signposts. In Indore there's no sign to "Marine Drive, house number 12". There's only "Mumbai". In Mumbai there's one to "South Mumbai", and only there one to "Marine Drive". Each sign knows only its own piece.
:::

Look at your own table: `netstat -rn` on Mac, `ip route` on Linux, `route print` on Windows. There you'll find your default gateway again.

## Static vs Dynamic Routing
| | Static | Dynamic |
|---|---|---|
| Who writes the table? | you, by hand | the routers among themselves |
| A line breaks | stays broken until you come | they find another way |
| Good for | home, small offices, cloud subnets | providers, the internet |

With dynamic routing the routers talk to each other. Inside a company often with **OSPF**: each one knows the map and calculates the shortest way. Between companies with **BGP**: each network announces which addresses can be reached through it.

@art net
{"nodes":[["a","You","laptop",30,110],["r1","Jio","router",112,110],["r2","Network B","router",196,42],["r3","Network C","router",196,178],["s","Google","server",312,110]],"links":[["a","r1"],["r1","r2"],["r1","r3"],["r2","s"],["r3","s"]],"routes":[{"name":"The normal way","path":["a","r1","r2","s"],"say":"B has announced: I can reach Google, and it's only one step."},{"name":"The line to B breaks","path":["a","r1","r3","s"],"say":"B's announcement disappears. Within seconds or a few minutes everything goes over C. You notice a short stutter at most."}]}
The names are examples. This is how the internet heals itself.
@end

BGP works on trust, and that can go wrong. In October 2021, Facebook, WhatsApp and Instagram disappeared for about six hours. A faulty change had taken back their BGP announcements. The servers were running, but no router in the world knew the way there any more.

## MTU and MSS
How large may a packet be? On Ethernet at most **1,500 bytes**. That's the **MTU** (maximum transmission unit).

From that, the envelopes are taken off. What's left for your data is the **MSS**:

@art tokens
{"unit":"part","lines":[{"name":"1,500 bytes","items":[["20","IP header"],["20","TCP header"],["1,460","your data: the MSS"]]}]}
With IPv6 the header is 40 bytes long, so 1,440 remain.
@end

So a picture of 1 MB needs about 700 packets. And now you also understand the 14 KB from chapter 13: ten packets of 1,460 bytes, the usual start of a connection.

### When it doesn't fit
A VPN adds another envelope. Then 1,500 is suddenly too much. The router in between throws the packet away and reports "too large". If a firewall swallows this report, something very strange happens:

**Small things work, large ones hang.** Signing in is fine, uploading a file never finishes.

If you see exactly **this** picture, think of the MTU. With a VPN, a smaller value such as 1,400 often helps.

::: mistake
Blocking all of ICMP in the firewall, "because of ping". The important message "packet too large" also comes over ICMP. Block it, and you'll get exactly these ghosts. Leave at least these messages through.
:::

### Longest prefix match, and a checksum
The rule of the most precise line, as a program:

```run
import ipaddress
table = {"0.0.0.0/0": "provider", "10.0.0.0/16": "company router", "10.0.1.0/24": "directly"}
def way(ip):
    fits = [ipaddress.ip_network(n) for n in table if ipaddress.ip_address(ip) in ipaddress.ip_network(n)]
    best = max(fits, key=lambda n: n.prefixlen)
    return f"{len(fits)} fit, {best} wins: {table[str(best)]}"
for ip in ["10.0.1.9", "10.0.77.3", "8.8.8.8"]:
    print(f"{ip:<10}", way(ip))
```

How does a router notice that a packet was damaged on the way? The sender adds up the header in pieces of 16 bits, and writes the result beside it: the **checksum**. Whoever receives it adds up again. If it doesn't fit, the packet goes into the bin, and TCP will send it again.

```run
def checksum(data):
    total = sum(int.from_bytes(data[i:i + 2]) for i in range(0, len(data), 2))
    while total >> 16: total = (total & 0xFFFF) + (total >> 16)
    return ~total & 0xFFFF
good = bytes.fromhex("45000073000040004011c0a80001c0a800c7")
bad = bytes([good[0] ^ 4]) + good[1:]                     # one bit flipped on the way
print("sent with:   ", hex(checksum(good)))
print("recalculated:", hex(checksum(bad)), "-> thrown away" if checksum(bad) != checksum(good) else "")
```

On the wire itself Ethernet uses a stronger one, called **CRC**. It also finds several wrong bits next to each other.

### A "stupid" question: who decides the best way, then?
Nobody for all of it. Each router only knows the next step and tells its neighbours what it knows. If a cable breaks, word gets round, and the next packets take another way.

## Check yourself
::: ask A table has lines for 10.0.0.0/8 and 10.5.0.0/16. Which one counts for 10.5.7.9?
10.5.0.0/16. It's more precise.
:::
::: ask Why does your laptop not need to know the way to Google?
It only knows one line: everything unknown goes to the gateway. The next router takes care of the rest, and so on.
:::
::: ask What does the TTL in an IP packet do?
It counts down at each router. At 0 the packet is thrown away. So nothing can run in circles for ever.
:::
::: ask Small requests work over the VPN, and large uploads hang. What do you suspect?
The MTU. The VPN needs room for its own envelope, so full packets no longer fit.
:::
::: ask Interview: what's the difference between OSPF and BGP?
OSPF works inside one organisation and looks for the shortest way. BGP works between organisations, and there contracts and money count more than distance.
:::
::: try Look at your own routing table. Where does the line with `default` or `0.0.0.0` lead?
To your router. It's the same address you found in chapter 5.
:::

::: remember
Each router knows only the next step, and the most precise line wins. 1,500 bytes fit into one packet, 1,460 of them are yours.
:::
