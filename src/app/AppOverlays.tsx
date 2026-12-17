import React from 'react';
import { ToastManager } from '../components/ui/ToastManager';
import { SystemMenuModal } from '../components/ui/SystemMenuModal';
import { DialogueBox } from '../components/ui/DialogueBox';
import { DialogueOverlay } from '../components/ui/DialogueOverlay';
import { TownMapModal } from '../components/ui/TownMapModal';
import { InventoryModal } from '../components/ui/InventoryModal';
import { EquipmentModal } from '../components/ui/EquipmentModal';
import { PrologueModal } from '../components/ui/PrologueModal';
import { WarmthMemoryModal } from '../components/ui/WarmthMemoryModal';
import { BloodSealCeremony } from '../components/ui/BloodSealCeremony';
import { DevConsole } from '../components/ui/DevConsole';
import { PaperBrideModal } from '../components/paperBride/PaperBrideModal';
import type { TownEngine } from '../engine/TownEngine';
import type { ActiveOverlay } from '../store/gameStore';
import type { AppPrefs } from './app.constants';

interface AppOverlaysProps {
  activeOverlay: ActiveOverlay;
  prefs: AppPrefs;
  settings: React.Dispatch<React.SetStateAction<AppPrefs>>;
  engine: TownEngine | null;
}

export const AppOverlays: React.FC<AppOverlaysProps> = ({ activeOverlay, prefs, settings, engine }) => (
  <>
    <DialogueBox />
    {activeOverlay?.type === 'npcDialogue' && <DialogueOverlay npcId={activeOverlay.npcId} stage={activeOverlay.stage} />}
    {activeOverlay?.type === 'map' && <TownMapModal engine={engine} />}
    {activeOverlay?.type === 'inventory' && <InventoryModal />}
    {activeOverlay?.type === 'equipment' && <EquipmentModal />}
    {activeOverlay?.type === 'prologue' && <PrologueModal />}
    {activeOverlay?.type === 'systemMenu' && <SystemMenuModal prefs={prefs} settings={settings} />}
    {activeOverlay?.type === 'warmth' && <WarmthMemoryModal memoryId={activeOverlay.memoryId} />}
    {activeOverlay?.type === 'paperBride' && <PaperBrideModal puzzleId={activeOverlay.puzzleId} />}

    <BloodSealCeremony />
    <ToastManager />
    <DevConsole engine={engine} />
  </>
);
