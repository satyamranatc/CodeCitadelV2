# Firewall, Proxy and VPN
part: Browser Networking and Security
> Three things that stand between two computers. One says no, one speaks for somebody else, and one digs a tunnel.
---
The watchman at the gate of the colony. He has a list: the milkman yes, unknown vans no. And when you're away, a trusted neighbour takes your parcels. A firewall and a proxy, and you've known both since childhood.

## Firewall
A **firewall** stands at the door with a list. For each packet, it looks: from whom, to which port? Then it lets it in, or not.

@art net
{"nodes":[["u","Visitor","laptop",36,50],["h","Stranger","bad",36,166],["f","Firewall","shield",150,108],["w","443: web","server",312,36],["s","22: SSH","key",312,108],["d","27017: DB","database",312,180]],"links":[["u","f"],["h","f"],["f","w"],["f","s"],["f","d"]],"routes":[{"name":"Open the website","path":["u","f","w"],"say":"Port 443 is open to everyone. Come in."},{"name":"Reach the database","path":["h","f"],"stop":true,"say":"Port 27017 isn't on the list. The packet is thrown away, and the stranger doesn't even get an answer."}]}
The rule of every good firewall: everything is forbidden, except what's on the list.
@end

A sensible list for a small web server:

| Port | From where | Why |
|---|---|---|
| 443, 80 | everywhere | the website |
| 22 | only your own address | administration |
| everything else | nobody | nobody needs it |

On Ubuntu that's three lines:

```bash
sudo ufw allow 22/tcp
sudo ufw allow 80,443/tcp
sudo ufw enable
```

Write the line for port 22 **before** you switch it on, or you lock yourself out.

A simple firewall only sees addresses and ports. A **WAF** (web application firewall, for example from Cloudflare) also looks into the HTTP request, and recognises typical attacks.

::: mistake
A MongoDB or Redis on a server with a public address, without a password, "only for a moment". Programs search the whole internet for open doors all day long. Such databases are often found within hours, emptied, and held to ransom.
:::

## Proxy and Reverse Proxy
A **proxy** speaks on behalf of somebody else. The only question is: for whom?

@art net
{"nodes":[["a","Asha","laptop",36,50],["b","Ravi","laptop",36,150],["p","Proxy","shield",122,100],["i","Internet","globe",190,100],["r","Reverse proxy","shield",262,100],["s1","App 1","server",330,50],["s2","App 2","server",330,150]],"links":[["a","p"],["b","p"],["p","i"],["i","r"],["r","s1"],["r","s2"]],"zones":[[6,10,142,192,"Office"],[226,10,130,192,"Your servers"]],"routes":[{"name":"Forward proxy","path":["a","p","i"],"say":"It stands in front of the users. The website only sees the proxy, and the office can decide which sites are allowed."},{"name":"Reverse proxy","path":["i","r","s2"],"say":"It stands in front of the servers. The visitor only sees the proxy, and doesn't know how many machines are behind it."}]}
The forward one hides the users, the reverse one hides the servers.
@end

::: class
The **forward proxy** is an assistant who makes calls for the boss. Nobody learns the boss's number. The **reverse proxy** is the reception of a hospital: you only speak to them, and they send you to the right doctor.
:::

As a web developer you'll use a **reverse proxy** nearly every day. It can do a lot at once:

- answer HTTPS, so that your Node app doesn't have to
- share the work between several servers
- keep copies
- send `/api` to one program, and `/` to another

Nginx, Caddy, Cloudflare and Vercel's edge are all reverse proxies. In chapter 31 you'll set one up.

### The wrong IP address
Behind a proxy your app suddenly sees only one visitor: the proxy. The real address is in a header:

```text
X-Forwarded-For: 203.0.113.7
X-Forwarded-Proto: https
```

In Express you switch it on with `app.set("trust proxy", 1)`. But only if there really is a proxy in front: anyone could send such a header themselves.

## VPN
A **virtual private network** is an encrypted tunnel through the public internet. At the other end you come out as if you were sitting there.

@art net
{"nodes":[["y","You, at home","laptop",40,60],["w","Café Wi-Fi","router",128,60],["v","VPN server","shield",232,60],["o","Office files","database",232,170],["n","Website","globe",326,60]],"links":[["y","w"],["w","v","tunnel"],["v","o"],["v","n"]],"zones":[[180,130,112,86,"Office"]],"routes":[{"name":"Into the office","path":["y","w","v","o"],"say":"The files are only reachable from inside. The tunnel takes you inside."},{"name":"Out to the web","path":["y","w","v","n"],"say":"The café only sees that you're talking to the VPN server. The website sees its address, and not yours."}]}
A tunnel: from outside you can see that there's one, but not what's driving through it.
@end

**What a VPN doesn't do:** it doesn't make you invisible. Whoever runs the VPN now sees what your provider would otherwise see. You only move your trust to somebody else. And against viruses or a false website it doesn't help at all.

### The first rule that fits wins
A firewall reads its list from the top. The order of the lines decides.

```run
import ipaddress
rules = [("allow", "203.0.113.7/32", 22), ("block", "0.0.0.0/0", 22), ("allow", "0.0.0.0/0", 443)]
def ask(ip, port):
    for what, net, p in rules:
        if port == p and ipaddress.ip_address(ip) in ipaddress.ip_network(net): return what
    return "block"                          # nothing fits: the door stays closed
for ip, port, who in [("203.0.113.7", 22, "you, SSH"), ("198.51.100.9", 22, "stranger, SSH"), ("198.51.100.9", 443, "stranger, website"), ("198.51.100.9", 27017, "stranger, database")]:
    print(f"{who:<19} {ask(ip, port)}")
```

Swap the first two rules and you've locked yourself out of your own server. That happens to everybody once.

### A "stupid" question: does a VPN make me invisible?
No. It only moves the point where people can see you: away from the café's Wi-Fi, towards the VPN company. If you sign in to a website, it knows you as before.

## Check yourself
::: ask Is a load balancer a forward or a reverse proxy?
A reverse proxy. It stands in front of the servers and shares out the requests.
:::
::: ask Your app stands behind Nginx on the same machine. Should port 3000 be open to the outside?
No. Only 80 and 443. Let your app listen on `127.0.0.1:3000`, and then only Nginx can reach it.
:::
::: ask What does stateful mean for a firewall?
It remembers who started talking. If you asked, the answer may come in, without a rule of its own.
:::
::: ask Does a VPN make you anonymous?
No. Your provider sees less, but the VPN company now sees it. And if you sign in somewhere, they know you anyway.
:::
::: ask Interview: forward proxy or reverse proxy?
The forward one stands on the side of the users, like at school, and fetches for them. The reverse one stands in front of the servers, like Nginx, and receives for them.
:::
::: try Which ports are open on your own laptop? Mac: `lsof -nP -iTCP -sTCP:LISTEN`. Windows: `netstat -ano | findstr LISTENING`.
You'll probably be surprised at how many programs are waiting. Those with `127.0.0.1` can only be reached from your own machine.
:::

::: remember
Firewall: who may come in. Forward proxy: speaks for the users. Reverse proxy: speaks for the servers. VPN: a tunnel to another place.
:::
