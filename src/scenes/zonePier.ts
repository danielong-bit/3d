import { tiledRoof } from './craft';
import * as THREE from 'three';
import { ZoneBuildContext, ZoneSceneResult, LanternRig, NpcBillboardRig } from './types';
import {
  createBrickWallTextures,
  createFlagstoneTextures,
  createLatticeWindowTexture,
  createRoofTileTexture,
  createSignboardTexture,
  createTalismanDecalTexture,
  createWoodTexture,
} from '../engine/proceduralTextures';
import {
  SharedArchMaterials,

  createHotspotMarker,
  createLantern,
  createStylizedTree,
} from './archBuilders';

/**
 * ⑦ 码头渡口（东南）
 * - 青雾水巷运河 dark reflective water
 * - Wooden pile jetty / trestle bridge extending along the waterfront
 * - Moored traditional black-awning wooden boat (乌篷木舟) gently bobbing on water
 * - Dim yellow old ticket booth (昏黄旧售票亭)
 * - Dual-state pixel NPC: Boatman Lao Jiang (船夫老蒋)
 */
export function buildPierZone(ctx: ZoneBuildContext): ZoneSceneResult {
  const group = new THREE.Group();
  const wetMaterials: THREE.MeshStandardMaterial[] = [];
  const spiritOnlyObjects: THREE.Object3D[] = [];
  const lanterns: LanternRig[] = [];
  const npcBillboards: NpcBillboardRig[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const greyBrickTex = createBrickWallTextures(ctx.maxAnisotropy, 'grey');
  const flagstoneTex = createFlagstoneTextures(ctx.maxAnisotropy);
  flagstoneTex.map.repeat.set(14, 5);
  flagstoneTex.bumpMap?.repeat.set(14, 5);
  flagstoneTex.roughnessMap?.repeat.set(14, 5);

  const roofTex = createRoofTileTexture(ctx.maxAnisotropy);
  const darkWoodTex = createWoodTexture(ctx.maxAnisotropy, 'dark');
  const redWoodTex = createWoodTexture(ctx.maxAnisotropy, 'lacquerRed');

  const mats: SharedArchMaterials = {
    greyBrick: new THREE.MeshStandardMaterial({ map: greyBrickTex.map, roughness: 0.88 }),
    plasterWall: new THREE.MeshStandardMaterial({ color: 0xbeb7a8, roughness: 0.9 }),
    templeRedWall: new THREE.MeshStandardMaterial({ color: 0x6b241d, roughness: 0.85 }),
    stonePlinth: new THREE.MeshStandardMaterial({ color: 0x4b5158, roughness: 0.85 }),
    darkWood: new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.78 }),
    lacquerRedWood: new THREE.MeshStandardMaterial({ map: redWoodTex, roughness: 0.6 }),
    roofTile: new THREE.MeshStandardMaterial({ map: roofTex.map, roughness: 0.62 }),
    warmWindow: new THREE.MeshStandardMaterial({
      color: 0xe6b45a,
      emissive: new THREE.Color(0xd99b3a),
      emissiveIntensity: 0.85,
      roughness: 0.4,
    }),
    dimWindow: new THREE.MeshStandardMaterial({ color: 0x4b5a60 }),
    bronzeMetal: new THREE.MeshStandardMaterial({ color: 0x8f7242, roughness: 0.35, metalness: 0.8 }),
  };

  // Canal Water stretching behind the wooden pier
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x15252c,
    emissive: new THREE.Color(0x0a1419),
    roughness: 0.14,
    metalness: 0.52,
  });
  // Broken bands of lantern light on the canal.
  const waveCanvas=document.createElement('canvas'); waveCanvas.width=1024;waveCanvas.height=256;
  const waves=waveCanvas.getContext('2d')!;
  waves.fillStyle='#0b2030';waves.fillRect(0,0,1024,256);
  for(let i=0;i<12000;i++){
    const x=(i*3023)%1024,y=(i*733.73)%256;
    waves.fillStyle=Math.sin(x*.043+y*.039)>.94&&i%4===0?'#ffa655a8':i%2?'#59829f40':'#070f2233';
    waves.fillRect(x+Math.sin(y*3)*3,y,2+i%18,1.3);
  }
  const wave=new THREE.CanvasTexture(waveCanvas);wave.colorSpace=THREE.SRGBColorSpace;
  wave.wrapS=wave.wrapT=THREE.RepeatWrapping;wave.repeat.set(3,4);
  waterMat.emissiveMap=wave;waterMat.emissive.setHex(0xffffff);waterMat.bumpMap=wave;waterMat.bumpScale=.07;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(60, 28), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.38, -8.5);
  group.add(water);

  // Stone bank & timber plank wharf (木桩栈桥)
  const dockMat = new THREE.MeshStandardMaterial({
    map: flagstoneTex.map,
    bumpMap: flagstoneTex.bumpMap,
    bumpScale: 0.06,
    roughnessMap: flagstoneTex.roughnessMap,
    roughness: 0.76,
    metalness: 0.1,
  });
  wetMaterials.push(dockMat);

  const embankment = new THREE.Mesh(new THREE.BoxGeometry(36, 1.2, 8.2), dockMat);
  embankment.position.set(0, -0.6, 2.2);
  embankment.receiveShadow = true;
  group.add(embankment);

  // Projecting wooden pile jetty platform
  const planks=new THREE.InstancedMesh(new THREE.BoxGeometry(.317,.22,3.6),mats.darkWood,44);
  for(let i=0;i<44;i++){
    planks.setMatrixAt(i,new THREE.Matrix4().makeTranslation(-5.92+i*.328,-.058+.007*Math.sin(i*7),-2.5));
    planks.setColorAt(i,new THREE.Color().setScalar(.72+.11*(i%6)));
  }
  planks.receiveShadow=true;planks.castShadow=true;group.add(planks);
  const hemp=new THREE.MeshStandardMaterial({color:0x86694a,roughness:.88});
  for(const x of [-11.1,-9.4,-7.7,-6,8.4,10.1,11.8]){
    const post=new THREE.Mesh(new THREE.CylinderGeometry(.09,.13,2.4,10),mats.darkWood);
    post.position.set(x,-.24,-1.96);group.add(post);
    for(let i=0;i<3;i++){
      const tie=new THREE.Mesh(new THREE.TorusGeometry(.105,.022,5,12),hemp);
      tie.rotation.x=1.57;tie.position.set(x,.59+i*.042,-1.96);group.add(tie);
    }
    if(x!==-6&&x!==11.8){
      const rope=new THREE.QuadraticBezierCurve3(new THREE.Vector3(x,.64,-1.96),new THREE.Vector3(x+.85,.18,-1.92),new THREE.Vector3(x+1.7,.64,-1.96));
      group.add(new THREE.Mesh(new THREE.TubeGeometry(rope,10,.026,6,false),hemp));
    }
  }

  // Timber mooring piles submerged in canal water
  for (let px = -4.8; px <= 7.8; px += 2.1) {
    const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.4, 8), mats.darkWood);
    pile.position.set(px, -0.4, -4.1);
    pile.castShadow = true;
    group.add(pile);
  }

  // ====== Moored Black-Awning Wooden Boat (泊岸乌篷木舟) ======
  const boat = new THREE.Group();
  boat.position.set(3.2, -.25, -5.8);

  const hull = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.48, 1.38), mats.darkWood);
  hull.castShadow = true;
  boat.add(hull);

  // Tapered bow & stern prows
  [-2.4, 2.4].forEach((bx) => {
    const prow = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.0, 4), mats.darkWood);
    prow.rotation.z = bx > 0 ? -Math.PI / 2 : Math.PI / 2;
    prow.rotation.y = Math.PI / 4;
    prow.position.set(bx, 0.12, 0);
    boat.add(prow);
  });

  // Arched bamboo-woven black awning canopy (乌篷)
  const awningMat = new THREE.MeshStandardMaterial({ color: 0x1e1d20, roughness: 0.92 });
  const awning = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.76, 2.2, 10, 1, false, 0, Math.PI),
    awningMat
  );
  awning.rotation.z = Math.PI / 2;
  // Cylinder's y axis runs along the boat. Local positive x rotates upward.
  awning.scale.set(1.37,1.19,1);
  for(let i=0;i<6;i++){
    const rib=new THREE.Mesh(new THREE.TorusGeometry(.769,.027,5,26,Math.PI),hemp);
    rib.rotation.y=Math.PI/2;rib.scale.y=1.37;rib.position.set(-1.4+i*.52,.25,0);
    boat.add(rib);
  }
  const spar=new THREE.Mesh(new THREE.CylinderGeometry(.032,.04,1.79,8),mats.darkWood);
  spar.position.set(1.84,1.05,0);boat.add(spar);
  const arm=new THREE.Mesh(new THREE.BoxGeometry(.53,.055,.055),mats.darkWood);
  arm.position.set(2,1.88,0);boat.add(arm);
  const rail=new THREE.Mesh(new THREE.BoxGeometry(4.6,.085,.1),hemp);
  rail.position.set(0,.24,.68);boat.add(rail);
  awning.position.set(-0.1, 0.25, 0);
  awning.castShadow = true;
  boat.add(awning);

  // Bow warm lantern
  const boatLantern = createLantern('warmRed', true, 0.7);
  boatLantern.group.position.set(2.1, 1.88, 0);
  boat.add(boatLantern.group);
  lanterns.push(boatLantern.rig);

  group.add(boat);
  ctx.assetLoader.trySwapSlotWithGlb('pier_boat', group, boat);

  // ====== Dim Yellow Old Ticket Booth (昏黄旧售票亭) ======
  const booth = new THREE.Group();
  booth.position.set(-4.6, 0, -2.9);

  const boothBody = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.75, 2.2), mats.darkWood);
  boothBody.position.y = 1.375;
  boothBody.castShadow = true;
  booth.add(boothBody);

  const boothRoof = tiledRoof(3.95,3.75,.89);
  boothRoof.position.y = 2.8;
  boothRoof.castShadow = true;
  booth.add(boothRoof);

  const ticketWindow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.85), mats.warmWindow);
  ticketWindow.position.set(0, 1.55, 1.12);
  booth.add(ticketWindow);

  const boothLight = new THREE.PointLight(0xffb859, 2.2, 8.0, 1.7);
  boothLight.position.set(0, 1.7, 1.6);
  booth.add(boothLight);

  const boothPlaqueTex = createSignboardTexture('灵佛渡口', '售票处 · 民国廿六年', 'goldBlack', ctx.maxAnisotropy);
  const boothPlaque = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.68, 0.1),
    new THREE.MeshStandardMaterial({ map: boothPlaqueTex, roughness: 0.6 })
  );
  boothPlaque.position.set(0, 2.45, 1.16);
  booth.add(boothPlaque);

  const beam=(x:number,y:number,z:number,w:number,h:number,d:number,material=mats.darkWood)=>{
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;booth.add(m);
  };
  beam(0,2.72,.07,3.45,.19,2.95);
  beam(0,.16,.12,2.94,.31,2.64,mats.greyBrick);
  beam(0,1.07,1.32,2.63,.105,.56);
  beam(0,1.015,1.52,2.53,.034,.04,mats.bronzeMetal);
  for(const dir of [-1,1]){
    const x=dir*1.31;
    beam(x,1.4,1.44,.15,2.8,.16,mats.lacquerRedWood);
    beam(x,.17,1.44,.26,.34,.26,mats.stonePlinth);
    for(let i=0;i<3;i++)beam(x,2.48+i*.09,1.44,.26+.22*i,.09,.27+.13*i);
    beam(dir*.86,1.55,1.113,.45,.86,.01,mats.warmWindow);
    for(let i=0;i<=5;i++)beam(dir*(.63+i*.094),1.55,1.144,.023,.91,.06);
    for(let i=0;i<4;i++)beam(dir*.86,1.13+i*.28,1.145,.49,.034,.054);
    const l=createLantern('warmRed',false,dir);l.group.position.set(1.65*dir,2.85,1.37);
    l.group.scale.setScalar(.82);booth.add(l.group);lanterns.push(l.rig);
  }
  for(let i=0;i<14;i++)beam(-1.17+.18*i,.67,1.116,.154,.64,.05,i%4===0?mats.lacquerRedWood:mats.darkWood);
  for(let i=0;i<4;i++)beam(.38,1.14+.017*i,1.37,.28,.015,.15,mats.plasterWall);
  beam(0,1.88,1.17,1.08,.18,.08);
  for(let i=0;i<20;i++)beam(-.51+i*.054,1.87,1.21,.02,.23,.02,hemp);
  const tickets=createSignboardTexture('船 票','每位铜元二枚','goldBlack',ctx.maxAnisotropy);
  const tag=new THREE.Mesh(new THREE.BoxGeometry(.63,.38,.031),new THREE.MeshStandardMaterial({map:tickets,roughness:.8}));
  tag.position.set(-.62,.71,1.21);tag.rotation.z=.075;booth.add(tag);
  const windowScreen=new THREE.Mesh(new THREE.PlaneGeometry(1.08,.58),new THREE.MeshStandardMaterial({
    map:createLatticeWindowTexture(ctx.maxAnisotropy,true), emissive:0xaa5611,emissiveIntensity:.37
  }));
  windowScreen.position.set(0,1.45,1.132);booth.add(windowScreen);
  group.add(booth);
  ctx.assetLoader.trySwapSlotWithGlb('pier_ticket_booth', group, booth);

  // Spirit Vision ghostly talismans hovering above water
  const talTex = createTalismanDecalTexture('摆渡无归');
  [-1.8, 3.2, 7.0].forEach((tx, idx) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.45, 0.92),
      new THREE.MeshBasicMaterial({ map: talTex, transparent: true, side: THREE.DoubleSide })
    );
    m.position.set(tx, 1.1 + idx * 0.25, -6.4);
    m.visible = false;
    group.add(m);
    spiritOnlyObjects.push(m);
  });

  // Note: 3-state Boatman Lao Jiang NPC is spawned dynamically by TownEngine.

  // Weeping willows & foreground mooring bollards
  for(const x of [-10.8,10.8]){
    const bank=new THREE.Mesh(new THREE.BoxGeometry(9.5,1.4,3.3),mats.greyBrick);
    bank.position.set(x,-.72,-3.5);group.add(bank);
    const edge=new THREE.Mesh(new THREE.BoxGeometry(9.6,.12,3.3),mats.stonePlinth);
    edge.position.set(x,-.04,-3.5);group.add(edge);
  }
  const w1 = createStylizedTree('willow', mats);
  w1.position.set(-8.6, -.035, -2.87);
  group.add(w1);

  // Keep the arrival point and booth clear of full-height foreground columns.
  for(const px of [-11.5,9.4]){
    const reeds=createStylizedTree('willow',mats);
    reeds.scale.setScalar(.8);reeds.position.set(px,-.035,-4.2);group.add(reeds);
  }
  const boothMarker = createHotspotMarker(0xe0bd78);
  boothMarker.position.set(-4.6, 4.06, -1.8);
  group.add(boothMarker);

  return {
    group,
    bounds: { minX: -10.8, maxX: 10.8, minZ: -3.2, maxZ: 3.1 },
    constrain: p=>{
      const rear=p.x < -2.95 || p.x>7.94 ? -1.52 : -3.2;
      p.z=Math.max(rear,p.z);
      if(Math.abs(p.x+4.6)<1.7)p.z=Math.max(p.z,-.98);
    },
    getGroundHeight: (x,z) => x>=-6.07&&x<=8.32&&z<-.7?.054:0,
    wetMaterials,
    spiritOnlyObjects,
    lanterns,
    npcBillboards,
    update: (elapsed: number, _delta: number, isSpirit: boolean) => {
      // Gentle boat bobbing & roll on canal water
      boat.position.y = -.25 + Math.sin(elapsed * 1.45) * 0.06;
      boat.rotation.z = Math.sin(elapsed * 1.1) * 0.025;
      wave.offset.y=.035*Math.sin(elapsed*.67);wave.offset.x=elapsed*.004;
      waterMat.color.setHex(isSpirit ? 0x1c1116 : 0x15252c);
      boothMarker.rotation.y = elapsed * 1.3;
      boothMarker.position.y = 4.06 + Math.sin(elapsed * 2.0) * 0.08;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
    },
  };
}
