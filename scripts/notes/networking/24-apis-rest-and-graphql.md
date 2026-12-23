# Frontend and Backend: REST and GraphQL
part: Web Application Networking
> Your React app and your server are two programs that have never met. Two ways to agree on how they talk, and everything that can go wrong in between.
---
Two people build a bridge from two sides. They never meet. If they haven't agreed on *exactly* where the middle is, there are two half bridges. Frontend and backend build like this. The agreement is called an API.

## Frontend-Backend Communication
The frontend runs on the **user's** machine, the backend on yours. Between them lies the whole internet. So three things are always true: it takes time, it can fail, and you can't trust what arrives.

That's why an honest `fetch` is longer than one line:

```js
async function loadNotes() {
  const res = await fetch("/api/notes", { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`The server said ${res.status}`);
  return res.json();
}
```

On the screen, each request has **four** faces, and beginners only build the last one:

@art flow
{"plain":true,"items":[["Loading","Show that something is happening"],["Error","Say it in plain words, and offer to try again"],["Empty","It worked, but there's nothing yet. What can I do now?"],["Content","The one everybody thinks of"]]}
Switch on "Offline" in the Network tab, and look at your own page.
@end

## REST APIs
**REST** is a style, not a program. The idea: everything is a **thing** with an address, and the HTTP method says what happens to it.

| You want | Request |
|---|---|
| all notes | `GET /api/notes` |
| one note | `GET /api/notes/7` |
| a new one | `POST /api/notes` |
| change one | `PATCH /api/notes/7` |
| delete it | `DELETE /api/notes/7` |
| the comments on it | `GET /api/notes/7/comments` |
| search, page by page | `GET /api/notes?tag=net&page=2` |

Nouns in the address, verbs in the method. So not `/api/getNotes` and `/api/deleteNote?id=7`.

::: class
A library. Each book has its place on the shelf (the address). What you do with it, take it, bring it back, or replace it, is always the same few actions.
:::

### Where REST hurts
A profile page needs the name, the last three posts, and the number of followers:

@art wire
{"actors":[["App","phone"],["REST API","server"]],"steps":[[0,1,"GET /users/42","First the person."],[1,0,"30 fields, 1 needed","You only wanted the name. This is called over-fetching."],[0,1,"GET /users/42/posts","Then the posts."],[1,0,"all 200 posts","You only wanted three."],[0,1,"GET /users/42/followers","And one more trip. Needing several requests for one screen is called under-fetching."],[1,0,"finally everything there","Three trips. On a mobile network you can feel each one."]]}
Not wrong, but a lot of luggage.
@end

## GraphQL
With **GraphQL**, the **client** writes down exactly what it needs. One address, one request, and exactly that comes back.

@art lines
{"title":"POST /graphql","rows":[["query {","The question"],["  user(id: 42) {","This person"],["    name","Only the name"],["    posts(last: 3) { title }","Only three, and only their titles"],["    followerCount","Only the number"],["  }",""],["}","The answer has exactly the same shape"]]}
One trip instead of three.
@end

| | REST | GraphQL |
|---|---|---|
| Addresses | many | one |
| Who decides what comes? | the server | the client |
| Caching | easy, because of GET and URL | needs extra work |
| Status codes | clear | often 200, even for errors |
| To learn | little | more: schema, resolvers |
| Good for | most apps, public APIs | many different screens and clients |

Start with REST. GraphQL pays off when a web app, an Android app and others need the same data in many different shapes.

::: mistake
Trusting the frontend. "The button is hidden, so students can't delete." Anyone can send `curl -X DELETE` without your button. Each check in the frontend is for **comfort**, and each in the backend for **safety**. Write the second one always.
:::

### A "stupid" question: can I check the password in the frontend?
You may *help* there: "too short". But everybody can change the frontend, it runs on their computer. The real check always stands on the server.

## Check yourself
::: ask What's wrong with `GET /api/notes/7/delete`?
GET must not change anything. Browsers, search engines and previews open links on their own. Right is `DELETE /api/notes/7`.
:::
::: ask When would you still use REST, even with a large team?
If caching matters, if others outside use the API, or if each screen needs roughly one thing.
:::
::: ask What's better, `GET /getStudents` or `GET /students`?
`GET /students`. GET already says what to do. The address only names the thing.
:::
::: ask What is the N+1 problem?
One query for the list, and then one more for each entry. 100 students become 101 queries. Ask for all at once, with a join or `IN`.
:::
::: ask Interview: how do you add a new field without breaking old apps?
Adding is harmless, as old apps ignore it. Removing or renaming breaks them. For that you need a new version, such as `/v2`.
:::
::: try Write down the addresses for a class with students and attendance.
For example `GET /classes/3/students`, `POST /classes/3/attendance`, `GET /students/9/attendance?month=2026-12`.
:::

::: remember
REST: things with addresses. GraphQL: an order form. And the network always has four faces: loading, error, empty, content.
:::
