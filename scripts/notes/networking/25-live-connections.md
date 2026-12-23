# WebSockets, SSE and Webhooks
part: Web Application Networking
> HTTP only answers when asked. So how does a new message show up without reloading the page? Three ways, and when to take which.
---
You've ordered a parcel. You can run to the door every five minutes and look. Or there's a bell. For twenty years, web pages ran to the door. Then they got bells, three kinds of them.

## The problem: the server can't call you
In HTTP the client always begins. If there's a new message for you, the server can't do anything. It has to wait until you ask.

The simplest solution: ask again and again. That's **polling**.

@art wire
{"actors":[["Chat","phone"],["Server","server"]],"steps":[[0,1,"anything new?","The app asks every three seconds."],[1,0,"no","A whole request for a no."],[0,1,"anything new?","And again."],[1,0,"no","With a thousand users that's over 300 requests each second, nearly all for nothing."],[0,1,"anything new?","At last."],[1,0,"yes: \"Hi!\"","And even so, up to three seconds late."]]}
"Are we there yet?" Children in the back seat know this method well.
@end

Don't laugh at it: for something that changes every few minutes, polling is completely fine, and the easiest to build.

## WebSockets
A **WebSocket** is a line that stays open, and both can speak at any time. It begins as ordinary HTTP and then changes its language:

@art wire
{"actors":[["Chat","phone"],["Server","server"]],"steps":[[0,1,"GET /chat, Upgrade: websocket","An ordinary request, with a wish."],[1,0,"101 Switching Protocols","The server agrees. From now on it's no longer HTTP."],[0,1,"\"Hello everyone\"","The app can send whenever it wants."],[1,0,"\"Ravi: Hi!\"","And the server too, without being asked."],[1,0,"\"Meera is typing\"","As often as it wants. Only a few bytes each."]]}
Like a telephone call: dial once, and then both talk.
@end

```js
const ws = new WebSocket("wss://chat.example.com");
ws.onmessage = (e) => show(JSON.parse(e.data));
ws.onopen = () => ws.send(JSON.stringify({ text: "Hello everyone" }));
```

`wss://` is the encrypted version, like `https`. Connections break off, so in real apps you must connect again by yourself. Libraries such as **Socket.IO** do that for you.

Good for: chat, games, working on one document together.

## Server-Sent Events (SSE)
Often only **the server** has something to say: a live score, a progress bar, the answer of an AI, word by word. For that **SSE** is enough: one ordinary HTTP answer that never ends.

@art wire
{"actors":[["Page","browser"],["Server","server"]],"steps":[[0,1,"GET /score","An ordinary request."],[1,0,"Content-Type: text/event-stream","The answer begins, and stays open."],[1,0,"data: India 112/2","A line each time something happens."],[1,0,"data: India 118/2","And another."],[1,0,"data: India 118/3","If the line breaks, the browser connects again by itself."]]}
Like radio: one speaks, and everyone listens.
@end

```js
const score = new EventSource("/score");
score.onmessage = (e) => { document.title = e.data; };
```

## Webhooks
The last one is between two **servers**. A customer pays at Razorpay. How does your shop find out? You give Razorpay an address, and it calls **you**. That's a **webhook**.

@art wire
{"actors":[["Customer","user"],["Razorpay","office"],["Your shop","server"]],"steps":[[0,1,"pays 499 rupees","This happens on their page, not on yours."],[1,2,"POST /webhooks/pay","Razorpay calls your server: payment 81 was successful."],[2,2,"checks the signature","Is it really from Razorpay? Anyone could send a POST to this address."],[2,1,"200 OK, at once","Confirm quickly, and do the long work afterwards. Otherwise they think it failed, and send it again."]]}
"Don't call us, we'll call you."
@end

**Three rules for webhooks:** check the signature. Answer quickly. And expect the same message **twice**, so remember the number of each one you've handled.

## Which one when?
| You need | Take |
|---|---|
| something new every few minutes | polling |
| the server tells, the user listens | **SSE** |
| both talk, all the time | **WebSocket** |
| another company tells your server | **webhook** |
| video and sound between two people | WebRTC |

::: mistake
WebSockets on a host that only runs short functions, such as many serverless plans. The function ends, and with it the line. For that you need a server that keeps running, or a service such as Pusher, Ably or Supabase Realtime.
:::

### What asking again and again costs
1,000 people wait for a message that comes once a minute.

```run
people, minutes = 1000, 60
polling = people * minutes * 60 // 2        # everyone asks every 2 seconds
pushed = people * minutes                   # the server speaks up once a minute
print(f"polling:   {polling:>9,} requests an hour, {1 - pushed / polling:.0%} of them for nothing")
print(f"WebSocket: {pushed:>9,} small messages an hour, over {people:,} open lines")
```

### A "stupid" question: should I take WebSockets for everything, then?
No. An open line costs something for every guest, even when nobody's talking. For "new message", yes. For a price list that changes once a day, asking is quite enough.

## Check yourself
::: ask ChatGPT writes its answer word by word. Which technique fits?
SSE, or a streamed HTTP answer. The question is one ordinary request, and after that only the server talks.
:::
::: ask How does a WebSocket get through the firewall?
It uses the ordinary port 443 and begins as an HTTP request. From outside it looks like any website.
:::
::: ask A payment at Razorpay is done. How does your server learn about it?
With a webhook. Razorpay calls an address of yours. Check the signature, since anyone could call it.
:::
::: ask Your webhook gets the same event twice. Is that a bug?
No, that's normal: better twice than never. Store the number of the event, and ignore it the second time.
:::
::: ask Interview: what has to be different with WebSockets if you have several servers?
Asha is connected to server 1 and Ravi to server 2. They need a channel between them, such as Redis Pub/Sub, so that messages reach both.
:::
::: try In the Network tab, choose *WS* (or *Socket*) and open a chat on the web. What do you see?
A single request with status 101, and under *Messages* every single message in both directions.
:::

::: remember
Polling asks, SSE tells, WebSocket talks, a webhook calls back.
:::
