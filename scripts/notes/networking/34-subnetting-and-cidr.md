# Subnetting and CIDR
part: Advanced Networking Concepts
> /24, /26, /16: the numbers after the slash, once and for all. With a calculator you can play with, and a trick for doing it in your head.
---
## CIDR Notation
`10.0.1.0/24` describes a whole **range**. The number after the slash says how many bits belong to the network. The rest is for the devices.

@art subnet
{"ip":"10.0.1.37","prefix":24}
Pull the slider from /24 to /25, /26, /27. With each step to the right, the number of devices is cut in half.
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

Check it with the calculator at the top: type in the address, and set the slider to /26.

## In the cloud
This is how a small VPC is usually planned:

@art graph
{"nodes":["VPC 10.0.0.0/16","Public 10.0.1.0/24","App 10.0.11.0/24","Data 10.0.21.0/24"],"links":[[0,1,""],[0,2,""],[0,3,""]]}
Plenty of room between the numbers, so that a second zone (10.0.2.0, 10.0.12.0…) still fits in.
@end

::: mistake
Using `10.0.0.0/16` for every project. As soon as you want to connect two of them, or with the office over a VPN, the addresses overlap, and a router can't tell them apart any more. Give each its own range from the start: 10.1, 10.2, 10.3.
:::

## Check yourself
::: ask How many devices fit into a /27?
2 to the power of 5 is 32, minus 2 makes 30.
:::
::: ask Are 10.0.1.20/28 and 10.0.1.40/28 in the same network?
No. With /28 the steps are 16: 0, 16, 32, 48. The 20 is in the network .16, and the 40 in the network .32.
:::
::: try You need a network for 100 devices. What's the smallest that will do?
/25: 128 addresses, so 126 devices. A /26 has only 62.
:::

::: remember
The slash counts the bits of the network. One more bit, half the devices. Count in steps, and don't forget the minus 2.
:::
