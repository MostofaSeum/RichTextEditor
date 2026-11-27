import { describe, it, expect } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import { renderEditor, placeCaretIn } from './helpers';

/** Opens the 8x8 table picker and clicks the cell for `rows` x `cols`. */
function pickTable(rows: number, cols: number) {
    fireEvent.mouseDown(screen.getByTitle('Insert Table'));
    const grid = screen.getByText('Click to insert table').previousElementSibling as HTMLElement;
    const cell = grid.children[rows - 1].children[cols - 1];
    fireEvent.mouseEnter(cell);
    expect(screen.getByText(`${rows} × ${cols}`)).toBeInTheDocument();
    fireEvent.mouseDown(cell);
}

describe('RichTextEditor: table insertion', () => {
    it('inserts a table with a header row and the chosen size', () => {
        const { editor, lastHtml } = renderEditor('<p><br></p>');
        placeCaretIn(editor.querySelector('p')!);

        pickTable(3, 4);

        const table = editor.querySelector('table')!;
        expect(table).not.toBeNull();
        expect(table.querySelectorAll('thead tr')).toHaveLength(1);
        expect(table.querySelectorAll('thead th')).toHaveLength(4);
        expect(table.querySelectorAll('tbody tr')).toHaveLength(2);
        table.querySelectorAll('tbody tr').forEach((row) => {
            expect(row.querySelectorAll('td')).toHaveLength(4);
        });
        expect(lastHtml()).toContain('<table');
        // The picker closes after inserting.
        expect(screen.queryByText('Click to insert table')).not.toBeInTheDocument();
    });

    it('replaces an empty paragraph and leaves an editable paragraph after the table', () => {
        const { editor } = renderEditor('<p><br></p>');
        placeCaretIn(editor.querySelector('p')!);

        pickTable(2, 2);

        const children = Array.from(editor.children).map((el) => el.tagName);
        expect(children).toEqual(['TABLE', 'P']);
        // Caret lands in the trailing paragraph so the user can keep typing.
        const sel = window.getSelection()!;
        expect(editor.lastElementChild!.contains(sel.anchorNode)).toBe(true);
    });

    it('inserts after the paragraph holding the caret without splitting its text', () => {
        const { editor } = renderEditor('<p>Intro text</p><p>Closing</p>');
        placeCaretIn(editor.querySelector('p')!);

        pickTable(2, 3);

        const tags = Array.from(editor.children).map((el) => el.tagName);
        expect(tags).toEqual(['P', 'TABLE', 'P', 'P']);
        expect(editor.children[0]).toHaveTextContent('Intro text');
        expect(editor.children[3]).toHaveTextContent('Closing');
    });

    it('shows table tools when the caret is inside a cell and can add and delete rows', () => {
        const { editor } = renderEditor('<p><br></p>');
        placeCaretIn(editor.querySelector('p')!);
        pickTable(2, 2);

        placeCaretIn(editor.querySelector('tbody td')!);
        fireEvent.mouseDown(screen.getByText('Table Layout'));
        fireEvent.mouseDown(screen.getByRole('button', { name: 'Insert Row Below' }));
        expect(editor.querySelectorAll('tbody tr')).toHaveLength(2);

        placeCaretIn(editor.querySelector('tbody td')!);
        fireEvent.mouseDown(screen.getByText('Table Layout'));
        fireEvent.mouseDown(screen.getByRole('button', { name: 'Insert Column Right' }));
        expect(editor.querySelectorAll('thead th')).toHaveLength(3);

        placeCaretIn(editor.querySelector('tbody td')!);
        fireEvent.mouseDown(screen.getByText('Table Layout'));
        fireEvent.mouseDown(screen.getByRole('button', { name: 'Delete Table' }));
        expect(editor.querySelector('table')).toBeNull();
    });
});

describe('RichTextEditor: layout templates', () => {
    function openTemplates() {
        fireEvent.mouseDown(screen.getByRole('button', { name: /Templates/ }));
        return screen.getByText('Insert Document Layout').parentElement as HTMLElement;
    }

    it('lists every layout template', () => {
        renderEditor();
        const menu = openTemplates();
        const names = within(menu).getAllByRole('button').map((b) => b.textContent);
        expect(names).toHaveLength(9);
        expect(names).toContain('📰 Elegant School Newsletter Layout');
        expect(names).toContain('💳 Premium Fee Structure & Pricing Page');
    });

    it('applies the chosen template into the document and emits it', () => {
        const { editor, lastHtml } = renderEditor('<p><br></p>');
        placeCaretIn(editor.querySelector('p')!);

        const menu = openTemplates();
        fireEvent.mouseDown(within(menu).getByRole('button', { name: '📰 Elegant School Newsletter Layout' }));

        const heading = editor.querySelector('h1');
        expect(heading).toHaveTextContent('THE CAMPUS CHRONICLE');
        expect(editor.querySelectorAll('li')).toHaveLength(3);
        expect(lastHtml()).toContain('THE CAMPUS CHRONICLE');
        // The empty starting paragraph is replaced rather than left as a blank line.
        expect(editor.firstElementChild!.tagName).toBe('DIV');
        // Menu closes after choosing.
        expect(screen.queryByText('Insert Document Layout')).not.toBeInTheDocument();
    });

    it('keeps the block structure of the template intact (not flattened into the paragraph)', () => {
        const { editor } = renderEditor('<p>Before</p>');
        placeCaretIn(editor.querySelector('p')!);

        const menu = openTemplates();
        fireEvent.mouseDown(within(menu).getByRole('button', { name: /Bellows College/ }));

        const first = editor.children[0];
        expect(first.tagName).toBe('P');
        expect(first).toHaveTextContent(/^Before$/);
        const wrapper = editor.children[1];
        expect(wrapper).toHaveClass('word-imported-content');
        expect(wrapper.querySelector('table')).not.toBeNull();
        expect(wrapper.querySelectorAll('img')).toHaveLength(3);
    });

    it('applies a template into an empty editor with no caret', () => {
        const { editor, lastHtml } = renderEditor('');

        const menu = openTemplates();
        fireEvent.mouseDown(within(menu).getByRole('button', { name: /Faculty & Team Showcase/ }));

        expect(editor.children.length).toBeGreaterThan(0);
        expect(lastHtml()).not.toBe('');
        expect(editor.lastElementChild!.tagName).toBe('P');
    });
});

describe('RichTextEditor: shapes and code block', () => {
    it('inserts a shape as a block-level element, not as bare text', () => {
        const { editor } = renderEditor('<p>Flow:</p>');
        placeCaretIn(editor.querySelector('p')!);

        fireEvent.mouseDown(screen.getByRole('button', { name: /Shapes/ }));
        fireEvent.mouseDown(screen.getByRole('button', { name: /Process Block/ }));

        const shape = editor.children[1] as HTMLElement;
        expect(shape.tagName).toBe('DIV');
        expect(shape).toHaveTextContent('[Process]');
        expect(shape.style.resize).toBe('both');
    });

    it('inserts an empty code block', () => {
        const { editor } = renderEditor('<p><br></p>');
        placeCaretIn(editor.querySelector('p')!);

        fireEvent.mouseDown(screen.getByTitle('Code Block'));

        expect(editor.querySelector('pre > code')).not.toBeNull();
    });
});
