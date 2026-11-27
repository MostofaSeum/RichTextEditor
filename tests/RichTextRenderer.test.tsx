import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { RichTextRenderer, richTextContentCss } from '../src';

describe('RichTextRenderer', () => {
    it('renders saved HTML inside the content wrapper', () => {
        const { container } = render(
            <RichTextRenderer html="<h2>Title</h2><p>Body</p>" className="extra" style={{ maxWidth: 600 }} />,
        );
        const root = container.firstElementChild as HTMLElement;
        expect(root).toHaveClass('rich-text-content', 'extra');
        expect(root.style.maxWidth).toBe('600px');
        expect(root.querySelector('h2')).toHaveTextContent('Title');
    });

    // Scripts inserted via innerHTML never run; only freshly created <script>
    // elements do. jsdom here does not execute scripts, so the test checks that
    // the renderer re-creates them (with attributes and code) only when asked.
    const html = '<div id="w"></div><script data-widget="counter" type="text/javascript">window.__x = 1;</script>';

    it('re-creates embedded scripts, keeping attributes and code, so they execute', () => {
        const createSpy = vi.spyOn(document, 'createElement');
        const { container } = render(<RichTextRenderer html={html} />);

        const created = createSpy.mock.results
            .filter((_, i) => createSpy.mock.calls[i][0] === 'script')
            .map((r) => r.value as HTMLScriptElement);
        expect(created).toHaveLength(1);

        const script = container.querySelector('script')!;
        expect(script).toBe(created[0]);
        expect(script).toHaveAttribute('data-widget', 'counter');
        expect(script).toHaveAttribute('type', 'text/javascript');
        expect(script.textContent).toBe('window.__x = 1;');
    });

    it('leaves scripts inert when executeScripts is false', () => {
        const createSpy = vi.spyOn(document, 'createElement');
        const { container } = render(<RichTextRenderer html={html} executeScripts={false} />);

        expect(createSpy.mock.calls.some(([tag]) => tag === 'script')).toBe(false);
        expect(container.querySelector('script')).toHaveTextContent('window.__x = 1;');
    });

    it('updates when the html prop changes', () => {
        const { container, rerender } = render(<RichTextRenderer html="<p>one</p>" />);
        rerender(<RichTextRenderer html="<p>two</p>" />);
        expect(container.firstElementChild!.innerHTML).toBe('<p>two</p>');
    });

    it('exports the shared content stylesheet as a string', () => {
        expect(typeof richTextContentCss).toBe('string');
        expect(richTextContentCss).toContain('.rich-text-content');
    });
});
