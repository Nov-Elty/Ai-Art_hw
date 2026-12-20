import './project-slides.css';
import {asset} from './spatial.js';
import {projectSlides} from './data/project-slides.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lines = value => escape(value).replaceAll('\n','<br>');
const image = (path,alt='',className='') => `<img class="${className}" src="${asset(path)}" alt="${escape(alt)}" loading="lazy" decoding="async">`;
const motif = name => image(`assets/visual/${name}.webp`,'','ps-motif');
const figure = slide => `<figure class="ps-figure">${image(slide.image,slide.alt)}<figcaption>${escape(slide.caption)}</figcaption></figure>`;
const cards = (slide,chapter=false) => `<div class="ps-cards">${slide.items.map((item,i)=>`<div class="ps-card">
  ${item.motif ? motif(item.motif) : `<span class="ps-card-number" aria-hidden="true">0${i+1}</span>`}
  ${chapter ? `<h4>${image(`assets/visual/${item.art}.png`,item.title,'ps-chapter-art')}</h4>` : `<h4>${escape(item.title)}</h4>`}
  <p>${lines(item.text)}</p></div>`).join('')}</div>`;

function content(slide) {
  switch(slide.layout) {
    case 'cover': return `<div class="ps-cover-copy"><h3>${image('assets/visual/title.png',slide.title,'ps-title-art')}</h3><p class="ps-subtitle">${escape(slide.subtitle)}</p><p class="ps-cover-note">${escape(slide.note)}</p></div>${image('assets/visual/key.webp','','ps-cover-image')}`;
    case 'statement': case 'ending': return `<div class="ps-statement"><h3>${escape(slide.title)}</h3><p class="ps-lead">${lines(slide.lead)}</p><p class="ps-body-copy">${lines(slide.text)}</p></div><div class="ps-symbol" aria-hidden="true">${motif(slide.motif)}<span></span></div>`;
    case 'triptych': case 'chapters': return `<h3>${escape(slide.title)}</h3>${cards(slide,slide.layout==='chapters')}`;
    case 'questions': return `<h3>${escape(slide.title)}</h3><div class="ps-question-list">${slide.items.map((item,i)=>`<div><span class="ps-card-number" aria-hidden="true">0${i+1}</span><p><span>${escape(item.title)}</span><strong>${escape(item.text)}</strong></p></div>`).join('')}</div>`;
    case 'plan': return `<div class="ps-plan-copy"><h3>${escape(slide.title)}</h3><p class="ps-body-copy">${lines(slide.text)}</p><p class="ps-route">${escape(slide.note)}</p></div>${figure(slide)}`;
    case 'unit': return `<div class="ps-unit-copy"><h3>${escape(slide.title)}</h3>${image(`assets/visual/${slide.art}.png`,'','ps-unit-art')}<p class="ps-lead">${lines(slide.lead)}</p><p class="ps-body-copy">${lines(slide.text)}</p></div>${figure(slide)}`;
    case 'visual': return `${image(slide.image,slide.alt,'ps-visual-image')}<div class="ps-visual-copy"><h3>${escape(slide.title)}</h3>${slide.items.map(item=>`<div><h4>${escape(item.title)}</h4><p>${escape(item.text)}</p></div>`).join('')}</div>`;
    case 'steps': return `<h3>${escape(slide.title)}</h3><div class="ps-steps-body">${figure(slide)}<div class="ps-step-list">${slide.items.map((item,i)=>`<div><span class="ps-card-number" aria-hidden="true">0${i+1}</span><p><strong>${escape(item.title)}</strong>${escape(item.text)}</p></div>`).join('')}</div></div>${slide.note?`<p class="ps-pending-note">${escape(slide.note)}</p>`:''}`;
    case 'workflow': return `<div class="ps-workflow-heading"><h3>${escape(slide.title)}</h3><p class="ps-tools">${slide.tools.map(tool=>`<span>${escape(tool)}</span>`).join('')}</p></div><ol class="ps-workflow-list">${slide.items.map((item,i)=>`<li><span class="ps-card-number" aria-hidden="true">0${i+1}</span><div><div class="ps-workflow-step"><h4>${escape(item.title)}</h4><span>${escape(item.role)}</span></div><p>${lines(item.text)}</p></div></li>`).join('')}</ol>`;
    case 'team': return `<h3>${escape(slide.title)}</h3><table class="ps-team-table"><thead><tr><th scope="col">成员</th><th scope="col">分工</th></tr></thead><tbody>${slide.members.map(member=>`<tr><th scope="row">${escape(member.name)}</th><td>${member.tasks.map(task=>`<span>${escape(task)}</span>`).join('')}</td></tr>`).join('')}</tbody></table>`;
    case 'pending': return `<h3>${escape(slide.title)}</h3><p class="ps-pending-label">${escape(slide.lead)}</p>${cards(slide)}`;
    default: return '';
  }
}

export function projectSlidesMarkup() {
  return `<section id="project" class="project project-presentation" aria-labelledby="project-label" tabindex="-1">
    <header class="ps-section-heading"><h2 id="project-label">项目阐释</h2><p>在告别与追忆间书写生命</p></header>
    <div class="ps-deck" tabindex="0" role="region" aria-roledescription="幻灯片" aria-label="项目阐释，使用左右方向键翻页">
      <div class="ps-toolbar"><span class="ps-section-name">项目阐释</span><div><label class="visually-hidden" for="ps-jump">选择幻灯片</label><select id="ps-jump" aria-label="选择幻灯片">${projectSlides.map((slide,i)=>`<option value="${i}">${String(i+1).padStart(2,'0')} · ${escape(slide.group)}</option>`).join('')}</select><button type="button" class="ps-fullscreen">全屏演示 <span aria-hidden="true">⤢</span></button></div></div>
      <div class="ps-stage">${projectSlides.map((slide,i)=>`<article id="ps-${slide.id}" class="ps-slide ps-${slide.layout}" role="group" aria-roledescription="幻灯片" aria-label="第 ${i+1} 页，共 ${projectSlides.length} 页：${escape(slide.title)}" ${i?'hidden':''}>
        <p class="ps-kicker">${escape(slide.group)}</p><div class="ps-composition">${content(slide)}</div><div class="ps-slide-folio" aria-hidden="true"><span>在生命有限的地方</span><span>${String(i+1).padStart(2,'0')}</span></div>
      </article>`).join('')}</div>
      <nav class="ps-controls" aria-label="幻灯片翻页"><button type="button" class="ps-previous" aria-label="上一页" disabled><span aria-hidden="true">←</span> 上一页</button><p class="ps-status" role="status" aria-live="polite" aria-atomic="true">01 / ${projectSlides.length}</p><button type="button" class="ps-next" aria-label="下一页">下一页 <span aria-hidden="true">→</span></button></nav>
      <div class="ps-progress" aria-hidden="true"><span></span></div>
    </div>
    <footer class="ps-section-footer"><a href="#home">返回顶部 ↑</a><p>左右方向键翻页 · 手机可左右滑动</p><button id="project-enter" class="primary" form="entrance-form" disabled>进入展厅 <span aria-hidden="true">⟶</span></button></footer>
  </section>`;
}

export function initProjectSlides(root) {
  const deck=root.querySelector('.ps-deck'), slides=[...deck.querySelectorAll('.ps-slide')];
  const previous=deck.querySelector('.ps-previous'), next=deck.querySelector('.ps-next');
  const jump=deck.querySelector('#ps-jump'), fullscreen=deck.querySelector('.ps-fullscreen');
  let current=0, start=null;
  const show=index=>{
    index=Math.max(0,Math.min(slides.length-1,index));
    if(index===current)return;
    slides[current].hidden=true;current=index;slides[current].hidden=false;
    slides[current].scrollTop=0;
    previous.disabled=current===0;next.disabled=current===slides.length-1;
    jump.value=String(current);
    deck.querySelector('.ps-status').textContent=`${String(current+1).padStart(2,'0')} / ${slides.length}`;
    deck.querySelector('.ps-progress span').style.width=`${(current+1)/slides.length*100}%`;
    if(document.activeElement===previous && previous.disabled || document.activeElement===next && next.disabled)deck.focus({preventScroll:true});
  };
  deck.querySelector('.ps-progress span').style.width=`${100/slides.length}%`;
  previous.addEventListener('click',()=>show(current-1));
  next.addEventListener('click',()=>show(current+1));
  jump.addEventListener('change',()=>show(Number(jump.value)));
  deck.addEventListener('keydown',event=>{
    if(event.target.closest('input,textarea,select,[contenteditable]') || event.altKey || event.ctrlKey || event.metaKey || event.isComposing)return;
    const target={ArrowLeft:current-1,ArrowRight:current+1,Home:0,End:slides.length-1}[event.key];
    if(target===undefined)return;
    event.preventDefault();event.stopPropagation();show(target);
  });
  deck.querySelector('.ps-stage').addEventListener('pointerdown',event=>{
    if(event.pointerType==='touch' && event.isPrimary)start={x:event.clientX,y:event.clientY,id:event.pointerId};
  });
  deck.addEventListener('pointerup',event=>{
    if(!start || event.pointerId!==start.id)return;
    const dx=event.clientX-start.x,dy=event.clientY-start.y;start=null;
    if(Math.abs(dx)>56 && Math.abs(dx)>Math.abs(dy)*1.5)show(current+(dx<0?1:-1));
  });
  deck.addEventListener('pointercancel',()=>{start=null;});
  const syncFullscreen=()=>{fullscreen.innerHTML=document.fullscreenElement===deck?'退出全屏 <span aria-hidden="true">⤡</span>':'全屏演示 <span aria-hidden="true">⤢</span>';};
  fullscreen.addEventListener('click',async()=>{
    try {
      if(document.fullscreenElement===deck)await document.exitFullscreen();
      else await deck.requestFullscreen();
      deck.focus({preventScroll:true});
    } catch { deck.querySelector('.ps-status').textContent='浏览器暂不支持全屏，请使用窗口演示'; }
  });
  document.addEventListener('fullscreenchange',syncFullscreen);
  // Focus follows the home-page anchor, so arrows work without a second click.
  document.querySelector('a.project-link').addEventListener('click',()=>requestAnimationFrame(()=>deck.focus({preventScroll:true})));
  if(location.hash==='#project')deck.focus({preventScroll:true});

  // Borrow the live deck so the two entrances share content, keyboard and touch controls.
  return container=>{
    const homePage=current;
    const placeholder=document.createComment('project slides');
    deck.replaceWith(placeholder);
    const frame=document.createElement('div');
    frame.className='project project-presentation gallery-presentation';
    frame.append(deck);
    container.append(frame);
    show(0);
    slides[0].scrollTop=0;
    deck.focus({preventScroll:true});
    return ()=>{
      if(document.fullscreenElement===deck)document.exitFullscreen().catch(()=>{});
      placeholder.replaceWith(deck);
      show(homePage);
    };
  };
}
