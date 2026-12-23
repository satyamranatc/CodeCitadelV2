# Anycast, Edge and Zero Trust
part: Advanced Networking Concepts
> One address in three hundred cities, code that runs next door to the user, and a new answer to the question of whom you can trust.
---
You dial 112. The same number everywhere, and still nobody in Chennai answers when you call from Indore. The nearest one picks up. On the internet, there are addresses like this too.

## Anycast Networking
Normally an IP address belongs to exactly one machine. But `1.1.1.1` answers in Mumbai, in Delhi and in New York, each time in a few milliseconds. How can that be?

With **anycast**, many machines in many cities announce **the same address**. The routers do what they always do: they take the shortest way. So everyone lands at the nearest one.

@art net
{"nodes":[["a","Asha, Indore","phone",56,52],["b","Ben, Berlin","laptop",56,172],["m","1.1.1.1, Mumbai","server",196,52],["f","1.1.1.1, Frankfurt","server",196,172],["n","1.1.1.1, New York","server",316,112]],"links":[["a","m"],["b","f"],["a","f"],["b","n"],["m","n"],["f","n"]],"routes":[{"name":"Asha","path":["a","m"],"back":true,"say":"For her, Mumbai is the shortest way."},{"name":"Ben","path":["b","f"],"back":true,"say":"The same address, but for him it's Frankfurt."},{"name":"Mumbai is down","path":["a","f"],"back":true,"say":"Mumbai no longer announces the address. Asha lands in Frankfurt: slower, but it works, and without anyone changing anything."}]}
One address, many houses.
@end

| | One sender reaches | Example |
|---|---|---|
| **Unicast** | exactly one | your website on a VPS |
| **Broadcast** | all in the network | DHCP, ARP |
| **Multicast** | everyone who has signed up | TV in the provider's network |
| **Anycast** | the nearest of many | DNS, CDN |

::: class
You dial 100 for the police. Everywhere in the country it's the same number, and yet you always reach the station nearest to you.
:::

Anycast also helps against attacks: a flood from all over the world is spread over all the cities, instead of hitting one.

## Edge Computing
A CDN has **copies** near the user. The next step: **your code** runs there as well. That's **edge computing**.

@art timeline
{"max":260,"unit":"ms","lanes":[{"name":"Server in the USA","note":"user in India","blocks":[["way",0,110,1],["work",110,20,4],["way back",130,110,1]]},{"name":"Edge in Mumbai","note":"no database needed","blocks":[["",0,10,1],["work",10,20,4],["",30,10,1]]},{"name":"Edge in Mumbai, database in the USA","note":"three queries, oh dear","blocks":[["",0,6,1],["query",6,80,3],["query",86,80,3],["query",166,80,3],["",246,10,1]]}]}
Look at the last line. Computing near the user only helps if the data is there too. (Simplified times.)
@end

**It fits for:** checking a login token, sending people to the right language, A/B tests, small changes to headers, showing a finished answer.

**It doesn't fit for:** anything that needs the database many times. Such code belongs **near the database**, not near the user. That's why Vercel lets you choose the region of your functions.

## Zero Trust Networking
In the old days, companies were built like castles: a thick wall on the outside, and inside everyone trusted everyone. Whoever was in the office network could get everywhere.

But today people work from home, the programs are in the cloud, and one stolen password is enough to be "inside". Then the thief can walk through all the rooms.

@art compare
{"left":{"title":"The castle","sub":"Inside = trusted","points":["One check at the gate","VPN, and everything is open","One thief inside, all is lost"]},"right":{"title":"Zero trust","sub":"Never trust, always check","points":["Check with every single request","Only what this person needs","The place you come from doesn't count"]}}
Not the network decides whether you may come in, but who you are.
@end

With every request, three questions are asked:

1. **Who is it?** Login with a second factor.
2. **With which device?** Is it known and up to date?
3. **Do they need this?** Only this one program, and not the whole network.

Between servers it's done in the same way: both show a certificate (**mTLS**, mutual TLS), so that "orders" knows that it's really "payments" calling.

::: class
The old office: once past the guard, every door is open. The hotel: your card opens your room and the gym, and no other door, even if you're already in the corridor.
:::

### And in your small project?
You can have the spirit of it for free: each service gets its own database user with as few rights as possible. Every API checks the login itself, even the "internal" one. And secrets have an expiry date.

::: mistake
"This API is only used internally, so it needs no login." Internal addresses become known, and a security hole in another program is enough to reach them. Many big data thefts happened exactly like this: one small way in, and behind it no more doors.
:::

### A "stupid" question: if I'm in the office network, why must I still prove who I am?
Because somebody who has once climbed through the window is also "inside". Zero Trust means: each room asks for the key, not only the front door. Annoying, and right.

## Check yourself
::: ask How do the routers know which machine with 1.1.1.1 is meant?
They don't. For them there are only several ways to the same address, and they take the shortest.
:::
::: ask Your function makes five database queries, and the database is in Mumbai. Where should it run?
In Mumbai. One long way to the user is better than five long ways to the database.
:::
::: ask Anycast and TCP: what could go wrong?
If the way changes in the middle, the packets reach another machine that doesn't know the conversation. It's rare, and large networks have ways of dealing with it.
:::
::: ask What can't an edge function do well?
Long calculations, large libraries, and many questions to a database that is far away.
:::
::: ask Interview: explain zero trust in one sentence.
Being in the office network doesn't count: every request has to show who it is and whether it may.
:::
::: try Go to `https://1.1.1.1/cdn-cgi/trace`. What's behind `colo`?
The airport code of the city whose machine has answered you, for example BOM for Mumbai or MAA for Chennai.
:::

::: remember
Anycast: one address, the nearest answers. Edge: code near the user, but only if the data is there too. Zero trust: check every time.
:::
