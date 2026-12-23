# OSI and TCP/IP: The Layers
part: Transport Layer
> Seven floors that everyone has to learn by heart, and hardly anyone has really seen. Here you watch a request going down through them, and up again on the other side.
---
You send your sister a rakhi. You put it into an envelope, write the address, and give it to the post office. How the train travels doesn't interest you. And the engine driver doesn't care what's inside. Everyone does *their* part. That's what layers are.

## Why layers?
Sending a photo over Wi-Fi means: cut it up, number it, address it, turn it into radio waves, and check it. If one program did all that, every browser would have to be rewritten for each new kind of cable.

So the work is divided into **layers**. Each has one job, and only talks to its neighbours above and below. Your browser doesn't know whether you're on Wi-Fi or on a cable. It doesn't have to.

::: class
A letter from the boss. The boss writes, the secretary puts it into an envelope, the post room adds the stamp, and the driver drives. The driver doesn't know what's inside. And the boss doesn't know which road he takes.
:::

## TCP/IP Model
This is the model that's really used. Follow how a request is wrapped up.

@art envelope
{}
Downwards each layer adds something. Upwards each one takes off exactly what its partner put on.
@end

| Layer | Job | Examples |
|---|---|---|
| **Application** | what is being said | HTTP, DNS, SSH |
| **Transport** | which program, and is it complete? | TCP, UDP |
| **Internet** | which machine, which way? | IP |
| **Link** | the next few metres | Ethernet, Wi-Fi |

## OSI Model
The **OSI model** is the more detailed version from the textbook, with seven layers. Nobody built the internet exactly like this, but everybody uses the numbers when talking.

@art nest
{"layers":[["7 Application","HTTP: what does the user want?"],["6 Presentation","encoding, encryption, compression"],["5 Session","who is talking to whom, and since when?"],["4 Transport","TCP, UDP: ports"],["3 Network","IP: addresses and routes"],["2 Data link","MAC: the next machine"],["1 Physical","light, radio, electricity"]]}
From top to bottom: "All People Seem To Need Data Processing".
@end

Layers 5, 6 and 7 of OSI are a single one in TCP/IP: application. Layers 1 and 2 are together called link.

**You need the numbers for conversations like these:**

- "That's a **layer 4** load balancer": it only sees addresses and ports.
- "We need a **layer 7** load balancer": it can read the URL as well, and send `/api` somewhere else.
- "It's a **layer 1** problem": the cable isn't plugged in.

## Packet, Segment and Frame
The same data has another name on each floor. In conversation people mostly say "packet" for all of them. In the exam it counts.

| Layer | It's called | What is added |
|---|---|---|
| Transport | **Segment** (TCP), **datagram** (UDP) | ports, numbers |
| Network | **Packet** | two IP addresses |
| Data link | **Frame** | two MAC addresses, a check |

### What changes on the way
This is the most beautiful detail of the whole chapter. On a journey over ten routers, the **IP addresses stay the same** from beginning to end (leaving NAT aside). The **MAC addresses are new at every stop**, because they're only valid for the next few metres.

@art wire
{"actors":[["Laptop","laptop"],["Router 1","router"],["Router 2","router"],["Server","server"]],"steps":[[0,1,"MAC: R1","On the outside, the frame says: to router 1. Inside, the packet says: to the server."],[1,2,"MAC: R2","Router 1 takes off the frame, looks at the IP, and packs it again: to router 2."],[2,3,"MAC: server","The last part. Now for the first time, MAC and IP mean the same machine."]]}
The IP is the destination on the ticket. The MAC is the next bus stop.
@end

## Finding mistakes floor by floor
The layers are a wonderful checklist. Start at the bottom:

1. **Link:** is the Wi-Fi connected?
2. **Network:** does `ping 1.1.1.1` answer?
3. **Transport:** is the port open? `nc -zv server 443`
4. **Application:** what does `curl` say?

Whoever goes through it in this order finds the mistake, instead of guessing.

::: mistake
Learning OSI as a list, and then not being able to say where HTTP, TCP and IP sit. That's exactly what they ask. Remember three: **3 is IP, 4 is TCP, 7 is HTTP.** You can work out the rest.
:::

### A "stupid" question: do I really have to learn all seven?
For the exam, yes. For work, four are enough, and mostly you ask one question: does it hang at the cable, at the address, at the connection or in the app? From the bottom upwards.

## Check yourself
::: ask On which layer does a switch work, and on which a router?
A switch on layer 2, with MAC addresses. A router on layer 3, with IP addresses.
:::
::: ask Where would you put TLS?
Between transport and application. In OSI it's usually given to layer 6. It doesn't fit neatly, because the model is older than the thing.
:::
::: ask Put in order, from the outside to the inside: TCP header, frame, HTTP, IP header.
Frame, IP header, TCP header, HTTP. Each layer packs the one above into its own envelope.
:::
::: ask What's the data called on layers 2, 3 and 4?
Frame, packet, segment.
:::
::: ask The lamp at the network socket is off. Which layer?
Layer 1, the physical one. No need to look at the code.
:::
::: ask Interview: why have layers at all?
Each can be changed without touching the others. You switched from cable to Wi-Fi, and HTTP never noticed.
:::
::: try A website doesn't open, but `ping 1.1.1.1` works. On which layers do you go on looking?
Link and network are fine. So next: DNS (does the name work?), transport (is port 443 open?), application (what status comes back?).
:::

::: remember
Each layer has one job. Going down you wrap, going up you unwrap. IP for the whole trip, MAC only for the next stop.
:::
