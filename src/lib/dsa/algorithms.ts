import type { Topic } from "./types";

const G = { list: [] as number[], target: 0, text: "", place: "A" };
export const FIND = "Searching and sorting", THINK = "Ways of thinking";

export const ALGORITHMS: Topic[] = [
  {
    slug: "linear-search", name: "Linear search", group: FIND, hook: "Looking for your keys", like: "You lost your keys, so you check every pocket one after the other. It isn't clever, but it always works.",
    idea: ["Start at the first item and check each one.", "Stop as soon as you find it.", "The list doesn't have to be in order."],
    start: { ...G, list: [12, 45, 7, 23, 56, 89, 34], target: 56 }, asks: [{ what: "list", label: "Numbers", most: 10 }, { what: "target", label: "Look for" }],
    code: {
      python: `def find(a, target):
    for i in range(len(a)):    ~start
        if a[i] == target:     ~look
            return i           ~found
    return -1                  ~none`,
      java: `static int find(int[] a, int target) {
    for (int i = 0; i < a.length; i++)   ~start
        if (a[i] == target)              ~look
            return i;                    ~found
    return -1;                           ~none
}`,
    },
    costs: [["Best", "O(1)", "It is the very first one."], ["Worst", "O(n)", "It is the last one, or not there at all."], ["Memory", "O(1)", "Only the place you are at."]],
    slip: ["Returning -1 inside the loop, in an else. It gives up after the first item.", "Return -1 only after the loop, when every item was checked."],
    use: "Short lists, and lists in no order. Python's \"in\" does this on a list.",
    quiz: [
      { q: "A list has 100 items in no order. How many looks at most?", options: ["7", "50", "100", "1"], right: 2, why: "The item can be the last one, or missing." },
      { q: "When is it a good choice?", options: ["Never", "When the list is short or unsorted", "Only for text", "When the list is huge and sorted"], right: 1, why: "Sorting first costs more than one simple walk." },
    ],
  },
  {
    slug: "binary-search", name: "Binary search", group: FIND, hook: "Opening a dictionary", like: "To find \"mango\" in a dictionary you open it in the middle. Too far? Then the whole right half is out. You never read page by page.",
    idea: ["The list has to be in order.", "Look at the middle, and throw away the half that can't hold the answer.", "Do the same with what is left, until you find it or nothing is left."],
    start: { ...G, list: [2, 5, 8, 12, 16, 23, 38, 56, 72], target: 23 }, asks: [{ what: "list", label: "Numbers, sorted for you", most: 10 }, { what: "target", label: "Look for" }],
    code: {
      python: `def find(a, target):
    low, high = 0, len(a) - 1      ~start
    while low <= high:
        mid = (low + high) // 2    ~mid
        if a[mid] == target:
            return mid             ~found
        if a[mid] < target:
            low = mid + 1          ~right
        else:
            high = mid - 1         ~left
    return -1                      ~none`,
      java: `static int find(int[] a, int target) {
    int low = 0, high = a.length - 1;        ~start
    while (low <= high) {
        int mid = low + (high - low) / 2;    ~mid
        if (a[mid] == target)
            return mid;                      ~found
        if (a[mid] < target)
            low = mid + 1;                   ~right
        else
            high = mid - 1;                  ~left
    }
    return -1;                               ~none
}`,
    },
    costs: [["Find", "O(log n)", "Half is thrown away each time. A million items take about 20 looks."], ["Memory", "O(1)", "Only low, high and mid."]],
    slip: ["Writing low = mid instead of low = mid + 1. With two items left it can loop forever.", "The middle was checked already, so leave it out."],
    use: "Finding the commit that broke a project: git bisect does exactly this.",
    quiz: [
      { q: "What must be true before you may use it?", options: ["No repeats", "The list is sorted", "The list is short", "Only whole numbers"], right: 1, why: "Without order, \"too small\" tells you nothing about the left half." },
      { q: "1,000 sorted items. About how many looks at most?", options: ["10", "100", "500", "1,000"], right: 0, why: "Halving 1,000 ten times gets you to 1." },
    ],
  },
  {
    slug: "bubble-sort", name: "Bubble sort", group: FIND, hook: "Lining up by height", like: "Students stand in a line. Each pair of neighbours checks who is taller, and they swap if needed. After one walk along the line, the tallest is at the end.",
    idea: ["Compare two neighbours, and swap them if they are the wrong way round.", "After each round the biggest one left has reached its place.", "If a round needs no swap, everything is in order."],
    start: { ...G, list: [23, 8, 42, 4, 15] }, asks: [{ what: "list", label: "Numbers", most: 7 }],
    code: {
      python: `def bubble_sort(a):
    for end in range(len(a), 1, -1):               ~start
        moved = False
        for j in range(end - 1):
            if a[j] > a[j + 1]:                    ~look
                a[j], a[j + 1] = a[j + 1], a[j]    ~swap
                moved = True
        if not moved:                              ~round
            break                                  ~stop
    return a                                       ~end`,
      java: `static int[] bubbleSort(int[] a) {
    for (int end = a.length; end > 1; end--) {     ~start
        boolean moved = false;
        for (int j = 0; j < end - 1; j++)
            if (a[j] > a[j + 1]) {                 ~look
                int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t;   ~swap
                moved = true;
            }
        if (!moved)                                ~round
            break;                                 ~stop
    }
    return a;                                      ~end
}`,
    },
    costs: [["Already sorted", "O(n)", "One round without a swap, and it stops."], ["Usual and worst", "O(n²)", "Twice the numbers, four times the work."], ["Memory", "O(1)", "It sorts in place."]],
    slip: ["Letting j run to the very end. a[j + 1] is then outside the list.", "Stop one before the end, because each step looks at two places."],
    use: "Learning. Real programs use faster sorts, but this one shows what sorting is.",
    quiz: [
      { q: "After the first round, what is sure?", options: ["The list is sorted", "The smallest is first", "The biggest is last", "Nothing"], right: 2, why: "The biggest wins every comparison, so it travels all the way." },
      { q: "10 numbers take about 100 steps. How many for 20?", options: ["About 120", "About 200", "About 400", "About 1,000"], right: 2, why: "O(n²): twice the size means four times the work." },
    ],
  },
  {
    slug: "insertion-sort", name: "Insertion sort", group: FIND, hook: "Cards in your hand", like: "You pick up playing cards one by one. Each new card slides left until it stands in the right place among the cards you hold.",
    idea: ["The left part is always in order.", "Take the next card and slide it left past every bigger one.", "If the list is nearly in order, there is hardly any sliding."],
    start: { ...G, list: [7, 3, 9, 5, 2] }, asks: [{ what: "list", label: "Cards", most: 7 }],
    code: {
      python: `def insertion_sort(a):
    for i in range(1, len(a)):             ~start
        card, j = a[i], i                  ~take
        while j > 0 and a[j - 1] > card:
            a[j] = a[j - 1]                ~shift
            j -= 1
        a[j] = card                        ~put
    return a                               ~end`,
      java: `static int[] insertionSort(int[] a) {
    for (int i = 1; i < a.length; i++) {   ~start
        int card = a[i], j = i;            ~take
        while (j > 0 && a[j - 1] > card) {
            a[j] = a[j - 1];               ~shift
            j--;
        }
        a[j] = card;                       ~put
    }
    return a;                              ~end
}`,
    },
    costs: [["Nearly sorted", "O(n)", "Each card moves only a little."], ["Usual and worst", "O(n²)", "A card may slide past all the others."], ["Memory", "O(1)", "It sorts in place."]],
    slip: ["Checking a[j - 1] before j > 0. In Java that stops the program, and in Python a[-1] quietly reads the last item.", "Check j > 0 first."],
    use: "The sort inside Python and Java uses it for short pieces, because it is quick on small lists.",
    quiz: [
      { q: "Which list is quickest for it?", options: ["1 2 3 5 4", "5 4 3 2 1", "3 5 1 4 2", "All the same"], right: 0, why: "Only one card moves, and only by one place." },
      { q: "What is true after card number 3 was placed?", options: ["The whole list is sorted", "The first three are in order", "The biggest is last", "Nothing"], right: 1, why: "The left part is always in order, whatever comes later." },
    ],
  },
  {
    slug: "merge-sort", name: "Merge sort", group: FIND, hook: "Two sorted piles", like: "Two friends each sort half of the exam papers. Putting the two piles together is easy: always take the smaller top paper.",
    idea: ["Cut the list in half until every piece has one number.", "Merge two sorted pieces by taking the smaller first number each time.", "It takes the same time for any list, sorted or not."],
    start: { ...G, list: [38, 27, 43, 3, 9, 82] }, asks: [{ what: "list", label: "Numbers", most: 8 }],
    code: {
      python: `def merge_sort(a):
    if len(a) <= 1:
        return a                                  ~start
    mid = (len(a) + 1) // 2                       ~split
    left, right = merge_sort(a[:mid]), merge_sort(a[mid:])
    out, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:                   ~take
            out.append(left[i]); i += 1
        else:
            out.append(right[j]); j += 1
    out += left[i:] + right[j:]                   ~rest
    return out                                    ~back,end`,
      java: `static int[] mergeSort(int[] a) {
    if (a.length <= 1)
        return a;                                 ~start
    int mid = (a.length + 1) / 2;                 ~split
    int[] left = mergeSort(Arrays.copyOfRange(a, 0, mid));
    int[] right = mergeSort(Arrays.copyOfRange(a, mid, a.length));
    int[] out = new int[a.length];
    int i = 0, j = 0, k = 0;
    while (i < left.length && j < right.length)
        out[k++] = left[i] <= right[j] ? left[i++] : right[j++];   ~take
    while (i < left.length) out[k++] = left[i++]; ~rest
    while (j < right.length) out[k++] = right[j++];
    return out;                                   ~back,end
}`,
    },
    costs: [["Always", "O(n log n)", "About log n levels of cutting, and every level touches all n numbers."], ["Memory", "O(n)", "Merging needs a second list."]],
    slip: ["Writing < instead of <= when comparing. Equal items then change their order.", "Take the left one when both are equal. The sort is then called stable."],
    use: "Sorting files that are too large for memory, and lists where equal items must keep their order.",
    quiz: [
      { q: "Merge [2, 9] and [4, 7]. Which numbers are compared second?", options: ["2 and 4", "9 and 4", "9 and 7", "2 and 7"], right: 1, why: "2 is taken first. Now 9 is first on the left, and 4 on the right." },
      { q: "What does it cost that bubble sort doesn't?", options: ["Extra memory", "More comparisons", "A sorted list", "Nothing"], right: 0, why: "The merged numbers need somewhere to go." },
    ],
  },
  {
    slug: "quick-sort", name: "Quick sort", group: FIND, hook: "Shorter left, taller right", like: "A teacher picks one student. Shorter ones go left, taller ones go right. That student is now in the right place, and each side does the same.",
    idea: ["Choose one number, the pivot.", "Move smaller numbers to its left and the others to its right. Now the pivot is in its final place.", "Do the same with each side."],
    start: { ...G, list: [35, 12, 50, 8, 41, 27] }, asks: [{ what: "list", label: "Numbers", most: 8 }],
    code: {
      python: `def quick_sort(a, lo=0, hi=None):
    hi = len(a) - 1 if hi is None else hi     ~start
    if lo < hi:
        pivot, wall = a[hi], lo               ~pivot
        for j in range(lo, hi):
            if a[j] < pivot:                  ~look
                a[j], a[wall] = a[wall], a[j] ~small
                wall += 1
        a[wall], a[hi] = a[hi], a[wall]       ~place
        quick_sort(a, lo, wall - 1)
        quick_sort(a, wall + 1, hi)
    return a                                  ~end`,
      java: `static void quickSort(int[] a, int lo, int hi) {   ~start
    if (lo >= hi) return;                     ~end
    int pivot = a[hi], wall = lo;             ~pivot
    for (int j = lo; j < hi; j++)
        if (a[j] < pivot)                     ~look
            swap(a, j, wall++);               ~small
    swap(a, wall, hi);                        ~place
    quickSort(a, lo, wall - 1);
    quickSort(a, wall + 1, hi);
}

static void swap(int[] a, int i, int j) { int t = a[i]; a[i] = a[j]; a[j] = t; }`,
    },
    costs: [["Usual", "O(n log n)", "The pivot cuts the list into two similar parts."], ["Worst", "O(n²)", "The pivot is always the smallest or the biggest. Try 1, 2, 3, 4, 5 above."], ["Memory", "O(log n) usually", "Only the waiting calls."]],
    slip: ["Always taking the last number as pivot when the list is sorted already. It becomes as slow as bubble sort.", "Take a random one, or the middle one of three."],
    use: "Many built-in sorts for plain numbers, such as Java's Arrays.sort on int[].",
    quiz: [
      { q: "What is certain after one round?", options: ["The list is sorted", "The pivot is in its final place", "The left side is sorted", "Nothing"], right: 1, why: "Everything smaller is on its left and the rest on its right, so it never moves again." },
      { q: "Which pivot is the worst?", options: ["The middle value", "A random value", "The smallest value", "They are all the same"], right: 2, why: "One side is then empty, and the other has nearly everything." },
    ],
  },
  {
    slug: "two-pointers", name: "Two pointers", group: THINK, hook: "One finger at each end", like: "Two friends want to spend exactly ₹50 together on a menu sorted by price. One points at the cheapest, one at the dearest, and they move towards each other.",
    idea: ["Put one finger at each end of a sorted list.", "If the sum is too small, move the left one. If it is too big, move the right one.", "Each move rules out one number for good, so one walk is enough."],
    start: { ...G, list: [3, 8, 12, 17, 25, 31], target: 29 }, asks: [{ what: "list", label: "Numbers, sorted for you", most: 9 }, { what: "target", label: "Sum to find", max: 198 }],
    code: {
      python: `def pair(a, target):
    left, right = 0, len(a) - 1      ~start
    while left < right:
        total = a[left] + a[right]   ~sum
        if total == target:
            return [a[left], a[right]]   ~found
        if total < target:
            left += 1                ~left
        else:
            right -= 1               ~right
    return None                      ~none`,
      java: `static int[] pair(int[] a, int target) {
    int left = 0, right = a.length - 1;       ~start
    while (left < right) {
        int total = a[left] + a[right];       ~sum
        if (total == target)
            return new int[] { a[left], a[right] };   ~found
        if (total < target)
            left++;                           ~left
        else
            right--;                          ~right
    }
    return null;                              ~none
}`,
    },
    costs: [["Find a pair", "O(n)", "The fingers meet after at most n moves."], ["Try every pair", "O(n²)", "What you would do without the idea."], ["Memory", "O(1)", "Just two places."]],
    slip: ["Using it on a list that isn't sorted. \"Too small\" then doesn't tell you which finger to move.", "Sort first, or use a hash table."],
    use: "Reversing a word, checking a palindrome, and joining two sorted lists.",
    quiz: [
      { q: "The sum is too big. What moves?", options: ["The left finger", "The right finger", "Both", "Neither"], right: 1, why: "The right one goes to a smaller number, so the sum gets smaller." },
      { q: "Why is it safe to leave a number behind?", options: ["We come back later", "No partner that is left could fit", "It isn't safe", "It was a repeat"], right: 1, why: "If the smallest and the biggest together are too small, the smallest can't work with anyone." },
    ],
  },
  {
    slug: "sliding-window", name: "Sliding window", group: THINK, hook: "The view from a train", like: "From a train window you always see the same width of land. When the train moves, a little comes in on one side and a little goes out on the other.",
    idea: ["Work out the answer for the first window.", "To slide by one, add the new item and take away the one that left.", "The middle is never added up again."],
    start: { ...G, list: [2, 1, 5, 1, 3, 9, 4], target: 3 }, asks: [{ what: "list", label: "Numbers", most: 10 }, { what: "target", label: "Window size", min: 1, max: 6 }],
    code: {
      python: `def best_window(a, k):
    total = best = sum(a[:k])          ~start
    for i in range(k, len(a)):
        total += a[i] - a[i - k]       ~slide
        best = max(best, total)        ~best
    return best                        ~end`,
      java: `static int bestWindow(int[] a, int k) {
    int total = 0;
    for (int i = 0; i < k; i++) total += a[i];
    int best = total;                      ~start
    for (int i = k; i < a.length; i++) {
        total += a[i] - a[i - k];          ~slide
        best = Math.max(best, total);      ~best
    }
    return best;                           ~end
}`,
    },
    costs: [["Slide over the list", "O(n)", "Each number comes in once and goes out once."], ["Add up every window", "O(n × k)", "What you would do without the idea."], ["Memory", "O(1)", "One sum and the best so far."]],
    slip: ["Starting best at 0. With only minus numbers the answer is then wrong.", "Start with the sum of the first window."],
    use: "Best seven days of sales, and the average speed on your fitness app.",
    quiz: [
      { q: "The window holds 5, 1, 3 and slides to take in 9. What is the new sum?", options: ["18", "13", "12", "9"], right: 1, why: "9 + 9 - 5 = 13. The 1 and 3 were never added again." },
      { q: "Which question suits a sliding window?", options: ["Sort these names", "The best 7 days in a row", "Shortest way home", "Is this word in the list?"], right: 1, why: "\"In a row\" is the hint: neighbours, and a fixed width." },
    ],
  },
  {
    slug: "recursion", name: "Recursion", group: THINK, hook: "Asking the person in front", like: "In a long queue you ask, \"What number am I?\" The person in front doesn't know, so they ask the next. The first one says 1, and the answer comes back, plus one each time.",
    idea: ["A function calls itself with a smaller problem.", "One case is so small that the answer is known. That is where the calls stop.", "Every call waits for the one below it, and then finishes its own part."],
    start: { ...G, target: 5 }, asks: [{ what: "target", label: "Number", min: 1, max: 8 }],
    code: {
      python: `def fact(n):
    if n <= 1:
        return 1             ~base
    below = fact(n - 1)      ~call
    return n * below         ~back,end`,
      java: `static long fact(int n) {
    if (n <= 1)
        return 1;                ~base
    long below = fact(n - 1);    ~call
    return n * below;            ~back,end
}`,
    },
    costs: [["Time", "O(n)", "One call for each number down to 1."], ["Memory", "O(n)", "Every waiting call takes some space."]],
    slip: ["Forgetting the case that stops. The calls never end, and the program runs out of space.", "Write the smallest case first, before anything else."],
    use: "Folders inside folders, comments under comments, merge sort and depth first search.",
    quiz: [
      { q: "What does every recursive function need?", options: ["A loop", "A case that stops it", "Two numbers", "A list"], right: 1, why: "Without it the calls go on until the program breaks." },
      { q: "fact(4) is running. Which call finishes first?", options: ["fact(4)", "fact(3)", "fact(2)", "fact(1)"], right: 3, why: "All the others wait for it. The last one called is the first to finish." },
    ],
  },
  {
    slug: "greedy", name: "Greedy choices", group: THINK, hook: "Giving change", like: "A shopkeeper who owes you ₹80 gives a 50, a 20 and a 10. The largest note that fits, again and again, without thinking ahead.",
    idea: ["At every step take what looks best right now.", "Never go back and change your mind.", "It is fast, but it is only right when a good step now can't spoil the end."],
    start: { ...G, target: 880 }, asks: [{ what: "target", label: "Amount in ₹", min: 10, max: 1500, hint: "In tens" }],
    code: {
      python: `NOTES = [500, 200, 100, 50, 20, 10]

def change(left):
    given = []                     ~start
    for note in NOTES:             ~skip
        while note <= left:
            given.append(note)     ~take
            left -= note
    return given                   ~end`,
      java: `static final int[] NOTES = { 500, 200, 100, 50, 20, 10 };

static List<Integer> change(int left) {
    List<Integer> given = new ArrayList<>();   ~start
    for (int note : NOTES)                     ~skip
        while (note <= left) {
            given.add(note);                   ~take
            left -= note;
        }
    return given;                              ~end
}`,
    },
    costs: [["Give change", "O(notes given)", "One step for each note, plus one look at each kind."], ["Trying every mix", "Grows very fast", "What you would do to be sure without a proof."]],
    slip: ["Trusting it for any set of notes. With notes of 1, 3 and 4, an amount of 6 gets 4 + 1 + 1, but 3 + 3 is better.", "Look for a small case that breaks it. If there is one, use dynamic programming."],
    use: "Fitting the most meetings into one room, and squeezing files smaller (Huffman coding).",
    quiz: [
      { q: "Notes are 1, 3 and 4. What does greedy give for 6?", options: ["3 + 3", "4 + 1 + 1", "1 six times", "Nothing"], right: 1, why: "It grabs 4 first and can't go back. That is three notes where two would do." },
      { q: "What does greedy never do?", options: ["Choose", "Go back on a choice", "Finish", "Compare"], right: 1, why: "That is why it is fast, and also why it can be wrong." },
    ],
  },
  {
    slug: "dynamic-programming", name: "Dynamic programming", group: THINK, hook: "Never solve it twice", like: "Someone asks what 1 + 1 + 1 + 1 is. You say 4. They add one more, and you say 5 at once, because you remembered 4.",
    idea: ["Cut the problem into smaller ones that come up again and again.", "Solve each one once, and write the answer down.", "Build the next answer from the ones you wrote down."],
    start: { ...G, target: 7 }, asks: [{ what: "target", label: "Number of stairs", min: 2, max: 9 }],
    code: {
      python: `def climb(n):
    ways = [1, 1]                          ~start
    for i in range(2, n + 1):
        ways.append(ways[i - 1] + ways[i - 2])   ~fill
    return ways[n]                         ~end`,
      java: `static int climb(int n) {
    int[] ways = new int[n + 1];
    ways[0] = 1; ways[1] = 1;                  ~start
    for (int i = 2; i <= n; i++)
        ways[i] = ways[i - 1] + ways[i - 2];   ~fill
    return ways[n];                            ~end
}`,
    },
    costs: [["With a table", "O(n)", "Each stair is worked out once."], ["Without one", "O(2ⁿ)", "The same small stairs are worked out thousands of times."], ["Memory", "O(n)", "Or O(1), since only the last two are needed."]],
    slip: ["Starting to code before you can say what one box of the table means.", "First finish this sentence: \"ways[i] is the number of ways to reach stair i\"."],
    use: "Spell check (how far is one word from another), and comparing two versions of a file.",
    quiz: [
      { q: "ways[5] is 8 and ways[4] is 5. What is ways[6]?", options: ["9", "11", "13", "40"], right: 2, why: "You come from stair 5 or stair 4, so 8 + 5 = 13." },
      { q: "When does it help?", options: ["When small problems repeat", "When the list is sorted", "Always", "When there is no loop"], right: 0, why: "If nothing repeats, there is nothing worth writing down." },
    ],
  },
];
