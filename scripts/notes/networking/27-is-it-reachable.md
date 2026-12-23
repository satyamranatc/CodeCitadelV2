# ping, traceroute and dig: Is It Reachable?
part: Networking Commands and Tools
> "It doesn't work" isn't an answer. With five small commands you find out where the way breaks off, in under a minute.
---
The neighbour isn't opening. Is he out? Is the bell broken? Or are you standing at the wrong house? First you knock. Then you look at the name plate. In that order.

## ping
**ping** asks one question: are you there? And it measures how long the answer takes. This is real:

```bash
$ ping -c 4 example.com
PING example.com (172.66.147.243): 56 data bytes
64 bytes from 172.66.147.243: icmp_seq=0 ttl=58 time=30.281 ms
64 bytes from 172.66.147.243: icmp_seq=1 ttl=58 time=31.029 ms
64 bytes from 172.66.147.243: icmp_seq=2 ttl=58 time=24.511 ms
64 bytes from 172.66.147.243: icmp_seq=3 ttl=58 time=24.563 ms

4 packets transmitted, 4 packets received, 0.0% packet loss
round-trip min/avg/max/stddev = 24.511/27.596/31.029/3.070 ms
```

@art lines
{"title":"How to read it","rows":[["example.com (172.66.147.243)","DNS works: the name became an address"],["time=24.511 ms","One round trip. This is your latency"],["0.0% packet loss","Everything came back. From 1 or 2% on, calls begin to stutter"],["stddev = 3.070 ms","How much it varies. This is jitter, important for video"]]}
On Windows, ping stops after four by itself. On Mac and Linux, use -c 4 or Ctrl + C.
@end

::: class
A shout into the valley: "Hello!" You count until the echo comes. If none comes, either nobody is there, or somebody has heard you and doesn't want to answer.
:::

::: mistake
"ping doesn't answer, so the server is down." Many servers and firewalls simply don't answer pings, although the website runs perfectly. No echo is only a hint, and not a proof. Then try the port itself.
:::

## traceroute / tracert
ping says **how long**. **traceroute** shows **which way**, stop by stop. On Windows it's called `tracert`.

How does it do that? With a trick. Every packet carries a number, the **TTL**. Each router takes one away. At zero it throws the packet away, and reports it to the sender, with its own address.

@art wire
{"actors":[["You","laptop"],["Router 1","router"],["Router 2","router"],["Target","server"]],"steps":[[0,1,"TTL 1","The packet may only live for one stop."],[1,0,"expired here","Router 1 reports. Now you know the first stop."],[0,2,"TTL 2","The next one gets one stop further."],[2,0,"expired here","And now you know the second."],[0,3,"TTL 3","And so on, always one more."],[3,0,"arrived","The target answers. The map is finished."]]}
It sends packets that are meant to fail, and learns from each failure.
@end

```text
 1  192.168.1.1        2.1 ms     your router
 2  100.64.0.1         9.8 ms     your provider
 3  203.0.113.21      22.4 ms     Mumbai
 4  * * *                         doesn't answer, but passes it on
 5  172.66.147.243    27.9 ms     arrived
```

(An example with invented stops in between, because real ones would show where somebody lives.)

- A line with `* * *` in the middle is harmless, as long as it goes on after it.
- Nothing but stars until the end: here the way breaks off.
- A big jump in the time, which then **stays**: there's the long or the overloaded part.

## ipconfig / ifconfig
Before looking for the mistake outside: are you in the network yourself?

| System | Command |
|---|---|
| Windows | `ipconfig`, with everything: `ipconfig /all` |
| Mac | `ifconfig en0` |
| Linux | `ip addr` (the old one is `ifconfig`) |

Look at three things. Do you have an address at all? Does it begin with `169.254` (bad, no DHCP)? Is there a gateway?

Two useful extras on Windows: `ipconfig /flushdns` empties the DNS memory, and `ipconfig /release` with `ipconfig /renew` fetches a new address.

## nslookup
Asks the DNS. It exists on every system, also on Windows:

```bash
$ nslookup example.com 1.1.1.1
Server:     1.1.1.1
Address:    1.1.1.1#53

Non-authoritative answer:
Name:    example.com
Address: 172.66.147.243
Address: 104.20.23.154
```

The second value says **whom** you're asking. So you can compare your provider with Cloudflare. If only one of them has the new address, you've found the reason.

## dig
The tool of the professionals, on Mac and Linux. It shows everything, or only exactly what you want:

```bash
$ dig example.com A +short
172.66.147.243
104.20.23.154

$ dig example.com NS +short
elliott.ns.cloudflare.com.
hera.ns.cloudflare.com.
```

| You want | Command |
|---|---|
| just the address | `dig example.com +short` |
| the e-mail servers | `dig example.com MX +short` |
| the whole way from the root | `dig +trace example.com` |
| ask somebody else | `dig @8.8.8.8 example.com` |

## Put together: the one-minute test
@art graph
{"nodes":["The website doesn't open","ping 1.1.1.1","Your Wi-Fi or provider","nslookup the name","DNS is the problem","On to the port: next chapter"],"links":[[0,1,""],[1,2,"no answer"],[1,3,"answers"],[3,4,"no address"],[3,5,"address"]]}
1.1.1.1 is a good target, because it needs no DNS and practically always answers.
@end

### A "stupid" question: ping doesn't answer. So the server's dead?
Not necessarily. Many simply refuse to answer pings, and are perfectly fine. Ask at the real door, with `curl`. Only if that's silent too does it get interesting.

## Check yourself
::: ask `ping 1.1.1.1` works, but `ping example.com` says "cannot resolve". What's broken?
DNS. The network is fine, only names aren't being translated.
:::
::: ask In traceroute, stop 6 shows stars, and stop 7 answers. Is stop 6 broken?
No. It passes everything on, it just doesn't report back.
:::
::: ask ping says 'Request timed out', but the website opens. How can that be?
Many servers and firewalls ignore ping on purpose. It's a hint, not proof.
:::
::: ask What does `time=230 ms` tell you about where the server is?
Probably far away, such as in the USA. Inside India 10 to 50 ms are normal.
:::
::: ask Interview: how does traceroute find the routers on the way?
It sends packets with TTL 1, 2, 3 and so on. Each router takes one off, and the one where it reaches 0 reports back.
:::
::: try Ping a server in India and one in the USA. How many times longer does it take?
Often five to ten times. That's distance, and you can't optimise it away. You can only move closer.
:::

::: remember
ping: how long. traceroute: which way. ipconfig: do I have an address? nslookup and dig: what does the name say?
:::
