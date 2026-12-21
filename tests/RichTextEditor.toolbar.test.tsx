import { describe, it, expect } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { renderEditor } from './helpers';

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
});
