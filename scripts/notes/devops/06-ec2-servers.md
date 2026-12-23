# EC2: Your First Server
part: Cloud with AWS
> Start a computer in Mumbai, sign in from your laptop, and give it back when you're done.
---
## A room in a hotel
**EC2** stands for Elastic Compute Cloud. Each computer you rent is called an **instance**. It's like a hotel room: you choose the size, you get a key, you can move in at once, and you pay as long as you stay.

| At the hotel | At AWS | You choose |
|---|---|---|
| How the room is furnished | **AMI**, the image it starts from | Ubuntu Server LTS |
| Size of the room | **Instance type** | `t3.micro` |
| The key | **Key pair** | A file that ends in `.pem` |
| The guard at the door | **Security group** | Which ports, from where |
| The cupboard | **EBS volume**, the disk | 8 to 20 GB, gp3 |

## Reading t3.micro
@art lines
{"title":"t3.micro","rows":[["t","The family. t is a small all-rounder, good for learning"],["3","The generation. Newer is usually faster and cheaper"],["micro","The size: here 2 vCPU and 1 GB of memory"]]}
A g in it, as in t4g, means an ARM chip. Cheaper, but your programs must be built for it.
@end

| Family | Good at | For example |
|---|---|---|
| `t` | A bit of everything, short sprints | Small websites, learning |
| `m` | Balanced, all day long | Normal apps |
| `c` | Calculating | Video, games |
| `r` | Remembering | Databases, caches |
| `g`, `p` | Graphics cards | AI |

The `t` family saves up points while it rests and spends them when there's work. If the points are gone, it gets slow or costs extra, depending on the setting. That's why a "tiny website" can suddenly crawl.

## Starting one
In the console under EC2, *Launch instance*: a name, Ubuntu, `t3.micro`, *Create new key pair*. Then the guard at the door:

| Port | What for | Who may come |
|---|---|---|
| 22 | SSH, your own entrance | **My IP**, nobody else |
| 80 | HTTP | Everyone |
| 443 | HTTPS | Everyone |

::: mistake
Opening port 22 to `0.0.0.0/0`, the whole world, "because it's quicker". Bots knock within minutes, all day long. Choose *My IP*. Even better is no port 22 at all: with **Session Manager** you sign in through AWS, without a key and without an open door.
:::

## Signing in
The key file must be readable only for you. Otherwise SSH refuses it:

```bash
chmod 400 asha-key.pem
ssh -i asha-key.pem ubuntu@203.0.113.7
```

The name depends on the furniture: `ubuntu` on Ubuntu, `ec2-user` on Amazon Linux. And then the line in front of your cursor changes, and you're sitting in Mumbai.

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y nginx
curl -I localhost
```

Type the address into your browser: *Welcome to nginx!* Your first page on the internet.

### Furnished before you arrive: user data
Under *Advanced details* there's a field **User data**. A script in there runs once, at the first start, as root:

```bash
#!/bin/bash
apt update
apt install -y nginx
echo "<h1>Hello from $(hostname)</h1>" > /var/www/html/index.html
```

Now you can start ten equal servers without signing in to any of them. If it didn't work, read `/var/log/cloud-init-output.log`.

## Stop, reboot, terminate
| Action | The computer | The disk | The public address | You pay |
|---|---|---|---|---|
| **Reboot** | Starts again | Stays | Stays | As before |
| **Stop** | Off | Stays | **Changes** at the next start | Only for the disk |
| **Terminate** | Gone | Usually gone too | Gone | Nothing more |

::: class
*Stop*: you travel for a weekend and leave your suitcase in the hotel's store room. It costs a little. *Terminate*: you check out, and the room is cleaned. Whatever you forgot in it is in the bin.
:::

Your address shouldn't change? Then take an **Elastic IP**: an address that belongs to you. It costs about as much as any public address, also while the server is off. Give it back when you don't need it.

**Snapshots** are photos of a disk. Take one before every big change. From a snapshot you can make a new disk, or an image for more servers.

## What does it cost?
| Way to pay | Good for | Saves |
|---|---|---|
| **On-Demand** | Trying things, unclear needs | Nothing, but you're free |
| **Savings Plans** | What runs all year | Up to about 70 percent |
| **Spot** | Work that may be interrupted | Up to 90 percent. AWS takes it back with two minutes' warning |

A `t3.micro` in Mumbai costs about one cent an hour. Forget it for a month with its disk and address, and that's around 10 to 13 dollars. Not terrible, only annoying.

## When it doesn't connect
@art flow
{"items":[["Nothing comes back: timeout","The door is closed. Security group, or your own IP has changed"],["Connection refused","The door is open, but nobody is in. The service isn't running"],["Permission denied (publickey)","Wrong key or wrong name, ubuntu or ec2-user"],["UNPROTECTED PRIVATE KEY FILE","chmod 400 for the key"]]}
The error already says where to look. Timeout means network, refused means service, denied means key.
@end

## The same as commands
```bash
aws ec2 describe-instances --filters Name=instance-state-name,Values=running
aws ec2 stop-instances --instance-ids i-0abc123
aws ec2 start-instances --instance-ids i-0abc123
aws ec2 terminate-instances --instance-ids i-0abc123
```

### A "stupid" question: I stopped it. Why do I still have to pay?
The machine is off, but its disk is still there with your data, and so is a reserved address. Like a locked hotel room with your suitcase in it. If you don't need it any more: terminate.

## Check yourself
::: ask SSH hangs and ends in a timeout. What do you check first?
The security group: is port 22 open for my address? At home your address can change overnight. Then whether the server has a public address at all.
:::
::: ask You stopped the server and started it again. Why does the old address not work?
A normal public address is new after every stop. An Elastic IP stays.
:::
::: ask What's the difference between stop and terminate?
Stop switches it off and keeps the disk. Terminate gives the server back, and usually the disk is gone too.
:::
::: ask Interview: what is a security group?
A firewall around an instance. It only has allow rules, everything else is blocked. It's stateful: if a request may come in, the answer may go out by itself.
:::
::: try Start a server with user data, open its page, take a snapshot, and terminate it. Then look in the console if anything is left.
Look at Volumes, Snapshots and Elastic IPs. These three are what people forget, and they go on costing.
:::

::: remember
Image, size, key, guard, disk: that's a server. Port 22 only for you. Timeout is network, refused is service, denied is key. And terminate what you don't use.
:::
