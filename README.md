# 在生命有限的地方

**死亡如何被讲述、看见与记住**

北京大学《视觉艺术与计算美学》课程项目。虚拟展厅从本人留下的文字、亲友的追述、艺术的再现，走到观众亲手贴上的一张便签。

[主视觉原始素材](design/key-visual/) 收录彼岸花版和原版白花版的完整图、独立 PNG、预览图及红瓣位置参考。

## 本地启动

在仓库根目录使用 Node.js 24 和项目锁定的依赖。Windows PowerShell 如拦截 npm 脚本，可以使用 `npm.cmd ci`。

```sh
npm ci
node node_modules/vite/bin/vite.js --config vite.gallery.config.js --host 127.0.0.1 --port 5173
```

打开 [http://127.0.0.1:5173/](http://127.0.0.1:5173/)。首页的「浏览展品图录」可直接打开，手机也可阅读。三维漫游建议使用支持 WebGL 2 的桌面版 Chrome 或 Edge。点击「进入展览」锁定鼠标，WASD 或方向键行走，鼠标环视，E 或点击查看准星对准的展品。再次按 E 或点图录的「关闭」即可继续漫游，Esc 暂停。设置也提供拖动环视。I 打开图录，H 切换参观界面，M 切换小地图，C 打开聊天室。

漫游时单按 **Ctrl** 可释放鼠标。此时移动鼠标不会转动视角，可以直接点击展品、打开图录或操作界面，WASD 仍可行走。关闭展品后仍保留普通鼠标，再按一次 **Ctrl** 恢复环视。

按 **Esc** 暂停后，选择「返回展览主页」回到有动态主视觉的首页，选择「回到展厅入口」则回到三维展厅的前言展墙。

「空梁落月」沿中央通道两侧展出逝者的自述和生者的追忆。沿通道继续向右，穿过斜墙之间的开口即可进入「落红如雨」，再进入东端「芳草年年」。靠近留言墙时可阅读便签，也可从墙面详情进入海报工坊，为花海留下一份自己的作品。本地留言按页布置，每页最多 27 张。

## 平面图与验收

- [建筑校准与假设](docs/建筑校准.md) 记录图纸基准、通行口、局部推定及对比结果。
- `/?plan` 打开当前展厅的正交俯视，加上 `&white` 可仅看白模。序厅导览台和右下角小地图共用当前展厅布局。
- `/?debug` 打开验收机位。也可直接访问 `/?view=entrance`、`shared`、`curve`、`third`、`wall` 或 `exit`。新增近景可用 `/?view=portraits`、`/?view=letters`、`/?view=munch` 和 `/?view=ophelia`。
- `/?debug&demo` 打开本地聊天测试和调试访客。常规访问显示单机状态，留言按浏览器和站点保存。
- `/?review` 在本地开发环境为有关联的入展条目显示本地审阅图。对照 `ai art大作业展品.xlsx`，图录四组分别有 11、14、14、13 件，共 52 件。展签和图录沿用工作表顺序及编号。
- 启动开发服务器后运行 `node scripts/check-gallery.mjs`。可用 `GALLERY_SCREENSHOTS` 指定截图目录。
- [运行截图与验证记录](docs/验收.md) 提供白模对比、各区视角、界面和自动化结果。

## 更新展品与联机适配

- [展品配置模板](docs/展品配置模板.json) 与 [素材更新说明](docs/素材与接口.md) 包括展墙相对坐标、展柜绑定、正文、媒体、内容提示和来源字段。
- 空间数据在 `src/frontend/data/layout.js`，展览文案在 `exhibition.js`，52 条公开图录在 `collection.json`，展柜与主展位配置在 `exhibits.json`，沿墙图版的位置由 `collection.js` 中的 `hang` 指定。[展品素材核对](docs/展品素材核对.md) 记录公开图版的来源与许可，以及逐项待补资料。
- 展厅入口是仓库根目录的 `index.html`。原有的第四单元 2D 与 3D 原型仍可在各自目录查看。工作区中的服务端草稿属于独立原型。

## 构建与静态部署

```sh
node node_modules/vite/bin/vite.js build --config vite.gallery.config.js
node node_modules/vite/bin/vite.js preview --config vite.gallery.config.js --host 127.0.0.1 --port 4173
```

将 `dist/` 作为静态站点根目录部署。使用 GitHub Pages 时，上传 `dist/` 内全部文件作为 Pages 工件。构建使用相对资源基址，可部署到仓库子路径。图片、音视频及平面图随构建一起输出。预览地址为 [http://127.0.0.1:4173/](http://127.0.0.1:4173/)。
