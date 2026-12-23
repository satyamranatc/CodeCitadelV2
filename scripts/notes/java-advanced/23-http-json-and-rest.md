# HTTP, JSON and REST
> What travels between a browser and your server, methods and status codes, your own web server in plain Java, and what Spring Boot will take off your hands.
---
## What happens when you press Enter
@art talk
{"who":["Browser","DNS","Server","Database"],"says":[[0,1,"which address?"],[1,0,"its number"],[0,2,"GET /students"],[2,3,"SELECT ..."],[3,2,"rows"],[2,0,"200 + JSON"]]}
A question, an answer, and the line goes quiet. The server remembers nothing about you.
@end

**HTTP** is the language of that question and answer. It's plain text that you can read:

```text
POST /students HTTP/1.1                 HTTP/1.1 201 Created
Host: api.theprimestep.com              Content-Type: application/json
Content-Type: application/json          Location: /students/3

{"name": "Neha", "city": "Indore"}      {"id": 3, "name": "Neha", "city": "Indore"}
```

On the left the question: method, path, headers, an empty line, the body. On the right the answer, with its **status**.

## Methods: what do you want?
| Method | Means | Twice = once? | Example |
|---|---|---|---|
| GET | show me | yes | `GET /students/3` |
| POST | make a new one | no! | `POST /students` |
| PUT | replace it completely | yes | `PUT /students/3` |
| PATCH | change a part | depends | `PATCH /students/3` |
| DELETE | remove it | yes | `DELETE /students/3` |

"Twice = once" is called **idempotent**. If the network hiccups during a PUT, the app may simply try again. With a POST for a payment it mustn't, or you pay twice.

## Status codes: how did it go?
@art family
{"items":[["2xx","It worked","Here you are","200 OK, 201 Created, 204 No Content"],["3xx","Somewhere else","Go there","301 moved, 304 nothing new"],["4xx","You did something wrong","Look at your request","400, 401, 403, 404, 409, 429"],["5xx","We did something wrong","Sorry","500, 502, 503"]]}
The first digit is enough to know whose fault it is.
@end

::: mistake
Answering everything with 200 and writing `{"error": "not found"}` into the body. Then every app must read the text to know whether it worked. The status is there for exactly that.
:::

::: ask 401 or 403?
401: I don't know who you are, please sign in. 403: I know you very well, and you still may not.
:::

## REST: paths are things
In a **REST** API, the path names a *thing*, and the method says what to do with it. So no `/getStudents` and no `/deleteStudent?id=3`.

| Good | Not so good |
|---|---|
| `GET /batches/5/students` | `/getStudentsOfBatch?b=5` |
| `GET /students?city=Indore&page=2` | `/students/indore/page2` |
| `POST /students/3/payments` | `/doPayment` |

Things in the path, filters after the `?`, new data in the body.

## JSON
The text form for data that every language understands. Objects in `{ }`, lists in `[ ]`, names in double quotes.

| JSON | Java |
|---|---|
| `{ }` | a record or a class |
| `[ ]` | `List` |
| `"text"` | `String`, also dates as `"2026-03-05"` |
| `12`, `1.5` | `int`, `long`, `BigDecimal` |
| `true`, `null` | `boolean`, `null` |

Java has no JSON reader on board. **Jackson** does it, and it comes with Spring Boot:

```java
record Student(Long id, String name, LocalDate joined) {}

String json = mapper.writeValueAsString(new Student(3L, "Neha", LocalDate.of(2026, 3, 5)));
Student back = mapper.readValue(json, Student.class);
```

```text
{"id":3,"name":"Neha","joined":"2026-03-05"}
Student[id=3, name=Neha, joined=2026-03-05]
```

Inside: reflection, as in chapter 18.

## Your own web server
The JDK has a small web server inside. Let's build a real API with it, and call it ourselves:

```run
import com.sun.net.httpserver.*;
import java.net.*;
import java.net.http.*;
import java.util.concurrent.*;

record Student(int id, String name) { String json() { return "{\"id\":" + id + ",\"name\":\"" + name + "\"}"; } }

class Api {
    private final Map<Integer, Student> db = new ConcurrentSkipListMap<>(Map.of(1, new Student(1, "Asha"), 2, new Student(2, "Ravi")));
    void handle(HttpExchange x) throws java.io.IOException {
        String[] path = x.getRequestURI().getPath().split("/");
        switch (x.getRequestMethod()) {
            case "GET" -> {
                if (path.length == 2) { answer(x, 200, db.values().stream().map(Student::json).toList().toString()); return; }
                Student s = db.get(Integer.parseInt(path[2]));
                if (s == null) answer(x, 404, "{\"error\":\"There is no student " + path[2] + "\"}");
                else answer(x, 200, s.json());
            }
            case "POST" -> {
                String name = new String(x.getRequestBody().readAllBytes()).strip();
                if (name.isEmpty()) { answer(x, 400, "{\"error\":\"The name is missing\"}"); return; }
                Student s = new Student(db.size() + 1, name);
                db.put(s.id(), s);
                answer(x, 201, s.json());
            }
            default -> answer(x, 405, "{\"error\":\"Not allowed\"}");
        }
    }
    private void answer(HttpExchange x, int status, String body) throws java.io.IOException {
        byte[] b = body.getBytes("UTF-8");
        x.getResponseHeaders().set("Content-Type", "application/json");
        x.sendResponseHeaders(status, b.length);
        try (var out = x.getResponseBody()) { out.write(b); }
    }
}

HttpServer server = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
server.createContext("/students", new Api()::handle);
server.start();

String url = "http://localhost:" + server.getAddress().getPort();
HttpClient client = HttpClient.newHttpClient();
for (String call : List.of("GET /students", "GET /students/2", "GET /students/9", "POST /students Neha", "POST /students", "GET /students", "DELETE /students/1")) {
    String[] c = call.split(" ");
    var request = HttpRequest.newBuilder(URI.create(url + c[1])).method(c[0], HttpRequest.BodyPublishers.ofString(c.length > 2 ? c[2] : "")).build();
    var r = client.send(request, HttpResponse.BodyHandlers.ofString());
    System.out.println(call + "\n  " + r.statusCode() + " " + r.body());
}
server.stop(0);
```

That's a working REST API, without a single library. Look at how much of it is *boring*: cutting the path, reading the body, making JSON, setting headers. And `db.size() + 1` as an id is wrong as soon as two people save at once. (Why? Chapter 15.)

## The same in Spring Boot
```java
@RestController
@RequestMapping("/students")
class StudentController {
    private final StudentService service;
    StudentController(StudentService service) { this.service = service; }

    @GetMapping
    List<StudentDto> all(@RequestParam(defaultValue = "0") int page) { return service.page(page); }

    @GetMapping("/{id}")
    StudentDto one(@PathVariable long id) { return service.find(id); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    StudentDto add(@Valid @RequestBody NewStudent body) { return service.add(body); }
}
```

You can read every word of it now:

| You see | You know |
|---|---|
| `@RestController`, `@GetMapping` | notes, read by reflection (18) |
| the constructor | dependency injection (19) |
| `List<StudentDto>` | collections, generics, records (4, 6, 7) |
| `@Valid` | the checker you built (18) |
| `service.find(id)` throws | the advice answers 404 (5) |
| many visitors at once | no fields for visitors (15) |

### What stands behind it
@art graph
{"nodes":["Browser","Tomcat: one thread for each request","Filters: sign-in, logging","DispatcherServlet: which controller?","Your controller","Jackson: object to JSON"],"links":[[0,1,"HTTP"],[1,2,""],[2,3,""],[3,4,""],[4,5,""],[5,0,"200 + JSON"]]}
The DispatcherServlet is the porter. It knows all the paths, just like your router from chapter 18.
@end

A **servlet** is Java's old basic form for "answers an HTTP request". In the old days you wrote one for each page. Spring has a single one, and that one calls your methods.

::: class
A large hospital. You come in through one door. At the desk somebody asks what you need and sends you to room 214. The doctor in 214 doesn't have to know how you found the way.
:::

## Who are you? Cookies and tokens
HTTP forgets you after each answer. So you must show something each time:

@art compare
{"left":{"title":"Session and cookie","sub":"The server remembers","points":["The cookie holds only a number","The server looks up who that is","Can be ended at any time"]},"right":{"title":"Token (JWT)","sub":"You carry your card with you","points":["Your name and rights are in it, signed","The server only checks the signature","Valid until it runs out, so keep it short"]}}
Neither is better. For a website with one server, the session is simpler.
@end

And all of it only over **HTTPS**. Without it, anyone in the same café network can read along.

### CORS, the red message in the browser
Your React app runs on `localhost:3000`, the API on `localhost:8080`. The browser refuses to show the answer, because it comes from another address. The *server* must say who is allowed to ask: `@CrossOrigin("http://localhost:3000")`. In Postman the same call works, because only browsers check this.

### A "stupid" question: why do we need all these methods? GET and POST would do!
They would, technically. But a `GET` promises that nothing changes, so browsers may repeat it without asking. A `DELETE` through `GET`, and one day a search engine clicks through all your links.

## Check yourself
::: ask What's the difference between PUT and PATCH?
PUT replaces the whole thing, so what you leave out is gone. PATCH changes only the parts you send.
:::
::: ask Which status after a successful POST that made something?
201 Created, best with a `Location` header that points to the new thing.
:::
::: ask What does stateless mean?
The server keeps nothing between two requests. Everything needed is in the request itself. So any of ten servers can answer it.
:::
::: try Add `DELETE /students/{id}` to the small server: 204 if it was there, 404 if not.
A new case: `if (db.remove(id) == null) answer(x, 404, ...) else x.sendResponseHeaders(204, -1);`. The `-1` means: no body.
:::

::: remember
Paths are things, methods are actions, the status says how it went. Spring does the boring part. You do the rules.
:::
