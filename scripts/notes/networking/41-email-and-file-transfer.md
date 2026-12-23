# E-mail, SSH and File Transfer
part: Advanced Networking Concepts
> There's more than HTTP. How a mail travels, why yours lands in spam and what SPF, DKIM and DMARC do about it, and how files get safely to a server.
---
## The way of a mail
You write from `asha@gmail.com` to `ravi@yourname.in`. It feels like one step. In truth there are four, and two different protocols.

@art wire
{"actors":[["Asha's app","phone"],["Gmail","server"],["Ravi's server","server"]],"steps":[[0,1,"SMTP: please send this","Asha's app hands the mail in at her own provider, with her password, at port 587."],[1,1,"DNS: who takes mail for yourname.in?","Gmail asks for the MX record of the domain. You know that from chapter 9."],[1,2,"SMTP: a mail for ravi","Server to server, at port 25. If nobody answers, Gmail tries again for a day or more."],[2,2,"It waits in the mailbox","Ravi isn't online. That doesn't matter."]]}
SMTP brings the mail as far as the mailbox. Ravi then fetches it with another protocol.
@end

- **SMTP** pushes mail: from you to your server, and from server to server.
- **IMAP** reads it, and it **stays on the server**. So phone and laptop show the same.
- **POP3** fetches it and usually deletes it on the server. It comes from the time when people had one computer.

@art compare
{"left":{"title":"SMTP","sub":"The postman","points":["Brings mail","Ports 587 to hand it in, 25 between servers","Also what your app uses to send"]},"right":{"title":"IMAP","sub":"The letterbox with a window","points":["Shows mail, and leaves it there","Port 993","Read on the phone means read on the laptop too"]}}
One protocol brings, the other looks.
@end

SMTP is so simple that you could type it by hand:

```text
MAIL FROM:<asha@gmail.com>
RCPT TO:<ravi@yourname.in>
DATA
Subject: Notes

The notes are ready.
.
```

## Anyone can write any sender
Look at the first line. Nobody checks whether you really are Asha. It's like the back of an envelope, where you can write whatever you like. That's why there's so much false mail from "your bank".

So three checks were added. All three are TXT records in DNS:

| Record | It says | Like |
|---|---|---|
| **SPF** | only these servers may send for my domain | a list of postmen |
| **DKIM** | each mail carries my signature | a wax seal |
| **DMARC** | if neither fits: throw it away, and tell me | instructions to the porter |

```text
yourname.in                   TXT  "v=spf1 include:_spf.google.com ~all"
google._domainkey.yourname.in TXT  "v=DKIM1; k=rsa; p=MIIBIjANBg..."
_dmarc.yourname.in            TXT  "v=DMARC1; p=quarantine; rua=mailto:post@yourname.in"
```

How does the seal work? The server makes a fingerprint of the mail and signs it with a secret key. Whoever gets it fetches the public key from DNS and checks. If even one letter was changed on the way, it no longer fits.

```run
import hashlib
mail = "Please pay 5000 rupees to account 111"
changed = "Please pay 5000 rupees to account 999"
for text in (mail, mail, changed):
    print(hashlib.sha256(text.encode()).hexdigest()[:24], "|", text)
```

The same text always gives the same fingerprint. One changed digit, and it's a completely different one.

::: mistake
"The sign-up mails of my app land in spam." Nearly always one of these records is missing, or you're sending from your own small server that nobody knows. Use a mail service such as Resend, SES or Brevo, add the three records that it shows you, and wait an hour.
:::

## SSH: a safe line to another computer
With **SSH** you type here, and it runs there. Everything between is encrypted. You set it up in chapter 30. But it can carry much more than commands:

| You want to | Command |
|---|---|
| Copy one file | `scp notes.pdf asha@203.0.113.7:/home/asha/` |
| Look around and copy, like in a file manager | `sftp asha@203.0.113.7` |
| Copy a whole folder, only what has changed | `rsync -avz ./site/ asha@203.0.113.7:/var/www/site/` |
| Reach a database that's closed to the outside | `ssh -L 5433:localhost:5432 asha@203.0.113.7` |

The last one is called a **tunnel**. Your own port 5433 now leads through the SSH line to port 5432 over there. The database never has to be open to the internet.

## FTP and its successors
**FTP** is from 1971. It sends password and files in plain text, for everyone on the way to read. It also needs a second connection for the data, which annoys every firewall.

| Name | What it is | Use it? |
|---|---|---|
| FTP | the old one, without encryption | no |
| FTPS | FTP with TLS around it | if a partner demands it |
| **SFTP** | something different: files over SSH | yes |
| **HTTPS upload**, S3 | what apps use today | yes |

SFTP and FTPS sound like twins, but have nothing to do with each other. Interviewers like to ask that.

`rsync` is the cleverest of them. It compares both sides first, and sends only the difference:

```run
here = {"index.html": "v2", "style.css": "v1", "logo.png": "v1", "about.html": "v1"}
there = {"index.html": "v1", "style.css": "v1", "logo.png": "v1"}
send = [f for f, v in here.items() if there.get(f) != v]
print("send:", send)
print("skip:", [f for f in here if f not in send])
```

The real one even compares pieces **inside** a file. If one line changed in a file of 2 GB, only that piece travels.

### A "stupid" question: why does my mail land in spam?
Because anybody can write any sender on an envelope, and the post office has become suspicious. SPF, DKIM and DMARC are your signature and your stamp. Without them you look like a stranger.

## Check yourself
::: ask You read a mail on your phone, and it's marked as read on the laptop too. Which protocol is that?
IMAP. The mail and its marks are on the server.
:::
::: ask Someone sends mails in the name of your domain. Which records help?
SPF, DKIM and DMARC. DMARC with `p=quarantine` or `p=reject` tells others what to do with the false ones.
:::
::: ask What's the difference between SFTP and FTPS?
SFTP sends files over SSH, through port 22. FTPS is the old FTP with TLS around it.
:::
::: ask The database on your server is only open to localhost. How do you still look into it from your laptop?
With an SSH tunnel, `ssh -L`. Your laptop then talks to its own port, and SSH carries it over.
:::
::: ask Interview: why do mails arrive even when the other server was off for an hour?
The sending server keeps the mail in a queue, and tries again and again, often for days. Only then does the sender get a note that it failed.
:::
::: try Open a mail from a large shop in Gmail, and choose "Show original". Look for SPF, DKIM and DMARC.
There it should say PASS three times. Compare with a mail from your spam folder.
:::

::: remember
SMTP brings, IMAP shows. SPF, DKIM and DMARC prove who sent it. For files use SFTP, rsync or HTTPS, never plain FTP.
:::
