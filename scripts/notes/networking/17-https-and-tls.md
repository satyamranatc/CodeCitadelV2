# HTTPS, TLS and Certificates
part: HTTP and HTTPS
> Two strangers agree on a secret in front of everybody. How that's possible, who vouches for whom, and what the warning in the browser really wants to tell you.
---
## HTTPS
HTTP is a **postcard**. Everyone who carries it can read it: the café with its Wi-Fi, the provider, each router. And they could even change it.

**HTTPS** is the same HTTP in a sealed envelope. It gives you three things:

@art flow
{"plain":true,"items":[["Nobody can read it","Encryption"],["Nobody can change it","Integrity. If a single bit is different, it's noticed"],["It's really them","Identity. You're talking to your bank, and not to somebody who pretends to be"]]}
The third one is the most important, and the one people forget.
@end

What can still be seen from outside: **with which website** you talk (address, and usually the name), when, and how much. Not which page, not what you type, and not the answer.

## SSL vs TLS
It's the same idea, but another age. **SSL** is the old name from the nineties, and all its versions are broken. Since 1999 it's called **TLS**. Today you use TLS 1.2 or 1.3. People still say "SSL certificate" out of habit, and they mean TLS.

## TLS Handshake
Here is the puzzle: two strangers want to agree on a secret key, but everything they say can be heard. How?

::: class
With colours. Both take the same yellow paint, and everyone may see that. Each secretly mixes in a colour of their own, and sends the mixture over. Then each adds their secret to the other's mixture. Now both have **exactly the same** colour. Whoever was listening only has the two mixtures, and can't separate them again.
:::

In mathematics this is called **Diffie-Hellman**. This is how it looks in TLS 1.3:

@art wire
{"actors":[["Browser","browser"],["Server","server"]],"steps":[[0,1,"Hello! My mixture, and what I can do","The browser sends its half of the key straight away, and a list of the methods it knows."],[1,0,"Hello! My mixture","The server answers with its half. From here both can work out the same secret."],[0,0,"works out the key","Nobody on the way can do this, although they've seen both halves."],[1,0,"my certificate, with signature","This is already encrypted. It proves: I'm really example.com.","lock"],[0,0,"checks it","Is the name right? Is the date right? Is it signed by someone I trust?"],[0,1,"finished, and GET /","The first request goes along at once. One single round trip was enough.","lock"]]}
TLS 1.3. The older 1.2 needed two round trips.
@end

With `curl -v` you can watch it. Real output, shortened:

```text
* ALPN: curl offers h2,http/1.1
* TLS handshake, Client hello (1)
* TLS handshake, Server hello (2)
* TLS handshake, Certificate (11)
* TLS handshake, Finished (20)
* SSL connection using TLSv1.3
* ALPN: server accepted h2
```

### Two kinds of keys
- **Asymmetric:** a pair. What one locks, only the other can open. Slow. Used for the greeting and the signature.
- **Symmetric:** one key for both. Very fast. Used for all the data after that.

So: the slow one, to agree on the fast one.

## Digital Certificates
The colours solve the listening. But what if someone stands **in the middle**, and mixes colours with both sides? Then you're talking secretly, but to the wrong person.

That's what the **certificate** is for: a passport for a website. This is the real one of `example.com`:

@art lines
{"title":"A certificate","rows":[["subject: CN=example.com","For whom it was made"],["issuer: SSL Corporation, Cloudflare TLS Issuing ECC CA 3","Who signed it"],["start date: Nov 24 2026","Valid from"],["expire date: Feb 22 2027","Valid until: only three months"],["subjectAltName: example.com","The names it counts for"]]}
Inside there's also the public key of the server. The private one never leaves it.
@end

## Certificate Authorities
Who signs such passports? **Certificate authorities** (CA), such as Let's Encrypt, DigiCert or Google. Your computer came with a list of about 150 that it trusts. They're called **roots**.

@art graph
{"nodes":["Root CA: on your computer","Intermediate CA","example.com"],"links":[[0,1,"signs"],[1,2,"signs"]]}
The chain of trust. The browser follows it upwards until it meets somebody it knows.
@end

The root itself is kept in a safe and is hardly ever used. That's why there's someone in between.

**Let's Encrypt** gives certificates away for free. It only checks whether the domain is really yours: you place a secret file on your server, or a TXT record in the DNS.

### When the browser warns
| Message | Usually means |
|---|---|
| `ERR_CERT_DATE_INVALID` | expired, the renewal didn't run |
| `ERR_CERT_COMMON_NAME_INVALID` | made for another name, for example without `www` |
| `ERR_CERT_AUTHORITY_INVALID` | signed by itself, or the intermediate one is missing |

::: mistake
Switching off the check, because "then it works": `rejectUnauthorized: false` in Node, or `curl -k`. Then you still have the envelope, but you no longer look at who's getting it. Fix the certificate, and never take this line into production.
:::

And one more: the lock doesn't say that a website is **honest**. A fraud can get a certificate for `paytm-offer.xyz` too. It only says: you're really talking to this name.

### Agree on a secret in public
Two people can agree on a secret key while everybody listens. It sounds impossible, and it's the heart of TLS. With small numbers you can follow it:

```run
p, g = 23, 5                                  # everyone may know these two
asha, server = 6, 15                          # secret, never sent
A, B = g ** asha % p, g ** server % p         # these two go over the line
print("the spy sees:", p, g, A, B)
print("Asha works out:  ", B ** asha % p)
print("the server does: ", A ** server % p)
```

Both get 2, and 2 was never sent. With such small numbers a spy could simply try. In reality the numbers are gigantic, and trying them all would take longer than the universe has existed.

### A "stupid" question: the lock is there. So is the page honest?
No! The lock only says: nobody can listen in on the way. A cheat can have a lock too, for free, in two minutes. Read the *name* in the address bar. That's where he gives himself away.

## Check yourself
::: ask In a café with open Wi-Fi you sign in on an HTTPS page. Can the person at the next table read your password?
No. They see at most which website you're talking to.
:::
::: ask Why isn't everything encrypted with the asymmetric method?
It's far too slow. It's only used to agree on a symmetric key.
:::
::: ask The certificate has run out. Is the line still encrypted?
Technically yes. But nobody vouches any more that it's the right server, so the browser warns.
:::
::: ask What is the job of a certificate authority?
It checks that the domain is yours, and signs that. Your browser trusts it because its key was already there when it was installed.
:::
::: ask Does HTTPS hide which website you visit?
Not completely. The content and the path are hidden. The name can often still be seen, in DNS and at the start of TLS, though newer techniques hide that too.
:::
::: ask Interview: why two kinds of encryption?
The asymmetric kind can agree on a key between strangers, but it's slow. The symmetric kind is fast, but needs a shared key. So first the one, then the other.
:::
::: try Click on the lock (or the sign beside the address) in your browser, and look at the certificate. Who signed it, and until when is it valid?
If it runs out in less than three months, it's probably from Let's Encrypt or a similar service that renews by itself.
:::

::: remember
Secret, unchanged, genuine. The mixture makes the key, the certificate proves the name, and the CA vouches for it.
:::
