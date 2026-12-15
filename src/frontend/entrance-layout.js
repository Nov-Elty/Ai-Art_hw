export const posterKey='finite-life.entrance-layout.v1';
export const draftKey=posterKey+'.draft';
export const printWidth=1440,printHeight=960;
// Extend the paper above and below the artwork, keeping saved offsets in place.
export const printInset=90;

// Bounds use the original artwork coordinates. Offsets are relative to
// the original layout so that zeroing a single layer restores its alignment.
export const layers={
  moon:{name:'朱红月亮',box:[-80,-385,820,840]},
  heading:{name:'中英文主标题',box:[76,65,486,546]},
  subtitle:{name:'中英文副标题',box:[80,658,486,80]},
  chapters:{name:'三个单元名',box:[81,464,114,146]},
  blossom:{name:'左下原版白花',box:[621,517,223,156]},
  portrait:{name:'整组人像与拼贴',box:[608,0,782,774]},
  manuscript:{name:'左侧手稿',box:[608,115,219,347],parent:'portrait'},
  face:{name:'银灰人像',box:[637,325,216,251],parent:'portrait'},
  wing:{name:'红色蝶翼',box:[1090,208,253,186],parent:'portrait'},
  dots:{name:'上方网点',box:[687,0,241,187],parent:'portrait'},
  flower:{name:'右下网点花',box:[1190,370,185,382],parent:'portrait'},
  fragments:{name:'竖向拼贴纸片',box:[611,12,771,822]},
  petals:{name:'散落的白花瓣',box:[548,742,725,96]}
};
export const initial=()=>({x:0,y:0,scale:100});
// The approved entrance print is also the starting point on a new browser.
// Keep offsets in the original coordinate system so saved drafts still line up.
export const exhibitionLayout=()=>({
  moon:{x:195,y:180,scale:51},
  manuscript:{x:-62,y:31,scale:145},
  face:{x:-34,y:0,scale:100},
  wing:{x:-57,y:16,scale:100},
  dots:{x:-79,y:-28,scale:55},
  flower:{x:39,y:49,scale:59}
});
export function readLayout(key=posterKey){
  const layout={};
  try{
    const data=JSON.parse(localStorage.getItem(key)??localStorage.getItem(posterKey));
    if(!data || typeof data!=='object' || Array.isArray(data))return exhibitionLayout();
    for(const id of Object.keys(layers)){
      const {x,y,scale}=data?.[id]??{};
      if([x,y,scale].every(Number.isFinite) && Math.abs(x)<=printWidth && Math.abs(y)<=printHeight && scale>=10 && scale<=300){
        layout[id]={x,y,scale};
      }
    }
  }catch{return exhibitionLayout();}
  return layout;
}

export function layerTransform(layout,id){
  const [left,top,w,h]=layers[id].box;
  const {x,y,scale}=layout[id]??initial();
  const s=scale/100;
  return {s,tx:x+(1-s)*(left+w/2),ty:y+(1-s)*(top+h/2)};
}
