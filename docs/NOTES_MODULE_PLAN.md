# Notes module plan

Not built yet. Today `/classes/[id]/notes` shows the notes the original site already generated, read-only.

## What it should do

1. **Teacher notes.** Write a note for a class, keep it as a draft, publish it, attach it to a lecture or syllabus module.
2. **Student notes.** A private note beside any lecture, classwork or teacher note. Nobody else can read it, including teachers.
3. **Search** across everything the student can open.
4. **Later:** draft a note from a lecture recording, flashcards, export to PDF.

Build 1 first. It replaces the original site's feature and needs nothing new to run.

## Decisions to keep

- **Store Markdown, not HTML.** It's small, diffable, pastes well from AI tools, and can't carry scripts if rendered with raw HTML turned off. Suggested: `react-markdown` + `remark-gfm` for display, the existing `CodeInput` for writing.
- **Leave `classroomnotes` alone.** The original site and mobile app read it. New notes go in a new `notes` collection, and the page lists both, newest first.
- **No live co-editing.** One author per note. Save with the `version` field below, and if it has moved on, show both versions rather than overwriting.

## Data

```ts
interface NoteDoc {
  _id: Id;
  owner: Id;                       // who wrote it
  batch: Id | null;                // null for a personal note that isn't about a class
  visibility: "private" | "class"; // "class" only for that class's teacher
  status: "draft" | "published";
  title: string;                   // up to 200 characters
  body: string;                    // Markdown, up to 100,000 characters
  about: { kind: "lecture" | "module" | "classwork" | "note"; id: string } | null;
  tags: string[];
  version: number;                 // goes up on each save
  createdAt: Date; updatedAt: Date;
}
```

Indexes: `{ batch: 1, visibility: 1, status: 1, updatedAt: -1 }`, `{ owner: 1, updatedAt: -1 }`, and a text index on `title` and `body`. Add them to the `OWN` list in `scripts/indexes.ts`.

## Who can do what

| | Read | Write |
|---|---|---|
| Private note | Owner only | Owner only |
| Class note, draft | That class's teacher, admin | That class's teacher |
| Class note, published | Class members, admin | That class's teacher |

Put these in one `noteFor(id, user)` function in `src/server/notes.ts`, the way `classForPage` works, and have every page and action go through it. Search must apply the same filter inside the query, not after it.

## Where it fits

- `src/server/notes.ts` for reads and the access rule
- `src/server/actions/notes.ts` for `saveNote`, `publishNote`, `deleteNote`, using `run()`
- `/classes/[id]/notes` for the list, `/classes/[id]/notes/[noteId]` to read, `/notes` for a student's own
- Autosave two seconds after typing stops, with the same saved/offline wording as the exam screen

## Order of work

| Step | Done when |
|---|---|
| 1. Teacher notes | A teacher can draft, publish and edit; students see only published ones; old notes still show |
| 2. Student notes | A private note opens from a lecture; tests prove a teacher and a classmate both get "not found" |
| 3. Search | Results never include a note the person can't open |
| 4. Notes from recordings | See below |

**Step 4 needs decisions first.** Vercel limits request bodies to about 4.5 MB, so audio must go straight from the browser to storage (Cloudinary, which the original site uses, or Vercel Blob). Transcribing an hour of audio also takes longer than a normal request, so it needs a background job. Settle the storage cost, how long recordings are kept, and how students are told they're being recorded before building it.
