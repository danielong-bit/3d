import { InkMap } from './InkMap';
import React, { useEffect, useRef, useState } from 'react';
import { X, Minus, Plus, Navigation } from 'lucide-react';
import { WORLD_ZONES, ZoneConfig, ZoneId } from '../../data/worldMap';
import { useGameStore } from '../../store/gameStore';
import { audioSynth } from '../../engine/audioSynth';

export const TownMapModal: React.FC = () => {
  const { state, teleportToZone, closeOverlay, dispatch } = useGameStore();
  const [selectedZoneId, setSelectedZoneId] = useState<ZoneId>(state.currentZone);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom,setZoom] = useState(1);
  const moved = useRef(false);
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  // Allow WASD panning inside the map scroll
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const step = 36;
      if (e.code === "Equal") setZoom(z=>Math.min(2.5,z+.25));
      if (e.code === "Minus") setZoom(z=>Math.max(1,z-.25));
      if (e.code === 'KeyW' || e.code === 'ArrowUp') {
        setPan((p) => ({ ...p, y: Math.min(130*zoom*1.9, p.y + step) }));
      } else if (e.code === 'KeyS' || e.code === 'ArrowDown') {
        setPan((p) => ({ ...p, y: Math.max(-130*zoom*1.9, p.y - step) }));
      } else if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
        setPan((p) => ({ ...p, x: Math.min(160*zoom*1.9, p.x + step) }));
      } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        setPan((p) => ({ ...p, x: Math.max(-160*zoom*1.9, p.x - step) }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoom]);

  const mysteryHouseVisible =
    state.schoolIronGateUnlocked || state.discoveredZones.includes('zone_4_mystery_house');

  const visibleZones = WORLD_ZONES.filter((z) =>
    z.hiddenUntilUnlocked ? mysteryHouseVisible : true
  );

  const selectedZone: ZoneConfig =
    visibleZones.find((z) => z.id === selectedZoneId) ?? visibleZones[0];

  const discoveredCount = visibleZones.filter(z=>state.discoveredZones.includes(z.id)).length;
  const totalZones = WORLD_ZONES.length;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    moved.current=false;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if(!moved.current && Math.hypot(dx,dy)<4)return;
    moved.current=true;
    setPan({
      x: Math.max(-180*zoom*1.9, Math.min(180*zoom*1.9, dragRef.current.origX + dx)),
      y: Math.max(-140*zoom*1.9, Math.min(140*zoom*1.9, dragRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleTeleport = (zone: ZoneConfig) => {
    if (!zone.has3DScene) {
      audioSynth.playChime('locked');
      dispatch({
        type: 'SET_TOAST',
        message: `【${zone.codeNumber} ${zone.name}】已纳入灵佛镇九区拓扑，将于后续内容包开放 3D 实景。`,
      });
      return;
    }
    audioSynth.playChime('paper');
    teleportToZone(zone.id);
    dispatch({
      type: 'SET_TOAST',
      message: `已抵临 ${zone.codeNumber} ${zone.name}`,
    });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-4 md:p-6 pointer-events-auto"
      role="dialog"
      aria-label="灵佛镇·全域城镇舆图"
    >
      <div
        className="parchment-scroll relative w-full max-w-[1140px] h-[min(740px,90vh)] flex flex-col overflow-hidden"
        style={{ borderRadius: '6px' }}
      >
        {/* Top Scroll Header */}
        <div className="flex items-center justify-between gap-6 px-6 py-4 border-b border-[#a88452]/35 bg-[#16100c]">
          <div className="flex items-baseline gap-4 min-w-0">
            <h2 className="text-[20px] font-bold tracking-[0.2em] text-[#ecd7b2] whitespace-nowrap">
              灵佛镇·全域城镇舆图
            </h2>
            <span className="text-[12px] text-[#a68f6f] whitespace-nowrap hidden sm:inline">
              探索度 <strong className="font-mono-num text-[#dfc086]">{discoveredCount}/{totalZones}</strong>
              <span className="mx-2 text-[#5c4b36]">·</span>
              当前第 <strong className="font-mono-num text-[#dfc086]">{state.currentAct}</strong> 幕
              <span className="mx-2 text-[#5c4b36]">·</span>
              拖动移览 · 双击地点前往
            </span>
          </div>

          <button
            type="button"
            onClick={closeOverlay}
            className="px-3 py-1.5 flex items-center gap-1.5 text-[12px] text-[#d6be96] border border-[#8f7047]/50 hover:border-[#d9b273] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            style={{ borderRadius: '3px' }}
          >
            <X className="w-3.5 h-3.5" />
            <span>收起舆图 (M / ESC)</span>
          </button>
        </div>

        {/* Main Body: Left Scroll Canvas + Right Zone Detail Sidebar */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-0">
          {/* Interactive Hand-Drawn Scroll Map Viewport */}
          <div
            className="relative flex-1 min-h-0 touch-none overflow-hidden cursor-grab active:cursor-grabbing bg-[#1b1510]"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
          >
            {/* Pannable Hand-Painted Ink Map SVG */}
            <div
              className="w-full h-full flex items-center justify-center transition-transform duration-75"
              style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
            >
              <svg
                viewBox="0 0 1000 680"
                className="w-full h-full max-w-[940px] max-h-[620px] select-none"
              >
                <InkMap visible={mysteryHouseVisible}/>
                {/* 9 Zone Nodes */}
                {visibleZones.map((zone) => {
                  const {mapX:x,mapY:y}=zone;
                  const isCurrent = state.currentZone === zone.id;
                  const isSelected = selectedZone.id === zone.id;


                  return (
                    <g
                      key={zone.id}
                      role="button"
                      aria-label={zone.shortName}
                      tabIndex={0}
                      onKeyDown={e=>{
                        if(e.key==='Enter'||e.key===' '){
                          e.preventDefault();
                          setSelectedZoneId(zone.id);
                        }
                      }}
                      transform={`translate(${x}, ${y})`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if(!moved.current)setSelectedZoneId(zone.id);
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        if(!moved.current)handleTeleport(zone);
                      }}
                      className="cursor-pointer hover:brightness-125"
                    >
                      <rect x="-86" y="-77" width="172" height="102" fill="transparent"/>
                      <path d="M-79 -11L-72 -19H72L79 -11V11L72 19H-72L-79 11Z"
                        fill={isCurrent?'#8a2418':isSelected?'#413323':'#f9e9bf'}
                        stroke={isSelected?'#bc602e':'#483623'} strokeWidth={isSelected?4:2}/>
                      <text y="7" textAnchor="middle" fill={isSelected||isCurrent?'#f7e5b8':'#402d1d'}
                        fontSize="21" fontWeight="bold" fontFamily="KaiTi,serif">
                        {zone.codeNumber} {zone.shortName}
                      </text>
                      {isCurrent&&<g transform="translate(0 34)">
                        <rect x="-40" y="-14" width="80" height="25" fill="#8a2418"/>
                        <text textAnchor="middle" y="4" fill="#fff1cd" fontSize="16">在此处</text>
                      </g>}
                    </g>
                  );
                })}
              </svg>
            </div>
            <div className="absolute bottom-1 right-2 flex items-center bg-[#19110a]/90 border border-[#a88452]/50 text-[#ebcf98] text-xs"
              onPointerDown={e=>e.stopPropagation()}>
              <button aria-label="缩小" className="cursor-pointer p-2 disabled:opacity-40" disabled={zoom<=1}
                onClick={()=>setZoom(z=>Math.max(1,z-.25))}><Minus size={15}/></button>
              <button title="复位" className="cursor-pointer px-2 py-1 font-mono-num"
                onClick={()=>{setPan({x:0,y:0});setZoom(1)}}>{Math.round(zoom*100)}% · 复位</button>
              <button aria-label="放大" className="cursor-pointer p-2 disabled:opacity-40" disabled={zoom>=2.5}
                onClick={()=>setZoom(z=>Math.min(2.5,z+.25))}><Plus size={15}/></button>
            </div>
          </div>

          {/* Right Detail & Quick-Teleport Panel */}
          <aside className="w-full max-h-[31%] lg:max-h-none lg:w-[310px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#a88452]/30 bg-[#140f0c] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-4 overflow-y-auto antique-scroll pr-1">
              <div>
                <div className="text-[11px] text-[#9e8664] tracking-widest mb-1">
                  {selectedZone.compass}
                  <span className="mx-1.5">·</span>
                  {state.currentZone===selectedZone.id?'当前所在':state.discoveredZones.includes(selectedZone.id)?'曾到访':'尚未到访'}
                </div>
                <h3 className="text-[19px] font-bold text-[#f2e2c4] tracking-wider">
                  {selectedZone.codeNumber} {selectedZone.name}
                </h3>
                <p className="text-[12px] text-[#bda37b] mt-1">{selectedZone.subtitle}</p>
              </div>

              <div className="h-px bg-[#8f7047]/30" />

              <p className="text-[13px] leading-relaxed text-[#d9cbb5]">
                {selectedZone.description}
              </p>

              {/* Current Main Quest Objective */}
              <div className="pt-3 border-t border-[#8f7047]/30">
                <div className="text-[11px] text-[#b3956b] tracking-wider mb-1.5">
                  当前主线线索
                </div>
                <p className="text-[12px] leading-relaxed text-[#e6d6bc]">
                  {state.currentAct === 1
                    ? '【第 1 幕】前往【① 主要大街】夹道暗巷，用老式油灯斜照法线暗墙，取出《镇民许愿名册残页》。'
                    : state.currentAct === 2
                      ? '【第 2 幕】可先回【⑤ 林家老宅】正堂供桌排列牌位查探身世，并前往【⑥ 纸扎铺】完成深度辨伪与五方红线朱砂阵，取得【生锈铁钥匙】与【朱砂黄符】。'
                      : state.currentAct === 3
                        ? !state.schoolIronGateUnlocked
                          ? '【第 3 幕】携【生锈铁钥匙】前往【③ 古镇学校】操场西端，打开封锁铁门进入隐藏的【④ 神秘老宅】！'
                          : '【第 3 幕】进入【④ 神秘老宅】书案拼合智净残经并破解“极乐在心”佛匣锁，破除古刹第 1 道血封。'
                        : state.currentAct === 4
                          ? '【第 4 幕】先赴【⑧ 荒山乱葬岗】按年份点亮无名木牌白灯笼取得【镇魂铜铃】；再赴【② 密宗古刹】内院青铜香炉燃【残香】现古篆，入后院古井以【朱砂黄符】与【镇魂铜铃】破除第 2 道血封。'
                          : '【第 5 幕】古刹两道血封已碎，大雄宝殿巍峨殿门轰然洞开！手握【镇心佛钥】前往【② 密宗古刹】大雄宝殿，迎接终章极乐之梦。'}
                </p>
              </div>
            </div>

            {/* Teleport CTA */}
            <div className="space-y-2 pt-2 border-t border-[#8f7047]/30">
              {selectedZone.id === state.currentZone ? (
                <button
                  type="button"
                  onClick={closeOverlay}
                  className="w-full py-2.5 px-4 text-[13px] tracking-widest text-[#e9d7b6] bg-[#2a2018] border border-[#a88452]/55 hover:border-[#e0bc7d] transition-colors cursor-pointer"
                  style={{ borderRadius: '3px' }}
                >
                  留在此处继续探索
                </button>
              ) : selectedZone.has3DScene ? (
                <button
                  type="button"
                  onClick={() => handleTeleport(selectedZone)}
                  className="w-full py-2.5 px-4 flex items-center justify-center gap-2 text-[13px] font-semibold tracking-widest text-[#19110a] bg-[#cfa45f] hover:bg-[#e2ba74] transition-colors cursor-pointer"
                  style={{ borderRadius: '3px' }}
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>快速传送至 {selectedZone.shortName}</span>
                </button>
              ) : (
                <div className="text-center py-2 px-3 text-[12px] text-[#8c785c] border border-[#5e4c36]/40 bg-[#1a130e]">
                  此处暂不可前往
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
