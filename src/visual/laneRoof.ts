import * as T from 'three'
import {ShopMesh, tiledEave, type Finishes} from './shopDetails'

// Side elevations wind around the alley entrance. Tiled hips overhang the
// wall and shade the timber beam beneath them.
export function laneRoof(scene:T.Scene,m:Finishes){
  const timber=new ShopMesh(true),tile=new ShopMesh(),stone=new ShopMesh(false,.7)
  const faces=new T.Scene()
  for(const s of [-1,1]){
    const y=s<0?3.63:3.96
    for(const batch of [timber,tile,stone])batch.place(1,-s*2.785,15.50)
    tiledEave(tile,timber,3.24,y,.73,false)
    timber.box(0,y-.34,.008,3,.18,.19,.68)
    timber.box(0,y-.51,.008,3,.075,.17,.62)
    for(const i of [-1,1]){
      const x=i*1.26
      timber.column(x,.105,.3,y-.22,.099,.82)
      timber.brace(x,y-.79,.076,.48,.47,.06)
      stone.box(x,.278,.123,.27,.42,.24,.91)
    }
    for(let i=0;i<9;i++){
      stone.box(0,.385+i*.238,.034,2.83,.222,.054,.35+.11*Math.sin(i))
    }
    for(const d of [-1,1]) {
      timber.box(d*.48,y-1.49,.098,.091,1.45,.1,.83)
      timber.box(d*.53,y-1.49,.083,.061,1.52,.065,.71)
    }
    timber.box(0,y-.793,.1,1.23,.134,.14,.78)
    timber.box(0,y-2.21,.12,1.21,.105,.18,.78)
    for(let i=-4;i<=4;i++)timber.box(i*.098,y-1.46,.075,.029,1.36,.09,.9)
    for(let i=0;i<3;i++) timber.box(0,y-1.05-i*.46,.087,.94,.043,.085,.7)
  }
  tile.commit(faces,m.roof,'alleyTile');timber.commit(faces,m.wood,'alleyBeam')
  stone.commit(faces,m.stone,'alleyStone')
  for(const child of [...faces.children]){child.rotation.y=Math.PI/2;scene.add(child)}
  const t=new ShopMesh(true),roof=new ShopMesh()
  for(const s of [-1,1]){
    const y=s<0?3.63:3.96
    for(let i=0;i<4;i++){
      const z=-17.5-i*4
      t.place(s,z,1.3);roof.place(s,z,1.3)
      tiledEave(roof,t,4,y-.02+Math.sin(i)*.12,.44,false)
      t.box(0,3.045,.025,4,.152,.19,.52)
      t.box(0,3.195,.048,4,.052,.22,.71)
      for(const k of [-1.79,1.72])t.brace(k,2.85,.04,.33,.51,.047)
    }
  }
  t.commit(scene,m.wood,'laneRafters');roof.commit(scene,m.roof,'laneEaves')
  const far=new ShopMesh(),farWood=new ShopMesh(true)
  far.place(1,0,29.65);farWood.place(1,0,29.65)
  tiledEave(far,farWood,4.3,3.71,.9,true)
  farWood.box(0,3.33,.08,3.8,.22,.33,.61)
  for(let i=-5;i<=5;i++)farWood.box(i*.27,1.7,.14,.174,3.32,.15,.64)
  const end=new T.Scene()
  far.commit(end,m.roof,'endTile');farWood.commit(end,m.wood,'endShutter')
  for(const child of [...end.children]){child.rotation.y=Math.PI/2;scene.add(child)}
}

