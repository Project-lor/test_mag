# eSepte ONLINE

eSepte ONLINE is a backend-free platform for publishing and taking browser-based
practice tests. The public application is plain HTML, CSS, JavaScript modules,
JSON, images, and audio, so the complete site can be hosted from `/docs` with
GitHub Pages.

The public interface language is Russian by default and can be switched to
Kazakh or English without restarting the current attempt.

## Project structure

```text
docs/
  index.html
  assets/
    css/styles.css
    images/esepte-logo.png
    js/
      core/       Shared validation, flow, storage, and scoring modules
      public/     Catalog, runner, and results views
  content/tests/
    index.json
    sample-test/
      test.json
      media/
tools/
  builder/        Local-only editor; ignored by Git and never published
tests/
  core.test.mjs
package.json
README.md
```

## Interface localization

Public interface translations are stored in:

```text
docs/assets/js/core/i18n.js
docs/assets/js/core/locales/kk.js
docs/assets/js/core/locales/en.js
```

The visible switcher supports `ru`, `kk`, and `en`. The selected interface
language is stored under:

```text
test-platform:ui-language
```

If no valid saved value exists, the UI starts in Russian. Changing the
interface language rerenders the current catalog, runner, or results screen
without changing answers, the current question, progress, or the submitted
result.

Rendering modules request labels, messages, confirmations, ARIA text, errors,
and plural forms through the localization module instead of embedding
interface copy directly. Add another dictionary under `core/locales/`, register
its code in `SUPPORTED_LOCALES`, and add a switcher button to support another
language.

Test content is separate from interface localization. Each `test.json` controls
its own title, description, instructions, section names, questions, options,
explanations, media descriptions, header links, and `language` value. The app
does not translate test content automatically.

The language switcher never translates test content. A Russian test remains
Russian when the English interface is selected, and vice versa.

## Public branding

The public header, browser title, accessible home label, and no-JavaScript
message use the `eSepte ONLINE` brand. The supplied public logo is stored at:

```text
docs/assets/images/esepte-logo.png
```

Replace that PNG at the same path to update the logo without changing
application code. Responsive CSS keeps the header mark compact on desktop and
mobile. The image alternative text is `eSepte ONLINE`.

## Run locally

The application fetches JSON files, so serve the repository over HTTP instead
of opening `index.html` through `file://`.

```powershell
cd D:\edu
python -m http.server 8000
```

The Windows Python launcher also works:

```powershell
py -m http.server 8000
```

Open:

- Catalog: `http://localhost:8000/docs/`
- Sample test: `http://localhost:8000/docs/?test=sample-test`
- Local builder: `http://localhost:8000/tools/builder/`

Run the dependency-free core tests with:

```powershell
npm test
```

## Local test builder

The builder in `tools/builder/` is a local authoring tool. The directory is
listed in `.gitignore`, is not part of the GitHub Pages site, and should not be
committed. It uses the same public test-schema validator as the application.

The interface is in Russian and supports:

- test metadata, instructions, and styled header links;
- any number of sections, questions, and answer options;
- add, duplicate, delete, and reorder controls;
- single-choice questions with one correct radio option;
- multiple-choice questions with one or more correct checkbox options;
- editable positive point values for every question;
- image and audio selection with local preview;
- LaTeX question import into any selected section;
- safe relative media paths such as `media/example.png`;
- import of an existing `test.json`;
- local preview and validation before export;
- download of `test.json`, a complete ZIP package, a catalog entry, or an
  updated catalog file.

Structured draft data is saved after edits under:

```text
test-platform:builder-draft
```

Selected media binaries are kept in browser IndexedDB so previews and ZIP
export can survive a refresh. **New draft** and **Clear local draft** require
confirmation. Clearing removes both the structured draft and locally selected
media.

### Builder validation

The builder keeps the public schema validator as the final correctness check
and adds a local mapping layer for author-friendly Russian messages. Errors are
grouped into test data, sections, questions, and answer options.

Fields that need attention receive a red border and a short inline message.
The validation summary contains clickable messages; selecting one scrolls to
the related field and focuses its input. Long IDs and filenames wrap instead
of creating horizontal scrolling.

Common fixes:

- fill in the test description and instructions;
- give every section a title and a unique ID;
- fill in every question prompt and answer option;
- use unique question and option IDs;
- enter a positive point value;
- select exactly one correct answer for `single-choice`;
- select at least one correct answer for `multiple-choice`.

Drafts and imported JSON are not deleted when validation fails. The builder
loads editable data, displays the mapped errors, and disables JSON/ZIP export
until all required fields pass validation.

### Builder publishing workflow

1. Start the local HTTP server and open
   `http://localhost:8000/tools/builder/`.
2. Create or import a test and resolve every validation error.
3. Select image and audio files. The builder assigns relative paths under
   `media/`; do not use absolute paths or `..`.
4. Download the ZIP package. It contains `test.json` and the selected
   `media/` files.
5. Extract it to `docs/content/tests/<test-id>/`.
6. Download the catalog entry or updated `index.json`, then merge or replace
   `docs/content/tests/index.json` as appropriate.
7. Open `http://localhost:8000/docs/?test=<test-id>` and complete a public-app
   smoke test.
8. Commit only the generated files under `docs/content/tests/` and the catalog
   update. Do not commit `tools/builder/`.

The builder never writes into `docs/` automatically and has no backend.

### Import questions from LaTeX

Open the **Импорт из LaTeX** card, choose a target section, paste the source,
and click **Импортировать в выбранный раздел**. Imported questions become
ordinary editable builder questions and are saved in the same local draft.
You can edit prompts, options, types, points, correct answers, explanations,
images, and audio before export.

The importer supports this simplified pattern:

```text
\textbf{1. \textcolor{red}{(eSepte.online)} Текст вопроса}\\
A) Первый вариант\\
B) \textcolor{green}{Правильный вариант}\\
```

For reading tests, explicit passage markers are recommended:

```text
\passage{Christmas}
First paragraph of the reading text.

Second paragraph of the reading text.
\endpassage

\textbf{41. Santa Claus lives in the ___ Pole.}\
A) South\
B) \textcolor{green}{North}\
```

The importer creates one section-level passage and assigns its `passageId` to
every following question until another `\passage` block begins. Paragraph
breaks are preserved, and the passage block is removed before question prompts
are parsed. Add `\endpassagecontext` when following questions should no longer
reference the most recent passage:

```text
\endpassagecontext

\textbf{42. This question has no shared reading text.}
A) First answer
B) \textcolor{green}{Second answer}
```

Double backslashes at line endings are recommended for conventional LaTeX,
but the importer also accepts a single trailing backslash or no trailing
backslash. Substantial text before the first numbered question may also be
detected automatically, but this heuristic is intentionally conservative and
produces a warning. Explicit passage markers are more reliable.

- A question starts with `\textbf{<number>. ...}`.
- The leading number and red eSepte branding marker are removed.
- Options may use `A)` through `Z)`.
- Green options become entries in `correctOptionIds`.
- One green option creates `single-choice`; two or more create
  `multiple-choice`.
- Imported questions receive `1` point and an empty explanation.
- Common text wrappers such as `\textbf`, `\textit`, `\emph`, `\underline`,
  `\text`, and `\mathrm` are unwrapped.
- Math syntax such as `(a=15\cdot\sqrt{81})`, `$2+2$`, `\frac{1}{2}`,
  superscripts, and subscripts is preserved for preview rendering.
- Images, audio, arbitrary LaTeX environments, custom macros, and formulas
  requiring a TeX renderer are not imported in this stage.

When no options or no green answer is found, the question is still imported
and the builder shows a warning. Normal builder validation prevents export
until incomplete questions are corrected. LaTeX is treated as text and is
never inserted as HTML.

### Import tables from LaTeX

The preferred format is an explicit one-shot table block immediately before
the question that uses it:

```text
\table{Student Scores}
| Name | English | Math |
| Ali  | 85      | 90   |
| Sara | 92      | 88   |
\endtable

\textbf{1. Who has the highest English score?}\\
A) Ali\\
B) \textcolor{green}{Sara}\\
```

The first pipe row becomes `headers`; remaining rows become `rows`. Spaces are
trimmed, empty leading and trailing pipe cells are ignored, and short rows are
padded with empty strings. The table is attached only to the next imported
question. When several tables appear before one question, the latest table is
used and the importer shows a warning.

Simple `\begin{tabular}...\end{tabular}` tables with `&`-separated cells are
also supported. Multirow, multicolumn, nested environments, and complex TeX
layout are not interpreted reliably; use the pipe format for those sources.

### Math formulas

Public questions and the builder preview render formulas with MathJax v3.
Editable builder inputs keep the original LaTeX source unchanged.

Supported inline delimiters:

```text
(a=15\cdot\sqrt{81})
$a=15\cdot\sqrt{81}$
```

Supported block delimiters:

```text
[\frac{a+b}{c}]
$$\frac{a+b}{c}$$
```

Plain parentheses and brackets are converted only when their content looks
mathematical, so ordinary explanatory text such as `(recommended)` remains
text. Standard MathJax delimiters `\(...\)` and `\[...\]` also work.

Prefer semantic TeX operators:

```text
(a=15\cdot\sqrt{81})
```

instead of:

```text
$a=15*\sqrt{81}$
```

LaTeX import preserves `\sqrt{}`, `\frac{}{}`, `\cdot`, `^`, and `_`. Math is
rendered in prompts, options, passages, tables, explanations, public answer
review, and builder preview. MathJax is loaded from a pinned CDN URL; if it is
unavailable, the original formula source remains readable.

Example question:

```text
\textbf{1. \textcolor{red}{(eSepte.online)} Мәндерді салыстырыңыз: (a=15\cdot\sqrt{81}), (b=25\cdot\sqrt{25}), (c=21\cdot\sqrt{36}).}\
A) \textcolor{green}{(a) шамасы (b), (c)-дан үлкен}\
B) (b) шамасы (a), (c)-дан үлкен\
C) (c) шамасы (a), (b)-дан үлкен\
D) Үшеуі тең\
```

## Add a test manually

1. Create `docs/content/tests/<test-id>/test.json`.
2. Give the test a lowercase hyphenated `id` and a positive integer `version`.
3. Add any number of sections to `sections`; add questions to each section.
4. Set each question `type` to `single-choice` or `multiple-choice`.
5. Provide at least two options. `correctOptionIds` always contains option IDs:
   exactly one for `single-choice`, and one or more for `multiple-choice`.
6. Set optional `points` to a positive number. Missing points default to `1`.
7. Add an entry to `docs/content/tests/index.json`. Its `file` path is relative
   to that catalog file, for example `sample-test/test.json`.
8. Increase the test `version` whenever changes should invalidate previously
   saved attempts.

Section names, counts, question counts, and transitions are always generated
from the selected `test.json`; none are hardcoded in JavaScript.

### Question types and scoring

`single-choice` uses radio buttons and requires exactly one correct option:

```json
{
  "type": "single-choice",
  "points": 1,
  "correctOptionIds": ["b"]
}
```

`multiple-choice` uses checkboxes and allows one or more correct options:

```json
{
  "type": "multiple-choice",
  "points": 2,
  "correctOptionIds": ["a", "c"]
}
```

Multiple-choice scoring uses exact set matching. The user receives the full
question points only when every correct option and no incorrect option is
selected. Missing or extra selections receive `0` points. Partial credit is
not implemented yet.

### Reading passages

A question may own a passage directly:

```json
{
  "id": "reading-041",
  "passage": {
    "title": "Christmas",
    "text": "First paragraph.\n\nSecond paragraph."
  },
  "prompt": "Santa Claus lives in the ___ Pole."
}
```

For one text shared by several questions, define it once on the section and
reference it with `passageId`:

```json
{
  "id": "reading",
  "title": "Reading",
  "passages": [
    {
      "id": "christmas",
      "title": "Christmas",
      "text": "First paragraph.\n\nSecond paragraph."
    }
  ],
  "questions": [
    {
      "id": "q41",
      "passageId": "christmas",
      "prompt": "Santa Claus lives in the ___ Pole."
    }
  ]
}
```

Passage IDs must be unique inside their section. A question-level `passage`
overrides `passageId` when both are present. Passage content is rendered as
plain text with preserved paragraphs, a bounded scroll area for long texts,
and the existing question watermark above it. The answer review uses the same
resolution rule in a compact reading card.

### Question tables

A question may contain one optional table:

```json
{
  "id": "question-1",
  "type": "single-choice",
  "prompt": "Who has the highest English score?",
  "table": {
    "title": "Student Scores",
    "headers": ["Name", "English", "Math"],
    "rows": [
      ["Ali", "85", "90"],
      ["Sara", "92", "88"]
    ]
  },
  "options": [
    { "id": "a", "text": "Ali" },
    { "id": "b", "text": "Sara" }
  ],
  "correctOptionIds": ["b"]
}
```

`table.title` and `table.headers` are optional. `table.rows` is required, and
each row must be an array of strings. Tables use real HTML table elements and
scroll inside their own container on narrow screens. They appear in the
runner, builder preview, and answer review. A question may use a passage,
media, and a table together.

## Locked encrypted tests

Locked tests keep questions, options, explanations, and correct answers out of
plain GitHub JSON. The local builder encrypts the complete normal test with
AES-256-GCM. Its key is derived from the access code with PBKDF2-SHA256, a
random 16-byte salt, and at least 150,000 iterations. A fresh random 12-byte IV
is generated for every export.

The published `test.locked.json` contains only public metadata and ciphertext:

```json
{
  "schemaVersion": 1,
  "id": "m005",
  "version": 1,
  "title": "M005",
  "description": "Закрытый тест",
  "language": "ru",
  "locked": true,
  "encryption": {
    "algorithm": "AES-GCM",
    "kdf": "PBKDF2-SHA256",
    "iterations": 150000,
    "salt": "base64...",
    "iv": "base64...",
    "ciphertext": "base64..."
  }
}
```

In the builder export panel, open **Закрыть тест кодом**, enter and confirm the
code, then download `test.locked.json` or the encrypted ZIP. Place the file at:

```text
docs/content/tests/<test-id>/test.locked.json
```

Add a locked catalog entry:

```json
{
  "id": "m005",
  "title": "M005",
  "description": "Закрытый тест",
  "file": "m005/test.locked.json",
  "language": "ru",
  "sectionCount": 1,
  "questionCount": 15,
  "published": true,
  "locked": true
}
```

The public app asks for the code on every page load, decrypts only in memory,
validates the plaintext with the normal schema validator, and then starts the
ordinary runner. The access code and decrypted test JSON are never written to
localStorage. Attempt answers and navigation progress may still be stored
under the normal versioned attempt key.

This is client-side encryption for static hosting, not perfect protection or a
one-time-code system. Anyone who knows the code can reuse it, and code strength
matters because the encrypted file is public. Media files included in a locked
ZIP remain unencrypted and publicly downloadable. Do not put sensitive media
there unless it is protected separately.

### Real one-time codes later

True one-time codes require a backend such as Supabase, Firebase, or a
Cloudflare Worker. Store only a code hash server-side, have the frontend submit
the code, atomically mark it used, and return short-lived permission or the
decryption key. GitHub Pages alone cannot mark a code as consumed.

## Add images and audio

Place media beside the test, normally in:

```text
docs/content/tests/<test-id>/media/
```

Reference it from `test.json` relative to that test file:

```json
{
  "media": {
    "image": {
      "src": "media/example.png",
      "alt": "A meaningful description of the image"
    },
    "audio": {
      "src": "media/example.mp3",
      "caption": "Listening prompt"
    }
  }
}
```

Media paths must be relative, cannot start with `/`, cannot contain a protocol,
and cannot traverse through `..`. Broken media displays a non-blocking message
and retry control while the question remains usable.

## Configure social links blocks

The catalog and individual tests can have separate promotional blocks.

Add a catalog-level block to `docs/content/tests/index.json` to display it
between the catalog hero and the test list:

```json
{
  "schemaVersion": 1,
  "socialBlock": {
    "enabled": true,
    "title": "Дополнительные бесплатные тесты в Telegram-канале",
    "links": [
      {
        "label": "Telegram-канал",
        "url": "https://example.com/telegram",
        "style": "telegram"
      },
      {
        "label": "WhatsApp",
        "url": "https://example.com/whatsapp",
        "style": "whatsapp"
      },
      {
        "label": "Instagram",
        "url": "https://www.instagram.com/esepte.online",
        "style": "instagram"
      }
    ]
  },
  "tests": []
}
```

Each `test.json` may contain its own test-level block:

```json
{
  "socialBlock": {
    "enabled": true,
    "title": "Дополнительные бесплатные тесты в Telegram-канале",
    "links": [
      {
        "label": "Telegram-канал",
        "url": "https://example.com/telegram",
        "style": "telegram"
      },
      {
        "label": "WhatsApp",
        "url": "https://example.com/whatsapp",
        "style": "whatsapp"
      }
    ]
  }
}
```

The catalog-level block appears only on `/docs/`. A test-level block appears
near the active test header and again on its results screen. Either block is
hidden when `socialBlock` is missing or when `enabled` is `false`.

Supported styles are `telegram`, `whatsapp`, `instagram`, `primary`, and
`secondary`. Instagram uses a pink-purple gradient. The `style` field is
optional and defaults to `secondary`; unknown styles also fall back to the
same default button instead of hiding the link or invalidating the test.
Social URLs must be complete `https://` or `http://` addresses. They open in a
new tab with `noopener noreferrer`; HTML from JSON is never rendered.
Titles, labels, and URLs are content data controlled by their JSON file and are
not translated by the interface language switcher.

The local builder includes fields for enabling the block, editing its title,
and adding, removing, or styling its test-level links. Its updated
`index.json` helper preserves the catalog-level `socialBlock` loaded from the
current public catalog.

## Configure the question watermark

A repeated watermark is enabled by default over the active question content.
Tests without a `watermark` field use:

```json
{
  "enabled": true,
  "text": "eSepte ONLINE",
  "opacity": 0.08,
  "size": "medium"
}
```

To customize it, add:

```json
{
  "watermark": {
    "enabled": true,
    "text": "eSepte ONLINE",
    "opacity": 0.08,
    "size": "medium"
  }
}
```

- `enabled` turns the watermark on or off. Use `{ "enabled": false }` to
  explicitly hide the global default.
- `text` is optional. The test title is used when it is empty or omitted.
- `opacity` is optional and must be between `0` and `1`; the default is `0.08`.
- `size` is optional and may be `small`, `medium`, or `large`; the default is
  `medium`.

The watermark repeats diagonally over the question prompt, answer options,
image, and audio area. It uses `pointer-events: none`, so radio buttons and
audio controls remain usable. It does not appear on the catalog, navigation
sidebar, or results review.

This is only a visual deterrent for screenshots, not copy protection. eSepte ONLINE
is a static frontend application: users can still inspect, copy, or modify test
data through browser tools and downloaded JSON.

The local builder includes enable, text, opacity, and size controls for the
watermark.

## GitHub Pages deployment

1. Push the repository to GitHub.
2. Open **Settings > Pages** in the repository.
3. Under **Build and deployment**, select **Deploy from a branch**.
4. Select the publishing branch, usually `main`, and choose `/docs`.
5. Save and wait for the Pages deployment to finish.

All application, catalog, test, and media references are relative. The same
files therefore work at both:

- `https://username.github.io/`
- `https://username.github.io/repository-name/`

Do not change content references to root-absolute paths such as
`/content/tests/index.json`.

## Attempts and resets

Active and submitted attempts are stored in browser `localStorage` with:

```text
test-platform:attempt:<test-id>:v<test-version>
```

Answers and navigation are saved immediately. Refreshing restores the exact
question and compatible answers. Submitted attempts restore their saved result
snapshot and remain immutable.

- **Reset current section** clears only answers in the active section.
- **Reset entire test** removes the current attempt and starts again.
- After submission, only **Reset entire test** is available.
- Attempts from older test versions are never merged. The app asks the user to
  discard incompatible saved attempts.
- If browser storage is blocked or later becomes unavailable, the runner stays
  usable in memory and warns that refresh recovery is unavailable.

## Current MVP

- Russian interface with a reusable localization dictionary
- Russian, Kazakh, and English interface switching
- Saved UI language without resetting the current attempt
- Static catalog and `?test=<test-id>` loading
- Dynamic sections and questions
- One-question-at-a-time runner
- Previous, Next, and direct question navigation
- Single-choice and multiple-choice answers
- Optional relative image and audio media
- Optional validated catalog-level and test-level social links blocks
- Repeated question-area watermark with a global default and per-test settings
- Versioned browser persistence and reset controls
- Submission warning for unanswered questions
- Weighted total and section scoring
- Correct, incorrect, and unanswered counts
- Detailed answer review with explanations
- Responsive keyboard-accessible interface
- User-facing loading, validation, file, media, and storage errors

JSON content is inserted through `textContent`; test content is not rendered as
raw HTML.

## Manual QA checklist

- [ ] Open `/docs/` and confirm the catalog loads.
- [ ] Confirm the eSepte ONLINE logo and name fit the header on desktop and
      mobile.
- [ ] Switch between Русский, Қазақша, and English in the catalog.
- [ ] Open `/docs/?test=sample-test` and confirm the sample test loads.
- [ ] Switch language during an active attempt and confirm the selected answer,
      current question, and answered progress remain unchanged.
- [ ] Answer single-choice questions with radio controls.
- [ ] Select and unselect several options in the sample multiple-choice
      question and navigate by keyboard.
- [ ] Refresh and confirm every selected checkbox is restored.
- [ ] Confirm exact multiple-choice selections receive full points, while
      missing or extra selections receive zero.
- [ ] Refresh and confirm answers and the current question are restored.
- [ ] Reset the current section and confirm other sections keep their answers.
- [ ] Reset the entire test and confirm all progress is removed.
- [ ] Submit with unanswered questions, cancel, and continue answering.
- [ ] Submit again and review totals, section scores, counts, and explanations.
- [ ] Refresh submitted results and confirm the saved result returns unchanged.
- [ ] Switch language on submitted results and confirm all result labels update.
- [ ] Confirm test titles, sections, questions, and explanations stay in the
      language supplied by `test.json`.
- [ ] Confirm the sample social block appears in the runner and results, its
      links open in a new tab, and a test without `socialBlock` still validates.
- [ ] Confirm the catalog social block appears above the test list, keeps its
      JSON title and labels when switching languages, and has no mobile overflow.
- [ ] Confirm the sample watermark repeats over prompt, options, image, and
      audio without blocking radio or audio controls.
- [ ] Confirm Previous/Next still work, a test without `watermark` displays the
      global default, and `{ "watermark": { "enabled": false } }` displays no
      overlay.
- [ ] Check the catalog, runner, and review at widths from 360px to 430px.
- [ ] Temporarily use a missing image or audio filename and confirm the
      non-blocking media error appears.
- [ ] Deploy from `/docs` and verify catalog, test, and media URLs under the
      GitHub Pages project path.
- [ ] Open `/tools/builder/`, create multiple sections and reorder questions.
- [ ] Add a shared section passage, link several questions to it, preview, and
      export/import the JSON again.
- [ ] Add a question-specific passage and confirm it overrides the selected
      shared passage.
- [ ] Import LaTeX with `\passage{Title}...\endpassage` and confirm following
      questions share the generated `passageId`.
- [ ] Import a long pre-question text without markers and review the automatic
      detection warning.
- [ ] Check a long passage at 360–430px, including internal scrolling,
      paragraph breaks, watermark coverage, and answer review.
- [ ] Export `test.locked.json` and confirm it contains no sections, questions,
      options, explanations, or correct answers.
- [ ] Add a locked catalog entry and confirm its lock badge and access screen.
- [ ] Confirm a wrong code fails generically and the correct code starts the
      normal runner.
- [ ] Refresh an unlocked locked test and confirm the code is requested again.
- [ ] Complete and submit a locked test, then verify results and reset behavior.
- [ ] Paste the documented LaTeX example into the builder and import it into a
      selected section.
- [ ] Confirm question numbers and red eSepte markers are removed, green
      options are correct, and multiple green options create multiple-choice.
- [ ] Import a question without options or a green answer and confirm the
      warning and normal validation errors appear.
- [ ] Switch a builder question between single-choice and multiple-choice,
      select several correct options, edit points, and validate the export.
- [ ] Refresh the builder and confirm the draft and selected media return.
- [ ] Import an existing `test.json` and confirm its dynamic structure appears.
- [ ] Export `test.json` and a ZIP containing all referenced local media.
- [ ] Download the catalog helpers and verify the generated relative file path.
- [ ] Place an exported package under `docs/content/tests/` and verify it in the
      public application before committing.

## Future expansion

The current builder remains deliberately local-only. A future online
administration stage may add authentication, server storage, collaborative
editing, test publishing, and media hosting without changing the static public
test format.
