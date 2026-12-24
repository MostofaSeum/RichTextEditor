import { describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RichTextEditor } from '../src';
import { renderEditor, selectText, placeCaretIn } from './helpers';

describe('RichTextEditor: rendering and typing', () => {
    it('renders an editable area with the toolbar and placeholder', () => {
        const { editor } = renderEditor('', { placeholder: 'Write your story' });

        expect(editor).toBeInTheDocument();
        expect(editor).toHaveAttribute('contenteditable');
        expect(editor).toHaveAttribute('data-placeholder', 'Write your story');
        for (const title of ['Bold', 'Italic', 'Insert Table', 'Import MS Word (.docx) File']) {
            expect(screen.getByTitle(title)).toBeInTheDocument();
        }
    });

    it('shows the initial HTML value', () => {
        const { editor } = renderEditor('<p>Existing <strong>content</strong></p>');
        expect(editor.innerHTML).toBe('<p>Existing <strong>content</strong></p>');
    });

    it('accepts typed text and reports it through onChange', async () => {
        const user = userEvent.setup();
        const { editor, onChange, lastHtml } = renderEditor();

        await user.click(editor);
        await user.keyboard('Hello world');

        expect(editor).toHaveTextContent('Hello world');
        expect(onChange).toHaveBeenCalled();
        expect(lastHtml()).toContain('Hello world');
    });

    it('updates the word count and statistics panel as text is typed', async () => {
        const user = userEvent.setup();
        const { editor } = renderEditor();

        await user.click(editor);
        await user.keyboard('one two three');

        const statsButton = screen.getByRole('button', { name: /Detail Statistics \(3 words\)/ });
        await user.click(statsButton);
        expect(screen.getByText('Document Statistics', { exact: false })).toBeInTheDocument();
        expect(screen.getByText('Characters (no spaces)').nextElementSibling).toHaveTextContent('11');
        expect(screen.getByText('Characters (with spaces)').nextElementSibling).toHaveTextContent('13');
    });

    it('draws the statistics popup on the page body, fixed, and closes it with Escape', async () => {
        const user = userEvent.setup();
        renderEditor('<p>one</p>');
        await user.click(screen.getByRole('button', { name: /Detail Statistics/ }));
        const popup = screen.getByRole('dialog', { name: 'Document Statistics' });
        expect(popup.parentElement).toBe(document.body);
        expect(popup.style.position).toBe('fixed');
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('dialog', { name: 'Document Statistics' })).not.toBeInTheDocument();
    });

    it('counts words in the initial value before any typing', () => {
        renderEditor('<p>alpha beta gamma delta</p>');
        expect(screen.getByRole('button', { name: 'Detail Statistics (4 words)' })).toBeInTheDocument();
    });

    it('uses the singular "word" for a single word', () => {
        renderEditor('<p>solo</p>');
        expect(screen.getByRole('button', { name: 'Detail Statistics (1 word)' })).toBeInTheDocument();
    });

    it('refreshes character counts in the open panel while typing inside a word', async () => {
        const user = userEvent.setup();
        const { editor } = renderEditor();

        await user.click(editor);
        await user.keyboard('ab');
        await user.click(screen.getByRole('button', { name: /Detail Statistics/ }));
        expect(screen.getByText('Characters (no spaces)').nextElementSibling).toHaveTextContent('2');

        await user.click(editor);
        await user.keyboard('c');
        expect(screen.getByText('Characters (no spaces)').nextElementSibling).toHaveTextContent('3');
    });

    it('updates the word count when the parent passes a new value', () => {
        function Parent() {
            const [value, setValue] = useState('<p>one</p>');
            return (
                <>
                    <button onClick={() => setValue('<p>now there are four</p>')}>swap</button>
                    <RichTextEditor value={value} onChange={setValue} />
                </>
            );
        }
        render(<Parent />);
        expect(screen.getByRole('button', { name: 'Detail Statistics (1 word)' })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'swap' }));
        expect(screen.getByRole('button', { name: 'Detail Statistics (4 words)' })).toBeInTheDocument();
    });

    it('replaces its content when the parent passes a new value', () => {
        function Parent() {
            const [value, setValue] = useState('<p>first</p>');
            return (
                <>
                    <button onClick={() => setValue('<p>loaded from server</p>')}>load</button>
                    <RichTextEditor value={value} onChange={setValue} />
                </>
            );
        }
        const { container } = render(<Parent />);
        const editor = container.querySelector('[contenteditable]')!;
        expect(editor.innerHTML).toBe('<p>first</p>');

        fireEvent.click(screen.getByRole('button', { name: 'load' }));

        expect(editor.innerHTML).toBe('<p>loaded from server</p>');
    });
});

describe('RichTextEditor: inline formatting toolbar', () => {
    it('Bold wraps the selected text in <b> and emits the new HTML', () => {
        const { editor, lastHtml } = renderEditor('<p>Hello world</p>');
        selectText(editor, 'world');

        fireEvent.mouseDown(screen.getByTitle('Bold'));

        expect(document.execCommand).toHaveBeenCalledWith('bold', false, '');
        expect(editor.innerHTML).toBe('<p>Hello <b>world</b></p>');
        expect(lastHtml()).toBe('<p>Hello <b>world</b></p>');
    });

    it('Italic wraps the selected text in <i>', () => {
        const { editor, lastHtml } = renderEditor('<p>Make this slanted</p>');
        selectText(editor, 'slanted');

        fireEvent.mouseDown(screen.getByTitle('Italic'));

        expect(editor.querySelector('i')).toHaveTextContent('slanted');
        expect(lastHtml()).toBe('<p>Make this <i>slanted</i></p>');
    });

    it('restores the saved selection before formatting, even after focus moved away', () => {
        const { editor, lastHtml } = renderEditor('<p>alpha beta</p>');
        selectText(editor, 'alpha');

        // Simulate the browser dropping the selection when a toolbar control takes focus.
        window.getSelection()!.removeAllRanges();

        fireEvent.mouseDown(screen.getByTitle('Bold'));

        expect(lastHtml()).toBe('<p><b>alpha</b> beta</p>');
    });

    it('combines bold and italic on the same selection', () => {
        const { editor } = renderEditor('<p>both styles</p>');
        selectText(editor, 'both');
        fireEvent.mouseDown(screen.getByTitle('Bold'));
        selectText(editor, 'both');
        fireEvent.mouseDown(screen.getByTitle('Italic'));

        const italic = editor.querySelector('b > i, i > b, b i');
        expect(italic).toHaveTextContent('both');
    });
});

describe('RichTextEditor: heading dropdown', () => {
    it('turns the current paragraph into the chosen heading', () => {
        const { editor, lastHtml } = renderEditor('<p>Chapter one</p>');
        placeCaretIn(editor.querySelector('p')!);

        fireEvent.mouseDown(screen.getByRole('button', { name: 'Paragraph' }));
        fireEvent.mouseDown(screen.getByRole('button', { name: 'Heading 2' }));

        expect(document.execCommand).toHaveBeenCalledWith('formatBlock', false, 'h2');
        expect(editor.innerHTML).toBe('<h2>Chapter one</h2>');
        expect(lastHtml()).toBe('<h2>Chapter one</h2>');
        // The dropdown label reflects the active block type and the menu closes.
        expect(screen.getByRole('button', { name: 'Heading 2' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Heading 6' })).not.toBeInTheDocument();
    });

    it('can turn a heading back into a paragraph', () => {
        const { editor } = renderEditor('<h1>Title</h1>');
        placeCaretIn(editor.querySelector('h1')!);

        // The menu names the block the caret is in.
        fireEvent.mouseDown(screen.getByRole('button', { name: 'Heading 1' }));
        fireEvent.mouseDown(screen.getByRole('button', { name: 'Paragraph' }));

        expect(editor.innerHTML).toBe('<p>Title</p>');
    });
});

describe('RichTextEditor: blockquote, lists and search', () => {
    it('Blockquote toggles a styled quote on and off', () => {
        const { editor } = renderEditor('<p>Wise words</p>');
        placeCaretIn(editor.querySelector('p')!);

        fireEvent.mouseDown(screen.getByTitle('Blockquote'));
        const quote = editor.querySelector('blockquote');
        expect(quote).toHaveTextContent('Wise words');
        expect(quote!.style.borderLeft).toContain('4px solid');

        placeCaretIn(quote!);
        fireEvent.mouseDown(screen.getByTitle('Blockquote'));
        expect(editor.querySelector('blockquote')).toBeNull();
        expect(editor).toHaveTextContent('Wise words');
    });

    it('Replace All substitutes every case-insensitive match', async () => {
        const user = userEvent.setup();
        const { editor, lastHtml } = renderEditor('<p>cat Cat dog cat</p>');

        fireEvent.mouseDown(screen.getByTitle('Search & Replace'));
        await user.type(screen.getByPlaceholderText('Find...'), 'cat');
        await user.type(screen.getByPlaceholderText('Replace with...'), 'fox');
        await user.click(screen.getByRole('button', { name: 'Replace All' }));

        expect(editor.innerHTML).toBe('<p>fox fox dog fox</p>');
        expect(lastHtml()).toBe('<p>fox fox dog fox</p>');
    });

    it('Replace All treats regex characters in the query literally', async () => {
        const user = userEvent.setup();
        const { editor } = renderEditor('<p>a.b axb</p>');

        fireEvent.mouseDown(screen.getByTitle('Search & Replace'));
        await user.type(screen.getByPlaceholderText('Find...'), 'a.b');
        await user.type(screen.getByPlaceholderText('Replace with...'), 'Z');
        await user.click(screen.getByRole('button', { name: 'Replace All' }));

        expect(editor.innerHTML).toBe('<p>Z axb</p>');
    });
});

describe('RichTextEditor: drafts', () => {
    it('offers to restore an unsaved draft and restores it on request', async () => {
        localStorage.setItem('storio_rte_draft', '<p>recovered draft</p>');
        const user = userEvent.setup();
        const { editor, lastHtml } = renderEditor('<p>current</p>');

        await user.click(screen.getByRole('button', { name: 'Restore Draft' }));

        expect(editor.innerHTML).toBe('<p>recovered draft</p>');
        expect(lastHtml()).toBe('<p>recovered draft</p>');
        expect(screen.queryByRole('button', { name: 'Restore Draft' })).not.toBeInTheDocument();
    });

    it('discarding a draft removes it from storage', async () => {
        localStorage.setItem('storio_rte_draft', '<p>old</p>');
        const user = userEvent.setup();
        renderEditor('<p>current</p>');

        await user.click(screen.getByRole('button', { name: 'Discard' }));

        expect(localStorage.getItem('storio_rte_draft')).toBeNull();
        expect(screen.queryByRole('button', { name: 'Restore Draft' })).not.toBeInTheDocument();
    });

    const memoryStore = (draft: string | null = null) => {
        const store = {
            draft,
            load: () => store.draft,
            save: (html: string) => { store.draft = html; },
            clear: () => { store.draft = null; },
        };
        return store;
    };
    const type = (editor: HTMLElement, html: string) => {
        editor.innerHTML = html;
        fireEvent.input(editor);
    };

    it('keeps drafts of different stores apart, and none with null', () => {
        vi.useFakeTimers();
        try {
            localStorage.setItem('storio_rte_draft', '<p>another page</p>');
            const [a, b] = [memoryStore(), memoryStore()];
            type(renderEditor('', { draftStore: a }).editor, '<p>A</p>');
            type(renderEditor('', { draftStore: b }).editor, '<p>B</p>');
            type(renderEditor('', { draftStore: null }).editor, '<p>C</p>');
            act(() => vi.advanceTimersByTime(5000));

            expect([a.draft, b.draft]).toEqual(['<p>A</p>', '<p>B</p>']);
            expect(localStorage.getItem('storio_rte_draft')).toBe('<p>another page</p>');
            expect(screen.queryByRole('button', { name: 'Restore Draft' })).not.toBeInTheDocument();
        } finally {
            vi.useRealTimers();
        }
    });

    it('restores the offered draft even after typing replaced the stored one', () => {
        vi.useFakeTimers();
        try {
            const store = memoryStore('<p>old work</p>');
            const { editor, lastHtml } = renderEditor('', { draftStore: store });
            type(editor, '<p>new</p>');
            act(() => vi.advanceTimersByTime(5000));
            expect(store.draft).toBe('<p>new</p>');

            fireEvent.click(screen.getByRole('button', { name: 'Restore Draft' }));
            expect(lastHtml()).toBe('<p>old work</p>');
        } finally {
            vi.useRealTimers();
        }
    });

    it('keeps text typed before Discard was clicked', () => {
        vi.useFakeTimers();
        try {
            const store = memoryStore('<p>old work</p>');
            const { editor } = renderEditor('', { draftStore: store });
            type(editor, '<p>new</p>');
            act(() => vi.advanceTimersByTime(5000));
            fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
            act(() => vi.advanceTimersByTime(5000));
            expect(store.draft).toBe('<p>new</p>');
        } finally {
            vi.useRealTimers();
        }
    });
});
