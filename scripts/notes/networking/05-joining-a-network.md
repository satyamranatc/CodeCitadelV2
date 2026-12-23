# What Happens When You Join the Wi-Fi
part: IP Addressing
> You type a password, and two seconds later everything works. In these two seconds your laptop learns five things about its new network.
---
You arrive at a hostel. At the desk they give you a room number, tell you where the door is, and who knows the way round town. After two minutes you belong. Your phone goes through exactly that each time it says "Connected".

## DHCP
Nobody typed an address into your phone, and still it has one. A small helper in the router gives them out: **DHCP**. The conversation has four lines, and every device in the world has it when it joins.

@art wire
{"actors":[["New phone","phone"],["Router","router"]],"steps":[[0,1,"DISCOVER: is anyone there?","The phone knows nobody yet. So it shouts into the whole network."],[1,0,"OFFER: you could have 192.168.1.14","The router takes a free address from its list and offers it."],[0,1,"REQUEST: yes, I'd like that one","The phone accepts. It shouts again, so that other helpers know they aren't needed."],[1,0,"ACK: it's yours for 24 hours","With the address come the mask, the gateway and the DNS server. Now the phone is ready."]]}
Discover, Offer, Request, Acknowledge. Remember it as DORA.
@end

The address is only lent, and that's called a **lease**. Before it runs out, the phone asks for more time. That's where your *dynamic* address from the last chapter comes from.

Here is what your computer has learned. On Windows you see it with `ipconfig /all`:

@art lines
{"title":"The five things a device must know","rows":[["IPv4 address   192.168.1.14","Who am I?"],["Subnet mask    255.255.255.0","Who is in the same network as me?"],["Gateway        192.168.1.1","Where is the door to the outside?"],["DNS server     192.168.1.1","Whom do I ask for names?"],["MAC address    3C-22-FB-12-34-56","The only one that doesn't come from the router"]]}
If something "doesn't work", one of these five is often wrong.
@end

## MAC Address
Every network card gets a number in the factory: the **MAC address**, 48 bits, written as six pairs. It's needed for the last few metres, inside your own network.

Why two addresses? The IP says **where** you are, and it changes when you move. The MAC says **which machine** you are, and stays.

::: class
Your MAC is like your fingerprint, and your IP is like your seat number. In another classroom you get another seat, but you remain yourself.
:::

How does your laptop find out which MAC belongs to 192.168.1.1? It shouts: "Who has 192.168.1.1?" This is **ARP**, and the one who has it answers.

@art wire
{"actors":[["Laptop","laptop"],["Everyone","hub"],["Router","router"]],"steps":[[0,1,"Who has .1.1?","ARP: a shout to all machines in the LAN."],[1,2,"Who has .1.1?","Each one hears it. Only the owner of that address reacts."],[2,0,"Me! My MAC is a4:91:b1:…","The router answers only to the laptop, which writes it down for the next few minutes."]]}
From the IP to the MAC, by asking loudly.
@end

Phones today invent a new MAC for each Wi-Fi, so that shops can't recognise you by it. So "stays for ever" is no longer quite true.

## Subnet Mask
The mask tells your computer which part of the address means the network. `255.255.255.0` says: the first three numbers are the network, the last one is the device.

So 192.168.1.14 and 192.168.1.80 are neighbours. 192.168.**2**.80 isn't.

@art subnet
{"ip":"192.168.1.14","prefix":24}
Blue is the street, yellow is the house number. The more blue, the fewer devices fit in.
@end

The short form `/24` means "the first 24 bits are the network". We'll calculate with it properly in chapter 34.

## Default Gateway
Before sending anything, your computer asks itself one question: **is the target in my network?**

@art graph
{"nodes":["Send to an address","Same network? (look at the mask)","Directly, through the switch","To the default gateway"],"links":[[0,1,""],[1,2,"yes"],[1,3,"no"]]}
The gateway is the door for everything that isn't in here. At home, that's your router.
@end

If the gateway is wrong, you can still print, but not a single website opens.

## DNS Server
The last thing on the list: the address of a machine that knows names. Without it, `172.66.147.243` would work, but `example.com` wouldn't. Well-known public ones are `1.1.1.1` (Cloudflare) and `8.8.8.8` (Google). Chapter 8 shows what they do.

::: mistake
An address like `169.254.12.7` isn't a lucky number. It means: "I asked for an address, and nobody answered, so I made one up." DHCP has failed. Turn the Wi-Fi off and on, or restart the router.
:::

### The decision your laptop makes
Same network or not? Your laptop asks this before every single packet. It lays the mask over both addresses and compares what is left.

```run
import ipaddress
me = ipaddress.ip_interface("192.168.1.20/255.255.255.0")
gateway = "192.168.1.1"
for target in ["192.168.1.77", "192.168.2.77", "142.250.183.14"]:
    near = ipaddress.ip_address(target) in me.network
    print(f"{target:<15}", "my own network: ask for its MAC, send directly" if near else f"somewhere else: give it to {gateway}")
```

### A "stupid" question: why does "switch it off and on" help so often?
Because it goes to the desk again and gets a fresh room number. If two had the same one, or the old one had run out, that repairs it. It isn't magic, only DHCP.

## Check yourself
::: ask Your laptop is 10.0.0.5 with the mask 255.255.255.0. It wants to reach 10.0.1.9. Who gets the packet first?
The default gateway. The third number differs, so it's another network.
:::
::: ask Why does DHCP shout instead of sending it to the router directly?
The new device doesn't know the router's address yet. Shouting (a **broadcast**) is the only thing it can do.
:::
::: ask Your laptop shows 169.254.12.7. What does that tell you?
It got no answer from a DHCP server and gave itself an address. Check the Wi-Fi password, the cable or the router.
:::
::: ask Name the four DHCP messages in order.
Discover, Offer, Request, Acknowledge. The first letters make DORA.
:::
::: ask You set the DNS server wrongly, and all else is right. What works and what doesn't?
Addresses work, such as `ping 1.1.1.1`. Names don't, so nearly every website seems dead.
:::
::: ask Interview: what is a lease?
The time for which DHCP lends you an address. After half of it your device asks to extend it.
:::
::: try Look at your own five values. Windows: `ipconfig /all`. Mac: System Settings, Wi-Fi, Details.
The gateway usually ends in `.1`, and DNS is often the same machine.
:::

::: remember
DORA gives you an address. MAC is who, IP is where. The mask says who's a neighbour. Everything else goes to the gateway.
:::
