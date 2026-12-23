# Project: React and Express to EC2
part: Ship it automatically
> Push, and three minutes later it's live. And if it's broken, it goes back by itself.
---
Up to now you've been learning the instruments one by one. Tabla, harmonium, tanpura. Today they play together for the first time. It'll sound crooked at first. That's how it should be.

## What we're building
A small shop: React in front, Express behind. After each push to `main`, GitHub tests it, packs two images, and puts them on your server.

@art flow
{"items":[["You push to main",""],["Job 1: test","Tests the API, builds React"],["Job 2: images","Two boxes into the registry, named after the commit"],["Job 3: deploy","The server fetches them and starts them"],["Healthy?","Yes: done. No: back to the version before"]]}
Three jobs, one after the other. Each only runs if the one before was green.
@end

```text
shop/
  api/       server.js  app.js  app.test.js  package.json  Dockerfile
  client/    src/  package.json  nginx.conf  Dockerfile
  server/    compose.yml  deploy.sh
  .github/workflows/deploy.yml
```

## Step 1: the API, with a test
The app and the start stand in two files. So the test can use the app without opening a fixed port:

```js
// api/app.js
import express from "express";
export const app = express();
app.get("/api/health", (req, res) => res.json({ ok: true, version: process.env.VERSION ?? "dev" }));
app.get("/api/hello", (req, res) => res.json({ message: "Hello from Express" }));
```

```js
// api/server.js
import { app } from "./app.js";
const server = app.listen(3000, "0.0.0.0");
process.on("SIGTERM", () => server.close(() => process.exit(0)));
```

```js
// api/app.test.js      run with: node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import { app } from "./app.js";

test("says that it is healthy", async () => {
  const server = app.listen(0);
  await new Promise((ready) => server.once("listening", ready));
  const res = await fetch(`http://127.0.0.1:${server.address().port}/api/health`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).ok, true);
  server.close();
});
```

No extra test library: Node has one built in. In `package.json`: `"test": "node --test"`.

In React you call only `/api/hello`, without a server name. In development, Vite passes it on:

```js
// client/vite.config.js
export default { server: { proxy: { "/api": "http://localhost:3000" } } };
```

## Step 2: two boxes
```dockerfile
# api/Dockerfile
FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
ARG VERSION=dev
ENV VERSION=$VERSION
USER node
CMD ["node", "server.js"]
```

```dockerfile
# client/Dockerfile
FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.29-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
```

```nginx
# client/nginx.conf
server {
    listen 80;
    root /usr/share/nginx/html;

    location /api/ {
        proxy_pass http://api:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
    location / {
        try_files $uri /index.html;
    }
}
```

`http://api:3000` works because the service is called `api` in the next file.

## Step 3: the server
Once, by hand: an EC2 with Ubuntu, ports 80 and 443 open to all, and Docker installed the way its documentation says. Then a folder `~/shop` with two files:

```yaml file=compose.yml
services:
  api:
    image: ghcr.io/asha/shop-api:${TAG:?}
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://127.0.0.1:3000/api/health"]
      interval: 5s
      timeout: 3s
      retries: 6
  web:
    image: ghcr.io/asha/shop-web:${TAG:?}
    restart: unless-stopped
    ports: ["80:80"]
    depends_on:
      api: { condition: service_healthy }
```

`${TAG:?}` means: without a tag, don't even begin. And now the clever part, the script that puts a version live, and takes it back if it's sick:

```bash file=deploy.sh
#!/usr/bin/env bash
set -euo pipefail
new="${1:?Usage: deploy.sh <tag>}"
old="$(cat live.tag 2>/dev/null || true)"

start() { export TAG="$1"; docker compose pull --quiet && docker compose up -d --wait --wait-timeout 60; }

if start "$new"; then
  echo "$new" > live.tag
  echo "Live: $new"
else
  echo "Version $new is not healthy"
  if [[ -n "$old" ]]; then start "$old" && echo "Back to: $old"; fi
  exit 1
fi
```

`--wait` is the important word. Compose waits until every box says "healthy", and otherwise ends with an error.

Does it really go back? Here's the script with a stand-in for Docker, which refuses the version `bad99`:

```run
mkdir bin; printf '#!/usr/bin/env bash\n[[ "$TAG" != bad99 ]]\n' > bin/docker; chmod +x bin/docker; export PATH="$PWD/bin:$PATH"
%%
bash deploy.sh 7f2d3f0
bash deploy.sh bad99
echo $?
cat live.tag
```

The last line counts: exit code 1. So the pipeline turns red too, and you hear about it.

## Step 4: a key only for the robot
The robot gets its own key, not yours. So you can take it away one day without locking yourself out:

```bash
ssh-keygen -t ed25519 -f deploy_key -C "github-actions" -N ""
ssh-copy-id -i deploy_key.pub ubuntu@203.0.113.7
```

On GitHub under *Settings, Secrets and variables, Actions*:

| Name | Content |
|---|---|
| `EC2_HOST` | The address of the server |
| `EC2_SSH_KEY` | The whole private file `deploy_key`, with the BEGIN and END lines |
| `EC2_FINGERPRINT` | The fingerprint of the server, so that nobody can pretend to be it |

Then delete the private file from your laptop. You get the fingerprint on the server with `ssh-keygen -l -f /etc/ssh/ssh_host_ed25519_key.pub | cut -d' ' -f2`.

## Step 5: the pipeline
```yaml file=deploy.yml
name: Deploy
on:
  push:
    branches: [main]

permissions:
  contents: read

concurrency: production

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
      - run: npm ci && npm test
        working-directory: api
      - run: npm ci && npm run build
        working-directory: client

  images:
    needs: test
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
    strategy:
      matrix:
        include:
          - { name: api, folder: api }
          - { name: web, folder: client }
    steps:
      - uses: actions/checkout@v7
      - uses: docker/setup-buildx-action@v4
      - uses: docker/login-action@v4
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v7
        with:
          context: ${{ matrix.folder }}
          push: true
          tags: ghcr.io/asha/shop-${{ matrix.name }}:${{ github.sha }}
          build-args: VERSION=${{ github.sha }}
          cache-from: type=gha,scope=${{ matrix.name }}
          cache-to: type=gha,mode=max,scope=${{ matrix.name }}

  deploy:
    needs: images
    runs-on: ubuntu-latest
    environment: production
    steps:
      - uses: appleboy/ssh-action@v1.2.5
        with:
          host: ${{ secrets.EC2_HOST }}
          username: ubuntu
          key: ${{ secrets.EC2_SSH_KEY }}
          fingerprint: ${{ secrets.EC2_FINGERPRINT }}
          script: cd ~/shop && ./deploy.sh ${{ github.sha }}
```

| Good to know | |
|---|---|
| `GITHUB_TOKEN` | GitHub makes it by itself for each run. No Docker Hub password needed |
| `concurrency: production` | Two pushes at once? The second one waits |
| `environment: production` | Here you can ask for a person's OK before it goes live |
| Private images | The server needs one `docker login ghcr.io` with a read-only token |
| Foreign actions | In real life pin them to a commit (chapter 17) |

Push, and open the tab *Actions*. Test, images, deploy, three green ticks. Change a word in React, push again, and drink a glass of water. It's there.

## Going back
Everything has the commit as its name, so each old version is still there:

```bash
ssh ubuntu@203.0.113.7 'cd shop && ./deploy.sh 7f2d3f0'
```

Or `git revert` and push. That takes three minutes longer, but then `main` and live are the same again.

::: mistake
Only using `latest` as tag. Then you can't go back, because the old `latest` is gone, and you can't even say what's running right now.
:::

## When it doesn't work
| You see | Reason |
|---|---|
| The workflow doesn't start | Wrong folder, must be `.github/workflows/`. Or the branch isn't `main` |
| `denied` at push | `packages: write` is missing, or the name isn't in lower case |
| `i/o timeout` at deploy | Port 22 is closed for GitHub. See below |
| `unable to authenticate` | The key was pasted without its first or last line |
| 502 in the browser | The API isn't running. `docker compose logs api` |
| Green, but the old page | The browser kept it. Reload hard |

**About port 22.** GitHub's computers have many changing addresses, so for SSH the port must be open widely. It's better without: with **AWS Systems Manager**, the server fetches its orders itself, and no door is open at all. Good as the next step when this one works.

### A "stupid" question: what if it doesn't work the first time?
It won't, for anybody. Red, read, one line, push again. My advice: write down each error with its cure. In the end this list is worth more than the project.

## Check yourself
::: ask Why are the images called after the commit?
So you always know which code is running, and can go back to any version.
:::
::: ask What does needs: test do?
The job waits until test is done, and doesn't run at all if test failed.
:::
::: ask Where's the code on the server?
Nowhere. There are only the compose file, the script and the finished images.
:::
::: ask Interview: describe a pipeline you have built.
On every push to main the tests run and React is built. Then two images are built and tagged with the commit SHA. The deploy job tells the server to pull them, waits for the health check, and returns to the old tag if it fails. Secrets are in GitHub, and deploys run one at a time.
:::
::: try Break it on purpose: let /api/health answer with 500, and push. What do your visitors see?
The old version, because the script went back. And you see a red cross. Exactly as it should be. (Adjust the test first, otherwise even job 1 stops you.)
:::

::: remember
Test, pack, ship, ask if it's healthy, otherwise go back. With the commit as the name, every version is one command away.
:::
