import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { MutableRefObject, ReactNode } from 'react';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin';
import { ListPlugin } from '@lexical/react/LexicalListPlugin';
import { LinkPlugin } from '@lexical/react/LexicalLinkPlugin';
import { OnChangePlugin } from '@lexical/react/LexicalOnChangePlugin';
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $generateHtmlFromNodes, $generateNodesFromDOM } from '@lexical/html';
import {
  $createParagraphNode,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  FORMAT_ELEMENT_COMMAND,
  FORMAT_TEXT_COMMAND,
  INDENT_CONTENT_COMMAND,
  OUTDENT_CONTENT_COMMAND,
  REDO_COMMAND,
  UNDO_COMMAND,
} from 'lexical';
import type { ElementFormatType, ElementNode, TextFormatType } from 'lexical';
import {
  $isListNode,
  INSERT_ORDERED_LIST_COMMAND,
  INSERT_UNORDERED_LIST_COMMAND,
  ListItemNode,
  ListNode,
} from '@lexical/list';
import { $isLinkNode, LinkNode, TOGGLE_LINK_COMMAND } from '@lexical/link';
import { $createQuoteNode, QuoteNode } from '@lexical/rich-text';
import { $getSelectionStyleValueForProperty, $patchStyleText, $setBlocksType } from '@lexical/selection';
import {
  ArrowBendUpLeftIcon,
  ArrowBendUpRightIcon,
  TextAlignCenterIcon,
  TextAlignRightIcon,
  TextBIcon,
  QuotesIcon,
  TextItalicIcon,
  LinkIcon,
  ListBulletsIcon,
  ListNumbersIcon,
  PaintBrushIcon,
  TextStrikethroughIcon,
  TextUnderlineIcon,
  TextAlignLeftIcon,
  TextAlignJustifyIcon,
  TextIndentIcon,
  TextOutdentIcon,
} from '@phosphor-icons/react';

export interface ComposerHandle {
  /** Serialized HTML of the current content (for sending). */
  getHtml: () => string;
  /** Plain text of the current content (for rephrase). */
  getText: () => string;
  /** Whether the composer holds any text. */
  hasContent: () => boolean;
  /** Clears the editor (after a successful send). */
  clear: () => void;
  /** Focuses the editor (reply chip). */
  focus: () => void;
  /** Inserts AI-written HTML (replace when empty, append otherwise). */
  insertDraft: (html: string) => void;
  /** Replaces everything with this HTML (restoring a saved draft, forward body). */
  setHtml: (html: string) => void;
  /** Types text at the cursor (emoji). */
  insertText: (text: string) => void;
}

interface ComposerEditorProps {
  placeholder?: string;
  onContentChange?: (hasContent: boolean) => void;
  /** Fires on every change with the serialized HTML (draft autosave). */
  onHtmlChange?: (html: string) => void;
  /** Loaded once on mount. */
  initialHtml?: string;
  /** The formatting bar; the parent toggles it (Gmail's "Formatting options"). */
  showToolbar?: boolean;
}

// Semantic tags (strong/em/u/s/ul/ol/blockquote/a) render without classes,
// so sent mail keeps its formatting in any client. Colors/sizes serialize
// as inline styles via $patchStyleText — those survive too.
const theme = {
  paragraph: 'mb-2 last:mb-0',
  text: {
    bold: 'font-bold',
    italic: 'italic',
    underline: 'underline',
    strikethrough: 'line-through',
  },
  list: {
    ul: 'mb-2 list-disc pl-5',
    ol: 'mb-2 list-decimal pl-5',
    listitem: 'mb-1',
  },
  quote: 'mb-2 border-l-2 border-slate-300 dark:border-slate-600 pl-3 text-slate-600 dark:text-slate-300',
  link: 'text-brand-600 dark:text-brand-300 underline',
};

const FONT_SIZES = [
  { label: 'Small', value: '12px' },
  { label: 'Normal', value: '14px' },
  { label: 'Large', value: '20px' },
  { label: 'Huge', value: '28px' },
];

const FONT_FAMILIES = [
  { label: 'Sans Serif', value: '' },
  { label: 'Serif', value: 'Georgia, "Times New Roman", serif' },
  { label: 'Fixed width', value: '"Courier New", Courier, monospace' },
  { label: 'Wide', value: '"Arial Black", Gadget, sans-serif' },
  { label: 'Narrow', value: '"Arial Narrow", Arial, sans-serif' },
  { label: 'Garamond', value: 'Garamond, serif' },
  { label: 'Tahoma', value: 'Tahoma, Geneva, sans-serif' },
  { label: 'Trebuchet', value: '"Trebuchet MS", Helvetica, sans-serif' },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
];

const TEXT_COLORS = ['#111827', '#4b5563', '#9ca3af', '#ef4444', '#f97316', '#eab308', '#16a34a', '#2563eb', '#7c3aed', '#db2777'];
const HIGHLIGHT_COLORS = ['#fef08a', '#bbf7d0', '#bfdbfe', '#fecaca', '#e9d5ff', '#fed7aa', '#e5e7eb', '#111827'];
const TEXT_FORMATS: TextFormatType[] = ['bold', 'italic', 'underline', 'strikethrough'];

function ToolButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active ?? false}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`flex h-8 min-w-8 items-center justify-center rounded-lg px-1.5 text-slate-600 transition-colors duration-150 ease-[var(--ease-spring)] hover:bg-slate-200 active:scale-[0.98] dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-slate-300 ${
        active ? 'bg-slate-200 text-slate-900 dark:bg-slate-700 dark:text-slate-50' : ''
      }`}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span className="mx-1 h-5 w-px flex-shrink-0 bg-slate-200 dark:bg-slate-700" aria-hidden="true" />;
}

function ToolbarPlugin() {
  const [editor] = useLexicalComposerContext();
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);
  const [isStrike, setIsStrike] = useState(false);
  const [align, setAlign] = useState<string>('');
  const [listType, setListType] = useState<string>('');
  const [fontSize, setFontSize] = useState('14px');
  const [fontFamily, setFontFamily] = useState('');
  const [showColors, setShowColors] = useState(false);
  const [showHighlight, setShowHighlight] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');

  useEffect(() => {
    return editor.registerUpdateListener(({ editorState }) => {
      editorState.read(() => {
        const selection = $getSelection();
        if (!$isRangeSelection(selection)) return;
        setIsBold(selection.hasFormat('bold'));
        setIsItalic(selection.hasFormat('italic'));
        setIsUnderline(selection.hasFormat('underline'));
        setIsStrike(selection.hasFormat('strikethrough'));
        setFontSize($getSelectionStyleValueForProperty(selection, 'font-size', '14px'));
        setFontFamily($getSelectionStyleValueForProperty(selection, 'font-family', ''));
        let node = selection.anchor.getNode().getParent();
        let foundAlign = '';
        let foundList = '';
        while (node) {
          if ($isListNode(node)) {
            foundList = node.getListType();
          } else if (!foundAlign && typeof node.getFormat === 'function') {
            const fmt = String(node.getFormat());
            if (fmt === 'center' || fmt === 'right' || fmt === 'justify') foundAlign = fmt;
          }
          node = node.getParent();
        }
        setAlign(foundAlign);
        setListType(foundList);
      });
    });
  }, [editor]);

  const applyStyle = (prop: 'font-size' | 'font-family' | 'color' | 'background-color', value: string) => {
    editor.update(() => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) {
        $patchStyleText(selection, { [prop]: value });
      }
    });
  };

  const openLinkEditor = () => {
    editor.getEditorState().read(() => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) {
        const node = selection.anchor.getNode();
        const parent = node.getParent();
        setLinkUrl($isLinkNode(parent) ? parent.getURL() : '');
      }
    });
    setLinkOpen(true);
  };

  const applyLink = () => {
    const url = linkUrl.trim();
    editor.dispatchCommand(
      TOGGLE_LINK_COMMAND,
      url ? (/^https?:\/\//i.test(url) ? url : `https://${url}`) : null,
    );
    setLinkOpen(false);
    setLinkUrl('');
  };

  const applyQuote = () => {
    editor.update(() => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) {
        $setBlocksType(selection, () => $createQuoteNode());
      }
    });
  };

  const clearFormatting = () => {
    editor.update(() => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return;
      for (const f of TEXT_FORMATS) {
        if (selection.hasFormat(f)) selection.toggleFormat(f);
      }
      $patchStyleText(selection, { 'font-size': '', 'font-family': '', color: '', 'background-color': '' });
    });
  };

  const iconCls = 'h-[18px] w-[18px]';

  return (
    <div className="border-b border-slate-900/[0.08] bg-slate-50 px-2 py-1.5 dark:border-white/10 dark:bg-slate-800/60">
      <div className="flex flex-wrap items-center gap-0.5" role="toolbar" aria-label="Formatting options">
        <ToolButton label="Undo (⌘Z)" onClick={() => editor.dispatchCommand(UNDO_COMMAND, undefined)}>
          <ArrowBendUpLeftIcon weight="regular" className={iconCls} aria-hidden="true" />
        </ToolButton>
        <ToolButton label="Redo (⌘⇧Z)" onClick={() => editor.dispatchCommand(REDO_COMMAND, undefined)}>
          <ArrowBendUpRightIcon weight="regular" className={iconCls} aria-hidden="true" />
        </ToolButton>
        <Divider />
        <ToolButton label="Bold (⌘B)" active={isBold} onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'bold')}>
          <TextBIcon weight="regular" className={iconCls} aria-hidden="true" />
        </ToolButton>
        <ToolButton label="Italic (⌘I)" active={isItalic} onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'italic')}>
          <TextItalicIcon weight="regular" className={iconCls} aria-hidden="true" />
        </ToolButton>
        <ToolButton label="Underline (⌘U)" active={isUnderline} onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'underline')}>
          <TextUnderlineIcon weight="regular" className={iconCls} aria-hidden="true" />
        </ToolButton>
        <ToolButton label="Strikethrough" active={isStrike} onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'strikethrough')}>
          <TextStrikethroughIcon weight="regular" className={iconCls} aria-hidden="true" />
        </ToolButton>
        <select
          aria-label="Font"
          title="Font"
          value={FONT_FAMILIES.some((f) => f.value === fontFamily) ? fontFamily : ''}
          onChange={(e) => applyStyle('font-family', e.target.value)}
          className="h-8 max-w-[7rem] rounded-lg bg-transparent px-1 text-xs font-medium text-slate-600 transition-colors duration-150 ease-[var(--ease-spring)] hover:bg-slate-200 focus-visible:outline-none dark:hover:bg-slate-700 focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-slate-300"
        >
          {FONT_FAMILIES.map((f) => (
            <option key={f.label} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Font size"
          title="Font size"
          value={fontSize}
          onChange={(e) => applyStyle('font-size', e.target.value)}
          className="h-8 rounded-lg bg-transparent px-1 text-xs font-medium text-slate-600 transition-colors duration-150 ease-[var(--ease-spring)] hover:bg-slate-200 focus-visible:outline-none dark:hover:bg-slate-700 focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-slate-300"
        >
          {FONT_SIZES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <Divider />
        <ToolButton label="Text color" active={showColors} onClick={() => { setShowColors((v) => !v); setShowHighlight(false); }}>
          <span className="flex flex-col items-center leading-none" aria-hidden="true">
            <span className="text-sm font-medium">A</span>
            <span className="h-1 w-4 rounded-sm bg-red-500" />
          </span>
        </ToolButton>
        <ToolButton label="Highlight color" active={showHighlight} onClick={() => { setShowHighlight((v) => !v); setShowColors(false); }}>
          <PaintBrushIcon weight="regular" className={iconCls} aria-hidden="true" />
        </ToolButton>
        <Divider />
        <ToolButton label="Align left" active={align === ''} onClick={() => editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, 'left' as ElementFormatType)}>
          <TextAlignLeftIcon weight="regular" className={iconCls} aria-hidden="true" />
        </ToolButton>
        <ToolButton label="Align center" active={align === 'center'} onClick={() => editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, 'center' as ElementFormatType)}>
          <TextAlignCenterIcon weight="regular" className={iconCls} aria-hidden="true" />
        </ToolButton>
        <ToolButton label="Align right" active={align === 'right'} onClick={() => editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, 'right' as ElementFormatType)}>
          <TextAlignRightIcon weight="regular" className={iconCls} aria-hidden="true" />
        </ToolButton>
        <ToolButton label="Justify" active={align === 'justify'} onClick={() => editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, 'justify' as ElementFormatType)}>
          <TextAlignJustifyIcon weight="regular" className={iconCls} aria-hidden="true" />
        </ToolButton>
        <Divider />
        <ToolButton label="Bulleted list" active={listType === 'bullet'} onClick={() => editor.dispatchCommand(INSERT_UNORDERED_LIST_COMMAND, undefined)}>
          <ListBulletsIcon weight="regular" className={iconCls} aria-hidden="true" />
        </ToolButton>
        <ToolButton label="Numbered list" active={listType === 'number'} onClick={() => editor.dispatchCommand(INSERT_ORDERED_LIST_COMMAND, undefined)}>
          <ListNumbersIcon weight="regular" className={iconCls} aria-hidden="true" />
        </ToolButton>
        <ToolButton label="Decrease indent" onClick={() => editor.dispatchCommand(OUTDENT_CONTENT_COMMAND, undefined)}>
          <TextOutdentIcon weight="regular" className={iconCls} aria-hidden="true" />
        </ToolButton>
        <ToolButton label="Increase indent" onClick={() => editor.dispatchCommand(INDENT_CONTENT_COMMAND, undefined)}>
          <TextIndentIcon weight="regular" className={iconCls} aria-hidden="true" />
        </ToolButton>
        <ToolButton label="Quote" onClick={applyQuote}>
          <QuotesIcon weight="regular" className={iconCls} aria-hidden="true" />
        </ToolButton>
        <ToolButton label="Insert link" onClick={openLinkEditor}>
          <LinkIcon weight="regular" className={iconCls} aria-hidden="true" />
        </ToolButton>
        <ToolButton label="Clear formatting" onClick={clearFormatting}>
          <span className="px-0.5 text-xs font-medium" aria-hidden="true">
            Tx
          </span>
        </ToolButton>
      </div>

      {(showColors || showHighlight) && (
        <div className="flex flex-wrap items-center gap-1.5 px-1 pb-1 pt-2" role="group" aria-label={showColors ? 'Text colors' : 'Highlight colors'}>
          {(showColors ? TEXT_COLORS : HIGHLIGHT_COLORS).map((hex) => (
            <button
              key={hex}
              type="button"
              title={hex}
              aria-label={`${showColors ? 'Text' : 'Highlight'} color ${hex}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyStyle(showColors ? 'color' : 'background-color', hex)}
              style={{ backgroundColor: hex }}
              className="h-6 w-6 rounded-md ring-1 ring-inset ring-black/10 transition-colors duration-150 ease-[var(--ease-spring)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            />
          ))}
          <button
            type="button"
            title={showColors ? 'Automatic color' : 'No highlight'}
            aria-label={showColors ? 'Automatic text color' : 'Remove highlight'}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyStyle(showColors ? 'color' : 'background-color', '')}
            className="flex h-6 items-center rounded-md bg-slate-100 px-2 text-xs font-medium text-slate-600 transition-colors duration-150 ease-[var(--ease-spring)] hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:bg-slate-800 dark:text-slate-300"
          >
            {showColors ? 'Auto' : 'None'}
          </button>
        </div>
      )}

      {linkOpen && (
        <div className="flex items-center gap-2 px-1 pb-1 pt-2">
          <input
            autoFocus
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                applyLink();
              } else if (e.key === 'Escape') {
                setLinkOpen(false);
              }
            }}
            placeholder="Paste or type a link…"
            aria-label="Link URL"
            className="field !h-8 !rounded-lg !px-2 !text-xs"
          />
          <button
            type="button"
            onClick={applyLink}
            className="chip !py-2 bg-brand-600 !text-white hover:bg-brand-700"
          >
            Apply
          </button>
        </div>
      )}
    </div>
  );
}

function RefBridge({ apiRef }: { apiRef: MutableRefObject<ComposerHandle | null> }) {
  const [editor] = useLexicalComposerContext();
  useEffect(() => {
    apiRef.current = {
      getHtml: () => editor.getEditorState().read(() => $generateHtmlFromNodes(editor)),
      getText: () => editor.getEditorState().read(() => $getRoot().getTextContent()),
      hasContent: () =>
        editor.getEditorState().read(() => $getRoot().getTextContent().trim().length > 0),
      clear: () => editor.update(() => $getRoot().clear()),
      focus: () => editor.focus(),
      setHtml: (html: string) =>
        editor.update(() => {
          const root = $getRoot();
          root.clear();
          const nodes = $generateNodesFromDOM(editor, new DOMParser().parseFromString(html, 'text/html'));
          // Block nodes go straight in; runs of inline nodes share a paragraph.
          let para: ElementNode | null = null;
          for (const n of nodes) {
            if ($isElementNode(n) && !n.isInline()) {
              root.append(n);
              para = null;
            } else {
              if (!para) {
                para = $createParagraphNode();
                root.append(para);
              }
              para.append(n);
            }
          }
        }),
      insertText: (text: string) =>
        editor.update(() => {
          const selection = $getSelection();
          if ($isRangeSelection(selection)) selection.insertText(text);
        }),
      insertDraft: (html: string) =>
        editor.update(() => {
          const nodes = $generateNodesFromDOM(
            editor,
            new DOMParser().parseFromString(html, 'text/html'),
          );
          const root = $getRoot();
          if (root.getTextContent().trim().length === 0) {
            root.clear();
          } else {
            root.selectEnd();
          }
          const selection = $getSelection();
          if ($isRangeSelection(selection)) {
            selection.insertNodes(nodes);
          } else {
            const paragraph = $createParagraphNode();
            paragraph.append(...nodes);
            root.append(paragraph);
          }
        }),
    };
  }, [editor, apiRef]);
  return null;
}

// Loads initialHtml once, after the editor exists.
function InitialHtml({ html, apiRef }: { html?: string; apiRef: MutableRefObject<ComposerHandle | null> }) {
  const [editor] = useLexicalComposerContext();
  const done = useRef(false);
  useEffect(() => {
    if (!html || done.current) return;
    done.current = true;
    // RefBridge registers in its own effect; wait a tick for it.
    queueMicrotask(() => apiRef.current?.setHtml(html));
  }, [editor, html, apiRef]);
  return null;
}

const ComposerEditor = forwardRef<ComposerHandle, ComposerEditorProps>(function ComposerEditor(
  { placeholder = 'Write your reply…', onContentChange, onHtmlChange, initialHtml, showToolbar = true },
  ref,
) {
  const apiRef = useRef<ComposerHandle | null>(null);

  useImperativeHandle(ref, () => ({
    getHtml: () => apiRef.current?.getHtml() ?? '',
    getText: () => apiRef.current?.getText() ?? '',
    hasContent: () => apiRef.current?.hasContent() ?? false,
    clear: () => apiRef.current?.clear(),
    focus: () => apiRef.current?.focus(),
    insertDraft: (html: string) => apiRef.current?.insertDraft(html),
    setHtml: (html: string) => apiRef.current?.setHtml(html),
    insertText: (text: string) => apiRef.current?.insertText(text),
  }));

  return (
    <LexicalComposer
      initialConfig={{
        namespace: 'MailCompose',
        theme,
        nodes: [ListNode, ListItemNode, LinkNode, QuoteNode],
        // Indent serialises as padding on the block, which survives in sent mail.
        onError: (error: Error) => {
          console.error('Composer error:', error);
        },
      }}
    >
      <div className="overflow-hidden rounded-2xl bg-white transition-colors duration-150 ease-[var(--ease-spring)] ring-1 ring-slate-900/[0.08] focus-within:shadow-lift focus-within:ring-2 focus-within:ring-brand-500 dark:bg-slate-900 dark:ring-white/10">
        {showToolbar && <ToolbarPlugin />}
        <div className="relative px-4 py-3">
          <RichTextPlugin
            contentEditable={
              <ContentEditable
                aria-label={placeholder}
                // Capped height with its own scroll: long drafts scroll inside
                // the box instead of pushing the messages off-screen.
                className="max-h-[40vh] min-h-[120px] overflow-y-auto overscroll-contain text-sm text-slate-900 dark:text-slate-100 outline-none"
              />
            }
            placeholder={
              <div className="pointer-events-none absolute left-4 top-3 select-none text-sm text-slate-500 dark:text-slate-400">
                {placeholder}
              </div>
            }
            ErrorBoundary={LexicalErrorBoundary}
          />
          <HistoryPlugin />
          <ListPlugin />
          <LinkPlugin />
          <OnChangePlugin
            onChange={(editorState) => {
              const text = editorState.read(() => $getRoot().getTextContent());
              onContentChange?.(text.trim().length > 0);
              if (onHtmlChange) {
                // Read inside the editor's own state, not the live editor.
                onHtmlChange(apiRef.current?.getHtml() ?? '');
              }
            }}
          />
          <RefBridge apiRef={apiRef} />
          <InitialHtml html={initialHtml} apiRef={apiRef} />
        </div>
      </div>
    </LexicalComposer>
  );
});

export default ComposerEditor;
