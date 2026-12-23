# What Is an API, Really?
part: APIs from the Inside
> Every app you use is a crowd of programs asking each other for things. An API is the agreed way to ask. Start here, without any jargon.
---
## The waiter in a restaurant
You sit in a restaurant. You don't walk into the kitchen and start the gas. You don't need to know who the cook is, or where they keep the paneer. You look at the **menu**, tell the **waiter** what you want, and a plate comes back.

That's an API. Three things make it work:

- **A menu**: a fixed list of what you may ask for. No dosa in a pizza shop.
- **A way to ask**: you say "one masala dosa", not "make me something round and nice".
- **A promise about the answer**: you get a plate of food, or "sorry, it's over today". Not a surprise.

**API** stands for *Application Programming Interface*. Forget the long name. It means: **the menu and the waiter between two programs.**

@art net
{"nodes":[["you","Your app","phone",40,100],["api","The API","app",180,100],["k","The kitchen","server",320,100]],"links":[["you","api"],["api","k"]],"routes":[{"name":"Ask from the menu","path":["you","api","k"],"back":true,"say":"Your app asks for something that's on the menu. The API passes it to the kitchen and brings the answer back."},{"name":"Try the kitchen door","path":["you","api"],"stop":true,"say":"Your app wants to go straight to the database. The API stops it at the counter. Only the menu is allowed."}]}
Your app never sees the kitchen. That's on purpose.
@end

::: class
Ask the class: "When you pay with UPI in a shop, does the app on your phone open the bank's database?" No. It asks the bank's API: "Move ₹40 from Asha to the chai shop." The bank decides, and answers yes or no.
:::

## Why not just open the kitchen?
It would be quicker, wouldn't it? Let every app read the database directly. Here's why nobody does that:

| Without an API | With an API |
|---|---|
| Every app must know how the tables look | Apps only know the menu |
| Rename one column, and 20 apps break | The kitchen can change freely, the menu stays |
| Anyone could read everyone's data | The waiter checks who you are first |
| A bad query can slow everything down | The API decides what's allowed, and how much |

This idea has a name: **hide the inside, promise the outside.** The inside is the *implementation*. The outside is the *interface*. You can rebuild the whole kitchen at night, and as long as the menu is the same, no customer notices.

## You already use APIs all day
"API" sounds like a web thing. It's much older and much wider. Any time one piece of code uses another through a fixed set of names, that's an API.

```run
import math, json

# The API of the math module: you know the name and what comes back, not how it's done inside
print(math.sqrt(144))

# The API of a list: append, sort, len. Nobody asks how Python stores it
marks = [72, 91, 65]
marks.append(88)
marks.sort()
print(marks, len(marks))

# The API of the json module: give it a dict, get back text
print(json.dumps({"name": "Asha", "class": 10}))
```

Each line used something without opening it. `math.sqrt` could be rewritten in a faster way tomorrow, and this code would still work. That is the promise.

There are four big families, from the closest to the farthest:

@art flow
{"items":[["1. Library APIs","math.sqrt, list.append, useState. Inside your own program"],["2. Operating system APIs","Open a file, read the clock, start a process. Your program asks Windows or macOS"],["3. Browser APIs","fetch, localStorage, the camera, notifications. Your page asks the browser"],["4. Web APIs","Another computer, over the network. Razorpay, Google Maps, your own backend"]]}
In these notes, API mostly means the last one: two programs on two machines.
@end

## A web API is the same idea, over a wire
With a web API, the waiter isn't in the same room. Your app is on a phone in Indore, the kitchen is a server in Mumbai. So the question has to be written down, sent across the network, and read on the other side.

That's all a web request is: a **written order**. And the answer is a **written reply**.

```text
You ask:      GET https://api.shop.in/products/7
It answers:   200 OK
              {"id": 7, "name": "Blue umbrella", "price": 499, "inStock": true}
```

The first line says *what you want*. The number says *how it went*. The text below is the *food on the plate*: here in a format called JSON. Each of these gets its own chapter.

Let's play both sides ourselves. A tiny "kitchen" with a menu, and a "waiter" function that only allows what's on it:

```run
kitchen = {7: {"name": "Blue umbrella", "price": 499}, 8: {"name": "Red raincoat", "price": 899}}

def api(order):
    """The waiter: checks the order against the menu, never shows the kitchen."""
    menu = {"GET /products": "list", "GET /product": "one"}
    action = menu.get(f"{order['method']} {order['path']}")
    if action is None:
        return 404, {"error": "That's not on the menu"}
    if action == "list":
        return 200, [{"id": k, "name": v["name"]} for k, v in kitchen.items()]
    item = kitchen.get(order.get("id"))
    return (200, item) if item else (404, {"error": "No such product"})

print(api({"method": "GET", "path": "/products"}))
print(api({"method": "GET", "path": "/product", "id": 7}))
print(api({"method": "GET", "path": "/product", "id": 99}))
print(api({"method": "DELETE", "path": "/kitchen"}))
```

Look at the last line. Somebody tried to delete the kitchen, and the waiter simply said: not on the menu. That's the most important job of an API: **saying no**.

## The words you'll meet
| Word | In the restaurant | In code |
|---|---|---|
| **Client** | The customer who orders | The app that asks: browser, phone, another server |
| **Server** | The kitchen that answers | The program that waits for requests |
| **Endpoint** | One dish on the menu | One address: `GET /products/7` |
| **Request** | The order | What the client sends |
| **Response** | The plate | What comes back |
| **Contract** | The menu, printed | The written description of every endpoint |

::: mistake
Thinking "client" means the frontend and "server" means the backend, always. They're roles, not places. Your Express backend is a **server** for the browser, and a **client** when it calls Razorpay. One program can be both in the same second.
:::

### A "stupid" question: is an API something you can see?
No, it's an agreement: "If you ask like this, I'll answer like that." The nearest thing to seeing one is opening its address in the browser and finding JSON there. Try it.

## Check yourself
::: ask In your own words: what does an API hide, and what does it promise?
It hides how the work is done inside: the tables, the code, the machines. It promises a fixed way to ask and a fixed shape of answer, so the inside can change without breaking anyone.
:::
::: ask Is `localStorage.setItem` an API?
Yes, a browser API. Your page asks the browser to store something, and doesn't know or care how the browser saves it on disk.
:::
::: ask Your React app calls your Node backend, and the backend calls the Google Maps API. Which programs are clients?
The React app is a client of your backend. Your backend is a client of Google Maps. Your backend is a server and a client at the same time.
:::
::: ask Why is it a good thing that an API can say no?
Because it protects the inside. It refuses things that aren't on the menu, people who aren't allowed, and requests that would harm the system. A database open to everyone can't say no to anything.
:::
::: ask Interview: explain an API to a non-technical person.
A waiter between you and a kitchen. You choose from a menu, the waiter takes your order to the kitchen and brings back the food. You never need to know how the kitchen works, and the kitchen can change its cooks without you noticing.
:::
::: try Open any website, press F12, choose the Network tab and click *Fetch/XHR*. Reload the page. Click one line and look at *Response*.
Each line is one order your browser sent to an API, while the page was loading. The Response tab is the plate: usually JSON. Count how many orders one page needs.
:::

::: remember
An API is the menu and the waiter between two programs. It hides the inside, promises the outside, and says no to anything not on the menu.
:::
