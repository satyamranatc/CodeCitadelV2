# Small, Safe Images and Registries
part: Containers
> From 1.5 GB to 150 MB, without secrets inside, and into a shop for images.
---
## Why small?
Your image works, and it weighs 1.5 GB. So what? Every deploy carries it through the network. Every server stores it, five versions of it. And everything that's inside and not needed can have holes: a compiler in a live container is a gift for burglars.

::: class
You're flying for two days. You can take the big suitcase with everything, "just in case". You pay extra, you wait at the belt, and at home you find you wore three things. Hand luggage is faster, cheaper, and nothing gets lost.
:::

## Two rooms: multi-stage builds
To *build* a React app you need Node, TypeScript, Vite and 400 packages. To *show* it you need a few files and a small web server. So build in one room and carry only the result into the next:

```dockerfile
# Room 1: build
FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Room 2: only the result
FROM nginx:1.29-alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
```

The first room is thrown away. What's left is Nginx and your files, some 50 to 80 MB.

## Which base?
| Base | Size, about | Good when |
|---|---|---|
| `node:24` | 1.1 GB | You need compilers and tools |
| `node:24-slim` | 250 MB | The careful choice. Nearly everything works |
| `node:24-alpine` | 170 MB | Small. Some packages with C parts make trouble (it uses `musl`) |
| Distroless | 150 MB | No shell at all. Hard for burglars, harder for you to look inside |

Sizes change with every version. See yours with `docker images`, and what each line adds with `docker history shop:1.0`.

## Five rules for a safe image
1. **Not as root.** `USER node`. If someone breaks out of your app, they're nobody.
2. **No secrets inside.** Not in `ENV`, not in `ARG`, not copied and deleted again. Every layer stays readable for ever.
3. **Fixed versions.** `node:24-alpine`, not `node:latest`. Otherwise it's a different box tomorrow.
4. **Build again regularly.** Holes are found every week, and the repaired base only comes with a new build.
5. **Have it checked.** `docker scout cves shop:1.0` or Trivy (chapter 24) lists known holes.

::: mistake
`COPY .env .` and then `RUN rm .env`. The file is gone from the last layer, but it lies in the one below, and anyone with the image can take it out. If you need a secret *while building*, use `RUN --mount=type=secret,id=npm ...`. If the app needs it, pass it in when you *start* the container.
:::

## Ask the box how it feels
```dockerfile
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/health || exit 1
```

Now `docker ps` shows *healthy* or *unhealthy*. And be nice when it's time to stop: Docker sends `SIGTERM` and waits ten seconds. Finish the requests that are running, then close:

```js
process.on("SIGTERM", () => server.close(() => process.exit(0)));
```

Here `server` is what `app.listen(...)` gave you. And this is the reason for the square brackets in `CMD ["node", "server.js"]`: only so does the signal reach your app.

## Tags: names for versions
| Tag | Good for |
|---|---|
| `shop:latest` | Trying things at home. It means "whatever was pushed last", nothing more |
| `shop:1.4.2` | Versions that people talk about |
| `shop:7f2d3f0` | The commit. You always know which code is running |

For live servers take the commit. Then "go back to yesterday" is simply another tag.

## Into the shop: Docker Hub and ECR
@art wire
{"actors":[["Laptop or CI","laptop"],["Registry","cloud"],["Server","server"]],"steps":[[0,0,"docker build","Pack the box"],[0,1,"docker push","Only layers it doesn't have yet are sent"],[2,1,"docker pull","The server asks for it"],[1,2,"layers","And starts exactly the same box"]]}
The server never sees your code. It only gets finished boxes.
@end

**Docker Hub**, free for public images:

```bash
docker login
docker tag shop:1.0 ashaverma/shop:1.0
docker push ashaverma/shop:1.0
```

**ECR**, the private shop inside AWS. The login is valid for twelve hours:

```bash
REG=123456789012.dkr.ecr.ap-south-1.amazonaws.com

aws ecr create-repository --repository-name shop \
  --image-scanning-configuration scanOnPush=true
aws ecr get-login-password | docker login --username AWS --password-stdin $REG
docker tag shop:1.0 $REG/shop:1.0
docker push $REG/shop:1.0
```

Set a *lifecycle policy* there, such as "keep only the last 20", otherwise the storage grows and grows. The **GitHub Container Registry** (`ghcr.io`) is a third good shop, right next to your code.

### A "stupid" question: if it works, why should I care about its size?
Because everything that lies inside can also have a hole. A shell, a compiler, forty tools you never use. What isn't there can't be broken into. *Kam saamaan, kam tension.*

## Check yourself
::: ask What's the gain of a multi-stage build?
Tools that are only needed for building don't land in the final image. It's smaller, faster to send, and has fewer holes.
:::
::: ask Why is the tag latest dangerous on a server?
You don't know which version it is, two servers can have different ones, and there's no "back to the one before".
:::
::: ask You deleted a secret in a later layer. Is it safe?
No. It's still in the earlier layer. Change the secret.
:::
::: ask Interview: how would you make a 1.5 GB image small?
A smaller base, multi-stage, only production packages, a `.dockerignore`, and look with `docker history` at what's big.
:::
::: try Take your React project, write the Dockerfile with two rooms, and compare the sizes with docker images.
Build once with only the first room, `docker build --target build -t big .`, and once whole. The difference is the suitcase you left at home.
:::

::: remember
Build in one room, ship from another. No root, no secrets, a fixed version, and the commit as tag.
:::
