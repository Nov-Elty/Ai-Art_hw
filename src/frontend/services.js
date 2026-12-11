export const colors={ivory:'#eee5d2',straw:'#ead9a8',sage:'#cfd8c4',mist:'#ced9df',rose:'#e4cecb'};
export const fonts={serif:'宋体',sans:'黑体',script:'楷体'};
export const ornaments={plain:'',sprig:'❧',star:'✦',circle:'◌'};
const key='finite-gallery.notes.v1';

const examples=[
  '她总记得把窗留一道缝。','我希望有人记得，我很喜欢听雨。','饭快好了，回来吧。','他答应过的事，会记在一张小纸上。',
  '我曾把每一次晚霞都看得很认真。','愿有人还会哼起我们唱过的歌。','我喜欢在别人回家前把灯打开。',
  '小路尽头，那棵树总是最先发芽。','希望把耐心和笑声留在这里。','请记得我在日常里笨拙的关心。',
  '把我想起来的时候，也可以去晒晒太阳。','窗台上有你爱喝的茶。'
];

function valid(note) {
  return note && typeof note.id==='string' && typeof note.text==='string' && note.text.length<=480 &&
    Object.hasOwn(colors,note.color) && Object.hasOwn(fonts,note.font) && Object.hasOwn(ornaments,note.ornament);
}

function load() {
  try {
    const notes=JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(notes)?notes.filter(valid):[];
  } catch { return []; }
}

const blank=()=>({color:'ivory',font:'serif',ornament:'plain',anonymous:true,text:'',name:'',image:null});
export {blank as blankNote};

/** Adapters expose async list/submit and a subscription returning an unsubscribe callback. */
export function createNoteService() {
  const listeners=new Set();
  const sample=examples.map((text,i)=>({...blank(),text,id:'example-'+i,demo:true,color:Object.keys(colors)[i%5],ornament:i%3===0?'sprig':'plain'}));
  const list=async()=>[...load().reverse(),...sample];
  function publish() { for(const listener of listeners) listener(); }
  return {
    list,
    async submit(draft) {
      const text=String(draft.text ?? '').trim().slice(0,220);
      if(!text) throw new Error('请先写下一句话。');
      const note={...blank(),id:crypto.randomUUID?.() ?? String(Date.now()),text,
        color:Object.hasOwn(colors,draft.color)?draft.color:'ivory',
        font:Object.hasOwn(fonts,draft.font)?draft.font:'serif',
        ornament:Object.hasOwn(ornaments,draft.ornament)?draft.ornament:'plain',
        anonymous:Boolean(draft.anonymous),
        name:draft.anonymous?'':String(draft.name ?? '').trim().slice(0,18),
        image:draft.image ?? null, createdAt:new Date().toISOString()
      };
      const save=()=>localStorage.setItem(key,JSON.stringify([...load(),note]));
      try {
        if(navigator.locks) await navigator.locks.request(key,save);
        else save();
      } catch { throw new Error('浏览器无法保存便签。请检查本地存储空间后重试。'); }
      publish();
      return note;
    },
    subscribe(listener) {
      listeners.add(listener);
      const storage=e=>{if(e.key===key || e.key===null) listener();};
      window.addEventListener('storage',storage);
      return ()=>{listeners.delete(listener);window.removeEventListener('storage',storage);};
    }
  };
}

/** A transport can implement these methods with WebSocket or Socket.IO. */
export function createMultiplayerService({demo=false}={}) {
  const listeners=new Set();
  let timer=null;
  return {
    get status(){return demo?'demo':'offline';},
    get onlineCount(){return null;},
    async connect(){
      if(!demo || timer) return;
      const dispatch=()=>{
        const t=performance.now()/1000;
        for(const listener of listeners) listener([{id:'debug-avatar',name:'调试人物',x:28.25+Math.sin(t*.38)*1.2,z:4.1,yaw:Math.cos(t*.38)>0?-Math.PI/2:Math.PI/2,walking:true}]);
      };
      timer=setInterval(dispatch,120); dispatch();
    },
    publishPose(){},
    onVisitors(listener){listeners.add(listener);return ()=>listeners.delete(listener);},
    disconnect(){clearInterval(timer);timer=null;for(const listener of listeners) listener([]);}
  };
}

export function createChatService({demo=false}={}) {
  const history=[], listeners=new Set();
  return {
    get status(){return demo?'demo':'offline';},
    async list(){return history.slice();},
    async send(name,text) {
      if(!demo) throw new Error('多人联机尚未接入。');
      const msg={name:name.trim()||'本地访客',text:text.trim().slice(0,240),time:new Date().toISOString()};
      if(!msg.text) return;
      history.push(msg);
      for(const cb of listeners) cb(msg);
    },
    subscribe(listener){listeners.add(listener);return ()=>listeners.delete(listener);}
  };
}
