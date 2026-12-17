import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createContactShadowTexture } from '../src/engine/proceduralTextures';
import { LingfoAssetLoader } from '../src/engine/assetLoader';
import { CORE_NPCS, NPC_BY_ID, computeNpcStage } from '../src/data/npcs';
import { WARMTH_MEMORIES, WARMTH_BY_ID } from '../src/data/warmthMemories';
import { WORLD_ZONES, ZONE_BY_ID } from '../src/data/worldMap';
import type { ZoneId } from '../src/data/worldMap';
import {
  ITEM_CATALOG,
  SCENE_HOTSPOTS,
  canUsePuzzleVision,
  evaluateHotspotGate,
  repairQuestItems,
} from '../src/data/questsAndGates';
import type { GateCheckContext, GateStatus, HotspotDefinition, PaperBridePuzzleId } from '../src/data/questsAndGates';
import { buildArchwayZone } from '../src/scenes/zoneArchway';
import { buildStreetZone } from '../src/scenes/zoneStreet';
import { buildLinHouseZone } from '../src/scenes/zoneLinHouse';
import { buildPaperShopZone } from '../src/scenes/zonePaperShop';
import { buildSchoolZone } from '../src/scenes/zoneSchool';
import { buildMysteryHouseZone } from '../src/scenes/zoneMysteryHouse';
import { buildPierZone } from '../src/scenes/zonePier';
import { buildGraveyardZone } from '../src/scenes/zoneGraveyard';
import { buildTempleZone } from '../src/scenes/zoneTemple';
import { buildMahaviraHallZone } from '../src/scenes/zoneMahaviraHall';
import type { ZoneBuildContext, ZoneSceneResult } from '../src/scenes/types';
import { check, forAll } from './harness.utils';

const ZONE_BUILDERS: Record<ZoneId, (ctx: ZoneBuildContext) => ZoneSceneResult> = {
  zone_9_archway: buildArchwayZone,
  zone_1_street: buildStreetZone,
  zone_5_lin_house: buildLinHouseZone,
  zone_6_paper_shop: buildPaperShopZone,
  zone_3_school: buildSchoolZone,
  zone_4_mystery_house: buildMysteryHouseZone,
  zone_7_pier: buildPierZone,
  zone_8_graveyard: buildGraveyardZone,
  zone_2_temple: buildTempleZone,
  zone_2_mahavira_hall: buildMahaviraHallZone,
};

const VALID_PUZZLE_IDS = new Set<PaperBridePuzzleId>([
  'alley_normal_wall', 'lin_house_altar', 'paper_shop_dual', 'mystery_house_monk',
  'graveyard_lanterns', 'temple_censer', 'temple_well', 'apothecary', 'school_classroom', 'pier_boat',
]);

const ALL_ITEM_IDS = Object.keys(ITEM_CATALOG);
const ALL_WARMTH_IDS = WARMTH_MEMORIES.map((w) => w.id);

function referenceEvaluateHotspotGate(h: HotspotDefinition, ctx: GateCheckContext): GateStatus {
  if (h.kind === 'warmth') return 'WARMTH_MEMORY';
  if (h.kind === 'npc') return h.npcId ? 'NPC_DIALOGUE' : 'DIALOGUE_ONLY';
  if (h.kind === 'boss_altar') return 'BOSS_ALTAR_TRIGGER';
  if (h.kind === 'inspect') return 'DIALOGUE_ONLY';
  if (h.paperBridePuzzleId === 'apothecary') {
    const hasPaper = (ctx.collectedWarmthIds ?? []).includes('warmth_03_herb_prescriptions');
    const metSun = (ctx.seenNpcStages?.npc_sun_doctor?.length ?? 0) > 0;
    return hasPaper || metSun ? 'UNLOCKED_INTERACTIVE' : 'SURFACE_LOCKED';
  }
  if (h.paperBridePuzzleId === 'school_classroom') {
    const hasNote = (ctx.collectedWarmthIds ?? []).includes('warmth_06_liang_notebook');
    return ctx.currentAct >= 3 || hasNote ? 'UNLOCKED_INTERACTIVE' : 'SURFACE_LOCKED';
  }
  if (h.paperBridePuzzleId === 'pier_boat') {
    const hasLetter = (ctx.collectedWarmthIds ?? []).includes('warmth_08_jiang_letter');
    const spoke = (ctx.claimedChoiceKeys ?? []).includes('pier_spoke_after_act2');
    return ctx.currentAct >= 2 && hasLetter && spoke ? 'UNLOCKED_INTERACTIVE' : 'SURFACE_LOCKED';
  }
  if (h.kind === 'iron_gate' && ctx.schoolIronGateUnlocked) return 'IRON_GATE_UNLOCK';
  if (h.requiresTempleCenser && !ctx.templeCenserLit) return 'SURFACE_LOCKED';
  if ((ctx.bloodSeals ?? 0) < (h.requiredBloodSeals ?? 0)) return 'SURFACE_LOCKED';
  if (h.kind !== 'mahavira_gate' && ctx.currentAct < (h.requiredAct ?? 0)) return 'SURFACE_LOCKED';
  for (const req of h.requiredItems ?? []) {
    if (!ctx.inventoryIds.includes(req)) return 'SURFACE_LOCKED';
  }
  if (h.kind === 'mahavira_gate') return 'MAHAVIRA_HALL_ENTER';
  if (h.kind === 'iron_gate') return 'IRON_GATE_UNLOCK';
  return 'UNLOCKED_INTERACTIVE';
}

export function runWorldInvariants() {
  console.log('\n[Suite P8] World Topology, 3D Zone Bounds, Reachability & Oracle Equivalence (CE #6)');

  check('All 10 3D zones build cleanly; spawns, portals, and hotspots are inside bounds/reachable; all IDs resolve', () => {
    const ctx: ZoneBuildContext = {
      maxAnisotropy: 4,
      isSoftwareGl: false,
      assetLoader: new LingfoAssetLoader(),
      contactShadowTex: createContactShadowTexture(),
    };

    const allZones = Object.values(ZONE_BY_ID);
    assert.equal(allZones.length, 10, 'Expected 10 3D zones (9 outdoor + Mahavira Hall)');
    const built = new Map<ZoneId, ZoneSceneResult>();
    for (const z of allZones) {
      const res = ZONE_BUILDERS[z.id](ctx);
      built.set(z.id, res);
      assert.ok(Number.isFinite(res.getGroundHeight(z.spawn.x, z.spawn.z)), `${z.id} NaN groundHeight`);
      assert.ok(
        z.spawn.x >= res.bounds.minX && z.spawn.x <= res.bounds.maxX &&
        z.spawn.z >= res.bounds.minZ && z.spawn.z <= res.bounds.maxZ,
        `CE#6: ${z.id} spawn (${z.spawn.x},${z.spawn.z}) outside bounds ${JSON.stringify(res.bounds)}`
      );
      res.update?.(1.5, 0.016, true, true, 1);
    }

    for (const z of allZones) {
      const srcRes = built.get(z.id)!;
      for (const p of z.portals) {
        const cx = Math.max(srcRes.bounds.minX, Math.min(srcRes.bounds.maxX, p.x));
        const cz = Math.max(srcRes.bounds.minZ, Math.min(srcRes.bounds.maxZ, p.z));
        const distSrc = Math.hypot(cx - p.x, cz - p.z);
        assert.ok(
          distSrc <= p.radius,
          `CE#6: portal ${z.id}.${p.id} at (${p.x},${p.z}) unreachable from bounds ${JSON.stringify(srcRes.bounds)} (minDist=${distSrc.toFixed(2)} > radius=${p.radius})`
        );
        if (p.targetZone === null) {
          assert.ok(Boolean(p.blockedMessage), `blocked portal ${p.id} missing blockedMessage`);
          continue;
        }
        const dstRes = built.get(p.targetZone);
        assert.ok(dstRes, `portal ${p.id} points to unknown zone ${p.targetZone}`);
        assert.ok(p.targetSpawn, `portal ${p.id} missing targetSpawn`);
        assert.ok(
          p.targetSpawn.x >= dstRes.bounds.minX && p.targetSpawn.x <= dstRes.bounds.maxX &&
          p.targetSpawn.z >= dstRes.bounds.minZ && p.targetSpawn.z <= dstRes.bounds.maxZ,
          `CE#6: portal ${z.id}.${p.id} targetSpawn (${p.targetSpawn.x},${p.targetSpawn.z}) outside ${p.targetZone} bounds ${JSON.stringify(dstRes.bounds)}`
        );
      }
    }

    const seenHotspotIds = new Set<string>();
    for (const h of SCENE_HOTSPOTS) {
      assert.ok(!seenHotspotIds.has(h.id), `duplicate hotspot id ${h.id}`);
      seenHotspotIds.add(h.id);
      const zRes = built.get(h.zoneId);
      assert.ok(zRes, `hotspot ${h.id} has invalid zoneId ${h.zoneId}`);
      const cx = Math.max(zRes.bounds.minX, Math.min(zRes.bounds.maxX, h.x));
      const cz = Math.max(zRes.bounds.minZ, Math.min(zRes.bounds.maxZ, h.z));
      const minDist = Math.hypot(cx - h.x, cz - h.z);
      assert.ok(
        minDist <= h.interactRadius,
        `CE#6: hotspot ${h.zoneId}.${h.id} at (${h.x},${h.z}) unreachable from bounds ${JSON.stringify(zRes.bounds)} (minDist=${minDist.toFixed(2)} > interactRadius=${h.interactRadius})`
      );
      if (h.npcId) assert.ok(NPC_BY_ID[h.npcId], `missing npcId ${h.npcId}`);
      if (h.warmthMemoryId) assert.ok(WARMTH_BY_ID[h.warmthMemoryId], `missing warmthMemoryId ${h.warmthMemoryId}`);
      if (h.paperBridePuzzleId) {
        assert.ok(VALID_PUZZLE_IDS.has(h.paperBridePuzzleId), `unknown puzzleId ${h.paperBridePuzzleId}`);
        assert.equal(typeof canUsePuzzleVision(h.paperBridePuzzleId), 'boolean');
      }
      for (const req of h.requiredItems ?? []) assert.ok(ITEM_CATALOG[req], `missing requiredItem ${req}`);
    }

    const placedWarmth = new Set(SCENE_HOTSPOTS.map((h) => h.warmthMemoryId).filter(Boolean));
    for (const w of WARMTH_MEMORIES) assert.ok(placedWarmth.has(w.id), `unplaced warmth memory ${w.id}`);

    const visited = new Set<ZoneId>(['zone_9_archway']);
    const queue: ZoneId[] = ['zone_9_archway'];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const p of ZONE_BY_ID[cur].portals) {
        if (p.targetZone && !visited.has(p.targetZone)) {
          visited.add(p.targetZone);
          queue.push(p.targetZone);
        }
      }
    }
    for (const z of WORLD_ZONES) assert.ok(visited.has(z.id), `CE#6: zone ${z.id} unreachable from zone_9_archway via walk portals`);

    for (const z of allZones) {
      const res = built.get(z.id)!;
      if (res.constrain) {
        const v = new THREE.Vector3(z.spawn.x, 0, z.spawn.z);
        res.constrain(v);
        const after1 = v.clone();
        res.constrain(v);
        assert.ok(v.distanceTo(after1) < 1e-6, `${z.id} constrain() is not idempotent`);
        assert.ok(
          v.x >= res.bounds.minX && v.x <= res.bounds.maxX && v.z >= res.bounds.minZ && v.z <= res.bounds.maxZ,
          `${z.id} constrain() pushed spawn outside bounds`
        );
      }
    }

    for (const res of built.values()) res.dispose();
  });

  check('computeNpcStage is total and monotonic in isSpiritVision, bloodSeals, and currentAct', () => {
    for (const npc of CORE_NPCS) {
      for (const sp of [false, true]) {
        for (let seals = 0; seals <= 3; seals++) {
          for (let act = 1; act <= 5; act++) {
            const st = computeNpcStage(npc, { isSpiritVision: sp, bloodSeals: seals, currentAct: act });
            assert.ok(st === 0 || st === 1 || st === 2);
            if (seals < 3) assert.ok(computeNpcStage(npc, { isSpiritVision: sp, bloodSeals: seals + 1, currentAct: act }) >= st);
            if (act < 5) assert.ok(computeNpcStage(npc, { isSpiritVision: sp, bloodSeals: seals, currentAct: act + 1 }) >= st);
            if (!sp) assert.ok(computeNpcStage(npc, { isSpiritVision: true, bloodSeals: seals, currentAct: act }) >= st);
          }
        }
      }
    }
  });

  forAll(
    'repairQuestItems is idempotent, monotonic, and always includes item_oil_lamp',
    300,
    606,
    (r) => ({
      inv: r.subset(ALL_ITEM_IDS, 0.35),
      solved: r.subset(['alley_normal_wall', 'lin_house_altar', 'paper_shop_dual', 'mystery_house_monk', 'graveyard_lanterns', 'temple_well'], 0.4),
    }),
    ({ inv, solved }) => {
      const once = repairQuestItems(inv, solved);
      const twice = repairQuestItems(once, solved);
      assert.ok(once.includes('item_oil_lamp'));
      assert.deepEqual(new Set(once), new Set(twice), 'repairQuestItems not idempotent');
      for (const item of inv) assert.ok(once.includes(item), 'repairQuestItems dropped existing item');
    }
  );

  forAll(
    'evaluateHotspotGate (WeakMap cached) matches uncached reference oracle across all hotspots',
    400,
    707,
    (r): GateCheckContext => ({
      currentAct: r.int(1, 5),
      inventoryIds: r.subset(ALL_ITEM_IDS, 0.5),
      schoolIronGateUnlocked: r.bool(),
      templeCenserLit: r.bool(),
      bloodSeals: r.int(0, 3),
      collectedWarmthIds: r.subset(ALL_WARMTH_IDS, 0.4),
      seenNpcStages: r.bool(0.5) ? { npc_sun_doctor: [0] } : {},
      claimedChoiceKeys: r.bool(0.4) ? ['pier_spoke_after_act2'] : [],
    }),
    (ctx) => {
      for (const h of SCENE_HOTSPOTS) {
        assert.equal(evaluateHotspotGate(h, ctx), referenceEvaluateHotspotGate(h, ctx));
      }
    }
  );
}
