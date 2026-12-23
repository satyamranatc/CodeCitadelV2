# DNS: From a Name to an Address
part: Internet and DNS
> Four machines are asked, one after the other, and all of it in the time of a blink. How the phone book of the internet really works.
---
Do you know your mother's number by heart? Most people don't. They press "Mummy", and the phone looks it up. For the whole internet there's such a phone book too, and it's asked before every single page.

## Domain Names and IP Addresses
Computers need numbers, and people remember names. So there's a name for the number:

@art tokens
{"unit":"part","lines":[{"name":"Read it from right to left","items":[["www","subdomain, as many as you like"],["codecitadel","the name you buy"],["in","top-level domain (TLD)"],[".","the root, usually not written"]]}]}
From the right it goes from large to small: India's domains, then ours, then one machine in it.
@end

A name has one more advantage: you can move. If you change your hosting, the number changes but the name stays, and nobody has to learn anything new.

## Domain Name System (DNS)
One single phone book for the whole world would be gigantic, and broken all the time. So it's **spread out**. No machine knows everything, but each one knows **whom to ask next**.

## DNS Resolution Process
You want `www.example.com`. Watch who is asked.

@art wire
{"actors":[["You","laptop"],["Resolver","book"],["Root, .com","globe"],["example.com","server"]],"steps":[[0,0,"do I know it?","First the browser looks into its own memory, then the operating system does. If it's there, we're done."],[0,1,"www.example?","If not, it asks its resolver, for example the one of your provider, or 1.1.1.1."],[1,2,"who has .com?","The resolver knows nothing about it yet. It starts at the very top, with one of the root servers."],[2,1,"ask there","The root doesn't know the address, but it knows who looks after .com. And they know who looks after example.com."],[1,3,"www.example?","Now it asks the machine that is really responsible."],[3,1,"172.66.147.243","This is the only one that knows the true answer."],[1,0,"172.66.147.243","The resolver passes it on, and remembers it for the next person who asks."]]}
Root, then .com, then example.com. Each one knows only the next.
@end

You can watch this live. This is real output, shortened:

```bash
$ dig +trace example.com
.             511843  IN  NS  a.root-servers.net.
com.          172800  IN  NS  a.gtld-servers.net.
example.com.  172800  IN  NS  hera.ns.cloudflare.com.
example.com.  300     IN  A   172.66.147.243
```

Read the first column from top to bottom: root, `com`, `example.com`. And in the last line, the address.

::: class
You're looking for a student in a big university. The gate sends you to the faculty, the faculty to the department, and the department knows the room. Next time you go straight there.
:::

## Recursive and Authoritative DNS Servers
| | Recursive (the resolver) | Authoritative |
|---|---|---|
| Job | runs around and asks for you | has the real answer |
| Knows | only what it has heard | its own domains, exactly |
| Example | `1.1.1.1`, `8.8.8.8`, your provider's | `hera.ns.cloudflare.com` |

A resolver says so honestly. This comes from `nslookup`:

```text
Non-authoritative answer:
Name:    example.com
Address: 172.66.147.243
```

"Non-authoritative" isn't an error. It means: "I know this from my memory, not first hand."

### How long is it remembered?
Each answer has a **TTL** (time to live), in seconds. Above it's `300`, so five minutes. After that the resolver must ask again. A short TTL means that changes are quickly visible. A long one means fewer questions.

@art timeline
{"max":320,"unit":"ms","lanes":[{"name":"First visit","note":"nobody remembers it","blocks":[["root",0,90,0],[".com",90,90,0],["example.com",180,60,0],["page",240,80,4]]},{"name":"A minute later","note":"the resolver remembers","blocks":[["ask",0,20,0],["page",20,80,4]]},{"name":"Right after that","note":"your browser remembers","blocks":[["page",0,80,4]]}]}
The times are examples. The first one pays, and everyone after gets it almost free.
@end

::: mistake
"The website is gone!" Often it isn't. If the page opens with its IP address or on another network, but not by its name, it's DNS. Emptying the memory often helps: `ipconfig /flushdns` on Windows.
:::

### A DNS question, byte by byte
A DNS question isn't magic, only a few bytes. This builds the real packet that goes to a resolver at port 53, without sending it.

```run
def question(name):
    head = bytes([0x12, 0x34, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0])      # number, "please look it up for me", one question
    body = b"".join(bytes([len(p)]) + p.encode() for p in name.split(".")) + b"\0"
    return head + body + bytes([0, 1, 0, 1])                       # type A, internet
q = question("codecitadel.in")
print(len(q), "bytes")
print(q[12:])
```

Look at the name. There are no dots in it. Before each part stands its length: 11 letters, then 2 letters, then 0 for the end.

### A "stupid" question: why does it work with 1.1.1.1 but not with the name?
Then your line's fine, but the phone book isn't answering. Enter another one, `1.1.1.1` or `8.8.8.8`. Now you've repaired something for which others call a technician.

## Check yourself
::: ask Does the root server know the address of codecitadel.in?
No. It only knows who looks after `.in`. That's all it needs to know.
:::
::: ask Why isn't DNS terribly slow, with so many questions?
Because of the memory at each stop. Nearly all questions are answered by your browser, your computer or the resolver.
:::
::: ask What is a resolver?
The one that does the running for you. You ask it once, and it asks root, TLD and the authoritative server.
:::
::: ask You changed a record, and your friend sees the new site while you don't. Why?
Your computer or your resolver still has the old answer in its cache, until the TTL is over.
:::
::: ask Why is DNS mostly UDP?
A question and an answer fit into one packet each. A handshake would cost more than the question itself. For large answers it changes to TCP.
:::
::: ask Interview: what does the browser check before it asks a DNS server at all?
Its own cache, then the one of the operating system, and the hosts file.
:::
::: try Run `nslookup codecitadel.in`, and then `nslookup codecitadel.in 1.1.1.1`. What does the second one do differently?
It asks Cloudflare's resolver instead of yours. If the answers differ, one of them still remembers an older one.
:::

::: remember
Names for people, numbers for machines. The resolver runs, the authoritative server knows, and the TTL says how long it may be remembered.
:::
