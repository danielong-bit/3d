# 《明灯传 · 极乐之梦》（灵佛镇）零代码美术与 Blender 3D 模型一键替换清单

本项目所有高清立绘、地图、道具图标、Boss 美术与 3D 场景模型均已接入统一资源注册表（`src/data/assetRegistry.ts`）与 `GLTFLoader` 加载器（`src/engine/assetLoader.ts`）。

**加载优先级机制**：
1. **最高优先级**：自动读取 `public/assets/...` 下你放入的外部高清 PNG / `.glb` / `.mp3` 文件；
2. **次优先级**：若尚未放入，则自动降级显示内置生成的高清概念原画；
3. **兜底保障**：自动渲染精致中式民俗风 SVG 插画或程序化 3D 建筑灰盒，**永不出现裂图或 404 报错**。

只需将你画好的文件按以下路径放入 `public/assets/` 文件夹，刷新页面即可**零代码自动换装**！

---

## 一、 全局 UI 与舆图（`public/assets/ui/`）

| 路径 | 用途 | 推荐尺寸 / 比例 |
| :--- | :--- | :--- |
| `public/assets/ui/world_map.png` | `[M]`《灵佛镇全域舆图》手绘底图（替换默认古卷舆图） | `1920×1305` (约 16:11) |
| `public/assets/ui/title_backdrop.png` | 标题界面 & 序章细雨牌坊主视觉背景 | `1920×1080` (16:9) |

---

## 二、 主角林小盏、黑猫与 7 位 NPC 三态高清立绘（`public/assets/portraits/`）

### 1. 主角与灵伴
| 路径 | 用途 | 推荐比例 |
| :--- | :--- | :--- |
| `public/assets/portraits/lin_xiaozhan_fullbody.png` | `[C]` 七部位装备界面居中全身立绘（支持透明背景 PNG） | 2:3 竖图 |
| `public/assets/portraits/lin_xiaozhan_neutral.png` | 林小盏对话立绘（平静） | 3:4 竖图 |
| `public/assets/portraits/lin_xiaozhan_alert.png` | 林小盏对话立绘（警觉） | 3:4 竖图 |
| `public/assets/portraits/lin_xiaozhan_shocked.png` | 林小盏对话立绘（震惊） | 3:4 竖图 |
| `public/assets/portraits/lin_xiaozhan_sad.png` | 林小盏对话立绘（悲悯） | 3:4 竖图 |
| `public/assets/portraits/lin_xiaozhan_determined.png` | 林小盏对话立绘（坚定） | 3:4 竖图 |
| `public/assets/portraits/black_cat.png` | 角色图鉴 · 随行黑猫高清立绘 | 3:4 竖图 |

### 2. 七大核心 NPC 三态立绘（常态 `_normal` / 阳气虚耗 `_drained` / 禁忌畸变 `_eldritch`）
| NPC | 表世界常态 | 阳气虚耗态 | 禁忌畸变态 |
| :--- | :--- | :--- | :--- |
| 赵师傅（茶面摊） | `npc_zhao_noodle_normal.png` | `npc_zhao_noodle_drained.png` | `npc_zhao_noodle_eldritch.png` |
| 老耿（巡夜更夫） | `npc_geng_watchman_normal.png` | `npc_geng_watchman_drained.png` | `npc_geng_watchman_eldritch.png` |
| 孙大夫（百草堂） | `npc_sun_doctor_normal.png` | `npc_sun_doctor_drained.png` | `npc_sun_doctor_eldritch.png` |
| 孙掌柜（纸扎铺） | `npc_sun_paper_normal.png` | `npc_sun_paper_drained.png` | `npc_sun_paper_eldritch.png` |
| 沈先生 & 小梁（古镇学校） | `npc_shen_liang_school_normal.png` | `npc_shen_liang_school_drained.png` | `npc_shen_liang_school_eldritch.png` |
| 船夫老蒋（码头渡口） | `npc_jiang_boatman_normal.png` | `npc_jiang_boatman_drained.png` | `npc_jiang_boatman_eldritch.png` |
| 智净法师（密宗古刹） | `npc_zhijing_monk_normal.png` | `npc_zhijing_monk_drained.png` | `npc_zhijing_monk_eldritch.png` |

---

## 三、 大雄宝殿千手肉佛 Boss 四阶段立绘 & 三结局插画

| 路径 | 用途 | 推荐比例 |
| :--- | :--- | :--- |
| `public/assets/boss/mahavira_boss_stage0.png` | 金佛完好表象（开场诵经） | 3:4 竖图 |
| `public/assets/boss/mahavira_boss_stage1.png` | 阶段一 · 裂壳初现血肉触手 | 3:4 竖图 |
| `public/assets/boss/mahavira_boss_stage2.png` | 阶段二 · 纸替幻影同化态 | 3:4 竖图 |
| `public/assets/boss/mahavira_boss_stage3.png` | 阶段三 · 血肉骨塔与千手肉佛真容 | 3:4 竖图 |
| `public/assets/endings/ending_true_dawn.png` | 真结局 · 《明灯破梦》晨光出坊图 | 16:9 横图 |
| `public/assets/endings/ending_normal_burn.png` | 普通结局 · 《燃尽旧梦》出租屋手机推送图 | 16:9 横图 |
| `public/assets/endings/ending_bad_bliss.png` | 坏结局 · 《长留极乐》青白笑颜迎客图 | 16:9 横图 |

---

## 四、 九大场景表/里世界图鉴预览图（`public/assets/scenes/`）
将 16:9 场景概念图或像素渲染图按 `<zoneId>_surface.png` 与 `<zoneId>_spirit.png` 命名放入：
- `zone_9_archway_{surface|spirit}.png`（⑨ 入镇牌坊）
- `zone_1_street_{surface|spirit}.png`（① 主要大街 & 小巷）
- `zone_5_lin_house_{surface|spirit}.png`（⑤ 林家老宅）
- `zone_6_paper_shop_{surface|spirit}.png`（⑥ 纸扎铺）
- `zone_3_school_{surface|spirit}.png`（③ 古镇学校）
- `zone_4_mystery_house_{surface|spirit}.png`（④ 神秘老宅）
- `zone_7_pier_{surface|spirit}.png`（⑦ 码头渡口）
- `zone_8_graveyard_{surface|spirit}.png`（⑧ 荒山乱葬岗）
- `zone_2_temple_{surface|spirit}.png`（② 古寺·密宗古刹）
- `zone_2_mahavira_hall_{surface|spirit}.png`（殿 大雄宝殿）

---

## 五、 像素三视图与消耗品/法器图标（`public/assets/items/`）
- 消耗品图标命名：`cons_cinnabar_talisman.png`、`cons_hemostatic.png`、`cons_incense_stub.png`、`cons_coarse_tea.png`、`cons_fire_striker.png`、`cons_paper_candle.png`、`cons_realgar_wine.png`、`cons_lamp_oil.png`
- 七部位法器装备图标命名：`eq_old_oil_lamp.png`、`eq_red_paper_umbrella.png`、`eq_bronze_ruler.png`、`eq_cat_spirit_bell.png` 等（对应 `src/data/itemsAndEquipment.ts` 中全部 15 件装备 ID）。

---

## 六、 Blender 导出 `.glb` 3D 低模无缝替换说明（`public/assets/models/`）
引擎已在 `src/engine/assetLoader.ts` 预置 `THREE.GLTFLoader`（`LingfoAssetLoader.loadBuildingModel(url)`）：
1. 在 Blender 中导出建筑低模为 **glTF Binary (`.glb`)**，勾选 `+Y Up` 与 `Apply Modifiers`，建筑底部居中置于世界原点 `(0, 0, 0)`。
2. 将模型放入 `public/assets/models/`，例如：
   - `public/assets/models/zone_9_archway_gate.glb`（入镇牌坊主门楼）
   - `public/assets/models/zone_1_baicaotang.glb`（百草堂药铺）
   - `public/assets/models/zone_2_temple_hall.glb`（密宗古刹山门与大雄宝殿）
   - `public/assets/models/mahavira_thousand_arm_buddha.glb`（大雄宝殿千手肉佛主体）
3. 在对应 `src/scenes/zone*.ts` 中调用 `ctx.assetLoader.loadBuildingModel('/assets/models/xxx.glb')` 即可在模型加载成功后自动隐藏程序化灰盒并无缝挂接进 3D 场景。

---

## 七、 Windows 桌面端 `.exe` 本地打包命令
在本地 Windows 电脑拉取项目后执行：
```bash
# 1. 安装依赖（含 Electron 与 electron-builder）
npm install

# 2. 本地桌面窗口调试（先启动 npm run dev，再另开终端运行）
npm run electron:dev

# 3. 一键导出 Windows NSIS 安装包 + 绿色免安装便携 .exe（输出至 release/ 目录）
npm run electron:build
```
- 窗口默认尺寸 `1280×720`，自动隐藏浏览器菜单栏，支持 **`F11` 一键全屏切换**。
