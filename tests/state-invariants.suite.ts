import assert from 'node:assert/strict';
import {
  CONSUMABLE_CATALOG,
  EQUIPMENT_CATALOG,
  EQUIPMENT_LIST,
  computeCharacterStats,
} from '../src/data/itemsAndEquipment';
import type { EquipSlotId, EquippedMap } from '../src/data/itemsAndEquipment';
import { CORE_NPCS } from '../src/data/npcs';
import { WARMTH_MEMORIES } from '../src/data/warmthMemories';
import { WORLD_ZONES } from '../src/data/worldMap';
import { ITEM_CATALOG } from '../src/data/questsAndGates';
import { DEFAULT_GLOBAL_META, ENDING_CATALOG } from '../src/store/saveManager';
import type { EndingId } from '../src/store/saveManager';
import { createFreshRunState, gameReducer } from '../src/store/gameStore';
import type { GameAction, GameState } from '../src/store/gameStore';
import { PRNG, check, forAll } from './harness.utils';

export const SLOTS: EquipSlotId[] = ['head', 'neck', 'body', 'hand', 'waist', 'feet', 'curio'];
const EQUIP_BY_SLOT: Record<EquipSlotId, string[]> = Object.fromEntries(
  SLOTS.map((s) => [s, EQUIPMENT_LIST.filter((e) => e.slot === s).map((e) => e.id)])
) as Record<EquipSlotId, string[]>;

const ALL_EQUIP_IDS = Object.keys(EQUIPMENT_CATALOG);
const ALL_CONS_IDS = Object.keys(CONSUMABLE_CATALOG);
const ALL_ZONE_IDS = WORLD_ZONES.map((z) => z.id);
const ALL_WARMTH_IDS = WARMTH_MEMORIES.map((w) => w.id);
const ALL_ITEM_IDS = Object.keys(ITEM_CATALOG);
const ALL_ENDINGS = Object.keys(ENDING_CATALOG) as EndingId[];

export function assertStateInvariants(s: GameState) {
  assert.ok(Number.isInteger(s.currentAct) && s.currentAct >= 1 && s.currentAct <= 5, `bad act=${s.currentAct}`);
  assert.ok(Number.isInteger(s.bloodSeals) && s.bloodSeals >= 0 && s.bloodSeals <= 3, `bad seals=${s.bloodSeals}`);
  assert.ok(Number.isInteger(s.templeStage) && s.templeStage >= 0 && s.templeStage <= 2, `bad templeStage=${s.templeStage}`);
  assert.ok(s.bossPhase >= 0 && s.bossPhase <= 4, `bad bossPhase=${s.bossPhase}`);
  assert.ok(Number.isFinite(s.hp) && s.hp >= 0 && s.hp <= s.maxHp, `bad hp=${s.hp}/${s.maxHp}`);
  assert.ok(Number.isFinite(s.yang) && s.yang >= 0 && s.yang <= s.maxYang, `bad yang=${s.yang}/${s.maxYang}`);
  assert.ok(Number.isFinite(s.sanity) && s.sanity >= 0 && s.sanity <= s.maxSanity, `bad sanity=${s.sanity}/${s.maxSanity}`);
  assert.ok(Number.isFinite(s.masterVolume) && s.masterVolume >= 0 && s.masterVolume <= 1, `bad vol=${s.masterVolume}`);

  for (const [label, arr] of [
    ['ownedEquipmentIds', s.ownedEquipmentIds],
    ['inventoryIds', s.inventoryIds],
    ['collectedWarmthIds', s.collectedWarmthIds],
    ['discoveredZones', s.discoveredZones],
    ['solvedPuzzles', s.solvedPuzzles],
    ['claimedChoiceKeys', s.claimedChoiceKeys],
  ] as const) {
    assert.equal(new Set(arr).size, arr.length, `duplicates in ${label}`);
  }

  const ownedSet = new Set(s.ownedEquipmentIds);
  for (const slot of SLOTS) {
    const id = s.equipped[slot];
    if (id !== null) {
      assert.ok(ownedSet.has(id), `CE#3 violated: equipped unowned item ${id} in ${slot}`);
      assert.equal(EQUIPMENT_CATALOG[id]?.slot, slot, `CE#3 violated: wrong slot item ${id} in ${slot}`);
    }
  }

  for (const [k, v] of Object.entries(s.consumables)) {
    assert.ok(Number.isFinite(v) && v >= 0, `CE#4 violated: consumable ${k}=${v}`);
  }
}

function genRandomAction(r: PRNG): GameAction {
  const kind = r.int(0, 17);
  switch (kind) {
    case 0: return { type: 'ADJUST_HP', delta: r.pick([Number.NaN, -500, -25, 0, 30, 500]), allowZero: r.bool() };
    case 1: return { type: 'ADJUST_YANG', delta: r.pick([Number.NaN, -200, -15, 20, 200]) };
    case 2: return { type: 'ADJUST_SANITY', delta: r.pick([Number.NaN, -100, -10, 15, 100]) };
    case 3: return { type: 'SET_MASTER_VOLUME', volume: r.pick([Number.NaN, -1, 0, 0.5, 1, 99]) };
    case 4: return { type: 'ADD_EQUIPMENT', equipId: r.bool(0.85) ? r.pick(ALL_EQUIP_IDS) : 'invalid_eq' };
    case 5: return { type: 'EQUIP_ITEM', slot: r.pick(SLOTS), equipId: r.bool(0.2) ? null : r.pick(ALL_EQUIP_IDS) };
    case 6: return { type: 'ADD_CONSUMABLE', consumableId: r.pick(ALL_CONS_IDS), count: r.pick([-5, 0, 1, 3, Number.NaN]) };
    case 7: return { type: 'USE_CONSUMABLE', consumableId: r.pick(ALL_CONS_IDS) };
    case 8: return { type: 'ASSIGN_QUICK_SLOT', slotIndex: r.int(-1, 5), consumableId: r.bool(0.3) ? null : r.pick(ALL_CONS_IDS) };
    case 9: return { type: 'ADD_ITEMS', itemIds: r.subset(ALL_ITEM_IDS, 0.25) };
    case 10: return { type: 'COLLECT_WARMTH', memoryId: r.pick(ALL_WARMTH_IDS) };
    case 11: return { type: 'TELEPORT_ZONE', zoneId: r.pick(ALL_ZONE_IDS) };
    case 12: return { type: 'COMPLETE_PUZZLE', puzzleId: r.pick(['alley_normal_wall', 'lin_house_altar', 'paper_shop_dual', 'temple_well']), advanceActTo: r.int(-2, 10), setBloodSeals: r.int(-1, 6), setTempleStage: r.int(-1, 5) };
    case 13: return { type: 'TOGGLE_SPIRIT_VISION' };
    case 14: return { type: 'TOGGLE_WEATHER' };
    case 15: return { type: 'RECORD_NPC_STAGE', npcId: r.pick(CORE_NPCS).id, stage: r.pick([0, 1, 2] as const) };
    case 16: return { type: 'CLAIM_CHOICE', choiceKey: r.pick(['c1', 'c2', 'pier_spoke_after_act2']) };
    default: return { type: 'TRIGGER_ENDING', endingId: r.pick(ALL_ENDINGS) };
  }
}

export function runStateInvariants() {
  console.log('\n[Suite P5] Equipment & Character Stats Algebraic Invariants');
  forAll(
    'computeCharacterStats satisfies bounds, monotonicity, and slot-order invariance',
    500,
    303,
    (r) => {
      const eq: EquippedMap = { head: null, neck: null, body: null, hand: null, waist: null, feet: null, curio: null };
      for (const s of SLOTS) eq[s] = r.bool(0.75) ? r.pick(EQUIP_BY_SLOT[s]) : null;
      return eq;
    },
    (eq) => {
      const st = computeCharacterStats(eq);
      assert.ok(st.maxHp >= 100 && Number.isFinite(st.maxHp));
      assert.ok(st.maxYang >= 100 && Number.isFinite(st.maxYang));
      assert.ok(st.yangDrainMultiplier > 0 && st.yangDrainMultiplier <= 1);
      assert.ok(st.eldritchResistBonus >= 0 && st.eldritchResistBonus <= 0.75);
      assert.ok(st.gearScore >= 0);

      const reversed = Object.fromEntries(Object.entries(eq).reverse()) as EquippedMap;
      assert.deepEqual(st, computeCharacterStats(reversed));

      for (const s of SLOTS) {
        if (eq[s] === null) {
          const added = computeCharacterStats({ ...eq, [s]: EQUIP_BY_SLOT[s][0] });
          assert.ok(added.maxHp >= st.maxHp && added.maxYang >= st.maxYang && added.gearScore >= st.gearScore);
        }
      }
    }
  );

  console.log('\n[Suite P6] gameReducer Safety + CE #2, #3, #4 Regressions');
  check('CE #2 Direct Regression: Equipping/unequipping +maxHp cloak cannot heal HP or Yang', () => {
    localStorage.clear();
    let st = createFreshRunState(DEFAULT_GLOBAL_META, 'playing');
    st = gameReducer(st, { type: 'ADD_EQUIPMENT', equipId: 'equip_cinnabar_cloak' });
    st = gameReducer(st, { type: 'ADJUST_HP', delta: -80 });
    st = gameReducer(st, { type: 'ADJUST_YANG', delta: -70 });
    const hp0 = st.hp;
    const yang0 = st.yang;
    for (let i = 0; i < 10; i++) {
      st = gameReducer(st, { type: 'EQUIP_ITEM', slot: 'body', equipId: 'equip_cinnabar_cloak' });
      st = gameReducer(st, { type: 'EQUIP_ITEM', slot: 'body', equipId: null });
      assert.ok(st.hp <= hp0, `HP healed from ${hp0} to ${st.hp}`);
      assert.ok(st.yang <= yang0, `Yang healed from ${yang0} to ${st.yang}`);
    }
  });

  check('CE #3 Direct Regression: Cannot equip unowned or wrong-slot equipment', () => {
    localStorage.clear();
    const base = createFreshRunState(DEFAULT_GLOBAL_META, 'playing');
    const unownedAttempt = gameReducer(base, { type: 'EQUIP_ITEM', slot: 'hand', equipId: 'equip_bronze_ruler' });
    assert.equal(unownedAttempt.equipped.hand, base.equipped.hand);
    const wrongSlotAttempt = gameReducer(base, { type: 'EQUIP_ITEM', slot: 'head', equipId: 'equip_old_oil_lamp' });
    assert.equal(wrongSlotAttempt.equipped.head, base.equipped.head);
  });

  check('CE #4 Direct Regression: Adversarial NaN, negative counts, and out-of-range progression are rejected/clamped', () => {
    localStorage.clear();
    let st = createFreshRunState(DEFAULT_GLOBAL_META, 'playing');
    st = gameReducer(st, { type: 'ADJUST_HP', delta: Number.NaN });
    st = gameReducer(st, { type: 'ADJUST_YANG', delta: Number.POSITIVE_INFINITY });
    st = gameReducer(st, { type: 'ADJUST_SANITY', delta: Number.NaN });
    st = gameReducer(st, { type: 'SET_MASTER_VOLUME', volume: Number.NaN });
    st = gameReducer(st, { type: 'ADD_CONSUMABLE', consumableId: 'cons_hemostatic', count: -999 });
    st = gameReducer(st, { type: 'COMPLETE_PUZZLE', puzzleId: 'test_p', advanceActTo: 99, setBloodSeals: 5, setTempleStage: 9 });
    assertStateInvariants(st);
  });

  forAll(
    'Random 40-step adversarial gameReducer traces preserve all state invariants and referential immutability',
    300,
    404,
    (r) => Array.from({ length: 40 }, () => genRandomAction(r)),
    (trace) => {
      localStorage.clear();
      let st = createFreshRunState(DEFAULT_GLOBAL_META, 'playing');
      for (const act of trace) {
        const prevInv = st.inventoryIds;
        const prevInvCopy = [...prevInv];
        const prevWarmth = st.collectedWarmthIds;
        const prevWarmthCopy = [...prevWarmth];
        st = gameReducer(st, act);
        assertStateInvariants(st);
        assert.deepEqual(prevInv, prevInvCopy, 'inventoryIds mutated in place!');
        assert.deepEqual(prevWarmth, prevWarmthCopy, 'collectedWarmthIds mutated in place!');
      }
    }
  );
}
