# IP Addresses
part: IP Addressing
> Every machine on the network needs an address. What the four numbers mean, why there's a longer version, and which address your router keeps to itself.
---
The postman stands in your lane with a letter that says: "To Rahul". Four Rahuls live here. He needs a number. Computers have the same problem, only that there are billions of them.

## What is an IP Address?
To send a letter, you need an address. An **IP address** is that for computers: `172.66.147.243`. Four numbers, each from 0 to 255, with dots between them.

Behind it is one single number with 32 bits. We only write it in four parts because `2890044403` is hard to read.

@art subnet
{"ip":"192.168.1.10","prefix":24}
Each box is a switch, on or off. What the colours mean comes in the next chapter.
@end

An address has two parts, like a phone number with its area code: first **which network**, then **which device** in it. Routers only look at the first part. That's why they don't need a list of all computers in the world.

## IPv4 and IPv6
32 bits are about 4.3 billion addresses. In 1981 that sounded like plenty. Today there are far more phones than that.

| | IPv4 | IPv6 |
|---|---|---|
| Example | `172.66.147.243` | `2606:4700:83b5:72db:f243:8b2:ef6b:ff98` |
| Bits | 32 | 128 |
| How many | 4.3 billion | 340 with 36 zeros after it |
| Your own machine | `127.0.0.1` | `::1` |

IPv6 is written in eight groups of hexadecimal digits. A row of zeros may be left out once and written as `::`. So `::1` means: all zeros, then a one.

Both run side by side. Your phone has probably been using IPv6 for a long time without telling you, because the Indian mobile networks rely on it a lot. In DNS, an `A` record gives the IPv4 address and an `AAAA` record the IPv6 one.

## Public vs Private IP
Look up your address with `ipconfig`, and you'll see something like `192.168.1.10`. Ask a website "what is my IP?", and you'll see a completely different one. Both are right.

@art net
{"nodes":[["a","192.168.1.10","laptop",60,54],["b","192.168.1.11","phone",60,144],["r","Router","router",176,99],["w","203.0.113.7","globe",300,99]],"links":[["a","r"],["b","r"],["r","w"]],"zones":[[8,12,200,190,"Private: only valid in here"]],"routes":[{"name":"Laptop to phone","path":["a","r","b"],"say":"Inside, the private addresses are enough."},{"name":"Laptop to the internet","path":["a","r","w"],"say":"Outside, only the router's public address is visible. All the devices in the house share it."}]}
Two kinds of address. The router stands between them, with one foot in each world.
@end

These ranges are **private**. They're never valid on the internet, so everyone may use them at home:

| Range | Where you meet it |
|---|---|
| `10.0.0.0` to `10.255.255.255` | companies, cloud |
| `172.16.0.0` to `172.31.255.255` | Docker |
| `192.168.0.0` to `192.168.255.255` | nearly every home |

::: class
"Room 12" works inside the hotel. Nobody outside can send a letter to "Room 12", because every hotel has one. From outside you need the street address of the hotel. The reception then knows which room.
:::

### localhost
`127.0.0.1`, also called **localhost**, always means: this machine here. The request doesn't even leave your computer.

## Static vs Dynamic IP
- **Dynamic:** you get an address for a while, and tomorrow it may be another one. That's normal for homes and phones.
- **Static:** it stays. A server needs this, because otherwise its name would soon point to nowhere.

::: mistake
Sending your friend `http://localhost:3000`, so they can look at your project. On their laptop, localhost means *their* laptop. In the same Wi-Fi, give them your private address, for example `http://192.168.1.10:3000`. For people outside, you must put the project online.
:::

::: ask It doesn't work even in the same Wi-Fi. Why?
Often the server only listens to `127.0.0.1`, so only to its own machine. It has to listen on `0.0.0.0`, which means "on all my addresses". And sometimes the firewall of your computer says no.
:::

### Ask Python
Python knows IP addresses by heart. This is also how you check them in your own programs, and not with a home-made pattern.

```run
import ipaddress
for text in ["192.168.1.10", "8.8.8.8", "172.20.0.5", "127.0.0.1", "192.168.1.300", "2606:4700:4700::1111"]:
    try:
        ip = ipaddress.ip_address(text)
        kind = "loopback" if ip.is_loopback else "private" if ip.is_private else "public"
        print(f"{text:<22} IPv{ip.version} {kind}")
    except ValueError:
        print(f"{text:<22} not an address")
print("as one number:", int(ipaddress.ip_address("192.168.1.10")))
```

The last line shows the secret: an IPv4 address is only one number with 32 bits. The dots are there for people.

### A "stupid" question: everybody in our house has the same address outside. Then how does my film come to *me*?
The router keeps a list: "This one asked, so this one gets the answer." It's called NAT, and it gets a chapter of its own.

## Check yourself
::: ask Your laptop has 192.168.1.10, and so does somebody's in Delhi. Why is there no conflict?
Private addresses only count inside their own network. The two never meet.
:::
::: ask Is `192.168.1.300` a valid address?
No. Each of the four numbers has 8 bits, so 255 is the largest.
:::
::: ask How many IPv4 addresses are there, and why isn't that enough?
2 to the power of 32, about 4.3 billion. There are more devices than that. NAT stretched them, and IPv6 solves it.
:::
::: ask What is 127.0.0.1?
Yourself. What goes there never leaves the computer. `localhost` is its name.
:::
::: ask Shorten the IPv6 address `2001:0db8:0000:0000:0000:0000:0000:0001`.
`2001:db8::1`. Zeros at the front of a group may go, and one single row of zero groups becomes `::`.
:::
::: ask Interview: your server should keep its address. Static or dynamic?
Static, or a fixed reservation. DNS points there, and if the address changed nobody would find it.
:::
::: try Find both of your addresses: the private one with `ipconfig` (Windows) or `ipconfig getifaddr en0` (Mac), the public one on a website.
If you see `192.168…`, `10…` or `172.16…` to `172.31…`, that's your private one.
:::

::: remember
IP = address. Private inside, public outside, localhost is yourself. IPv6 is the same idea with much more room.
:::
