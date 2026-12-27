# plane-battle · 飞机大战 - 星际守护者

Canvas 射击游戏：5 关 + BOSS 战 + 双人模式 + 粒子星云特效，纯 HTML/CSS/JS，无框架，在线即玩。

**▶ [在线玩](https://maxpro1919.github.io/plane-battle/)**

![Gameplay](plane-screenshot.png)
![Screenshot](screenshot.png)

## 玩法

- **移动**：方向键 / WASD，手机上触摸拖动
- **射击**：自动开火，拾取道具强化火力
- **技能**：空格释放，冷却后可用
- **双人模式**：主菜单选择双人，两位玩家同屏作战
- **关卡**：5 关递进，每关有 BOSS，难度可在设置里调
- **成绩图**：游戏结束点「保存成绩图」，生成一张可分享的得分图片

## 技术

- 原生 Canvas 渲染，模块化 JS（player / enemy / boss / bullet / powerup / audio）
- Web Audio 合成音效与音乐，无外部音频文件
- localStorage 保存最高分与设置
- 响应式布局，桌面与移动端均可玩
