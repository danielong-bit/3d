import assert from 'node:assert/strict';
import {
  DEFAULT_GLOBAL_META,
  SAVE_VERSION,
  clearProgressSave,
  loadGlobalMeta,
  loadProgressSave,
  mergeRunIntoGlobalMeta,
  recordUnlockedEnding,
  saveGlobalMeta,
} from '../src/store/saveManager';
import { createFreshRunState, gameReducer, hydrateFromProgressSave } from '../src/store/gameStore';
import { check, forAll } from './harness.utils';
import { assertStateInvariants } from './state-invariants.suite';

export function runSaveInvariants() {
  console.log('\n[Suite P7] saveManager Round-Trip (CE #5) & Adversarial JSON Fuzzing');

  check('CE #5 Direct Regression: hp=0 round-trips cleanly without silent revival', () => {
    localStorage.clear();
    let st = createFreshRunState(DEFAULT_GLOBAL_META, 'playing');
    st = gameReducer(st, { type: 'ADJUST_HP', delta: -999, allowZero: true });
    assert.equal(st.hp, 0);
    st = gameReducer(st, { type: 'MANUAL_SAVE' });
    const reloaded = hydrateFromProgressSave(DEFAULT_GLOBAL_META, 'playing');
    assert.equal(reloaded.hp, 0, 'hp=0 was silently revived on reload!');
  });

  check('CE #3 Save Injection: Raw JSON with unowned/wrong-slot equipped items is sanitized', () => {
    localStorage.clear();
    localStorage.setItem('mingdengzhuan_progress_save_v1', JSON.stringify({
      version: SAVE_VERSION,
      currentAct: 2,
      currentZone: 'zone_1_street',
      ownedEquipmentIds: ['equip_bronze_hairpin'],
      equipped: { head: 'equip_bronze_ruler', hand: 'equip_bronze_ruler', body: 'equip_cinnabar_cloak' },
    }));
    const loaded = hydrateFromProgressSave(DEFAULT_GLOBAL_META, 'playing');
    assertStateInvariants(loaded);
    assert.equal(loaded.equipped.head, null);
    assert.equal(loaded.equipped.hand, null);
    assert.equal(loaded.equipped.body, null);
  });

  forAll(
    'Adversarial corrupted/malicious JSON payloads for progress & global meta never throw and stay bounded',
    400,
    505,
    (r) => {
      const mode = r.int(0, 5);
      if (mode === 0) return '{broken json';
      if (mode === 1) return 'null';
      if (mode === 2) return '[1,2,3]';
      if (mode === 3) return JSON.stringify({ currentAct: -99, bloodSeals: 99, templeStage: 7, hp: -5, yang: 99999, sanity: -10, coins: -50, currentZone: 'fake_zone', consumables: { cons_hemostatic: -3, bad: 5 } });
      if (mode === 4) return JSON.stringify({ totalClears: -12, unlockedEndings: ['true_dawn', 'true_dawn', 'bogus'], seenNpcStages: { npc_zhao_noodle: [2, 0, 2, 99, -1], evil: [1] }, masterVolume: Number.NaN, isMuted: 'yes' });
      return JSON.stringify({ version: 999, inventoryIds: [123, null, 'item_oil_lamp', 'item_oil_lamp'], discoveredZones: ['zone_1_street', 'nope'] });
    },
    (payload) => {
      localStorage.clear();
      localStorage.setItem('mingdengzhuan_progress_save_v1', payload);
      localStorage.setItem('mingdengzhuan_global_meta_v1', payload);
      const prog = loadProgressSave();
      if (prog) {
        if (prog.currentAct !== undefined) assert.ok(prog.currentAct >= 1 && prog.currentAct <= 5);
        if (prog.bloodSeals !== undefined) assert.ok(prog.bloodSeals >= 0 && prog.bloodSeals <= 3);
        if (prog.templeStage !== undefined) assert.ok(prog.templeStage >= 0 && prog.templeStage <= 2);
        if (prog.consumables) {
          for (const v of Object.values(prog.consumables)) assert.ok(Number.isSafeInteger(v) && v >= 0);
        }
      }
      const meta = loadGlobalMeta();
      assert.ok(Number.isInteger(meta.totalClears) && meta.totalClears >= 0);
      assert.equal(new Set(meta.unlockedEndings).size, meta.unlockedEndings.length);
      assert.ok(Number.isFinite(meta.masterVolume) && meta.masterVolume >= 0 && meta.masterVolume <= 1);
      for (const [k, stages] of Object.entries(meta.seenNpcStages)) {
        assert.ok(k.startsWith('npc_'));
        for (let i = 0; i < stages.length; i++) {
          assert.ok(stages[i] === 0 || stages[i] === 1 || stages[i] === 2);
          if (i > 0) assert.ok(stages[i] > stages[i - 1], 'stages must be strictly sorted & deduplicated');
        }
      }
    }
  );

  check('saveGlobalMeta / mergeRunIntoGlobalMeta / recordUnlockedEnding preserve meta invariants', () => {
    localStorage.clear();
    saveGlobalMeta(DEFAULT_GLOBAL_META);
    const m1 = mergeRunIntoGlobalMeta({
      discoveredZones: ['zone_1_street', 'zone_2_temple'],
      collectedWarmthIds: ['warmth_01_road_stele'],
      seenNpcStages: { npc_zhao_noodle: [2, 0] },
    });
    assert.deepEqual(m1.seenNpcStages.npc_zhao_noodle, [0, 2]);
    const m2 = recordUnlockedEnding('true_dawn');
    assert.equal(m2.totalClears, 1);
    assert.deepEqual(m2.unlockedEndings, ['true_dawn']);
    clearProgressSave();
    assert.equal(loadProgressSave(), null);
  });
}
