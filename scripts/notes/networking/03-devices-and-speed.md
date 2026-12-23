# The Boxes and the Speed
part: Networking Fundamentals
> Router, switch, modem and hub, finally kept apart. And why a "100 Mbps" line can still feel slow.
---
The internet's down, and the man on the phone says: "Please restart the modem." You look at the box. Is that the modem? Or the router? Or both? After this chapter you'll know what's in there.

## Network Devices: Router, Switch, Modem, Hub
At home all of this sits in **one** box, which is why people mix them up. In an office they're separate.

@art net
{"nodes":[["a","Asha","laptop",34,44],["b","Ravi","laptop",34,104],["c","Meera","laptop",34,164],["s","Switch","switch",122,104],["r","Router","router",206,104],["m","Modem","modem",280,104],["i","Internet","globe",334,104]],"links":[["a","s"],["b","s"],["c","s"],["s","r"],["r","m"],["m","i"]],"zones":[[6,6,150,198,"One network"]],"routes":[{"name":"Asha to Meera","path":["a","s","c"],"say":"The switch knows on which plug Meera sits, and sends it only there. The router isn't even asked."},{"name":"Asha to the internet","path":["a","s","r","m","i"],"say":"The address is outside, so it goes to the router. The modem turns it into light or radio for the provider's line."}]}
The switch connects machines. The router connects networks.
@end

| Device | What it does | Knows |
|---|---|---|
| **Hub** | shouts everything to everyone | nothing |
| **Switch** | hands it to the right machine | MAC addresses |
| **Router** | finds the way into other networks | IP addresses |
| **Modem** | translates between your cables and the provider's line | signals |
| **Access point** | makes Wi-Fi out of a cable | who is in the air |

::: class
An office building. The **hub** is someone who shouts every letter through the corridor. The **switch** is the peon who knows everyone's desk. The **router** is the post room, which decides what goes outside. The **modem** is the truck at the gate.
:::

Hubs are nearly extinct, and that's good: everyone heard everything, and if two talked at once, neither was understood.

## Bandwidth, Latency and Throughput
This is the part of the chapter that makes you a better web developer.

- **Bandwidth:** how much fits through per second. The width of the road.
- **Latency:** how long one trip takes. The length of the road. Measured as a **round trip**, there and back.
- **Throughput:** what really arrives in the end. The road with all its traffic.

Here are two downloads on three lines. Look at which change helps the film, and which one helps the small files.

@art speed
{}
A wide road doesn't make the trip shorter.
@end

For many small files, the waiting counts, not the width. Make the road ten times wider and nearly nothing happens. Make it shorter and the wait almost disappears. That's why websites with sixty small files feel slow even on a fast line, and why later chapters (HTTP/2, CDN, caching) are all about **making fewer or shorter trips**.

Even light needs time. Through a glass cable from India to the east coast of the USA and back it takes at least about 120 ms, and in practice about 200 ms. No tariff can change that. Only a server that's closer can.

@art timeline
{"max":200,"unit":"ms","lanes":[{"name":"Server in Mumbai","note":"about 25 ms","blocks":[["",0,25,4]]},{"name":"Server in Singapore","note":"about 70 ms","blocks":[["there and back",0,70,0]]},{"name":"Server in the USA","note":"about 200 ms","blocks":[["there and back",0,200,1]]}]}
One round trip each, from central India. These are typical values, and yours will differ.
@end

### Bits and bytes
Providers count in mega**bits**, your files are measured in mega**bytes**. One byte is 8 bits. So with 100 Mbps, you get at most 12.5 MB in a second. Nobody is cheating you, it's only a small b.

::: mistake
Testing your website only on your own laptop. From `localhost` the latency is below 1 ms, so even a hundred requests fly. In the browser's Network tab, choose **Slow 4G** for a moment. That's how your user in a train sees it.
:::

### Work it out
Megabits on the bill, megabytes in the folder. Let Python do the sum, once for the size and once for the way there and back.

```run
def seconds(megabytes, mbps, round_trip_ms, trips=1):
    return megabytes * 8 / mbps + trips * round_trip_ms / 1000

print("one film, 1500 MB:")
for mbps in (20, 100, 500):
    print(f"  {mbps:>3} Mbps: {seconds(1500, mbps, 30):>6.1f} s")
print("80 small files of 10 KB, one after the other, server in the USA:")
for mbps in (20, 100, 500):
    print(f"  {mbps:>3} Mbps: {seconds(0.8, mbps, 200, 80):>6.1f} s")
```

For the film the line decides. For many small files it hardly matters, because the time goes into 80 round trips. That is bandwidth against latency in seven lines.

### A "stupid" question: I pay for 100 Mbps. Why does the game still stutter?
Because 100 Mbps says how *wide* the road is, not how *long*. A game sends hardly anything, but it needs the answer at once. What bothers it is latency, and no bigger plan cures that.

## Check yourself
::: ask A page loads 40 pictures. You move from a 50 to a 500 Mbps line, and it's hardly quicker. Why?
The waiting time for each request is the same as before. A wider road doesn't shorten the trip. It needs a closer server, fewer requests, or several at the same time.
:::
::: ask Which device connects two different networks?
The router. A switch only knows the machines of its own network.
:::
::: ask Your video call breaks up, though the speed test shows 200 Mbps. What do you look at?
Latency and how much it jumps about, called jitter, and lost packets. A call needs little bandwidth, but it needs it evenly.
:::
::: ask What does a modem do that a router doesn't?
It translates between the line of the provider, such as fibre or cable, and Ethernet. Many boxes at home are modem, router, switch and Wi-Fi in one.
:::
::: ask Interview: what's the difference between bandwidth and throughput?
Bandwidth is what the line could carry at most. Throughput is what really arrives, after losses, headers and other users.
:::
::: try How long does a file of 250 MB take on a 100 Mbps line, at best?
250 × 8 = 2,000 megabits. Divided by 100, that's 20 seconds.
:::

::: remember
Switch inside, router outside. Bandwidth is width, latency is distance, throughput is what arrives. For websites, distance usually wins.
:::
