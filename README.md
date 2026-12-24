# @storio/rich-text-editor

[![CI](https://github.com/MostofaSeum/RichTextEditor/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/MostofaSeum/RichTextEditor/actions/workflows/ci.yml)
[![codecov](https://codecov.io/gh/MostofaSeum/RichTextEditor/branch/main/graph/badge.svg)](https://codecov.io/gh/MostofaSeum/RichTextEditor)

A plug-and-play, zero-config WYSIWYG rich text editor & code customizer library for **React** and **Next.js**.

Designed for production web apps, CMS platforms, and SaaS dashboards. It gives your team full Word-style visual editing, a single-file **Code** tab (HTML with inline CSS & JavaScript) with live preview, drag-and-drop image uploading with corner drag-to-resize, and matching reader components.

---

## Table of Contents
1. [Installation](#-installation)
   - [Updating to the Latest Version](#-updating-to-the-latest-version)
2. [Quick Start](#-quick-start)
   - [A. Visual Word-Style Editor (`<RichTextEditor />`)](#a-visual-word-style-editor-richtexteditor)
   - [B. Visual + Code Customizer (`<CodePenEditor />`)](#b-visual--code-customizer-codepeneditor)
   - [C. Public Blog Reader (`<RichTextRenderer />`)](#c-public-blog-reader-richtextrenderer)
   - [D. Styling Saved HTML Anywhere (`content.css` / `richTextContentCss`)](#d-styling-saved-html-anywhere-contentcss--richtextcontentcss)
3. [Image System (Upload, Drag-and-Drop, Paste & Resize)](#-image-system)
4. [Saving to Databases (Django, Node, Postgres, MongoDB, etc.)](#-saving-to-databases)
5. [Controlling Size, Spacing & Container Width](#-controlling-size-spacing--container-width)
6. [Props & API Reference](#-props--api-reference)
7. [Features Included](#-features-included)
8. [Development](#-development)

---

## 📦 Installation

Install directly into any React 18+ or Next.js app using the repository URL:

```bash
# Recommended: Install directly via GitHub repository
npm install github:MostofaSeum/RichTextEditor

# OR with yarn:
yarn add github:MostofaSeum/RichTextEditor

# OR with pnpm:
pnpm add github:MostofaSeum/RichTextEditor
```

### In `package.json`:
```json
{
  "dependencies": {
    "@storio/rich-text-editor": "github:MostofaSeum/RichTextEditor#main"
  }
}
```

### Peer Dependencies
Requires React 18 or 19:
```bash
npm install react react-dom
```
> **Note:** TailwindCSS is **not required** in consumer apps. All editor and toolbar styles are self-contained and pre-bundled in `@storio/rich-text-editor/styles.css`.

---

## 🔄 Updating to the Latest Version

Installing from GitHub locks your project to the exact commit you installed (recorded in `package-lock.json`). New releases are **not** applied automatically, so your app never changes unexpectedly. To update, re-run the install:

```bash
# npm
npm install github:MostofaSeum/RichTextEditor

# yarn
yarn upgrade @storio/rich-text-editor

# pnpm
pnpm update @storio/rich-text-editor
```

Then restart your dev server (and clear the Next.js cache with `rm -rf .next` if old styles still show).

### Installing a Specific Version
Every release is tagged. Pin a version by adding `#<tag>`:

```bash
npm install github:MostofaSeum/RichTextEditor#v1.5.0   # latest: draftStore, a separate draft for each document
npm install github:MostofaSeum/RichTextEditor#v1.4.0   # allowScripts={false} on CodePenEditor
npm install github:MostofaSeum/RichTextEditor#v1.3.2   # icons instead of emojis in the editor's controls
npm install github:MostofaSeum/RichTextEditor#v1.3.1   # toolbar shows the formats at the cursor
npm install github:MostofaSeum/RichTextEditor#v1.2.0   # Preview tab
npm install github:MostofaSeum/RichTextEditor#v1.1.0   # single Code tab, preview below the editor
npm install github:MostofaSeum/RichTextEditor#v1.0.0   # separate HTML / CSS / JS tabs
```

Check which version you have:
```bash
npm ls @storio/rich-text-editor
```

### Upgrading from v1.4.0 to v1.5.0
**No code changes are required.** Drafts work as before unless you pass a store.

New `draftStore` prop on `<RichTextEditor />` and `<CodePenEditor />`. By default, all editors on a site share one draft in the browser, so one document can be offered another's text. Pass a store to keep each document's draft apart, or `null` to keep none:

```tsx
const draftStore = useMemo(() => ({
  load: () => localStorage.getItem(`draft:post-${id}`),
  save: (html: string) => localStorage.setItem(`draft:post-${id}`, html),
  clear: () => localStorage.removeItem(`draft:post-${id}`),
}), [id]);

<RichTextEditor value={content} onChange={setContent} draftStore={draftStore} />
```

Clear the draft yourself after the document is saved. Keep the same object between renders, as `useMemo` does here.

**Restore Draft** now restores the draft it offered, even if you typed before clicking it.

### Upgrading from v1.3.2 to v1.4.0
**No code changes are required.** Scripts work as before unless you opt out.

New `allowScripts` prop on `<CodePenEditor />`. Set `allowScripts={false}` where the saved content is shown on a page that never runs scripts:
- The Code tab's hint and placeholder no longer mention `<script>`.
- The Preview tab does not run scripts, so it matches the page.
- `onChange` returns an empty `js`, and `combinedHtml` has no `<script>` tags.
- A script typed into the Code tab stays visible there, with the note **Scripts are removed when saved**.
- With no initial content, the demo has no script.

### Upgrading from v1.3.1 to v1.3.2
**No code changes are required.** The editor's own controls use icons instead of emojis: the image toolbar (Left, Center, Right, Full, Reset, delete), the Shapes and Templates menus, the close buttons, the draft banner and the sketch window. Template names no longer start with an emoji. What the editor inserts into the content is unchanged, including the symbol picker's Emojis tab.

### Upgrading from v1.3.0 to v1.3.1
**No code changes are required.** The toolbar now shows what is on at the cursor: Bold, Italic, Underline, Strikethrough, Superscript, Subscript and the two list buttons light up when the selected text has that format, and the heading menu names the block the cursor is in (Paragraph, Heading 1 and so on) instead of always saying Paragraph. Toggle buttons also say `aria-pressed` for screen readers.

### Upgrading from v1.2.0 to v1.3.0
**No code changes are required.** The editor looks and works as before unless you opt in.

- New `toolbar="compact"` prop on `<RichTextEditor />` and `<CodePenEditor />`, for phone screens: one row of the main tools (heading, bold, italic, underline, lists, link, image, undo, redo) that scrolls sideways, and a **More** button for the rest. Copy, cut, select all, fullscreen, WordArt and translate are left out, since a phone has its own or cannot use them well. The toolbar stays in view while the page scrolls.
- Image resize handles now use pointer events, so they can be dragged with a finger or pen as well as a mouse.

### Upgrading from v1.1.0 to v1.2.0
`<CodePenEditor />` now has three tabs: **Visual Editor**, **Code** and **Preview**. The live preview no longer appears below the editor. Open the **Preview** tab to see the rendered result in the editor's place.

**No code changes are required.** All props and the `onChange` output are unchanged. `showPreview={false}` now hides the Preview tab, and the preview height follows `minHeight`.

### Upgrading from v1.0.0 to v1.1.0
`<CodePenEditor />` now has two tabs, **Visual Editor** and **Code**, instead of separate HTML, CSS and JS tabs. In the Code tab, write one file with HTML plus inline `<style>` and `<script>` tags.

**No code changes are required.** Existing usage keeps working:

| v1.0.0 | v1.1.0 |
| :--- | :--- |
| `initialHtml`, `initialCss`, `initialJs` | Still work (deprecated) and are merged into one file. Prefer `initialCode`. |
| `onChange` → `{ html, css, js, combinedHtml }` | Same fields, plus `code` (the full single file). `html` / `css` / `js` are extracted from it. |
| Saving `combinedHtml` | Unchanged. Keep saving it and rendering with `<RichTextRenderer />`. |

Optional, the recommended new style:
```tsx
<CodePenEditor
  initialCode={`<style>
  .note { color: #4f46e5; }
</style>

<p class="note">Hello!</p>

<script>
  console.log('loaded');
</script>`}
  onChange={(data) => save(data.combinedHtml)}
/>
```

> **Note:** Edits made in the Visual tab keep your `<style>` and `<script>` blocks, but move them to the top and bottom of the file. The rendered result is the same.

---

## 🚀 Quick Start

Always import the bundled editor styles once in your component or root layout:
```tsx
import '@storio/rich-text-editor/styles.css';
```

---

### A. Visual Word-Style Editor (`<RichTextEditor />`)
For typical content writing with complete Word formatting, tables, document templates, shapes, and image resizing:

```tsx
'use client';

import { useState } from 'react';
import { RichTextEditor } from '@storio/rich-text-editor';
import '@storio/rich-text-editor/styles.css';

export function SimpleArticleEditor() {
  const [content, setContent] = useState('<p>Welcome to our new article!</p>');

  return (
    <div style={{ maxWidth: 900, margin: '2rem auto' }}>
      <RichTextEditor
        value={content}
        onChange={setContent}
        placeholder="Type something amazing..."
        minHeight={400}
      />
    </div>
  );
}
```

---

### B. Visual + Code Customizer (`<CodePenEditor />`)
For CMS or power users: a **Visual Editor** tab plus a single **Code** tab where HTML, inline `<style>` CSS and inline `<script>` JS live together in one file, plus a **Preview** tab that shows the rendered result in a sandboxed iframe, in place of the editor. Edits in the Visual tab only touch the markup; your `<style>` and `<script>` blocks are preserved.

```tsx
'use client';

import { useState } from 'react';
import { CodePenEditor, type CodeOutput } from '@storio/rich-text-editor';
import '@storio/rich-text-editor/styles.css';

export function AdvancedPostCustomizer() {
  const [postData, setPostData] = useState<CodeOutput | null>(null);

  const handleSave = async () => {
    if (!postData) return;

    // Send postData.combinedHtml directly to your database API
    await fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'New Custom Post',
        content: postData.combinedHtml, // <-- Contains HTML + <style> + <script>
      }),
    });
    alert('Post saved successfully!');
  };

  return (
    <div style={{ maxWidth: 1000, margin: '2rem auto' }}>
      <CodePenEditor
        onChange={setPostData}
        minHeight={450}
      />
      <button
        onClick={handleSave}
        style={{
          marginTop: '1rem',
          padding: '10px 20px',
          background: '#4f46e5',
          color: '#fff',
          border: 'none',
          borderRadius: 8,
          cursor: 'pointer',
          fontWeight: 'bold',
        }}
      >
        Save &amp; Publish Post
      </button>
    </div>
  );
}
```

---

### C. Public Blog Reader (`<RichTextRenderer />`)
Used on your public-facing article or blog post page to safely display the stored content. Automatically mounts the HTML, applies custom CSS styles, and executes interactive JavaScript:

```tsx
'use client';

import { RichTextRenderer } from '@storio/rich-text-editor';

export function BlogPostPage({ post }: { post: { title: string; content: string } }) {
  return (
    <article style={{ maxWidth: 800, margin: '2rem auto', padding: '0 1rem' }}>
      <h1>{post.title}</h1>
      <hr style={{ margin: '1.5rem 0', borderColor: '#e2e8f0' }} />
      
      {/* Renders the combined HTML, styles, and interactive scripts */}
      <RichTextRenderer html={post.content} />
    </article>
  );
}
```

---

### D. Styling Saved HTML Anywhere (`content.css` / `richTextContentCss`)
The editor bakes structural styling into the saved HTML, but elements like headings (H1–H6), blockquote borders, list bullets, and table outlines require CSS rules to override Tailwind preflight resets.

The library exports a dedicated lightweight stylesheet that formats these containers (`.rte-content`, `.rich-text-content`, `.rich-article-content`):

#### Option 1: Import the standalone CSS file
```tsx
import '@storio/rich-text-editor/content.css';
```
*(If you already import `@storio/rich-text-editor/styles.css`, these rules are already included)*

#### Option 2: Inject the CSS string (Scoped portals, iframes, or Next.js server components)
```tsx
// Imports only the lightweight CSS string (~5 KB) without bringing in editor code
import { richTextContentCss } from '@storio/rich-text-editor/content-styles';

export function ArticleBody({ html }: { html: string }) {
  return (
    <article className="rich-article-content">
      <style dangerouslySetInnerHTML={{ __html: richTextContentCss }} />
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </article>
  );
}
```

---

## 🖼️ Image System

The library provides a modern image pipeline with zero required setup:

1. **Toolbar Modal**: Clicking the Image icon opens a clean dialog:
   - **Upload from Computer**: Select file from local disk (`.png`, `.jpg`, `.webp`, `.gif`, `.svg`).
   - **Image URL**: Enter any external web image URL.
2. **Drag & Drop**: Drag any image file from your computer and drop it directly onto the editor.
3. **Paste from Clipboard (`Ctrl + V`)**: Copy or screenshot an image and paste it directly into the text.
4. **Corner Drag-to-Resize**:
   - Click any image inside the editor to reveal **4 corner handles** and an alignment toolbar (Left, Center, Right, Full width, Reset, Delete).
   - Drag any corner to scale the image while **preserving original aspect ratio**.

### Cloud Storage (AWS S3, Cloudinary, Firebase, or Custom Backend)
By default, images are converted to Base64 data URLs (zero server required). To store images on your cloud bucket instead, pass `onUploadImage`:

```tsx
<RichTextEditor
  value={content}
  onChange={setContent}
  onUploadImage={async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch('/api/upload', { method: 'POST', body: formData });
    const { url } = await res.json();
    return url; // Inserted into editor automatically!
  }}
/>
```

---

## 💾 Saving to Databases

The editor outputs standard text strings. It requires **no special database plugins** and works seamlessly with:
- **Django (Python)**: `content = models.TextField()`
- **Node.js / Express / NestJS**: `String` column
- **Postgres / MySQL / SQLite**: `TEXT` or `LONGTEXT` column
- **MongoDB / Supabase / Firebase**: String field

### Recommended Save Pattern:
When saving from `<CodePenEditor />`, use **`data.combinedHtml`**:
```ts
const payload = {
  title: title,
  content: data.combinedHtml, // Saves HTML, <style> CSS, and <script> JS together
};
```
When loading it back to display on the blog:
```tsx
<RichTextRenderer html={post.content} />
```

---

## 📐 Controlling Size, Spacing & Container Width

The editor and renderer are **100% fluid (`w-full`)** and adapt to whatever container they sit inside:

### In Dashboard Layouts (Beside a Sidebar)
Wrap the editor in any container. It will not overflow or break sidebar navigation:
```tsx
<div className="flex-1 max-w-5xl mx-auto p-6">
  <RichTextEditor value={content} onChange={setContent} minHeight={450} />
</div>
```

---

## ⚙️ Props & API Reference

### `<RichTextEditor />`
| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `value` | `string` | **Required** | Current HTML content string |
| `onChange` | `(html: string) => void` | **Required** | Triggered on every keystroke/formatting change |
| `placeholder` | `string` | `'Start typing here…'` | Faded placeholder when editor is empty |
| `minHeight` | `number` | `280` | Minimum height of text area in pixels |
| `className` | `string` | `''` | Extra CSS class for container |
| `onUploadImage` | `(file: File) => Promise<string> \| string` | `undefined` | Custom cloud uploader hook (S3, Cloudinary) |
| `onInsertImageClick` | `(callback: (url: string) => void) => void` | `undefined` | Custom modal picker override |
| `onInsertFileClick` | `(callback: (url: string, name?: string) => void) => void` | `undefined` | Custom attachment hook |
| `toolbar` | `'full' \| 'compact'` | `'full'` | `compact` for phones: main tools in one scrolling row, the rest behind **More**; stays in view while scrolling |
| `draftStore` | `DraftStore \| null` | one shared draft | Where unsaved text is kept: `{ load, save, clear }`, or `null` for nowhere |

### `<CodePenEditor />`
| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `initialCode` | `string` | demo snippet | Initial single-file source (HTML with inline `<style>` / `<script>`) |
| `initialHtml` / `initialCss` / `initialJs` | `string` | `undefined` | **Deprecated.** Merged into one file when `initialCode` is not set |
| `onChange` | `(output: CodeOutput) => void` | `undefined` | Emits `{ code, html, css, js, combinedHtml }` (`html`/`css`/`js` are extracted from `code`) |
| `minHeight` | `number` | `350` | Minimum height in pixels |
| `showPreview` | `boolean` | `true` | Show/hide the Preview tab (live sandboxed iframe) |
| `allowScripts` | `boolean` | `true` | `false` for pages that never run scripts: no `<script>` in the hints or placeholder, the Preview does not run them, and `onChange` leaves them out of `js` and `combinedHtml` |
| `toolbar` | `'full' \| 'compact'` | `'full'` | Toolbar layout of the Visual Editor tab; see `<RichTextEditor />` |
| `draftStore` | `DraftStore \| null` | one shared draft | Where the Visual Editor tab keeps unsaved text; see `<RichTextEditor />` |
| `onUploadImage` | `(file: File) => Promise<string> \| string` | `undefined` | Custom cloud uploader hook |

### `<RichTextRenderer />`
| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `html` | `string` | **Required** | Content string loaded from database |
| `executeScripts` | `boolean` | `true` | Executes embedded `<script>` tags for interactive widgets |
| `className` | `string` | `''` | Extra CSS classes for article container |
| `style` | `React.CSSProperties` | `undefined` | Inline styles for article container |

---

### Package Exports
| Export | Type | Description |
| :--- | :--- | :--- |
| `RichTextEditor` | Component | Word-style visual editor |
| `CodePenEditor` | Component | Visual + single-file Code tab (HTML/CSS/JS) with live preview |
| `RichTextRenderer` | Component | Renders saved HTML, CSS, and scripts |
| `richTextContentCss` | `string` | Content stylesheet for saved HTML (inject into `<style>`) |
| `@storio/rich-text-editor/content-styles` | Subpath | Lightweight export of `richTextContentCss` (no editor code) |
| `@storio/rich-text-editor/styles.css` | CSS file | Editor UI styles (import once) |
| `@storio/rich-text-editor/content.css` | CSS file | Standalone content styles (already bundled in `styles.css`) |

---

## ✨ Features Included

- **MS Word-Parity Typography**: Paragraphs, Headings (H1–H6), 7 font families, font sizes (8px–72px), line-height spacing.
- **Inline Styling**: Bold, Italic, Underline, Strikethrough, Superscript, Subscript.
- **Transformations**: UPPERCASE, lowercase, and Capitalize Each Word.
- **WordArt**: 6 3D text effect presets (Neon Blue, Gold Gloss, Retro 3D, Emerald Glow, Metallic Silver, Shadow Outline).
- **Color Controls**: Preset palettes + custom hex color picker for text and highlight backgrounds.
- **Tables**: Interactive 8x8 grid picker, dynamic add/remove rows and columns, cell background colors.
- **Lists & Indent**: Numbered lists, bullet lists, indent/outdent.
- **Shapes & Embellishments**: Pre-built SVGs and badges (Shields, Stars, Process badges, Directional arrows).
- **Drawing Pad**: Built-in canvas sketch pad for handwritten signatures and drawings.
- **MS Word (.docx) Import**: Native Word document importer via Mammoth.
- **Document Layout Templates**: 9 one-click layouts (newsletters, academic circulars, course syllabi, pricing tables, faculty showcases).
- **Voice Typing**: Built-in Web Speech API dictation.
- **Non-destructive Inline Translation**: Google Translate integration (English, Bengali, Arabic, Spanish, Hindi, French).
- **Utilities**: Search & Replace bar, Fullscreen mode (`⛶`), live word count and reading time statistics.

---

## 🛠️ Development

Requires Node.js 20 or 22 and npm.

```bash
npm install            # also builds dist/ through the "prepare" script
npm test               # run the test suite once
npm run test:watch     # re-run tests on file changes
npm run test:coverage  # run tests and write a coverage report to coverage/
npm run lint           # ESLint
npm run typecheck      # tsc --noEmit (source and tests)
npm run build          # build dist/ (content CSS, Tailwind CSS, JS + type declarations)
npm run test:ui        # manual playground (Vite dev server serving /test)
```

### How the tests work

- Tests live in [`tests/`](tests) and run with [Vitest](https://vitest.dev), [React Testing Library](https://testing-library.com/react) and jsdom.
- They cover typing, bold/italic/heading toolbar actions, table insertion and editing, layout templates, `.docx` import, voice typing, image upload/URL/drag-and-drop, the `CodePenEditor` code tab and live preview, and `RichTextRenderer`.
- jsdom has no editing engine. [`tests/setup/execCommandShim.ts`](tests/setup/execCommandShim.ts) implements the few `document.execCommand` commands the tests use (`bold`, `italic`, `underline`, `formatBlock`, `insertText`, `insertHTML`, `insertImage`). The setup file also keeps the selection when a `contenteditable` element is focused, as browsers do, and approximates `innerText`.
- The `.docx` test runs the real Mammoth converter on [`tests/fixtures/sample.docx`](tests/fixtures). Regenerate that file with `node tests/fixtures/make-docx-fixture.mjs`.
- The Web Speech API and file uploads are mocked in the tests.
- Coverage has a minimum threshold in [`vitest.config.ts`](vitest.config.ts). `npm run test:coverage` fails if coverage drops below it.

### Continuous integration

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every push and pull request to `main`, on Node 20 and 22. It runs lint, typecheck, tests with coverage, and the build. The Node 22 job uploads coverage to Codecov and keeps the HTML/LCOV report as a build artifact.

---

## 📄 License
MIT © Brainicon Technology
