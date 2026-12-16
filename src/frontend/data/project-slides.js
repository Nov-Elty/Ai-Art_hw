// 一页只讲一个重点。图片均来自本仓库；待补充项不作为已完成成果展示。
export const projectSlides = [
  { id:'cover', group:'项目阐释', layout:'cover', title:'在生命有限的地方', subtitle:'在告别与追忆间书写生命', note:'从留下的话语，到继续的生活。' },
  { id:'background', group:'选题背景', layout:'statement', title:'如何面对一场告别', lead:'死亡既是生命的终点，\n也是人们不断尝试理解与表达的经验。', text:'文字承载着具体的生活、关系与愿望。\n在生命有限的处境中，我们借此理解自己，记住他人。', motif:'moon' },
  { id:'writing', group:'选题背景', layout:'triptych', title:'文字，让生命留下痕迹', items:[
    { title:'留下牵挂', text:'遗书与手记\n记录本人想说的话', motif:'moon' },
    { title:'追述逝者', text:'悼文与回忆\n保存共同生活的细节', motif:'lilies' },
    { title:'寄托想象', text:'文学的意象与叙事\n表达对消逝与生命的思考', motif:'butterfly' }
  ]},
  { id:'concept', group:'核心概念', layout:'statement', title:'在书写中，重新理解生命', lead:'一个人的生命，\n如何被表达、保存与重新理解？', text:'以文字为主体，借助影像走近书写者的生活与情感。\n从本人留下的话语、亲友的追忆，走向文学中的死亡书写。', motif:'butterfly' },
  { id:'questions', group:'策展提问', layout:'questions', title:'带着三个问题，走进展览', items:[
    { title:'当生命走向终点', text:'我们希望留下什么？' },
    { title:'当一个人离开', text:'我们通过怎样的文字记住他？' },
    { title:'当死亡进入文学', text:'美感与意义，表达了怎样的生命理解？' }
  ]},
  { id:'chapters', group:'单元结构', layout:'chapters', title:'从他人的文字，走向自身', items:[
    { title:'空梁落月', art:'remembrance', text:'逝者的自述 · 生者的追忆', motif:'moon' },
    { title:'落红如雨', art:'unit3', text:'文学中的死亡书写', motif:'lilies' },
    { title:'芳草年年', art:'unit4', text:'把讲述的权利交给观众', motif:'butterfly' }
  ]},
  { id:'space', group:'空间方案', layout:'plan', title:'让阅读成为一段行走', image:'assets/project/exhibition-plan.png', alt:'三单元布展图：原单元1与2合并为单元1，原单元3改为单元2，原单元4改为单元3', caption:'布展图 · 单元1 空梁落月 / 单元2 落红如雨 / 单元3 芳草年年', text:'从入口进入「空梁落月」，沿通道阅读自述与追忆；\n穿过斜墙开口走进「落红如雨」，最后抵达「芳草年年」。', note:'阅读 → 观看 → 参与 → 回望自身' },
  { id:'remembrance', group:'单元一 · 空梁落月', layout:'unit', title:'在自述与追忆之间', art:'remembrance', image:'assets/project/unit-one.png', alt:'空梁落月单元的虚拟展厅画面', caption:'虚拟展厅 · 空梁落月', lead:'一边，是本人留下的话。\n另一边，是生者继续的讲述。', text:'将家书、手记与悼文并置，\n从具体的关系与生活细节中理解一个人。' },
  { id:'literature', group:'单元二 · 落红如雨', layout:'unit', title:'当死亡进入文学', art:'unit3', image:'assets/project/unit-two.png', alt:'落红如雨单元的虚拟展厅画面', caption:'虚拟展厅 · 落红如雨', lead:'从文学的意象与叙事中，\n看见死亡被赋予的美感与意义。', text:'在阅读与观看之间，\n思考谁在讲述，又如何讲述一段生命。' },
  { id:'participation', group:'单元三 · 芳草年年', layout:'unit', title:'把最后一行，交给自己', art:'unit4', image:'assets/project/unit-three.png', alt:'芳草年年单元的虚拟展厅画面', caption:'虚拟展厅 · 芳草年年', lead:'读过他人的生命，\n也试着为自己写下墓志铭。', text:'从一种习惯、一段经历或一个愿望出发，\n借助 AI 将文字转译为意象海报，\n把对他人的理解，转化为对自身的思考。' },
  { id:'visual', group:'设计成果 · 主视觉', layout:'visual', title:'让告别与追忆，有形可见', image:'assets/visual/key.webp', alt:'纸张、人像、月亮、蝶翼和彼岸花构成的展览主视觉', items:[
    { title:'纸张与笔迹', text:'呼应文字与书写的主题' },
    { title:'人像与留白', text:'让目光回到具体的人' },
    { title:'月、花与蝶', text:'与三个展览单元相呼应' }
  ]},
  { id:'interaction', group:'设计成果 · AI 互动', layout:'steps', title:'从一句墓志铭，到 AI 意象海报', image:'assets/project/workshop.jpg', alt:'将墓志铭文字与AI配图结合的海报工坊', caption:'墓志铭海报工坊 · 文字与 AI 图像的共创', items:[
    { title:'人 · 写下牵挂', text:'写一句希望被记住的话，\n让生活经验成为创作起点。' },
    { title:'AI · 转译与绘图', text:'LLM 提炼意象与可编辑 Prompt，\n再由文生图模型生成配图。' },
    { title:'人 · 排版与留下', text:'调整字体、纸张或加入手绘，\n保存海报，或贴上留言墙。' }
  ], note:'接入 AI 时实时生成；未接入时可使用本地 AIGC 画库。' },
  { id:'process', group:'创作过程', layout:'workflow', title:'人主导构思，AI 辅助实现', tools:['ChatGPT','Codex'], items:[
    { title:'需求与构思', role:'人主导', text:'讨论主题、目标与展示方式；\n成员决定创意与框架，向 AI 明确需求。' },
    { title:'数据收集', role:'AI 辅助 · 人核验', text:'AI 协助检索、整理与初步清洗；\n成员逐项核对原始来源，剔除错误。' },
    { title:'网页制作', role:'AI 辅助 · 人修改', text:'AI 按布局与交互要求辅助编写代码；\n成员审阅、调试，补充细节。' },
    { title:'整合与审核', role:'人完成', text:'成员整合数据与代码，测试功能、\n校对内容，并统一格式。' }
  ]},
  { id:'team', group:'团队协作', layout:'team', title:'共同完成这场展览', members:[
    { name:'时艺宁', tasks:['概念提出、展览构思','单元 1 数据集收集及作品布置','主视觉设计'] },
    { name:'李明泽', tasks:['单元 1 数据集收集及作品布置','网页设计与项目阐述'] },
    { name:'曹彧', tasks:['统筹数据','制作宣传视频'] },
    { name:'熊梓娱', tasks:['单元 2 数据集收集及作品布置','阐释 PPT 制作'] },
    { name:'牛奕为', tasks:['单元 3 数据集收集及作品布置','互动板块实现'] }
  ]},
  { id:'ending', group:'回到自身', layout:'ending', title:'你希望，如何被记住？', lead:'又想怎样度过有限的生命？', text:'在阅读与观看之后，\n把他人的故事带回自己的生活。', motif:'butterfly' }
];
