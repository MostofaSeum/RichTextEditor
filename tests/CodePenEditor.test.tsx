import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CodePenEditor, type CodeOutput } from '../src';
import { selectText } from './helpers';

/** Open the Preview tab and return its iframe. */
function preview() {
    fireEvent.click(screen.getByRole('button', { name: /^Preview$/ }));
    return screen.getByTitle('Live Combined Preview') as HTMLIFrameElement;
}
const srcDoc = () => preview().getAttribute('srcdoc') ?? '';

function openCodeTab() {
    fireEvent.click(screen.getByRole('button', { name: /^Code$/ }));
    return screen.getByRole('textbox') as HTMLTextAreaElement;
}

describe('CodePenEditor', () => {
    it('renders the initial single-file code into a sandboxed live preview', () => {
        const code = '<style>.x{color:red}</style>\n<p class="x">Hi</p>\n<script>window.y = 1;</script>';
        render(<CodePenEditor initialCode={code} />);

        const frame = preview();
        expect(frame).toHaveAttribute('sandbox', 'allow-scripts allow-modals');
        expect(srcDoc()).toContain('<!DOCTYPE html>');
        expect(srcDoc()).toContain('<body class="rich-text-content">');
        expect(srcDoc()).toContain(code);
        // The shared content stylesheet is embedded so the preview matches the public page.
        expect(srcDoc()).toContain('.rich-text-content');
    });

    it('shows only the markup (no style/script) in the visual editor', () => {
        const { container } = render(
            <CodePenEditor initialCode={'<style>p{}</style>\n<p>Visible</p>\n<script>alert(1)</script>'} />,
        );
        const editor = container.querySelector('[contenteditable]')!;
        expect(editor.innerHTML).toBe('<p>Visible</p>');
    });

    it('updates the preview and onChange output as HTML, CSS and JS are typed', () => {
        const onChange = vi.fn<(o: CodeOutput) => void>();
        render(<CodePenEditor initialCode="" onChange={onChange} />);
        const textarea = openCodeTab();

        const code =
            '<style>\n.card { color: teal; }\n</style>\n<div class="card">Hello</div>\n<script>\ndocument.title = "hi";\n</script>';
        fireEvent.change(textarea, { target: { value: code } });

        expect(srcDoc()).toContain('.card { color: teal; }');
        expect(srcDoc()).toContain('<div class="card">Hello</div>');
        expect(srcDoc()).toContain('document.title = "hi";');

        const out = onChange.mock.lastCall![0];
        expect(out.code).toBe(code);
        expect(out.html).toBe('<div class="card">Hello</div>');
        expect(out.css).toBe('.card { color: teal; }');
        expect(out.js).toBe('document.title = "hi";');
        expect(out.combinedHtml).toContain('<div class="blog-custom-content">\n<div class="card">Hello</div>\n</div>');
        // Inline scripts are wrapped in an IIFE so their variables do not leak.
        expect(out.combinedHtml).toMatch(/<script>\n\(function\(\) \{\n[\s\S]*document\.title = "hi";[\s\S]*\}\)\(\);\n<\/script>/);
    });

    it('reacts to keystrokes in the code tab', async () => {
        const user = userEvent.setup();
        render(<CodePenEditor initialCode="" />);
        const textarea = openCodeTab();

        await user.type(textarea, '<h3>Typed live</h3>');

        expect(srcDoc()).toContain('<h3>Typed live</h3>');
    });

    it('excludes external and non-JS scripts from js, and leaves them unwrapped', () => {
        const onChange = vi.fn<(o: CodeOutput) => void>();
        render(<CodePenEditor initialCode="" onChange={onChange} />);
        const textarea = openCodeTab();

        fireEvent.change(textarea, {
            target: {
                value:
                    '<p>x</p>\n<script src="https://cdn.example.com/lib.js"></script>\n<script type="application/json">{"a":1}</script>\n<script>run();</script>',
            },
        });

        const out = onChange.mock.lastCall![0];
        expect(out.js).not.toContain('cdn.example.com');
        expect(out.js).toContain('run();');
        expect(out.combinedHtml).toContain('<script src="https://cdn.example.com/lib.js"></script>');
        expect(out.combinedHtml).toContain('<script type="application/json">{"a":1}</script>');
        expect(out.combinedHtml).toContain('(function() {\nrun();\n})();');
    });

    it('keeps styles and scripts when the markup is edited visually', () => {
        const onChange = vi.fn<(o: CodeOutput) => void>();
        const { container } = render(
            <CodePenEditor initialCode={'<style>.a{}</style>\n<p>make bold</p>\n<script>go()</script>'} onChange={onChange} />,
        );
        const editor = container.querySelector('[contenteditable]') as HTMLElement;

        selectText(editor, 'bold');
        fireEvent.mouseDown(screen.getByTitle('Bold'));

        const out = onChange.mock.lastCall![0];
        expect(out.html).toBe('<p>make <b>bold</b></p>');
        expect(out.code).toBe('<style>.a{}</style>\n\n<p>make <b>bold</b></p>\n\n<script>go()</script>');
        expect(srcDoc()).toContain('<p>make <b>bold</b></p>');
    });

    it('builds the initial code from the deprecated html/css/js props', () => {
        render(<CodePenEditor initialHtml="<p>legacy</p>" initialCss="p{margin:0}" initialJs="init()" />);
        const textarea = openCodeTab();
        expect(textarea.value).toBe('<style>\np{margin:0}\n</style>\n\n<p>legacy</p>\n\n<script>\ninit()\n</script>');
    });

    it('shows the preview only in its own tab, in place of the editor', () => {
        const { container } = render(<CodePenEditor initialCode="<p>Tabbed</p>" />);
        expect(screen.queryByTitle('Live Combined Preview')).not.toBeInTheDocument();

        preview();
        expect(container.querySelector('[contenteditable]')).not.toBeInTheDocument();
        expect(screen.queryByRole('textbox')).not.toBeInTheDocument();

        openCodeTab();
        expect(screen.queryByTitle('Live Combined Preview')).not.toBeInTheDocument();
    });

    describe('allowScripts={false}', () => {
        const code = '<style>p{}</style>\n<p>Body</p>\n<script>window.y = 1;</script>';

        it('does not offer or run scripts, and says they are removed', () => {
            render(<CodePenEditor initialCode={code} allowScripts={false} />);
            const textarea = openCodeTab();
            expect(screen.getByText('HTML with inline <style>')).toBeInTheDocument();
            expect(textarea.placeholder).not.toContain('script');
            expect(screen.getByRole('status')).toHaveTextContent('Scripts are removed when saved.');
            expect(preview()).toHaveAttribute('sandbox', '');
        });

        it('leaves scripts out of js and combinedHtml', () => {
            const onChange = vi.fn<(o: CodeOutput) => void>();
            render(<CodePenEditor initialCode="" allowScripts={false} onChange={onChange} />);
            fireEvent.change(openCodeTab(), { target: { value: code } });

            const out = onChange.mock.lastCall![0];
            expect(out.js).toBe('');
            expect(out.combinedHtml).not.toContain('<script');
            expect(out.html).toBe('<p>Body</p>');
            expect(out.css).toBe('p{}');
            expect(out.code).toBe(code);
        });

        it('uses a demo without scripts', () => {
            render(<CodePenEditor allowScripts={false} />);
            expect(openCodeTab().value).not.toContain('<script');
        });
    });

    it('keeps scripts by default and shows no removal note', () => {
        render(<CodePenEditor initialCode={'<p>x</p><script>go()</script>'} />);
        openCodeTab();
        expect(screen.getByText('HTML with inline <style> and <script>')).toBeInTheDocument();
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });

    it('falls back to the demo code when nothing is provided, and can hide the preview', () => {
        const { rerender } = render(<CodePenEditor />);
        expect(srcDoc()).toContain('Welcome to My Custom Blog Section');

        rerender(<CodePenEditor showPreview={false} />);
        expect(screen.queryByTitle('Live Combined Preview')).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /^Preview$/ })).not.toBeInTheDocument();
    });
});
