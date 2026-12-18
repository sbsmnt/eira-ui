import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  markdownToHtml,
  type RichTextAction,
  RichTextEditor,
} from "@/components/ui/rich-text-editor";

describe("markdownToHtml", () => {
  it("formats words, and leaves marks inside words and code alone", () => {
    expect(markdownToHtml("**a** __b__ *c* _d_ ~~e~~ `*f*`")).toBe(
      "<p><strong>a</strong> <strong>b</strong> <em>c</em> <em>d</em> <s>e</s> <code>*f*</code></p>",
    );
    expect(markdownToHtml("*one **two** three*")).toBe(
      "<p><em>one <strong>two</strong> three</em></p>",
    );
    expect(markdownToHtml("2*3*4, snake_case_name, 2 * 3 * 4")).toBe(
      "<p>2*3*4, snake_case_name, 2 * 3 * 4</p>",
    );
    expect(markdownToHtml("\\*not this\\*")).toBe("<p>*not this*</p>");
  });

  it("builds headings, quotes, code, lines and paragraphs", () => {
    expect(
      markdownToHtml("# One\n### Three\n\nText\nmore\n> a\n> b\n\n---\n```js\nif (a < b) *x*\n```"),
    ).toBe(
      "<h1>One</h1><h3>Three</h3><p>Text<br>more</p><blockquote>a<br>b</blockquote><hr><pre>if (a &lt; b) *x*</pre>",
    );
  });

  it("builds lists, with lists inside them", () => {
    expect(markdownToHtml("- a\n  - b\n  - c\n- d\n\n1. e\n2. f")).toBe(
      "<ul><li>a<ul><li>b</li><li>c</li></ul></li><li>d</li></ul><ol><li>e</li><li>f</li></ol>",
    );
    expect(markdownToHtml("- a\n1. b")).toBe("<ul><li>a</li></ul><ol><li>b</li></ol>");
  });

  it("keeps HTML as text and refuses unsafe links", () => {
    expect(markdownToHtml('<img src=x onerror="y">')).toBe(
      "<p>&lt;img src=x onerror=&quot;y&quot;&gt;</p>",
    );
    expect(markdownToHtml("[a](javascript:alert)")).toBe("<p>[a](javascript:alert)</p>");
    expect(markdownToHtml('[a](https://b.example/"x)')).toBe(
      '<p><a href="https://b.example/%22x">a</a></p>',
    );
    expect(markdownToHtml("[a](/home)")).toBe("<p>[a](/home)</p>");
  });

  it("leaves out what isn't offered", () => {
    expect(markdownToHtml("# a\n- **b** *c*", ["bold"])).toBe(
      "<p># a<br>- <strong>b</strong> *c*</p>",
    );
  });
});

describe("Markdown in the editor", () => {
  const exec = vi.fn((..._args: unknown[]) => true);
  beforeEach(() => {
    exec.mockClear();
    Object.assign(document, { execCommand: exec });
  });
  afterEach(() => {
    Reflect.deleteProperty(document, "execCommand");
  });

  /** The editing commands sent, without the one that only sets things up. */
  const commands = () =>
    exec.mock.calls
      .filter(([name]) => name !== "defaultParagraphSeparator")
      .map(([name, , value]) => (value === undefined ? [name] : [name, value]));

  const setup = (html: string, props: { actions?: RichTextAction[]; markdown?: boolean } = {}) => {
    render(<RichTextEditor label="Post" defaultValue={html} {...props} />);
    const box = screen.getByRole("textbox");
    const last = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    let text: Node | null = null;
    for (let node = last.nextNode(); node; node = last.nextNode()) text = node;
    document.getSelection()?.collapse(text, text?.textContent?.length);
    return box;
  };
  /** As if the last character of the text had just been typed. */
  const typed = (html: string, data: string, props = {}) => {
    const box = setup(html, props);
    fireEvent(box, new InputEvent("input", { bubbles: true, inputType: "insertText", data }));
    return box;
  };

  it.each([
    ["# ", [["delete"], ["formatBlock", "h1"]]],
    ["### ", [["delete"], ["formatBlock", "h3"]]],
    ["> ", [["delete"], ["formatBlock", "blockquote"]]],
    ["- ", [["delete"], ["formatBlock", "div"], ["insertUnorderedList"]]],
    ["1. ", [["delete"], ["formatBlock", "div"], ["insertOrderedList"]]],
  ])("formats the line after %j", (mark, expected) => {
    typed(`<p>${mark}</p>`, " ");
    expect(commands()).toEqual(expected);
  });

  it.each([
    ["a **b**", "*", "<strong>b</strong>"],
    ["a *b*", "*", "<em>b</em>"],
    ["a ~~b~~", "~", "<s>b</s>"],
    ["a [b](c.example)", ")", '<a href="https://c.example/">b</a>'],
    ["a *b <strong>c</strong>*", "*", "<em>b <strong>c</strong></em>"],
    ["a `b`.", ".", "<code>b</code>."],
  ])("formats the words in %j", (html, data, expected) => {
    typed(`<p>${html}</p>`, data);
    expect(commands()).toEqual([["insertHTML", expected]]);
  });

  it.each([
    ["<p>a # </p>", " "],
    ["<ul><li>- </li></ul>", " "],
    ["<p>2*3*</p>", "*"],
    ["<p>a `b`</p>", "`"],
    ["<pre>*a*</pre>", "*"],
  ])("leaves %j as it is", (html, data) => {
    typed(html, data);
    expect(commands()).toEqual([]);
  });

  it("follows actions, and can be turned off", () => {
    typed("<p># </p>", " ", { actions: ["bold"] });
    expect(commands()).toEqual([]);
  });

  it("does nothing with markdown off", () => {
    const box = typed("<p>**a**</p>", "*", { markdown: false });
    fireEvent.paste(box, { clipboardData: { getData: () => "# a" } });
    expect(commands()).toEqual([["insertText", "# a"]]);
  });

  it("gives back what was typed on Backspace, once", () => {
    const box = typed("<p># </p>", " ");
    exec.mockClear();
    const key = createEvent.keyDown(box, { key: "Backspace" });
    fireEvent(box, key);
    expect(key.defaultPrevented).toBe(true);
    expect(commands()).toEqual([["undo"], ["undo"]]);
    exec.mockClear();
    fireEvent.keyDown(box, { key: "Backspace" });
    expect(commands()).toEqual([]);
  });

  it("starts code and draws a line on Enter", () => {
    fireEvent.keyDown(setup("<p>```js</p>"), { key: "Enter" });
    expect(commands()).toEqual([["delete"], ["formatBlock", "pre"]]);
  });

  it("formats pasted Markdown, unless Shift is held", () => {
    const box = setup("<p>a</p>");
    const paste = (text: string) =>
      fireEvent.paste(box, { clipboardData: { getData: () => text } });
    paste("# b");
    paste("**c**");
    paste("just words");
    fireEvent.keyDown(box, { key: "V", metaKey: true, shiftKey: true });
    paste("# b");
    expect(commands()).toEqual([
      ["insertHTML", "<h1>b</h1>"],
      ["insertHTML", "<strong>c</strong>"],
      ["insertText", "just words"],
      ["insertText", "# b"],
    ]);
  });
});
