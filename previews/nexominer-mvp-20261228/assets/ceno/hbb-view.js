/* A single, checked human reference. No inferred identities or remote calls. */
(()=>{
'use strict';
const data=window.CENO_HBB_REFERENCE;
if(!data||customElements.get('ceno-hbb'))return;
const {meta,sequence}=data,protein=meta.protein_sequence;
const aa={A:'Ala 丙氨酸',C:'Cys 半胱氨酸',D:'Asp 天冬氨酸',E:'Glu 谷氨酸',F:'Phe 苯丙氨酸',G:'Gly 甘氨酸',H:'His 组氨酸',I:'Ile 异亮氨酸',K:'Lys 赖氨酸',L:'Leu 亮氨酸',M:'Met 甲硫氨酸',N:'Asn 天冬酰胺',P:'Pro 脯氨酸',Q:'Gln 谷氨酰胺',R:'Arg 精氨酸',S:'Ser 丝氨酸',T:'Thr 苏氨酸',V:'Val 缬氨酸',W:'Trp 色氨酸',Y:'Tyr 酪氨酸'};
const icon={
 left:'M14 6 8 12l6 6',right:'m10 6 6 6-6 6',down:'m6 9 6 6 6-6',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 reset:'M4 5v6h6M4 11a8 8 0 1 1 1 6',plus:'M5 12h14M12 5v14',minus:'M5 12h14',
 book:'M5 3h14v18H6a3 3 0 0 1 0-6h13M5 3a2 2 0 0 0-2 2v13M8 7h7m-7 4h4'
};
const glyph=k=>'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icon[k]+'"/></svg>';
const control=(key,name)=>'<button type="button" class="hb-icon" data-cmd="'+key+'" title="'+name+'" aria-label="'+name+'">'+glyph(key)+'</button>';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const triple=p=>sequence.slice(50+3*(p-1),50+3*p);
const range=p=>(51+3*(p-1))+'–'+(53+3*(p-1));
const saveFasta=(name,id,seq)=>{
 const content='>'+id+'\n'+seq.match(/.{1,60}/g).join('\n')+'\n';
 const url=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
};
customElements.define('hbb-continuation',class extends HTMLElement{
 connectedCallback(){
  if(this.childElementCount)return;
  const run=data.continuation,cmp=run.comparison;
  const cols=Array.from(run.suffix,(base,i)=>{
   const old=cmp.original[i],same=old===base;
   return '<button type="button" data-col="'+i+'" class="'+(same?'hc-same':'hc-diff')+'" aria-label="拼接后第 '+(101+i)+' 位，续写 '+base+'，参考第 '+(595+i)+' 位 '+old+'，'+(same?'相同':'不同')+'"><small>'+(595+i)+'</small><b>'+base+'</b><b>'+old+'</b></button>';
  });
  const rows=run.full_sequence.match(/.{18}/g).map((row,k)=>'<div class="hc-block"><small>'+(k*18+1)+'</small>'+Array.from(row,(base,i)=>{
   const n=k*18+i;
   return n<100?'<span>'+base+'</span>':'<button type="button" data-nt="'+(n-100)+'" tabindex="-1" title="拼接后第 '+(n+1)+' 位">'+base+'</button>';
  }).join('')+'</div>').join('');
  this.innerHTML=`
   <div class="hc-title"><div><strong>拼接序列</strong><span>108 nt</span></div>
    <div class="hc-legend"><span>输入 100 nt</span><span>续写 8 nt</span></div>
    <button type="button" data-save title="下载拼接后的 108 nt 序列">${glyph('download')} FASTA</button>
   </div>
   <div class="hc-seq" aria-label="拼接后的 108 个碱基">${rows}</div>
   <div class="hc-title"><div><strong>新增片段对照</strong><span>第 101–108 位</span></div>
    <div class="hc-count">2 位相同<span>·</span><em>6 位不同</em></div>
   </div>
   <div class="hc-compare" role="group" aria-label="按参考转录本位置逐位对照">
    <div><small>参考位置</small><span>模型续写</span><span>参考原文</span></div>${cols.join('')}
   </div>
   <div class="hc-detail" aria-live="polite"></div>
   <div class="hc-title"><div><strong>参考转录本定位</strong><span>HBB · NM_000518.5</span></div><span class="hc-region">新增 8 位均在 3′ 非翻译区</span></div>
   <div class="hc-locus" role="img" aria-label="参考全长 628 个核苷酸，编码区 51 至 494 位，输入对应 495 至 594 位，新增对应 595 至 602 位。">
    <span>5′</span><b>编码区 51–494</b><span>输入</span><i></i><span>3′</span>
   </div>
   <div class="hc-axis"><span>1</span><span>595–602</span><span>628</span></div>
   <div class="hc-foot"><span>${run.model} · SCP 实测记录</span>
    <button type="button" aria-expanded="false" data-show>数据来源 ${glyph('down')}</button>
   </div>
   <div class="hc-evidence" hidden>
    <p>输入取自 <a href="${meta.sources[0].url}" target="_blank" rel="noopener noreferrer">NCBI RefSeq NM_000518.5 ↗</a> 第 495–594 位。模型只收到这 100 个碱基，参考第 595–602 位用于事后对照。</p>
    <p>${meta.checked} 的两份 SCP 返回记录中，${run.tool} 给出的 8 个碱基完全相同。本页回放已保存的结果。位置和编码区注释由 ${meta.tool} 复核。</p>
   </div>`;
  const key='hbb-site/'+this.getAttribute('data-id');
  let current=0;
  try{current=clamp(Math.trunc(sessionStorage.getItem(key))||0,0,7)}catch{}
  const el=s=>this.querySelector(s);
  const set=i=>{
   current=i;
   this.querySelectorAll('[data-col],[data-nt]').forEach(b=>{
    const match=Number(b.dataset.col??b.dataset.nt)===i;
    b.setAttribute('aria-pressed',String(match));
    if(b.hasAttribute('data-col'))b.tabIndex=match?0:-1;
   });
   const same=run.suffix[i]===cmp.original[i];
   el('.hc-detail').innerHTML='<span>拼接后 <b>'+(i+101)+' · '+run.suffix[i]+'</b></span><i>↔</i><span>参考 <b>'+(i+595)+' · '+cmp.original[i]+'</b></span><em>'+(same?'相同':'不同')+'</em>';
   try{sessionStorage.setItem(key,String(i))}catch{}
  };
  this.addEventListener('click',e=>{
   const t=e.target.closest('button');if(!t)return;
   if(t.matches('[data-save]'))return saveFasta('HBB_CENO_108nt.fasta','HBB_fragment_CENO_108nt input=NM_000518.5:495-594 continuation=8nt model='+run.model,run.full_sequence);
   if(t.matches('[data-show]')){
    const pane=el('.hc-evidence');pane.hidden=!pane.hidden;t.setAttribute('aria-expanded',String(!pane.hidden));return;
   }
   set(Number(t.dataset.col??t.dataset.nt));
  });
  this.addEventListener('keydown',e=>{
   if(!e.target.matches('[data-col],[data-nt]'))return;
   const next={ArrowLeft:current-1,ArrowRight:current+1,End:7,Home:0}[e.key];
   if(next===undefined)return;
   e.preventDefault();e.stopPropagation();set(clamp(next,0,7));el('[data-col="'+current+'"]').focus({preventScroll:true});
  });
  set(current);
 }
});
customElements.define('ceno-hbb',class extends HTMLElement{
 connectedCallback(){
  if(this.childElementCount)return;
  const key='hbb4/'+this.getAttribute('data-id');
  let saved={};
  try{saved=JSON.parse(sessionStorage.getItem(key))||{}}catch{}
  const initial=clamp(Math.trunc(saved.position)||73,1,148);
  const letters=Array.from(protein,(b,i)=>'<button type="button" data-aa="'+(i+1)+'" aria-label="第 '+(i+1)+' 位 '+aa[b]+'" tabindex="-1" title="'+(i+1)+' · '+aa[b]+'">'+b+'</button>');
  const proteinRows=Array.from({length:6},(_,i)=>'<div class="hb-line"><span>'+(25*i+1)+'</span><div>'+letters.slice(i*25,i*25+25).join('')+'</div></div>').join('');
  this.innerHTML=`
   <header class="hb-head">
    <div><strong>参考蛋白 · 血红蛋白 β 亚基</strong><span>HBB · 人类</span></div>
    <button type="button" class="hb-link" data-cmd="sources" aria-expanded="false">${glyph('book')}数据来源${glyph('down')}</button>
   </header>
   <div class="hb-sources" hidden>
    <p>本例使用公开参考记录。${meta.tool} 对照 NCBI 编码区注释复核了翻译结果，147 个位置与 NP_000509.1 及 P68871 均一致。结构图使用 4HHB 的实验坐标。</p>
    ${meta.sources.map(s=>`<div><span>${s.database}</span><a href="${s.url}" rel="noopener noreferrer" target="_blank" title="在新标签页查看原始记录">${s.accession} ↗</a><span>${s.description}</span></div>`).join('')}
    <small>核验日期 ${meta.checked} · 本页展示已核验的参考数据</small>
   </div>
   <div class="hb-map">
    <div class="hb-title"><div><b>转录本</b><span>NM_000518.5 · 628 nt</span></div><span>编码区 51–494 · 444 nt</span></div>
    <div class="hb-region">
     <button type="button" data-region="5" title="5′ 非翻译区 · 第 1–50 位" aria-label="5′ 非翻译区，第 1–50 位">5′ <span>非翻译区</span></button>
     <button type="button" data-region="cds" title="点击编码区定位到对应的氨基酸" aria-label="编码区，第 51–494 位，点击或使用方向键定位">编码区 CDS</button>
     <button type="button" data-region="3" title="3′ 非翻译区 · 第 495–628 位" aria-label="3′ 非翻译区，第 495–628 位">3′ <span>非翻译区</span></button>
     <i class="hb-marker"></i>
    </div>
    <div class="hb-axis"><span>1</span><span>51</span><span>494</span><span>628</span></div>
   </div>
   <div class="hb-work">
    <div class="hb-left">
     <div class="hb-title"><div><b>蛋白序列</b><span>NP_000509.1 · 147 aa</span></div><button class="hb-link" type="button" data-cmd="download" title="下载参考蛋白 FASTA">${glyph('download')} FASTA</button></div>
     <div class="hb-protein" role="group" aria-label="参考蛋白序列，选择氨基酸查看对应核酸和结构">${proteinRows}</div>
     <div class="hb-title hb-local"><div><b>密码子对照</b><span class="hb-which"></span></div><div class="hb-arrows">${control('left','上一个密码子')}${control('right','下一个密码子')}</div></div>
     <div class="hb-codons" role="group" aria-label="参考转录本局部对照"></div>
    </div>
    <div class="hb-right">
     <div class="hb-title"><div><b>实验结构</b><span>4HHB · 1.74 Å</span></div>
      <div class="hb-switch" role="group" aria-label="结构范围">
       <button type="button" data-cmd="single" aria-pressed="true">β 链</button>
       <button type="button" data-cmd="full" aria-pressed="false">四聚体</button>
      </div>
     </div>
     <div class="hb-model">
      <hbb-crystal></hbb-crystal>
      <div class="hb-zoom">${control('plus','放大结构')}${control('minus','缩小结构')}${control('reset','复位视角')}</div>
      <div class="hb-caption"><span class="hb-chain-key">β 链 B</span><span class="hb-heme-key">血红素</span><span>点选 B 链 · 拖动旋转</span></div>
     </div>
    </div>
   </div>
   <div class="hb-readout" aria-live="polite" aria-atomic="true"></div>`;
  const el=s=>this.querySelector(s),all=s=>this.querySelectorAll(s);
  const crystal=el('hbb-crystal'),coder=el('.hb-codons'),selection=el('.hb-readout'),marked=el('.hb-marker');
  const aaBtns=Array.from(all('[data-aa]'));
  let current,kind,first;
  const syncScope=()=>all('.hb-switch button').forEach(x=>x.setAttribute('aria-pressed',String((x.dataset.cmd==='full')===crystal.whole)));
  const remember=()=>{
   const {whole,az,el,zoom}=crystal;
   try{sessionStorage.setItem(key,JSON.stringify({position:current,kind,whole,az,el,zoom}))}catch{}
  };
  if([saved.az,saved.el,saved.zoom].every(Number.isFinite)){
   crystal.whole=!!saved.whole;crystal.az=saved.az;crystal.el=saved.el;crystal.zoom=clamp(saved.zoom,.68,2.5);
   syncScope();
  }
  crystal.addEventListener('viewchange',remember);
  const locate=(val,mode='coding')=>{
   const p=clamp(val,1,148),utr=mode==='5'||mode==='3',stop=p===148&&!utr;
   current=p;kind=mode;
   const start=clamp(p-3,1,142),selected=utr||stop?null:p;
   remember();
   const coord=utr?(mode==='5'?25:562):52+3*(p-1);
   marked.style.left=((coord-.5)*100/628)+'%';
   el('.hb-which').textContent=utr?'编码区边界':stop?'终止密码子':'蛋白第 '+p+' 位';
   aaBtns.forEach((b,i)=>{
    b.setAttribute('aria-pressed',String(i+1===selected));
    b.tabIndex=i+1===(selected??clamp(p,1,147))?0:-1;
   });
   if(first!==start){
    first=start;
    coder.innerHTML='<div class="hb-codon-key"><span>位置</span><span>核酸</span><span>蛋白</span></div>'+Array.from({length:7},(_,i)=>{
     const k=i+start;
     return `<button type="button" tabindex="-1" data-codon="${k}" aria-label="转录本第 ${range(k)} 位 ${triple(k)}，${k===148?'终止密码子':'蛋白第 '+k+' 位 '+aa[protein[k-1]]}" title="转录本 ${range(k)}"><span>${k===148?'终止':k}</span><span>${triple(k)}</span><strong>${k===148?'*':protein[k-1]}</strong></button>`;
    }).join('');
   }
   all('[data-codon]').forEach(b=>{
    const here=+b.dataset.codon===p;b.setAttribute('aria-pressed',String(!utr&&here));b.tabIndex=here?0:-1;
   });
   el('[data-cmd="left"]').disabled=p===1&&!utr;
   el('[data-cmd="right"]').disabled=p===148&&!utr;
   const mapped=selected&&p>1;
   crystal.select(mapped?p-1:0,mapped?aa[protein[p-1]].split(' ')[0]+' '+(p-1):'');
   const label=(l,r)=>'<span>'+l+' <b>'+r+'</b></span>';
   const arrow='<i aria-hidden="true">→</i>';
   selection.innerHTML=utr?label(mode+'′ 非翻译区',mode==='5'?'1–50 nt':'495–628 nt')+'<span>这个区间属于转录本，不编码这条蛋白链。</span>':
     label('转录本',range(p)+' nt · '+triple(p))+arrow+(stop?'<span>翻译终止，不计入 147 个氨基酸</span>':
     label('蛋白',p+' · '+aa[protein[p-1]])+arrow+(mapped?label('4HHB','B 链第 '+(p-1)+' 位'):'<span>成熟链已去除起始甲硫氨酸，无结构坐标</span>'));
  };
  crystal.addEventListener('residue',e=>locate(e.detail+1));
  this.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b||!this.contains(b))return;
   const {cmd,region,aa:idx,codon}=b.dataset;
   if(idx)return locate(+idx);
   if(codon){locate(+codon);el('[data-codon="'+current+'"]').focus({preventScroll:true});return}
   if(region==='cds'){
    const rect=b.getBoundingClientRect();
    return locate(e.detail===0?clamp(current,1,147):1+Math.floor(148*(e.clientX-rect.left)/rect.width));
   }
   if(region)return locate(region==='5'?1:148,region);
   if(cmd==='sources'){
    const pane=el('.hb-sources');pane.hidden=!pane.hidden;b.setAttribute('aria-expanded',String(!pane.hidden));
   }
   if(cmd==='left'||cmd==='right')locate(kind==='coding'?current+(cmd==='left'?-1:1):current);
   if(cmd==='download'){
    saveFasta('HBB_NP_000509.1.fasta','NP_000509.1 hemoglobin subunit beta [Homo sapiens]',protein);
   }
   if(cmd==='full'||cmd==='single'){
    crystal.whole=cmd==='full';crystal.reset();
    syncScope();
   }
   if(cmd==='plus'||cmd==='minus')crystal.zoomBy(cmd==='plus'?1:-1);
   if(cmd==='reset')crystal.reset();
  });
  this.addEventListener('keydown',e=>{
   const b=e.target.closest('button');if(!b||!b.matches('[data-aa],[data-codon],[data-region="cds"]'))return;
   const isAA=b.hasAttribute('data-aa'),limit=isAA?147:148;
   const k=+b.dataset.aa||+b.dataset.codon||current;
   const target={ArrowLeft:k-1,ArrowRight:k+1,ArrowDown:k+(isAA?25:1),ArrowUp:k-(isAA?25:1),Home:1,End:limit}[e.key];
   if(target===undefined)return;
   e.preventDefault();e.stopPropagation();locate(clamp(target,1,limit));
   (isAA?aaBtns[current-1]:b.dataset.codon?el('[data-codon="'+current+'"]'):b).focus({preventScroll:true});
  });
  locate(initial,['5','3'].includes(saved.kind)?saved.kind:'coding');
 }
});
})();
