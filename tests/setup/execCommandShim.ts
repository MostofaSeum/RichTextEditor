/**
 * Minimal `document.execCommand` for jsdom.
 *
 * jsdom does not implement execCommand at all, and the editor delegates most
 * formatting to it. This shim implements the handful of commands the tests
 * exercise, with the same observable DOM result a browser produces, so the
 * tests can verify that the editor wires toolbar actions to the right command,
 * restores the selection first, and reports the new HTML through `onChange`.
 *
 * It is NOT a faithful reimplementation of browser editing. Commands it does
 * not know return `false`, as a browser does for an unsupported command.
 */

const BLOCK_TAGS = /^(P|DIV|H[1-6]|BLOCKQUOTE|PRE|LI)$/;

function editingHost(node: Node | null): HTMLElement | null {
    const el = node && (node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement);
    return (el?.closest('[contenteditable=""], [contenteditable="true"]') as HTMLElement | null) ?? null;
}

function activeRange(): { range: Range; host: HTMLElement } | null {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return null;
    const range = sel.getRangeAt(0);
    const host = editingHost(range.startContainer);
    return host ? { range, host } : null;
}

function placeCaretAfter(node: Node) {
    const sel = window.getSelection()!;
    const caret = document.createRange();
    caret.setStartAfter(node);
    caret.collapse(true);
    sel.removeAllRanges();
    sel.addRange(caret);
}

function wrapSelection(tag: string): boolean {
    const active = activeRange();
    if (!active || active.range.collapsed) return false;
    const wrapper = document.createElement(tag);
    wrapper.appendChild(active.range.extractContents());
    active.range.insertNode(wrapper);
    const sel = window.getSelection()!;
    const next = document.createRange();
    next.selectNodeContents(wrapper);
    sel.removeAllRanges();
    sel.addRange(next);
    return true;
}

function formatBlock(value: string): boolean {
    const active = activeRange();
    if (!active) return false;
    const tag = value.replace(/[<>]/g, '').toLowerCase();
    if (!/^(p|div|h[1-6]|blockquote|pre)$/.test(tag)) return false;

    let block: Node | null = active.range.startContainer;
    while (block && block !== active.host && !(block instanceof HTMLElement && BLOCK_TAGS.test(block.tagName))) {
        block = block.parentNode;
    }

    const replacement = document.createElement(tag);
    if (!block || block === active.host) {
        // Bare inline content directly inside the editing host: wrap all of it.
        while (active.host.firstChild) replacement.appendChild(active.host.firstChild);
        active.host.appendChild(replacement);
    } else {
        while (block.firstChild) replacement.appendChild(block.firstChild);
        (block as HTMLElement).replaceWith(replacement);
    }
    const sel = window.getSelection()!;
    const next = document.createRange();
    next.selectNodeContents(replacement);
    next.collapse(false);
    sel.removeAllRanges();
    sel.addRange(next);
    return true;
}

function insertNodes(nodes: Node[]): boolean {
    const active = activeRange();
    if (!active) return false;
    active.range.deleteContents();
    const fragment = document.createDocumentFragment();
    nodes.forEach((n) => fragment.appendChild(n));
    const last = fragment.lastChild;
    active.range.insertNode(fragment);
    if (last) placeCaretAfter(last);
    return true;
}

export function execCommandShim(command: string, _showUI?: boolean, value: string = ''): boolean {
    switch (command) {
        case 'bold':
            return wrapSelection('b');
        case 'italic':
            return wrapSelection('i');
        case 'underline':
            return wrapSelection('u');
        case 'formatBlock':
            return formatBlock(value);
        case 'insertText':
            return insertNodes([document.createTextNode(value)]);
        case 'insertHTML': {
            const template = document.createElement('template');
            template.innerHTML = value;
            return insertNodes(Array.from(template.content.childNodes));
        }
        case 'insertImage': {
            const img = document.createElement('img');
            img.src = value;
            return insertNodes([img]);
        }
        default:
            return false;
    }
}
