# When Things Go Wrong: Timeouts, Retries and Limits
part: APIs from the Inside
> Networks drop, servers stall, users double-click. How good APIs and good clients survive it: timeouts, retries with backoff, idempotency keys, rate limits and caching.
---
## Everything fails, sometimes
On your laptop, every API call works. In the real world, with a lakh users on 4G in moving trains, some calls always fail:

- The phone loses signal halfway.
- The server is restarting for a deployment.
- The database is slow for ten seconds.
- A user presses "Pay" three times because nothing happened.

You can't stop failures. You can only decide **what happens when they come**. Five tools do almost all of the work.

## 1. Timeouts: don't wait forever
By default, many HTTP clients will wait a very long time for an answer. If the other side hangs, your code hangs, and your users stare at a spinner.

Always set a time limit. In the browser:

```js
const res = await fetch("/api/report", { signal: AbortSignal.timeout(8000) });
```

How long? Longer than a normal answer, shorter than a user's patience. A list: 5 seconds. A big report: 30 seconds. And show the user something better than an endless spinner.

::: class
A timeout is the teacher who says: "If the bus isn't here by 8:15, we start without it." Without that rule, the whole class waits forever for one bus.
:::

## 2. Retries: try again, but politely
Some failures go away by themselves: a dropped packet, a server restarting. Trying again a moment later often works. But **not every failure** is worth retrying:

| Answer | Retry? | Why |
|---|---|---|
| Timeout, connection reset | Yes | Probably a passing hiccup |
| 502, 503, 504 | Yes | The server or proxy is busy or restarting |
| 429 Too Many Requests | Yes, after the time in `Retry-After` | You were told to wait |
| 400, 401, 403, 404, 422 | **No** | The same request will fail the same way |
| 500 | Carefully, once at most | It might be a bug, not a hiccup |

### Backoff and jitter
If a server is struggling and 10,000 phones all retry **at once**, every second, they knock it down again. So good clients wait longer each time (**exponential backoff**) and add a little randomness (**jitter**) so they don't all come back at the same moment:

```run
import random
random.seed(7)

def wait_before(attempt, base=0.5, cap=30):
    plain = min(cap, base * 2 ** attempt)            # 0.5, 1, 2, 4, 8 ...
    return plain, random.uniform(0, plain)           # "full jitter": anywhere up to it

for attempt in range(6):
    plain, jittered = wait_before(attempt)
    print(f"try {attempt + 2}: wait up to {plain:>5.1f} s -> this phone waits {jittered:.2f} s")
```

Now let's see why jitter matters. 1,000 phones fail at the same second and retry:

```run
import random
random.seed(1)
phones = 1000
same = [1.0] * phones                                 # everyone waits exactly 1 s
spread = [random.uniform(0, 1.0) for _ in range(phones)]
busiest = lambda times: max(sum(1 for t in times if b / 10 <= t < (b + 1) / 10 + (b == 9) * 0.01) for b in range(10))
print("No jitter:   all", phones, "come back in the same 0.1 s window")
print("With jitter: the busiest 0.1 s window has", busiest(spread), "phones")
```

## 3. Idempotency keys: the double payment problem
This is the scariest case. A user taps **Pay ₹499**. The request reaches the server, the payment goes through, but the answer is lost in a tunnel. The app sees a timeout. Should it retry?

- If it retries, and POST makes a new payment each time, the user pays **twice**.
- If it doesn't, the user might think it failed and never get the order.

The fix: the app makes up a unique **idempotency key** for this one tap, and sends it with every try. The server remembers keys it has already handled, and for a repeat it returns the **same answer** instead of doing it again:

```run
import uuid

payments, seen = [], {}

def pay(amount, key=None):
    if key in seen:                                   # a retry of something already done
        return seen[key], "(the same answer again, nothing charged)"
    payments.append(amount)
    answer = {"paymentId": len(payments), "amount": amount}
    if key: seen[key] = answer
    return answer, "(charged)"

print("Without a key, the app retries twice:")
for _ in range(3): print("  ", *pay(499))
print("  total charged:", sum(payments))

payments.clear()
key = str(uuid.uuid4())                               # made once, when the user taps
print("With a key, the app retries twice:")
for _ in range(3): print("  ", *pay(499, key))
print("  total charged:", sum(payments))
```

Stripe and Razorpay both support this with a header like `Idempotency-Key`. Any API that moves money should.

## 4. Rate limits: one person can't drown the shop
A free API with no limits will be found by a script that calls it a million times. A **rate limit** says: each key (or user, or IP) may make only so many requests per minute. Over the limit, the answer is **429**, with `Retry-After`.

The most common way to count is a **token bucket**: a bucket holds up to 5 tokens, refills 1 token a second, and every request takes one. Bursts are fine, a flood isn't:

```run
class Bucket:
    def __init__(self, size, per_second):
        self.size, self.rate, self.tokens, self.last = size, per_second, size, 0.0
    def allow(self, now):
        self.tokens = min(self.size, self.tokens + (now - self.last) * self.rate)
        self.last = now
        if self.tokens >= 1:
            self.tokens -= 1
            return "200"
        return "429"

b = Bucket(size=5, per_second=1)
burst = [b.allow(0.0) for _ in range(8)]                 # 8 requests at the same moment
print("8 at once:     ", burst)
print("2 s later:     ", [b.allow(2.0) for _ in range(3)])
print("one per second:", [b.allow(t) for t in (3.0, 4.0, 5.0, 6.0)])
```

Five go through at once, then it says 429. After a pause, the bucket has refilled a little. A calm, steady user never notices the limit.

## 5. Caching: the fastest call is no call
If the answer hasn't changed, don't fetch it again. HTTP has this built in:

- `Cache-Control: max-age=60`: "keep it for 60 seconds, don't even ask."
- `ETag: "v42"`: a fingerprint. Next time the client sends `If-None-Match: "v42"`, and if nothing changed the server answers **304 Not Modified** with no body.

```run
import hashlib, json

products = [{"id": 7, "name": "Blue umbrella", "price": 499}]
etag = lambda: hashlib.md5(json.dumps(products).encode()).hexdigest()[:8]

def get_products(if_none_match=None):
    if if_none_match == etag(): return 304, b""
    return 200, json.dumps(products).encode()

status, body = get_products(); tag = etag()
print("first:          ", status, len(body), "bytes")
status, body = get_products(tag)
print("again:          ", status, len(body), "bytes")
products[0]["price"] = 449; status, body = get_products(tag)
print("after a change: ", status, len(body), "bytes")
```

Never cache answers that belong to one person (marks, balance) in a shared cache. Mark them `Cache-Control: private` or `no-store`.

## Put together: a good client
@art flow
{"items":[["Set a timeout","Never wait forever"],["On failure, look at the kind","4xx: show the error. Timeout, 5xx, 429: maybe retry"],["Retry with backoff and jitter","At most 3 or 4 times"],["Send an idempotency key with anything that changes money or data","So a retry can't do it twice"],["Tell the user honestly","'Still trying…', then 'Couldn't reach the server. Try again.'"]]}
The same recipe works for a React app, a mobile app or a backend calling another service.
@end

::: mistake
Retrying everything, forever, with no delay. A small outage becomes a big one: every client hammers the server the moment it tries to stand up again. This has a name, a **retry storm**, and it has taken down very large companies.
:::

### A "stupid" question: I pressed "Pay" twice. Do I pay twice?
If somebody forgot this chapter, yes. With an idempotency key both presses carry the same number, and the server says: "I've got that one already." Look out for it when you build one yourself.

## Check yourself
::: ask Which of these should a client retry automatically: 404, 503, a timeout, 422?
503 and the timeout. 404 and 422 will fail the same way again.
:::
::: ask Why add random jitter to the retry delay?
So that thousands of clients who failed at the same moment don't all retry at the same moment and knock the server down again.
:::
::: ask A Pay request times out. Why is retrying dangerous, and what makes it safe?
The first request may have succeeded, and the answer was only lost, so a retry could charge twice. An idempotency key sent with every try lets the server recognise the repeat and return the first result.
:::
::: ask What does 429 mean, and what should the client do?
Too many requests: you hit the rate limit. Wait for the time in the Retry-After header (or back off), then try again.
:::
::: ask Interview: how would you design a rate limiter?
A token bucket per user or API key: a maximum burst size and a refill rate. Each request takes a token, an empty bucket returns 429 with Retry-After. With several servers, keep the buckets in a shared store like Redis.
:::
::: try In the Network tab, set the throttling to *Offline*, click something in your project, then go back online.
What does your app show? A spinner forever, an error, or a retry? That's the behaviour this chapter is about.
:::

::: remember
Set a timeout. Retry only what can heal, with backoff and jitter. Never charge twice: use idempotency keys. Limit each caller with a bucket. And don't fetch what hasn't changed.
:::
