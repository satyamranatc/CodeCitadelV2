# Wi-Fi From the Inside
part: Advanced Networking Concepts
> Full bars and still slow? Why the air is shared, what 2.4 and 5 GHz mean, how channels work, and how to set up a Wi-Fi that is quick and safe.
---
## Everyone in one room
A cable is a private conversation. Wi-Fi is a room in which many people want to talk, and **only one can speak at a time**. If two talk at once, nobody understands anything, and both have to say it again.

So each device listens first. Is it quiet? Then it waits a short random moment, and talks. This polite way is called **CSMA/CA**: listen before you talk, and avoid crashes.

That explains a lot. The 600 Mbps on the box are for everyone **together**. With thirty phones in a classroom, each gets a small piece. And one old laptop at the far end of the corridor makes it slow for all, because it talks slowly and everybody else must wait.

@art budget
{"name":"One second of air in a busy classroom","parts":[["Data",45,"what you really want"],["Waiting and listening",25,"who may speak next?"],["Said again",18,"two talked at once, or the wall was too thick"],["Management",12,"“I'm here, I'm the Wi-Fi of the institute”"]]}
A sketch, but a typical one. That's why you never see the speed on the box.
@end

## Three bands
| Band | Reach | Speed | Think of |
|---|---|---|---|
| **2.4 GHz** | far, through walls | slow, very full | a drum. You hear it three houses on |
| **5 GHz** | one or two rooms | fast | a guitar |
| **6 GHz** | about one room | very fast, hardly anyone there | a whisper, in a quiet room |

Low tones pass through walls better than high ones. You know that from a neighbour's party: you hear the bass, not the song. Radio waves do the same.

In 2.4 GHz there are also Bluetooth, baby monitors and microwave ovens. If your video freezes whenever somebody heats up food, now you know why.

6 GHz needs Wi-Fi 6E or 7, and the rules for it differ from country to country.

## Channels
Each band is divided into **channels**, like lanes on a road. In 2.4 GHz there are up to 14 numbers, but they overlap. Only three of them don't touch each other: **1, 6 and 11**.

@art plot
{"lines":[{"pts":[[2,4],[6,52],[12,70],[18,70],[24,52],[28,4]],"wide":true},{"pts":[[36,4],[40,52],[46,70],[52,70],[58,52],[62,4]],"wide":true,"tone":"gold"},{"pts":[[70,4],[74,52],[80,70],[86,70],[92,52],[96,4]],"wide":true,"tone":"green"},{"pts":[[20,4],[24,36],[29,50],[35,50],[40,36],[44,4]],"dash":true,"tone":"danger"}],"words":[[15,80,"channel 1","brand"],[49,80,"channel 6","gold"],[83,80,"channel 11","green"],[32,93,"channel 3 disturbs both","danger"]]}
Somebody who takes channel 3 "because it's free" disturbs two lanes at once.
@end

It's better to share a lane with others than to drive on the line between two. On the same channel the devices hear each other and take turns. On an overlapping one they only hear noise.

5 GHz has many more lanes, and they don't overlap. So use it whenever you're near.

## Names you read on the box
| Name | Standard | What it brought |
|---|---|---|
| Wi-Fi 4 | 802.11n, 2009 | several antennas at once |
| Wi-Fi 5 | 802.11ac, 2013 | fast 5 GHz |
| Wi-Fi 6 and 6E | 802.11ax, 2021 | serves many devices in one go. 6E adds the 6 GHz band |
| Wi-Fi 7 | 802.11be, 2024 | even wider lanes, two bands at the same time |

The biggest step for a classroom is Wi-Fi 6. Not because a single laptop gets so much faster, but because the router can serve several devices in the same moment.

## Full bars, no speed
The bars only show how **loud** the router is for you. They don't say how many others are talking, or how good the line behind the router is.

The strength is measured in **dBm**, and the number is negative. Closer to 0 is stronger.

```run
for dbm, where in [(-40, "next to the router"), (-60, "next room"), (-67, "fine for video calls"), (-75, "far corner"), (-90, "hardly there")]:
    power = 10 ** (dbm / 10)                       # in milliwatts
    print(f"{dbm} dBm {where:<22} {power:.0e} mW, {10 ** ((-40 - dbm) / 10):>7,.0f} times weaker than next to it")
```

Each 10 less means ten times weaker. From −40 to −70 that's a thousand times, and Wi-Fi still works. Your phone hears a whisper at the other end of a stadium.

### What really helps
1. Put the router in the middle of the flat, up high, and not in a cupboard.
2. Use 5 GHz near it, 2.4 GHz far away.
3. Cable for everything that doesn't move: PC, TV, printer.
4. In a large building use several access points, **connected by cable**. They use the same name, and your phone walks from one to the next. That is **roaming**.
5. A repeater is the last choice. It hears everything and says it again, so half of the air is gone.

## Safe in the air
Anyone on the street can hear your radio waves. So everything must be encrypted.

| | Use it? |
|---|---|
| Open, no password | only with HTTPS everywhere, or a VPN |
| **WEP**, WPA | never. Broken for years |
| **WPA2** | fine, with a long password |
| **WPA3** | better. Nobody can record it and try passwords at home |

With WPA2, somebody can record the moment when you join, and later try millions of passwords on their own computer. A password such as `indore123` falls in seconds. Four random words hold for many years.

At companies and colleges each person signs in with their own name. That's **WPA2-Enterprise**, or 802.1X. If someone leaves, you lock one account, and not the whole Wi-Fi.

::: mistake
Hiding the name of the Wi-Fi and thinking it's safe now. Any free program shows it in seconds, and your own phone even calls out the name on the street: "Are you there, HomeWifi?" A good password helps. Hiding doesn't.
:::

### The twin in the café
Anyone can set up a Wi-Fi called "Cafe_Free". Your phone can't tell the real one from the false one. That's an **evil twin**. HTTPS still protects the content. So never click away a certificate warning in a café. It's exactly the moment it was made for.

And give guests their own network. They then have internet, but don't see your printer, your camera or your laptop.

### A "stupid" question: would it help to put the router in the cupboard, so that it isn't ugly?
It helps the furniture. The signal has to get through wood, and past the steel pots. Put it high up, in the middle, and free. *Wi-Fi ko bhi khuli hawa chahiye.*

## Check yourself
::: ask Thirty students, one access point, "300 Mbps". Why does each get only a few?
The air is shared. Only one talks at a time, and waiting and repeating cost time as well.
:::
::: ask The signal is full, but no page opens. Where do you look?
Behind the router. The bars only show the way to it. Try `ping` to the gateway, and then to 1.1.1.1.
:::
::: ask Two neighbours use channels 1 and 6. Which do you take in 2.4 GHz?
11, as it's the only one that overlaps with neither of them.
:::
::: ask Why does 2.4 GHz reach further than 5 GHz?
Lower frequencies get through walls better. But the band is narrow and full, so it's slower.
:::
::: ask Interview: what does WPA3 do better than WPA2?
Nobody can record the greeting and then try passwords offline. And what was recorded today stays secret, even if the password becomes known later.
:::
::: try Look at your own connection. Mac: hold Option and click on the Wi-Fi sign. Windows: `netsh wlan show interfaces`. Which band, which channel, how strong?
Compare beside the router and in the far corner. Look at how the speed falls together with the strength.
:::

::: remember
The air is shared. 5 GHz near, 2.4 GHz far, only channels 1, 6 and 11, WPA2 or WPA3 with a long password, and a cable for whatever stands still.
:::
