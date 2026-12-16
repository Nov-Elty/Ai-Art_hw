// Pixel coordinates on yan-requiem-scroll.jpg. Right-to-left reading order.
export const scrollWidth=6903;
export const bodyRect=[4771,41,877,329];
// Register the high-resolution reproduction with the body on the full scroll.
// The reference grid for passage boxes is 1680 × 568 (including mounting).
export const bodyImage='assets/collection/yan-requiem-body.jpg';
export const bodySource='https://github.com/wwuhn/wwuhn.github.io/blob/90ecefcb326f35d8e3414c0e67e3f989cf297e16/calligraphy/三大行书/祭侄文稿.jpg';
export const bodyCrop=[273,0,3412,1292];
function register(...boxes){
  return boxes.map(([x,y,w,h])=>[
    (x-120)*bodyRect[2]/1500,y*bodyRect[3]/568,w*bodyRect[2]/1500,h*bodyRect[3]/568
  ]);
}
export const passages=[
  {
    title:'第十三叔',label:'自称与官衔',boxes:register([1496,258,75,118]),
    note:'“从父”两字被涂去，旁边补入“第十三”。接下来是一长串官衔，直到“真卿”二字，才写完自己的名字。',
    reading:'第十三叔银青光禄〔大〕夫使持节蒲州诸军事、蒲州刺史、上轻车都尉、丹杨县开国侯真卿'
  },
  {
    title:'惟尔挺生，夙标幼德',label:'追忆幼年',boxes:register([1187,2,67,391]),
    note:'“尔”指颜季明。写完祭告的仪式用语，颜真卿转向侄子，回想他年幼时便显露的品德。紧接着的“瑚琏”和“兰玉”，都是对家中子弟的赞美。',
    reading:'惟尔挺生，夙标幼德。宗庙瑚琏，阶庭兰玉。'
  },
  {
    title:'父陷子死，巢倾卵覆',label:'常山之变',boxes:register([673,213,70,349],[597,4,68,205]),
    note:'看右行的“父”字下方。“擒”被浓墨涂去，改作“陷”。“巢”字挤在右行最末，接着移到左行上方，读“倾卵覆”。',
    reading:'贼臣不救，孤城围逼。父陷子死，巢倾卵覆。'
  },
  {
    title:'魂而有知，无嗟久客',label:'告别',boxes:register([175,135,69,426],[122,14,52,76]),
    note:'“久客”指长久滞留在异乡。前面写到要为季明择日安葬，到了这里，叔父又直接对他说，倘若在天有知，别再为久留异乡叹息。',
    reading:'方俟远日，卜尔幽宅。魂而有知，无嗟久客。呜呼哀哉！尚飨。'
  }
];

// Simplified reading text. Editorial additions in brackets, deletions omitted.
export const transcription=[
  '维乾元元年，岁次戊戌，九月庚午朔，三日壬申，第十三叔银青光禄〔大〕夫使持节蒲州诸军事、蒲州刺史、上轻车都尉、丹杨县开国侯真卿，以清酌庶羞，祭于亡侄赠赞善大夫季明之灵曰：',
  '惟尔挺生，夙标幼德。宗庙瑚琏，阶庭兰玉。每慰人心，方期戬谷。',
  '何图逆贼间衅，称兵犯顺。尔父竭诚，常山作郡。余时受命，亦在平原。仁兄爱我，俾尔传言。尔既归止，爰开土门。土门既开，凶威大蹙。贼臣不救，孤城围逼。父陷子死，巢倾卵覆。天不悔祸，谁为荼毒？念尔遘残，百身何赎！呜呼哀哉！',
  '吾承天泽，移牧河关。泉明比者，再陷常山，携尔首榇，及兹同还。抚念摧切，震悼心颜。方俟远日，卜尔幽宅。魂而有知，无嗟久客。呜呼哀哉！尚飨。'
];
