import { describe, expect, it } from 'vitest';
import { defaultSave } from '../state';
import { advanceVisitor, baseStage, ensureCommissions, makeCommissions, progressCommissions, robotAdvice, robotLine } from './community';

describe('base community systems', () => {
  it('creates three deterministic contracts and refreshes on lunar days', () => {
    const save = defaultSave();
    expect(makeCommissions(4, save)).toEqual(makeCommissions(4, save));
    ensureCommissions(save, 1);
    expect(save.commissions.active).toHaveLength(3);
    const first = save.commissions.active[0]!;
    for (const commission of save.commissions.active) commission.objective = 'collect';
    first.objective = 'boss'; first.target = 1;
    expect(progressCommissions(save, 'boss')).toHaveLength(1);
    expect(save.commissions.trust[first.clientId]).toBe(1);
    const old = save.commissions.active[0]!.id;
    ensureCommissions(save, 4);
    expect(save.commissions.active[0]!.id).not.toBe(old);
  });
  it('caps visitors at one, counts down three days, and stages the station', () => {
    const save = defaultSave();
    for (let day = 1; day < 300 && !save.visitor; day += 1) advanceVisitor(save, day);
    expect(save.visitor?.daysLeft).toBe(3);
    const id = save.visitor?.id;
    expect(advanceVisitor(save, 301)).toBeNull();
    expect(save.visitor?.id).toBe(id);
    save.upgrades.damage = 25;
    expect(baseStage(save)).toBeGreaterThanOrEqual(2);
  });
  it('robot avoids repeating recent reactions and respects mute', () => {
    const save = defaultSave();
    const first = robotLine(save, 'purchase');
    const second = robotLine(save, 'purchase');
    expect(second).not.toBe(first);
    save.robot.silenced = true;
    expect(robotLine(save, 'boss')).toBeNull();
  });
  it('limita los consejos a intervalos de tres expediciones y respeta el ajuste', () => {
    const save = defaultSave();
    expect(robotAdvice(save)).toContain('crítico');
    save.rounds = 2;
    expect(robotAdvice(save)).toBeNull();
    save.rounds = 3;
    expect(robotAdvice(save)).toContain('crítico');
    save.robot.adviceMode = 'none';
    save.rounds = 20;
    expect(robotAdvice(save)).toBeNull();
  });
});
