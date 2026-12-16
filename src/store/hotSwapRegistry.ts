import { useSyncExternalStore } from 'react';

export interface HotSwapSlotOption {
  path: string;
  label: string;
  group: string;
}

export const HOT_SWAP_PRESET_SLOTS: HotSwapSlotOption[] = [
  { path: '/assets/ui/world_map.png', label: '全域城镇舆图底图 (world_map.png)', group: '界面与舆图' },
  { path: '/assets/ui/title_backdrop.png', label: '标题界面背景图 (title_backdrop.png)', group: '界面与舆图' },
  { path: '/assets/portraits/lin_xiaozhan_neutral.png', label: '林小盏 · 左上角与对话头像', group: '主角立绘' },
  { path: '/assets/portraits/lin_xiaozhan_fullbody.png', label: '林小盏 · 装备界全身立绘', group: '主角立绘' },
  { path: '/assets/portraits/black_cat.png', label: '灵伴黑猫 · 对话立绘', group: '主角立绘' },
  { path: '/assets/portraits/zhao_noodle_stage0.png', label: '赵师傅 · 态0 常态', group: 'NPC 立绘' },
  { path: '/assets/portraits/zhao_noodle_stage1.png', label: '赵师傅 · 态1 虚耗', group: 'NPC 立绘' },
  { path: '/assets/portraits/zhao_noodle_stage2.png', label: '赵师傅 · 态2 畸变', group: 'NPC 立绘' },
  { path: '/assets/portraits/geng_watchman_stage0.png', label: '陈更夫 · 态0 常态', group: 'NPC 立绘' },
  { path: '/assets/portraits/geng_watchman_stage2.png', label: '陈更夫 · 态2 畸变', group: 'NPC 立绘' },
  { path: '/assets/portraits/sun_doctor_stage0.png', label: '孙大夫 · 态0 常态', group: 'NPC 立绘' },
  { path: '/assets/portraits/sun_doctor_stage2.png', label: '孙大夫 · 态2 畸变', group: 'NPC 立绘' },
  { path: '/assets/portraits/sun_paper_stage0.png', label: '纸扎铺孙老板 · 态0 常态', group: 'NPC 立绘' },
  { path: '/assets/portraits/sun_paper_stage2.png', label: '纸扎铺孙老板 · 态2 畸变', group: 'NPC 立绘' },
  { path: '/assets/portraits/shen_liang_stage0.png', label: '沈先生与阿良 · 态0 常态', group: 'NPC 立绘' },
  { path: '/assets/portraits/shen_liang_stage2.png', label: '沈先生与阿良 · 态2 畸变', group: 'NPC 立绘' },
  { path: '/assets/portraits/jiang_boatman_stage0.png', label: '船夫老蒋 · 态0 常态', group: 'NPC 立绘' },
  { path: '/assets/portraits/jiang_boatman_stage2.png', label: '船夫老蒋 · 态2 畸变', group: 'NPC 立绘' },
  { path: '/assets/portraits/zhijing_monk_stage0.png', label: '智净法师 · 态0 常态', group: 'NPC 立绘' },
  { path: '/assets/portraits/zhijing_monk_stage2.png', label: '智净法师 · 态2 畸变', group: 'NPC 立绘' },
  { path: '/assets/boss/mahavira_boss_stage3.png', label: '千手肉佛 · 第三阶段立绘', group: '终局与 Boss' },
  { path: '/assets/endings/ending_true_dawn.png', label: '真结局 · 晨雾破执插画', group: '终局与 Boss' },
  { path: '/assets/endings/ending_normal_burn.png', label: '普通结局 · 焚香余烬插画', group: '终局与 Boss' },
  { path: '/assets/endings/ending_bad_bliss.png', label: '坏结局 · 永坠极乐插画', group: '终局与 Boss' },
];

export interface HotSwapGlbState {
  url: string;
  fileName: string;
  scale: number;
}

export interface HotSwapSnapshot {
  imageOverrides: Record<string, string>;
  imageFileNames: Record<string, string>;
  glbPreview: HotSwapGlbState | null;
}

let snapshot: HotSwapSnapshot = {
  imageOverrides: {},
  imageFileNames: {},
  glbPreview: null,
};

const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((fn) => fn());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): HotSwapSnapshot {
  return snapshot;
}

export function setHotSwapImage(targetPath: string, file: File): string {
  const prevUrl = snapshot.imageOverrides[targetPath];
  if (prevUrl) {
    URL.revokeObjectURL(prevUrl);
  }
  const blobUrl = URL.createObjectURL(file);
  snapshot = {
    ...snapshot,
    imageOverrides: { ...snapshot.imageOverrides, [targetPath]: blobUrl },
    imageFileNames: { ...snapshot.imageFileNames, [targetPath]: file.name },
  };
  emit();
  return blobUrl;
}

export function clearHotSwapImage(targetPath: string) {
  const prevUrl = snapshot.imageOverrides[targetPath];
  if (!prevUrl) return;
  URL.revokeObjectURL(prevUrl);
  const nextOverrides = { ...snapshot.imageOverrides };
  const nextNames = { ...snapshot.imageFileNames };
  delete nextOverrides[targetPath];
  delete nextNames[targetPath];
  snapshot = {
    ...snapshot,
    imageOverrides: nextOverrides,
    imageFileNames: nextNames,
  };
  emit();
}

export function clearAllHotSwapImages() {
  Object.values(snapshot.imageOverrides).forEach((url) => URL.revokeObjectURL(url));
  snapshot = {
    ...snapshot,
    imageOverrides: {},
    imageFileNames: {},
  };
  emit();
}

export function setHotSwapGlb(file: File, scale = 1.0): HotSwapGlbState {
  if (snapshot.glbPreview) {
    URL.revokeObjectURL(snapshot.glbPreview.url);
  }
  const url = URL.createObjectURL(file);
  const next: HotSwapGlbState = { url, fileName: file.name, scale };
  snapshot = { ...snapshot, glbPreview: next };
  emit();
  return next;
}

export function setHotSwapGlbScale(scale: number) {
  if (!snapshot.glbPreview) return;
  snapshot = {
    ...snapshot,
    glbPreview: { ...snapshot.glbPreview, scale },
  };
  emit();
}

export function clearHotSwapGlb() {
  if (snapshot.glbPreview) {
    URL.revokeObjectURL(snapshot.glbPreview.url);
  }
  snapshot = { ...snapshot, glbPreview: null };
  emit();
}

export function useHotSwapState(): HotSwapSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function useHotSwapImage(targetPath: string): string | null {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return state.imageOverrides[targetPath] ?? null;
}
