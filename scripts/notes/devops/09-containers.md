# Docker: an App in a Lunch Box
part: Containers
> Pack your app with everything it needs, so it runs the same everywhere.
---
## The end of "works on my machine"
Your app needs Node 24, a certain library, three settings and a folder. On the server there's Node 20, and the folder is missing. You could write a page of instructions. Or you put *everything* into one box and send the box.

**Docker** makes such boxes. They're called **containers**.

::: class
A lunch box. You don't tell your brother "there should be rice somewhere at school, and look for a spoon". You pack rice, dal and spoon. He opens it at school, on the bus, on a mountain, and it's always the same lunch.
:::

## Container or virtual machine?
@art compare
{"left":{"title":"Virtual machine","sub":"A house of its own","points":["A whole operating system inside","Several GB","Starts in a minute"]},"right":{"title":"Container","sub":"A flat in a shared house","points":["Shares the Linux kernel of the computer","Often under 200 MB","Starts in less than a second"]}}
That's why you can run fifty containers on a laptop, but not fifty virtual machines.
@end

On Windows and Mac, Docker Desktop quietly runs a small Linux, because containers need a Linux kernel.

## Four words, then it's easy
@art flow
{"items":[["Dockerfile","The recipe: a text file"],["Image","The packed box, frozen. It never changes"],["Registry","The shop for boxes: Docker Hub, ECR"],["Container","A box that has been opened: your app is running"]]}
One image, as many containers as you like. Like one recipe and many plates.
@end

Try it without writing anything:

```bash
docker run --rm hello-world
docker run -d --name web -p 8080:80 nginx:alpine
```

Open `http://localhost:8080`, and there's a web server you never installed.

@art lines
{"title":"docker run -d --name web -p 8080:80 nginx:alpine","rows":[["-d","In the background, give me my terminal back"],["--name web","Call it web. Otherwise Docker invents a funny name"],["-p 8080:80","Port 8080 of my computer leads to port 80 in the box"],["nginx:alpine","Which image: name, then tag"]]}
With -p remember: outside first, then inside. Like stepping into a house.
@end

## Your own box
A tiny app. First, `package.json` and `server.js`:

```json
{ "name": "shop", "type": "module", "scripts": { "start": "node server.js" }, "dependencies": { "express": "^5.0.0" } }
```

```js
import express from "express";
const app = express();
app.get("/", (req, res) => res.send("Hello from the box!"));
app.get("/health", (req, res) => res.json({ ok: true }));
app.listen(process.env.PORT ?? 3000, "0.0.0.0");
```

Then the recipe, in a file that's called exactly `Dockerfile`:

```dockerfile
FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
USER node
EXPOSE 3000
CMD ["node", "server.js"]
```

| Line | In everyday words |
|---|---|
| `FROM` | Begin with a box that already has Node in it |
| `WORKDIR` | From now on we work in this folder |
| `COPY` | Put my files in |
| `RUN` | Do this *now*, while packing |
| `USER` | Don't work as root |
| `EXPOSE` | A note: the app listens here. It opens nothing |
| `CMD` | Do this *later*, when the box is opened |

And a file `.dockerignore`, so that rubbish and secrets stay outside:

```ignore
node_modules
.git
.env
```

Pack and open:

```bash
docker build -t shop:1.0 .
docker run -d --name shop -p 3000:3000 shop:1.0
curl localhost:3000
```

## Why package.json first?
Docker packs in **layers**, one for each line, and remembers them. If nothing has changed in a layer, it takes the old one. But from the first changed line on, everything below is made again.

You change your code fifty times a day and your packages once a week. So: packages first, code last. Then a build takes two seconds instead of two minutes.

@art stairs
{"items":[["FROM node","nearly never"],["npm ci","once a week"],["COPY . .","all the time"]],"up":"what changes often stands on top","over":"layers, from bottom to top"}
Put what rarely changes at the bottom. That's the whole art of fast builds.
@end

## Things that must stay: volumes
A container forgets everything when you remove it. That's fine for the app, and terrible for a database. A **volume** is a drawer outside the box:

```bash
docker run -d --name db -e POSTGRES_PASSWORD=dev-only \
  -v shop-data:/var/lib/postgresql postgres:18-alpine
```

Throw the container away, start a new one with the same `-v`, and the orders are still there. (Up to PostgreSQL 17, the folder was `/var/lib/postgresql/data`. It stands on the page of the image.)

## Every day
| I want to | Command |
|---|---|
| See what's running | `docker ps`, also the stopped ones with `-a` |
| Read what it says | `docker logs -f shop` |
| Look inside | `docker exec -it shop sh` |
| Stop, start, remove | `docker stop shop`, `docker start shop`, `docker rm shop` |
| My images | `docker images` |
| Clean up | `docker system df`, then `docker system prune` |

## When it goes wrong
| You see | Reason |
|---|---|
| `port is already allocated` | Something else uses 3000. Take `-p 3001:3000` |
| The container stops at once | The main program ended. `docker logs shop` says why |
| It runs, but the browser shows nothing | The app listens on `localhost` *inside the box*. It must be `0.0.0.0` |
| `exec format error` | Built for another chip, for example on a new Mac for an Intel server. Build with `--platform linux/amd64` |
| `no space left on device` | Old boxes. `docker system prune` |

::: mistake
Looking for another container at `localhost`. Inside a box, `localhost` is the box itself. Containers find each other *by name*, in a shared network. The chapter about Compose does this in one line.
:::

### A "stupid" question: is a container a small computer?
It feels like one, but it isn't. It's an ordinary program on your computer that has been given blinkers: it only sees its own files and its own network. That's why it starts in a blink.

## Check yourself
::: ask What's the difference between an image and a container?
The image is the packed, frozen box. The container is one that's open and running. From one image you can start many.
:::
::: ask You write -p 8080:80. Which address do you open?
`localhost:8080`. The first number is outside, the second is inside.
:::
::: ask You changed a file, but the container shows the old version. Why?
The image doesn't change. Build it again and start a new container.
:::
::: ask Interview: why is a container lighter than a virtual machine?
It has no operating system kernel of its own. It's an ordinary process on the host, kept apart with namespaces and limited with cgroups.
:::
::: ask Interview: what's the difference between CMD and ENTRYPOINT?
CMD is the default command, and you can replace it when you start the container. ENTRYPOINT is fixed, and what you add at the end becomes its arguments. Often used together: ENTRYPOINT for the program, CMD for the usual options.
:::

::: remember
Recipe, box, shop, opened box: Dockerfile, image, registry, container. Outside first with `-p`, packages before code, and a volume for everything that must stay.
:::
