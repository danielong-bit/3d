import React, { useEffect, useRef, useState } from 'react';
import { X, Minus, Plus, Navigation, Footprints } from 'lucide-react';
import { InkMap } from './InkMap';
import { WORLD_ZONES, ZoneConfig, ZoneId } from '../../data/worldMap';
import { isOutdoorZone, worldToMapPixel, ZONE_WORLD_ANCHORS } from '../../data/openWorld.data';
import { useGameStore } from '../../store/gameStore';
import { audioSynth } from '../../engine/audioSynth';
import type { TownEngine } from '../../engine/TownEngine';

const actQuestObjective = (act: number, gateOpen: boolean) =>
  act === 1 ? '【第 1 幕】前往【① 主要大街】夹道暗巷，用老式油灯斜照法线暗墙，取出《镇民许愿名册残页》。' :
  act === 2 ? '【第 2 幕】可先回【⑤ 林家老宅】正堂供桌排列牌位查探身世，并前往【⑥ 纸扎铺】完成深度辨伪与五方红线朱砂阵，取得【生锈铁钥匙】与【朱砂黄符】。' :
  act === 3 ? (gateOpen ? '【第 3 幕】直接穿过敞开的围墙铁门走入【④ 神秘老宅】，拼合智净残经并破解“极乐在心”佛匣锁，破除古刹第 1 道血封。' : '【第 3 幕】携【生锈铁钥匙】前往【③ 古镇学校】北墙尽头，打开封锁铁门进入隐藏的【④ 神秘老宅】！') :
  act === 4 ? '【第 4 幕】先赴【⑧ 荒山乱葬岗】按年份点亮无名木牌白灯笼取得【镇魂铜铃】；再赴【② 密宗古刹】内院青铜香炉燃【残香】现古篆，入后院古井以【朱砂黄符】与【镇魂铜铃】破除第 2 道血封。' :
  '【第 5 幕】古刹两道血封已碎，大雄宝殿巍峨殿门轰然洞开！手握【镇心佛钥】前往【② 密宗古刹】大雄宝殿，迎接终章极乐之梦。';

export const TownMapModal: React.FC<{ engine?: TownEngine | null }> = ({ engine }) => {
  const { state, teleportToZone, closeOverlay, dispatch } = useGameStore();
  const [selectedZoneId, setSelectedZoneId] = useState<ZoneId>(state.currentZone);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [playerPin, setPlayerPin] = useState(() => {
    const p = engine?.getPlayerPosition() ?? { x: -75, z: 65 };
    return isOutdoorZone(state.currentZone) ? worldToMapPixel(p.x, p.z) : { mx: 908, my: 118 };
  });
  const moved = useRef(false);
  const dragRef = useRef({ active: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!engine) return;
      if (!isOutdoorZone(state.currentZone)) return setPlayerPin({ mx: 908, my: 118 });
      const p = engine.getPlayerPosition();
      setPlayerPin(worldToMapPixel(p.x, p.z));
    }, 180);
    return () => window.clearInterval(id);
  }, [engine, state.currentZone]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Equal') setZoom((z) => Math.min(2.5, z + 0.25));
      if (e.code === 'Minus') setZoom((z) => Math.max(1, z - 0.25));
      const limX = 160 * zoom * 1.9, limY = 130 * zoom * 1.9;
      if (e.code === 'KeyW' || e.code === 'ArrowUp') setPan((p) => ({ ...p, y: Math.min(limY, p.y + 36) }));
      else if (e.code === 'KeyS' || e.code === 'ArrowDown') setPan((p) => ({ ...p, y: Math.max(-limY, p.y - 36) }));
      else if (e.code === 'KeyA' || e.code === 'ArrowLeft') setPan((p) => ({ ...p, x: Math.min(limX, p.x + 36) }));
      else if (e.code === 'KeyD' || e.code === 'ArrowRight') setPan((p) => ({ ...p, x: Math.max(-limX, p.x - 36) }));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoom]);

  const mysteryHouseVisible = state.schoolIronGateUnlocked || state.discoveredZones.includes('zone_4_mystery_house');
  const visibleZones = WORLD_ZONES.filter((z) => !z.hiddenUntilUnlocked || mysteryHouseVisible);
  const selectedZone: ZoneConfig = visibleZones.find((z) => z.id === selectedZoneId) ?? visibleZones[0];
  const discoveredCount = visibleZones.filter((z) => state.discoveredZones.includes(z.id)).length;
  const canDevTeleport = state.devModeUnlocked;

  const handleZoneClick = (zone: ZoneConfig) => {
    setSelectedZoneId(zone.id);
    if (!canDevTeleport && zone.id !== state.currentZone) {
      dispatch({ type: 'SET_TOAST', message: '「唯以双足丈量青石雨巷，方能抵达彼处」' });
    }
  };

  const handleDevTeleport = (zone: ZoneConfig) => {
    if (!canDevTeleport) {
      audioSynth.playChime('locked');
      return dispatch({ type: 'SET_TOAST', message: '「唯以双足丈量青石雨巷，方能抵达彼处」' });
    }
    audioSynth.playChime('paper');
    const anchor = isOutdoorZone(zone.id) ? ZONE_WORLD_ANCHORS[zone.id] : null;
    teleportToZone(zone.id, anchor ? { x: anchor.ox, z: anchor.oz + 2.5 } : undefined);
    dispatch({ type: 'SET_TOAST', message: `[开发者瞬移] 已抵临 ${zone.codeNumber} ${zone.name}` });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-4 md:p-6 pointer-events-auto" role="dialog" aria-label="安乐镇·全域城镇舆图">
      <div className="parchment-scroll relative w-full max-w-[1140px] h-[min(740px,90vh)] flex flex-col overflow-hidden rounded-[6px]">
        <div className="flex items-center justify-between gap-6 px-6 py-4 border-b border-[#a88452]/35 bg-[#16100c]">
          <div className="flex items-baseline gap-4 min-w-0">
            <h2 className="text-[20px] font-bold tracking-[0.2em] text-[#ecd7b2] whitespace-nowrap">安乐镇·全域城镇舆图</h2>
            <span className="text-[12px] text-[#a68f6f] whitespace-nowrap hidden sm:inline">
              探索度 <strong className="font-mono-num text-[#dfc086]">{discoveredCount}/{WORLD_ZONES.length}</strong>
              <span className="mx-2 text-[#5c4b36]">·</span>第 <strong className="font-mono-num text-[#dfc086]">{state.currentAct}</strong> 幕
              <span className="mx-2 text-[#5c4b36]">·</span>{canDevTeleport ? '开发者模式：允许点击传送' : '开放步行探索 · 实时蓝点定位'}
            </span>
          </div>
          <button type="button" onClick={closeOverlay} className="px-3 py-1.5 flex items-center gap-1.5 text-[12px] text-[#d6be96] border border-[#8f7047]/50 hover:border-[#d9b273] hover:text-white rounded-[3px] whitespace-nowrap shrink-0 cursor-pointer">
            <X className="w-3.5 h-3.5" /><span>收起舆图 (M / ESC)</span>
          </button>
        </div>

        <div className="flex-1 flex flex-col lg:flex-row min-h-0">
          <div
            className="relative flex-1 min-h-0 touch-none overflow-hidden cursor-grab active:cursor-grabbing bg-[#1b1510]"
            onPointerDown={(e) => { moved.current = false; dragRef.current = { active: true, startX: e.clientX, startY: e.clientY, origX: pan.x, origY: pan.y }; }}
            onPointerMove={(e) => {
              if (!dragRef.current.active) return;
              const dx = e.clientX - dragRef.current.startX, dy = e.clientY - dragRef.current.startY;
              if (!moved.current && Math.hypot(dx, dy) < 4) return;
              moved.current = true;
              setPan({ x: Math.max(-180 * zoom * 1.9, Math.min(180 * zoom * 1.9, dragRef.current.origX + dx)), y: Math.max(-140 * zoom * 1.9, Math.min(140 * zoom * 1.9, dragRef.current.origY + dy)) });
            }}
            onPointerUp={() => { dragRef.current.active = false; }}
            onPointerLeave={() => { dragRef.current.active = false; }}
          >
            <div className="w-full h-full flex items-center justify-center transition-transform duration-75" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}>
              <svg viewBox="0 0 1280 720" className="w-full h-full max-w-[1040px] max-h-[620px] select-none">
                <InkMap visible={mysteryHouseVisible} />
                {visibleZones.map((zone) => {
                  const isCurrent = state.currentZone === zone.id;
                  const isSelected = selectedZone.id === zone.id;
                  const isVisited = state.discoveredZones.includes(zone.id);
                  return (
                    <g
                      key={zone.id} role="button" aria-label={zone.shortName} tabIndex={0}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleZoneClick(zone); } }}
                      transform={`translate(${zone.mapX}, ${zone.mapY})`}
                      onClick={(e) => { e.stopPropagation(); if (!moved.current) handleZoneClick(zone); }}
                      onDoubleClick={(e) => { e.stopPropagation(); if (!moved.current && canDevTeleport) handleDevTeleport(zone); }}
                      className="cursor-pointer hover:brightness-125"
                    >
                      <rect x="-88" y="-52" width="176" height="84" fill="transparent" />
                      <circle r={isCurrent ? 8 : 6} fill={isCurrent ? '#c93828' : isSelected ? '#e8bc68' : isVisited ? '#d8b473' : '#7b6d5a'} stroke="#17100a" strokeWidth="2.4" />
                      <line x1="0" y1="-6" x2="0" y2="-20" stroke="#e4c385" strokeWidth="2" />
                      <g transform="translate(0 -34)">
                        <path
                          d="M-76 -14L-68 -21H68L76 -14V10L68 17H-68L-76 10Z"
                          fill={isCurrent ? '#8a2318ee' : isSelected ? '#2e2217f2' : '#19130de8'}
                          stroke={isCurrent ? '#f4c77b' : isSelected ? '#e7bd72' : '#9c7b48'}
                          strokeWidth={isSelected || isCurrent ? 2.6 : 1.6}
                        />
                        <text y="5" textAnchor="middle" fill={isCurrent ? '#fff3d4' : isSelected ? '#f8e4ba' : '#e4cfa3'} fontSize="20" fontWeight="bold" fontFamily="KaiTi,serif">
                          {zone.codeNumber} {zone.shortName}
                        </text>
                      </g>
                    </g>
                  );
                })}
                {/* Live Player Blue Position Dot in Continuous 3D World */}
                <g transform={`translate(${playerPin.mx}, ${playerPin.my})`} pointerEvents="none">
                  <circle r="15" fill="#38bdf8" opacity="0.28" />
                  <circle r="8.5" fill="#2563eb" stroke="#f0f9ff" strokeWidth="3" />
                  <rect x="-32" y="13" width="64" height="20" rx="2" fill="#0f2544ee" stroke="#7dd3fc" strokeWidth="1.2" />
                  <text y="27" textAnchor="middle" fill="#e0f2fe" fontSize="13" fontWeight="bold" fontFamily="KaiTi,serif">林小盏</text>
                </g>
              </svg>
            </div>
            <div className="absolute bottom-1 right-2 flex items-center bg-[#19110a]/90 border border-[#a88452]/50 text-[#ebcf98] text-xs" onPointerDown={(e) => e.stopPropagation()}>
              <button aria-label="缩小" className="cursor-pointer p-2 disabled:opacity-40" disabled={zoom <= 1} onClick={() => setZoom((z) => Math.max(1, z - 0.25))}><Minus size={15} /></button>
              <button title="复位" className="cursor-pointer px-2 py-1 font-mono-num" onClick={() => { setPan({ x: 0, y: 0 }); setZoom(1); }}>{Math.round(zoom * 100)}% · 复位</button>
              <button aria-label="放大" className="cursor-pointer p-2 disabled:opacity-40" disabled={zoom >= 2.5} onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))}><Plus size={15} /></button>
            </div>
          </div>

          <aside className="w-full max-h-[34%] lg:max-h-none lg:w-[310px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#a88452]/30 bg-[#140f0c] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-4 overflow-y-auto antique-scroll pr-1">
              <div>
                <div className="text-[11px] text-[#9e8664] tracking-widest mb-1">
                  {selectedZone.compass}<span className="mx-1.5">·</span>
                  {state.currentZone === selectedZone.id ? '当前所在' : state.discoveredZones.includes(selectedZone.id) ? '已踏足' : '尚未踏足'}
                </div>
                <h3 className="text-[19px] font-bold text-[#f2e2c4] tracking-wider">{selectedZone.codeNumber} {selectedZone.name}</h3>
                <p className="text-[12px] text-[#bda37b] mt-1">{selectedZone.subtitle}</p>
              </div>
              <div className="h-px bg-[#8f7047]/30" />
              <p className="text-[13px] leading-relaxed text-[#d9cbb5]">{selectedZone.description}</p>
              <div className="pt-3 border-t border-[#8f7047]/30">
                <div className="text-[11px] text-[#b3956b] tracking-wider mb-1.5">当前主线线索</div>
                <p className="text-[12px] leading-relaxed text-[#e6d6bc]">{actQuestObjective(state.currentAct, state.schoolIronGateUnlocked)}</p>
              </div>
            </div>
            <div className="space-y-2 pt-2 border-t border-[#8f7047]/30">
              {selectedZone.id === state.currentZone ? (
                <button type="button" onClick={closeOverlay} className="w-full py-2.5 px-4 text-[13px] tracking-widest text-[#e9d7b6] bg-[#2a2018] border border-[#a88452]/55 hover:border-[#e0bc7d] rounded-[3px] cursor-pointer">留在此处继续步行探索</button>
              ) : canDevTeleport ? (
                <button type="button" onClick={() => handleDevTeleport(selectedZone)} className="w-full py-2.5 px-4 flex items-center justify-center gap-2 text-[13px] font-semibold tracking-widest text-[#19110a] bg-[#cfa45f] hover:bg-[#e2ba74] rounded-[3px] cursor-pointer">
                  <Navigation className="w-3.5 h-3.5" /><span>[开发者] 瞬移至 {selectedZone.shortName}</span>
                </button>
              ) : (
                <div className="py-2.5 px-3 text-[12px] leading-relaxed text-[#c9b087] border border-[#6e5538]/55 bg-[#1b140e] rounded-[3px] flex items-start gap-2">
                  <Footprints className="w-4 h-4 text-[#cfa45f] shrink-0 mt-0.5" />
                  <span>「唯以双足丈量青石雨巷，方能抵达彼处」</span>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
