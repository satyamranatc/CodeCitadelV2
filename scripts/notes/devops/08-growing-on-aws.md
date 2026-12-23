# Growing on AWS: Network, Storage, Load Balancer
part: Cloud with AWS
> From one lonely server to an app that survives a broken one.
---
## What's wrong with one server?
One server carries everything: the app, the database, the photos. It works. Until the disk is full, or the building loses power, or the newspaper writes about you. Then *everything* is gone at once.

So we pull it apart. Each piece gets the place where it's best off:

@art graph
{"nodes": ["Visitors", "Route 53: the name", "Load balancer", "Server in zone a", "Server in zone b", "RDS database", "S3: photos"], "links": [[0, 1], [1, 2], [2, 3], [2, 4], [3, 5], [4, 5], [4, 6]]}
The standard picture of a web app on AWS. You can draw it in every interview. (Both servers use S3, one arrow is enough.)
@end

The trick behind it: the servers are **stateless**. They keep nothing. Photos are in S3, orders in the database, so any server can answer any visitor. And if one dies, nothing is lost.

## VPC: your own land
A **VPC** is your fenced network inside AWS. You divide it into **subnets**:

@art compare
{"left":{"title":"Public subnet","sub":"The shop window","points":["Has a way to the internet","Load balancer"]},"right":{"title":"Private subnet","sub":"The back room","points":["Nobody gets in from outside","App servers and database"]}}
A database never belongs in the shop window.
@end

| Part | What it is |
|---|---|
| **Internet gateway** | The gate in the fence, for both directions |
| **Route table** | The signs: "to the internet, this way" |
| **NAT gateway** | A one-way door: the back room can go out (for updates), but nobody comes in. Costs by the hour |
| **Security group** | The guard at each server |

What makes a subnet public is only one line in its route table: `0.0.0.0/0` goes to the internet gateway.

A nice trick: security groups may name *each other*. "The database takes port 5432 only from the group `app-servers`." No address to look after, however many servers there are.

## S3: the storage hall
S3 keeps files (called *objects*) in **buckets**. No limit, and built so that losing a file is extremely unlikely.

```bash
aws s3 mb s3://asha-shop-photos-2026
aws s3 cp cat.jpg s3://asha-shop-photos-2026/products/cat.jpg
aws s3 sync ./build s3://asha-shop-web --delete
```

| Good to know | |
|---|---|
| The name is unique in the whole world | `photos` was taken long ago |
| New buckets are private | Leave it so. For a website, put **CloudFront** in front |
| **Versioning** | Old versions stay. Saves you from yourself |
| **Lifecycle rules** | "After 90 days into the cheap cellar" |
| **Presigned URL** | A link that works for ten minutes. For uploads and private files |

::: mistake
Making a bucket public so that "the pictures load". Whole customer databases have leaked to the world this way. Keep *Block Public Access* on, and let CloudFront or a presigned URL hand out the files.
:::

## RDS: a database without night shifts
You could install PostgreSQL on EC2 yourself. Then you also do updates, backups and repairs. **RDS** does that for you:

- **Automatic backups**: back to any minute in the last days (up to 35).
- **Multi-AZ**: a twin in the second building that takes over when the first fails.
- **Read replicas**: copies for reading, if very many people read.

These two are often mixed up. Multi-AZ is for *safety*, read replicas are for *speed*.

## The load balancer and the manager
An **Application Load Balancer** (ALB) stands in front, takes HTTPS, and spreads the requests. Every few seconds it asks each server "are you well?", at an address such as `/health`. No `200`? Then nobody is sent there any more.

An **Auto Scaling group** (ASG) looks after the *number* of servers:

| You say | Example |
|---|---|
| Minimum | 2, one in each zone |
| Maximum | 6, so that the bill has a roof |
| Goal | Keep the processor at about 60 percent |

When it's full, a new one comes. At night one goes. If one dies, it's replaced by itself. The template it builds them from is called a *launch template*: image, size, and a user data script.

::: class
A bank with six counters. Two are always open. If the queue gets long, the manager opens a third, and at noon a fourth. In the evening they close again. And if a clerk gets sick, somebody else sits down there. Customers only see: it goes on.
:::

## Route 53: the name
Buy `shop.in`, or bring it along, and let it point to the load balancer. For that AWS has the **alias record**. It behaves like an `A` record, follows the load balancer's changing addresses, and works for the bare `shop.in` too.

Route 53 can also ask if a target is alive, and send visitors to another region if it isn't. The certificate for HTTPS is free, from **ACM** (AWS Certificate Manager).

## You don't need all of this
| Your app | Enough for now |
|---|---|
| A portfolio, a static site | S3 with CloudFront, or Vercel |
| A first product, a few hundred people | One EC2 with Docker, a daily backup |
| A shop that must not go down | Two zones, ALB, ASG, RDS Multi-AZ |
| Many teams, many services | Containers on ECS or Kubernetes |

Start small. Going from line 2 to line 3 is easy if your servers keep nothing themselves.

### A "stupid" question: wouldn't one very large server be simpler?
Simpler, yes, and for a long time perfectly right. But a big one can fall over too. Two small ones in two buildings survive a power cut. You change over when a breakdown costs more than the trouble.

## Check yourself
::: ask What makes a subnet public?
Its route table sends 0.0.0.0/0 to an internet gateway. Without that line it's private.
:::
::: ask Users' photos disappear when a server is replaced. Why?
They were saved on the server's own disk. Put them into S3, so that servers keep nothing.
:::
::: ask How does the load balancer know that a server is broken?
Through health checks. It asks an address such as `/health`, and a few failures in a row are enough to leave it out.
:::
::: ask Interview: Multi-AZ or read replica?
Multi-AZ keeps a standby copy in another zone and switches over by itself, for availability. Read replicas are extra copies that take read queries, for performance. Their data can lag a moment behind.
:::
::: ask Interview: design a web app on AWS that survives the loss of one zone.
Route 53 to an ALB in two zones. Behind it an Auto Scaling group with at least two instances in private subnets, one for each zone. RDS Multi-AZ. Files in S3. Servers keep no state, so any of them can be replaced.
:::

::: remember
Pull things apart: files to S3, data to RDS, servers keep nothing. Then a load balancer and two zones are enough to survive a broken building.
:::
