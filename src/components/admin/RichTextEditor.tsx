"use client";

import { useEffect, useRef } from "react";
import { Bold, Heading2, Heading3, Italic, Link2, List, ListOrdered, Pilcrow, Quote, Undo2 } from "lucide-react";

interface Tool {
  icon: typeof Bold;
  label: string;
  cmd: string;
  arg?: string;
}

const TOOLS: Tool[] = [
  { icon: Pilcrow, label: "Paragraph", cmd: "formatBlock", arg: "p" },
  { icon: Heading2, label: "Heading 2", cmd: "formatBlock", arg: "h2" },
  { icon: Heading3, label: "Heading 3", cmd: "formatBlock", arg: "h3" },
  { icon: Bold, label: "Bold", cmd: "bold" },
  { icon: Italic, label: "Italic", cmd: "italic" },
  { icon: List, label: "Bullet list", cmd: "insertUnorderedList" },
  { icon: ListOrdered, label: "Numbered list", cmd: "insertOrderedList" },
  { icon: Quote, label: "Quote", cmd: "formatBlock", arg: "blockquote" },
  { icon: Link2, label: "Link", cmd: "createLink" },
  { icon: Undo2, label: "Undo", cmd: "undo" },
];

/**
 * Lightweight WYSIWYG editor (no heavy dependency). Output is always re-sanitized on the
 * server with an allow-list before it is stored or rendered.
 */
export function RichTextEditor({ value, onChange, label }: { value: string; onChange: (html: string) => void; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) ref.current.innerHTML = value || "<p></p>";
    // Only on mount: afterwards the DOM is the source of truth.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function exec(cmd: string, arg?: string) {
    const el = ref.current;
    el?.focus();
    document.execCommand(cmd, false, arg);
    onChange(el?.innerHTML ?? "");
  }
  function runTool(t: Tool) {
    if (t.cmd === "createLink") {
      const url = prompt("Link URL (https://, mailto: or tel:)");
      if (url && /^(https?:|mailto:|tel:|\/)/.test(url)) exec("createLink", url);
      return;
    }
    exec(t.cmd, t.arg);
  }
  return (
    <div>
      <span className="label">{label}</span>
      <div className="overflow-hidden rounded-xl border border-line bg-white focus-within:border-brand">
        <div role="toolbar" aria-label="Formatting" className="flex flex-wrap gap-0.5 border-b border-line bg-surface p-1">
          {TOOLS.map((t) => (
            <button key={t.label} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => runTool(t)} title={t.label} aria-label={t.label} className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-white">
              <t.icon className="h-4 w-4" />
            </button>
          ))}
        </div>
        <div
          ref={ref}
          role="textbox"
          aria-multiline="true"
          aria-label={label}
          contentEditable
          suppressContentEditableWarning
          onInput={() => onChange(ref.current?.innerHTML ?? "")}
          className="prose-content min-h-[320px] p-4 focus:outline-none"
        />
      </div>
    </div>
  );
}
