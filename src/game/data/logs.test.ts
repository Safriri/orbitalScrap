import { describe, expect, it } from 'vitest';
import { SALVAGE_LOGS, unlockLog } from './logs';

describe('salvage archive', () => {
  it('contains twenty translated short records per world', () => {
    expect(SALVAGE_LOGS).toHaveLength(60);
    expect(new Set(SALVAGE_LOGS.map((log) => log.id)).size).toBe(60);
    for (const log of SALVAGE_LOGS) {
      expect(log.text.es.length).toBeLessThanOrEqual(480);
      expect(log.text.en.length).toBeLessThanOrEqual(480);
      expect(log.title.es.length).toBeGreaterThan(0);
      expect(log.title.en.length).toBeGreaterThan(0);
    }
  });
  it('unlocks a single unread log without duplicates', () => {
    const log = unlockLog('graveyard', [], () => 0.2);
    expect(log?.world).toBe('graveyard');
    expect(unlockLog('graveyard', SALVAGE_LOGS.filter((entry) => entry.world === 'graveyard').map((entry) => entry.id), () => 0)).toBeNull();
  });
});
