# Docker Compose: Several Boxes Together
part: Containers
> App, database and cache with one command, for you and everyone in your team.
---
## Three boxes, nine commands?
Your app needs a database and a cache. With `docker run` that's a network, two volumes and three long commands, in the right order. And your new colleague types the same from a wiki page that's out of date.

**Compose** writes all of it into one file. Then there's only this:

```bash
docker compose up
```

::: class
Cooking with three pots. Without a recipe you shout through the kitchen: "Rice on! Wait, water first! Is the dal ready?" Compose is the recipe card on the fridge. Whoever reads it gets the same meal, also the new one on the first day.
:::

## The file
```yaml file=compose.yml
name: shop

services:
  web:
    build: .
    ports:
      - "3000:3000"
    environment:
      DATABASE_URL: postgres://shop:${DB_PASSWORD}@db:5432/shop
      REDIS_URL: redis://cache:6379
    depends_on:
      db:
        condition: service_healthy
    restart: unless-stopped

  db:
    image: postgres:18-alpine
    environment:
      POSTGRES_USER: shop
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: shop
    volumes:
      - db-data:/var/lib/postgresql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U shop"]
      interval: 5s
      retries: 10

  cache:
    image: redis:8-alpine

volumes:
  db-data:
```

The password comes from a file `.env` next to it, which is in `.gitignore`:

```ignore
DB_PASSWORD=only-for-my-laptop
```

Is the file right? Compose can check it without starting anything:

```run
echo "DB_PASSWORD=only-for-my-laptop" > .env; touch Dockerfile
%%
docker compose config --quiet && echo "The file is fine"
docker compose config --services
docker compose config --volumes
```

In old guides the file begins with `version: "3.8"`. That isn't needed any more, and Compose only warns you about it. Leave it out.

## The name is the address
Look at `DATABASE_URL`: the host is called `db`. Not an address, not `localhost`. Compose puts all boxes into one network, and in there **the service's name is its address**.

@art graph
{"nodes": ["You: localhost:3000", "web", "db:5432", "cache:6379"], "links": [[0, 1, "port 3000"], [1, 2, "by name"], [1, 3, "by name"]]}
Only web has an open door to the outside. Nobody can reach the database from the internet, because it has no ports line.
@end

::: mistake
`localhost:5432` in the app. It worked while the app ran directly on your laptop. Inside the box, localhost is the box itself, and there's no database in there. The error says `ECONNREFUSED 127.0.0.1:5432`. Write `db`.
:::

## Started isn't ready
`depends_on` alone only waits until the database has *started*. But it needs a few more seconds before it answers, and your app crashes in between. That's why there's a `healthcheck` and `condition: service_healthy`. Now the app really waits.

In real life connections break too. So your app should also try again by itself.

## Two files: for you and for live
While working you want to see changes at once. Compose can watch your files:

```yaml
    develop:
      watch:
        - action: sync+restart
          path: ./src
          target: /app/src
        - action: rebuild
          path: package.json
```

This goes into `web`. Then `docker compose up --watch`: change a file, and it's in the box.

For the server, put what's different into a second file, and name both. The second one wins:

```bash
docker compose -f compose.yml -f compose.prod.yml up -d
```

For one server that's a perfectly good way to go live. Very many small companies run like this. If you need several servers, read on at Kubernetes.

## Every day
| I want to | Command |
|---|---|
| Start in the background | `docker compose up -d` |
| Build again and start | `docker compose up -d --build` |
| Read the logs | `docker compose logs -f web` |
| Look inside | `docker compose exec db psql -U shop` |
| How are they? | `docker compose ps` |
| Stop, remove everything | `docker compose down` |
| **And delete the data** | `docker compose down -v` |

Careful with the last one. `-v` removes the volumes, and with them your database.

### A "stupid" question: why can't my app find the database at localhost?
Because in a box, "localhost" means *this box*. The database lives next door. Call it by its name in the Compose file, `db` for instance.

## Check yourself
::: ask How does web find the database?
By its service name, `db`. Compose gives all services a common network with name lookup.
:::
::: ask docker compose down: are the orders gone?
No, the volume stays. Only `down -v` deletes it.
:::
::: ask The app crashes at the first start, and works at the second. Why?
The database wasn't ready yet. A health check with `condition: service_healthy` solves it.
:::
::: ask Interview: when is Compose enough, and when do you need Kubernetes?
Compose for development and for one server. Kubernetes when I need several servers, automatic replacement, scaling and updates without a break, and have the people to look after it.
:::
::: try Add a fourth service: adminer, a small web page for databases, on port 8080.
Three lines: `adminer:`, `image: adminer`, `ports: ["127.0.0.1:8080:8080"]`. The 127.0.0.1 keeps it on your own computer. On the page, the server is `db`.
:::

::: remember
One file, one command, the same for everyone. Services find each other by name. Wait for healthy, not for started. And `down -v` deletes data.
:::
