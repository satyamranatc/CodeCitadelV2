# Databases: JDBC and Transactions
> How Java talks to MySQL, the safe way to ask, why connections live in a pool, what a transaction promises, and how Spring Data builds on all of it.
---
## The cable between Java and SQL
Your objects live in memory, and memory is empty after a restart. So they must go into a database. **JDBC** is Java's common plug for databases: the same code for MySQL, PostgreSQL or H2. Only the **driver** is different.

@art graph
{"nodes":["Your code","Spring Data JPA","Hibernate","JDBC","MySQL driver","MySQL"],"links":[[0,1,""],[1,2,""],[2,3,""],[3,4,""],[4,5,"network"]]}
In Spring you work at the top. But every error message comes from somewhere below, so you should know the floors.
@end

## Asking a question
These examples need a driver in your `pom.xml`, so they have no Run button. We ran them with H2, a small database that lives in memory.

```java
String url = "jdbc:h2:mem:institute";            // jdbc:mysql://localhost:3306/institute

try (Connection db = DriverManager.getConnection(url, "sa", "");
     PreparedStatement ask = db.prepareStatement("SELECT id, name FROM students WHERE city = ?")) {
    ask.setString(1, "Indore");
    try (ResultSet rows = ask.executeQuery()) {
        while (rows.next()) System.out.println(rows.getInt("id") + " " + rows.getString("name"));
    }
}
```

```text
1 Asha
3 Neha
```

@art flow
{"items":[["Connection","The open line to the database"],["PreparedStatement","The question, with gaps"],["ResultSet","A finger on the rows. next() moves it on"],["close","All three, always. try does it for you"]]}
Four things, every time. That's why JdbcTemplate was invented.
@end

Places in JDBC start at **1**, not at 0. Nobody knows why, everyone stumbles over it.

## The question marks save your job
Why not simply put the name into the text? Look:

```run
String typed = "' OR '1'='1";
String sql = "SELECT * FROM users WHERE name = '" + typed + "'";
System.out.println(sql);
```

Read what came out. "Where the name is empty, *or 1 equals 1*." That's true for everyone, so the visitor gets all your users. It's called **SQL injection**, and it has been one of the most common holes for over twenty years.

@art compare
{"left":{"title":"Text glued together","sub":"\"... name = '\" + typed + \"'\"","points":["What was typed becomes part of the command","The visitor writes your SQL"]},"right":{"title":"PreparedStatement","sub":"... name = ?","points":["The command is fixed first","What was typed is only ever a value","Quicker too, because the plan can be used again"]}}
The question mark isn't for beauty. It's a wall.
@end

::: mistake
"I use JPA, so I'm safe." Mostly. But not if you glue text inside `@Query` or `createNativeQuery`. The same rule holds everywhere: values go in as parameters (`:name`), never with `+`.
:::

### Saving
```java
String sql = "INSERT INTO students (name, city) VALUES (?, ?)";
try (PreparedStatement add = db.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
    add.setString(1, "Om");
    add.setString(2, "Bhopal");
    int rows = add.executeUpdate();              // how many rows were changed
    try (ResultSet keys = add.getGeneratedKeys()) { keys.next(); System.out.println(rows + " row, new id " + keys.getLong(1)); }
}
```

```text
1 row, new id 4
```

For many rows use `addBatch()` and `executeBatch()`. One trip with a full lorry instead of a thousand trips with one parcel.

## A pool of connections
Opening a connection takes time: network, password, rights. If each request does that, the app is slow, and the database soon says "too many connections".

So a **connection pool** keeps some open and lends them out. Spring Boot uses **HikariCP**, with 10 connections unless you say otherwise.

```run
import java.util.concurrent.*;

class Pool {
    private final BlockingQueue<String> free = new LinkedBlockingQueue<>();
    Pool(int n) { for (int i = 1; i <= n; i++) free.add("connection " + i); }
    String borrow() throws InterruptedException {
        String c = free.poll(100, TimeUnit.MILLISECONDS);
        if (c == null) throw new IllegalStateException("Connection is not available, request timed out");
        return c;
    }
    void giveBack(String c) { free.add(c); }
}

Pool pool = new Pool(2);
String a = pool.borrow(), b = pool.borrow();
System.out.println("lent out: " + a + ", " + b);
try { pool.borrow(); } catch (IllegalStateException e) { System.out.println(e.getMessage()); }
pool.giveBack(a);
System.out.println("now it works: " + pool.borrow());
```

You'll meet that message in real life. It usually means one of two things: somebody never gives connections back, or a slow call (such as sending a mail) is done *while* a connection is being held.

::: class
A library with ten bicycles. If everyone brings theirs back after ten minutes, a hundred people can ride. If one person takes theirs on holiday, the queue grows. Don't buy more bicycles. Find the one on holiday.
:::

## Transactions: all or nothing
₹500 go from Ravi to Meera. Take from one, give to the other. And if the power fails in between?

@art transaction
{}
Either both, or neither. There's nothing in the middle.
@end

```java
static void transfer(Connection db, int from, int to, int amount) throws SQLException {
    db.setAutoCommit(false);                     // START TRANSACTION
    try (PreparedStatement move = db.prepareStatement("UPDATE accounts SET balance = balance + ? WHERE id = ?")) {
        move.setInt(1, -amount); move.setInt(2, from); move.executeUpdate();
        if (amount > 1000) throw new IllegalStateException("Too much for one day");
        move.setInt(1, amount); move.setInt(2, to); move.executeUpdate();
        db.commit();
    } catch (RuntimeException | SQLException e) {
        db.rollback();
        throw e;
    } finally { db.setAutoCommit(true); }
}
```

We called it with 500 and then with 5,000. Each started with ₹2,000:

```text
after 500:  Ravi 1500, Meera 2500
Too much for one day
after 5000: Ravi 1500, Meera 2500
```

The second time, Ravi's money had already been taken when the error came. `rollback` brought it back.

### ACID
| Letter | Promise |
|---|---|
| **A**tomic | all of it or nothing |
| **C**onsistent | the rules of the tables are kept |
| **I**solated | others don't see the half-finished state |
| **D**urable | once it's committed, it survives a power cut |

### In Spring
```java
@Service
class TransferService {
    @Transactional
    public void transfer(long from, long to, long paise) {
        accounts.take(from, paise);
        accounts.give(to, paise);
    }
}
```

All the `try`, `commit` and `rollback` is gone. You know who does it: the proxy from chapter 19. And you know its three traps:

1. A call from inside the same class doesn't count.
2. A *checked* exception doesn't undo anything, unless you write `rollbackFor`.
3. If you catch the exception yourself, the proxy never sees it and commits.

Put `@Transactional` on the **service**, because that's where the whole job is known. And don't send mails inside it.

## Two people save at once
Asha's record is open on two screens. Both change something, both press Save. The second one silently overwrites the first.

@art talk
{"who":["Front desk","Row","Teacher"],"says":[[0,1,"read, version 3"],[2,1,"read, version 3"],[0,1,"save if 3"],[1,1,"now version 4"],[2,1,"save if 3"],[1,2,"no! it's 4"]]}
**Optimistic locking**: nobody waits, but the late one is told.
@end

In JPA it's one field: `@Version private long version;`. The SQL then says `... WHERE id = 7 AND version = 3`, and if no row was changed, you get an exception. Show "Somebody else changed this. Please look again."

The other way is **pessimistic**: `SELECT ... FOR UPDATE` locks the row until you're done. Good for the last seat in a batch.

## What JPA adds
JDBC gives you rows, and you make objects out of them yourself. **JPA** (with Hibernate) does that for you:

```java
@Entity
class Student {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    private String name;
    private String city;
    @ManyToOne(fetch = FetchType.LAZY) private Batch batch;
}

interface StudentRepository extends JpaRepository<Student, Long> {
    List<Student> findByCityOrderByName(String city);
}
```

You write no method body. Spring reads the *name* of the method and builds the SQL from it. (Reflection and a proxy, what else?)

### The N + 1 trap
```run
int students = 100;
int queries = 1;                        // SELECT * FROM students
for (int i = 0; i < students; i++) queries++;   // student.getBatch().getName() asks again
System.out.println(queries + " queries for one page");
System.out.println("with JOIN FETCH: 1");
```

It looks harmless: a loop that prints `student.getBatch().getName()`. But each batch is fetched on its own. With ten rows on your laptop you notice nothing. Switch on `spring.jpa.show-sql=true` while developing and *count*. The cure is a query with `JOIN FETCH`.

## Changing tables later
`ddl-auto=update` lets Hibernate change your tables by itself. Nice for learning, dangerous for real data. In a real project, every change is a numbered SQL file that **Flyway** runs exactly once: `V1__create_students.sql`, `V2__add_phone.sql`.

### A "stupid" question: if Spring does it all for me later, why learn JDBC?
Because underneath it's still JDBC. When the message says "connection pool exhausted", those who've only seen the magic are helpless. You'll know which cable it is.

## Check yourself
::: ask Why `PreparedStatement` and not `Statement`?
Values can never become commands, so SQL injection isn't possible. And the database can use its plan again.
:::
::: ask What happens if one of three updates fails and there is no transaction?
The first ones stay. The data is half changed, and nobody knows how to repair it.
:::
::: ask Why not simply set the pool to 500 connections?
The database has a limit, and each connection costs memory there. Too many at once make all of them slower. Short transactions help more than a large pool.
:::
::: try Write the SQL that sells the last seat safely, without any lock in Java.
`UPDATE batches SET free = free - 1 WHERE id = ? AND free > 0`. If `executeUpdate()` returns 0, it's full.
:::

::: remember
Values through `?`. Give connections back quickly. All or nothing, on the service. Count your queries.
:::
