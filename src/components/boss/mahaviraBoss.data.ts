import { MahaviraBossVisualState } from '../../scenes/zoneMahaviraHall';

export interface MahaviraBossControllerProps {
  paperCutOpen: boolean;
  setPaperCutOpen: (value: boolean) => void;
  getPlayerPosition: () => { x: number; z: number };
  syncBossToEngine: (visual: MahaviraBossVisualState) => void;
  introOpen: boolean;
  onCloseIntro: () => void;
}

export const DEBATE_QUESTIONS = [
  {
    bossQuote: '“当年村民跪在脚下哭求改命，我把他们留在这无争无夺的雾里，免了饥寒与战乱……难道我做错了吗？”',
    zhijingAside: '智净残魂低声叹息：“它本是听我诵经才生出灵智，却把‘离苦’误解成了‘圈禁’……”',
  },
  {
    bossQuote: '“外面的尘世满是失意、裁员、病痛与苦厄，连你自己也是带着满心绝望走来求佛的——留在这里，再也不用承受现实之苦，不好吗？”',
    zhijingAside: '黑猫纵身跃到林小盏肩侧，琥珀竖瞳牢牢凝视着你的双眼，提醒你守住心智！',
  },
  {
    bossQuote: '“智净教我普渡众生，却又想毁掉我的极乐世界……若外面真有那么好，谁能证明，活着本身真的值得？”',
    zhijingAside: '智净含泪望向昔日挚友：“唯有你走过安乐镇见过的那些平凡暖意，才能唤醒它尘封的记忆……”',
  },
];

export const THREADS = [
  { y: 88, label: '斩断·天魂线' },
  { y: 118, label: '斩断·生辰线' },
  { y: 148, label: '斩断·归途线' },
];
