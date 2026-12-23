# Logs, Alerts and Tracing
part: Monitoring
> The diary of your app, a request followed on its way, and a phone that rings only for a reason.
---
## A good diary
With one server you type `tail -f app.log`. With twenty containers that come and go, the log is gone together with the container. So two things change: *how* you write, and *where* it ends up.

**Write for a machine.** One line, one JSON:

```json
{"time":"2026-12-18T10:04:11Z","level":"error","msg":"payment failed","order":4711,"ms":5021,"trace":"a1f9"}
```

Is that uglier than `Payment failed!!`? For you, a little. But now you can ask questions:

```run
printf '%s\n' '{"time":"10:01","level":"info","msg":"paid","order":4709,"ms":180}' '{"time":"10:02","level":"error","msg":"payment failed","order":4710,"ms":5010}' '{"time":"10:03","level":"info","msg":"paid","order":4711,"ms":210}' '{"time":"10:04","level":"error","msg":"payment failed","order":4712,"ms":5021}' > app.log
%%
jq -c 'select(.level == "error") | {time, order, ms}' app.log
jq -s 'map(select(.level == "error")) | length' app.log
```

Both failures took about 5,000 ms. Aha: a timeout at the bank. No reading, only asking.

| Level | Means | Example |
|---|---|---|
| `error` | Something failed, somebody should look | Payment failed |
| `warn` | Strange, but it goes on | Second try needed |
| `info` | Normal, good to know | Order 4711 paid |
| `debug` | Only while searching | Everything |

**Containers write to the screen**, not into files (`stdout`). Somebody else collects it.

::: mistake
Passwords, whole card numbers, tokens or complete requests in the log. Logs are read by many people and kept for a long time. Write `order: 4711`, not the customer with name and address.
:::

## Collecting all the diaries
@art flow
{"items":[["Your containers","Write to stdout"],["Collector","Fluent Bit, Grafana Alloy, or Filebeat on each server"],["Store","Elasticsearch or Loki"],["Window","Kibana or Grafana: search, filter, draw"]]}
One place for all logs, even from containers that died long ago.
@end

@art compare
{"left":{"title":"ELK","sub":"Elasticsearch, Logstash, Kibana","points":["Indexes every word","Very strong search","Needs much memory and care"]},"right":{"title":"Loki","sub":"By the makers of Grafana","points":["Indexes only the labels","Cheap, small","Fits next to Prometheus"]}}
On AWS there's a third one, already there: CloudWatch Logs.
@end

In Loki you ask nearly like in Prometheus: `{app="shop"} | json | level="error"`. And decide how long you keep logs. "For ever" becomes the biggest line on your bill.

## Tracing: following one request
"The cart is slow." But a click goes through five services. Which one is it? **Tracing** gives each request a number at the door, and passes it along everywhere:

@art timeline
{"max":900,"unit":"ms","lanes":[{"name":"web","blocks":[["GET /cart",0,900,1]]},{"name":"cart","blocks":[["load cart",40,820,2]]},{"name":"database","blocks":[["query",60,60,4]]},{"name":"prices","blocks":[["ask prices",140,690,4]]}]}
One look is enough: the price service takes 690 of 900 milliseconds. Each bar is a span, all together are a trace.
@end

**OpenTelemetry** (OTel) is the common language for this. You build it into your app once, and can send the result to Jaeger, Grafana Tempo, Datadog or AWS. For Node a lot goes by itself:

```bash
npm i @opentelemetry/api @opentelemetry/auto-instrumentations-node
OTEL_SERVICE_NAME=cart \
OTEL_EXPORTER_OTLP_ENDPOINT=http://collector:4318 \
node --import @opentelemetry/auto-instrumentations-node/register server.js
```

The best trick: write the trace number into your logs too. Then one click leads from "slow" to "here's what happened". With a lot of traffic you don't keep every trace, but a few in a hundred, and all that failed.

## Alerts that people don't mute
Who gets 200 messages a day reads none. That's called **alert fatigue**, and it's dangerous, because the important one drowns. Ask three questions before you set up an alarm:

1. Does a user notice it?
2. Do I have to do something *now*?
3. Do I know what?

| All three yes | Ring the phone |
|---|---|
| Important, but tomorrow is fine | A ticket |
| Only interesting | A dashboard |

"Processor at 90 percent" at night isn't an alarm if all answers are fast. "Nobody can pay" is.

To each alarm belongs a **runbook**: a short page with *what does this mean, where do I look, how do I stop it*. Written for someone who was asleep a minute ago.

## On-call: when it rings
@art flow
{"items":[["1. Answer","I've seen it, I'm on it"],["2. Stop the pain","Roll back, switch off, scale up"],["3. Say something","A short message every 30 minutes, also if there's nothing new"],["4. Find the reason","Now, with calm"],["5. Learn","A report without blame, with two or three real tasks"]]}
First stop the bleeding, then look for the cause. Most people do it the other way round.
@end

::: class
A pipe bursts in the kitchen. You don't first study which screw was too weak. You turn off the water, and tell the family: no water until five. Then you look for the screw. And in the evening you think about why nobody knew where the main tap was.
:::

That report at the end is called a **blameless postmortem**: what happened, when, how did we notice, what helped, what will we change? Not: who. "Ravi typed the wrong command" isn't a reason. "One wrong command could delete everything, without being asked" is one.

### A "stupid" question: shouldn't I set an alarm for everything, to be safe?
Then your phone rings forty times a day, and on the forty-first you won't look. That one was real. Only ring for things that somebody must do something about *now*.

## Check yourself
::: ask Why logs as JSON?
Then programs can filter and count them, by order, level or time, without guessing from sentences.
:::
::: ask What's the difference between a span and a trace?
A span is one piece of work, with a beginning and an end. The trace is the whole journey, made of many spans.
:::
::: ask It's three at night, and the new version is broken. What do you do first?
Go back to the old version. You look for the reason afterwards, when nobody is suffering any more.
:::
::: ask Interview: ELK or Loki?
ELK if I need strong full-text search over everything and can look after it. Loki if I mostly filter by app and time, want it cheap, and already use Grafana.
:::
::: ask Interview: what's the difference between monitoring and observability?
Monitoring answers questions I thought of before: is the disk full? Observability lets me answer new ones afterwards, from metrics, logs and traces together.
:::

::: remember
Logs as JSON to stdout, without secrets. Traces show where the time goes. Alarms only when users suffer and someone can act. First stop the pain, then find the cause.
:::
