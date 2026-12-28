/* Render only archived predictions for the exact selected amino-acid sequence. */
(()=>{
'use strict';
if(customElements.get('ceno-fold-view'))return;
const confidenceColor=p=>p>=90?'#235cc2':p>=70?'#58b8d9':p>=50?'#e7c850':'#de9560';
customElements.define('ceno-fold-view',class extends HTMLElement{
 connectedCallback(){
  if(this.host){this.resize?.observe(this);return;}
  this.innerHTML='<div class="cn-fold-heading"><strong>片段预测结构</strong><button type="button" data-fold-reset aria-label="复位结构视角" title="复位视角">↺</button></div><div class="cn-fold-subtitle"></div><div class="cn-fold-canvas" role="img" aria-label="候选蛋白片段的预测结构，可拖动旋转并点击氨基酸"></div><div class="cn-fold-readout" aria-live="polite"></div><div class="cn-fold-legend"><span>pLDDT</span><i style="background:#de9560"></i><span>&lt;50</span><i style="background:#e7c850"></i><span>50–70</span><i style="background:#58b8d9"></i><span>70–90</span><i style="background:#235cc2"></i><span>≥90</span></div><div class="cn-fold-footer"><span>拖动旋转 · 点击定位</span><button type="button" data-bio-download="pdb" disabled>下载预测 PDB</button></div>';
  this.host=this.querySelector('.cn-fold-canvas');
  this.querySelector('[data-fold-reset]').onclick=()=>{if(this.viewer){this.viewer.zoomTo();this.viewer.render()}};
  this.resize=new ResizeObserver(()=>{this.viewer?.resize();this.viewer?.render()});this.resize.observe(this);
  if(this.prediction)this.setPrediction(this.prediction,this.selected);
 }
 disconnectedCallback(){queueMicrotask(()=>{if(this.isConnected)return;this.resize?.disconnect();if(this.viewer){this.viewer.clear();this.viewer=null;this.renderedId=null;this.host?.replaceChildren()}});}
 setPrediction(data,selected){
  this.prediction=data;this.selected=selected;if(!this.host)return;
  this.querySelector('[data-bio-download="pdb"]').disabled=!data?.pdb;
  const subtitle=this.querySelector('.cn-fold-subtitle');
  if(!data?.pdb){
   subtitle.textContent=data?.status==='failed'?'尚未取得预测结果':'等待结构预测结果';
   this.host.textContent='暂无三维坐标';this.querySelector('.cn-fold-readout').textContent='';
   this.querySelector('.cn-fold-legend').hidden=true;this.querySelector('[data-fold-reset]').hidden=true;this.querySelector('.cn-fold-footer span').textContent='仅展示当前候选的预测';return;
  }
  this.querySelector('.cn-fold-legend').hidden=false;
  this.querySelector('[data-fold-reset]').hidden=false;this.querySelector('.cn-fold-footer span').textContent='拖动旋转 · 点击定位';
  subtitle.textContent=data.model+' · 平均 pLDDT '+data.mean_plddt.toFixed(1);
  if(this.renderedId!==data.id||!this.viewer){
   if(!window.$3Dmol){this.host.textContent='结构查看器未加载';return;}
   try{
    if(!this.viewer){this.host.replaceChildren();this.viewer=window.$3Dmol.createViewer(this.host,{backgroundColor:'#ffffff',antialias:true});}
    this.viewer.clear();this.viewer.addModel(data.pdb,'pdb');
    this.viewer.setStyle({},{cartoon:{colorfunc:atom=>confidenceColor(data.plddt?.[atom.resi-1]??atom.b)}});
    this.viewer.setClickable({},true,atom=>this.dispatchEvent(new CustomEvent('structure-residue',{detail:atom.resi,bubbles:true})));
    this.viewer.zoomTo();this.viewer.render();this.renderedId=data.id;
   }catch(error){this.host.textContent='结构暂时无法显示';this.renderError=error.message;return;}
  }
  this.selectResidue(selected);
 }
 selectResidue(selected){
  this.selected=selected;const data=this.prediction;if(!data?.pdb||!this.viewer)return;
  this.viewer.removeAllShapes();
  const index=Number.isInteger(selected)&&selected>=1&&selected<=data.sequence.length?selected:null;
  const readout=this.querySelector('.cn-fold-readout');
  if(index){
   const atoms=this.viewer.selectedAtoms({resi:index,atom:'CA'}),atom=atoms[0];
   if(atom)this.viewer.addSphere({center:{x:atom.x,y:atom.y,z:atom.z},radius:1.25,color:'#263954',opacity:1});
   const p=data.plddt?.[index-1];
   readout.innerHTML='<strong>'+data.sequence[index-1]+' '+index+'</strong><span title="结构预测工具返回的局部置信评分，范围 0–100；不是生成概率">pLDDT '+(Number.isFinite(p)?p.toFixed(1):'—')+'</span>';
  }else readout.textContent='全片段平均 pLDDT '+(Number.isFinite(data.mean_plddt)?data.mean_plddt.toFixed(1):'—');
  this.viewer.render();
 }
});
})();
