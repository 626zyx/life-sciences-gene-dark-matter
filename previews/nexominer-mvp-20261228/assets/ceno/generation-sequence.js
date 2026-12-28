/* One coordinate system for the input, an existing continuation or a paired reference view. */
function cnGeneViewer({sequence, suffix='', variant=null, choice=null, probabilities=null, viewKey=null}) {
 const mode=variant?'variant':suffix?'extension':'plain';
 const attrs={mode,sequence,suffix,position:variant?.position,alt:variant?.alt,choice,'data-probs':probabilities?JSON.stringify(probabilities):null,'data-view-key':viewKey};
 const values=Object.entries(attrs).filter(([,v])=>v!=null&&v!=='').map(([k,v])=>k+'="'+esc(String(v))+'"').join(' ');
 return '<ceno-gene-viewer '+values+'></ceno-gene-viewer>';
}
// Each candidate keeps its own archived per-base probabilities. Coordinates are 1-based.
const cnRepeatProbabilities=[0.9837594032287598,0.9844830632209778,0.9850189685821533,0.9856787323951721,0.9758081436157227,0.9631097912788391,0.9915862083435059,0.9874632358551025,0.9850496649742126,0.9891679286956787,0.9840183854103088,0.9877962470054626,0.9834747314453125,0.990627646446228,0.9838578104972839,0.987146258354187,0.9819585680961609,0.9766362309455872,0.9820979237556458,0.9822584390640259,0.9867656230926514,0.9874199032783508,0.9877709150314331,0.9884030222892761,0.9794219732284546,0.9699456691741943,0.993412435054779,0.9888305068016052,0.9873435497283936,0.9911921620368958,0.9863985776901245,0.9900203943252563,0.9860761165618896,0.9921396374702454,0.9865265488624573,0.9891588091850281,0.9845736622810364,0.9784619808197021,0.9849807024002075,0.985228419303894,0.9886940121650696,0.9893221259117126,0.9892771244049072,0.9897841811180115,0.982679009437561,0.9744912981987,0.9944159984588623,0.9908004403114319,0.9887392520904541,0.9923370480537415,0.9885921478271484,0.9908742904663086,0.9873777031898499,0.9930609464645386,0.9882381558418274,0.9906972646713257,0.9858294129371643,0.9795611500740051,0.9871542453765869,0.9874818325042725,0.9902329444885254,0.9905833005905151,0.9904787540435791,0.9906189441680908,0.9833078384399414,0.977395236492157,0.9949197173118591,0.9917510151863098,0.9891996383666992,0.9931892156600952,0.9891167283058167,0.9918590188026428,0.9888285994529724,0.9936038851737976,0.989613950252533,0.9917857050895691,0.9868417382240295,0.9808980822563171,0.9882270693778992,0.9885130524635315,0.991038978099823,0.9913243055343628,0.9913049936294556,0.9914349913597107,0.9844964742660522,0.980082094669342,0.9954883456230164,0.9924485683441162,0.9900804162025452,0.9937335848808289,0.9899039268493652,0.9920809864997864,0.9894078969955444,0.9941124320030212,0.988617479801178,0.9922107458114624,0.9878794550895691,0.9820266366004944,0.9892220497131348,0.9894371032714844];
const cnProbabilityLabel=q=>(q*100).toFixed(1)+'%';
function cnValidProbabilities(viewer){
 const probs=viewer.probabilities;
 return Array.isArray(probs)&&probs.length===viewer.suffix.length&&probs.every(q=>Number.isFinite(q)&&q>=0&&q<=1);
}
function cnGeneratedLabel(viewer,p,valid){
 return '第 '+p+' 位 '+esc(viewer.seq[p-1])+(valid?'，预测概率 '+cnProbabilityLabel(viewer.probabilities[p-viewer.input.length-1]):'');
}
function cnGeneratedCell(viewer,p,valid){
 return '<button type="button" class="cn-seq-track-base is-generated" data-pos="'+p+'" aria-label="'+cnGeneratedLabel(viewer,p,valid)+'" tabindex="-1">'+esc(viewer.seq[p-1])+'</button>';
}
function cnExtensionBar(viewer,p,limit,step){
 const q=viewer.probabilities[p-viewer.input.length-1];
 const value=step?'<span'+(step<35?' class="cn-ext-narrow-value"':'')+'>'+cnProbabilityLabel(q)+'</span>':'';
 return '<button type="button" class="cn-extension-bar" data-position="'+p+'" data-probability="'+q+'" aria-label="'+cnGeneratedLabel(viewer,p,true)+'" tabindex="-1" style="--cn-bar-height:'+(100*q/limit)+'%"><i></i>'+value+'</button>';
}
function cnExtensionView(viewer,heading,choices,legend){
 const prefix=viewer.input.length,seq=viewer.seq,n=seq.length,first=prefix+1;
 const probs=viewer.probabilities;
 const valid=cnValidProbabilities(viewer);
 const compact=viewer.width<490||prefix*viewer.width/n<225;
 const limit=valid?Math.max(.5,Math.ceil(Math.max(...probs)*2)/2):1;
 const detail='<div class="cn-extension-detail" aria-live="polite" aria-atomic="true"></div>';
 const scale='<div class="cn-ext-scale" aria-hidden="true"><span>'+100*limit+'%</span><span>'+50*limit+'%</span><span>0%</span></div>';
 const line=(a,b,plot)=>{
  const size=b-a+1,cols=b-Math.max(prefix,a-1),offset=Math.max(0,prefix-a+1);
  const step=(viewer.width-34-(compact&&plot?33:0))/size;
  const gap=step>=30?1:step>=19?2:5;
  let bases='',ruler='',bars='';
  for(let p=a;p<=b;p++){
   const base=esc(seq[p-1]),generated=p>prefix;
   const label='第 '+p+' 位 '+base;
   const tick=gap===1||p===a||p===b||p===first||p%gap===0&&Math.min(p-a,b-p,Math.abs(p-first))*step>=20;
   ruler+='<span>'+(tick?p:'')+'</span>';
   if(!generated){
    bases+='<span class="cn-seq-track-base is-prefix" data-pos="'+p+'" title="原始前缀 · '+label+'">'+base+'</span>';
    continue;
   }
   bases+=cnGeneratedCell(viewer,p,valid);
   if(valid)bars+=cnExtensionBar(viewer,p,limit,step);
  }
  const bg=plot&&valid?'<div class="cn-ext-probabilities" style="grid-column:'+(offset+1)+' / -1;--cn-bar-count:'+cols+'">'+scale+bars+'</div>':'';
  const inside=plot&&!compact&&valid?'<div class="cn-ext-inline" style="grid-column:1 / '+(offset+1)+'">'+detail+'</div>':'';
  return '<div class="cn-ext-line'+(plot?' has-generated':'')+'" style="--cn-count:'+size+'">'+
   '<div class="cn-ext-ruler" aria-hidden="true">'+ruler+'</div>'+
   '<div class="cn-seq-track-bases">'+bases+'</div>'+
   (bg?'<div class="cn-ext-lower">'+inside+bg+'</div>':'')+'</div>';
 };
 const top=heading+choices+'<div class="cn-seq-track-legend">'+legend+'</div>';
 const lines=compact?line(1,prefix,false)+line(first,n,true):line(1,n,true);
 const footer=!valid?'<p class="cn-caption">暂无新增碱基的预测概率。</p>':compact?detail:'';
 return top+'<div class="cn-seq-track-panel cn-extension-panel'+(compact?' is-compact':'')+'" role="group" aria-label="基因续写与新增碱基的预测概率">'+
   '<div class="cn-ext-scroll"><div class="cn-ext-coordinates">'+lines+'</div></div>'+footer+'</div>';
}
function cnViewerChoices(selected){
 if(selected===null)return '';
 return '<div class="cn-viewer-choices" role="group" aria-label="选择续写候选">'+CD.short.map((v,i)=>{
  const label='候选 '+String(i+1).padStart(2,'0');
  return '<button type="button" data-candidate-index="'+i+'" aria-pressed="'+(i===Number(selected))+'">'+esc(label)+'</button>';
 }).join('')+'</div>';
}
// Paired rows and continuation values share the same ruler as the reading card.
// The stored interval affects only presentation, never the archived result or score.
function cnPaintSequenceRange(viewer,choices,legend){
 const {panel,seq,variant:marker,alt}=viewer,length=seq.length,variant=viewer.mode==='variant';
 const multi=variant&&viewer.dataset.viewKey==='v1';
 const comparisons=variant?(multi?CE.result.variants:CE.result.variants.slice(0,1)):[];
 const prefix=viewer.input.length,anchor=variant?marker:prefix+1;
 const saved=cnV(viewer.dataset.viewKey),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const state=saved.sequenceWindow??={size:20,start:anchor-10,selected:anchor,anchor};
 const size=state.size=clamp(state.size,2,length);
 if(state.anchor!==anchor){
  if(anchor<state.start||anchor>=state.start+size)state.start=anchor-Math.floor(size/2);
  state.anchor=state.selected=anchor;
 }
 const start=state.start=clamp(state.start,1,length-size+1),end=start+size-1;
 state.selected=clamp(state.selected,start,end);
 const hasGenerated=!variant&&end>prefix;
 const valid=hasGenerated&&cnValidProbabilities(viewer);
 const label=variant?'序列变异对照':'基因续写';
 const title='<h3 class="cn-position-title">'+label+'</h3>';
 const header=cnRangeHeader({length,start,size,selected:state.selected,title,label});
 const reset=multi?'回到对照区间':variant?'回到第 '+anchor+' 位':'回到续写起点';
 const returnButton='<button type="button" class="cn-return-anchor" data-seq-nav="focus">'+reset+'</button>';
 const positions=Array.from({length:size},(_,i)=>start+i);
 const row=(name,change=null)=>{
  const tag=change?'<small title="第 '+change.position+' 位 '+esc(change.ref)+' → '+esc(change.alt)+'">'+esc(change.ref+String(change.position)+change.alt)+'</small>':variant?'<small aria-hidden="true">—</small>':'';
  const cells=positions.map(p=>{
   if(!variant&&p>prefix)return cnGeneratedCell(viewer,p,valid);
   const changed=p===change?.position;
   const b=esc(changed?change.alt:seq[p-1]);
   const kind=changed?'is-substitution':'is-prefix';
   return '<span class="cn-seq-track-base '+kind+'" data-pos="'+p+'" title="'+name+' · 第 '+p+' 位 · '+b+'">'+b+'</span>';
  }).join('');
  return '<div class="cn-linked-seq'+(variant&&!change?' cn-reference-row':'')+'"><span class="cn-side">'+name+tag+'</span>'+
   '<div class="cn-seq-track-bases">'+cells+'</div>'+(variant?cnScoreColumns(change):'')+'</div>';
 };
 const tracks=variant?row('参考序列')+comparisons.map((change,i)=>row(multi?cnSequenceName(i):'变异序列',change)).join(''):row('序列');
 const bars=valid?positions.map(p=>p>prefix?cnExtensionBar(viewer,p,1):'<span class="cn-prefix-space"></span>').join(''):'';
 const chart=valid?'<div class="cn-linked-plot"><div class="cn-side cn-y-axis"><span style="top:0">100%</span><span style="top:50%">50%</span><span style="top:100%">0%</span></div>'+
  '<div class="cn-window-bars">'+bars+'</div></div>':'';
 const detail=variant?'变异对照':!hasGenerated?'原始前缀':valid?'新增碱基的预测概率':'暂无新增碱基的预测概率';
 panel.className='cn-window-view cn-chart'+(variant?' cn-scored-view':'')+(multi?' cn-multi-view':'');
 panel.innerHTML=header+choices+(!variant&&legend?'<div class="cn-seq-track-legend">'+legend+'</div>':'')+
  (variant?'':'<div class="cn-reading-graph-title"><strong>'+detail+'</strong>'+
  (valid?'<div class="cn-extension-detail" aria-live="polite" aria-atomic="true"></div>':'')+'</div>')+
  '<div class="cn-linked-scroll" tabindex="0" aria-label="'+label+'，第 '+start+' 至 '+end+' 位">'+
  '<div class="cn-aligned-tracks cn-ext-line">'+
  '<div class="cn-linked-ruler"><span class="cn-side">'+(variant?'序列<small>替换</small>':'位置')+'</span><div class="cn-col-labels"></div>'+
  (variant?'<div class="cn-row-scores"><span>全序列评分</span><span>分差 Δ</span></div>':'')+'</div>'+
  tracks+chart+'</div></div>'+(variant?cnScoreNote(multi):'');
 const refresh=(from,n,p,focus)=>{
  state.size=clamp(n,2,length);
  state.start=clamp(from,1,length-state.size+1);
  state.selected=clamp(p,state.start,state.start+state.size-1);
  viewer.paint();save();
  if(focus)panel.querySelector(focus)?.focus({preventScroll:true});
 };
 const {field,tickNodes,reveal}=cnMountRange(panel,{sequence:seq,state,refresh,inputLength:prefix});
 const back=()=>multi?refresh(1,20,anchor):refresh(anchor-Math.floor(size/2),size,anchor);
 panel.querySelector('.cn-linked-scroll').insertAdjacentHTML('beforebegin',returnButton);
 const resetButton=panel.querySelector('[data-seq-nav="focus"]');
 resetButton.onclick=e=>{e.stopPropagation();back();};
 const scroll=panel.querySelector('.cn-linked-scroll');
 const checkAnchor=()=>{
  const bounds=scroll.getBoundingClientRect(),left=bounds.left+panel.querySelector('.cn-side').offsetWidth;
  const right=bounds.right-(panel.querySelector('.cn-row-scores')?.offsetWidth||0);
  const visible=p=>{
   const rect=panel.querySelector('.cn-seq-track-base[data-pos="'+p+'"]')?.getBoundingClientRect();
   return !!rect&&rect.left>=left-1&&rect.right<=right+1;
  };
  resetButton.hidden=multi?comparisons.some(r=>visible(r.position)):visible(anchor);
 };
 scroll.addEventListener('scroll',checkAnchor);
 const pin=(p,center=false)=>{
  const last=state.selected;
  state.selected=p;field.value=p;
  for(const t of new Set([last,p])){
   const node=tickNodes[t-start],on=t===p;
   node.textContent=on?String(t):node.dataset.tick;
   node.classList.toggle('is-pinned',on);
  }
  panel.querySelectorAll('.cn-seq-track-base.is-pin').forEach(el=>el.classList.remove('is-pin'));
  if(!multi&&p!==marker&&(variant||p<=prefix))panel.querySelectorAll('.cn-seq-track-base[data-pos="'+p+'"]').forEach(el=>el.classList.add('is-pin'));
  reveal(p,center);
  checkAnchor();
 };
 viewer.range={start,end,pin,locate:p=>refresh(p-Math.floor(size/2),size,p)};
 if(variant){
  scroll.onclick=e=>{
   const cell=e.target.closest('[data-pos]');
   if(cell){pin(Number(cell.dataset.pos));save();}
  };
  scroll.onkeydown=e=>{
   const p={ArrowLeft:state.selected-1,ArrowRight:state.selected+1,Home:1,End:length}[e.key];
   if(p===undefined)return;
   e.preventDefault();e.stopPropagation();
   const next=clamp(p,1,length);
   if(next<start||next>end)refresh(next-Math.floor(size/2),size,next,'.cn-linked-scroll');
   else {pin(next);save();}
  };
 }
 if(!variant)saved.extensionPosition=state.selected;
 if(!variant&&state.selected>prefix)viewer.selectExtension(state.selected);
 else {
  pin(state.selected,true);
  if(valid)panel.querySelector('.cn-extension-detail').textContent='第 '+state.selected+' 位 · 原始前缀';
  if(hasGenerated){
   const first=panel.querySelector('.cn-seq-track-base.is-generated');
   if(first){first.tabIndex=0;viewer.current=Number(first.dataset.pos);}
  }
 }
}
if(!customElements.get('ceno-gene-viewer'))customElements.define('ceno-gene-viewer',class extends HTMLElement{
 connectedCallback(){
  if(this.hasAttribute("linked"))return;
  if(!this.panel){
   this.panel=document.createElement('div');this.prepend(this.panel);
   this.input=this.getAttribute('sequence')||'';this.suffix=this.getAttribute('suffix')||'';
   this.seq=this.input+this.suffix;this.mode=this.getAttribute('mode');this.variant=Number(this.getAttribute('position'))||0;
   this.alt=this.getAttribute('alt');this.focusBase=this.variant||1;
   if(this.mode==='extension'){
    try{this.probabilities=JSON.parse(this.dataset.probs||'null');}catch{this.probabilities=null;}
    this.extensionKey=this.dataset.viewKey;
    this.current=this.extensionKey&&cnV(this.extensionKey).extensionPosition||this.input.length+1;
    this.panel.addEventListener('click',e=>{
     const item=e.target.closest('.cn-seq-track-base.is-generated,.cn-extension-bar');
     if(item)this.selectExtension(Number(item.dataset.pos||item.dataset.position),true);
    });
    this.panel.addEventListener('keydown',e=>{
     if(!e.target.closest('.cn-seq-track-base.is-generated,.cn-extension-bar'))return;
     const next={ArrowLeft:this.current-1,ArrowRight:this.current+1,Home:this.input.length+1,End:this.seq.length}[e.key];
     if(next===undefined)return;
     e.preventDefault();e.stopPropagation();
     this.selectExtension(next,true);
     this.panel.querySelector('.cn-seq-track-base.is-current')?.focus({preventScroll:true});
    });
   }
   this.panel.addEventListener('click',e=>{
    const button=e.target.closest('[data-seq-nav]');if(!button||this.range)return;
    const dir=button.dataset.seqNav;
    if(dir==='focus')this.locate(this.variant||this.input.length+1);
    else if(dir==='go')this.jump();
    else this.move(Number(dir));
   });
   this.panel.addEventListener('keydown',e=>{if(!this.range&&e.key==='Enter'&&e.target.matches('[data-seq-jump]')){e.preventDefault();this.jump();}});
   this.panel.addEventListener('click',e=>{
    const button=e.target.closest('[data-candidate-index]');
    if(!button||button.getAttribute('aria-pressed')==='true')return;
    const i=Number(button.dataset.candidateIndex);
    cnV('g2').candidate=i;
    const section=this.closest('section');
    section.innerHTML=cnContinuation(i,true);
    section.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
    save();
   });
  }
  this.paint();this.observer=new ResizeObserver(()=>{if(Math.abs(this.clientWidth-this.width)>1)this.paint();});this.observer.observe(this);
  if(this.mode==='plain'&&this.dataset.viewKey==='total'&&S.route==='chat'&&convOf().at(-1)?.cards?.some(c=>c.key==='total')){
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(!this.isConnected||this.closest('[data-cn-playing]')||!this.closest('.turn-ai'))return;
    const view=document.getElementById('view'),composer=view?.querySelector('.chat-ask');
    if(!composer)return;
    const card=this.closest('.mini-fig'),rect=card.getBoundingClientRect();
    const hidden=rect.bottom-composer.getBoundingClientRect().top+24;
    if(hidden>0)view.scrollTop+=Math.min(hidden,Math.max(0,rect.top-view.getBoundingClientRect().top-12));
   }));
  }
 }
 disconnectedCallback(){this.observer?.disconnect()}
 selectExtension(p,remember=false){
  const first=this.input.length+1;
  this.current=p=Math.max(first,Math.min(this.seq.length,p));
  if(this.range&&(p<this.range.start||p>this.range.end)){this.range.locate(p);return;}
  const letter=this.panel.querySelector('.is-generated[data-pos="'+p+'"]');
  const bar=this.panel.querySelector('.cn-extension-bar[data-position="'+p+'"]');
  if(!letter)return;
  for(const el of this.panel.querySelectorAll('.is-current,.is-generated[tabindex="0"]')){
   el.classList.remove('is-current');el.setAttribute('aria-pressed','false');el.tabIndex=-1;
  }
  letter.classList.add('is-current');letter.tabIndex=0;letter.setAttribute('aria-pressed','true');
  if(bar){
   bar.classList.add('is-current');bar.setAttribute('aria-pressed','true');
   const detail=this.panel.querySelector('.cn-extension-detail');
   detail.dataset.position=p;
   const prob=cnProbabilityLabel(this.probabilities[p-first]);
   detail.innerHTML='<div class="cn-ext-pos"><span>第 '+p+' 位</span><b>'+esc(this.seq[p-1])+'</b></div>'+
    '<div class="cn-ext-value">'+(this.range?'':'<span>预测概率</span>')+'<strong>'+prob+'</strong></div>';
  }
  if(this.range)this.range.pin(p,!remember);
  const scroller=this.panel.querySelector('.cn-ext-scroll');
  if(scroller&&scroller.scrollWidth>scroller.clientWidth+1){
   const bounds=scroller.getBoundingClientRect(),cell=letter.getBoundingClientRect();
   if(cell.left<bounds.left+38||cell.right>bounds.right-4||!remember)scroller.scrollLeft+=cell.left-bounds.left+(cell.width-scroller.clientWidth)/2;
  }
  if(remember&&this.extensionKey){
   cnV(this.extensionKey).extensionPosition=p;save();
  }
 }
 jump(){
  const field=this.panel.querySelector('[data-seq-jump]');
  if(!field||!field.reportValidity())return;
  this.locate(Number(field.value));
 }
 locate(p,notify=true){
   this.focusBase=Math.max(1,Math.min(this.seq.length,p));this.pinned=this.focusBase;
  this.start=null;this.paint();
  if(notify&&this.mode==='plain')this.dispatchEvent(new CustomEvent('ceno-locate',{bubbles:true,detail:{position:this.focusBase}}));
 }
 move(dir){
  this.start=Math.min(this.seq.length-this.count+1,Math.max(1,this.start+dir*this.count));
  this.focusBase=this.start;this.pinned=null;this.paint();
  const next=this.panel.querySelector('[data-seq-nav="'+dir+'"]');
  (next.disabled?this.panel.querySelector('[data-seq-nav="'+(-dir)+'"]'):next)?.focus({preventScroll:true});
 }
 paint(){
  this.width=this.clientWidth;
  const seq=this.seq, n=seq.length,variant=this.mode==='variant',extended=this.mode==='extension',prefix=this.input.length;
  if(!n){this.panel.innerHTML='<p class="cn-caption">暂无序列</p>';return;}
  if(this.mode==='plain'&&this.dataset.viewKey){
   const state=cnV(this.dataset.viewKey).sequenceWindow??={start:1,size:20,selected:1};
   cnPaintOriginalSequence(this,state,()=>save());return;
  }
  const choices=extended?cnViewerChoices(this.getAttribute('choice')):'';
   const legend=variant?'':
   extended?'<span><i class="is-prefix"></i>原始前缀 <small>1–'+prefix+'</small></span><span><i class="is-generated"></i>新增片段 <small>'+(prefix+1)+'–'+n+'</small></span>':'';
  if(n>20&&(variant||extended)&&this.dataset.viewKey){
   cnPaintSequenceRange(this,choices,legend);return;
  }
  const rowWidth=Math.max(88,this.width-34-(variant?51:0)),limit=Math.max(8,Math.min(40,Math.floor(rowWidth/15)));
  const count=n<=20?n:Math.max(8,Math.floor(limit/5)*5);
  if(this.count!==count)this.start=null;
  this.count=count;
  const start=this.start??Math.max(1,Math.min(n-count+1,this.focusBase-Math.floor(count/2))),end=Math.min(n,start+count-1);
  this.start=start;
  const marker=variant?this.variant:0;
  const isIn=marker>=start&&marker<=end,focus='变异位置';
  const title=variant?'变异对照':'原始序列';
  const heading='<div class="cn-gene-title">'+(extended?'<h3>基因续写</h3>':'<h3>基因序列</h3><span>'+title+'</span>')+'<small>全长 '+n+' bp</small></div>';
  if(extended){
   this.panel.innerHTML=cnExtensionView(this,heading,choices,legend);
   this.selectExtension(this.current);return;
  }
  const navBtn=(dir,name,label,disabled=false)=>'<button type="button" data-seq-nav="'+dir+'" aria-label="'+name+'" title="'+name+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
  const tools=n>count?'<div class="cn-seq-nav"><div>'+navBtn(-1,'上一段','‹',start===1)+'<span>'+start+'–'+end+' / '+n+' bp</span>'+navBtn(1,'下一段','›',end===n)+'</div><div>'+
   (marker&&!isIn?navBtn('focus','返回'+focus,'回到第 '+marker+' 位'):'')+'<input type="number" required min="1" max="'+n+'" step="1" inputmode="numeric" data-seq-jump aria-label="跳转到序列位置" value="'+(this.pinned||'')+'" placeholder="位置">'+navBtn('go','定位到输入位置','定位')+'</div></div>':'';
  const row=(which,from,to)=>{
   let cells='';
   for(let p=from;p<=to;p++){
    const base=which==='替换后'&&p===marker?this.alt:seq[p-1];
    const kind=variant&&p===marker?'is-substitution':'is-prefix';
    cells+='<span class="cn-seq-track-base '+kind+(this.pinned===p&&p!==marker?' is-pin':'')+'" data-pos="'+p+'" title="'+which+' · 第 '+p+' 位 · '+esc(base)+'">'+esc(base)+'</span>';
   }
   return '<div class="cn-gene-row">'+(variant?'<span class="cn-gene-label">'+which+'</span>':'')+'<div class="cn-seq-track-bases">'+cells+'</div></div>';
  };
  const group=(a,b)=>{
   const length=b-a+1,step=Math.min(29,rowWidth/length),show=marker>=a&&marker<=b;
   const interval=step<17?10:5;
   const ticks=[];
   for(let p=a;p<=b;p++){
    if(p!==a&&p!==b&&(p%interval||Math.min(p-a,b-p)*step<30))continue;
    if(p===b&&p!==a&&(p-a)*step<25)continue;
    ticks.push('<span class="cn-seq-track-tick" style="left:'+((p-a+.5)*step)+'px"><i></i>'+p+'</span>');
   }
   const x=(marker-a+(variant ? .5 : 0))*step;
   return '<div class="cn-seq-page" style="--cn-seq-columns:'+length+';--cn-seq-step:'+step+'px;--cn-track-size:'+(length*step)+'px">'+
    (show?'<div class="cn-gene-marker"><span style="left:'+Math.min(Math.max(0,x-20),Math.max(0,length*step-95))+'px">'+focus+' · '+marker+'</span><i style="left:'+x+'px"></i></div>':'')+
    (variant?row('参考',a,b)+row('替换后',a,b):row('原始序列',a,b))+
    '<div class="cn-seq-track-ruler" aria-hidden="true">'+ticks.join('')+'</div></div>';
  };
  const lines=n<=20&&rowWidth/count<11?group(1,10)+group(11,n):group(start,end);
  this.panel.innerHTML=heading+choices+(legend?'<div class="cn-seq-track-legend">'+legend+'</div>':'')+'<div class="cn-seq-track-panel" role="group" aria-label="'+title+'，第 '+start+' 至 '+end+' 位">'+lines+'</div>'+tools;
 }
});
