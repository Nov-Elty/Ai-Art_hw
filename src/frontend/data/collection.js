import records from './collection.json';
import originalDisplays from './exhibits.json';

export const collectionParts = [
  { id: 1, title: '逝者的自述', room: '空梁落月' },
  { id: 2, title: '生者的追忆', room: '空梁落月' },
  { id: 3, title: '落红如雨' },
  { id: 4, title: '芳草年年' },
];

const review = import.meta.env.DEV && new URLSearchParams(location.search).has('review');
export const collection = records.map(({ reviewMedia, ...record }) => ({
  ...record,
  media: review && reviewMedia ? [...record.media, reviewMedia] : record.media,
}));

const byId = new Map(collection.map(item => [item.id, item]));
const replacements = new Map([
  ['first-panel', 'part-1-01'],
  ['memory-writing', 'part-2-24'],
  ['sontag', 'part-3-10'],
]);
const noteArchives = {
  'modern-scans-a': ['part-4-08','part-4-09','part-4-10'],
  'modern-scans-b': ['part-4-11','part-4-12','part-4-13'],
};

export const displays = originalDisplays.map(original => {
  const id = replacements.get(original.id);
  if(id)return {...byId.get(id), display: original.display};
  if(original.id==='farewell-reading'){
    return {...original, relatedExhibits:['part-1-01','part-1-02','part-2-01'].map(key=>byId.get(key))};
  }
  if(original.id==='salome'){
    const relatedExhibits=['part-3-03','part-3-04'].map(key=>byId.get(key));
    return {
      ...original, author:'奥布里·比亚兹莱',
      category:'并读展签', statusLabel:'并读导览',
      description:'从《孔雀裙》读到《高潮》，看比亚兹莱怎样用同样的黑白线条，引导我们观看两种截然不同的场面。',
      text:'先沿《孔雀裙》的长裙轮廓向下看。羽眼纹逐渐占据画面，人物的视线仍悬在上方。再移向《高潮》：大片空白隔开两张脸，飘起的发丝把目光带回即将发生的接触。\n\n两幅插画都取自王尔德的《莎乐美》。在戏剧中，场面随对白和动作推进。纸页上的画面停在一个瞬间，观看的时间由读者决定。你在哪一幅前停得更久？',
      source:'课程项目策展撰写；原作版本见下列图版条目',
      license:'并读文字为项目原创，图版为公有领域',
      relatedExhibits,
      media:relatedExhibits.flatMap(item=>item.media.filter(m=>m.kind==='image' && m.license)),
    };
  }
  if(original.id==='wall-guide'){
    const shen=byId.get('part-4-07');
    return {...original, inscription:shen.inscription, relatedExhibits:[shen],
      description:'从沈从文留在听涛山的短句，走向观众的便签。转身到对面的留言墙，你可以写下希望别人记得的一件小事。'};
  }
  if(Object.hasOwn(noteArchives,original.id)){
    return {...original, statusLabel:'图版许可待核对', media:[],
      license:'具体图版的公开展出许可待核对',
      relatedExhibits:noteArchives[original.id].map(key=>byId.get(key))};
  }
  return original;
});

displays.push({
  ...byId.get('part-4-01'),
  display: {wall: 'east', along: .38, y: 2.87, width: 2.2, height: .92},
});
