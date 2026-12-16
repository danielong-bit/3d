import React, { useEffect, useRef, useState } from 'react';
import { X, Compass, Navigation } from 'lucide-react';
import { WORLD_ZONES, ZoneConfig, ZoneId } from '../../data/worldMap';
import { useGameStore } from '../../store/gameStore';
import { audioSynth } from '../../engine/audioSynth';

export const TownMapModal: React.FC = () => {
  const { state, teleportToZone, closeOverlay, dispatch } = useGameStore();
  const [selectedZoneId, setSelectedZoneId] = useState<ZoneId>(state.currentZone);
  const [pan, setPan] = useState({ x: 0, y: 0 });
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
      if (e.code === 'KeyW' || e.code === 'ArrowUp') {
        setPan((p) => ({ ...p, y: Math.min(130, p.y + step) }));
      } else if (e.code === 'KeyS' || e.code === 'ArrowDown') {
        setPan((p) => ({ ...p, y: Math.max(-130, p.y - step) }));
      } else if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
        setPan((p) => ({ ...p, x: Math.min(160, p.x + step) }));
      } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        setPan((p) => ({ ...p, x: Math.max(-160, p.x - step) }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const mysteryHouseVisible =
    state.schoolIronGateUnlocked || state.discoveredZones.includes('zone_4_mystery_house');

  const visibleZones = WORLD_ZONES.filter((z) =>
    z.hiddenUntilUnlocked ? mysteryHouseVisible : true
  );

  const selectedZone: ZoneConfig =
    visibleZones.find((z) => z.id === selectedZoneId) ?? visibleZones[0];

  const discoveredCount = state.discoveredZones.length;
  const totalZones = WORLD_ZONES.length;
  const progressPct = Math.round((discoveredCount / totalZones) * 100);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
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
    setPan({
      x: Math.max(-180, Math.min(180, dragRef.current.origX + dx)),
      y: Math.max(-140, Math.min(140, dragRef.current.origY + dy)),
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
              鼠标拖动或 WASD 移览舆图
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
            className="relative flex-1 overflow-hidden cursor-grab active:cursor-grabbing bg-[#1b1510]"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
          >
            {/* Traditional Compass Rose Legend (top-left inside map) */}
            <div className="absolute top-3 left-3 z-10 pointer-events-none px-3 py-2 bg-[#140f0c]/90 border border-[#8a6c44]/40 text-[11px] text-[#baa27e]">
              <div className="flex items-center gap-1.5 text-[#dfc086] font-semibold mb-1">
                <Compass className="w-3.5 h-3.5" />
                <span>镇域四方图例</span>
              </div>
              <div>北：古寺 / 荒郊 · 南：大街 / 运河</div>
              <div>西：学校 / 老宅 · 东：渡口 / 乱葬岗</div>
            </div>

            {/* Progress bar bottom-left inside map */}
            <div className="absolute bottom-3 left-3 z-10 pointer-events-none px-3 py-2 bg-[#140f0c]/90 border border-[#8a6c44]/40 w-[210px]">
              <div className="flex justify-between text-[11px] text-[#bfa987] mb-1">
                <span>九区舆图测绘进度</span>
                <span className="font-mono-num text-[#e3c388]">{progressPct}%</span>
              </div>
              <div className="h-1.5 bg-[#0c0907] border border-[#5e4a32]/60">
                <div
                  className="h-full bg-[#c99d56] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Pannable Hand-Painted Ink Map SVG */}
            <div
              className="w-full h-full flex items-center justify-center transition-transform duration-75"
              style={{ transform: `translate(${pan.x}px, ${pan.y}px)` }}
            >
              <svg
                viewBox="0 0 1000 680"
                className="w-full h-full max-w-[940px] max-h-[620px] select-none"
              >
                <defs>
                  <radialGradient id="parchmentGlow" cx="50%" cy="50%" r="55%">
                    <stop offset="0%" stopColor="#32271d" />
                    <stop offset="70%" stopColor="#211912" />
                    <stop offset="100%" stopColor="#16110c" />
                  </radialGradient>
                </defs>

                {/* Base parchment sheet */}
                <rect
                  x="16"
                  y="16"
                  width="968"
                  height="648"
                  rx="8"
                  fill="url(#parchmentGlow)"
                  stroke="#7a5e3b"
                  strokeWidth="2"
                />
                <rect
                  x="26"
                  y="26"
                  width="948"
                  height="628"
                  rx="4"
                  fill="none"
                  stroke="#5e4930"
                  strokeWidth="1"
                  strokeDasharray="6 6"
                />

                {/* Northern mountain contour ink strokes around ② 古寺 */}
                <path
                  d="M 410 150 Q 490 65 595 95 T 790 120 T 925 180"
                  fill="none"
                  stroke="#5a4936"
                  strokeWidth="2"
                  opacity="0.65"
                />
                <path
                  d="M 460 190 Q 560 115 680 140 T 860 205"
                  fill="none"
                  stroke="#493b2c"
                  strokeWidth="1.5"
                  opacity="0.55"
                />

                {/* Southern Jiangnan Canal Waterway (青雾水巷运河) */}
                <path
                  d="M 45 595 C 190 570, 345 585, 520 558 C 650 538, 765 520, 955 465"
                  fill="none"
                  stroke="#274048"
                  strokeWidth="26"
                  strokeLinecap="round"
                  opacity="0.78"
                />
                <path
                  d="M 45 595 C 190 570, 345 585, 520 558 C 650 538, 765 520, 955 465"
                  fill="none"
                  stroke="#4d737f"
                  strokeWidth="2"
                  strokeDasharray="10 8"
                  opacity="0.55"
                />
                <text
                  x="640"
                  y="568"
                  fill="#6e939e"
                  fontSize="13"
                  letterSpacing="4"
                  opacity="0.85"
                >
                  青雾水巷运河
                </text>

                {/* Ink Road Connections between visible zones */}
                {visibleZones.map((zone) =>
                  zone.connections.map((targetId) => {
                    if (zone.id > targetId) return null;
                    const target = visibleZones.find((z) => z.id === targetId);
                    if (!target) return null;
                    return (
                      <line
                        key={`${zone.id}-${target.id}`}
                        x1={zone.mapX}
                        y1={zone.mapY}
                        x2={target.mapX}
                        y2={target.mapY}
                        stroke="#7f6544"
                        strokeWidth="2"
                        strokeDasharray="5 5"
                        opacity="0.6"
                      />
                    );
                  })
                )}

                {/* Hidden Act-3 mystery mist hint in northwest until school iron gate is opened */}
                {!mysteryHouseVisible && (
                  <g opacity="0.52">
                    <circle
                      cx="245"
                      cy="165"
                      r="42"
                      fill="#18120e"
                      stroke="#634d35"
                      strokeDasharray="4 4"
                    />
                    <text
                      x="245"
                      y="162"
                      textAnchor="middle"
                      fill="#9e8462"
                      fontSize="12"
                    >
                      西北浓雾封锁
                    </text>
                    <text
                      x="245"
                      y="179"
                      textAnchor="middle"
                      fill="#756045"
                      fontSize="10"
                    >
                      (需第 3 幕开学校铁门)
                    </text>
                  </g>
                )}

                {/* 9 Zone Nodes */}
                {visibleZones.map((zone) => {
                  const isCurrent = state.currentZone === zone.id;
                  const isSelected = selectedZone.id === zone.id;
                  const isDiscovered = state.discoveredZones.includes(zone.id);

                  return (
                    <g
                      key={zone.id}
                      transform={`translate(${zone.mapX}, ${zone.mapY})`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedZoneId(zone.id);
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        handleTeleport(zone);
                      }}
                      className="cursor-pointer"
                    >
                      {/* Outer selection ring */}
                      {(isSelected || isCurrent) && (
                        <circle
                          r={isCurrent ? 27 : 24}
                          fill="none"
                          stroke={isCurrent ? '#d4493b' : '#e0bd7a'}
                          strokeWidth="2"
                        />
                      )}

                      {/* Node medallion */}
                      <circle
                        r="18"
                        fill={
                          isCurrent
                            ? '#7d221c'
                            : zone.has3DScene
                              ? '#2f2318'
                              : '#1c1713'
                        }
                        stroke={
                          zone.has3DScene
                            ? '#d8b06c'
                            : isDiscovered
                              ? '#8c724c'
                              : '#574836'
                        }
                        strokeWidth={zone.has3DScene ? 2.4 : 1.5}
                      />

                      {/* Zone code numeral */}
                      <text
                        y="5"
                        textAnchor="middle"
                        fill={zone.has3DScene ? '#f5e2bc' : '#9c8a71'}
                        fontSize="15"
                        fontWeight="bold"
                      >
                        {zone.codeNumber}
                      </text>

                      {/* Zone label below node */}
                      <text
                        y="36"
                        textAnchor="middle"
                        fill={isSelected || isCurrent ? '#f7ebd5' : '#ccb898'}
                        fontSize="14"
                        fontWeight={zone.has3DScene ? '600' : '400'}
                      >
                        {zone.shortName}
                      </text>

                      {/* Small tag for playable 3D vs current player position */}
                      {isCurrent ? (
                        <text
                          y="-26"
                          textAnchor="middle"
                          fill="#eb7d70"
                          fontSize="12"
                          fontWeight="600"
                        >
                          林小盏所在
                        </text>
                      ) : zone.has3DScene ? (
                        <text
                          y="51"
                          textAnchor="middle"
                          fill="#b89861"
                          fontSize="10"
                        >
                          可传送实景
                        </text>
                      ) : null}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Right Detail & Quick-Teleport Panel */}
          <aside className="w-full lg:w-[310px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#a88452]/30 bg-[#140f0c] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-4 overflow-y-auto antique-scroll pr-1">
              <div>
                <div className="text-[11px] text-[#9e8664] tracking-widest mb-1">
                  {selectedZone.compass}
                  <span className="mx-1.5">·</span>
                  {selectedZone.has3DScene ? '3D 实景已建成' : '规划区（待开放实景）'}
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
                  该区域将在后续版本实装 3D 场景（当前支持 ① / ⑥ / ② 快速传送）
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
