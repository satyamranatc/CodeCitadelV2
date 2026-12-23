# REST, GraphQL, gRPC and SOAP: Kinds of APIs
part: APIs from the Inside
> Not every API is REST. Meet the four big styles, see what problem each one solves, and learn to pick one without following the hype.
---
## Four ways to order food
Imagine four restaurants:

- **REST**: a fixed menu. Each dish comes as the kitchen plates it. You want the dal from one plate and the rice from another? Order two plates.
- **GraphQL**: a build-your-own thali. You write down exactly which items you want, and get exactly those, on one plate.
- **gRPC**: a factory canteen. Orders are written in a strict code on a punched card. Superfast, but only staff who know the code can order.
- **SOAP**: a government office. Every request is a long official form in a special envelope. Slow, strict, and very hard to get wrong.

Each one exists because the one before it had a pain. Let's feel those pains.

## REST's two pains
Your app's home screen shows a student's name, their class name, and their last three results. With REST:

```text
GET /students/7            -> name, class id, address, phone, parents, 40 more fields
GET /classes/12            -> to get the class name
GET /students/7/results    -> all 60 results, you need 3
```

1. **Too many trips.** Three requests, one after the other. On a slow phone, each costs 300 ms. This is **under-fetching**.
2. **Too much data.** You wanted 5 fields and got 100. This is **over-fetching**.

## GraphQL: ask for exactly what you need
**GraphQL** (made at Facebook in 2012) has a single address, usually `POST /graphql`. You send a **query** that looks like the shape of the answer you want:

```graphql
query {
  student(id: 7) {
    name
    class { name }
    results(last: 3) { subject marks }
  }
}
```

And you get exactly that shape back, in one trip:

```json
{ "data": { "student": { "name": "Asha", "class": { "name": "10 A" },
  "results": [ { "subject": "Maths", "marks": 91 }, { "subject": "Science", "marks": 88 }, { "subject": "English", "marks": 79 } ] } } }
```

Here's the idea in a tiny program: the client picks the fields, and the server sends only those.

```run
import json

student = {"id": 7, "name": "Asha", "phone": "98xxxxxx01", "address": "Vijay Nagar, Indore", "parents": ["Mr Verma", "Mrs Verma"],
           "classId": 12, "results": [{"subject": s, "marks": m, "teacher": "T"} for s, m in [("Maths", 91), ("Science", 88), ("English", 79), ("Hindi", 84)]]}
classes = {12: {"name": "10 A", "teacher": "Kavita Joshi", "room": 4}}

def rest():                                       # three full answers
    return [student, classes[student["classId"]], student["results"]]

def graphql(want):                                # one answer, only what was asked
    out = {k: student[k] for k in want if k in student}
    if "className" in want: out["className"] = classes[student["classId"]]["name"]
    if "last3" in want: out["last3"] = [{"subject": r["subject"], "marks": r["marks"]} for r in student["results"][-3:]]
    return out

print("REST:    3 trips,", len(json.dumps(rest())), "bytes")
print("GraphQL: 1 trip, ", len(json.dumps(graphql(["name", "className", "last3"]))), "bytes")
print(graphql(["name", "className", "last3"]))
```

### What GraphQL costs you
Nothing is free:

- **Caching is harder.** REST GETs have addresses, so browsers and CDNs can cache them. GraphQL is mostly one POST address.
- **Clients can ask for too much.** A query 10 levels deep can melt your database. You need limits on depth and cost.
- **More to learn and build.** A schema, resolvers, special tools.

GraphQL shines when **many different screens** (web, Android, iOS) need **different slices** of the **same connected data**. GitHub, Shopify and Swiggy-style apps use it.

## gRPC: when machines talk to machines
Inside a big company, the order service calls the payment service a million times an hour. Nobody reads these messages. They just need to be **fast** and **correct**.

**gRPC** (from Google) does three things differently:

1. **Binary, not text.** Data is packed with **Protocol Buffers**: field numbers instead of names, compact bytes instead of readable text.
2. **A strict contract.** You write a `.proto` file first, and tools generate the code for both sides. If one side sends the wrong type, it doesn't even compile.
3. **HTTP/2.** Many calls at once over one connection, and streaming in both directions.

```proto
message Student {
  int32 id = 1;
  string name = 2;
  int32 marks = 3;
}
service Results {
  rpc GetStudent (StudentRequest) returns (Student);
}
```

How much smaller is binary? Let's pack the same student both ways. This is a simplified version of how Protocol Buffers writes numbers and text:

```run
import json

def varint(n):                         # protobuf's trick: small numbers take fewer bytes
    out = bytearray()
    while True:
        b = n & 0x7F; n >>= 7
        out.append(b | (0x80 if n else 0))
        if not n: return bytes(out)

def field(num, kind, value):           # field number and kind, then the value
    if kind == "int": return varint(num << 3 | 0) + varint(value)
    data = value.encode(); return varint(num << 3 | 2) + varint(len(data)) + data

student = {"id": 7, "name": "Asha Verma", "marks": 91}
as_json = json.dumps(student).encode()
as_proto = field(1, "int", 7) + field(2, "str", "Asha Verma") + field(3, "int", 91)
print(len(as_json), "bytes as JSON:", as_json)
print(len(as_proto), "bytes as protobuf:", as_proto.hex(" "))
```

Less than half, and no field names on the wire: both sides know from the `.proto` file that field 2 is the name. The price: you can't read it, and browsers can't call gRPC directly without a helper.

## SOAP: the strict old uncle
**SOAP** (from around 2000) wraps every message in an XML envelope with strict rules, and describes the API in a WSDL file. It's long and heavy:

```xml
<soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope">
  <soap:Body>
    <GetStudent><Id>7</Id></GetStudent>
  </soap:Body>
</soap:Envelope>
```

Nobody starts a new project with SOAP. But you'll meet it in **banks, insurance, airlines and government systems**, where it has run for 20 years. If a payment gateway or a tax portal gives you a WSDL, you're in SOAP land.

## Side by side
| | REST | GraphQL | gRPC | SOAP |
|---|---|---|---|---|
| Format | JSON (usually) | JSON | Protobuf, binary | XML |
| Addresses | Many, one per resource | One | Methods in a service | One per service |
| Who chooses the shape | Server | **Client** | Contract | Contract |
| Easy to cache | **Yes** | Hard | No | No |
| Human-readable | Yes | Yes | No | Barely |
| Speed | Good | Good | **Best** | Slow |
| Best for | Public APIs, most apps | Many screens, connected data | Service to service | Old enterprise systems |

@art flow
{"items":[["Is it called from a browser or by outside developers?","Start with REST. Simple, cacheable, everybody knows it"],["Do many screens need very different slices of connected data?","Consider GraphQL"],["Is it your own services talking a lot, inside your network?","Consider gRPC"],["Does a bank or government partner demand it?","SOAP, because you have no choice"]]}
Most projects never need more than the first line.
@end

::: mistake
Choosing GraphQL or gRPC for a college project because it sounds modern. You add a schema, special tools and new problems to solve, for gains you won't feel with 50 users. Master REST first. Switch when you feel a real pain, not before.
:::

## Not by style, but by who may use it
APIs are also grouped by **who is allowed in**:

| Kind | Who uses it | Example |
|---|---|---|
| **Private** (internal) | Only your own apps | Your React app calling your Node backend |
| **Partner** | Chosen companies, with a contract | A bank's API for payment apps |
| **Public** (open) | Any developer, often with a free key | Weather APIs, GitHub API |

### A "stupid" question: which one should I learn first?
REST. You'll meet it in nearly every job. Learn GraphQL when a project uses it. Of gRPC and SOAP it's enough to know what they are, until somebody pays you for it.

## Check yourself
::: ask What are over-fetching and under-fetching?
Over-fetching: getting more fields than you need. Under-fetching: one request doesn't give enough, so you need several trips. GraphQL was made to fix both.
:::
::: ask Why is caching harder with GraphQL than with REST?
REST GETs have a unique address per resource, which browsers and CDNs can cache. GraphQL sends most queries as POSTs to one address, so normal HTTP caching can't tell them apart.
:::
::: ask Why can protobuf be so much smaller than JSON?
It sends field numbers instead of field names, writes numbers in compact binary, and leaves out quotes, colons and spaces. Both sides know the meaning from the shared .proto file.
:::
::: ask A startup's mobile app and website call their backend. Which style would you start with, and why?
REST. It's simple, every developer knows it, works with browser caching, and the tooling is everywhere. GraphQL later if many screens need very different data.
:::
::: ask Interview: compare REST and GraphQL in three points.
REST has many endpoints and the server decides the shape, GraphQL has one endpoint and the client decides. REST can over- or under-fetch, GraphQL gets exactly what's asked in one trip. REST is easy to cache over HTTP, GraphQL needs its own caching and query limits.
:::
::: try Open the GitHub GraphQL explorer (docs.github.com, "Explorer") or any public GraphQL playground. Ask for only two fields of something, then add a third.
Watch the answer change shape with your query. That's the whole idea of GraphQL.
:::

::: remember
REST: fixed plates, easy to cache. GraphQL: build your own plate in one trip. gRPC: binary and strict, for machines. SOAP: the old official form. Start with REST, and switch only for a real pain.
:::
