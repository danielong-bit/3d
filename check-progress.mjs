// Run with node --import tsx check-progress.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {SCENE_HOTSPOTS as points, evaluateHotspotGate as gate, repairQuestItems} from './src/data/questsAndGates.ts';
import {ZONE_BY_ID} from './src/data/worldMap.ts';
import {loadProgressSave,loadGlobalMeta} from './src/store/saveManager.ts';
let raw='';
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>raw}});globalThis.window=globalThis;
for(raw of ['null','{}','not-json','[1]'])assert.equal(loadProgressSave(),null);
raw=JSON.stringify({version:1,currentAct:12,currentZone:'x',inventoryIds:[3,'item_oil_lamp'],equipped:42,quickConsumableSlots:'x',seenNpcStages:{npc_x:55},activeOverlay:{},masterVolume:'fake'});
const loaded=loadProgressSave();
assert.equal(loaded.currentAct,5);assert.equal(loaded.version,2);assert.equal(loaded.currentZone,'zone_9_archway');
assert.deepEqual(loaded.inventoryIds,['item_oil_lamp']);assert.deepEqual(loaded.seenNpcStages,{});assert.ok(!('activeOverlay' in loaded));
assert.equal(loadGlobalMeta().masterVolume,.72);
const zones=['Archway','Street','LinHouse','PaperShop','School','MysteryHouse','Pier','Graveyard','Temple','MahaviraHall'];
for(const name of zones){
 const zone=Object.values(ZONE_BY_ID).find(z=>z.id.replaceAll('_','').endsWith(name.toLowerCase()));
 const text=fs.readFileSync('src/scenes/zone'+name+'.ts','utf8');
 const [left,right,back,front]=[...text.match(/bounds: \{ minX: ([-.\d]+), maxX: ([-.\d]+), minZ: ([-.\d]+), maxZ: ([-.\d]+)/)].slice(1).map(Number);
 const local=points.filter(p=>p.zoneId===zone.id), reached=new Set();
 for(let x=left;x<right;x+=.1)for(let z=back;z<front;z+=.1){
  let d=Infinity,chosen;
  for(const p of local){
    const r=Math.hypot(x-p.x,z-p.z);
    if(r<d&&r<p.interactRadius){d=r;chosen=p}
  }
  if(chosen)reached.add(chosen.id);
 }
 for(const p of local)assert.ok(reached.has(p.id),'Out of reach '+p.id);
}
console.log('Accessible hotspots',points.length);
const c={currentAct:1,inventoryIds:['item_oil_lamp'],schoolIronGateUnlocked:false,templeCenserLit:false,bloodSeals:0};
function check(id,result='UNLOCKED_INTERACTIVE'){
 const h=points.find(p=>p.id===id);
 assert.equal(gate(h,c),result,id);
}
check('street_alley_wall');check('street_apothecary_door','SURFACE_LOCKED');
c.seenNpcStages={npc_sun_doctor:[0]};check('street_apothecary_door');
c.currentAct=2;c.inventoryIds.push('item_wish_ledger_page');
check('lin_house_main_door');check('canal_paper_shop_door','SURFACE_LOCKED');
c.inventoryIds.push('item_cracked_tablet');check('canal_paper_shop_door');
c.collectedWarmthIds=['warmth_08_jiang_letter'];check('pier_ticket_booth','SURFACE_LOCKED');
c.claimedChoiceKeys=['pier_spoke_after_act2'];check('pier_ticket_booth');
c.currentAct=3;c.inventoryIds.push('item_rusty_iron_key');
check('school_corridor_door');check('school_locked_iron_gate','IRON_GATE_UNLOCK');
c.schoolIronGateUnlocked=true;check('mystery_house_study');
c.currentAct=4;c.bloodSeals=1;
c.inventoryIds=repairQuestItems(c.inventoryIds,['paper_shop_dual','mystery_house_monk']);
check('graveyard_nameless_tablets');check('temple_bronze_censer');check('temple_ancient_well','SURFACE_LOCKED');
c.inventoryIds.push('item_soul_bell');c.templeCenserLit=true;check('temple_ancient_well');
check('temple_grand_hall_gate','SURFACE_LOCKED');
c.currentAct=5;c.bloodSeals=2;c.inventoryIds.push('item_zhenxin_key');check('temple_grand_hall_gate','MAHAVIRA_HALL_ENTER');check('mahavira_altar_trigger','BOSS_ALTAR_TRIGGER');
console.log('PASS: damaged saves, legacy migration, five-act gates, three relic paths, critical-item recovery');
