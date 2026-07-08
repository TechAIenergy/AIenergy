"use client";

import { useId, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { Bold, Italic, List, ListOrdered, Type, Underline } from "lucide-react";

import { prepareRichTextForEditor } from "@/lib/rich-text";

type RichTextEditorProps = {
  id?: string;
  name: string;
  defaultValue?: string | null;
};

export function RichTextEditor({ id, name, defaultValue }: RichTextEditorProps) {
  const generatedId = useId();
  const editorId = id || generatedId;
  const editorRef = useRef<HTMLDivElement>(null);
  const [html, setHtml] = useState(() => prepareRichTextForEditor(defaultValue));

  function syncHtml() {
    setHtml(editorRef.current?.innerHTML || "");
  }

  function runCommand(command: string, value?: string) {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    syncHtml();
  }

  function keepSelection(event: MouseEvent<HTMLElement>) {
    event.preventDefault();
    editorRef.current?.focus();
  }

  return (
    <div className="grid gap-3">
      <input name={name} type="hidden" value={html} readOnly />
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
        <label className="sr-only" htmlFor={`${editorId}-size`}>
          Font size
        </label>
        <div className="relative">
          <Type size={18} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <select
            className="field h-11 min-w-[132px] pl-10 pr-8 text-sm"
            id={`${editorId}-size`}
            defaultValue="3"
            onChange={(event) => runCommand("fontSize", event.target.value)}
          >
            <option value="2">Small</option>
            <option value="3">Body</option>
            <option value="4">Large</option>
            <option value="5">XL</option>
          </select>
        </div>
        <button
          className="button-secondary h-11 w-11 px-0"
          type="button"
          onMouseDown={keepSelection}
          onClick={() => runCommand("bold")}
          title="Bold"
        >
          <Bold size={18} aria-hidden />
        </button>
        <button className="button-secondary h-11 w-11 px-0" type="button" onMouseDown={keepSelection} onClick={() => runCommand("italic")} title="Italic">
          <Italic size={18} aria-hidden />
        </button>
        <button className="button-secondary h-11 w-11 px-0" type="button" onMouseDown={keepSelection} onClick={() => runCommand("underline")} title="Underline">
          <Underline size={18} aria-hidden />
        </button>
        <button
          className="button-secondary h-11 w-11 px-0"
          type="button"
          onMouseDown={keepSelection}
          onClick={() => runCommand("insertUnorderedList")}
          title="Bulleted list"
        >
          <List size={18} aria-hidden />
        </button>
        <button
          className="button-secondary h-11 w-11 px-0"
          type="button"
          onMouseDown={keepSelection}
          onClick={() => runCommand("insertOrderedList")}
          title="Numbered list"
        >
          <ListOrdered size={18} aria-hidden />
        </button>
      </div>
      <div
        ref={editorRef}
        id={editorId}
        contentEditable
        suppressContentEditableWarning
        className="rich-text-editor field min-h-40"
        onInput={syncHtml}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
