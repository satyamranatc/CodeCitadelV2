# Switches, ARP and VLANs
part: Advanced Networking Concepts
> What happens inside your own building, before any router is asked. How a switch learns where everyone sits, how an IP address finds its MAC address, and how one switch becomes three.
---
## How a switch learns
A new receptionist starts in an office. On the first day they know nobody. A letter for Asha arrives, so they call it out to every room. Asha answers from room 3, and the receptionist writes it down: Asha, room 3. The next letter goes straight there.

A **switch** works in exactly this way. It looks at the **sender** of each frame and notes: this MAC address is behind port 3. This list is the **MAC table**.

- It knows the receiver: the frame goes out at that one port.
- It doesn't know them: it goes out at all ports except the one it came from. That is **flooding**.

@art net
{"nodes":[["a","Asha","laptop",44,46],["r","Ravi","laptop",44,186],["s","Switch","switch",180,116],["m","Meera","laptop",316,46],["p","Printer","screen",316,186]],"links":[["a","s"],["r","s"],["m","s"],["p","s"]],"routes":[{"name":"First letter","path":["a","s","p"],"say":"The switch doesn't know the printer yet, so the frame goes to everybody. Only the printer answers. The others throw it away."},{"name":"The answer","path":["p","s","a"],"say":"It has noted Asha already, so the answer goes to her port only. And now it knows the printer too."},{"name":"From now on","path":["a","s","p"],"say":"Straight to the printer. Ravi and Meera notice nothing."}]}
Nobody has to set it up. It learns from watching.
@end

Here is the whole thing in a few lines:

```run
table = {}
def frame(sender, receiver, port):
    table[sender] = port                                # learn from the sender
    ports = [1, 2, 3, 4]
    out = [table[receiver]] if receiver in table else [p for p in ports if p != port]
    print(f"{sender} -> {receiver}: out at {out}", "" if receiver in table else "(flooded)")

frame("asha", "printer", 1)
frame("printer", "asha", 4)
frame("asha", "printer", 1)
frame("ravi", "asha", 2)
```

A **hub** is the receptionist who never writes anything down. Everything always goes to everyone. That's why nobody buys hubs any more.

## ARP: whose address is this?
Your laptop wants to send something to 192.168.1.7, in the same network. But a switch only understands MAC addresses. So the laptop has to find out which MAC belongs to this IP.

It simply shouts. **ARP**, the Address Resolution Protocol, is one question to all and one answer to you:

@art wire
{"actors":[["Your laptop","laptop"],["192.168.1.7","server"]],"steps":[[0,1,"To all: who has 192.168.1.7?","The question goes to ff:ff:ff:ff:ff:ff. That's the address for everyone in the network."],[1,0,"I do. My MAC is a4:83:e7:1c:22:09","Only the one who's meant answers, and only to you."],[0,1,"The real data","Your laptop keeps the answer for some minutes, so it doesn't have to shout each time."]]}
IP says who. MAC says which plug in the wall.
@end

You can see the list that your computer has collected: `arp -a`, on Mac, Windows and most Linux machines.

### And if the target is far away?
Then your laptop doesn't ask for the MAC of Google. It asks for the MAC of the **gateway**, and puts the packet into an envelope for the router. The IP address of Google stays on the inside all the way. The MAC addresses on the outside are new at every stop.

::: mistake
"Two computers can't reach each other, although both are online." Look for a **doubled IP address**. If two machines answer the same ARP question, the traffic goes now to the one and now to the other. Typical sign: it works, it doesn't, it works again.
:::

ARP believes everyone. Someone in the same Wi-Fi can call out "I'm the gateway!", and your packets go through their laptop. This is **ARP spoofing**. They then see where you're going, but thanks to HTTPS they can't read it. One more reason for chapter 17.

## VLANs: one switch, three networks
An institute has one large switch. Accounts, the lab and guests all hang on it. Should a guest be able to see the accounts computer? Surely not. Do you have to buy three switches? No.

A **VLAN**, a virtual LAN, divides one switch into several. Ports 1 to 8 are network 10, 9 to 16 are network 20, and so on. Between them there's a wall, just as if the cables weren't even in the same room.

@art compare
{"left":{"title":"Without VLANs","sub":"Everyone in one hall","points":["Every shout reaches everyone","A guest can try the accounts computer","One infected laptop meets all others"]},"right":{"title":"With VLANs","sub":"Rooms with doors","points":["Shouts stay in their own room","To another room only through a router","The firewall stands exactly there"]}}
The same switch and the same cables. Only the setting is different.
@end

If a cable between two switches carries several VLANs, each frame gets a small tag with the number. Such a line is called a **trunk**. A port for an ordinary computer is an **access** port, and the computer knows nothing about all this.

In the cloud you have met the same thought already: there it's called a subnet with a security group.

## When switches run in circles
Two switches with two cables between them, so that there's a spare. Clever? A shout goes over the first cable, back over the second, and round again, for ever. Within seconds everything stands still. This is a **broadcast storm**.

That's why good switches speak the **Spanning Tree Protocol**. They find circles and keep one of the cables asleep until the other one breaks.

::: class
Someone in the institute plugs both ends of a patch cable into the same small switch, "to tidy up". Ten seconds later nobody has internet. Now you know why.
:::

### A "stupid" question: does my router at home do that too?
Yes, there's a small switch in it, those three or four sockets at the back. It learns who sits behind which one. It just never made a fuss about it.

## Check yourself
::: ask How does a switch find out who is at which port?
It looks at the sender's MAC address of every frame that comes in, and notes the port.
:::
::: ask What's in the MAC table right after switching on?
Nothing. So the first frames go out at all ports, until the answers have filled the table.
:::
::: ask Your laptop opens google.com. Whose MAC address is on the frame that leaves your laptop?
The one of your router, the gateway. MAC addresses only count up to the next stop.
:::
::: ask Can a computer in VLAN 10 reach one in VLAN 20?
Only through a router, or a switch that can route. And there you can allow or forbid it.
:::
::: ask Interview: what's the difference between a MAC and an IP address?
The MAC belongs to the network card and counts only inside one network. The IP belongs to the place where you are, and counts across all networks. ARP connects the two.
:::
::: try Type `arp -a`. Which entry is your router? Then ping another device in your network, and look again.
The router is the address that you know as the gateway. After the ping the other device is in the list too, because your computer had to ask for its MAC first.
:::

::: remember
A switch learns from senders and floods what it doesn't know. ARP turns an IP into a MAC. A VLAN makes several networks out of one switch.
:::
