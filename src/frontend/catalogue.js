import {asset} from './spatial.js';
import {el,button,formField} from './dom.js';
import {exhibition,units} from './data/exhibition.js';
import {blankNote,colors,fonts,ornaments} from './services.js';
import {noteFont} from './note-wall.js';

export function createCatalogue(dialog, onClose) {
  const inner=dialog.querySelector('.dialog-content');

  function pauseMedia() {
    inner.querySelectorAll('audio,video').forEach(player=>player.pause());
  }
  function close() {
    if(!dialog.open) return;
    pauseMedia();
    dialog.close();
    onClose();
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  function open(kicker,title){
    pauseMedia();
    inner.replaceChildren(el('p','kicker',kicker),el('h2','dialog-title',title));inner.scrollTop=0;
    if(!dialog.open) dialog.showModal();
    dialog.querySelector('.close').focus();
    return inner;
  }
  function text(container,value,cls='reading-copy'){
    if(value)container.append(el('p',cls,value));
  }
  function zoom(media) {
    pauseMedia();
    const savedPage=[...inner.childNodes],savedScroll=inner.scrollTop;
    const back=button('返回图录','quiet',()=>{
      inner.replaceChildren(...savedPage);inner.scrollTop=savedScroll;
    });
    const img=el('img','zoom-image');img.src=asset(media.url);img.alt=media.label || '展品图片';
    inner.replaceChildren(back,img,el('p','caption',media.label||''));inner.scrollTop=0;back.focus();
  }
  function mediaBlock(item) {
    const gallery=el('div','media-grid');
    for(const m of item.media ?? []){
      const figure=el('figure','media-item');
      const cap=[m.label,m.category].filter(Boolean).join(' / ');
      if(m.kind==='image'){
        const img=el('img');img.src=asset(m.url);img.alt=m.label || item.title;
        img.loading='lazy';
        const control=button('','image-button',()=>zoom(m));
        control.setAttribute('aria-label','放大查看 '+img.alt);
        img.addEventListener('error',()=>{control.replaceWith(el('p','notice','图片暂不可用'));});
        control.append(img);figure.append(control);
      }
      if(m.kind==='audio' || m.kind==='video'){
        const player=el(m.kind);player.controls=true;player.preload='none';player.src=asset(m.url);
        player.addEventListener('play',()=>gallery.querySelectorAll('audio,video').forEach(other=>{if(other!==player)other.pause();}));
        player.addEventListener('error',()=>figure.append(el('p','notice','媒体暂不可用。')));
        if(m.kind==='video' && m.poster)player.poster=asset(m.poster);
        if(m.captions){
          const track=el('track');track.src=asset(m.captions);track.kind='captions';track.srclang='zh';track.label='中文';track.default=true;player.append(track);
        }
        figure.append(player);
        if(m.transcript){
          const details=el('details');details.append(el('summary','','文字记录'),el('p','reading-copy',m.transcript));figure.append(details);
        }
      }
      if(m.kind==='link') {
        const link=el('a','quiet',m.label || '查看资料来源');
        const url=new URL(m.url,location.href);
        if(['http:','https:'].includes(url.protocol)){link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';figure.append(link);}
      }
      figure.append(el('figcaption','caption',cap));
      if(m.source || m.license)figure.append(el('p','caption',[m.source,m.license].filter(Boolean).join(' / ')));
      gallery.append(figure);
    }
    return gallery;
  }
  function exhibit(item) {
    const container=open(units[item.unit].title+' / '+item.category,item.title);
    text(container,[item.author,item.year].filter(Boolean).join(' / '),'byline');
    text(container,item.description,'standfirst');
    text(container,item.text);
    text(container,item.interpretation);
    if(item.media?.length) {
      if(item.warning) {
        const notice=el('section','notice');notice.append(el('strong','','内容提示'),el('p','',item.warning));
        notice.append(button('继续查看','primary',()=>notice.replaceWith(mediaBlock(item))));
        container.append(notice);
      } else container.append(mediaBlock(item));
    }
    const meta=el('dl','metadata');
    const state={candidate:'候选，待确认',original:'项目原创',placeholder:'占位素材',confirmed:'已确认'};
    for(const [label,value] of [['展出状态',state[item.status]],['材料性质',item.category],['来源',item.source],['版权／许可',item.license]]) {
      if(value)meta.append(el('dt','',label),el('dd','',value));
    }
    container.append(meta);
  }
  function preface(){
    const content=open('展览前言',exhibition.title);
    text(content,exhibition.subtitle,'standfirst');
    text(content,exhibition.preface);
    text(content,'从入口向右进入「空梁落月」。沿通道两侧阅读逝者的自述与生者的追忆，穿过斜墙间的开口进入「落红如雨」，在最右侧的「芳草年年」阅读或写下一张便签。');
  }
  return {open,exhibit,preface,close,get isOpen(){return dialog.open;}};
}

function noteCard(note,fallback='把你想被记住的一件小事写在这里。') {
  const preview=el('div','note-paper');
  preview.style.background=colors[note.color];preview.style.fontFamily=noteFont[note.font];
  const decoration=el('span','note-mark',ornaments[note.ornament]);
  const body=el('p','note-text',note.text||fallback);
  preview.append(decoration,body,el('small','',note.demo?'演示便签':(!note.anonymous && note.name)||'匿名'));
  if(note.image?.url){
    const img=el('img','note-image');img.src=asset(note.image.url);img.alt=note.image.alt||'便签配图';preview.append(img);
  }
  return preview;
}

export function noteUI(catalogue,service,per,onPage) {
  let page=0,notes=[],request=0;
  async function load(newId) {
    const revision=++request;
    const next=await service.list();
    if(revision!==request)return false;
    notes=next;page=newId?0:Math.min(page,Math.max(0,Math.ceil(notes.length/per)-1));onPage(notes,page,newId);
    return true;
  }
  service.subscribe(()=>{load().catch(console.error);});
  const ready=load();
  function editor(nickname,onSubmit) {
    const draft={...blankNote(),name:nickname};
    const content=catalogue.open('芳草年年 / 留声纸墙','留下一句话');
    const form=el('form','note-editor');
    const controls=el('div','editor-form'), preview=el('aside','editor-preview');
    const input=el('textarea');input.rows=5;input.maxLength=220;input.required=true;input.placeholder=exhibition.prompt;
    const counter=el('small','caption','0 / 220');
    const row=el('div','swatches');
    row.setAttribute('role','group');row.setAttribute('aria-label','纸张颜色');
    const colorNames=['米白','浅黄','浅绿','灰蓝','淡粉'];
    Object.keys(colors).forEach((color,i)=>{
      const control=button('','swatch',()=>{
        draft.color=color;
        for(const each of row.children)each.setAttribute('aria-pressed',String(each===control));
        refresh();
      });
      control.style.background=colors[color];control.title=colorNames[i];
      control.setAttribute('aria-label',colorNames[i]);control.setAttribute('aria-pressed',String(color===draft.color));row.append(control);
    });
    const font=el('select'), ornament=el('select');
    Object.entries(fonts).forEach(([id,label])=>{const option=el('option','',label);option.value=id;font.append(option);});
    Object.entries({plain:'无装饰',sprig:'叶枝',star:'微光',circle:'圆印'}).forEach(([id,label])=>{const option=el('option','',label);option.value=id;ornament.append(option);});
    const settings=el('div','editor-options');settings.append(formField('字体',font),formField('装饰',ornament));
    const anon=el('input');anon.type='checkbox';anon.checked=true;
    const anonLabel=el('label','check');anonLabel.append(anon,el('span','','匿名'));
    const name=el('input');name.maxLength=18;name.value=nickname;name.disabled=true;name.autocomplete='off';
    const status=el('p','caption');status.setAttribute('role','status');
    const submit=el('button','primary','贴到墙上');submit.type='submit';
    controls.append(formField('留言',input),counter,el('p','field-label','纸张颜色'),row,settings,anonLabel,formField('昵称',name),status,submit);
    form.append(controls,preview);content.append(form);
    function refresh(){
      Object.assign(draft,{text:input.value,color:draft.color,font:font.value,ornament:ornament.value,anonymous:anon.checked,name:name.value});
      name.disabled=anon.checked;counter.textContent=input.value.length+' / 220';
      preview.replaceChildren(el('p','field-label','实时预览'),noteCard(draft),el('p','caption','便签保存在此浏览器。'));
    }
    form.addEventListener('input',refresh);
    form.addEventListener('submit',async e=>{
      e.preventDefault();submit.disabled=true;
      try {
        const note=await service.submit(draft);
        await load(note.id);
        if(form.isConnected){catalogue.close();onSubmit(note);}
      } catch(error){status.textContent=error.message;submit.disabled=false;}
    });
    refresh();input.focus();
  }

  function wall(nickname,onSubmit) {
    const content=catalogue.open('芳草年年 / 留言墙',exhibition.question);
    content.append(el('p','standfirst',exhibition.prompt));
    content.append(el('p','caption','此处展示本浏览器保存的留言和标注过的演示便签。'));
    const controls=el('div','wall-controls');
    const grid=el('div','note-index');
    const write=button('留下一句话','primary',()=>editor(nickname,onSubmit));
    const back=button('上一页','quiet',()=>turn(-1));
    const next=button('下一页','quiet',()=>turn(1));
    const count=el('span','caption');count.setAttribute('role','status');
    controls.append(write,back,count,next);content.append(controls,grid);
    function turn(delta) {
      page+=delta;onPage(notes,page);draw();
    }
    function draw(){
      const pages=Math.max(1,Math.ceil(notes.length/per));
      count.textContent='第 '+(page+1)+' / '+pages+' 页';
      back.disabled=page===0;next.disabled=page>=pages-1;grid.replaceChildren();
      for(const note of notes.slice(page*per,(page+1)*per)){
        const b=button('','note-index-item',()=>read(note,()=>wall(nickname,onSubmit)));
        b.setAttribute('aria-label','阅读便签 '+note.text.slice(0,25));b.append(noteCard(note));grid.append(b);
      }
    }
    draw();
  }
  function read(note,back) {
    const content=catalogue.open('芳草年年 / '+(note.demo?'演示便签':'浏览器留言'),'墙上的一句话');
    content.append(noteCard(note));
    if(back)content.append(button('返回留言墙','quiet',back));
  }
  return {ready,wall,read};
}
