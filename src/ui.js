// Legue Of Sm · live interface. The host alone owns gameplay state and preferences.
import {DIRECTOR} from './director.js';
import {canTraceStone} from './render.js';

const iconPaths={
  crest:'M5 22A12 12 0 1 1 27 22 M6 25l10 5 10-5 M4 12q12 3 24 0 M7 16h18 M10 13v9l-2 3 M22 13v9l2 3 M13 21l6-5-2 5-4 5Z',
  skip:'M5 7 17 16 5 25Z M18 7 29 16 18 25Z',
  close:'M8 8 24 24 M8 24 24 8',
  replay:'M5 11a12 12 0 1 1 1 13 M4 5l1 7 7-1 M15 8v16m4-13v10 M9 16h2m12 0h2',
  showcase:'M4 14q5-1 7-7l5-2 5 2q2 6 7 7l-8 0-4-3-4 3Z M7 15l2 7 5 3 2 1 2-1 5-3 2-7 M11 17l3 2m7-2-3 2 M13 22h6 M16 5V2',
  preview:'M9 19Q19 8 28 4l-6 9-9 9 M8 16l8 8m-4-4-8 8M4 9l3 1m4-6 1 3m10 15 5 4',
  blade:'M4 28l8-8 M7 16l9 9 M11 18 28 3l-2 6-12 12Z M4 25l3 3',
  pause:'M9 6h4v20H9z M19 6h4v20h-4z',
  audio:'M4 13h5l7-7v20l-7-7H4Z M21 11q5 5 0 10 M25 7q9 9 0 18',
  muted:'M4 13h5l7-7v20l-7-7H4Z M21 12l8 8m0-8-8 8',
  photo:'M4 10h6l2-4h8l2 4h6v16H4Z M21 17.5a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  settings:'M5 8h22 M8 15h16 M5 22h22 M11 5v6 M21 12v6 M14 19v6 M5 27h22',
  hidden:'M3 16Q16-1 29 16 16 33 3 16Z M11 16a5 5 0 1 0 10 0 5 5 0 1 0-10 0 M5 27 27 5',
  full:'M4 12V5h8 M20 5h8v7 M28 20v7h-8 M12 27H4v-7',
  orbit:'M4 15c1-8 23-8 24 1 0 7-14 8-21 4 M11 18l-5 2 4 4 M16 4v3m0 18v3',
  back:'M14 6 4 16l10 10 M4 16h24',
  next:'M4 16h24 M18 6l10 10-10 10',
  resume:'M8 5 26 16 8 27Z',
  help:'M5 8h22v16H5Z M9 13h1m3 0h1m3 0h1m3 0h1 M9 16h1m3 0h1m3 0h1m3 0h1 M11 20h10',
  q:'M3 20 28 5 17 17l6 1L6 28l8-9Z M3 14l12-6 M18 25l10-5',
  w:'M6 27Q19 23 19 10l-6 5L23 3l5 11-5-3q-1 15-17 16Z M5 21q5-1 8-6',
  e:'M27 12Q12-1 6 13Q12 6 23 13 M5 20q15 13 21-1-6 7-17 0 M2 18Q3 10 12 6 M30 14q-1 8-10 12 M12 16l4-3 4 3-4 3Z',
  r:'M16 2l3 10 9-6-6 10 6 4-9-1-3 11-3-11-9 1 6-4L4 6l9 6Z M16 11l2 5-2 4-2-4Z',
  dodge:'M10 7l11 9-11 9 M18 7l11 9-11 9 M3 12h8m-8 8h8',
  jump:'M6 17 16 6l10 11 M16 6v20 M7 26h3m12 0h3',
  capture:'M5 12V6h6 M21 6h6v6 M27 20v6h-6 M11 26H5v-6 M10 16a6 6 0 1 0 12 0 6 6 0 1 0-12 0',
};
const svg=name=>`<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round"><path d="${iconPaths[name]}"/></svg>`;
const btn=(act,ico,label,extra='',value='')=>`<button type="button" data-act="${act}" data-val="${value}" class="tool ${extra}" aria-label="${label}" title="${label}">${svg(ico)}</button>`;
const word=(act,ico,label,extra='')=>`<button type="button" class="word ${extra}" data-act="${act}">${svg(ico)}<span>${label}</span></button>`;
const arts={q:['Ảnh Bộ','Lướt nhanh, chém xuyên đội hình.'],w:['Thăng Vân','Hất đối thủ lên để nối đòn trên không.'],e:['Hồi Phong','Quét một vòng quanh người.'],r:['Vạn Ảnh','Dồn đầy nộ để tung chuỗi liên trảm.']};
const skills=Object.keys(arts);
const qualityNames={Auto:'Tự động',Smooth:'Mượt',Balanced:'Cân bằng',High:'Cao',Cinema:'Điện ảnh',Ultra:'Ultra'};
const toggles=[['reflections','Phản chiếu mặt nước'],['relief','Vân đá nổi'],['shafts','Tia sáng xuyên sương'],['rim','Ánh sáng viền'],['vignette','Tối viền ống kính'],['bloom','Quầng sáng'],['reducedMotion','Giảm chuyển động'],['showFps','Hiện FPS'],['hitNumbers','Số sát thương'],['audio','Âm thanh']];
const menuTop=`<header class="sheet-head"><h2>Cài đặt</h2>${btn('close','close','Đóng cài đặt')}</header>`;
const tools=`<nav id="toolbar" class="glass" aria-label="Công cụ">
  ${btn('pause','pause','Tạm dừng (Esc)')}
  ${btn('replay','replay','Xem lại mở đầu')}
  ${btn('audio','audio','Âm thanh (M)')}
  ${btn('photo','photo','Chế độ ảnh (C)')}
  ${btn('settings','settings','Cài đặt')}
</nav>`;
const discs=type=>skills.map(k=>`<button class="art art-${k}" data-act="${type}" data-val="${k}" aria-label="${arts[k][0]}" title="${arts[k][0]}">
  ${svg(k)}<span class="sweep"></span><span class="cooldown"></span><kbd data-key="${k}"></kbd></button>`).join('');
const mark=`<div class="mon">${svg('crest')}</div>`;
const seal=`<svg class="seal" aria-hidden="true" viewBox="0 0 96 96" fill="none" stroke="currentColor">
  <circle cx="48" cy="48" r="38.5" stroke-width=".68"/>
  <path d="M8 48A40 40 0 0 1 88 48 M13 62a37 37 0 0 0 12 14m46 0a37 37 0 0 0 12-14 M48 4v11m0 66v11M4 48h10m68 0h10 M18 18l6 6m54-6-6 6 M18 78l6-6m54 6-6-6"
    stroke-width="1.2"/>
  <path d="M24 35q12 7 24 4 12 3 24-4M27 44h42 M30 39l-1 19-4 4m41-23 1 19 4 4M40 56l20-15-11 14 4 1-17 12 7-11Z" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M38 74l10 4 10-4m-14 5 4 4 4-4M44 20l4-5 4 5-4 5Z" fill="currentColor" stroke="none"/>
</svg>`;
const title=`<h1 aria-label="Legue Of Sm"><span>Legue</span> <span><i>Of</i> Sm</span></h1>`;
const menu=(act,glyph,label,extra='')=>`<button class="menu-line ${extra}" type="button" data-act="${act}">
  ${svg(glyph)}<span>${label}</span><svg class="inlay" aria-hidden="true" viewBox="0 0 26 20" fill="none" stroke="currentColor">
  <path d="M2 10h21 M17 4l6 6-6 6" stroke-width="1.2"/></svg></button>`;
const film=`<div id="film">
    <div class="film-title">${seal}<div>${title}<span class="chapter">Hắc Môn</span></div></div>
    ${word('skip','skip','Bỏ qua','skip')}
    <div class="film-progress"></div>
  </div>`;
const lobby=`<div id="lobby">
  <div class="invitation">
    <div class="signature">
      <div class="seal-lockup">${seal}<span class="chapter">Chương I · Hắc Môn</span></div>
      ${title}
    </div>
    <nav class="actions" aria-label="Sảnh chính">
      ${menu('battle','blade','Vào trận','gate-action')}
      <div class="lobby-nav">
        ${menu('showcase','showcase','Nhân vật')}
        ${menu('preview','preview','Kiếm thuật')}
        ${menu('help','help','Điều khiển','help-action')}
      </div>
    </nav>
  </div>
  <div class="orbit-hint">${svg('orbit')}<span>Kéo để xoay · Cuộn để phóng to</span></div>
</div>`;
const preview=`<div id="preview">
    ${word('lobby','back','Về sảnh','return')}
    <div class="selection">
      <div class="sup">${svg('crest')}Kiếm thuật</div>
      <h2 id="art-name"></h2>
      <p id="art-description"></p>
      <div class="discs">${discs('skill')}</div>
      <div class="casting"><i></i></div>
    </div>
</div>`;
const battle=`<div id="battle">
  <div class="vitals">${mark}<div class="meters">
    <div class="vitals-head"><strong>1001</strong><span id="wave"></span><span id="hp-text"></span></div>
    <div class="vitals-row"><span aria-hidden="true">Sinh lực</span><div class="meter" role="meter" aria-label="Sinh lực" aria-valuemin="0" aria-valuemax="100" id="health"><i></i></div></div>
    <div class="vitals-row"><span aria-hidden="true">Nộ</span><div class="meter" role="meter" aria-label="Nộ" aria-valuemin="0" aria-valuemax="100" id="rage"><i></i></div></div>
  </div></div>
  <div id="combo" hidden><span></span><small>liên kích</small></div>
  <div class="discs">${discs('input')}</div>
  <div class="touch-controls">
    <div id="move-pad" aria-label="Cần di chuyển"><i></i></div>
    <div id="touch-hit">${btn('input','jump','Nhảy','','jump')}${btn('input','dodge','Né','','dodge')}${btn('input','blade','Đánh','','attack')}</div>
  </div>
</div>`;
const settings=`<section id="settings" class="overlay" hidden role="dialog" aria-modal="true" aria-label="Cài đặt">
  <div class="sheet">
    ${menuTop}
    <div class="sheet-body">
      <div class="setting-nav" role="group" aria-label="Mục cài đặt">
        <button data-tab="display">Hình ảnh</button><button data-tab="controls">Điều khiển</button><button data-tab="credits">Thông tin</button>
      </div>
      <div class="setting-page" data-panel="display">
        <div class="quality-title">Chất lượng <span id="renderer-name" role="status"></span></div>
        <div class="quality-grid">${Object.entries(qualityNames).map(([q,label])=>`<button data-quality="${q}">${label}<small>${q==='Ultra'?'WebGPU':q}</small></button>`).join('')}</div>
        <p id="gpu-note" hidden>Ultra cần WebGPU trên trình duyệt và thiết bị tương thích.</p>
        <label class="exposure"><span>Phơi sáng</span><input type="range" min="-1.5" max="1.5" step=".1" id="exposure"><output for="exposure"></output></label>
        ${toggles.map(([key,label])=>`<label class="option"><span>${label}</span><input type="checkbox" data-option="${key}" role="switch"><i></i></label>`).join('')}
      </div>
      <div class="setting-page" data-panel="controls" hidden>
        <div class="touch-guide">
          <h3>Cảm ứng</h3>
          <dl>
            <dt>${svg('orbit')}Di chuyển</dt><dd>Kéo cần bên trái</dd>
            <dt>${svg('blade')}Liên kích</dt><dd>Giữ nút kiếm</dd>
            <dt>${svg('jump')}Nhảy / Né</dt><dd>Hai nút cạnh kiếm</dd>
            <dt>${svg('preview')}Kỹ năng</dt><dd>Bốn nút phía trên</dd>
          </dl>
          <p>Ở sảnh, kéo để xoay góc nhìn; chụm hoặc tách hai ngón để thu phóng.</p>
        </div>
        <h3>Bố trí bàn phím</h3>
        <div class="layout-pick"><button data-layout="wasd">WASD</button><button data-layout="classic">Cổ điển</button></div>
        <dl id="bindings"></dl>
        ${word('fullscreen','full','Toàn màn hình','fullscreen')}
      </div>
      <div class="setting-page" data-panel="credits" hidden>
        ${mark}
        <h2>Legue Of Sm</h2>
        <h3>Đồ họa</h3><p>WebGL 2 · WebGPU<br>Three.js · MIT</p>
        <h3>Chất liệu đá</h3><p>Rock Tile Floor · Charlotte Baglioni<br>Poly Haven · CC0 1.0</p>
        <h3>Kiểu chữ</h3><p>Noto Serif Display · OFL 1.1<br>Be Vietnam Pro · OFL 1.1</p>
        <p>Toàn văn giấy phép được đính kèm trong mã nguồn HTML.</p>
      </div>
    </div>
  </div>
</section>`;
const stop=`<section id="stop" class="overlay" hidden role="dialog" aria-modal="true" aria-labelledby="stop-title">
  <div class="pause-menu">
    ${seal}<h2 id="stop-title"></h2>
    ${word('resume','resume','Tiếp tục','prime')}
    ${word('retry','replay','Thử lại')}
    ${word('settings','settings','Cài đặt')}
    ${word('lobby','back','Về sảnh')}
  </div>
</section>`;
const photo=`<div id="photo">
    <div class="photo-tools glass">
      ${btn('close','back','Quay lại')}
      ${btn('hide','hidden','Ẩn giao diện (H)')}
      ${btn('capture','capture','Lưu ảnh')}
      ${btn('fullscreen','full','Toàn màn hình')}
    </div>
    <div class="photo-hint">Kéo để xoay · Cuộn để phóng to</div>
</div>`;
const clamp=value=>Math.max(0,Math.min(1,value||0));
const show=(el,visible)=>{if(el.hidden===visible)el.hidden=!visible};
function text(el,v){v=String(v);if(el.textContent!==v)el.textContent=v}
function attr(el,k,v){v=String(v);if(el.getAttribute(k)!==v)el.setAttribute(k,v)}
function bindGuide(classic){
  const pair=[
    ['Di chuyển',classic?'Phím mũi tên':'W A S D / Mũi tên'],['Đánh / Liên kích',classic?'J / A':'J'],['Nhấp / Giữ để đánh','Chuột trái'],['Nhảy','Space'],['Né','Shift'],
    [arts.q[0],'Q'],[arts.w[0],classic?'W':'F'],[arts.e[0],'E'],[arts.r[0],'R · Đầy nộ'],
    ['Chụp ảnh','C'],['Âm thanh','M'],['Ẩn giao diện','H'],['Menu / Quay lại','Esc'],
    ['Xoay / Thu phóng','Kéo / Cuộn']
  ];
  return pair.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('');
}

export class UI {
  constructor(prefs,action){
    const root=this.root=document.querySelector('#ui');
    this.action=action;this.prefs=prefs;
    root.innerHTML=film+`<div id="screens">${lobby}${preview}${battle}${photo}${tools}
      <div id="showcase">${word('showcase','back','Quay lại','return')}</div>
      </div>${settings}${stop}<div id="fps" hidden><span id="fpsRate"></span> FPS<span id="fpsBackend"></span></div><div id="toast" hidden role="status"></div>`;
    const $=this.$=selector=>root.querySelector(selector);
    const all=this.all=selector=>[...root.querySelectorAll(selector)];
    this.el=Object.fromEntries(all('[id]').map(el=>[el.id,el]));
    this.discs=all('#battle .art');
    this.samples=all('#preview .art');
    this.filmTitle=$('.film-title');
    this.cast=$('.casting i');
    // Size observer only: no geometry reads in the game update loop. Keep the
    // normal HUD where it fits and make room for enlarged text on small screens.
    const vitals=$('.vitals'),actionBar=this.el.toolbar;
    const fitHUD=()=>{
      if(this.scene!=='battle'){root.classList.remove('hud-tight');return;}
      const safe=root.clientWidth;
      if(safe>450){root.classList.remove('hud-tight');return;}
      const v=vitals.getBoundingClientRect(),t=actionBar.getBoundingClientRect();
      root.classList.toggle('hud-tight',safe<=366?v.height>63:v.right+6>t.left);
    };
    if(typeof ResizeObserver==='function'){
      const sizes=new ResizeObserver(fitHUD);
      for(const target of [root,vitals,actionBar])sizes.observe(target);
    }
    this.loader=document.querySelector('#loading');
    this.nextTab='display';
    this.origins=new Map();
    document.addEventListener('keydown',e=>{if(e.key==='Tab')root.classList.add('keys')},{capture:true});
    document.addEventListener('pointerdown',()=>root.classList.remove('keys'),{capture:true});
    const pad=this.el['move-pad'];
    const move=e=>{
      if(e.pointerId!==this.pid)return;
      const rect=pad.getBoundingClientRect();
      let x=(e.clientX-rect.left-rect.width/2)/(rect.width*.36),z=(e.clientY-rect.top-rect.height/2)/(rect.height*.36);
      const len=Math.max(1,Math.hypot(x,z));
      x/=len;z/=len;
      pad.firstElementChild.style.transform=`translate(${x*90}%,${z*90}%)`;
      action('move',{x,z});
    };
    this.endMove=()=>{
      if(this.pid==null)return;
      this.pid=null;pad.firstElementChild.style.transform='';action('move',{x:0,z:0});
    };
    pad.addEventListener('pointerdown',e=>{
      if(this.pid!=null)return;
      e.preventDefault();this.pid=e.pointerId;pad.setPointerCapture(this.pid);move(e);
    });
    pad.addEventListener('pointermove',move);
    for(const event of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(event,e=>{if(e.pointerId===this.pid)this.endMove()});
    window.addEventListener('blur',this.endMove);
    const attack=$('#touch-hit [data-val="attack"]');
    attack.addEventListener('pointerdown',e=>{
      if(e.button!==0||this.hitPointer!==undefined)return;
      this.hitPointer=e.pointerId;attack.setPointerCapture(e.pointerId);action('hold',true);
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture'])attack.addEventListener(type,e=>{
      if(this.hitPointer===e.pointerId){this.hitPointer=undefined;action('hold',false)}
    });
    root.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b||b.disabled||b.getAttribute('aria-disabled')==='true')return;
      if(e.detail>0&&b===attack)return;
      if(e.detail>0)b.blur();
      this.activator=b;queueMicrotask(()=>{if(this.activator===b)this.activator=null});
      const {act,val,tab,quality,layout}=b.dataset;
      if(tab){this.selectTab(tab);return}
      if(quality)action('pref',{key:'quality',value:quality});
      else if(layout)action('pref',{key:'layout',value:layout});
      else if(act==='help'){this.nextTab='controls';action('settings')}
      else if(act)action(act,val||undefined);
    });
    root.addEventListener('input',e=>{
      const target=e.target;
      if(target===this.el.exposure){
        this.setEv(target.valueAsNumber);
        action('pref',{key:'exposure',value:target.valueAsNumber});
      }
      if(target.dataset.option){
        const key=target.dataset.option,change=action('pref',{key,value:target.checked});
        if(key==='reflections'){
          // Keep an older validation response from undoing a newer click.
          this.mirrorChange=change;
          Promise.resolve(change).then(()=>{
            if(change===this.mirrorChange)target.checked=!!this.prefs.reflections;
          });
        }
      }
    });
    // Let native sliders, buttons and switches consume keys without firing game actions too.
    root.addEventListener('keydown',e=>{
      if(e.key==='Escape')return;
      if(e.repeat&&(e.key===' '||e.key==='Enter')){e.preventDefault();return}
      if(e.key==='Tab'&&this.modal){
        const list=[...this.modal.querySelectorAll('button:enabled,input:enabled')].filter(node=>node.getClientRects().length);
        if(!list.length)return;
        const n=list.indexOf(document.activeElement),last=list.length-1;
        if(n<0||(n===0&&e.shiftKey)||(n===last&&!e.shiftKey)){
          e.preventDefault();list[e.shiftKey?last:0].focus();
        }
      }else if(e.target.matches('input,button')&&(this.modal||e.key==='Enter'||e.key===' ')){
        e.stopPropagation();
      }
    });
    this.selectTab('display');
    this.updatePrefs(prefs,false,'',false);
  }

  toast(message,kind='general'){
    const el=this.el.toast;
    clearTimeout(this.timer);
    if(!message){show(el,false);return}
    attr(el,'data-kind',kind);text(el,message);show(el,true);
    this.timer=setTimeout(()=>show(el,false),3300);
  }

  selectTab(tab){
    this.all('[data-panel]').forEach(el=>show(el,el.dataset.panel===tab));
    this.all('[data-tab]').forEach(el=>attr(el,'aria-pressed',el.dataset.tab===tab));
    this.$('.sheet-body').scrollTop=0;
  }
  setEv(ev){
    const value=Number(ev)||0;
    text(this.$('.exposure output'),(value>0?'+':'')+value.toFixed(1)+' EV');
    this.el.exposure.style.setProperty('--amount',((value+1.5)/3*100)+'%');
  }
  updatePrefs(p,support,backend,hdr){
    const tag=[p.quality,p.exposure,p.layout,support,backend,hdr,...toggles.map(([k])=>p[k])].join(':');
    if(tag===this.signature)return;
    this.signature=tag;
    this.root.classList.toggle('minimal-motion',!!p.reducedMotion);
    for(const b of this.all('[data-quality]')){
      const value=b.dataset.quality;
      b.disabled=value==='Ultra'&&!support;
      attr(b,'aria-pressed',value===p.quality);
    }
    show(this.el['gpu-note'],!support);
    text(this.el['renderer-name'],[backend,hdr?'HDR nội bộ':''].filter(Boolean).join(' · '));
    for(const b of this.all('[data-layout]'))attr(b,'aria-pressed',b.dataset.layout===p.layout);
    for(const el of this.all('[data-option]')){
      if(el.dataset.option==='relief'){
        el.disabled=!canTraceStone(p.quality);
        text(el.parentElement.firstElementChild,el.disabled?'Vân đá nổi (từ mức Cao)':'Vân đá nổi');
      }
      el.checked=!el.disabled&&!!p[el.dataset.option];
    }
    this.el.exposure.value=p.exposure||0;
    this.setEv(p.exposure);
    const sound=this.$('[data-act="audio"]');
    const muteLabel=p.audio?'Tắt âm thanh (M)':'Bật âm thanh (M)';
    sound.title=muteLabel;attr(sound,'aria-label',muteLabel);attr(sound,'aria-pressed',!!p.audio);
    sound.innerHTML=svg(p.audio?'audio':'muted');
    if(this.lastLayout!==p.layout||!this.el.bindings.hasChildNodes()){
      const classic=p.layout==='classic';this.lastLayout=p.layout;
      this.el.bindings.innerHTML=bindGuide(classic);
      for(const el of this.all('[data-key]'))text(el,el.dataset.key==='w'&&!classic?'F':el.dataset.key.toUpperCase());
    }
  }
  mode(s){
    const el=this.el,m=s.mode,showcase=m==='lobby'&&!!s.showcase;
    const scene=showcase?'showcase':m;
    if(this.scene===scene&&this.hidden===s.hidden)return;
    const prior=this.scene,changed=scene!==prior;
    if(changed&&prior){
      const origin=this.activator||document.activeElement;
      if(this.root.contains(origin))this.origins.set(prior,origin);
    }
    this.hidden=s.hidden;this.scene=scene;
    this.root.dataset.scene=scene;
    const paused=m==='pause',ended=m==='victory'||m==='defeat';
    const modal=m==='settings'?el.settings:(paused||ended?el.stop:null);
    const clean=!!s.hidden&&!modal&&m!=='intro';
    show(el.screens,!clean&&!modal);
    for(const layer of ['film','lobby','preview','battle','photo','showcase'])show(el[layer],layer==='film'?scene==='intro'&&!s.characterStudy:layer===scene);
    show(el.toolbar,['lobby','battle','preview','showcase'].includes(scene));
    show(this.$('#toolbar [data-act="pause"]'),m==='battle');
    show(this.$('#toolbar [data-act="replay"]'),scene==='lobby');
    show(el.settings,m==='settings');show(el.stop,!!(paused||ended));
    if(ended||paused){
      text(el['stop-title'],paused?'Tạm dừng':m==='victory'?'Chiến thắng':'Thất bại');
      show(this.$('[data-act="resume"]'),paused);
      show(this.$('#stop [data-act="settings"]'),paused);
      this.$('#stop [data-act="retry"]').classList.toggle('prime',ended);
    }
    if(m==='settings'&&changed){this.selectTab(this.nextTab);this.nextTab='display'}
    if(scene!=='battle'||clean)this.endMove();
    this.modal=modal;
    if(changed||clean){
      const prev=this.origins.get(scene);
      const restoring=['photo','settings','pause','preview','showcase'].includes(prior);
      const back=restoring&&prev&&!prev.disabled&&prev.getClientRects().length?prev:null;
      const destinations={intro:'#film .skip',lobby:'#lobby [data-act="battle"]',showcase:'#showcase .return',preview:'#preview .art',photo:'#photo button'};
      const focus=clean?null:back||modal?.querySelector('button:not([hidden]):enabled')||
        (destinations[scene]&&this.$(destinations[scene]));
      (focus||document.getElementById('game')).focus({preventScroll:true});
    }
    if(clean)show(el.toast,false);
  }
  drawBattle(combat){
    if(!combat?.hero)return;
    const el=this.el,hero=combat.hero;
    const hp=clamp(hero.hp/Math.max(1,hero.maxHp)),rage=clamp(combat.rage/100);
    const setBar=(bar,f)=>{
      const n=Math.round(1000*f);
      if(bar.dataset.fill!==String(n)){
        bar.dataset.fill=String(n);
        bar.firstElementChild.style.transform=`scaleX(${n/1000})`;
        attr(bar,'aria-valuenow',Math.round(100*f));
      }
    };
    setBar(el.health,hp);setBar(el.rage,rage);
    text(el['hp-text'],Math.ceil(Math.max(0,hero.hp))+' / '+hero.maxHp);
    text(el.wave,'Đợt '+combat.wave+' / '+combat.waves);
    show(el.combo,combat.combo>1);
    if(combat.combo>1)text(el.combo.firstElementChild,combat.combo);
    for(const b of this.discs){
      const k=b.dataset.val,isUlt=k==='r',time=isUlt?0:Math.max(0,combat.cooldowns?.[k]||0);
      const f=isUlt?1-rage:clamp(time/(combat.maxCooldowns?.[k]||1)),d=Math.ceil(f*360);
      if(b.dataset.fill!==String(d)){
        b.dataset.fill=String(d);b.style.setProperty('--cool',d+'deg');
        b.classList.toggle('charged',isUlt&&rage===1);
        b.classList.toggle('spent',d>0);
      }
      // The last 120 ms are a real input buffer, including touch as well as keyboard.
      attr(b,'aria-disabled',isUlt?rage<1:time>.12);
      text(b.children[2],time>0?(time>=1?Math.ceil(time):(Math.ceil(time*10)/10).toFixed(1)):'');
    }
  }
  update(s){
    if(!s.ready)return;
    if(!this.ready){this.ready=true;this.loader.hidden=true}
    const p=s.prefs||this.prefs,el=this.el;
    this.updatePrefs(p,s.supportsGPU,s.backend,s.hdr);
    this.mode(s);
    if(s.mode==='intro'&&!s.characterStudy){
      const progress=clamp(s.intro),t=progress*DIRECTOR.duration,alpha=DIRECTOR.title(t);
      el.film.style.setProperty('--dip',p.reducedMotion?0:DIRECTOR.dip(t));
      el.film.style.setProperty('--bars',DIRECTOR.letterbox(t));
      el.film.style.setProperty('--intro',progress);
      el.film.style.setProperty('--reveal',alpha);
      this.filmTitle.style.opacity=alpha;
    }
    if(s.mode==='preview'){
      const selected=arts[s.selected]?s.selected:'q';
      if(this.selected!==selected){
        text(el['art-name'],arts[selected][0]);text(el['art-description'],arts[selected][1]);
        for(const b of this.samples)attr(b,'aria-pressed',b.dataset.val===selected);
        this.selected=selected;
      }
      this.cast.style.transform=`scaleX(${clamp(s.activeSkill)})`;
    }
    if(s.mode==='battle'&&!s.hidden)this.drawBattle(s.combat);
    const hud=!!p.showFps&&!s.hidden&&!this.modal&&s.mode!=='intro';
    show(el.fps,hud);
    if(hud){
      text(el.fpsRate,s.fps>0?String(Math.round(s.fps)):'…');
      text(el.fpsBackend,' · '+s.backend);
    }
  }
}
