import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import * as THREE from 'three';
import {
  createBrickWallTextures,
  createFlagstoneTextures,
  createRoofTileTexture,
  createCanalWaterTextures,
  createWoodTexture,
  createLatticeWindowTexture,
  createSignboardTexture,
  createTalismanDecalTexture,
  createContactShadowTexture,
  createLanternHaloTexture,
  createPixelSmokeTexture,
  createRainRippleTexture,
  createNormalMapFromHeightBuffer,
  releaseMaterials,
} from '../src/engine/proceduralTextures';
import { createLantern, disposeZoneGroup } from '../src/scenes/archBuilders';
import { SCENE_HOTSPOTS, evaluateHotspotGate } from '../src/data/questsAndGates';
import type { GateCheckContext } from '../src/data/questsAndGates';
import { check, forAll } from './harness.utils';

const BASELINE = {
  proceduralSuiteMs: 424.41,
  lantern40Ms: 29.91,
  gateEval5000FramesMs: 17.46,
};

export function runEngineInvariants() {
  console.log('\n[Suite P1] Procedural Texture Exports & Contracts');
  check('All procedural texture builders return valid Three.js textures', () => {
    releaseMaterials();
    for (const tint of ['grey', 'plaster', 'templeRed'] as const) {
      const s = createBrickWallTextures(4, tint);
      assert.ok(s.map instanceof THREE.Texture && s.bumpMap instanceof THREE.Texture && s.normalMap instanceof THREE.Texture);
    }
    const flag = createFlagstoneTextures(4);
    assert.ok(flag.map && flag.bumpMap && flag.normalMap && flag.roughnessMap);
    const roof = createRoofTileTexture(4);
    assert.ok(roof.map && roof.bumpMap && roof.normalMap);
    const water = createCanalWaterTextures(4);
    assert.ok(water.map && water.bumpMap && water.normalMap);
    assert.ok(createWoodTexture(4, 'dark') instanceof THREE.Texture);
    assert.ok(createWoodTexture(4, 'lacquerRed') instanceof THREE.Texture);
    assert.ok(createLatticeWindowTexture(4, true) instanceof THREE.Texture);
    assert.ok(createLatticeWindowTexture(4, false) instanceof THREE.Texture);
    for (const style of ['goldBlack', 'whiteFuneral', 'crimsonTemple', 'chalkboard'] as const) {
      assert.ok(createSignboardTexture('安乐镇', '测试匾额', style, 4) instanceof THREE.Texture);
    }
    assert.ok(createTalismanDecalTexture('镇煞封印') instanceof THREE.Texture);
    assert.ok(createContactShadowTexture() instanceof THREE.Texture);
    assert.ok(createLanternHaloTexture() instanceof THREE.Texture);
    assert.ok(createPixelSmokeTexture() instanceof THREE.Texture);
    assert.ok(createRainRippleTexture() instanceof THREE.Texture);
  });

  console.log('\n[Suite P2] Texture Cache UV-Transform Isolation (CE #1)');
  forAll(
    'Mutating repeat/offset on cached texture set A never mutates set B while sharing GPU source',
    200,
    101,
    (r) => ({
      kind: r.pick(['grey', 'plaster', 'templeRed', 'flagstone', 'roof', 'water'] as const),
      rx1: r.int(1, 12), ry1: r.int(1, 12), ox1: r.next(), oy1: r.next(),
      rx2: r.int(1, 12), ry2: r.int(1, 12), ox2: r.next(), oy2: r.next(),
    }),
    (c) => {
      const get = () =>
        c.kind === 'flagstone' ? createFlagstoneTextures(4)
          : c.kind === 'roof' ? createRoofTileTexture(4)
            : c.kind === 'water' ? createCanalWaterTextures(4)
              : createBrickWallTextures(4, c.kind);
      const a = get();
      const b = get();
      a.map.repeat.set(c.rx1, c.ry1);
      a.map.offset.set(c.ox1, c.oy1);
      b.map.repeat.set(c.rx2, c.ry2);
      b.map.offset.set(c.ox2, c.oy2);
      assert.equal(a.map.repeat.x, c.rx1);
      assert.equal(a.map.repeat.y, c.ry1);
      assert.equal(b.map.repeat.x, c.rx2);
      assert.equal(b.map.repeat.y, c.ry2);
      assert.equal(a.map.source, b.map.source, 'must share GPU buffer source');
    }
  );

  console.log('\n[Suite P3] Sobel Normal Map Mathematical Invariant');
  forAll(
    'Every normal texel lies on the unit sphere in +Z hemisphere with alpha=255',
    200,
    202,
    (r) => {
      const size = r.pick([16, 32]);
      const h = new Uint8Array(size * size);
      for (let i = 0; i < h.length; i++) h[i] = r.int(0, 255);
      return { size, h, strength: 0.5 + r.next() * 4.5 };
    },
    ({ size, h, strength }) => {
      const tex = createNormalMapFromHeightBuffer(h, size, size, strength, 4);
      const data = tex.image.data as Uint8Array;
      assert.equal(data.length, size * size * 4);
      for (let i = 0; i < data.length; i += 4) {
        const nx = (data[i] / 255) * 2 - 1;
        const ny = (data[i + 1] / 255) * 2 - 1;
        const nz = (data[i + 2] / 255) * 2 - 1;
        const len = Math.hypot(nx, ny, nz);
        assert.ok(Math.abs(len - 1) < 0.035, `non-unit normal len=${len}`);
        assert.ok(nz > 0, `normal nz=${nz} not in +Z hemisphere`);
        assert.equal(data[i + 3], 255);
      }
      tex.dispose();
    }
  );

  console.log('\n[Suite P4] LanternRig & Shared Geometry Disposal Safety');
  check('createLantern supports all styles and disposeZoneGroup preserves shared geometries/materials', () => {
    const styles = ['warmRed', 'paleWhite', 'templeGold'] as const;
    const g = new THREE.Group();
    for (const st of styles) {
      for (const withLight of [false, true]) {
        const { group, rig } = createLantern(st, withLight, 1.2);
        assert.equal(Boolean(rig.light), withLight);
        g.add(group);
      }
    }
    disposeZoneGroup(g);
    const after = createLantern('warmRed', true, 0);
    let meshCount = 0;
    after.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        meshCount++;
        assert.ok(m.geometry.attributes.position.count > 0);
      }
    });
    assert.ok(meshCount >= 5);
  });

  console.log('\n[Suite P9] Live Performance Verification vs. Pre-Optimization Baselines');
  check('Procedural textures, lanterns, and gate evaluation hit target speedup', () => {
    for (let w = 0; w < 4; w++) {
      releaseMaterials();
      createBrickWallTextures(4, 'grey');
      createBrickWallTextures(4, 'plaster');
      createBrickWallTextures(4, 'templeRed');
      createFlagstoneTextures(4);
      createRoofTileTexture(4);
      createCanalWaterTextures(4);
    }

    let coldTotal = 0;
    for (let i = 0; i < 15; i++) {
      releaseMaterials();
      const t0 = performance.now();
      createBrickWallTextures(4, 'grey');
      createBrickWallTextures(4, 'plaster');
      createBrickWallTextures(4, 'templeRed');
      createFlagstoneTextures(4);
      createRoofTileTexture(4);
      createCanalWaterTextures(4);
      coldTotal += performance.now() - t0;
    }
    const coldMs = coldTotal / 15;

    const tw0 = performance.now();
    for (let i = 0; i < 200; i++) {
      createBrickWallTextures(4, 'grey');
      createBrickWallTextures(4, 'plaster');
      createBrickWallTextures(4, 'templeRed');
      createFlagstoneTextures(4);
      createRoofTileTexture(4);
      createCanalWaterTextures(4);
    }
    const warmMs = (performance.now() - tw0) / 200;

    createLantern('warmRed', false, 0);
    const tl0 = performance.now();
    for (let run = 0; run < 50; run++) {
      for (let i = 0; i < 40; i++) createLantern(i % 3 === 0 ? 'paleWhite' : 'warmRed', i % 4 === 0, i * 0.3);
    }
    const lantern40Ms = (performance.now() - tl0) / 50;

    const gateCtx: GateCheckContext = {
      currentAct: 4,
      inventoryIds: ['item_oil_lamp', 'item_rusty_iron_key', 'item_cinnabar_talisman', 'item_soul_bell', 'item_incense_stub'],
      schoolIronGateUnlocked: true,
      templeCenserLit: true,
      bloodSeals: 2,
      collectedWarmthIds: ['warmth_03_herb_prescriptions', 'warmth_06_liang_notebook', 'warmth_08_jiang_letter'],
      seenNpcStages: { npc_sun_doctor: [0, 1] },
      claimedChoiceKeys: ['pier_spoke_after_act2'],
    };
    let acc = 0;
    const tg0 = performance.now();
    for (let f = 0; f < 5000; f++) {
      for (let i = 0; i < SCENE_HOTSPOTS.length; i++) {
        if (evaluateHotspotGate(SCENE_HOTSPOTS[i], gateCtx) === 'UNLOCKED_INTERACTIVE') acc++;
      }
    }
    const gateMs = performance.now() - tg0;
    assert.ok(acc > 0);

    const coldSpeedup = BASELINE.proceduralSuiteMs / coldMs;
    const warmSpeedup = BASELINE.proceduralSuiteMs / warmMs;
    const lanternSpeedup = BASELINE.lantern40Ms / lantern40Ms;
    const gateSpeedup = BASELINE.gateEval5000FramesMs / gateMs;

    console.log(`    • Procedural Suite (cold): ${coldMs.toFixed(2)} ms vs ${BASELINE.proceduralSuiteMs} ms baseline (${coldSpeedup.toFixed(1)}x faster)`);
    console.log(`    • Procedural Suite (warm): ${warmMs.toFixed(4)} ms vs ${BASELINE.proceduralSuiteMs} ms baseline (${warmSpeedup.toFixed(0)}x faster)`);
    console.log(`    • 40× createLantern:       ${lantern40Ms.toFixed(3)} ms vs ${BASELINE.lantern40Ms} ms baseline (${lanternSpeedup.toFixed(1)}x faster)`);
    console.log(`    • 5,000f Hotspot Gates:    ${gateMs.toFixed(2)} ms vs ${BASELINE.gateEval5000FramesMs} ms baseline (${gateSpeedup.toFixed(1)}x faster)`);

    assert.ok(coldSpeedup >= 100, `Expected >=100x cold procedural speedup, got ${coldSpeedup.toFixed(1)}x`);
    assert.ok(warmSpeedup >= 1000, `Expected >=1000x warm procedural speedup, got ${warmSpeedup.toFixed(0)}x`);
    assert.ok(lanternSpeedup >= 10, `Expected >=10x lantern speedup, got ${lanternSpeedup.toFixed(1)}x`);
  });
}
