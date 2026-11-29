import { CONFIG } from '../game/config';
import { exportSave, importSave } from './file-save';
import type { SaveData } from '../game/state';
export const slots = {
  save: 'orbital-scrap/save/v2',
  legacy: 'orbital-scrap/save/v1',
  backup: 'orbital-scrap/save/v1/backup',
  migrationBackup: 'orbital-scrap/save/migration-backup',
  handled: 'orbital-scrap/save/v1/handled',
  remember: 'orbital-scrap/remember',
};
export function startupDecision(remember: boolean, hasSlot: boolean, hasLegacy: boolean) {
  if (remember && hasSlot) return 'continue';
  return hasLegacy ? 'legacy' : 'new';
}
function storedVersion(raw: string): number | null {
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object') return null;
    const row = value as { saveVersion?: unknown; data?: { version?: unknown }; version?: unknown };
    const version = row.saveVersion ?? row.data?.version ?? row.version;
    return typeof version === 'number' && Number.isFinite(version) ? version : null;
  } catch {
    return null;
  }
}
export function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
export interface WritableFile {
  createWritable(): Promise<{ write(text: string): Promise<void>; close(): Promise<void> }>;
}
export class SaveSession {
  private handle: WritableFile | null = null;
  private queue: Promise<void> = Promise.resolve();
  private revision = 0;
  dirty = false;
  remember: boolean = CONFIG.persistence.browserAutosave;
  constructor(
    private storage: Storage | null,
    private changed: () => void,
    private failed: () => void,
  ) {
    this.remember = this.read(slots.remember) === 'true';
  }
  read(key: string) {
    try {
      return this.storage?.getItem(key) ?? null;
    } catch {
      return null;
    }
  }
  private store(key: string, value: string) {
    if (!this.storage) throw new Error('storage');
    this.storage.setItem(key, value);
  }
  private backupBeforeMigration(data: SaveData) {
    const raw = this.read(slots.save);
    const version = raw ? storedVersion(raw) : null;
    if (raw && version !== null && version < data.version) this.store(slots.migrationBackup, raw);
  }
  get legacy() {
    return this.read(slots.handled) ? null : this.read(slots.legacy);
  }
  get saved() {
    const raw = this.read(slots.save);
    return raw ? importSave(raw) : null;
  }
  get startup() {
    return startupDecision(this.remember, !!this.read(slots.save), !!this.legacy);
  }
  handleLegacy() {
    const raw = this.legacy;
    if (raw) {
      this.store(slots.backup, raw);
      this.store(slots.handled, '1');
    }
  }
  setRemember(enabled: boolean, data: SaveData | null) {
    if (enabled && data) {
      this.backupBeforeMigration(data);
      this.store(slots.save, exportSave(data));
    }
    this.store(slots.remember, String(enabled));
    this.remember = enabled;
    this.changed();
  }
  detach() {
    this.handle = null;
    this.revision++;
    this.dirty = false;
    this.changed();
  }
  mark(data: SaveData) {
    this.revision++;
    this.dirty = true;
    this.changed();
    const text = exportSave(data);
    if (this.remember) {
      try {
        this.backupBeforeMigration(data);
        this.store(slots.save, text);
      } catch {
        this.remember = false;
        this.failed();
        this.changed();
      }
    }
    if (this.handle) void this.write(this.handle, text).catch(this.failed);
  }
  async write(handle: WritableFile, text: string) {
    this.handle = handle;
    const revision = this.revision;
    const job = this.queue.then(async () => {
      const file = await handle.createWritable();
      await file.write(text);
      await file.close();
    });
    this.queue = job.catch(() => {});
    await job;
    if (this.revision === revision && this.handle === handle) {
      this.dirty = false;
      this.changed();
    }
  }
  get file() {
    return this.handle;
  }
  downloaded() {
    this.dirty = false;
    this.changed();
  }
}
