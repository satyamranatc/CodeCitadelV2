# Subnetting and CIDR
part: Advanced Networking Concepts
> /24, /26, /16: the numbers after the slash, once and for all. With a calculator you can play with, and a trick for doing it in your head.
---
One long corridor with 256 rooms. The accounts department wants its own area, and so do the guests. You don't build a new house. You put in walls. The only question: where do they go?

## CIDR Notation
`10.0.1.0/24` describes a whole **range**. The number after the slash says how many bits belong to the network. The rest is for the devices.

@art subnet
{"ip":"10.0.1.37","prefix":26}
A /24 holds 254 devices. Each extra bit for the network cuts that in half, so a /26 holds 62.
@end

There's only one formula:

**Devices = 2 to the power of (32 − prefix), minus 2**

Why minus 2? The first address is the name of the network itself, and the last one is the **broadcast** address, which reaches everyone. Neither may be given to a device. (Cloud providers keep even more: AWS takes five in each subnet.)

| CIDR | Mask | Addresses | Typical |
|---|---|---|---|
| `/8` | 255.0.0.0 | 16.7 million | 10.x.x.x |
| `/16` | 255.255.0.0 | 65,536 | a whole VPC |
| `/24` | 255.255.255.0 | 256 | home, one subnet |
| `/26` | 255.255.255.192 | 64 | one department |
| `/30` | 255.255.255.252 | 4 | a line between two routers |
| `/32` | 255.255.255.255 | 1 | exactly one machine |
| `/0` | 0.0.0.0 | all | "the whole world" |

You'll meet the last two in every firewall: `203.0.113.7/32` is only you, `0.0.0.0/0` is everyone.

## Subnetting
**Subnetting** means: cutting one large network into several small ones. Why would you?

- **Order:** accounts, students and guests apart from each other.
- **Safety:** between two subnets there's a router, and there you can put a firewall.
- **Quiet:** a shout (broadcast) only reaches your own subnet.

::: class
A large hall for 256 people. You put up walls and get four rooms. In each, 64 fit in, but two places are always reserved: one for the sign at the door, and one for the loudspeaker.
:::

### An example, calculated in your head
Cut `192.168.10.0/24` into **four** equal parts.

1. Four parts need 2 more bits, because 2 × 2 = 4. So /24 becomes **/26**.
2. Each part has 256 / 4 = **64** addresses.
3. So they begin at 0, 64, 128 and 192.

| Subnet | Devices from | to | Broadcast |
|---|---|---|---|
| `192.168.10.0/26` | .1 | .62 | .63 |
| `192.168.10.64/26` | .65 | .126 | .127 |
| `192.168.10.128/26` | .129 | .190 | .191 |
| `192.168.10.192/26` | .193 | .254 | .255 |

**The trick:** 64 is the step. You only have to count in steps of 64.

### "In which subnet is …?"
Where does `192.168.10.100/26` belong? Go up in steps of 64: 0, **64**, 128. 100 lies between 64 and 128. So it's the network `.64`, with the devices .65 to .126 and the broadcast .127.

## In the cloud
This is how a small VPC is usually planned:

@art graph
{"nodes":["VPC 10.0.0.0/16","Public 10.0.1.0/24","App 10.0.11.0/24","Data 10.0.21.0/24"],"links":[[0,1,""],[0,2,""],[0,3,""]]}
Plenty of room between the numbers, so that a second zone (10.0.2.0, 10.0.12.0…) still fits in.
@end

::: mistake
Using `10.0.0.0/16` for every project. As soon as you want to connect two of them, or with the office over a VPN, the addresses overlap, and a router can't tell them apart any more. Give each its own range from the start: 10.1, 10.2, 10.3.
:::

### Let Python do the slash
First work it out in your head. Then check it:

```run
import ipaddress
net = ipaddress.ip_network("192.168.10.0/24")
for part in net.subnets(new_prefix=26):
    hosts = list(part.hosts())
    print(f"{str(part):<20} {hosts[0]} to {hosts[-1]}  broadcast {part.broadcast_address}")
print(ipaddress.ip_interface("192.168.10.100/26").network)
```

### Parts of different sizes: VLSM
Four equal rooms aren't always what you need. The lab has 100 computers, the office 50, accounts 20, and the line between two routers only 2. Equal parts would waste a lot.

**VLSM**, variable length subnet mask, means: each part gets the size that fits. The rule is simple: **start with the largest**, and put one after the other.

```run
import ipaddress, math
free = ipaddress.ip_network("192.168.10.0/24")
start = int(free.network_address)
for name, devices in sorted({"lab": 100, "office": 50, "accounts": 20, "router line": 2}.items(), key=lambda t: -t[1]):
    bits = math.ceil(math.log2(devices + 2))                # plus the two reserved ones
    part = ipaddress.ip_network((start, 32 - bits))
    print(f"{name:<12} {devices:>3} devices -> {str(part):<19} room for {part.num_addresses - 2}")
    start += part.num_addresses
print("still free from", ipaddress.ip_address(start))
```

Everything fits into one /24, and there's still some left. This exact question is asked in many exams and interviews.

### A "stupid" question: why does the first subnet have 254 places and not 256?
Two are reserved. The first number means the network itself, the last one means "to everybody". In AWS it's even five. *Kiraaya poora, kamre kam.*

## Check yourself
::: ask How many devices fit into a /27?
2 to the power of 5 is 32, minus 2 makes 30.
:::
::: ask Are 10.0.1.20/28 and 10.0.1.40/28 in the same network?
No. With /28 the steps are 16: 0, 16, 32, 48. The 20 is in the network .16, and the 40 in the network .32.
:::
::: ask How many /28 subnets fit into a /24, and how many devices in each?
16 subnets, because 4 more bits. In each 16 addresses, so 14 devices.
:::
::: ask A device has 172.16.5.9/23. What's its network, and what's the broadcast address?
A /23 is two /24 side by side, and it starts at an even number. So the network is 172.16.4.0, and the broadcast is 172.16.5.255.
:::
::: ask Is 10.1.1.64/26 a network address or a device?
A network address. With /26 the steps are 0, 64, 128 and 192.
:::
::: ask Interview: why would you use /30 between two routers?
It has room for exactly two devices. Anything larger wastes addresses.
:::
::: try You need a network for 100 devices. What's the smallest that will do?
/25: 128 addresses, so 126 devices. A /26 has only 62.
:::

::: remember
The slash counts the bits of the network. One more bit, half the devices. Count in steps, and don't forget the minus 2.
:::
