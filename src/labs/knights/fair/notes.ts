import { el } from '../../../ui/dom';
import { entry, notesFor, type Book } from './book';
import { button } from './round';
import { EVENTS, FAIR, VERDICTS, type EventId } from './words';

/** All feedback stays in this page. The player chooses whether to copy it out. */
export function showNotes(book: Book, ids: EventId[], select: EventId | undefined, close: () => void): HTMLElement {
  const pane = el('section', { class: 'fg-notes' });
  const title = el('header', {}, button('‹ Back', close), el('h1', { text: FAIR.notes }));
  const rail = el('nav', { attrs: { 'aria-label': 'Pick an event' } });
  const editor = el('section', { class: 'fg-editor' });
  const text = el('textarea', { attrs: { readonly: '', 'aria-label': 'All results and verdicts' } });
  const copy = button(FAIR.copy, async () => {
    try {
      await navigator.clipboard.writeText(text.value);
      copy.textContent = FAIR.copied;
    } catch {
      text.focus(); text.select(); copy.textContent = FAIR.manual;
    }
  }, 'fg-gold');
  const update = (): void => {
    text.value = notesFor(book);
    copy.disabled = !text.value;
    copy.textContent = FAIR.copy;
  };
  function show(id: EventId): void {
    const note = entry(book, id);
    const votes = el('div', { class: 'fg-votes' }, ...VERDICTS.map((v) => {
      const b = button(v, () => {
        if (note.verdict === v) delete note.verdict;
        else note.verdict = v;
        sync(); update();
      });
      return b;
    }));
    const noteBox = el('textarea', { attrs: { maxlength: '500', 'aria-label': FAIR.question, placeholder: FAIR.placeholder } });
    noteBox.value = note.note;
    noteBox.oninput = () => { note.note = noteBox.value; update(); };
    const sync = (): void => {
      VERDICTS.forEach((v, i) => votes.children[i]!.setAttribute('aria-pressed', String(v === note.verdict)));
      ids.forEach((key, i) => {
        const b = rail.children[i]!;
        b.setAttribute('aria-pressed', String(key === id));
        b.querySelector('small')!.textContent = book[key]?.verdict ?? FAIR.tries(book[key]?.runs.length ?? 0);
      });
    };
    editor.replaceChildren(el('h2', { text: EVENTS[id].title }), votes, el('label', { text: FAIR.question }, noteBox),
      el('p', { text: FAIR.guide }), text);
    sync();
  }
  for (const id of ids) {
    const b = button(EVENTS[id].title, () => show(id));
    b.append(el('small')); rail.append(b);
  }
  title.append(copy);
  pane.append(title, rail, editor);
  update();
  show(select ?? ids[0]!);
  return pane;
}
