import { useEffect, useRef } from 'react';
import { Icon, PlusIcon, TrashIcon, INPUT_CLASS } from './AdminUi';
import { createLocalId } from '../../utils/localId';

const ArrowUp = () => (
  <Icon className="h-4 w-4">
    <path d="M12 19V5M6 11l6-6 6 6" />
  </Icon>
);
const ArrowDown = () => (
  <Icon className="h-4 w-4">
    <path d="M12 5v14M6 13l6 6 6-6" />
  </Icon>
);

const BTN =
  'flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent';

/**
 * Editable list of short texts.
 *  - items:    [{ id, text }]
 *  - onChange: (nextItems) => void
 * Enter adds a new line, pasting several lines creates several items.
 */
export default function StringListEditor({
  items,
  onChange,
  maxItems,
  maxLength,
  placeholder = '',
  addLabel = 'Ajouter',
  emptyText = 'Aucun élément pour le moment.',
  itemLabel = 'Élément',
  hint,
}) {
  const inputRefs = useRef(new Map());
  const pendingFocusRef = useRef(null);

  // Focus a newly added item (no state update here)
  useEffect(() => {
    if (pendingFocusRef.current) {
      inputRefs.current.get(pendingFocusRef.current)?.focus();
      pendingFocusRef.current = null;
    }
  }, [items]);

  const isFull = items.length >= maxItems;

  function setText(id, text) {
    onChange(items.map((item) => (item.id === id ? { ...item, text } : item)));
  }

  function insertAfter(index) {
    if (isFull) return;
    const item = { id: createLocalId(), text: '' };
    pendingFocusRef.current = item.id;
    const next = [...items];
    next.splice(index + 1, 0, item);
    onChange(next);
  }

  function remove(id) {
    onChange(items.filter((item) => item.id !== id));
  }

  function move(index, delta) {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  function handleKeyDown(event, index) {
    if (event.key !== 'Enter') return;
    event.preventDefault(); // otherwise Enter would submit the whole form
    if (items[index].text.trim() === '') return;
    insertAfter(index);
  }

  function handlePaste(event, index) {
    const raw = event.clipboardData.getData('text');
    if (!raw.includes('\n')) return; // single line: normal paste
    event.preventDefault();

    const lines = raw
      .split(/\r?\n/)
      .map((line) => line.replace(/^[\s*\-•·]+/, '').trim().slice(0, maxLength))
      .filter(Boolean);
    if (lines.length === 0) return;

    const current = items[index];
    const next = [...items];
    // The first pasted line fills the current row if it is empty, otherwise all lines go after it
    const replaceCurrent = current.text.trim() === '';
    const newItems = lines.map((text) => ({ id: createLocalId(), text }));
    next.splice(replaceCurrent ? index : index + 1, replaceCurrent ? 1 : 0, ...newItems);
    onChange(next.slice(0, maxItems));
  }

  return (
    <div className="space-y-3">
      {hint && <p className="text-xs text-slate-500">{hint}</p>}

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 px-4 py-5 text-center text-sm text-slate-500">
          {emptyText}
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map((item, index) => (
            <li key={item.id} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              <span className="hidden w-6 shrink-0 text-right text-xs font-semibold text-slate-400 sm:block">
                {index + 1}
              </span>
              <input
                ref={(node) => {
                  if (node) inputRefs.current.set(item.id, node);
                  else inputRefs.current.delete(item.id);
                }}
                type="text"
                value={item.text}
                maxLength={maxLength}
                placeholder={placeholder}
                aria-label={`${itemLabel} ${index + 1}`}
                onChange={(e) => setText(item.id, e.target.value)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                onPaste={(e) => handlePaste(e, index)}
                className={`${INPUT_CLASS} min-w-0 flex-1`}
              />
              <div className="flex shrink-0 items-center">
                <button type="button" onClick={() => move(index, -1)} disabled={index === 0} className={BTN} aria-label="Monter">
                  <ArrowUp />
                </button>
                <button
                  type="button"
                  onClick={() => move(index, 1)}
                  disabled={index === items.length - 1}
                  className={BTN}
                  aria-label="Descendre"
                >
                  <ArrowDown />
                </button>
                <button
                  type="button"
                  onClick={() => remove(item.id)}
                  className={`${BTN} hover:!bg-rose-50 hover:!text-rose-600`}
                  aria-label="Supprimer"
                >
                  <TrashIcon />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => insertAfter(items.length - 1)}
          disabled={isFull}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <PlusIcon />
          {addLabel}
        </button>
        <span className="text-xs text-slate-400">
          {items.length}/{maxItems}
        </span>
      </div>
    </div>
  );
}
