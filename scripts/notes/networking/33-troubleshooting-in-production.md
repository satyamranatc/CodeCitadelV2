# Troubleshooting: The Website Is Down
part: Production and Deployment Networking
> It's 9 in the evening, the phone rings, nothing works. A calm plan from bottom to top, and the ten faults that are behind almost everything.
---
It's 9 in the evening. The phone rings: "Your page isn't working!" Your heart beats, your fingers want to change *something*. Now the most important skill of all: hands off, and think.

## Production Network Troubleshooting
The worst thing you can do is guess and change three settings at once. The best: follow the way of the request, and find the **first** stop at which it breaks.

@art flow
{"items":[["1. Only me, or everyone?","Phone with mobile data, or a friend in another city"],["2. DNS","dig shop.in +short: does the right address come?"],["3. Network","ping, or better: nc -zv shop.in 443"],["4. TLS","curl -v https://shop.in: is the certificate valid?"],["5. HTTP","curl -i: which status? Who is answering: the CDN, Nginx, or the app?"],["6. App and database","Logs, memory, hard disk"]]}
From bottom to top. If a stop is fine, you never have to look below it again.
@end

::: class
No water from the tap. You don't tear open the wall at once. Do the neighbours have water? Is the main tap open? The tank full? One stop after the other, and you find the valve.
:::

The plan, in the order you should follow:

@art order
{"items":["Ask: is it only me, or everyone?","Does the name give the right address?","Is port 443 open?","Is the certificate valid?","Which status code comes back?","What does the log of the app say?"]}
In a real emergency you'll be glad that your hands know the order.
@end

## What does the status tell you?
| You see | Where to look |
|---|---|
| `Could not resolve host` | DNS: expired domain? Record deleted? |
| Timeout | Firewall, security group, machine off |
| `Connection refused` | Nginx isn't running |
| Certificate error | Renewal failed |
| **502** | Nginx runs, the app behind it doesn't |
| **504** | The app is too slow, often the database |
| **503** | Overloaded, or closed for repairs |
| **500** | A mistake in the code: read the log |
| **429** | Rate limit, yours or somebody else's |
| Endless redirects | HTTP and HTTPS send each other round in circles |

## On the server
```bash
systemctl status nginx
sudo tail -n 50 /var/log/nginx/error.log
pm2 logs --lines 50
ss -tlnp
df -h
free -m
```

Is Nginx running? What does it complain about? What does the app say? Who's listening where? Is the disk full? Is the memory used up?

**A full hard disk** is one of the most common and least expected reasons. Then no program can write anything any more, and you get the strangest errors everywhere.

## Three stories from real life
**"Only some users can't get in."** The day before, the DNS was changed. Some resolvers still have the old address, and the old server is already switched off. Lesson: lower the TTL before, and leave the old one running.

**"Every 90 days everything breaks."** The certificate. The renewal has been failing for weeks, because someone closed port 80. Lesson: have the expiry date watched.

**"It's fast for us and slow for customers."** The team sits in Mumbai, right next to the server. Customers in Europe need four round trips of 130 ms before the first byte. Lesson: CDN, and test from other places.

## When the fire is out
1. **First repair, then understand.** If the last version worked, go back to it. Looking for the reason can wait until tomorrow.
2. **Tell the users** early and in plain words, even if you don't know the reason yet.
3. **Write it down:** what happened, when was it noticed, what was the reason, what prevents it next time? Without blaming anyone. This is called a **postmortem**.

::: mistake
Changing five things at once, and suddenly it works. Now you don't know which one it was, and what you've broken with the other four. One change, one test, one note. It feels slower and is much faster.
:::

### A "stupid" question: may I just restart everything?
If people are waiting, yes. But first save the logs, a minute's enough for that. Otherwise it's running again, you don't know why, and next Thursday it rings again.

## Check yourself
::: ask 502 from Nginx. Do you need to check DNS?
No. Nginx has answered, so DNS, network and TLS are fine. Look at the app behind it.
:::
::: ask The site works on mobile data, but not in the office Wi-Fi. What do you suspect?
Something in the office: an old DNS answer, a firewall or a proxy. The server is all right.
:::
::: ask The site is slow only in the evening. What do you look at?
Whether the load is higher then: processor, memory, database connections. And whether a backup runs at that time.
:::
::: ask After a deployment there are errors. Search for the cause or go back first?
Go back first. Then everyone can work again, and you search in peace.
:::
::: ask Interview: tell me how you'd go about "the website is down".
From outside to inside. Does it affect everyone? DNS, then ping, port and certificate, then the status code. Then logs on the server. And I ask what was changed last.
:::
::: try Break your own project on purpose: stop Node while Nginx or your dev proxy is running. Which error comes? And then with a wrong host name?
Collect these errors. Next time you'll recognise them at once.
:::

::: remember
Who, where, which first stop? One change at a time. First repair, then understand, then write it down.
:::
