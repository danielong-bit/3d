# REPO_MAP — 明灯传·极乐之梦 (Lingfo Town 2.5D)

> **STRICT EDIT RULES (ALL FUTURE TURNS)**
> 1. Read `REPO_MAP.md` FIRST; ONLY open/edit the 1–2 exact files needed.
> 2. NEVER rewrite untouched files or dump unrelated files into context.
> 3. Keep every new or edited module focused and **< 250 lines** (split `*.data.*` / `*.utils.*` / UI sub-modules).
> 4. Preserve all cached texture/lantern/gate optimizations and keep `npm test` + `npm run lint` + `npm run build` green.

## Root, Desktop & Styles
- `index.html`, `package.json`, `vite.config.ts`, `tsconfig.json`, `metadata.json`: Vite/TS/Electron build & app metadata.
- `offline.cjs`, `check-progress.mjs`, `README.md`, `ASSETS_REPLACE_GUIDE.md`: Offline HTML bundler, progress audit, docs.
- `electron/main.cjs`, `electron/preload.cjs`: Electron BrowserWindow lifecycle, fullscreen/exit IPC (`lingfoDesktop`).
- `src/main.tsx`, `src/index.css`, `src/cinema.css`, `src/assets/*`: React root mount, Tailwind/cinema styles, bundled images/sprites.

## App Shell (`src/app/` & `src/App.tsx`)
- `src/App.tsx`: Root `<GameProvider>` + `<GameViewport>` mounting `TownEngine` & screen switches (`default App`).
- `src/app/app.constants.ts`: Static echoes/hints/overlay map (`ZONE_ECHOES`, `CAT_ACT_HINTS`, `loadAppPrefs`, `buildEngineSnapshot`).
- `src/app/useGameHotkeys.ts`: Capture-phase keyboard shortcuts (`useGameHotkeys`: Esc/F9/Q/F/M/I/C/B/T/1-4).
- `src/app/useWorldInteraction.ts`: Hotspot gate dispatch & portal traversal (`useWorldInteraction`).
- `src/app/AppOverlays.tsx`: Modal switcher, dialogue, ceremony, toast & debug layer (`AppOverlays`).

## State & Persistence (`src/store/`)
- `src/store/gameStore.ts`: React context facade & re-exports (`GameProvider`, `useGameStore`).
- `src/store/gameStore.data.ts`: State/Action types, fresh run factory, save hydration (`GameState`, `GameAction`, `createFreshRunState`, `hydrateFromProgressSave`).
- `src/store/gameReducer.ts` & `gameReducer.debug.ts`: Pure state transitions + F9 debug actions (`gameReducer`, `handleDebugAction`).
- `src/store/saveManager.ts`: Sanitized `localStorage` progress/meta persistence (`loadProgressSave`, `saveProgressSave`, `loadGlobalMeta`, `ENDING_CATALOG`).

## Game Data (`src/data/`)
- `src/data/worldMap.ts`, `openWorld.data.ts`, `leisureSpots.ts`: 10 zones, compact 116m×88m enclosed open-world anchors/terrain/12 teleports, 6 leisure street spots.
- `src/data/questsAndGates.ts`: Hotspots, key items & WeakMap-cached gate evaluator (`SCENE_HOTSPOTS`, `ITEM_CATALOG`, `evaluateHotspotGate`, `repairQuestItems`, `canUsePuzzleVision`).
- `src/data/itemsAndEquipment.ts`: 7-slot gear, consumables & stats (`EQUIPMENT_CATALOG`, `CONSUMABLE_CATALOG`, `computeCharacterStats`).
- `src/data/npcs.ts`: 7 NPCs & 3-stage progression (`CORE_NPCS`, `NPC_BY_ID`, `computeNpcStage`).
- `src/data/warmthMemories.ts`: 10 folklore warmth memories (`WARMTH_MEMORIES`, `WARMTH_BY_ID`).
- `src/data/assetRegistry.ts`, `artBook.ts`, `itemDrawing.ts`: Asset override registry, artbook loader & vector icon paths (`getAssetSrc`, `picture`, `ITEM_DRAWINGS`).

## 3D Engine & Audio (`src/engine/`)
- `src/engine/TownEngine.ts`: WebGL renderer, seamless open-world & Mahavira Hall switcher, input, telemetry & frame loop (`TownEngine`, `EngineSnapshot`, `EngineCallbacks`).
- `src/engine/townEngine.constants.ts`, `townEngine.utils.ts`, `townEngine.actors.ts`: Open-world hotspots/NPCs, FogExp2 atmosphere, dynamic props & actor loop.
- `src/engine/PlayerPhysics.ts`, `CollisionRegistry.ts`, `SkyDome.ts`, `HorizonBackdropRing.ts`, `SpriteAnimator.ts`, `SpriteSheetNormalizer.ts`, `spriteProjection.utils.ts`, `PlayerSpriteController.ts`, `orbitCamera.utils.ts`: Sub-stepped foot physics, auto-Box3 collider registry, 360° SkyDome & dual horizon scroll rings, projection-segmented 12-frame normalizer, `cameraYaw` sprite controller, Spring-Arm 360° orbit camera.
- `src/engine/proceduralTextures.ts`, `.utils.ts`, `.surfaces.ts`: Uint32Array + Sobel cached procedural PBR textures (`createBrickWallTextures`, `createFlagstoneTextures`, `createNormalMapFromHeightBuffer`, `releaseMaterials`).
- `src/engine/pixelSprites.ts`, `chromaKey.utils.ts`, `dioramaLayerBuilder.ts`, `dioramaEnclosure.utils.ts`, `rainSurface.ts`, `riverMist.ts`, `assetLoader.ts`: Pixel/chroma-key sprites, diorama/rain/mist helpers & GLB loader.
- `src/engine/soundManager.ts`, `audioSynth.ts`: WebAudio folk synth, rain ambience & SFX (`soundManager`, `audioSynth`).

## 3D Scenes (`src/scenes/`)
- `src/scenes/types.ts`, `craft.ts`: Scene contract (`ZoneBuildContext`, `ZoneSceneResult`) & low-level mesh craft helpers.
- `src/scenes/archBuilders.ts`, `lanternRig.utils.ts`, `zoneKit.utils.ts`, `foliageTextures.utils.ts`, `groundDecals.utils.ts`: 1/2-story Jiangnan shops with horse-head gables, warm door glows, AO skirts, mossy earth, swaying calligraphy banners & cross-plane foliage.
- `src/scenes/openWorldTown.ts`, `openWorld.buildings.ts`, `openWorld.houses.data.ts`, `openWorld.enclosure.ts`, `StreetPropsBuilder.ts`: Unified 9-zone dark Jiangnan alleys, drifting low mist, zero-PointLight outdoor lanterns, 52+ auto-Box3 buildings/walls & instanced street props.
- `src/scenes/zone*.ts` (10 files: `Archway`, `Street`, `LinHouse`, `PaperShop`, `School`, `MysteryHouse`, `Pier`, `Graveyard`, `Temple`, `MahaviraHall`): Individual 3D zone builders mounted into the open world + indoor Boss arena.

## Boss, Puzzles & UI (`src/components/`)
- `src/components/boss/`: `MahaviraBossController.tsx`, `MahaviraBossOverlays.tsx`, `mahaviraBoss.data.ts`.
- `src/components/paperBride/`: `PaperBrideModal.tsx`, `useRelic.ts`, `relicRooms.css`, plus 8 puzzle modules.
- `src/components/ui/`: HUD/screens (`AntiqueScrollPanel`, `BronzeHud`, `TitleScreen`, `PrologueSequence`, `PrologueModal`, `EndingOverlay`, `BloodSealCeremony`), dialogue/map (`DialogueBox`, `DialogueOverlay`, `TownMapModal`, `InkMap`), gear/codex (`InventoryModal`, `EquipmentModal`, `EncyclopediaModal`, `EncyclopediaTabs`, `encyclopedia.data.ts`, `WarmthMemoryModal`), dev/system (`DevConsole`, `DevConsoleTabs`, `SpritePreviewStrip`, `SystemMenuModal`, `ToastManager`, `DebugOverlay`, `ReleasePanel`, `ArtStudio`, `artStudio.css`, `FolkloreAssetArt`, `ItemIcon`).

## Tests (`tests/`)
- `tests/invariants-and-properties.test.ts`: Entry runner (`npm test`) installing shims before running all 4 suites.
- `tests/harness.utils.ts`: Headless DOM/localStorage shims + Mulberry32 `PRNG`, `check`, `forAll`, `reportAndExit`.
- `tests/engine-invariants.suite.ts`, `state-invariants.suite.ts`, `save-invariants.suite.ts`, `world-invariants.suite.ts`: Suites P1–P9 (texture UV isolation, Sobel normals, disposal, reducer/save CE #1–#6 regressions, 3D zone bounds & perf benchmarks).
