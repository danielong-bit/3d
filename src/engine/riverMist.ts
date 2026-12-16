import * as THREE from 'three';

// Depth-separated ridges and a riverside roof line. Each district gets its own skyline.
export function ridge(far:boolean, seed:number){
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const el=document.createElement('canvas');el.width=3072;el.height=640;
  const c=el.getContext('2d')!;
  function glow(x:number,y:number,r:number,col:string){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function line(x:number,y:number,u:number,v:number,color:string,width=1){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  }
  if(far){
    const g=c.createLinearGradient(0,0,0,515);
    g.addColorStop(0,'#192938');g.addColorStop(.6,'#7897ab');g.addColorStop(1,'#99b6b8');
    c.fillStyle=g;c.fillRect(0,0,3072,640);
    glow(1590,224,200,'#fff5ce77');
    for(let k=0;k<4;k++){
      const a=rand()*7;
      let noise=0;
      for(let x=0;x<3072;x++){
        noise=noise*.95+rand()*4-2;
        const y=220+k*70+Math.sin(x*.008+a)*69+Math.cos(x*.021+a)*22+Math.sin(x*.054)*5+noise;
        c.fillStyle=['#587384','#445e72','#344e60','#263f51'][k];
        c.fillRect(x,y,1,640);
        if(rand()<.21){
          const h=3+rand()*18;
          for(let j=0;j<5;j++)c.fillRect(x-j*.7,y-h+j*h/5,1+1.4*j,h/4);
        }
      }
      for(let i=0;i<35;i++){c.save();c.scale(1,.22);glow(rand()*3072,(250+70*k+rand()*100)/.22,90+rand()*240,'#9bb3b95e');c.restore()}
    }
  }else{
    for(let row=0;row<2;row++){
      const ink=row?'#0f1f2a':'#243c4c';
      for(let x=-50;x<3150;){
        const w=64+rand()*138, y=393+row*67+rand()*75, levels=rand()<.055?5:1;
        c.fillStyle=ink;c.fillRect(x,y,w,640-y);
        for(let j=0;j<levels;j++){
          const width=w*(1-.1*j), left=x+(w-width)*.5, base=y-34*j;
          const mid=x+w/2;
          c.fillStyle=ink;c.fillRect(left+width*.15,base-15,width*.7,40);
          for(let q=left+.22*width;q<left+width*.82;q+=15){
            if(rand()<.28){
              glow(q,base+16,22,'#ef9f495c');c.fillStyle=rand()<.4?'#efb775':'#b47c50';
              for(let u=0;u<3;u++)c.fillRect(q+u*3,base+11,2,9);
            }
          }
          c.fillStyle=ink;c.beginPath();c.moveTo(left-15,base-18);
          c.quadraticCurveTo(left+width*.16,base-3,mid-width*.22,base-37);
          c.lineTo(mid+width*.22,base-37);
          c.quadraticCurveTo(left+width*.84,base-3,left+width+15,base-18);
          c.lineTo(left+width,base+3);c.lineTo(left,base+3);c.fill();
          line(left-12,base-15,left,base+1,'#435761',1.5);
          line(mid-width*.25,base-37,mid+width*.25,base-37,'#4a6270',3);
          for(let q=-.46;q<.47;q+=.045)line(mid+q*width,base-32+45*q*q*2,mid+q*width*1.1,base,'#ffffff0c');
          if(levels>1)line(mid,base-36,mid,base-68,ink,3);
        }
        if(rand()<.3){
          line(x,535,x+7,y-79,ink,5);
          for(let i=0;i<100;i++){
            const dx=rand()*60-30, ry=y-93+Math.abs(dx)+rand()*75;
            c.fillStyle=ink;c.fillRect(x+dx,ry,4+rand()*15,rand()*10);
          }
        }
        x+=w-3;
      }
    }
    const g=c.createLinearGradient(0,410,0,624);g.addColorStop(0,'#42607200');g.addColorStop(1,'#496677ce');
    c.fillStyle=g;c.fillRect(0,380,3072,260);
  }
  const tex=new THREE.CanvasTexture(el);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}

export function mistTexture(){
  const el=document.createElement('canvas');el.width=1024;el.height=128;
  const ctx=el.getContext('2d')!;
  ctx.scale(1,.27);
  for(let i=0;i<92;i++){
    const x=(i*7919)%1024,y=235+64*Math.cos(x*.021)+45*Math.sin(i);
    const g=ctx.createRadialGradient(x,y,0,x,y,95+i%68);g.addColorStop(0,'#d3edff20');g.addColorStop(1,'#d3edff00');
    ctx.fillStyle=g;ctx.fillRect(x-180,y-180,360,360);
  }
  const t=new THREE.CanvasTexture(el);t.colorSpace=THREE.SRGBColorSpace;return t;
}
