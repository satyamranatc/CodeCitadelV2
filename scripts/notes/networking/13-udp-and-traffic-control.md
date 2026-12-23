# UDP, and How TCP Finds Its Speed
part: Transport Layer
> Sometimes late is worse than never. Why video calls don't want TCP, and how a million computers share the same cable without a policeman.
---
A cricket commentator on the radio. If you miss one word, he doesn't repeat it. He carries on, because the next ball is already in the air. Some data has to be like this: better a gap than too late.

## UDP (User Datagram Protocol)
**UDP** is the opposite of TCP. No greeting, no numbers, no confirming, no repeating. It puts ports on the packet and throws it out.

@art wire
{"actors":[["Caller","phone"],["Friend","phone"]],"steps":[[0,1,"Sound, 0.00 s","No handshake. The first packet already carries your voice."],[0,1,"Sound, 0.02 s","Every 20 milliseconds the next little piece."],[0,1,"Sound, 0.04 s","Lost. Nobody asks for it.","lost"],[0,1,"Sound, 0.06 s","It simply goes on. You hear a tiny crackle, or nothing at all."]]}
In a call, an old sound is worthless. It would only arrive in the middle of the next sentence.
@end

::: class
Cricket on the radio. If you miss a word, you don't stop the commentator. The game goes on, and you stay live. With TCP, the commentator would repeat every missed word, and at some point you'd be three overs behind.
:::

## TCP vs UDP
| | TCP | UDP |
|---|---|---|
| Greeting first | yes, one round trip | no |
| Arrives for certain | yes | perhaps |
| In the right order | yes | not necessarily |
| Extra bytes for each packet | at least 20 | 8 |
| Good for | web pages, mail, files, databases | calls, games, live video, DNS |

Why DNS? One short question, one short answer. A handshake would be longer than the whole conversation. If nothing comes back, you simply ask again.

UDP isn't "bad TCP". It's a blank sheet. Whoever wants can build their own rules on top. That's exactly what Google did with **QUIC**, on which HTTP/3 runs today (chapter 36).

## Flow Control
Back to TCP, with a new problem. Your server sends at 1 gigabit, and an old phone can't keep up with processing. If the server didn't care, the phone's memory would run over.

So in every confirmation the receiver says how much **room** it still has. That's the **window**.

@art wire
{"actors":[["Server","server"],["Old phone","phone"]],"steps":[[1,0,"I have room for 4","The receiver says it before anything starts."],[0,1,"1, 2, 3, 4","The server sends four at once, without waiting in between."],[1,0,"got 4, room for 0","The phone is busy. The window is closed."],[0,0,"waits","The server stops, although it could do more."],[1,0,"room for 4 again","The phone has caught up, and it goes on."]]}
Flow control protects the receiver.
@end

## Congestion Control
Now the receiver is quick, but the **road** between them is full. Nobody tells the server so. The routers in the middle simply drop packets when their queue is full. So TCP has to feel its way.

It starts carefully, doubles with every round trip, and from a certain point only goes up by one. If a packet gets lost, it takes that as a sign of a traffic jam, and halves its speed.

@art cwnd
{}
Fast up, then carefully, then half. This saw-tooth runs in every download in the world.
@end

- **Slow start:** 1, 2, 4, 8, 16. In truth that's not slow at all. It only *starts* small.
- **Congestion avoidance:** then only one more each round.
- **Loss:** back to half, and on from there.

This is how millions of strangers share one cable, without anyone giving orders. It only works because everyone is considerate. Newer methods such as **CUBIC** and **BBR** draw a different curve, but follow the same idea.

| | Flow control | Congestion control |
|---|---|---|
| Protects | the receiver | the network |
| Who notices? | the receiver says it | the sender works it out |

### What this means for your website
A new connection begins slowly. In the first round trip, only about **14 KB** fit through. If the most important part of your page fits in there (HTML and a little CSS), something is visible after one round trip. A page of 500 KB needs several, however fast the line may be.

::: mistake
"UDP is faster, so I'll take it for my API." Then you have to build order, repeating and security yourself. For nearly everything on the web TCP is right, or QUIC, where others have already done that work.
:::

### Watch the window grow
Slow start doubles. After the first loss the sender halves, and then climbs carefully, one by one.

```run
window, limit = 1, 64
for trip in range(1, 15):
    lost = window > 40 or trip == 12
    print(f"trip {trip:>2}: {window:>2} {'#' * window}{'  loss!' if lost else ''}")
    if lost: limit = window = max(1, window // 2)
    elif window < limit: window *= 2
    else: window += 1
```

This sawtooth is the shape of nearly every download in the world.

### A "stupid" question: UDP loses things. Why would anyone want that?
In a video call, a lost picture is gone in a blink. If everybody had to wait for it, all of you would stand still. For a bank transfer: TCP, please.

## Check yourself
::: ask Netflix uses TCP, a video call uses UDP. Both are video. Why?
With a film, a few seconds are loaded ahead, so there's time to repeat. In a call, nothing can be loaded ahead, because the future hasn't been spoken yet.
:::
::: ask The sender sends 20 segments at once, and one gets lost. How many does it send next?
About 10. It halves, and then goes up again one by one.
:::
::: ask What's the difference between flow control and congestion control?
Flow control protects the receiver: not faster than it can read. Congestion control protects the network in between.
:::
::: ask How can you build reliability on top of UDP?
Number and confirm in your own program. QUIC does just that.
:::
::: ask Interview: name three things that use UDP, and why.
DNS: one question, one answer. Video calls: an old picture is worthless. Games: the newest position counts, not the last but one.
:::
::: try Start a big download and watch the speed in the first few seconds.
It climbs, instead of starting at full speed. You're watching slow start.
:::

::: remember
TCP: complete. UDP: now. Flow control looks after the receiver, congestion control after the road.
:::
