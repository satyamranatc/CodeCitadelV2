# Reliability: SRE, Safe Releases and Costs
part: Safe and sound
> How reliable is reliable enough? Ship without fear, survive a fire, and pay less for it.
---
## 100 percent is the wrong goal
"It must never go down!" Sounds good, and is impossible to pay for. Your user's Wi-Fi fails more often than that anyway. So Google asked a better question: *how much failure is all right?* From that came **SRE**, Site Reliability Engineering.

| Word | In everyday words | Example |
|---|---|---|
| **SLI** | What we measure | Share of requests that work |
| **SLO** | What we aim for | 99.9 percent in 30 days |
| **SLA** | What we promise in the contract | 99.5 percent, or money back |
| **Error budget** | What may go wrong | The 0.1 percent that's left |

How much is that in time? Let's work it out:

```run
%%
for slo in 99 99.9 99.99 99.999; do
  awk -v s=$slo 'BEGIN { printf "%-7s  %8.1f minutes in 30 days\n", s, 30*24*60*(100-s)/100 }'
done
```

With 99.9 you have about 43 minutes a month. And each further nine costs about ten times as much effort.

**The error budget settles the old quarrel** between Dev and Ops. Budget left? Ship new things, be brave. Used up? Then first make it stable. Nobody has to argue, the number decides.

::: class
Pocket money for mistakes. You have 43 minutes a month. If you're careful, you can afford an experiment on the 25th. If everything was gone by the 3rd, you stay at home and do your homework.
:::

**Toil** is the other SRE word: work by hand that comes again and again and leaves nothing behind. SREs try to spend no more than half of their time on it. The rest goes into programs that make it disappear.

## Going live without fear
| Way | How it works | Good | Less good |
|---|---|---|---|
| **Recreate** | Old off, new on | Simple | A break |
| **Rolling** | One after another | No break, costs nothing | For a while both versions run |
| **Blue-green** | A complete second set, then switch over | Back in a second | Twice the servers for a while |
| **Canary** | First for 5 of 100 visitors | Mistakes hit only a few | Needs good numbers |
| **Feature flag** | It's live, but hidden behind a switch | Switch off without a deploy | Old switches must be cleaned up |

Miners once took a canary down with them. If the bird fell silent, they got out. A canary release is the same: a few see the new version first, and the dashboard says whether the bird still sings.

@art graph
{"nodes": ["Visitors", "Load balancer", "Version 1.0", "Version 1.1"], "links": [[0, 1], [1, 2, "95 of 100"], [1, 3, "5 of 100"]]}
No more errors with 1.1? Then 25, 50, 100. Otherwise back to 0, and only a few noticed.
@end

::: mistake
Forgetting the database. During a rolling update the old and the new version run *at the same time*, on the same tables. If the new one renames a column, the old one crashes. So in three steps: add the new column, let both be filled, and only with a later release delete the old one. (*Expand and contract.*)
:::

## One big app or many small ones?
@art compare
{"left":{"title":"Monolith","sub":"One app, one deploy","points":["Simple to build, test and run","One change, one release","Right for nearly every beginning"]},"right":{"title":"Microservices","sub":"Many small apps","points":["Teams ship independently","Each scales on its own","The network now stands in between, with all its troubles"]}}
Microservices solve a problem of big teams. If you're five people, you don't have it.
@end

A good way in between: one app with clean rooms inside, and cut out only what really needs it.

If services call each other, calls *will* fail. Four old friends help:

- **Timeout.** Never wait for ever.
- **Retry**, with longer and longer pauses and a little chance in them, and only if doing it twice does no harm.
- **Circuit breaker.** If it fails all the time, stop asking for a while.
- **Queue.** If it needn't be now, put it in a line (SQS, RabbitMQ, Kafka).

## The fire: disaster recovery
Two numbers say how well you're prepared:

@art compare
{"left":{"title":"RPO","sub":"How much data may be lost?","points":["Backup every night: up to 24 hours","Looks back from the accident"]},"right":{"title":"RTO","sub":"How long may it take?","points":["Until it runs again","Looks forward from the accident"]}}
Point back, time forward. Ask the business for both numbers, not the technicians.
@end

| Plan | Back after | Costs |
|---|---|---|
| **Backup and restore** | Hours | Little |
| **Pilot light**: data is copied, the servers are off | Tens of minutes | Some |
| **Warm standby**: a small copy runs along | Minutes | More |
| **Active-active**: both regions work | Nearly nothing | Much |

Remember **3-2-1** for backups: three copies, on two kinds of storage, one somewhere else. And at least one that can't be deleted, not even by a thief with your password.

::: mistake
A backup that was never restored is only a hope. Put it in the calendar: every three months, build the database from the backup, with a clock. Many found out on the worst day of their lives that the file was empty.
:::

## Saving money on AWS
In this order. The first two bring the most:

1. **Switch off what nobody uses.** Test servers at night and at weekends: that's about 65 percent less.
2. **Right size.** A server at 5 percent load is too big. *Compute Optimizer* tells you which.
3. **ARM (Graviton)**, types with a `g`. Often cheaper for the same work.
4. **Savings Plans** for what runs all year, **Spot** for what may be interrupted.
5. **Clean up:** old snapshots, loose disks, forgotten load balancers and NAT gateways.
6. **S3 and logs:** lifecycle rules, and an end for log files.

Is the 65 percent right?

```run
%%
echo "A week has $((24 * 7)) hours"
echo "Monday to Friday, 12 hours a day: $((5 * 12)) hours"
echo "Saved: $(( 100 - 100 * 60 / 168 )) percent"
```

Put a label on everything (`team`, `project`, `environment`). Otherwise nobody can say whose 400 dollars those are.

### A "stupid" question: 99.9 percent sounds perfect. Isn't it?
It's about 43 minutes of silence a month. For a blog, wonderful. For a payment system on the evening before Diwali, a disaster. First ask what a minute costs.

## Check yourself
::: ask What's an error budget?
What's left to 100 percent after the goal. With 99.9 percent, about 43 minutes a month may go wrong, and you may spend them on new things.
:::
::: ask Blue-green or canary: what's the difference?
Blue-green switches everybody over at once. Canary lets a small part go first and increases step by step.
:::
::: ask You make a backup every night at two. The database dies at six in the evening. What's your RPO?
In this case 16 hours are lost, and in the worst case it's 24. If that's too much, you need point-in-time recovery.
:::
::: ask Interview: SLI, SLO and SLA?
The SLI is the measured value, the SLO our own goal for it, the SLA the promise to the customer with consequences. The SLO is stricter than the SLA, so that we notice before it gets expensive.
:::
::: ask Interview: monolith or microservices for a new product?
A well-structured monolith. One deploy, one database, easy to change while we're still learning. I'd split when teams block each other or one part has to scale quite differently.
:::

::: remember
Choose how reliable is enough, and spend the rest on new things. Small part first, old database stays compatible. And a backup counts only when you've restored it.
:::
