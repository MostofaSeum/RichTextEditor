import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderEditor, placeCaretIn } from './helpers';

const fixture = (name: string) => fs.readFileSync(path.join(__dirname, 'fixtures', name));

function docxInput() {
    return screen.getByTitle('Import MS Word (.docx) File').querySelector('input[type="file"]') as HTMLInputElement;
}

// 1x1 transparent PNG.
const PNG_BYTES = Uint8Array.from(
    atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='),
    (c) => c.charCodeAt(0),
);
const pngFile = () => new File([PNG_BYTES], 'pixel.png', { type: 'image/png' });

describe('RichTextEditor: .docx import', () => {
    it('converts a Word document to HTML and inserts it into the editor', async () => {
        const user = userEvent.setup();
        const { editor, lastHtml } = renderEditor('<p><br></p>');
        placeCaretIn(editor.querySelector('p')!);

        const file = new File([fixture('sample.docx')], 'sample.docx', {
            type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        });
        await user.upload(docxInput(), file);

        // Real mammoth conversion of the fixture (heading style + bold run).
        await waitFor(() => expect(editor.querySelector('.word-imported-content h1')).not.toBeNull(), {
            timeout: 5000,
        });
        const imported = editor.querySelector('.word-imported-content')!;
        expect(imported.querySelector('h1')).toHaveTextContent('Quarterly Report');
        expect(imported.querySelector('p strong')).toHaveTextContent('twelve percent');
        expect(imported.querySelector('p')).toHaveTextContent('Revenue grew twelve percent this quarter.');
        expect(lastHtml()).toContain('<h1>Quarterly Report</h1>');
        // The input is cleared so the same file can be imported again.
        expect(docxInput().value).toBe('');
    });

    it('rejects files that are not .docx without touching the content', async () => {
        const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
        const user = userEvent.setup({ applyAccept: false });
        const { editor, onChange } = renderEditor('<p>keep me</p>');

        await user.upload(docxInput(), new File(['plain'], 'notes.txt', { type: 'text/plain' }));

        expect(alertSpy).toHaveBeenCalledWith('Please select a valid Microsoft Word (.docx) file.');
        expect(editor.innerHTML).toBe('<p>keep me</p>');
        expect(onChange).not.toHaveBeenCalled();
    });

    it('reports a corrupt .docx instead of inserting anything', async () => {
        const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
        const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        const user = userEvent.setup();
        const { editor } = renderEditor('<p>original</p>');

        await user.upload(docxInput(), new File(['this is not a zip'], 'broken.docx'));

        await waitFor(() => expect(alertSpy).toHaveBeenCalledWith(expect.stringContaining('Failed to parse Word document')));
        expect(errorSpy).toHaveBeenCalled();
        expect(editor.innerHTML).toBe('<p>original</p>');
    });
});

describe('RichTextEditor: voice typing (Web Speech API)', () => {
    afterEach(() => {
        delete (window as unknown as Record<string, unknown>).SpeechRecognition;
        delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    });

    it('tells the user when speech recognition is unsupported', () => {
        const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
        renderEditor();

        fireEvent.mouseDown(screen.getByTitle('Voice Typing (Speech-to-Text)'));

        expect(alertSpy).toHaveBeenCalledWith(expect.stringContaining('not supported'));
    });

    it('starts and stops recognition, and inserts final transcripts', () => {
        const instances: MockRecognition[] = [];
        class MockRecognition {
            continuous = false;
            interimResults = true;
            lang = '';
            onresult: (e: unknown) => void = () => {};
            onend: () => void = () => {};
            onerror: () => void = () => {};
            start = vi.fn();
            stop = vi.fn();
            constructor() {
                instances.push(this);
            }
        }
        (window as unknown as Record<string, unknown>).webkitSpeechRecognition = MockRecognition;

        const { editor, lastHtml } = renderEditor('<p>Note: </p>');
        const rec = instances.at(-1)!;
        expect(rec.continuous).toBe(true);
        expect(rec.lang).toBe('en-US');

        const mic = screen.getByTitle('Voice Typing (Speech-to-Text)');
        fireEvent.mouseDown(mic);
        expect(rec.start).toHaveBeenCalledTimes(1);

        placeCaretIn(editor.querySelector('p')!);
        act(() => {
            // An interim result must be ignored...
            rec.onresult({ results: [{ isFinal: false, 0: { transcript: 'draft words' } }] });
        });
        expect(editor).not.toHaveTextContent('draft words');

        act(() => {
            // ...and a final one inserted at the caret.
            rec.onresult({ results: [{ isFinal: true, 0: { transcript: 'buy milk' } }] });
        });
        expect(editor).toHaveTextContent('Note: buy milk');
        expect(lastHtml()).toContain('buy milk');

        // The parent re-rendered with the new value; the mic must still stop the
        // recognizer that is actually running (regression test).
        fireEvent.mouseDown(mic);
        expect(instances).toHaveLength(1);
        expect(rec.stop).toHaveBeenCalledTimes(1);
    });

    it('stops listening when the browser ends the session', () => {
        const instances: { start: () => void; onend: () => void }[] = [];
        class MockRecognition {
            onend: () => void = () => {};
            start = vi.fn();
            stop = vi.fn();
            constructor() {
                instances.push(this);
            }
        }
        (window as unknown as Record<string, unknown>).SpeechRecognition = MockRecognition;
        renderEditor();
        const mic = screen.getByTitle('Voice Typing (Speech-to-Text)');

        fireEvent.mouseDown(mic);
        expect(mic.className).toContain('bg-red-50');

        act(() => instances[0].onend());
        expect(mic.className).not.toContain('bg-red-50');
    });
});

describe('RichTextEditor: image insertion', () => {
    it('uploads through onUploadImage and inserts the returned URL', async () => {
        const onUploadImage = vi.fn().mockResolvedValue('https://cdn.example.com/pixel.png');
        const user = userEvent.setup();
        const { editor, lastHtml } = renderEditor('<p>Photo: </p>', { onUploadImage });
        placeCaretIn(editor.querySelector('p')!);

        fireEvent.mouseDown(screen.getByTitle('Insert Image'));
        const input = document.body.querySelector('input[type="file"][accept="image/*"]') as HTMLInputElement;
        const file = pngFile();
        await user.upload(input, file);

        await waitFor(() => expect(editor.querySelector('img')).not.toBeNull());
        expect(onUploadImage).toHaveBeenCalledWith(file);
        expect(editor.querySelector('p img')).toHaveAttribute('src', 'https://cdn.example.com/pixel.png');
        expect(lastHtml()).toContain('https://cdn.example.com/pixel.png');
        // Modal closes after inserting.
        expect(screen.queryByText('Click to choose image from device')).not.toBeInTheDocument();
    });

    it('falls back to a base64 data URL when no uploader is given', async () => {
        const user = userEvent.setup();
        const { editor } = renderEditor('<p><br></p>');
        placeCaretIn(editor.querySelector('p')!);

        fireEvent.mouseDown(screen.getByTitle('Insert Image'));
        const input = document.body.querySelector('input[type="file"][accept="image/*"]') as HTMLInputElement;
        await user.upload(input, pngFile());

        await waitFor(() => expect(editor.querySelector('img')).not.toBeNull());
        expect(editor.querySelector('img')!.getAttribute('src')).toMatch(/^data:image\/png;base64,iVBOR/);
    });

    it('inserts an image from a pasted URL', async () => {
        const user = userEvent.setup();
        const { editor } = renderEditor('<p><br></p>');
        placeCaretIn(editor.querySelector('p')!);

        fireEvent.mouseDown(screen.getByTitle('Insert Image'));
        await user.click(screen.getByRole('button', { name: /Image URL/ }));
        const insert = screen.getByRole('button', { name: 'Insert' });
        expect(insert).toBeDisabled();
        // Paste rather than type: each keystroke re-renders the whole editor.
        await user.click(screen.getByPlaceholderText('https://example.com/photo.jpg'));
        await user.paste('https://img.example.com/a.jpg');
        await user.click(insert);

        expect(editor.querySelector('img')).toHaveAttribute('src', 'https://img.example.com/a.jpg');
    });

    it('delegates to onInsertImageClick when provided', () => {
        const onInsertImageClick = vi.fn((cb: (url: string) => void) => cb('https://picker.example.com/x.png'));
        const { editor } = renderEditor('<p><br></p>', { onInsertImageClick });
        placeCaretIn(editor.querySelector('p')!);

        fireEvent.mouseDown(screen.getByTitle('Insert Image'));

        expect(onInsertImageClick).toHaveBeenCalledTimes(1);
        expect(screen.queryByText('Click to choose image from device')).not.toBeInTheDocument();
        expect(editor.querySelector('img')).toHaveAttribute('src', 'https://picker.example.com/x.png');
    });

    it('accepts an image dropped onto the editor and ignores non-images', async () => {
        const onUploadImage = vi.fn().mockResolvedValue('https://cdn.example.com/dropped.png');
        const { editor } = renderEditor('<p><br></p>', { onUploadImage });
        placeCaretIn(editor.querySelector('p')!);

        fireEvent.drop(editor, { dataTransfer: { files: [new File(['x'], 'a.txt', { type: 'text/plain' })] } });
        expect(onUploadImage).not.toHaveBeenCalled();

        const image = pngFile();
        fireEvent.drop(editor, { dataTransfer: { files: [image] } });
        await waitFor(() => expect(editor.querySelector('img')).toHaveAttribute('src', 'https://cdn.example.com/dropped.png'));
        expect(onUploadImage).toHaveBeenCalledWith(image);
    });
});
