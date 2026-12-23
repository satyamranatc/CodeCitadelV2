# YAML and JSON
part: Foundations
> Two ways to write down settings. Every tool that follows speaks one of them.
---
## Why settings have their own language
From here on you'll often tell a tool *what you want*: three copies of the app, port 80, this password from over there. You write it into a file, and the tool reads it. There are two languages for such files. They say the same things in a different dress:

@art compare
{"left":{"title":"JSON","sub":"Made for machines","points":["Brackets and quotes everywhere","No comments allowed","APIs, package.json, AWS policies"]},"right":{"title":"YAML","sub":"Made for people","points":["Spaces instead of brackets","Comments with #","Docker Compose, Kubernetes, GitHub Actions"]}}
JSON is a form with boxes. YAML is a neat list in a notebook.
@end

The same shop, twice:

```json file=shop.json
{
  "name": "shop",
  "port": 3000,
  "live": true,
  "tags": ["web", "node"],
  "db": { "host": "10.0.2.9", "size": 20 }
}
```

```yaml file=shop.yml
name: shop          # a comment, finally
port: 3000
live: true
tags:
  - web
  - node
db:
  host: 10.0.2.9
  size: 20
```

## Only three things exist
| Thing | JSON | YAML |
|---|---|---|
| A value with a name | `"port": 3000` | `port: 3000` |
| A list | `["web", "node"]` | One line each, with `- ` in front |
| A group | `{ ... }` | Two spaces further in |

That's all. Every huge Kubernetes file is only these three, put into each other.

::: class
Think of an address: country, city, street, house. Each belongs *inside* the one before. In YAML you show "belongs inside" by moving two spaces to the right. Nothing else. So the spaces aren't decoration, they *are* the meaning.
:::

The combination you'll meet most is a list of groups. One dash, one item:

```yaml
containers:
  - name: web
    image: nginx
  - name: api
    image: shop-api
```

Two containers, each with a name and an image. The dash starts a new one, and everything below it stands in line with the first word.

## Reading JSON in the terminal: jq
APIs answer in JSON, often on one endless line. `jq` makes it readable, and picks out what you need:

```run
%%
jq .port shop.json
jq -r '.tags[]' shop.json
jq -c '{name, host: .db.host}' shop.json
```

`-r` leaves the quotes away, good for scripts. You'll use this with AWS all the time.

## Where YAML bites
| You write | YAML understands | Better |
|---|---|---|
| A Tab | An error | Two spaces |
| `version: 3.10` | The number 3.1 | `"3.10"` |
| `country: NO` | In many tools: *false* | `"NO"` |
| `ports: 22:22` | In old tools: a time | `"22:22"` |
| `zip: 012345` | Perhaps another number | `"012345"` |
| `title: Docker: a start` | An error, two colons | `"Docker: a start"` |

Let's watch the first lines of that table happen. Here's a file, and what a YAML reader makes of it:

```yaml file=traps.yml
python: 3.10
python_ok: "3.10"
country: NO
country_ok: "NO"
```

```run
%%
ruby -ryaml -rjson -e 'puts JSON.pretty_generate(YAML.load_file("traps.yml"))'
```

Norway became *false*, and Python 3.10 became 3.1. Both have really happened to people. **If it's text, put it in quotes.**

::: mistake
One space too few, and no error at all. The setting simply belongs to somebody else now, and the tool ignores it without a word. When something "doesn't work", first check the *column*, then the value. In VS Code, the YAML extension from Red Hat draws lines for you and knows the Kubernetes words.
:::

## Long texts
```yaml
script: |
  npm ci
  npm test
note: >
  This is one long
  sentence.
```

`|` keeps the line breaks, good for scripts. `>` glues the lines together. You'll see `|` in every GitHub Actions file.

Several documents in one file are separated by a line `---`. Kubernetes uses that a lot.

## Is it right? Check before you send
| File | Check |
|---|---|
| JSON | `jq . file.json` |
| Docker Compose | `docker compose config` |
| Kubernetes | `kubectl apply --dry-run=server -f file.yml` |
| GitHub Actions | The free tool `actionlint` |
| Terraform (own language, HCL) | `terraform validate` |

### A "stupid" question: why does it break because of a space?
Because in YAML the space *is* the grammar. Moving something in means "belongs to the line above". Two spaces, never the Tab key. Then you'll get along.

## Check yourself
::: ask Can you write a comment in JSON?
No. That's one reason why people write settings in YAML.
:::
::: ask What does a dash at the start of a line mean in YAML?
A new item in a list. What stands in line with the word after it belongs to this item.
:::
::: ask Why should you write "3.10" in quotes?
Without quotes it's a number, and 3.10 as a number is 3.1.
:::
::: ask Interview: you changed a value in a Kubernetes file and nothing happens. Where do you look?
At the indentation first, whether the field sits at the right level. Then a server-side dry run or `kubectl explain` for the field's name, and `kubectl get -o yaml` to see what the cluster really has.
:::
::: try Write your own timetable for Monday in YAML: a list of lessons, each with a time, a subject and a teacher.
`monday:` and below it, two spaces in, `- time: "09:00"`, then `subject: Python` and `teacher: Asha` under the word time. Did you think of the quotes around 09:00?
:::

::: remember
Name and value, list, group. Spaces carry the meaning, two at a time, never tabs. And what's meant as text gets quotes.
:::
