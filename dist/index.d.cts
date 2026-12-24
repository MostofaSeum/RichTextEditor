import React from 'react';
export { richTextContentCss } from './contentStyles.cjs';

/** Where the editor keeps unsaved text. Every function works on one draft only. */
interface DraftStore {
    /** The saved draft, or null when there is none to offer. */
    load: () => string | null;
    save: (html: string) => void;
    clear: () => void;
}
interface RichTextEditorProps {
    /** HTML string value */
    value: string;
    /** Called with HTML string on every change */
    onChange: (html: string) => void;
    placeholder?: string;
    /** Minimum height of the editing area in px */
    minHeight?: number;
    className?: string;
    /**
     * Optional custom image uploader for S3, Cloudinary, Firebase, or custom backend.
     * Receives the File and should return the uploaded public image URL.
     * If omitted, images are automatically converted to Base64 data URLs.
     */
    onUploadImage?: (file: File) => Promise<string> | string;
    /**
     * callback; the caller should invoke the callback with the chosen image URL.
     */
    onInsertImageClick?: (callback: (url: string) => void) => void;
    /**
     * Optional handler to open a file picker externally.
     * Callback args: (url: string, fileName?: string)
     */
    onInsertFileClick?: (callback: (url: string, name?: string) => void) => void;
    /**
     * Toolbar layout. `full` (the default) shows every tool in wrapping rows.
     * `compact` is for phones: one row of the main tools that scrolls sideways, and a
     * More button that shows the rest. Tools a phone already has or cannot use well
     * (copy, cut, select all, fullscreen, WordArt, translate) are left out, and the
     * toolbar stays in view while the page scrolls.
     */
    toolbar?: 'full' | 'compact';
    /**
     * Where unsaved text is kept. By default it is one draft per browser, shared by every
     * editor on the site. Pass a store to give each document its own draft, or `null` to
     * keep none. Keep the same object between renders: another one means another document.
     */
    draftStore?: DraftStore | null;
}
declare function RichTextEditor({ value, onChange, placeholder, minHeight, className, onUploadImage, onInsertImageClick, onInsertFileClick: _onInsertFileClick, toolbar, draftStore, }: RichTextEditorProps): React.JSX.Element;

interface CodeOutput {
    /** The full single-file source exactly as written (HTML with inline <style> and <script>). */
    code: string;
    /** Markup only (all <style> and <script> blocks removed). */
    html: string;
    /** Concatenated contents of all inline <style> blocks. */
    css: string;
    /** Concatenated contents of all inline <script> blocks (scripts with `src` are excluded). */
    js: string;
    /** Ready-to-save output: styles, markup wrapped in `.blog-custom-content`, then scripts. */
    combinedHtml: string;
}
interface CodePenEditorProps {
    /** Initial single-file source: HTML with inline <style> and <script> tags. */
    initialCode?: string;
    /** @deprecated Use `initialCode`. Merged into the single file when `initialCode` is not set. */
    initialHtml?: string;
    /** @deprecated Use `initialCode`. Merged into the single file when `initialCode` is not set. */
    initialCss?: string;
    /** @deprecated Use `initialCode`. Merged into the single file when `initialCode` is not set. */
    initialJs?: string;
    onChange?: (output: CodeOutput) => void;
    className?: string;
    minHeight?: number;
    showPreview?: boolean;
    onUploadImage?: (file: File) => Promise<string> | string;
    onInsertImageClick?: (callback: (url: string) => void) => void;
    /** Toolbar layout of the Visual Editor tab: `full` (default) or `compact` for phones. See RichTextEditor. */
    toolbar?: 'full' | 'compact';
    /**
     * `true` (default): `<script>` tags work as before. `false`: for pages that never run
     * scripts. The hints and placeholder do not offer them, the Preview tab does not run them,
     * and `onChange` leaves them out of `js` and `combinedHtml`.
     */
    allowScripts?: boolean;
    /** Where the Visual Editor tab keeps unsaved text; `null` for nowhere. See RichTextEditor. */
    draftStore?: DraftStore | null;
}
declare function CodePenEditor(props: CodePenEditorProps): React.JSX.Element;

interface RichTextRendererProps {
    /** The HTML string (including <style> or <script> tags) to render */
    html: string;
    /** Optional custom container CSS classes */
    className?: string;
    /** Optional inline styles for the container */
    style?: React.CSSProperties;
    /** Whether to execute embedded <script> tags. Defaults to true. */
    executeScripts?: boolean;
}
/**
 * RichTextRenderer
 *
 * Safely renders rich text, custom HTML, embedded <style> CSS,
 * and executes embedded <script> tags so dynamic widgets work in blog posts.
 */
declare function RichTextRenderer({ html, className, style, executeScripts, }: RichTextRendererProps): React.JSX.Element;

export { type CodeOutput, CodePenEditor, type CodePenEditorProps, type DraftStore, RichTextEditor, type RichTextEditorProps, RichTextRenderer, type RichTextRendererProps };
