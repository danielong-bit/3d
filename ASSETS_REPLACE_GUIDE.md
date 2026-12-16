# 明灯传 · 极乐之梦　美术替换指南

源码版将外部 PNG 放入下表对应的 public/assets 子目录后，重启开发服务器或重新构建。独立 HTML 使用内嵌素材，仍支持 F9 拖图。打包后的 Windows 版需要从源码重新构建才能永久替换。测试预览不会写入原图或存档。

## 标题、地图与行走

| 位置 | 用途 |
| --- | --- |
| public/assets/ui/title_backdrop.png | 16∶9 标题背景。默认用 src/assets/street.png |
| public/assets/ui/bronze_frame.png | 暗木面板九宫格边框，切边 24 像素 |
| src/assets/atlas.png | 3∶2 无字舆图，标点坐标见 TownMapModal.tsx |
| src/assets/lin.png、src/assets/full.png | 默认头像与装备立绘 |
| public/assets/sprites/lin_walk.png | 横向八帧，朝右，透明正方形单帧。默认用 src/assets/walk.png |
| public/assets/sprites/black_cat.png | 朝右单帧透明猫图，留空使用程序动画 |

## 建筑与地面

所有文件均放入 public/assets/diorama/，建筑用透明底，地面贴图应首尾无缝。

| 区域 | 文件名 |
| --- | --- |
| 入镇牌坊 | archway_main.png |
| 主街 | street_baicaotang.png、street_noodle_shop.png |
| 林宅 | lin_house_main.png |
| 纸扎铺 | canal_paper_shop.png |
| 学校 | school_main_building.png |
| 神秘老宅 | mystery_house_main.png |
| 渡口 | pier_ticket_booth.png |
| 乱葬岗 | graveyard_charnel_house.png |
| 古寺 | temple_grand_hall.png |
| 街面 | ground_cobble.png、ground_cobble_normal.png |

F9 的建筑槽调整当前区域首个立面。主街默认先预览百草堂。过图后重置建筑与地面预览。角色和边框可按还原。将合适的尺寸和偏移写入 dioramaLayerBuilder.ts 后再打包。

## 探查特写

在 public/assets/paper_bride/ 放置以下同名透明 PNG，图层以低透明度叠加在机关上，不改变可点击区域。主线末段的引灯、香炉、古井共用一个组件，分别使用三张图。

| 房间 | 叠加图 |
| --- | --- |
| 小巷 | alley_normal_wall.png |
| 林宅 | lin_house_altar.png |
| 纸扎铺 | paper_shop_dual.png |
| 老宅 | mystery_house_monk.png |
| 祭仪 | graveyard_lanterns.png、temple_censer.png、temple_well.png |
| 百草堂 | apothecary.png |
| 教室 | school_classroom.png |
| 渡船 | pier_boat.png |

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


## 其他资源

- public/assets/boss/mahavira_boss_stage0.png 到 mahavira_boss_stage3.png 对应四个阶段。
- public/assets/endings/ 可放 ending_true_dawn.png、ending_normal_burn.png、ending_bad_bliss.png。
- public/assets/scenes/ 使用区域 ID 加 _surface.png 或 _spirit.png。道具图标位于 public/assets/items/，使用完整物品 ID 加 .png。
- GLB 模型放在 public/assets/models/。需在场景构建前调用 LingfoAssetLoader.registerGlbOverride，传入与对应场景 trySwapSlotWithGlb 一致的 slotKey 和相对 URL。
- 如需重新制作独立 HTML，请修改 src/assets 内置图，再运行 npm run build 和 node offline.cjs Lingfo.html。
