# When the Server Must Speak First
part: APIs from the Inside
> HTTP only lets the client ask. So how does a chat show new messages, or Razorpay tell you a payment is done? Polling, long polling, SSE, WebSockets and webhooks, and when to use which.
---
## The problem: servers can't call you
Everything so far had one rule: **the client asks, the server answers.** The server can never start a conversation. It doesn't even know your phone's address: you're behind a router, NAT and a mobile network.

But a lot of apps need the server to speak first:

- A new chat message arrived.
- The cricket score changed.
- Your Swiggy rider moved.
- Razorpay finished your payment, a minute after you closed the page.

There are five ways around the rule. They're easiest to understand as five ways of waiting for a parcel.

## 1. Polling: "Has it come yet?"
You call the courier every 5 seconds. "Has it come?" "No." "Has it come?" "No."

In code: the client sends a normal GET on a timer.

```js
setInterval(async () => {
  const res = await fetch("/api/messages?after=" + lastId);
  show(await res.json());
}, 5000);
```

Dead simple, works everywhere. But nearly all the calls are wasted, and a message can wait up to 5 seconds.

## 2. Long polling: "Tell me when it comes, I'll hold"
You call once and say: "Don't hang up. Tell me the moment it arrives." The courier keeps the line open, maybe for 30 seconds. If the parcel comes, they say so at once, and you call again. If not, they say "nothing yet" at the end, and you call again.

It's still plain HTTP, but the answer comes almost instantly. Old Facebook chat worked like this.

## 3. Server-Sent Events: a one-way radio
You switch on a radio. The station talks whenever it has news, you just listen. **SSE** keeps one HTTP response open, and the server writes small messages into it, one after another:

```text
HTTP/1.1 200 OK
Content-Type: text/event-stream

data: {"over": 14.2, "score": "112/3"}

data: {"over": 14.3, "score": "116/3"}
```

In the browser it's three lines, and it even reconnects by itself:

```js
const live = new EventSource("/api/score/stream");
live.onmessage = (e) => show(JSON.parse(e.data));
```

Only the server talks. When ChatGPT writes its answer word by word, that's this kind of stream.

## 4. WebSocket: a phone call
You call, and the line stays open. **Both sides** can talk whenever they want. A WebSocket starts as an ordinary HTTP request that asks to "upgrade", and then becomes a two-way pipe for small messages:

@art wire
{"actors":[["Browser","browser"],["Server","server"]],"steps":[[0,1,"GET /chat, Upgrade: websocket","An ordinary HTTP request, with a special wish."],[1,0,"101 Switching Protocols","The server agrees. From now on it isn't HTTP any more."],[0,1,"Asha: hi!","The browser sends whenever it likes."],[1,0,"Ravi: hello","The server sends whenever it likes, without being asked."],[1,0,"Ravi is typing…","Tiny messages, many per second if needed."]]}
One handshake, then a pipe in both directions.
@end

```js
const ws = new WebSocket("wss://chat.shop.in/room/12");
ws.onmessage = (e) => show(JSON.parse(e.data));
ws.send(JSON.stringify({ text: "hi!" }));
```

Chats, multiplayer games, live drawing boards and shared code editors use WebSockets.

## 5. Webhook: "Call my number when it's done"
This one is different: it's **server to server**. You give the courier company *your* phone number. When the parcel is delivered, *they* call *you*.

You register an address of your server with Razorpay: `https://api.shop.in/webhooks/razorpay`. When a payment finishes, Razorpay sends a POST there:

@art wire
{"actors":[["Your server","server"],["Razorpay","office"]],"steps":[[0,1,"Here's my webhook address","Once, in the Razorpay dashboard."],[1,1,"A customer pays","Maybe a minute later. Maybe the customer has closed the app."],[1,0,"POST /webhooks/razorpay","Razorpay calls you, with the payment details and a signature."],[0,0,"Check the signature","Anybody could call this address. Only a correct signature proves it's Razorpay."],[0,1,"200 OK","If you don't answer 200, Razorpay tries again later."]]}
A webhook is an API call in the other direction: the other company is the client, you are the server.
@end

Two rules that everyone learns the hard way:

1. **Check the signature.** Your webhook address is public. Anyone could POST "payment done!" to it. Chapter 8 shows how the signature works.
2. **Expect duplicates.** If your answer gets lost, they send it again. Store the event id and ignore one you've already handled.

## What it costs: let's count
1,000 students wait for one announcement that comes once a minute, over an hour.

```run
people, minutes = 1000, 60
events = minutes                                     # one new message a minute

polling = people * (minutes * 60 // 5)               # everyone asks every 5 seconds
useful = people * events
print(f"Polling every 5 s:   {polling:>9,} requests, {1 - useful / polling:.0%} of them answered 'nothing new'")
print(f"Long polling:        {people * events:>9,} requests, about one per message, plus a few time-outs")
print(f"SSE or WebSocket:    {people:>9,} open connections, {useful:,} small messages pushed")
print(f"Average wait for news with 5 s polling: {5 / 2:.1f} s. With a push: almost 0")
```

Polling isn't evil. For a page that updates once a minute, for 20 users, it's the simplest good answer. The cost grows with users and with how fresh it must be.

## Which one, when?
| Need | Pick | Why |
|---|---|---|
| Updates every minute or so, few users | **Polling** | Nothing new to learn or run |
| A live score, notifications, AI text streaming | **SSE** | Only the server talks, plain HTTP, reconnects alone |
| Chat, games, collaboration | **WebSocket** | Both sides talk often |
| Another company tells your server something | **Webhook** | Their server calls yours |
| A browser that's closed must still be told | **Push notification** | The phone or browser maker delivers it |

::: class
Act it out. One student is the server, five are clients. Polling: every client asks every few seconds, out loud. Then WebSocket: the server just speaks when there's news. The noise in the room is the cost.
:::

::: mistake
Running WebSockets on more than one server and forgetting that they don't share connections. Asha is connected to server 1, Ravi to server 2. Ravi's message reaches server 2, and Asha never hears it. The servers need a shared channel between them, such as Redis Pub/Sub, so that every message reaches every server.
:::

### A "stupid" question: asking every second works too. So what?
For ten people, wonderful, leave it like that! With a hundred thousand, it's a hundred thousand questions a second, and nearly every answer is: "No, nothing new." *Itni baar toh bachche bhi nahi poochhte.*

## Check yourself
::: ask Why can't a server simply send a request to a user's phone?
The phone isn't a server: it doesn't listen on a public address, it sits behind NAT and changes networks. Only a connection the phone opened itself can carry messages back.
:::
::: ask ChatGPT shows its answer word by word. Which technique fits, and why not WebSocket?
SSE, a stream from the server only. The user doesn't type while the answer streams, so a two-way pipe isn't needed, and SSE is plain HTTP.
:::
::: ask Razorpay sends the same webhook twice. Bug or normal?
Normal: they retry if they didn't get your 200 in time. Store each event's id and skip ones you've already processed.
:::
::: ask What's the difference between polling and long polling?
Polling asks on a timer and gets "nothing" at once. Long polling asks once and the server holds the request open until there's news (or a timeout), so news arrives almost instantly with far fewer wasted calls.
:::
::: ask Interview: WebSocket vs SSE vs polling for a live cricket score app with 1 lakh users.
SSE: the data only flows from server to users, it's plain HTTP that works through proxies, and the browser reconnects alone. Polling would waste lakhs of requests. WebSocket works, but its two-way channel isn't needed.
:::
::: try Open a chat website (WhatsApp Web, Slack or Discord) with the Network tab open, filter by *WS* and click the connection. Open *Messages*.
You'll see small frames going both ways as you type and receive. Each line is one WebSocket message.
:::

::: remember
Polling asks again and again, long polling waits on the line, SSE is a radio, WebSocket is a phone call, and a webhook is another server calling yours. Pick the simplest one your users won't notice.
:::
