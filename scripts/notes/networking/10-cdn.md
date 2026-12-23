# CDN: A Copy Close to Everyone
part: Internet and DNS
> You can't make light faster. But you can put the file nearer. How a CDN works, what belongs in it, and what must never be in it.
---
Amul doesn't deliver each packet of milk from Anand to your door. It's already at the shop on the corner. The internet does the same with pictures.

## CDN (Content Delivery Network)
From chapter 3 you know: a round trip to the USA costs about 200 ms, and no tariff can change it. A **CDN** solves this in the simplest way there is. It has servers in hundreds of cities, and each keeps a **copy** of your files. The user gets the copy from next door.

@art net
{"nodes":[["u","Asha, Indore","phone",48,160],["e","Edge, Mumbai","store",150,110],["e2","Edge, London","store",250,186],["o","Your server, USA","server",292,44]],"links":[["u","e","10 ms"],["e","o","200 ms"],["e2","o","90 ms"]],"routes":[{"name":"The first visitor","path":["u","e","o"],"back":true,"say":"Mumbai doesn't have the file yet (MISS). It fetches it from the USA once, and keeps a copy."},{"name":"Everyone after","path":["u","e"],"back":true,"say":"The copy is there (HIT). 10 ms instead of 210, and your server doesn't notice anything."}]}
The machines near the user are called edge servers. Your own is the origin.
@end

::: class
You don't drive to the factory for a packet of biscuits. The shop at the corner has some. When its shelf is empty, it orders more, and the next customer finds them there again.
:::

You can see it in the answers of real websites. `example.com` runs behind Cloudflare:

@art lines
{"title":"curl -I https://example.com","rows":[["HTTP/2 200","All good"],["server: cloudflare","Not the real server answers, but the CDN"],["cf-cache-status: HIT","It came from the copy"],["age: 13357","The copy is 13,357 seconds old, almost four hours"],["cf-ray: a6b46cf188fc8032-MAA","MAA is the airport of Chennai. That's where the edge server stands"]]}
Real output, shortened. Try it with a website you like.
@end

### How does Asha land in Mumbai?
Either DNS gives different answers depending on where you ask from, or the same address exists in many cities at once (**anycast**, chapter 37).

## What belongs in the CDN?
| Yes | Careful | Never |
|---|---|---|
| pictures, videos, fonts | the HTML of public pages | "Hello Asha, your balance is…" |
| CSS and JavaScript | answers of public APIs | anything behind a login |

The question is always: **may the next person see the same thing?**

How long a copy may stay is decided by *you*, with a header. Chapter 19 is about that:

```text
Cache-Control: public, max-age=31536000, immutable
```

## It does more than copy
- **Less work:** if 95% are hits, your server only sees every twentieth request.
- **Protection:** a flood of fake requests (**DDoS**) breaks against hundreds of edge servers, and not against your small one.
- **A shorter greeting:** even for things that can't be copied, TCP and TLS are done with the neighbour, which saves round trips.

## The old file problem
You publish a new `style.css`, but the users still see the old one. The copy is still valid!

@art compare
{"left":{"title":"style.css","sub":"Same name, new content","points":["The CDN thinks: I've got that","So does the browser","You have to empty it by hand (purge)"]},"right":{"title":"style.a81f3c.css","sub":"New content, new name","points":["Nobody has ever seen this name","So it's fetched at once","The old one may stay, nobody asks for it"]}}
Vite and Next.js put this code into the name by themselves. That's why they can allow a whole year.
@end

::: mistake
Setting a personal page to `public`. Then the CDN keeps Asha's page, and shows it to Ravi. This has happened to big companies. For everything behind a login: `Cache-Control: private, no-store`.
:::

### Why distance costs time
Light in a glass fibre travels about 2,00,000 km in a second. Nobody can make it quicker. So this is the best possible round trip:

```run
for place, km in [("Mumbai", 600), ("Singapore", 3900), ("Frankfurt", 6700), ("New York", 12500)]:
    trip = 2 * km / 200_000 * 1000
    print(f"Indore - {place:<10} {trip:>5.0f} ms for one round trip, {4 * trip:>5.0f} ms for DNS, TCP, TLS and the question")
```

Real numbers are higher, as cables don't run straight and every router takes its time. A CDN can't make light faster. It only makes the way shorter.

### A "stupid" question: I uploaded a new logo and still see the old one!
The shop on the corner still has yesterday's milk. Give the file a new name, `logo-v2.png` for example. Nobody has that one yet, so it has to be fetched fresh.

## Check yourself
::: ask A user in Indore, the server in Mumbai. Is a CDN still worth it?
Less for the distance, but still for the load and the protection. And as soon as you have users in other countries, it pays off at once.
:::
::: ask What does MISS mean?
The edge server didn't have the file, and had to fetch it from the origin. The next one will probably get a HIT.
:::
::: ask Should the page with a user's own marks lie in the CDN?
No, or only marked as `private`. Otherwise the next person might see them.
:::
::: ask You changed `logo.png`, and everyone still sees the old one. Two ways out?
Clear it in the CDN (purge), or give the file a new name, such as `logo.8f3a.png`. The second is safer, since it also reaches the browsers.
:::
::: ask How does a CDN help during an attack?
It has far more capacity than your server, spread over the world, so it swallows the flood before it reaches you.
:::
::: ask Interview: what's the origin?
Your real server. The CDN only asks it if it doesn't have a fresh copy itself.
:::
::: try Load a big website with the Network tab open, click on a picture and look for `age`, `x-cache` or `cf-cache-status`.
With that you can tell whether it came from a CDN, and how old the copy is.
:::

::: remember
The fastest request is a short one. Copies near the user, new content under a new name, and nothing personal in it.
:::
