import { defaultSave, type SaveData } from '../game/state';
import { exportSave, importSave, encodeCode, decodeCode } from '../save/file-save';
import { SaveSession, browserStorage, type WritableFile } from '../save/session';
import { fileText as t } from './strings';

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
type Picker = (options: {
  suggestedName: string;
  types: { description: string; accept: Record<string, string[]> }[];
}) => Promise<WritableFile>;
function download(text: string, filename: string) {
  const link = document.createElement('a'),
    url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function setupSaves(
  current: () => SaveData,
  apply: (save: SaveData) => void,
  notify: (msg: string) => void,
  canReplace: () => boolean,
) {
  let previous: SaveData | null = null,
    active = false;
  const remember = el<HTMLInputElement>('remember-save');
  const sync = () => {
    el('dirty-mark').hidden = !session.dirty;
    remember.checked = session.remember;
    el('menu-continue').hidden = !active && session.startup !== 'continue';
    document
      .querySelectorAll<HTMLElement>('[data-file="undo"]')
      .forEach((b) => (b.hidden = !previous));
  };
  const session = new SaveSession(browserStorage(), sync, () => notify(t.writeError));
  function fail(error: unknown) {
    if (error instanceof DOMException && error.name === 'AbortError') return;
    notify(t.errors[error instanceof Error ? error.message : ''] ?? t.invalid);
  }
  async function saveFile() {
    const requested = current();
    const picker = (window as Window & { showSaveFilePicker?: Picker }).showSaveFilePicker;
    const filename = 'orbital-scrap-dia-lunar-' + (current().rounds + 1) + '.json';
    let file = session.file;
    if (!file && picker && window.self === window.top) {
      try {
        file = await picker.call(window, {
          suggestedName: filename,
          types: [{ description: t.json, accept: { 'application/json': ['.json'] } }],
        });
      } catch (err) {
        if (
          !(err instanceof DOMException) ||
          !['SecurityError', 'NotAllowedError', 'NotSupportedError'].includes(err.name)
        )
          throw err;
      }
    }
    if (current() !== requested) return;
    const text = exportSave(requested);
    if (file) await session.write(file, text);
    else {
      download(text, filename);
      session.downloaded();
    }
    notify(t.saved);
  }
  function replace(save: SaveData, undoable: boolean) {
    previous = undoable ? structuredClone(current()) : null;
    session.detach();
    active = true;
    apply(save);
    session.mark(save);
    sync();
  }
  function confirmLoad(text: string, fromFile = false) {
    if (!canReplace()) return false;
    const save = importSave(text);
    if (!window.confirm(t.preview(save.rounds + 1, save.coins))) return false;
    replace(save, true);
    if (fromFile) session.downloaded();
    return true;
  }
  el('menu-play').onclick = () => {
    if (
      !canReplace() ||
      ((active || session.startup === 'continue') && !window.confirm(t.newConfirm))
    )
      return;
    replace(defaultSave(), false);
  };
  el('menu-continue').onclick = () => {
    if (!canReplace()) return;
    try {
      if (!active) {
        const saved = session.saved;
        if (!saved) return;
        apply(saved);
        active = true;
      } else apply(current());
      sync();
    } catch (e) {
      fail(e);
    }
  };
  remember.onchange = () => {
    try {
      session.setRemember(remember.checked, active ? current() : null);
    } catch {
      notify(t.writeError);
      sync();
    }
  };
  const input = el<HTMLInputElement>('import-file');
  input.onchange = async () => {
    try {
      const file = input.files?.[0];
      if (file) confirmLoad(await file.text(), true);
    } catch (e) {
      fail(e);
    } finally {
      input.value = '';
    }
  };
  document.querySelectorAll<HTMLButtonElement>('[data-file]').forEach((button) => {
    button.onclick = async () => {
      try {
        switch (button.dataset.file) {
          case 'save':
            await saveFile();
            break;
          case 'load':
            if (canReplace()) input.click();
            break;
          case 'copy': {
            const code = encodeCode(exportSave(current()));
            try {
              await navigator.clipboard.writeText(code);
              notify(t.copied);
            } catch {
              window.prompt(t.copy, code);
            }
            break;
          }
          case 'paste': {
            const code = window.prompt(t.paste);
            if (code) confirmLoad(decodeCode(code));
            break;
          }
          case 'undo':
            if (previous && canReplace()) {
              const save = previous;
              replace(save, false);
            }
            break;
        }
      } catch (e) {
        fail(e);
      }
    };
  });
  const legacy = session.legacy;
  el('legacy-save').hidden = !legacy;
  for (const action of ['export', 'load', 'discard']) {
    el('legacy-' + action).onclick = () => {
      try {
        if (!legacy) return;
        if (action === 'load' && !confirmLoad(legacy)) return;
        if (action === 'export') download(legacy, 'orbital-scrap-v1.json');
        session.handleLegacy();
        el('legacy-save').hidden = true;
      } catch (e) {
        fail(e);
      }
    };
  }
  window.addEventListener('beforeunload', (e) => {
    if (session.dirty && !session.remember) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
  sync();
  return {
    mark: () => {
      if (active) session.mark(current());
    },
    reset: () => replace(defaultSave(), true),
  };
}
