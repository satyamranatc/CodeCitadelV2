# DNS Records and Your Own Domain
part: Internet and DNS
> A, CNAME, MX and TXT, and what you type in when you connect a domain to your project. And why it sometimes takes hours until everybody sees it.
---
You've rented a shop. Now the sign has to go up, the letter box, and a note for the postman: "Post for the first floor, please ring at the back." A domain is such a shop, and DNS records are the notes at the door.

## Domain Registration
You don't buy a domain. You **rent** it, usually by the year. Three parties take part:

@art flow
{"items":[["Registry","Runs a whole ending. For .in that's NIXI, for .com Verisign"],["Registrar","The shop where you rent it: GoDaddy, Hostinger, Namecheap, Cloudflare"],["You","Say which nameservers look after your domain. From then on, they give the answers"]]}
From the owner of the ending down to you.
@end

Two tips from practice: switch on **automatic renewal**, because lost domains are quickly taken by others. And switch on the privacy option, if there is one, or your phone number may be public.

## DNS Records: A, AAAA, CNAME, MX, TXT, NS
At your nameserver lies a small table. Each line is a **record**, and answers one kind of question.

| Type | Question | Example |
|---|---|---|
| **A** | Which IPv4 address? | `codecitadel.in` → `216.198.79.1` |
| **AAAA** | Which IPv6 address? | `example.com` → `2606:4700:83b5:…` |
| **CNAME** | What's your real name? | `www` → `cname.vercel-dns.com` |
| **MX** | Who takes the e-mail? | `google.com` → `smtp.google.com` |
| **TXT** | Any note, mostly as proof | `"v=spf1 include:_spf.google.com ~all"` |
| **NS** | Who looks after this domain? | `example.com` → `hera.ns.cloudflare.com` |

A real question, and a real answer:

```bash
$ dig google.com MX +short
10 smtp.google.com.
```

The 10 is the priority. If there are several, the smallest number is tried first.

### A or CNAME?
An **A** record points to a number. A **CNAME** points to another *name*, and lets its owner take care of the number. That's good with Vercel, Netlify or GitHub Pages: they can move their servers, and you don't have to do anything.

@art graph
{"nodes":["www.codecitadel.in","cname.vercel-dns.com","216.198.79.1"],"links":[[0,1,"CNAME"],[1,2,"A"]]}
A nickname that leads to the real name, and from there to the number.
@end

One rule you'll stumble over: the bare domain (`codecitadel.in`, without anything in front) can't have a CNAME. Use an A record there, or what some providers call ALIAS or "flattening".

### Connecting a domain to Vercel
1. In Vercel: *Settings, Domains*, type in your domain.
2. Vercel shows you which records it wants.
3. At your registrar, under *DNS*, type in exactly these: usually an **A** for `@` and a **CNAME** for `www`.
4. Wait. Vercel then also fetches the certificate by itself.

`@` stands for the bare domain.

## DNS Propagation
You change a record, and *you* see the new page, but your friend still sees the old one. For hours! This is called **propagation**, although nothing is being spread. It's the other way round: **old answers are being forgotten**.

@art timeline
{"max":60,"unit":"minutes","lanes":[{"name":"Your change","blocks":[["new address is saved",0,60,4]]},{"name":"Resolver in Indore","note":"asked long ago","blocks":[["old",0,10,1],["new",10,50,2]]},{"name":"Resolver in Delhi","note":"asked just before your change","blocks":[["still the old one, until its TTL is over",0,58,1]]}]}
Everyone forgets at another time, because everyone asked at another time. The TTL here is one hour.
@end

::: class
You have a new phone number. Whoever asks you today gets the new one. But whoever wrote down the old one last week will go on calling it, until they look again.
:::

**The trick of the professionals:** the day *before* a move, set the TTL to 300 seconds. Then, on the day itself, everyone forgets the old answer in five minutes.

::: mistake
Deleting the MX and TXT records while tidying up, because "the website doesn't need them". Right, but your e-mail does. From this moment on, no more mails arrive, and you only notice it days later. Take a picture of the table first.
:::

### A "stupid" question: why does it take so long until everyone sees the change?
Because many people have written down the old address, and only look again when their note runs out. That time is the TTL. Lower it a day *before* you move, not afterwards.

## Check yourself
::: ask Which record do you need so that `mail@yourname.in` works?
MX records that point to your e-mail provider. And TXT records (SPF, DKIM), so that your mails don't land in spam.
:::
::: ask A website moves at 10:00. The TTL was 24 hours. Until when may someone see the old server?
Until 10:00 on the next day. So leave the old server running for that long.
:::
::: ask What's the difference between an A record and a CNAME?
A points to an address. A CNAME points to another name, which then has to be looked up itself.
:::
::: ask Why can't you usually put a CNAME on `yourname.in` itself?
The bare domain must also hold NS and SOA records, and a CNAME allows no neighbours. Many providers help with ALIAS or flattening.
:::
::: ask You move the site tomorrow. What do you do today?
Lower the TTL, for example to 300 seconds. Then everybody notices the move within five minutes.
:::
::: ask Interview: how do you prove to Google that a domain is yours?
With a TXT record that holds a text from Google. Only the owner can write it.
:::
::: try Ask for the records of any domain with `dig example.com NS +short` or `nslookup -type=ns example.com`. What do you learn?
Who runs its DNS. Often you can see from that where it's hosted.
:::

::: remember
A to a number, CNAME to a name, MX for mail, TXT as proof. And nothing spreads: old answers are forgotten.
:::
