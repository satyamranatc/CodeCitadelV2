# What Is a Computer Network?
part: Networking Fundamentals
> Two computers that can talk are a network. Four billion people are one too. What a network really is, how big it can get, and who brings it to your home.
---
In your lane there are two houses. You put a string between them and two tins at the ends, and you can talk. Then the neighbours want one too. And the next lane. At some point nobody has *tins* any more, but a plan for where all the strings run. That's a network. The internet is the same thing, only with more lanes.

## Introduction to Computer Networks
You press Enter, and half a second later a page from a computer in Mumbai stands on your screen. Between the two lies no single long cable. Your request was handed on, from machine to machine, perhaps fifteen times.

A **network** is simply: computers that are connected, and that have agreed on how to talk. Both parts matter. A cable alone is no conversation. The agreed rules are called **protocols**, and nearly every chapter here is about one of them.

@art net
{"nodes":[["you","You","laptop",34,90],["r","Router","router",108,90],["isp","Provider","office",182,90],["net","Internet","globe",256,90],["srv","Server","server",326,90]],"links":[["you","r"],["r","isp"],["isp","net"],["net","srv"]],"zones":[[8,36,134,124,"Your home"]],"routes":[{"name":"Ask","path":["you","r","isp","net","srv"],"say":"Your request travels through your router and your provider to a server somewhere in the world."},{"name":"Ask and answer","path":["you","r","isp","net","srv"],"back":true,"say":"The answer comes back in the same way: server, internet, provider, router, you."}]}
The trips a packet can make. You'll meet each of these stops again.
@end

::: class
The post. You write a letter, and it doesn't matter to you which van, train or plane carries it. You only need the right address, and an envelope that the post understands.
:::

## LAN, MAN, WAN
Networks are sorted by how far they reach.

| Short | In full | How far | Example |
|---|---|---|---|
| **LAN** | Local Area Network | a home, a floor, a lab | the computers in your institute |
| **MAN** | Metropolitan Area Network | a city | all branches of a bank in Indore |
| **WAN** | Wide Area Network | countries | the internet is the largest of all |

@art net
{"nodes":[["a","Laptop","laptop",44,62],["b","Printer","office",44,150],["r","Router","router",116,106],["c","City line","hub",196,106],["w","Sea cable","cloud",270,106],["s","New York","server",326,106]],"links":[["a","r"],["b","r"],["r","c"],["c","w"],["w","s"]],"zones":[[8,22,144,196,"LAN: your building"],[158,60,76,110,"MAN"],[240,60,114,110,"WAN"]],"routes":[{"name":"Print","path":["a","r","b"],"say":"LAN only. The page never leaves the building, and works even when the internet is down."},{"name":"Open a US site","path":["a","r","c","w","s"],"say":"LAN, then through the city, then across the sea. Each step is longer, and costs more time."}]}
The same laptop, two trips.
@end

Wi-Fi is no fourth kind. It's only a LAN without a cable, also called **WLAN**.

## Internet vs Intranet
The **internet** is the network of all networks. Anyone can join in. An **intranet** uses the same technology, the same browsers and the same protocols, but only for the people of one company.

@art compare
{"left":{"title":"Intranet","sub":"A company's own house","points":["Only for staff","Holiday requests, salary slips","From outside, only with a VPN"]},"right":{"title":"Internet","sub":"The public street","points":["Open to everyone","codecitadel.in, YouTube, UPI","Everything there must be protected"]}}
The same roads and the same cars. The difference is the gate in front.
@end

The **web** isn't the same as the internet, by the way. The internet is the roads. The web (pages, links, HTTP) is only one of the vehicles on them. E-mail and video calls are others.

## ISP (Internet Service Provider)
Jio, Airtel and BSNL are **ISPs**: companies that connect your home to the rest of the world. They give your router an address, and carry your packets to the next larger network.

Providers are connected to each other as well, at large meeting points called **internet exchanges**. That's how a Jio customer can reach a server at Airtel. So nobody owns the internet. It's an agreement between about a hundred thousand networks.

::: mistake
"The Wi-Fi is full, but nothing loads, so the website is down." Full bars only mean that the way **to your router** is good. The way from there to the provider may be broken. In chapter 27 you'll find out in ten seconds where it really breaks.
:::

### A "stupid" question: is Wi-Fi the internet?
No! Wi-Fi is only the last few metres, from the router to your phone. You can have full Wi-Fi and no internet, if the cable outside is cut. *Tab router ko mat maaro.*

## Check yourself
::: ask You send a file from your phone to a laptop in the same room over Wi-Fi. Do you need the internet?
No. Both are in the same LAN. The router hands the data over directly.
:::
::: ask What is the difference between the internet and the web?
The internet is the network that carries data. The web is one use of it: pages that are fetched with HTTP.
:::
::: ask Is a printer that's connected to your laptop by USB part of a network?
Not by itself. Only one computer can talk to it. If it has its own address in the Wi-Fi, then it is.
:::
::: ask Two branches of a bank, one in Indore and one in Bhopal, share data. LAN, MAN or WAN?
WAN. The line goes over the networks of a provider, across cities.
:::
::: ask Interview: what is a protocol? Give an example from daily life.
Rules that both sides know beforehand. On the phone you say hello, then who you are, and you take turns. HTTP, TCP and DNS are such rules for computers.
:::
::: try Switch off your router's internet line, but leave the Wi-Fi on. What still works?
Everything inside: the printer, files from another computer, and your own project at `localhost`. Everything outside stops.
:::

::: remember
Network = connected + agreed. LAN in the house, MAN in the city, WAN around the world. The ISP is your door to it.
:::
