# Prometheus and Grafana
part: Monitoring
> Know that something is wrong before your users write to you.
---
## Flying without instruments
Your shop is live. Is it doing well? "I think so, nobody has complained." That's like a pilot who looks out of the window and says: "Feels high enough."

@art hub
{"middle":"My app","items":[["Metrics","how much?"],["Logs","what exactly?"],["Traces","where?"]]}
These three are called the pillars of observability. Metrics say that something is wrong, traces say where, logs say why.
@end

This chapter is about the numbers. The next one is about the other two.

::: class
At the doctor's. Pulse, temperature, blood pressure: that's metrics, quick and cheap, and you see at once if something's off. "Tell me since when, and what you've eaten": that's the log. And the X-ray that follows the food through the body is the trace.
:::

## Two programs, two jobs
@art flow
{"items":[["Your app","Shows its numbers at /metrics"],["node_exporter","Shows the numbers of the server: disk, memory, processor"],["Prometheus","Comes by every 15 seconds, reads them and keeps them"],["Grafana","Draws pictures from them"],["Alertmanager","Wakes you up"]]}
Prometheus comes and fetches. Your app doesn't have to send anything.
@end

And this is what it looks like when an app shows its numbers. Simply text:

```text
# HELP http_requests_total All requests so far
# TYPE http_requests_total counter
http_requests_total{path="/cart",status="200"} 10412
http_requests_total{path="/cart",status="500"} 37
```

A name, labels in curly brackets, a number. In Node the package `prom-client` writes this for you.

| Kind | Behaves like | Example |
|---|---|---|
| **Counter** | A car's kilometre counter, only goes up | Requests, errors |
| **Gauge** | A thermometer, up and down | Memory, people online |
| **Histogram** | Boxes sorted by size | How long did answers take? |

## Start it on your laptop
Three files. In many guides the second service is missing, and then the beautiful server dashboard stays empty:

```yaml file=compose.yml
services:
  prometheus:
    image: prom/prometheus:v3.17.0
    volumes:
      - ./prometheus.yml:/etc/prometheus/prometheus.yml:ro
      - ./rules.yml:/etc/prometheus/rules.yml:ro
      - prom-data:/prometheus
    ports: ["127.0.0.1:9090:9090"]

  node-exporter:
    image: prom/node-exporter:latest
    pid: host
    volumes: ["/:/host:ro"]
    command: ["--path.rootfs=/host"]

  grafana:
    image: grafana/grafana:13.4.0
    environment:
      GF_SECURITY_ADMIN_PASSWORD: ${GRAFANA_PASSWORD:?}
    volumes:
      - grafana-data:/var/lib/grafana
    ports: ["127.0.0.1:3001:3000"]

volumes:
  prom-data:
  grafana-data:
```

```yaml file=prometheus.yml
global:
  scrape_interval: 15s

rule_files: [/etc/prometheus/rules.yml]

scrape_configs:
  - job_name: server
    static_configs:
      - targets: ["node-exporter:9100"]
  - job_name: shop
    static_configs:
      - targets: ["web:3000"]
```

The third one, `rules.yml`, comes below. Then `docker compose up -d`:

1. `localhost:9090`, *Status, Target health*: everything should say **UP**.
2. `localhost:3001`: sign in to Grafana as `admin`.
3. *Connections, Data sources, Prometheus*, address `http://prometheus:9090`. Not `localhost`, you know why.
4. *Dashboards, Import*, number **1860**. A complete picture of your server appears.

::: mistake
Opening ports 9090 and 3000 to the whole internet. Prometheus has no password by default, and your numbers tell a lot about you. That's why `127.0.0.1` stands in front. From outside, go through Nginx with a login, or through a tunnel.
:::

## Asking questions: PromQL
| Question | PromQL |
|---|---|
| Is it alive? | `up` |
| How many requests a second? | `sum(rate(http_requests_total[5m]))` |
| Divided by path | `sum by (path) (rate(http_requests_total[5m]))` |
| How full is the disk, in percent? | `100 * (1 - node_filesystem_avail_bytes{mountpoint="/"} / node_filesystem_size_bytes{mountpoint="/"})` |

@art lines
{"title":"sum(rate(http_requests_total{status=~\"5..\"}[5m]))","rows":[["http_requests_total","The counter"],["{status=~\"5..\"}","Only where the status begins with 5"],["[5m]","Look at the last five minutes"],["rate( )","How fast does it grow, in each second?"],["sum( )","All servers together"]]}
Read it from the inside out. A counter alone says little. Its speed says a lot.
@end

Let's do by hand what `rate` does. Two looks at the counter, 60 seconds apart:

```run
%%
before=10412; after=10712; seconds=60
echo "$(( (after - before) / seconds )) requests a second"
```

## What should you look at?
Not at everything. For each service, **four golden signals** are enough:

| Signal | The question |
|---|---|
| **Latency** | How long do answers take? |
| **Traffic** | How much is going on? |
| **Errors** | How many fail? |
| **Saturation** | How full are we? Disk, memory, connections |

For the time, don't take the average. Ten requests, one of them terrible:

```run
%%
printf '%s\n' 90 95 100 100 105 110 110 115 120 4000 > ms.txt
awk '{ s += $1 } END { print "average:", s/NR, "ms" }' ms.txt
sort -n ms.txt | awk '{ a[NR]=$1 } END { print "p50:", a[int(NR*0.5)], "ms"; print "p95:", a[int(NR*0.95+0.999)], "ms" }'
```

The average fits *nobody*. **p50** says: half are faster than this. **p95** says: five in a hundred wait longer than this. Those five write the angry reviews.

## Wake me up, but only if it matters
```yaml file=rules.yml
groups:
  - name: shop
    rules:
      - alert: TooManyErrors
        expr: |
          sum(rate(http_requests_total{status=~"5.."}[5m]))
            / sum(rate(http_requests_total[5m])) > 0.05
        for: 5m
        labels:
          severity: page
        annotations:
          summary: "More than 5 in 100 requests fail"
          runbook: "https://wiki.shop.in/errors"
      - alert: DiskFullSoon
        expr: predict_linear(node_filesystem_avail_bytes{mountpoint="/"}[6h], 24 * 3600) < 0
        for: 1h
        labels:
          severity: ticket
```

The second one is lovely: *if it goes on like this, the disk is full in 24 hours.* So you repair it in the afternoon, not at night.

`for: 5m` means: only if it lasts. One short hiccup wakes nobody.

### A "stupid" question: if nobody complains, isn't all well?
Most people don't complain. They leave. For every one who writes, many have quietly closed the tab. So look yourself, before they do.

## Check yourself
::: ask Does your app send its numbers to Prometheus?
No. It shows them at `/metrics`, and Prometheus comes to fetch them. For short jobs that are over before anyone comes by, there's the Pushgateway.
:::
::: ask Counter or gauge: the number of people signed in right now?
A gauge. It goes up and down.
:::
::: ask The target is DOWN in Prometheus. What do you check?
Does the address answer, with curl from the same network? Is the name right, not `localhost`? Right port? Same Docker network?
:::
::: ask Interview: why p95 instead of the average?
The average hides outliers. p95 shows what the slowest five percent experience, and those are often the people with the fullest carts.
:::
::: ask Interview: what are the four golden signals?
Latency, traffic, errors and saturation. From Google's SRE book. With these four you notice nearly every problem of a service.
:::

::: remember
Prometheus collects, Grafana draws. Look at latency, traffic, errors and saturation. Take p95, not the average. And an alarm that nobody has to act on isn't an alarm.
:::
