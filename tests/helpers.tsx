import React, { useState } from 'react';
import { act, render } from '@testing-library/react';
import { vi } from 'vitest';
import { RichTextEditor, type RichTextEditorProps } from '../src';

type Extra = Partial<Omit<RichTextEditorProps, 'value' | 'onChange'>>;

/** Renders the editor the way consumers do: as a controlled component. */
export function renderEditor(initialValue = '', extra: Extra = {}) {
    const onChange = vi.fn<(html: string) => void>();

    function Controlled() {
        const [value, setValue] = useState(initialValue);
        return (
            <RichTextEditor
                {...extra}
                value={value}
                onChange={(html) => {
                    onChange(html);
                    setValue(html);
                }}
            />
        );
    }

    const utils = render(<Controlled />);
    const editor = utils.container.querySelector('[contenteditable]') as HTMLDivElement;
    return { ...utils, editor, onChange, lastHtml: () => onChange.mock.lastCall?.[0] ?? '' };
}

/** Selects `text` inside `root` (first occurrence), like a user dragging over it. */
export function selectText(root: HTMLElement, text: string) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        const node = walker.currentNode as Text;
        const index = node.data.indexOf(text);
        if (index >= 0) {
            const range = document.createRange();
            range.setStart(node, index);
            range.setEnd(node, index + text.length);
            const sel = window.getSelection()!;
            sel.removeAllRanges();
            sel.addRange(range);
            notifySelectionChange();
            return range;
        }
    }
    throw new Error(`Text "${text}" not found`);
}

/** Puts a collapsed caret at the end of `el`. */
export function placeCaretIn(el: Node) {
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    const sel = window.getSelection()!;
    sel.removeAllRanges();
    sel.addRange(range);
    notifySelectionChange();
}

/** Browsers fire `selectionchange` after the selection moves; jsdom does not. */
function notifySelectionChange() {
    act(() => {
        document.dispatchEvent(new Event('selectionchange'));
    });
}
