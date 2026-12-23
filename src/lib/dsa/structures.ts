import type { Topic } from "./types";

const G = { list: [] as number[], target: 0, text: "", place: "A" };
export const KEEP = "Keeping things", TREES = "Trees and maps";
const place = [{ what: "place" as const, label: "Start from" }];

export const STRUCTURES: Topic[] = [
  {
    slug: "arrays", name: "Arrays", group: KEEP, hook: "Seats in a row", like: "Think of numbered seats in a cinema row. You can walk straight to seat 7. But if someone must sit in seat 0 and the row is full, everybody shifts by one.",
    idea: ["The values sit side by side in memory, each with a number called the index.", "Any place can be reached at once, because its address is worked out, not searched for.", "Adding or removing near the front makes everything after it move."],
    start: { ...G, list: [12, 45, 7, 23, 56], target: 99 }, asks: [{ what: "list", label: "Numbers", most: 8 }, { what: "target", label: "Put at the front" }],
    code: {
      python: `def insert_first(a, x):
    a.append(None)                      ~grow
    for i in range(len(a) - 1, 0, -1):
        a[i] = a[i - 1]                 ~shift
    a[0] = x                            ~put
    return a`,
      java: `static int[] insertFirst(int[] a, int x) {
    int[] b = Arrays.copyOf(a, a.length + 1);   ~grow
    for (int i = b.length - 1; i > 0; i--)
        b[i] = b[i - 1];                        ~shift
    b[0] = x;                                   ~put
    return b;
}`,
    },
    costs: [["Read a[i]", "O(1)", "The address is worked out in one sum."], ["Find a value", "O(n)", "You may have to look at every one."], ["Add at the end", "O(1)", "Nothing has to move. Now and then the list grows and is copied, which evens out."], ["Add at the front", "O(n)", "Everything moves by one place."]],
    slip: ["Reading a[len(a)] for the last item. The program stops with an error.", "Counting starts at 0, so the last item is at len(a) - 1."],
    use: "Photos are arrays of pixels, and a playlist is an array of songs.",
    quiz: [
      { q: "An array has 1,000 items. How many must move when you add one at the front?", options: ["1", "500", "1,000", "None"], right: 2, why: "Every item after the new one shifts right, and here that is all of them." },
      { q: "Why is reading a[500] as fast as reading a[0]?", options: ["The computer remembers it", "Its address is worked out in one sum", "Arrays are sorted", "It isn't as fast"], right: 1, why: "The address is start + 500 × size, so nothing has to be walked past." },
    ],
  },
  {
    slug: "linked-lists", name: "Linked lists", group: KEEP, hook: "A treasure hunt", like: "In a treasure hunt each clue tells you only where the next clue is. You can't jump to clue 5. But adding a new clue is easy: change one note.",
    idea: ["Each box, called a node, holds a value and an arrow to the next node.", "To reach the middle you follow the arrows from the start.", "Changing the order means changing arrows. No value has to move."],
    start: { ...G, list: [10, 20, 30, 40] }, asks: [{ what: "list", label: "Numbers", most: 6 }],
    code: {
      python: `# A node has: value, next
def reverse(head):
    prev, cur = None, head       ~start
    while cur:
        nxt = cur.next           ~save
        cur.next = prev          ~turn
        prev, cur = cur, nxt
    return prev                  ~end`,
      java: `// A Node has: int value; Node next;
static Node reverse(Node head) {
    Node prev = null, cur = head;   ~start
    while (cur != null) {
        Node next = cur.next;       ~save
        cur.next = prev;            ~turn
        prev = cur;
        cur = next;
    }
    return prev;                    ~end
}`,
    },
    costs: [["Add at the front", "O(1)", "Only one arrow changes."], ["Reach item i", "O(n)", "You follow the arrows one by one."], ["Reverse it", "O(n)", "Each arrow is turned once, with no second list."]],
    slip: ["Turning the arrow before saving the next node. The rest of the list is lost.", "Save next first, then turn the arrow."],
    use: "The back and forward buttons of a browser, and the next song in a queue.",
    quiz: [
      { q: "Why do we save cur.next before changing it?", options: ["To count the nodes", "Or we lose the rest of the list", "To make it faster", "Python needs it"], right: 1, why: "After the arrow turns, nothing points at the rest any more." },
      { q: "Where does an array beat a linked list?", options: ["Adding at the front", "Jumping to item 500", "Growing by one", "Nowhere"], right: 1, why: "An array works out the address. A linked list has to walk 500 arrows." },
    ],
  },
  {
    slug: "stacks", name: "Stacks", group: KEEP, hook: "A pile of plates", like: "Plates in a pile: the last one you put down is the first one you pick up. Nobody pulls a plate from the bottom.",
    idea: ["You may only touch the top.", "Push puts one on top, and pop takes the top one off.", "Last in, first out. That is exactly the order in which brackets have to close."],
    start: { ...G, text: "{[()]}()" }, asks: [{ what: "text", label: "Brackets", most: 10, hint: "Only ( ) [ ] { }" }],
    code: {
      python: `def balanced(text):
    pair = {")": "(", "]": "[", "}": "{"}
    stack = []                              ~start
    for c in text:
        if c not in pair:
            stack.append(c)                 ~push
        elif not stack or stack[-1] != pair[c]:   ~match
            return False                    ~bad
        else:
            stack.pop()                     ~pop
    return not stack                        ~end`,
      java: `static boolean balanced(String text) {
    Map<Character, Character> pair = Map.of(')', '(', ']', '[', '}', '{');
    Deque<Character> stack = new ArrayDeque<>();     ~start
    for (char c : text.toCharArray()) {
        if (!pair.containsKey(c))
            stack.push(c);                           ~push
        else if (stack.isEmpty() || stack.peek() != pair.get(c).charValue())   ~match
            return false;                            ~bad
        else
            stack.pop();                             ~pop
    }
    return stack.isEmpty();                          ~end
}`,
    },
    costs: [["Push", "O(1)", "Only the top changes."], ["Pop", "O(1)", "Only the top changes."], ["Check n brackets", "O(n)", "Each one goes on and comes off at most once."]],
    slip: ["Popping from an empty stack, for example when the text starts with a closing bracket.", "Ask whether the stack is empty before you look at the top."],
    use: "Undo in every editor, and how a program remembers which function called which.",
    quiz: [
      { q: "You push 1, 2, 3 and pop twice. What is left?", options: ["1", "2", "3", "Nothing"], right: 0, why: "3 comes off first, then 2. The first one in is the last one out." },
      { q: "Why is ( [ ) ] not balanced?", options: ["It has too few brackets", "The ) meets [ on top", "Square brackets come first", "It is balanced"], right: 1, why: "The last one opened was [, so it has to close first." },
    ],
  },
  {
    slug: "queues", name: "Queues", group: KEEP, hook: "A ticket line", like: "At a ticket counter the first person in line is served first. New people join at the back, and nobody pushes in.",
    idea: ["You join at the back and leave from the front.", "First in, first out, so it is fair.", "If someone needs more time, they can go to the back and wait for another turn."],
    start: { ...G, list: [5, 2, 4], target: 2 }, asks: [{ what: "list", label: "Time each app needs", most: 5, min: 1, max: 9 }, { what: "target", label: "Time per turn", min: 1, max: 5 }],
    code: {
      python: `from collections import deque

def round_robin(jobs, turn):
    q = deque(jobs)                  ~start
    finished = []
    while q:
        name, left = q.popleft()     ~take
        left -= turn
        if left > 0:
            q.append((name, left))   ~back
        else:
            finished.append(name)    ~done
    return finished`,
      java: `// A Job has: String name; int left;
static List<String> roundRobin(Queue<Job> q, int turn) {
    List<String> finished = new ArrayList<>();   ~start
    while (!q.isEmpty()) {
        Job job = q.poll();                      ~take
        job.left -= turn;
        if (job.left > 0)
            q.add(job);                          ~back
        else
            finished.add(job.name);              ~done
    }
    return finished;
}`,
    },
    costs: [["Join", "O(1)", "Only the back changes."], ["Leave", "O(1)", "Only the front changes."], ["Look in the middle", "O(n)", "A queue isn't made for that."]],
    slip: ["Using list.pop(0) in Python. Every other item has to move, so it gets slow.", "Use deque and popleft(). It takes the first one at once."],
    use: "Your computer shares one processor between many apps in just this way.",
    quiz: [
      { q: "A, B and C join a queue in that order. Who leaves second?", options: ["A", "B", "C", "It depends"], right: 1, why: "First in, first out: A, then B, then C." },
      { q: "Which job wants a queue, not a stack?", options: ["Undo", "Matching brackets", "Printing files in order", "Reversing a word"], right: 2, why: "The first file sent should be the first one printed." },
    ],
  },
  {
    slug: "hash-tables", name: "Hash tables", group: KEEP, hook: "Numbered lockers", like: "A shoe shop doesn't look through every box. The size tells the helper which shelf to go to. A hash table works out the shelf from the thing itself.",
    idea: ["A small sum, the hash, turns a key into a box number.", "To find it again, do the same sum and open only that box.", "Two keys can land in one box. That is a collision, and they share it."],
    start: { ...G, list: [12, 7, 22, 30, 41], target: 22 }, asks: [{ what: "list", label: "Numbers to keep", most: 8 }, { what: "target", label: "Look for" }],
    code: {
      python: `SIZE = 5

def build(numbers):
    table = [[] for _ in range(SIZE)]   ~start
    for x in numbers:
        spot = x % SIZE                 ~hash
        if x not in table[spot]:        ~same
            table[spot].append(x)       ~put
    return table

def has(table, x):
    return x in table[x % SIZE]         ~find`,
      java: `static final int SIZE = 5;

static List<List<Integer>> build(int[] numbers) {
    List<List<Integer>> table = new ArrayList<>();        ~start
    for (int i = 0; i < SIZE; i++) table.add(new ArrayList<>());
    for (int x : numbers) {
        int spot = x % SIZE;                              ~hash
        if (!table.get(spot).contains(x))                 ~same
            table.get(spot).add(x);                       ~put
    }
    return table;
}

static boolean has(List<List<Integer>> table, int x) {
    return table.get(x % SIZE).contains(x);               ~find
}`,
    },
    costs: [["Add", "O(1) usually", "One sum, one box."], ["Find", "O(1) usually", "Only one box is opened."], ["Worst case", "O(n)", "If everything lands in one box, it is a plain list again."]],
    slip: ["Using a list as a key in Python. It can change, so its box number would change too.", "Use things that can't change as keys: numbers, text or tuples."],
    use: "Python's dict and set, Java's HashMap, and the login check of most websites.",
    quiz: [
      { q: "With 5 boxes and x % 5, where does 23 go?", options: ["Box 2", "Box 3", "Box 4", "Box 5"], right: 1, why: "23 divided by 5 leaves 3." },
      { q: "What happens when two keys get the same box?", options: ["The first is lost", "The program stops", "They share the box", "The table turns into a tree"], right: 2, why: "It is called a collision. Both stay, and finding one takes a little longer." },
    ],
  },
  {
    slug: "search-trees", name: "Search trees", group: TREES, hook: "Guess my number", like: "In \"guess my number\", each answer of higher or lower throws away half of what is left. A search tree has those questions built in.",
    idea: ["Smaller values go left, and bigger ones go right.", "Each step down leaves one whole side behind.", "It only stays fast while both sides are about the same size."],
    start: { ...G, list: [50, 30, 70, 20, 40, 60, 80], target: 60 }, asks: [{ what: "list", label: "Add in this order", most: 9 }, { what: "target", label: "Look for" }],
    code: {
      python: `# A node has: value, left, right
def insert(node, v):
    if node is None:
        return Node(v)                       ~root,put
    if v < node.value:
        node.left = insert(node.left, v)     ~left
    elif v > node.value:
        node.right = insert(node.right, v)   ~right
    return node                              ~same

def has(node, v):
    while node and node.value != v:
        node = node.left if v < node.value else node.right   ~find
    return node is not None`,
      java: `// A Node has: int value; Node left, right;
static Node insert(Node node, int v) {
    if (node == null)
        return new Node(v);                  ~root,put
    if (v < node.value)
        node.left = insert(node.left, v);    ~left
    else if (v > node.value)
        node.right = insert(node.right, v);  ~right
    return node;                             ~same
}

static boolean has(Node node, int v) {
    while (node != null && node.value != v)
        node = v < node.value ? node.left : node.right;   ~find
    return node != null;
}`,
    },
    costs: [["Find or add", "O(log n)", "Each step leaves one side behind."], ["Numbers added in order", "O(n)", "The tree becomes one long line. Try 1, 2, 3, 4, 5 above."], ["Print in order", "O(n)", "Go left, then yourself, then right."]],
    slip: ["Adding numbers that are sorted already. The tree leans to one side and gets slow.", "Use a tree that balances itself, such as Java's TreeMap."],
    use: "Database indexes are cousins of this tree. They find one row among millions in a few steps.",
    quiz: [
      { q: "50 is the root. Where does 45 go first?", options: ["Left", "Right", "It becomes the root", "Anywhere"], right: 0, why: "45 is smaller than 50, so it goes left." },
      { q: "A balanced tree holds about 1,000 values. How many looks at most?", options: ["1,000", "500", "About 10", "1"], right: 2, why: "Halving 1,000 again and again reaches 1 after about ten steps." },
    ],
  },
  {
    slug: "heaps", name: "Heaps", group: TREES, hook: "The emergency room", like: "In an emergency room the most serious patient goes next, not the one who came first. Nobody needs the whole list in order, only who is next.",
    idea: ["Every parent is smaller than its children, so the smallest is always on top.", "A new value joins at the end and climbs up while it is smaller.", "It is kept in a plain array. The children of place i are at 2i + 1 and 2i + 2."],
    start: { ...G, list: [40, 25, 30, 10, 35, 15] }, asks: [{ what: "list", label: "Add in this order", most: 7 }],
    code: {
      python: `def push(h, x):
    h.append(x)                              ~push
    i = len(h) - 1
    while i > 0 and h[(i - 1) // 2] > h[i]:
        up = (i - 1) // 2
        h[i], h[up] = h[up], h[i]            ~up
        i = up

def pop(h):
    top, last = h[0], h.pop()                ~top
    if h:
        h[0], i = last, 0                    ~last
        while True:
            kids = [k for k in (2 * i + 1, 2 * i + 2) if k < len(h)]
            small = min(kids + [i], key=lambda k: h[k])
            if small == i: break
            h[i], h[small] = h[small], h[i]  ~down
            i = small
    return top                               ~end`,
      java: `static void push(List<Integer> h, int x) {
    h.add(x);                                     ~push
    int i = h.size() - 1;
    while (i > 0 && h.get((i - 1) / 2) > h.get(i)) {
        Collections.swap(h, i, (i - 1) / 2);      ~up
        i = (i - 1) / 2;
    }
}

static int pop(List<Integer> h) {
    int top = h.get(0), last = h.remove(h.size() - 1);   ~top
    if (h.isEmpty()) return top;
    h.set(0, last);                               ~last
    for (int i = 0; ; ) {
        int small = i;
        for (int k = 2 * i + 1; k <= 2 * i + 2; k++)
            if (k < h.size() && h.get(k) < h.get(small)) small = k;
        if (small == i) break;
        Collections.swap(h, i, small);            ~down
        i = small;
    }
    return top;                                   ~end
}`,
    },
    costs: [["See the smallest", "O(1)", "It is on top."], ["Add", "O(log n)", "It climbs at most the height of the tree."], ["Take the smallest", "O(log n)", "The last one sinks at most the height of the tree."]],
    slip: ["Thinking the array of a heap is sorted. Only the first place is certain.", "Take them out one by one if you need them in order."],
    use: "Python's heapq and Java's PriorityQueue. Maps use one to choose the next road.",
    quiz: [
      { q: "Where is the smallest value in a min heap?", options: ["At the end", "At the top", "In the middle", "Anywhere"], right: 1, why: "Every parent is smaller than its children, so nothing can be above the smallest." },
      { q: "The children of place 3 in the array are at", options: ["4 and 5", "6 and 7", "7 and 8", "9 and 10"], right: 2, why: "2 × 3 + 1 = 7 and 2 × 3 + 2 = 8." },
    ],
  },
  {
    slug: "tries", name: "Tries", group: TREES, hook: "Phone suggestions", like: "Type \"ca\" on your phone and it offers \"cat\" and \"car\". It doesn't read the whole dictionary. It follows c, then a, and shows what hangs below.",
    idea: ["Each step down is one letter.", "Words that start the same share the same path.", "A mark says where a word ends, because \"car\" also sits inside \"card\"."],
    start: { ...G, text: "car card cat dog, ca" }, asks: [{ what: "text", label: "Words, and last what somebody types", most: 40, hint: "Up to 5 short words, then a beginning" }],
    code: {
      python: `def build(words):
    root = {}                          ~start
    for word in words:
        node = root
        for c in word:
            node = node.setdefault(c, {})   ~add
        node["end"] = word
    return root

def starts_with(root, typed):
    node = root
    for c in typed:
        if c not in node: return []    ~miss
        node = node[c]                 ~walk
    return gather(node)                ~gather

def gather(node):
    found = [node["end"]] if "end" in node else []
    for c in sorted(k for k in node if k != "end"):
        found += gather(node[c])
    return found`,
      java: `static class Node { TreeMap<Character, Node> kids = new TreeMap<>(); String word; }

static Node build(String... words) {
    Node root = new Node();                         ~start
    for (String w : words) {
        Node node = root;
        for (char c : w.toCharArray())
            node = node.kids.computeIfAbsent(c, k -> new Node());   ~add
        node.word = w;
    }
    return root;
}

static List<String> startsWith(Node node, String typed) {
    for (char c : typed.toCharArray()) {
        if (!node.kids.containsKey(c)) return List.of();   ~miss
        node = node.kids.get(c);                    ~walk
    }
    List<String> found = new ArrayList<>();
    gather(node, found);                            ~gather
    return found;
}

static void gather(Node node, List<String> found) {
    if (node.word != null) found.add(node.word);
    for (Node kid : node.kids.values()) gather(kid, found);
}`,
    },
    costs: [["Add a word", "O(letters)", "One step for each letter."], ["Find a word", "O(letters)", "It doesn't matter how many words there are."], ["Memory", "More than a list", "Each letter is a box with arrows."]],
    slip: ["Forgetting to mark where a word ends. Then \"ca\" looks like a word too.", "Mark the last letter of every word."],
    use: "Search boxes, spell checkers and the contacts on your phone.",
    quiz: [
      { q: "Which words share the longest path?", options: ["car and dog", "car and card", "cat and dog", "None"], right: 1, why: "\"card\" is \"car\" with one more step." },
      { q: "A trie holds a million words. How many steps to look up \"python\"?", options: ["1,000,000", "About 20", "6", "1"], right: 2, why: "One step for each letter, however many words there are." },
    ],
  },
  {
    slug: "breadth-first-search", name: "Breadth first search", group: TREES, hook: "News spreading in a class", like: "You tell a secret to your friends. They tell their friends, and so on. Close friends hear it first, and the news spreads in rings.",
    idea: ["Visit everybody next door before going further.", "A queue keeps the order: whoever was found first is visited first.", "Remember whom you have seen, or you will walk in circles."],
    start: G, asks: place,
    code: {
      python: `from collections import deque

def bfs(graph, start):
    seen, q, order = {start}, deque([start]), []   ~start
    while q:
        at = q.popleft()                           ~take
        order.append(at)
        for n in graph[at]:                        ~look
            if n not in seen:
                seen.add(n)
                q.append(n)                        ~add
    return order                                   ~end`,
      java: `static List<String> bfs(Map<String, List<String>> graph, String start) {
    Set<String> seen = new HashSet<>(Set.of(start));
    Queue<String> q = new ArrayDeque<>(List.of(start));   ~start
    List<String> order = new ArrayList<>();
    while (!q.isEmpty()) {
        String at = q.poll();                      ~take
        order.add(at);
        for (String n : graph.get(at))             ~look
            if (seen.add(n))
                q.add(n);                          ~add
    }
    return order;                                  ~end
}`,
    },
    costs: [["Visit everything", "O(places + roads)", "Each place once, and each road from both ends."], ["Memory", "O(places)", "The queue and the list of seen places."]],
    slip: ["Marking a place as seen only when it leaves the queue. It can join twice.", "Mark it the moment it joins the queue."],
    use: "\"People you may know\", and the way with the fewest changes on a metro map.",
    quiz: [
      { q: "Which helper does breadth first search use?", options: ["A stack", "A queue", "A heap", "A sorted list"], right: 1, why: "First found, first visited. That is a queue." },
      { q: "What does it find best?", options: ["The way with the fewest steps", "The cheapest way", "The longest way", "Every way"], right: 0, why: "It goes out ring by ring, so the first time it reaches a place is with the fewest steps." },
    ],
  },
  {
    slug: "depth-first-search", name: "Depth first search", group: TREES, hook: "Walking through a maze", like: "In a maze you take one path until it ends. Then you go back to the last turning and try the next one.",
    idea: ["Go as deep as you can before trying anything else.", "At a dead end, step back to the last place with a new road.", "The way back is remembered for you by the function calls, which are a stack."],
    start: G, asks: place,
    code: {
      python: `def dfs(graph, at, seen=None):
    seen = [] if seen is None else seen
    seen.append(at)                  ~visit
    for n in graph[at]:
        if n not in seen:
            dfs(graph, n, seen)      ~back
    return seen                      ~end`,
      java: `static Set<String> dfs(Map<String, List<String>> graph, String at, Set<String> seen) {
    seen.add(at);                          ~visit
    for (String n : graph.get(at))
        if (!seen.contains(n))
            dfs(graph, n, seen);           ~back
    return seen;                           ~end
}`,
    },
    costs: [["Visit everything", "O(places + roads)", "If \"seen\" is a set, as in the Java code."], ["Memory", "O(places)", "In the worst case the path is as long as the whole map."]],
    slip: ["Forgetting to mark a place as seen. Two neighbours then send you back and forth forever.", "Mark it first, before looking at its neighbours."],
    use: "Finding loops, solving mazes, and deciding what to install first when packages need each other.",
    quiz: [
      { q: "What does it do at a dead end?", options: ["It stops", "It starts again", "It goes back one step", "It jumps to a random place"], right: 2, why: "It returns to the last place and tries the next road there." },
      { q: "Which structure is hidden in the function calls?", options: ["A queue", "A stack", "A heap", "A trie"], right: 1, why: "The last call made is the first to finish. That is a stack." },
    ],
  },
  {
    slug: "dijkstra", name: "Dijkstra's shortest path", group: TREES, hook: "How a map finds the way", like: "Pour water at your home and let it run along every road at the same speed. The moment it reaches a place, you know the shortest way there.",
    idea: ["Write down the best distance known to each place. At the start only one is known: 0.", "Always finish the nearest place that is left. Nothing can beat it.", "Look at its neighbours. If going through it is shorter, write down the new distance."],
    start: G, asks: place,
    code: {
      python: `import heapq

def shortest(graph, start):
    best, heap = {start: 0}, [(0, start)]     ~start
    while heap:
        km, at = heapq.heappop(heap)          ~take
        if km > best[at]: continue
        for n, w in graph[at]:
            if n not in best or km + w < best[n]:   ~look
                best[n] = km + w              ~better
                heapq.heappush(heap, (best[n], n))
    return best                               ~end`,
      java: `// A Road has: String to; int km;
static Map<String, Integer> shortest(Map<String, List<Road>> graph, String start) {
    Map<String, Integer> best = new TreeMap<>(Map.of(start, 0));
    PriorityQueue<Road> heap = new PriorityQueue<>((a, b) -> a.km - b.km);
    heap.add(new Road(start, 0));                             ~start
    while (!heap.isEmpty()) {
        Road at = heap.poll();                                ~take
        if (at.km > best.get(at.to)) continue;
        for (Road r : graph.get(at.to)) {
            int km = at.km + r.km;
            if (km < best.getOrDefault(r.to, Integer.MAX_VALUE)) {   ~look
                best.put(r.to, km);                           ~better
                heap.add(new Road(r.to, km));
            }
        }
    }
    return best;                                              ~end
}`,
    },
    costs: [["With a heap", "O((places + roads) log places)", "Each better distance goes through the heap."], ["Memory", "O(places + roads)", "The distances and the heap."]],
    slip: ["Using it when a road can have a minus cost. A finished place could become cheaper later.", "Then use Bellman-Ford, which looks at every road again and again."],
    use: "Maps on your phone, and how internet routers choose a route.",
    quiz: [
      { q: "Which place is finished next?", options: ["The first one found", "The nearest that is left", "The furthest", "Any neighbour"], right: 1, why: "Every other way is already longer, so its distance can't get better." },
      { q: "All roads are 1 km. What gives the same answer with less work?", options: ["Depth first search", "Breadth first search", "Bubble sort", "A trie"], right: 1, why: "With equal roads the fewest steps are also the shortest way." },
    ],
  },
];
