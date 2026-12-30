export interface ReactProjectSeed {
  subject: "React";
  title: string;
  summary: string;
  level: 1 | 2 | 3;
  days: number;
  steps: string[];
  skills: string[];
  links: { label: string; url: string }[];
  published: true;
}

export const LEVEL_META: Record<
  1 | 2 | 3,
  {
    badge: string;
    title: string;
    subtitle: string;
    accentCls: string;
    dotCls: string;
    numCls: string;
  }
> = {
  1: {
    badge: "Level 1 · Beginner",
    title: "Foundations & Core State",
    subtitle: "Master components, props, useState, derived state, forms, effects, and clean responsive layouts.",
    accentCls: "border-teal-200/80 bg-teal-50/70 text-teal-800 dark:border-teal-800/60 dark:bg-teal-950/50 dark:text-teal-300",
    dotCls: "bg-teal-600 dark:bg-teal-400",
    numCls: "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300",
  },
  2: {
    badge: "Level 2 · Medium",
    title: "Architecture, Hooks & Real APIs",
    subtitle: "Build multi-view apps with useReducer, custom hooks, debounced fetching, drag workflows, and clean state architecture.",
    accentCls: "border-brand-pale bg-brand-soft text-brand-strong",
    dotCls: "bg-brand",
    numCls: "bg-brand-soft text-brand-strong",
  },
  3: {
    badge: "Level 3 · Advanced",
    title: "Production Scale & Performance",
    subtitle: "Engineer optimistic UI, URL-synced state, virtualized tables, real-time multiplayer state, error boundaries, and profiling.",
    accentCls: "border-violet-200/80 bg-violet-50/80 text-violet-800 dark:border-violet-800/60 dark:bg-violet-950/50 dark:text-violet-300",
    dotCls: "bg-violet-600 dark:bg-violet-400",
    numCls: "bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300",
  },
};

/** 9 detailed React projects across 3 structured mastery levels (3 Beginner, 3 Medium, 3 Advanced). */
export const REACT_TRACK_PROJECTS: readonly ReactProjectSeed[] = [
  /* ===================== LEVEL 1 — BEGINNER ===================== */
  {
    subject: "React",
    level: 1,
    days: 2,
    title: "Smart Expense & Split Tracker",
    summary:
      "A clean personal and group expense tracker that calculates category totals, monthly budgets, and per-person split balances in real time. Great first project to master thinking in components, lifting state up, derived values, and localStorage persistence without over-engineering.",
    steps: [
      "Sketch the component tree (SummaryCards, ExpenseForm, FilterBar, ExpenseList) and define the expense data shape.",
      "Build the controlled Add Expense form with amount validation, category selector, date picker, and split-count input.",
      "Compute total spent, remaining budget, and per-person share as derived values rather than duplicating state.",
      "Add category filter pills, keyword search, and sort controls (newest, highest amount) without mutating the source array.",
      "Persist expenses and budget limit to localStorage with safe JSON parsing and graceful empty-state UI.",
      "Add delete with an undo banner and verify keyboard navigation plus mobile responsiveness.",
    ],
    skills: ["Components", "useState", "Derived state", "Controlled forms", "localStorage", "Responsive UI"],
    links: [
      { label: "React Docs: Thinking in React", url: "https://react.dev/learn/thinking-in-react" },
      { label: "React Docs: Choosing State Structure", url: "https://react.dev/learn/choosing-the-state-structure" },
    ],
    published: true,
  },
  {
    subject: "React",
    level: 1,
    days: 3,
    title: "Interactive Flashcard & Spaced-Recall Deck",
    summary:
      "A study flashcard app where learners flip cards smoothly, mark questions as 'Got it' or 'Review again', track mastery progress, and create custom decks. Teaches conditional rendering, keyboard event listeners, CSS 3D card flips, and clean array state updates.",
    steps: [
      "Design Deck and Card state with initial sample decks (JavaScript, SQL, React Basics) and a deck switcher.",
      "Build the 3D flip Flashcard component supporting click-to-flip and Space/Enter keyboard shortcuts.",
      "Implement Previous, Next, Shuffle, and 'Mark as Mastered' / 'Needs Review' controls with progress bar updates.",
      "Add a 'Study Missed Cards Only' filter mode so learners can loop through weak concepts efficiently.",
      "Build a modal form to add, edit, or delete custom flashcards and save decks to localStorage.",
      "Create a session completion summary card showing accuracy percentage and a one-click deck restart.",
    ],
    skills: ["Conditional UI", "Keyboard events", "Array updates", "CSS 3D flip", "Progress tracking", "Modals"],
    links: [
      { label: "React Docs: Updating Arrays in State", url: "https://react.dev/learn/updating-arrays-in-state" },
      { label: "React Docs: Responding to Events", url: "https://react.dev/learn/responding-to-events" },
    ],
    published: true,
  },
  {
    subject: "React",
    level: 1,
    days: 3,
    title: "Live Weather & City Focus Dashboard",
    summary:
      "A calm weather and forecast dashboard using a public weather API with debounced city search, hourly forecast strips, °C/°F unit switching, and pinned favorite cities. Ideal for mastering useEffect cleanup, AbortController, loading skeletons, and resilient error states.",
    steps: [
      "Connect to the free Open-Meteo geocoding and forecast APIs and inspect the JSON response shape.",
      "Build a debounced city search bar with keyboard-selectable suggestions and AbortController race-condition cleanup.",
      "Render current conditions, feels-like temperature, humidity, wind speed, and a 7-day forecast card grid.",
      "Add a global °C / °F toggle that converts displayed values cleanly via pure formatting helpers.",
      "Implement pinned favorite cities stored in localStorage so switching cities feels instantaneous.",
      "Handle offline errors, invalid cities, and slow networks with crisp loading skeletons and a Retry button.",
    ],
    skills: ["useEffect", "Async fetch", "AbortController", "Debouncing", "Loading skeletons", "Error states"],
    links: [
      { label: "React Docs: Synchronizing with Effects", url: "https://react.dev/learn/synchronizing-with-effects" },
      { label: "Open-Meteo Free Weather API", url: "https://open-meteo.com/en/docs" },
    ],
    published: true,
  },

  /* ===================== LEVEL 2 — MEDIUM ===================== */
  {
    subject: "React",
    level: 2,
    days: 5,
    title: "Kanban Sprint Board with Drag & Filter",
    summary:
      "A Trello/Linear-style project sprint board featuring Backlog, In Progress, Review, and Done columns, drag-and-drop plus accessible keyboard card movement, priority filters, and undo history. Teaches scalable state modeling with useReducer, Context, and immutable transitions.",
    steps: [
      "Model board columns and normalized task records inside a pure reducer supporting create, edit, move, and delete actions.",
      "Wrap the board in a clean Context provider separating state and dispatch to prevent unnecessary re-renders.",
      "Build the responsive multi-column Kanban layout with task count badges, priority pills, and due-date indicators.",
      "Implement HTML5 drag-and-drop between columns alongside accessible 'Move Left / Right' menu controls for touch/keyboard.",
      "Add instant filtering by priority, assignee tag, and search text without losing underlying column ordering.",
      "Build a task detail slide-over drawer with checklist subtasks, description editor, and activity timestamps.",
      "Add an Undo stack (last 10 actions) and persist board state cleanly across reloads.",
    ],
    skills: ["useReducer", "Context API", "Drag & drop", "Normalized state", "Undo history", "Slide-over drawer"],
    links: [
      { label: "React Docs: Scaling Up with Reducer and Context", url: "https://react.dev/learn/scaling-up-with-reducer-and-context" },
      { label: "MDN: HTML Drag and Drop API", url: "https://developer.mozilla.org/en-US/docs/Web/API/HTML_Drag_and_Drop_API" },
    ],
    published: true,
  },
  {
    subject: "React",
    level: 2,
    days: 5,
    title: "GitHub Dev Explorer & Repo Analytics",
    summary:
      "A developer intelligence dashboard that inspects any GitHub profile, aggregates repository languages, star velocity, commit activity, and lets you compare two developers side by side. Focuses on reusable custom hooks, client caching, rate-limit handling, and clean SVG charts.",
    steps: [
      "Build reusable custom hooks: useDebounce for search input and useCachedQuery with in-memory TTL caching.",
      "Fetch GitHub user profiles and paginated repositories while gracefully surfacing API rate-limit reset countdowns.",
      "Aggregate repository statistics (total stars, forks, top languages, recent updates) in memoized pure selectors.",
      "Render a custom SVG language breakdown bar and top-repositories table with sort by stars, forks, or updated date.",
      "Add a 'Compare Developers' mode displaying two profiles side by side across key engineering metrics.",
      "Implement bookmarked developer lists and shareable URL query parameters (?user=...) for deep linking.",
    ],
    skills: ["Custom hooks", "API caching", "useMemo", "Pagination", "SVG charts", "URL state"],
    links: [
      { label: "React Docs: Reusing Logic with Custom Hooks", url: "https://react.dev/learn/reusing-logic-with-custom-hooks" },
      { label: "GitHub REST API Docs", url: "https://docs.github.com/en/rest" },
    ],
    published: true,
  },
  {
    subject: "React",
    level: 2,
    days: 6,
    title: "Markdown Notes & Knowledge Studio",
    summary:
      "An Obsidian-inspired browser notes workspace with folders, nested tags, live split-pane Markdown preview, instant command-palette search (Cmd+K), and automatic crash-safe draft recovery. Teaches refs, portal modals, keyboard navigation, and clean editor performance.",
    steps: [
      "Design the workspace shell: collapsible sidebar (folders & tags), note list, and split-pane editor/preview.",
      "Implement safe Markdown rendering (headings, lists, code blocks, links, highlights) without XSS vulnerabilities.",
      "Add a debounced autosave engine with 'Saved / Saving...' indicator and version snapshots per note.",
      "Build a Cmd+K / Ctrl+K command palette with arrow-key navigation to jump to any note or create one instantly.",
      "Support multi-tag filtering, pinned notes, word/reading-time counters, and one-click Markdown (.md) export.",
      "Add reader typography toggles (font family, line spacing, focus mode) persisted in user preferences.",
    ],
    skills: ["useRef", "Command palette", "Safe Markdown", "Autosave", "Keyboard UX", "Split layout"],
    links: [
      { label: "React Docs: Referencing Values with Refs", url: "https://react.dev/learn/referencing-values-with-refs" },
      { label: "React Docs: createPortal", url: "https://react.dev/reference/react-dom/createPortal" },
    ],
    published: true,
  },

  /* ===================== LEVEL 3 — ADVANCED ===================== */
  {
    subject: "React",
    level: 3,
    days: 8,
    title: "E-Commerce Storefront with Optimistic Cart & Checkout",
    summary:
      "A production-grade storefront featuring URL-synced multi-facet filters (category, price range, rating, sort), optimistic cart & wishlist mutations with rollback, coupon validation, and a multi-step validated checkout flow. Teaches state synchronization, code-splitting, and performance hygiene.",
    steps: [
      "Architect URL search-param synchronization so every filter, sort, and page number is bookmarkable and back-button safe.",
      "Build the responsive product grid with variant pickers (size/color), stock validation, and image gallery lightbox.",
      "Implement optimistic cart quantity updates and coupon codes with rollback handling if a mock API request fails.",
      "Build a 3-step checkout flow (Shipping, Delivery Method, Review & Pay) with field-level validation and persisted draft state.",
      "Code-split heavy routes/modals with React.lazy + Suspense and eliminate wasteful list re-renders using React Profiler.",
      "Write unit tests covering pricing totals, discount rules, stock edge cases, and cart reducer transitions.",
      "Audit accessibility (focus trapping in cart drawer, aria-live totals, keyboard checkout) and Lighthouse performance.",
    ],
    skills: ["URL sync", "Optimistic UI", "Code splitting", "Suspense", "React Profiler", "Unit testing"],
    links: [
      { label: "React Docs: lazy & Suspense", url: "https://react.dev/reference/react/lazy" },
      { label: "React Docs: useOptimistic", url: "https://react.dev/reference/react/useOptimistic" },
    ],
    published: true,
  },
  {
    subject: "React",
    level: 3,
    days: 9,
    title: "Enterprise SaaS Analytics & Role Dashboard",
    summary:
      "A multi-view executive analytics portal with role-aware views, customizable KPI widgets, a high-performance sortable/filterable 5,000-row virtualized data table, interactive date-range comparisons, and clean CSV/Print report exports. Demonstrates senior React architecture.",
    steps: [
      "Design a modular dashboard layout supporting role-based view switching (Executive, Manager, Analyst) and date-window state.",
      "Build a virtualized / windowed data table that renders 5,000+ rows at 60 FPS with sticky headers and column sorting.",
      "Create composable SVG visualizations (area trend chart, breakdown bars, period-over-period delta badges) with tooltips.",
      "Wrap independent dashboard widgets in granular Error Boundaries and Suspense fallbacks so one failure never crashes the page.",
      "Implement compound filter chips, saved filter presets, and instant formula-safe CSV + clean Print/PDF export.",
      "Profile commit durations with React DevTools, memoize heavy aggregations, and verify smooth mobile/tablet adaptation.",
      "Add component and logic tests covering filter pipelines, aggregation math, and empty/error states.",
    ],
    skills: ["Virtualization", "Error Boundaries", "Compound UI", "Data viz", "Performance", "CSV/PDF export"],
    links: [
      { label: "React Docs: Error Boundaries", url: "https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary" },
      { label: "React Docs: useDeferredValue", url: "https://react.dev/reference/react/useDeferredValue" },
    ],
    published: true,
  },
  {
    subject: "React",
    level: 3,
    days: 10,
    title: "Multiplayer Live Quiz & Classroom Arena",
    summary:
      "A Kahoot-style real-time quiz arena with host controls, synchronized question countdown timers, animated live leaderboard transitions, streak multipliers, and offline-resilient answer queuing. Showcases real-time WebSocket/BroadcastChannel sync, state machines, and resilient UX.",
    steps: [
      "Model the quiz lifecycle as an explicit state machine (Lobby -> Countdown -> Question -> Reveal -> Leaderboard -> Summary).",
      "Implement real-time room sync using WebSockets or BroadcastChannel (multi-tab playable locally with zero paid infra).",
      "Build drift-compensated countdown timers synced to server timestamps so every player sees the exact same deadline.",
      "Create the Host Control Panel (launch question, lock answers, reveal option distribution chart, advance round).",
      "Build the Player View with keyboard shortcuts (1-4), streak multipliers, optimistic answer lock, and offline retry queue.",
      "Animate leaderboard rank changes smoothly and generate an end-of-game accuracy breakdown per question.",
      "Stress-test rapid reconnects, late joiners, duplicate submissions, and timer expiry edge cases.",
    ],
    skills: ["State machines", "Real-time sync", "Timer drift", "Offline queue", "Animations", "Edge-case testing"],
    links: [
      { label: "MDN: Broadcast Channel API", url: "https://developer.mozilla.org/en-US/docs/Web/API/Broadcast_Channel_API" },
      { label: "React Docs: useSyncExternalStore", url: "https://react.dev/reference/react/useSyncExternalStore" },
    ],
    published: true,
  },
];
