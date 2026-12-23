# Monitoring: Know Before Your Users Do
part: Advanced Networking Concepts
> The worst way to hear about a failure is a phone call from a customer. Logs, metrics and traces, and a small set-up that costs nothing.
---
Your scooter has a fuel gauge. You could do without it: when it stops, you know the tank's empty. Only then you're standing on the highway. A page without monitoring drives like this.

## Network Monitoring and Observability
**Monitoring** answers: *is something broken?* **Observability** answers: *why?* For that there are three sources, and each is good at something else.

@art family
{"items":[["Metrics","Numbers over time","How many, how fast, how full","p95 = 240 ms"],["Logs","What exactly happened","One line for each event","order 81 failed: timeout"],["Traces","The way of one request","Through all the services, with times","gateway 5, orders 40, db 190"]]}
Metrics tell you that. Traces tell you where. Logs tell you why.
@end

::: class
Metrics are the thermometer: 39 degrees, something's wrong. The trace is the X-ray: it's the lung. The log is the diary of the patient: "slept in the rain yesterday".
:::

## The four numbers that matter
You could measure thousands. Google recommends beginning with four, the **golden signals**:

| Signal | Question | Example alarm |
|---|---|---|
| **Latency** | How long does an answer take? | p95 above 1 second |
| **Traffic** | How much is going on? | suddenly half as much as usual |
| **Errors** | How much goes wrong? | more than 1% with 5xx |
| **Saturation** | How full are we? | hard disk above 85% |

### Why not simply the average?
Ten answers: nine take 100 ms, and one takes 5,000.

@art bars
{"items":[["Average",590],["p50, the middle one",100],["p95, one of the slowest",5000]]}
The average says 590 ms. Not a single user has experienced that.
@end

**p95** means: 95% of all answers were at least this fast. Behind the other five are real people, and often your best customers, because they have the most data. So always look at p95 or p99.

## Following one request
With several services, you need a number that travels along: a **trace ID**. Each service writes it into its log and passes it on.

@art timeline
{"max":260,"unit":"ms","lanes":[{"name":"Trace 4bf9: GET /orders/81","note":"255 ms in all","blocks":[["gateway",0,255,0],["login",5,20,2],["orders",27,225,1],["stock",32,25,2],["database",60,180,3]]}]}
You see at once: it isn't the network, and not the code. It's one database query.
@end

The common standard for that is **OpenTelemetry**. Tools such as Grafana, Jaeger, Datadog or Sentry read it and draw such pictures.

In a small project, one line for each request is enough to begin with:

```js
app.use((req, res, next) => {
  const id = req.get("x-request-id") ?? crypto.randomUUID(), start = performance.now();
  res.set("x-request-id", id);
  res.on("finish", () => console.log(JSON.stringify({
    id, method: req.method, path: req.path, status: res.statusCode, ms: Math.round(performance.now() - start),
  })));
  next();
});
```

As JSON, so that tools can search in it. And if a user reports an error, you ask for the ID.

## A health check
One address that says whether everything is all right. Load balancers and watchers ask it every few seconds:

```js
app.get("/api/health", async (req, res) => {
  try { await db.command({ ping: 1 }); res.json({ ok: true }); }
  catch { res.status(503).json({ ok: false }); }
});
```

## Your set-up for this evening
1. **A watcher from outside:** UptimeRobot or Better Stack call your address every few minutes and send you a message if it's silent. Free for small projects.
2. **Errors from the code:** Sentry shows every crash, with the line.
3. **Certificate and domain:** have their expiry dates watched too.
4. **One alarm on your phone,** but only for what really needs you right now.

::: mistake
Fifty alarms a day. After a week nobody reads them any more, and the one that matters drowns. An alarm is only good if somebody has to **do** something because of it. Everything else belongs on a page you look at once a day.
:::

And never write passwords, tokens, or complete card numbers into logs. Logs are kept for a long time and read by many.

### Why the average lies
100 requests. 97 are quick and three are terrible.

```run
times = sorted([80 + i % 40 for i in range(97)] + [4000, 6500, 9000])
p = lambda n: times[min(len(times) - 1, int(len(times) * n / 100))]
print("average:", round(sum(times) / len(times)), "ms")
print("p50:", p(50), "ms | p95:", p(95), "ms | p99:", p(99), "ms")
```

Nobody ever waited 290 ms. Most waited 100, and three were close to leaving. p50 and p99 tell you that, and the average hides it.

### A "stupid" question: what's the least I should set up?
One free service that calls your page every five minutes and writes to you when nobody answers. Ten minutes of work, and you'll know before your customers do.

## Check yourself
::: ask The average is 120 ms and p99 is 8 seconds. What does this mean?
One in a hundred waits for at least 8 seconds. Something is badly wrong in certain cases, and the average hides it.
:::
::: ask Why should the watcher not run on your own server?
If the server fails, the watcher fails with it, and nobody tells you.
:::
::: ask What are logs, metrics and traces, each in one sentence?
Logs: what happened, line by line. Metrics: numbers over time. Traces: the way of one request through all services.
:::
::: ask You get 50 alarms a day. What's wrong?
Too many. Soon nobody looks any more. Only wake people for what users feel, and what somebody can do something about.
:::
::: ask Interview: what does 99.9% availability mean in a month?
About 43 minutes of downtime at most. With 99.99% it's only 4.
:::
::: try Build `/api/health` into your project, and let a free service watch it. Then switch the app off for a moment.
How long did it take until you got the message? That's exactly how long your users would have been alone with it.
:::

::: remember
Metrics: that. Traces: where. Logs: why. Look at p95 instead of the average, and only wake yourself for what matters.
:::
