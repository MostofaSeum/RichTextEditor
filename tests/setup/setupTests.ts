import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import { execCommandShim } from './execCommandShim';

// jsdom has no editing commands; see execCommandShim.ts for what is covered.
Object.defineProperty(document, 'execCommand', {
    configurable: true,
    writable: true,
    value: vi.fn(execCommandShim),
});

// jsdom moves the caret to the start of a contenteditable element whenever it is
// focused. Browsers keep an existing selection that is already inside the
// element, and the editor relies on that (it calls focus() before every command).
const nativeFocus = HTMLElement.prototype.focus;
HTMLElement.prototype.focus = function focus(this: HTMLElement, options?: FocusOptions) {
    const sel = window.getSelection();
    const kept =
        this.closest('[contenteditable]') && sel && sel.rangeCount > 0 && this.contains(sel.anchorNode)
            ? sel.getRangeAt(0).cloneRange()
            : null;
    nativeFocus.call(this, options);
    if (kept && sel) {
        sel.removeAllRanges();
        sel.addRange(kept);
    }
};

// jsdom does not implement `innerText` (it needs layout). The editor uses it for
// word and paragraph counts, so approximate it: text content, with line breaks
// around block-level elements and at <br>.
if (!('innerText' in HTMLElement.prototype)) {
    const BLOCK = /^(P|DIV|H[1-6]|LI|BLOCKQUOTE|PRE|TR|UL|OL|TABLE)$/;
    const collect = (node: Node): string => {
        if (node.nodeType === Node.TEXT_NODE) return (node as Text).data;
        if (node.nodeName === 'BR') return '\n';
        if (node.nodeName === 'STYLE' || node.nodeName === 'SCRIPT') return '';
        const inner = Array.from(node.childNodes).map(collect).join('');
        return BLOCK.test(node.nodeName) ? `\n${inner}\n` : inner;
    };
    Object.defineProperty(HTMLElement.prototype, 'innerText', {
        configurable: true,
        get(this: HTMLElement) {
            return Array.from(this.childNodes).map(collect).join('').replace(/\n{2,}/g, '\n').replace(/^\n|\n$/g, '');
        },
        set(this: HTMLElement, value: string) {
            this.textContent = value;
        },
    });
}

afterEach(() => {
    cleanup();
    localStorage.clear();
    document.body.innerHTML = '';
    window.getSelection()?.removeAllRanges();
    (document.execCommand as unknown as ReturnType<typeof vi.fn>).mockClear();
});
