export const calibration = {
  xOrigin: 5, zOrigin: 79, pixelsPerX: (1055 - 5) / 45, pixelsPerZ: (261 - 79) / 8.6,
  imageWidth: 1078, imageHeight: 374
};

export const point = ([x, z]) => [
  (x - calibration.xOrigin) / calibration.pixelsPerX,
  (z - calibration.zOrigin) / calibration.pixelsPerZ
];

export const pixel = ([x, z]) => [
  x * calibration.pixelsPerX + calibration.xOrigin,
  z * calibration.pixelsPerZ + calibration.zOrigin
];

const wall = (id, points, settings = {}) => ({ id, points: points.map(point), thickness: .18, height: 3.65, ...settings });
const display = { height: 2.86, thickness: .13 };
const chapterBoundary = 840;
const annex = { thickness: .22 };
const curve = (id, start, segments, settings = display) => {
  const points = [start];
  for (const [b, c, d] of segments) {
    const a = points.at(-1);
    for (let i = 1; i <= 36; i++) {
      const t = i / 36, s = 1 - t;
      points.push(a.map((v, axis) => s**3*v + 3*s*s*t*b[axis] + 3*s*t*t*c[axis] + t**3*d[axis]));
    }
  }
  return wall(id, points, settings);
};

const pillar = (id, at, dimensions) => ({ id, at: point(at), dimensions });
const fixture = (id, at, dimensions, style, angle = 0) => ({ id, at: point(at), dimensions, style, angle });
const area = (id, a, b, label) => ({id, a: point(a), b: point(b), label: point(label)});
const view = (id, title, at, towards, pitch = 0) => ({ id, title, at: point(at), towards: point(towards), pitch });

export const layout = {
  width: 45, depth: 8.6, ceiling: 3.65, eye: 1.64, radius: .23, speed: 2.18,
  bounds: [point([5, 62]), point([1042, 340])],
  gridAxes: [5, 213, 421, 631, 840, 1055].map(x => point([x, 79])[0]),
  doors: [
    ['entrance', [18, 271], [48, 271]],
    ['secondary', [389, 271], [413, 271]],
    ['exit', [644, 271], [677, 271]],
    ['west-portal-a', [99, 200], [126, 177]],
    ['west-portal-b', [140, 161], [163, 137]],
    ['third', [584, 167], [607, 114]]
  ].map(([id,a,b]) => ({id,a:point(a),b:point(b)})),
  walls: [
    wall('north', [[5,62],[1042,62]], annex),
    wall('west', [[5,62],[5,271]], annex),
    wall('east', [[1042,62],[1042,271]], annex),
    wall('corridor-west', [[5,271],[5,340]], annex),
    wall('corridor-east', [[1042,271],[1042,340]], annex),
    wall('corridor-south', [[5,340],[1042,340]], annex),
    wall('south-west', [[5,271],[18,271]], annex),
    wall('south-a', [[48,271],[389,271]], annex),
    wall('south-b', [[413,271],[644,271]], annex),
    wall('south-c', [[677,271],[1042,271]], annex),
    wall('intro', [[59,239],[99,200]], {...display, thickness:.20, finish:'slate'}),
    wall('portal-pier', [[126,177],[140,161]], display),
    wall('portal-return', [[163,137],[206,77]], display),
    curve('west-display', [13,143], [[[42,160],[11,194],[21,253]]], {height:.94,thickness:.54,coping:false}),
    curve('upper-west', [241,63], [[[220,68],[207,94],[221,119]], [[201,108],[187,109],[173,123.05]]]),
    curve('upper-arc-a', [374,63], [[[403,63],[425,93],[411,124]]]),
    // Keep the painted face and coping clear of the north wall and column.
    curve('upper-arc-b', [421,124], [[[408,85],[440,61],[469,64]], [[525,70],[530,142],[455,157]]]),
    wall('upper-cabinet', [[505,137],[505,154],[455,157]], {...display,height:.95,coping:false}),
    // Both partition ends meet in front of the thicker equipment room wall.
    curve('lower-first', [116,206], [[[116,236],[112,263],[137,263]], [[173,263],[250,263],[286,263]], [[306,263],[306,240],[306,206]]]),
    curve('lower-arc', [268,157], [[[292,170],[323,189],[377,169]]]),
    curve('lower-return', [268,157], [[[282,164],[306,184],[306,206]]]),
    wall('lower-brace', [[325,204],[376,169]], display),
    wall('equipment', [[308,271],[308,204],[388,204],[388,271]], annex),
    wall('equipment-inner-a', [[328,207],[328,271]], annex),
    wall('equipment-inner-b', [[371,207],[371,271]], annex),
    wall('lower-second', [[430,197],[430,268],[515,268],[515,196]], display),
    wall('lower-second-end', [[515,203],[538,203],[538,271]], annex),
    wall('third-diagonal-south', [[540,265],[584,167]], {...display, finish:'chalk'}),
    wall('third-diagonal-north', [[607,114],[622,79]], {...display, finish:'chalk'}),
    wall('third-south-return', [[540,267],[620,267],[620,264],[638,264],[638,235]], display),
    wall('utility', [[679,270],[679,233],[724,233]], annex),
    wall('restrooms', [[724,271],[724,202],[954,202],[954,271]], annex),
    // The north end leaves a passage beside the existing structural column.
    wall('butterfly-partition', [[chapterBoundary,202],[chapterBoundary,126]], {...display,thickness:.16}),
    wall('restrooms-inner-a', [[793,202],[793,271]], annex),
    wall('restrooms-inner-b', [[835,202],[835,271]], annex),
    curve('east-display', [955,247], [[[963,270],[976,270],[995,270]], [[1026,270],[1040,261],[1040,237]]])
  ],
  columns: [
    ...[5,213,421,631,840,1050].map((x,i) => pillar('north-' + i,[Math.min(x,1037),67],[.78,3.65,.96])),
    ...[5,213,421,631,840,1042].map((x,i) => pillar('south-' + i,[x,271],[.78,3.65,.76])),
    ...[5,108,213,318,421,526,631,736,840,941,1042].map((x,i) => pillar('corridor-' + i,[x,336],[.82,3.65,.76]))
  ],
  enclosed: [
    [[308,204],[388,204],[388,271],[308,271]],
    [[679,233],[724,233],[724,271],[679,271]],
    [[724,202],[954,202],[954,271],[724,271]]
  ].map(points => points.map(point)),
  fixtures: [
    fixture('desk',[200,226],[1.48,1.01,.67],'reading'),
    fixture('empty-chair',[243,228],[.57,1.02,.59],'chair',-2.73),
    fixture('letter-stool',[228,232],[.48,.485,.39],'book',-2.94),
    fixture('case',[480,239],[1.58,1.13,.68],'glass'),
    fixture('memory-case',[369,103],[1.28,1.02,.52],'glass',-.81),
    fixture('portrait-bench',[307,150],[1.65,.45,.46],'bench',-.28),
    fixture('loquat-pot',[407,134],[.5,.44,.5],'loquat'),
    fixture('blossom-table',[671,73],[2.16,.395,.47],'blossom'),
    fixture('munch-case',[781,179],[1.34,1.08,.68],'glass',Math.PI),
    fixture('comparison-bench',[745,124],[1.82,.44,.51],'bench'),
    fixture('conversation-bench',[948,161],[1.8,.44,.46],'bench',-.18),
    {id:'writing-desk',at:[36.91+.09*Math.sin(2.74),5.03+.09*Math.cos(2.74)],dimensions:[1.42,.96,.88],style:'writing',angle:2.74},
    fixture('east-planter',[1007,184],[.51,.53,.51],'plant'),
    fixture('west-planter',[878,83],[.48,.53,.48],'plant')
  ],
  areas: [
    area('entrance',[5,62],[160,271],[58,117]),
    area('remembrance',[160,62],[539,271],[333,142]),
    area('unit3',[539,62],[chapterBoundary,271],[718,155]),
    area('unit4',[chapterBoundary,62],[1042,271],[965,145])
  ],
  views: [
    view('entrance','入口与主视觉',[39,169],[79,219.5],-.065),
    view('promo','入口宣传视频墙',[43,169],[109,62],.026),
    view('guide','序厅导览墙与导览台',[103,167],[5,167],.016),
    view('guide-desk','导览台近景',[72,188],[22,192],-.222),
    view('shared','空梁落月共享通道',[248,146],[426,145],.035),
    {...view('moonlight','空梁落月 · 长凳与窗影',[353,121],[290,155],-.38),minHorizontalFov:73},
    {...view('chair','空梁落月 · 窗下空椅',[218,178],[227,236],-.30),minHorizontalFov:84},
    {...view('loquat','空梁落月 · 项脊轩志与枇杷',[341,125],[411,110],-.075),minHorizontalFov:78},
    {...view('sunset','落红如雨 · 斜阳与落花',[695,166],[695,62],-.128),minHorizontalFov:76},
    {...view('morning','芳草年年 · 晨光',[875,114],[961,162],-.24),minHorizontalFov:82},
    {...view('keats','芳草年年 · 水上书',[968,143],[1042,153],.175),minHorizontalFov:77},
    {...view('blossom','落红如雨 · 花枝与葬花',[674,121],[672,63],-.04),minHorizontalFov:69},
    view('skylight','共享通道 · 采光顶与弧墙',[265,120],[328,165],.36),
    view('moon-fork','空梁落月 · 两条线索',[86,137],[133,169],-.035),
    view('moon-entry','空梁落月 · 入口题记',[123,82],[184,108],-.06),
    {...view('family','空梁落月 · 两封家书',[181,208],[171,262],-.026),minHorizontalFov:87},
    {...view('nobel','空梁落月 · 身后的安排',[249,196],[304,230],.025),minHorizontalFov:88},
    {...view('letter-wall','空梁落月 · 给谁的信',[175,232],[116,232],-.03),minHorizontalFov:65},
    {...view('body','空梁落月 · 身体的记录',[335,114],[326,178],-.035),minHorizontalFov:82},
    {...view('family-letters','空梁落月 · 两家的信',[565,123],[560,62],-.036),minHorizontalFov:76},
    {...view('unit1','空梁落月的阅读台',[193,189],[201,260],-.038),minHorizontalFov:82},
    view('unit2','空梁落月的照片与物件',[339,135],[285,68],.012),
    {...view('yan','颜真卿 · 祭侄文稿',[307,137],[307,62],.018),minHorizontalFov:92},
    {...view('xu','空梁落月 · 两张徐晓宏的照片',[267,106],[220,85],-.018),minHorizontalFov:82},
    view('elegy','空梁落月 · 遣悲怀与项脊轩志',[355,132],[396,77],-.02),
    view('zhao','空梁落月 · 赵云霄的信',[197,179],[199,263],-.008),
    {...view('sushi','空梁落月 · 十年一梦',[442,109],[507,116],.01),minHorizontalFov:102},
    view('jiangchengzi','空梁落月 · 江城子',[453,107],[481,146],-.01),
    view('xiaoshan','空梁落月 · 萧珊家书',[548,116],[545,62],-.01),
    view('yangjiang','空梁落月 · 杨绛代笔信',[573,118],[588,62],-.01),
    view('yan-angle','空梁落月 · 祭文展墙',[255,140],[321,63],.024),
    view('yan-left','空梁落月 · 左侧弧墙',[341,132],[254,76],.029),
    view('yan-detail','祭侄文稿 · 墨迹',[311,94],[308,62],.062),
    view('curve','弧形展墙',[397,158],[472,111],.02),
    view('third','落红如雨入口',[502,167],[568,203],-.04),
    view('wall','芳草年年留言墙',[923,145],[939,63],.035),
    view('wall-close','留言墙近处',[931,131],[939,63],.045),
    view('exit','原建筑过道',[619,306],[654,270]),
    view('cover','落红如雨展品与芳草年年',[667,151],[755,91],.07),
    view('catalogue','落红如雨 · 黛玉葬花与焚稿',[691,112],[694,63],-.21),
    view('media','空梁落月 · 从书信到声音',[471.5,170],[471.5,268],0),
    {...view('portraits','弧墙 · 安妮与父母',[458,137],[456,65]),minHorizontalFov:80},
    view('letters','弧墙 · 手迹与家书',[210,185],[222,263]),
    view('hamlet','落红如雨 · 王后的讲述',[627,234],[564,211]),
    view('camellia','落红如雨 · 茶花女遗事',[647,228],[679,251],-.02),
    view('fleurs','落红如雨 · 恶之花',[702,187],[702,233]),
    view('scrolls','落红如雨 · 诗画对读',[732,109],[731,63],-.02),
    view('woolf','落红如雨 · 方括号里的告别',[798,117],[793,63],-.03),
    view('manuscript','落红如雨 · 蒙克手稿',[781,158],[781,179],-.65),
    view('munch','落红如雨 · 病孩三联画',[781,134],[781,202]),
    view('butterfly','芳草年年 · 入口幕墙',[766,144],[840,164],-.045),
    view('ophelia','落红如雨 · 奥菲莉娅',[603,205],[582,267]),
    view('epilogue','芳草年年 · 结语',[892,157],[840,159],.01),
    view('inscription','芳草年年 · 碑文与手写便签',[949,109],[885,174],.01),
    view('workshop','芳草年年 · 写作台',[887,150],[866,185],-.29),
    view('arc-notes','芳草年年 · 弧墙手写便签',[997,206],[997,270],-.013),
    view('arc-side','芳草年年 · 弧墙侧面',[963,217],[1001,267],-.018),
    view('meadow','芳草年年 · 花径',[890,151],[980,167],-.29),
    view('first-note','留言墙首张便签',[878,118],[878,62],.2)
  ],
  memory: { wall:'north', along:.902, y:1.81, side:1, width:6.5, height:2.44, columns:9, rows:3 },
  poster: {wall:'intro', along:.50, y:1.45, side:-1, offset:-.012, width:2.40, height:2.48},
  trackRows: [103,239,319].map(z => point([5,z])[1])
};
