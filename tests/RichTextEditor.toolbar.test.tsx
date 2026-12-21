import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
import { renderEditor, selectText } from './helpers';

const PHONE_HIDDEN = ['Copy', 'Cut', 'Select All', 'Fullscreen'];

describe('RichTextEditor: toolbar layout', () => {
    it('full (default) shows every tool, as before', () => {
        renderEditor();
        for (const title of ['Bold', 'Strikethrough', 'Insert Table', ...PHONE_HIDDEN]) {
            expect(screen.getByTitle(title)).toBeInTheDocument();
        }
        expect(screen.queryByTitle('More tools')).not.toBeInTheDocument();
    });

    it('compact shows the main row, and the rest behind More', () => {
        renderEditor('', { toolbar: 'compact' });
        for (const title of ['Bold', 'Italic', 'Underline', 'Bullet List', 'Insert Link', 'Insert Image', 'Undo', 'Redo']) {
            expect(screen.getAllByTitle(title)).toHaveLength(1);
        }
        expect(screen.queryByTitle('Strikethrough')).not.toBeInTheDocument();

        fireEvent.click(screen.getByTitle('More tools'));
        expect(screen.getByTitle('Fewer tools')).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByTitle('Strikethrough')).toBeInTheDocument();
        // No tool shows twice, and phone-only leftovers stay out.
        expect(screen.getAllByTitle('Bold')).toHaveLength(1);
        for (const title of PHONE_HIDDEN) expect(screen.queryByTitle(title)).not.toBeInTheDocument();
    });

    describe('shows what is on at the cursor', () => {
        afterEach(() => { delete (document as { queryCommandState?: unknown }).queryCommandState; });
        it('lights up the formats of the selected text and names its heading', () => {
            // jsdom has no queryCommandState: say the selection is bold and in a list.
            Object.defineProperty(document, 'queryCommandState', { configurable: true, value: vi.fn((cmd: string) => cmd === 'bold' || cmd === 'insertUnorderedList') });
            const { editor } = renderEditor('<h2>Sports day</h2>', { toolbar: 'compact' });
            act(() => { selectText(editor, 'Sports'); document.dispatchEvent(new Event('selectionchange')); });
            expect(screen.getByTitle('Bold')).toHaveAttribute('aria-pressed', 'true');
            expect(screen.getByTitle('Bullet List')).toHaveAttribute('aria-pressed', 'true');
            expect(screen.getByTitle('Italic')).toHaveAttribute('aria-pressed', 'false');
            expect(screen.getByText('Heading 2')).toBeInTheDocument();
            // Buttons that are not toggles say nothing about being on.
            expect(screen.getByTitle('Undo')).not.toHaveAttribute('aria-pressed');
        });
    });
});
