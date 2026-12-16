import React from 'react';
import { WORLD_ZONES } from '../../data/worldMap';

// The ink paths follow the playable portals. Their endpoints also anchor the labels.
const bends:Record<string,string>={
  '19':'C 291 359 250 428','15':'Q 443 480','16':'Q 549 444',
  '13':'C 375 311 316 375','12':'C 705 305 424 236',
  '56':'Q 394 572','59':'Q 247 566','67':'Q 639 496',
  '34':'Q 154 246','78':'C 778 416 899 392','28':'C 747 123 714 296',
};

function roads(visible:boolean){
  const paths:string[]=[];
  for(const a of WORLD_ZONES)for(const b of WORLD_ZONES){
    if(!visible&&(a.hiddenUntilUnlocked||b.hiddenUntilUnlocked))continue;
    const pair=a.id.split('_')[1]+b.id.split('_')[1];
    if(pair[0]>=pair[1]||!a.portals.some(p=>p.targetZone===b.id))continue;
    paths.push('M'+a.mapX+' '+a.mapY+' '+(bends[pair]||'L')+' '+b.mapX+' '+b.mapY);
  }
  return paths.join(' ');
}

const range=(length:number)=>Array.from({length},(_,i)=>i);
const noise=(n:number)=>Math.abs(Math.sin(n*52.725)*4091.41)%1;
function ridge(seed:number,y:number,height:number){
  const strokes=range(251).map(i=>{
    const n=i+seed;
    const top=1+.42*Math.sin(n*.114)+.26*Math.sin(n*.29)+.1*Math.cos(n*.7)+.08*noise(n);
    return [4*i,Math.round(y-height*top)];
  });
  return <g key={seed} opacity={seed===12?.49:.84}>
    <path d={'M'+strokes.join(' L')+' V'+y+' H0 Z'} fill="url(#lf-mist)"/>
    {strokes.map(([x,t],i)=><path key={i} d={`M${x} ${t}l-7 15 -12 ${6+noise(i)*32} -26 29`}
      fill="none" stroke="#213730" strokeWidth={.3+noise(i+1)*3} opacity={noise(i)*.34}/>)}
  </g>
}

function grove(cx:number,cy:number,size:number,seed:number){
  return <g key={seed} transform={`translate(${cx} ${cy}) scale(${size})`}>
    <ellipse rx="60" ry="11" fill="#6c6743" opacity=".16"/>
    {range(10).map(i=><use key={i} href="#lf-pine" opacity={.5+i*.05}
      transform={`translate(${noise(i+seed)*98-49} ${i*2-14}) scale(${.43+noise(i+seed+15)*.68})`}/>)}
  </g>
}

const canal='M-20 624 Q129 580 228 621 T441 632 Q534 600 606 605 Q692 612 663 500 C592 332 958 451 964 224 Q964 70 1030 66';
const groves=[
  [80,237,1.4],[147,262,.88],[299,295,.7],[368,210,.98],[468,183,.8],[526,127,.77],[685,144,1.02],
  [799,191,.63],[904,267,.72],[702,313,.8],[60,410,1.19],[227,494,.79],[390,498,.67],
  [585,527,.69],[422,589,.45],[895,539,1.66],[968,471,.88],[42,562,1.1],[976,660,1.7],
];

export const InkMap=React.memo(function InkMap({visible}:{visible:boolean}){
  const road=roads(visible);
  return <g pointerEvents="none" strokeLinejoin="round" strokeLinecap="round">
    <defs>
      <radialGradient id="lf-paper" r="73%"><stop stopColor="#f7e7bc"/><stop offset=".74" stopColor="#e1c89a"/><stop offset="1" stopColor="#a37b53"/></radialGradient>
      <linearGradient id="lf-mist" x2="0" y2="1"><stop stopColor="#253e37"/><stop offset=".56" stopColor="#5e7866" stopOpacity=".65"/><stop offset="1" stopColor="#9a976e" stopOpacity="0"/></linearGradient>
      <linearGradient id="lf-river" x2="0" y2="1"><stop stopColor="#799785"/><stop offset="1" stopColor="#346665"/></linearGradient>
      <filter id="lf-grain" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".47" numOctaves="3" stitchTiles="stitch"/>
        <feColorMatrix type="saturate" values="0"/>
      </filter>
      <g id="lf-pine">
        <path d="M-2 0L2 -18L-1 -42L4 -70L2 -41L5 -19L2 1Z" fill="#352d23"/>
        {range(9).map(i=><g key={i} transform={`translate(1 ${-71+i*6}) scale(${(i%2?-1:1)*(.28+i*.105)} ${.6+i*.04})`}>
          <path d="M0 6L14 0" stroke="#302f23" strokeWidth="2"/>
          <path d="M-5 0L-9 -2L0 -3L-2 -6L4 -6L7 -10L10 -7L14 -11L16 -7L19 -9L24 -4L31 -5L27 -1L32 0Q17 4 -5 0" fill={i%3?'#264335':'#495939'}/>
        </g>)}
      </g>
      <g id="lf-roof" stroke="#362e25" strokeWidth="1.4">
        <path d="M-47 -6Q-34 -1 -27 -20L27 -20Q34 -1 47 -6Q42 6 0 5T-47 -6" fill="#37423c"/>
        {range(15).map(i=><path key={i} d={`M${(i-7)*3.6} -19l${(i-7)*1.35} ${23-Math.abs(i-7)*.65}`} stroke="#b6ae88" opacity=".65" strokeWidth="1"/>)}
        <path d="M-34 -23Q-30 -19 0 -20T34 -23M-45 -4Q0 7 45 -4" fill="none" stroke="#a99e78" strokeWidth="2"/>
      </g>
      <g id="lf-house" stroke="#473c2d" strokeWidth="1.5">
        <path d="M-40 1l71 -8 21 6 -69 6Z" fill="#413e28" opacity=".34"/>
        <path d="M-35 0V-33H35V0Z" fill="#f2dfb1"/>
        <path d="M-34 -29h68v7h-68ZM-8 0v-22H8V0" fill="#883827"/>
        {[-29,17].map(x=><path key={x} transform={`translate(${x} -19)`} d="M0 0h12v13H0ZM6 0v13M0 6h12" fill="#cf9952"/>)}
        <use href="#lf-roof" y="-31"/>
        {[-35,35].map(x=><ellipse key={x} cx={x} cy="-17" rx="4.5" ry="6" fill="#c34527"/>)}
      </g>
      <g id="lf-boat" stroke="#2f3128" strokeWidth="1.7">
        <path d="M-44 -10Q0 0 44 -11L30 1H-30Z" fill="#744932"/>
        <path d="M-22 -7Q-20 -21 -13 -21H12Q19 -19 20 -7Z" fill="#a88352"/>
        <path d="M3 -7Q10 -34 20 -7ZM-12 -8Q-10 -19 -5 -21M-2 -7Q0 -19 5 -21M-39 4L-21 -20" fill="#37342b"/>
      </g>
    </defs>
    <rect width="1000" height="680" fill="url(#lf-paper)"/>
    {ridge(12,186,106)}
    <circle cx="400" cy="72" r="35" fill="#b63f28" opacity=".82"/>
    {ridge(68,260,129)}
    {range(11).map(i=><path key={i} d={`M${298+noise(i)*230} ${46+noise(i+20)*66}q5 -1 7 4q2 -6 9 -6`} fill="none" stroke="#3d4238" strokeWidth="1.6"/>)}
    {range(60).map(i=><path key={i} d={`M${noise(i)*1000} ${noise(i+40)*500+107}q40 -7 98 1t82 -5`} stroke="#a0713c" opacity=".22" fill="none"/>)}
    <g fill="none">
      <path d={canal} stroke="#726848" strokeWidth="68"/>
      <path d={canal} stroke="#eed49e" strokeWidth="64"/>
      <path d={canal} stroke="url(#lf-river)" strokeWidth="57"/>
      {range(8).map(i=><path key={i} d={canal} transform={`translate(${i*4-14} ${i*4-14})`} stroke="#fbefcd" strokeDasharray="24 11 6 19" strokeDashoffset={noise(i)*50} opacity=".45"/>)}
    </g>
    {groves.map(([x,y,s],i)=>grove(x,y,s,i))}
    {!visible&&grove(218,173,1.22,26)}
    <g fill="none">
      <path d={road} stroke="#a8814e" strokeWidth="17"/>
      <path d={road} stroke="#faebc6" strokeWidth="14"/>
      <path d={road} stroke="#89432b" strokeWidth="3" strokeDasharray="3 10"/>
    </g>
    <g transform="translate(666 528) rotate(-5)" stroke="#534737" fill="#d2b68e" strokeWidth="2">
      <path d="M-51 7Q0 -44 51 7V17H34Q0 -19 -34 17H-51Z"/>
      <path d="M-47 1Q0 -48 47 1M-46 -8V8M-23 -23V-4M0 -30V-11M23 -23V-4M46 -8V8" fill="none" strokeWidth="4"/>
    </g>
    <use href="#lf-boat" transform="translate(312 636) scale(.76)"/>
    <use href="#lf-boat" transform="translate(804 396) rotate(-12) scale(.56)"/>
    <use href="#lf-boat" transform="translate(694 581) rotate(-15)"/>
    <g transform="translate(600 119)">
      {range(4).map(i=><use href="#lf-house" key={i} transform={`translate(-62 ${-18*i}) scale(${.57-.06*i} .5)`}/>)}
      <path d="M-62 -78v-22" stroke="#46312a" strokeWidth="3"/>
      <use href="#lf-house" transform="scale(1.36 1.2)"/>
      <use href="#lf-roof" transform="translate(0 -61) scale(.96 .81)"/>
    </g>
    {visible&&<g transform="translate(245 142)"><use href="#lf-house" y="-27"/><use href="#lf-house"/><use href="#lf-pine" transform="translate(-42 0) scale(.8)"/></g>}
    <g transform="translate(210 289)" stroke="#5a4533" strokeWidth="2">
      <path d="M-59 0v-56h38l21 -11 21 11h38V0Z" fill="#d1ae78"/>
      {range(7).map(i=><path key={i} transform={`translate(${i*16-96/2} 0)`} d="M-5 0v-17a5 5 0 0 1 10 0V0ZM-5 -29v-14a5 5 0 0 1 10 0v14Z" fill="#4a4634"/>)}
      <path d="M-63 -26H63M-63 -55H63M78 0V-76" fill="none" strokeWidth="3"/>
      <path d="M78 -76l26 6 -26 8Z" fill="#a93926"/>
    </g>
    {range(9).map(i=><use key={i} href="#lf-house" transform={`translate(${398+i%3*69+Math.floor(i/3)*11} ${293+Math.floor(i/3)*33-i%3*4}) scale(${.64+i*.034})`}/>)}
    <g transform="translate(165 516)" stroke="#574a36">
      <path d="M-35 0V-38H35V0M-48 -24H48" fill="none" strokeWidth="8"/>
      <use href="#lf-roof" y="-41"/>
      <use href="#lf-roof" transform="translate(0 -58) scale(.58)"/>
    </g>
    <use href="#lf-house" transform="translate(325 498) scale(1.25)"/>
    <use href="#lf-house" transform="translate(520 529) scale(1.08 1.2)"/>
    <use href="#lf-house" transform="translate(765 487) scale(.91 .83)"/>
    <g transform="translate(835 272)" stroke="#43342a">
      <path d="M-9 0L0 -43L-33 -60L-50 -59L-31 -64L-40 -87L-28 -68L0 -51L-7 -93L8 -63L32 -80L38 -100L36 -79L55 -82L31 -74L9 -54L8 0Z" fill="#423f2f"/>
      <path d="M-26 -63l3 22M26 -71l-2 19" stroke="#aa3724" strokeWidth="4"/>
      {range(7).map(i=><path key={i} d="M-6 0v-15q6 -6 12 0V0ZM0 -11v7" fill="#958875" transform={`translate(${i*17-51} ${noise(i)*16}) rotate(${noise(i+2)*32-16})`}/>)}
    </g>
    <g fontFamily="KaiTi,serif" fontWeight="bold" fill="#32291d" textAnchor="middle">
      <text x="65" y="72" fontSize="44">灵<tspan x="65" dy="49">佛</tspan><tspan x="65" dy="49">镇</tspan></text>
      <rect x="49" y="183" width="32" height="31" fill="#9c3926"/>
      <text x="65" y="205" fontSize="14" fill="#efdeb8">舆图</text>
      <text x="514" y="661" fontSize="17" letterSpacing="12">青雾运河</text>
    </g>
    <rect width="1000" height="680" filter="url(#lf-grain)" opacity=".29" style={{mixBlendMode:'multiply'}}/>
    {[10,15].map(i=><rect key={i} x={i} y={i} width={1000-2*i} height={680-2*i} stroke="#705633" strokeWidth={i===10?3:1} fill="none"/>)}
  </g>
});
