/* Real CENO continuations with verified ORF, translation and structure predictions. */
const cnBio=window.CENO_BIOLOGY_CASE;
// Zappo physicochemical groups with softened display colors, not confidence scores.
const cnBioAaGroups=[
 {letters:'ILVAM',name:'脂肪族 / 疏水',color:'#dfaaaa'},
 {letters:'FWY',name:'芳香族',color:'#d8bd68'},
 {letters:'KRH',name:'正电',color:'#949ad8'},
 {letters:'DE',name:'负电',color:'#d78682'},
 {letters:'STNQ',name:'亲水',color:'#a8c99e'},
 {letters:'PG',name:'构象特殊',color:'#c59cbc'},
 {letters:'C',name:'半胱氨酸',color:'#d4cf8b'}
];
const cnBioAaGroup=b=>cnBioAaGroups.find(g=>g.letters.includes(b))||{name:'其他',color:'#cbd1da'};
const cnBioAnalysisQuestion='请对刚生成的三条完整序列做生物学信息解析：定位候选编码区、翻译氨基酸序列，并预测三维结构。';
const cnBioAnalysisSummary='已对上一轮生成的三条 480 nt 完整序列完成候选编码区、氨基酸和结构解析。三条候选都沿用输入中第 51 位起始的正链 +3 读框，当前可翻译区间为第 51–479 位，均得到 143 个氨基酸。\n\n与续写前的 83 个氨基酸相比，每条候选都延长了 60 个。前 83 个保持相同；第 84 个氨基酸由第 300–302 位组成的密码子决定，跨越输入与新增边界；第 85–143 个完全来自新增段。这个读框没有检出终止密码子，末端第 480 位也不足以组成新密码子。\n\nESMFold2 已返回三条片段的预测结构，候选 1、2、3 的平均 pLDDT 分别为 66.4、65.2、89.2。候选 3 的平均局部结构预测置信度较高。\n\n下方可切换候选，联动查看核酸、氨基酸与三维结构；点选某个氨基酸，可以核对对应的三个碱基。完整翻译表保留了全部 143 条密码子记录，可继续查看或导出。';
const cnBioShell=body=>'<div class="cn cn-answer-card"><div class="mini-fig">'+body+'</div><span class="reply-tool-tag">'+toolIcon('resist')+toolNameMarkup(dnaTool)+'</span></div>';
const cnBioAnalysisBody=(sourceRun,legacyCombined=false)=>JSON.stringify({metadata:{schema:'ceno.generation_biology.v3',case:'biology1',stage:legacyCombined?'generation_and_analysis':'analysis',mode:'demo_replay',source:'actual_scp_novopro_and_structure_predictions',generation_computed_at:cnBio.created_at_utc,model:cnBio.model},input:legacyCombined?cnInputManifest('biology1'):{kind:'generated_sequences',source_run:sourceRun,records:cnBio.candidates.map(c=>({id:c.id,sequence:c.full_sequence,length:c.full_sequence.length}))},results:cnBio,structure_predictions:window.CENO_BIOLOGY_STRUCTURES},null,2);
const cnBioAnalysisFor=sourceRun=>convOf().flatMap(m=>m.cards||[]).find(c=>c.t==='cenoBiologyAnalysis'&&(c.sourceRun===sourceRun||getRun(c.runId)?.sourceRun===sourceRun));
const cnBioFollowup=runId=>S.route==='chat'&&cnKey()==='biology1'?'<div class="cn-followups" aria-label="快捷追问"><span>继续追问</span><button type="button" data-rw="cnBioAnalyze" data-id="'+esc(runId)+'" data-bio-analyze>'+(cnBioAnalysisFor(runId)?'查看解析结果':'解析这三条序列')+'</button></div>':'';
const cnBioViewState=(runId,generation)=>{const state=cnV('biology1');state.resultViews||={};return state.resultViews[(generation?'generation/':'analysis/')+runId]||={candidate:0};};
const cnBioAnalysisCard=runId=>cnBioShell('<section data-output-type="generation-biology"><ceno-biology data-run="'+esc(runId||sid())+'" data-mode="analysis"></ceno-biology></section>');
const cnBioAnalysisSteps=()=>[
 cnProcessStep('read','沿用上一轮的三条完整序列，每条 480 nt。',[['输入','候选 1、2、3 · 各 480 nt'],['原始 / 新增','1–300 / 301–480 nt'],['输入来源','上一轮续写结果，不重新生成']]),
 cnProcessStep('coding','ORF 扫描与翻译组件给出三条 143 aa 蛋白；NCBI ORFfinder 已复核候选 3 的目标编码区。',[
  ['接入组件','NCBI ORFfinder · 扫描与翻译'],['遗传密码表','NCBI 表 1（标准）'],['翻译区间','51–479 nt · 正链 +3 · 429 nt → 143 aa'],['终止状态','未检出终止密码子 · 3′ 端未闭合'],['历史数据来源','三条候选来自本地六读框扫描与翻译，归档保留 Novopro 复核记录'],['NCBI 核验范围','300 nt 前缀与候选 3 的目标 ORF，蛋白逐位一致；不代表三条候选均由 NCBI 重算'],['NCBI 核验设置','官网后端 · 双链六读框 · ATG 起始 · 最短 75 nt · 忽略嵌套 ORF']]),
 cnProcessStep('structure','ESMFold2 返回三条候选蛋白的预测结构及逐位 pLDDT。',[
  ['调用工具','ESMFold2 · Corollary / Biohub'],['输入','每条候选的 143 aa 蛋白序列'],['输出','3 份 PDB · 残基序列已逐位核对'],['实测日期','2026-12-16']]),
 cnProcessStep('save','已保存编码解析、蛋白序列、翻译明细和预测结构。',[
  ['结果文件','CENO-generation-biology.json'],['序列与翻译','各候选的 protein.faa、translation.csv'],['预测结构','各候选的 predicted.pdb']])
];
const cnBioLegacySteps=()=>[
 cnProcessStep('read','读取 300 nt 输入，要求生成三条候选并解析编码信息。',[['输入文件','hbb-seed-300nt.fasta'],['参考序列','HBB · NM_000518.5:1–300']]),
 cnProcessStep('generate','CENO 完成三次续写，每条新增 180 nt，完整序列均为 480 nt。',[['调用工具','CENO · ceno_generate'],['随机种子','42、43、44']]),
 ...cnBioAnalysisSteps().slice(1)
];
if(cnBio){
 CASES.biology1={name:'续写序列并解读编码信息',short:'续写与蛋白解读',id:'HBB-SEED-1-300',length:480,date:'2026-12-15',group:CN_GENERATION,tools:['CENO'],
  question:'基于附件中的 DNA 片段生成 3 条候选，每条续写 180 个碱基。请展示完整序列，并标出输入和新增区间。',
  summary:'已基于 hbb-seed-300nt.fasta 中的 300 nt DNA 片段，用 CENO 生成 3 条不同候选。每条都按要求续写 180 个碱基，拼接后均为 480 nt。\n\n三条候选的第 1–300 位完整保留原始输入，第 301–480 位为各自生成的新增段，因此它们的差异来自续写部分。下方已区分输入和新增区域，可切换候选、定位第 301 位，或展开完整核酸序列并导出 FASTA。\n\n若要进一步了解这些候选能编码什么，可以继续解析这三条序列，查看候选编码区、氨基酸序列和预测结构。',
  desc:'先生成三条续写序列，再按需解析候选编码区、氨基酸序列与预测结构。',evidence:['真实 DNA 前缀 · 300 nt','3 条续写候选 · 每条新增 180 nt']};
 CENO_INPUTS.biology1={id:'ceno-biology-hbb-seed-300',name:'hbb-seed-300nt.fasta',record:'HBB_NM_000518.5_1_300',sequence:cnBio.seed_sequence,description:'Homo sapiens HBB reference transcript fragment, NM_000518.5:1-300',unit:'nt'};
 CN_HOME_CASES.splice(0,CN_HOME_CASES.length,'total','u1','variant1','biology1');
 CN_CASE_ORDER.splice(0,CN_CASE_ORDER.length,...CN_HOME_CASES);
 const bioOldSeed=cnSeed;cnSeed=k=>{const id=bioOldSeed(k);if(k==='generate1'){const legacy=SESSIONS.find(s=>s.id===id&&s.example);if(legacy)legacy.arch=true;}return id;};
 for(const group of chatGroups)group.members=group.members.filter(id=>id!=='ceno-generate1');
 cnAdvancedGroup.members=[...new Set([...cnAdvancedGroup.members,'ceno-hbb'])];
 CN_FOLLOWUPS.biology1=[];
 // Update the stock example; retain completed combined analyses in user histories.
 for(const [session,messages] of Object.entries(CONV))for(const [i,message] of (messages||[]).entries()){
  const card=message.cards?.find(card=>card.t==='cenoOpen'&&card.key==='biology1');if(!card)continue;
  if(session==='ceno-biology1'){
   message.text=CASES.biology1.summary;card.bioStage='generation';
   if(messages[i-1]?.cenoInputCase==='biology1')messages[i-1].text=CASES.biology1.question;
  }else if(!card.bioStage&&/翻译|读框|蛋白片段/.test(message.text||'')){
   card.t='cenoBiologyAnalysis';card.bioStage='analysis';card.legacyCombined=true;
   const run=getRun(card.runId);if(run){run.cenoBioStage='analysis';run.cenoBioLegacyCombined=true;}
   message.cot={t:'cot',id:message.cot?.id||uid('ceno-biology-analysis'),cenoProcess:true,cenoVersion:CN_PROCESS_VERSION,case:'biology1',open:false,steps:cnBioLegacySteps()};
  }else card.bioStage='generation';
 }
 const bioOldSeq=cnSeq;cnSeq=k=>k==='biology1'?cnBio.candidates[cnV(k).candidate||0].full_sequence:bioOldSeq(k);
 const bioOldResult=cnResultBody;cnResultBody=k=>k==='biology1'?JSON.stringify({metadata:{schema:'ceno.generation.v3',case:k,stage:'generation',mode:'demo_replay',source:'actual_scp_response',computed_at:cnBio.created_at_utc,model:cnBio.model},input:cnInputManifest(k),results:{generation_start1:cnBio.generation_start1,generated_length:cnBio.generated_length,full_length:cnBio.full_length,candidates:cnBio.candidates.map(c=>({id:c.id,label:c.label,random_seed:c.random_seed,generated_sequence:c.generated_sequence,full_sequence:c.full_sequence}))}},null,2):bioOldResult(k);
 const bioOldCard=cnCard;cnCard=(k,run)=>k==='biology1'?(run?.cenoBioStage==='analysis'?cnBioAnalysisCard(run.id):cnBioShell('<section data-output-type="generation-sequences"><ceno-biology data-run="'+esc(run?.id||cnCaseRunId(k))+'" data-mode="generation"></ceno-biology></section>')+cnBioFollowup(run?.id||cnCaseRunId(k))):bioOldCard(k,run);
 actions.cnBioAnalyze=runId=>{
  const card=cnBioAnalysisFor(runId),analysis=[...document.querySelectorAll('ceno-biology[data-mode="analysis"]')].find(v=>v.dataset.run===card?.runId);
  if(analysis){const host=document.getElementById('view'),rect=analysis.getBoundingClientRect();host.scrollTop+=rect.top-host.getBoundingClientRect().top-20;return;}
  if(getRun(runId))runState.cenoSessionRuns[sid()]=runId;
  setDraft(cnBioAnalysisQuestion);agentSend();
 };
 BARE.cenoBiologyAnalysis=true;
 CARD.cenoBiologyAnalysis=card=>cnBioAnalysisCard(card.runId);
 const bioOldSteps=cnProcessSteps;cnProcessSteps=(k,run)=>k!=='biology1'?bioOldSteps(k,run):[
  cnProcessStep('read','输入 300 nt；生成 3 条候选，每条续写 180 nt。',[
   ['输入文件',CENO_INPUTS.biology1.name],['参考序列','HBB · NM_000518.5:1–300']]),
  cnProcessStep('generate','CENO 得到 3 条 480 nt 序列；第 301–480 位为新增片段。',[
   ['调用工具','CENO · ceno_generate'],['模型',cnBio.model],['输入 / 新增','300 nt / 180 nt'],['随机种子','42、43、44'],['实测日期','2026-12-15']]),
  cnProcessStep('save','已保存三条完整序列，保留原始输入与新增区间，支持独立预览和导出。',[['完整序列','3 条 · 每条 480 nt'],['续写起点','第 301 位'],['结果文件','CENO-generated-sequences.json']])
 ];
 const bioOldRun=cnSetRunExecution;cnSetRunExecution=r=>{
  bioOldRun(r);if(r?.geneCase==='biology1'){
   const analysis=r.cenoBioStage==='analysis';r.cenoBioStage=analysis?'analysis':'generation';
   r.entries=analysis&&!r.cenoBioLegacyCombined?cnBio.candidates.map(c=>({name:c.id,seq:c.full_sequence,version:'v1',status:'完成',records:1})):[{name:CASES.biology1.id,seq:cnBio.seed_sequence,version:'v1',status:'完成',records:1,generated_candidates:3}];
   r.scope=analysis?'3 条 480 nt 序列 · 编码与结构解析':'300 nt 输入 · 3 条续写';
   if(r.artifact){r.artifact.file=analysis?'CENO-generation-biology.json':'CENO-generated-sequences.json';r.artifact.body=analysis?cnBioAnalysisBody(r.sourceRun,r.cenoBioLegacyCombined):cnResultBody('biology1');}
   if(r.cenoBioLegacyCombined){r.input=cnInputManifest('biology1');r.scope='300 nt 输入 · 3 条续写与编码解读';}
   else if(analysis)r.input={kind:'generated_sequences',source_run:r.sourceRun,records:cnBio.candidates.map(c=>({id:c.id,sequence:c.full_sequence,length:c.full_sequence.length}))};
  }return r;
 };
 const bioOldRespond=cnRespond;cnRespond=(k,text)=>{
  if(k!=='biology1')return bioOldRespond(k,text);
  const messages=convOf(),source=cnRun(k),analysisCard=cnBioAnalysisFor(source?.id),hasAnalysis=!!analysisCard||messages.some(m=>m.cards?.some(c=>c.t==='cenoBiologyAnalysis'&&getRun(c.runId)?.cenoBioStage==='analysis'&&c.runId===source?.id));
  if(!hasAnalysis&&/解析|分析|解读|编码|翻译|蛋白|氨基酸|结构|读框|生物学|CDS|3D/i.test(text)){
   const id=uid('RUN-CENO-BIO');
   const asked=text.match(/候选\s*0?([1-9]\d*)/),selected=asked&&Number(asked[1])<=cnBio.candidates.length?Number(asked[1])-1:cnBioViewState(source?.id,true).candidate;
   cnBioViewState(id,false).candidate=selected;
   const run=record({id,name:'续写序列的编码与结构解析',source:'对话分析',session:sid(),state:'已完成',at:Date.now(),scope:'3 条续写序列',entries:[]});
   run.geneCase=k;run.cenoBioStage='analysis';run.sourceRun=source?.id;run.artifact={id,file:'CENO-generation-biology.json',body:cnBioAnalysisBody(source?.id)};cnSetRunExecution(run);
   const response={role:'ai',text:cnBioAnalysisSummary,usedTools:[],cards:[{t:'cenoBiologyAnalysis',key:k,runId:id,sourceRun:source?.id}],cot:{t:'cot',id:uid('ceno-biology-analysis'),cenoProcess:true,cenoVersion:CN_PROCESS_VERSION,case:k,open:false,steps:cnBioAnalysisSteps()}};
   CONV[sid()].push({role:'me',text},response);cnV(k).draft='';S.ask='';setDraft('');save();keepNow();render();return;
  }
  const state=cnBioViewState(hasAnalysis?(analysisCard?.runId||source?.id):source?.id,!hasAnalysis),asked=text.match(/候选\s*0?([1-9]\d*)/);if(asked&&Number(asked[1])<=cnBio.candidates.length)state.candidate=Number(asked[1])-1;
  const candidate=cnBio.candidates[state.candidate||0],candidateLabel='候选 '+((state.candidate||0)+1);
  const structure=window.CENO_BIOLOGY_STRUCTURES?.candidates.find(item=>item.id===candidate.id);
  let type='protein',reply;
  if(!hasAnalysis){type=/序列|完整|核酸|FASTA|候选/i.test(text)?'dna':null;reply='三条候选均为 480 nt，输入为第 1–300 位，新增为第 301–480 位。可在生成结果中切换候选、查看完整序列；需要编码与结构信息时，可继续要求解析这三条序列。';}
  else if(/比较|差异|不同|最好/.test(text)){type='compare';reply='三条候选的完整核酸长度都是 480 nt，沿同一读框都可翻译出 143 个氨基酸。前 83 个氨基酸相同，差异出现在续写参与的第 84–143 位；第 84 位的密码子跨越了输入与新增边界。\n\nESMFold2 对候选 1、2、3 给出的平均 pLDDT 分别为 66.4、65.2、89.2。按平均局部结构预测置信度比较，候选 3 更高。三条候选的这个读框都未检出终止密码子。\n\n比较视图保留了三条候选的氨基酸差异和结构置信度，可先检查不同位置，再结合具体研究目标选择后续验证对象。';}
  else if(/核酸|全文|fasta|续写起点/i.test(text)||(/完整.*序列/.test(text)&&!/蛋白|氨基酸/.test(text))){type='dna';reply='当前候选的完整核酸序列共 480 nt：第 1–300 位为原始输入，续写从第 301 位开始，至第 480 位结束。右侧按区域展示全部碱基，可导出为一条连续的 FASTA 记录。';}
  else if(/终止|完整|结束|读框|起始|ATG|怎么翻译|如何翻译|翻译结果/i.test(text)){type='translation';reply=candidateLabel+' 当前展示正链 +3 读框，从第 51 位开始，到第 479 位可组成 143 个完整密码子。第 480 位余下一个碱基，暂时不能再翻译出一个氨基酸。\n\n这一读框未检出终止密码子。续写前可翻译 83 aa，续写后增加 60 aa；其中第 84 位由跨边界的第 300–302 位组成。\n\n翻译结果中已列出全部 143 条密码子、对应氨基酸和来源区域，可以逐行核对。';}
  else if(/来源|工具|计算|调用/.test(text)){type=null;reply='CENO 生成续写序列，ORF 扫描与翻译组件提供候选编码区和蛋白，ESMFold2 提供三条候选的预测结构。当前编码解析方案采用 NCBI ORFfinder，已核验前缀及候选 3 的目标编码区；三条候选的原始扫描与翻译来源保留在结果归档中。页面回放已有结果，查看与追问不发起新调用。';}
  else if(/三维|3d|结构|置信|可信|plddt/i.test(text)){type='structure';reply=candidateLabel+' 的结构来自 ESMFold2，对应当前这条 143 aa 的候选蛋白片段'+(Number.isFinite(structure?.mean_plddt)?'，平均 pLDDT 为 '+structure.mean_plddt.toFixed(1):'')+'。结构颜色表示各位置的 pLDDT，数值越高，模型对该处局部结构的把握越高，可点选具体位置查看局部数值。\n\n你可以旋转结构或点选氨基酸，与左侧核酸和蛋白序列联动，重点核对续写参与的第 84–143 位。';}
  else if(/蛋白|氨基酸|翻译|新增/.test(text)){reply=candidateLabel+' 沿当前读框可翻译出 143 aa，比续写前的 83 aa 增加了 60 个。前 83 位全部由输入决定；第 84 位来自跨界密码子 '+candidate.full_sequence.slice(299,302)+'（核酸第 300–302 位），对应氨基酸 '+candidate.primary_orf.protein_sequence[83]+'；第 85–143 位则完全来自新增段。\n\n氨基酸序列视图已区分这些来源，便于核对续写改变了哪些部分。当前读框未检出终止密码子。';}
  else {type=null;reply='本例可继续查看完整核酸序列、查看翻译后的氨基酸，或比较三条续写候选。';}
  CONV[sid()].push({role:'me',text},{role:'ai',text:reply,usedTools:[]});state.draft='';S.ask='';setDraft('');save();keepNow();render();
  const session=sid();requestAnimationFrame(()=>{if(sid()!==session)return;if(type){const targetRun=hasAnalysis?(analysisCard?.runId||source?.id):source?.id;[...document.querySelectorAll('ceno-biology')].find(v=>v.dataset.run===targetRun)?.openDetail(type);}scrollEnd();});
 };
 detailScenarios.resist=CN_HOME_CASES.map(k=>{const c=CASES[k];return detailScene(c.name,c.evidence[0],c.desc,[researcher(c.question),agentReply(c.summary)]);});
}

if(cnBio&&!customElements.get('ceno-biology'))customElements.define('ceno-biology',class extends HTMLElement{
 connectedCallback(){
  if(this.ready)return;this.ready=true;this.generationOnly=this.dataset.mode==='generation';
  this.state=cnBioViewState(this.dataset.run,this.generationOnly);
  this.state.bioWindow||={start:291,size:20,selected:301};
  this.panel=document.createElement('div');this.panel.className='cn-window-view cn-chart cn-bio-view';this.append(this.panel);
  this.onBioClick=e=>this.handleClick(e);this.addEventListener('click',this.onBioClick);
  this.onStructureResidue=e=>this.locate(this.orf.start1+(e.detail-1)*3);
  this.addEventListener('structure-residue',this.onStructureResidue);
  this.onBioKeydown=e=>{
   if(!e.target.closest('[data-bio-pos],[data-bio-aa],.cn-bio-grid'))return;
   const s=this.state.bioWindow,n={ArrowLeft:s.selected-1,ArrowRight:s.selected+1,Home:s.start,End:s.start+s.size-1}[e.key];
   if(n===undefined)return;e.preventDefault();e.stopPropagation();this.locate(n);
   this.querySelector('[data-bio-pos="'+this.state.bioWindow.selected+'"]')?.focus({preventScroll:true});
  };this.addEventListener('keydown',this.onBioKeydown);
  this.paint();this.observer=new ResizeObserver(()=>{if(Math.abs(this.clientWidth-this.width)>1)this.paint()});this.observer.observe(this);
  const session=sid();
  if(S.route==='chat'&&cnKey()==='biology1'&&convOf().at(-1)?.cards?.some(c=>this.generationOnly?c.t==='cenoOpen'&&c.key==='biology1':c.t==='cenoBiologyAnalysis')){
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(!this.isConnected||sid()!==session)return;
    const view=document.getElementById('view'),composer=document.querySelector('.chat-ask');if(!view||!composer)return;
    const turn=this.closest('.turn-ai');if(turn?.dataset.cnPlaying!=null)return;
    const summary=turn?.querySelector('.turn-p'),target=summary||this;
    view.scrollTop+=target.getBoundingClientRect().top-view.getBoundingClientRect().top-20;
   }));
  }
 }
 disconnectedCallback(){this.observer?.disconnect();this.removeEventListener('click',this.onBioClick);this.removeEventListener('keydown',this.onBioKeydown);this.removeEventListener('structure-residue',this.onStructureResidue);this.closeDetail(false);this.ready=false;this.panel?.remove();this.foldView=null;}
 get candidate(){return cnBio.candidates[Math.max(0,Math.min(cnBio.candidates.length-1,this.state.candidate||0))]}
 get orf(){return this.candidate.primary_orf}
 get structure(){return window.CENO_BIOLOGY_STRUCTURES?.candidates.find(r=>r.id===this.candidate.id&&r.sequence===this.orf.protein_sequence)}
 clamp(v,a,b){return Math.max(a,Math.min(b,v))}
 refresh(from,size,p,focus){const s=this.state.bioWindow;s.size=this.clamp(size,2,480);s.start=this.clamp(from,1,481-s.size);s.selected=this.clamp(p,s.start,s.start+s.size-1);this.paint();save();if(focus)this.panel.querySelector(focus)?.focus({preventScroll:true});this.keepControlsVisible();}
 keepControlsVisible(){
  requestAnimationFrame(()=>{
   if(!this.isConnected||S.route!=='chat')return;
   const view=document.getElementById('view'),composer=document.querySelector('.chat-ask'),foot=this.querySelector('.cn-bio-foot');
   if(!view||!composer||!foot)return;
   const rect=this.getBoundingClientRect(),top=view.getBoundingClientRect().top,bottom=composer.getBoundingClientRect().top;
   if(rect.top>=bottom||rect.bottom<=top)return;
   const overflow=foot.getBoundingClientRect().bottom-bottom+15;
   if(overflow>0)view.scrollTop+=overflow;
  });
 }
 locate(p){const s=this.state.bioWindow;p=this.clamp(p,1,480);if(p<s.start||p>=s.start+s.size)this.refresh(p-Math.floor(s.size/2),s.size,p);else this.select(p);}
 row(label,html,classes=''){return '<div class="cn-bio-row"><span class="cn-side">'+label+'</span><div class="cn-bio-grid '+classes+'">'+html+'</div></div>'}
 paint(){
  if(this.foldView)this.foldView.remove();
  this.width=this.clientWidth;const s=this.state.bioWindow,c=this.candidate,o=this.orf,start=s.start,end=start+s.size-1;
  const column=(a,b)=>'grid-column:'+(Math.max(a,start)-start+1)+' / '+(Math.min(b,end)-start+2);
  const visible=(a,b)=>a<=end&&b>=start;
  const choices='<div class="cn-bio-candidate-picker"><select data-bio-candidate-select aria-label="选择续写候选，共 '+cnBio.candidates.length+' 条">'+cnBio.candidates.map((r,i)=>'<option value="'+i+'"'+(i===(this.state.candidate||0)?' selected':'')+'>候选 '+(i+1)+'</option>').join('')+'</select></div>';
  const sequenceSummary='<div class="cn-bio-sequence-summary"><button type="button" data-bio-region="all" title="在主图中展示完整的 480 个碱基">完整核酸 <b>480 nt</b></button><span>输入 300 + 新增 180</span></div><div class="cn-bio-origin-key"><button type="button" data-bio-region="input" title="在主图中展示原始输入的 300 个碱基"><i class="is-prefix"></i>输入 1–300</button><button type="button" data-bio-region="generated" title="在主图中展示新增的 180 个碱基"><i class="is-generated"></i>新增 301–480</button></div>';
  const header=cnRangeHeader({length:c.full_sequence.length,start,size:s.size,selected:s.selected,title:choices,label:'续写序列',unit:'nt'});
  let bases='';for(let p=start;p<=end;p++){const b=c.full_sequence[p-1];bases+='<button type="button" class="cn-bio-base'+(p>300?' is-generated':'')+'" data-bio-pos="'+p+'" tabindex="'+(p===s.selected?0:-1)+'" aria-label="第 '+p+' 位 '+b+'，'+(p>300?'模型生成':'原始输入')+'">'+b+'</button>';}
  let peptide='';if(!this.generationOnly)for(let i=1;i<=o.length_aa;i++){const a=o.start1+(i-1)*3,b=a+2;if(!visible(a,b))continue;const residue=o.protein_sequence[i-1],group=cnBioAaGroup(residue),label='第 '+i+' 个氨基酸 '+residue+' · '+group.name+'；核酸 '+a+'–'+b;peptide+='<button type="button" class="cn-bio-aa'+(i===84?' is-mixed':i>84?' is-generated':'')+'" data-bio-aa="'+i+'" style="'+column(a,b)+';--aa-color:'+group.color+'" aria-label="'+label+'" title="'+label+'">'+residue+'</button>';}
  const foot=this.generationOnly?'<div class="cn-bio-foot"><button type="button" data-bio-detail="dna">完整核酸序列</button></div>':'<div class="cn-bio-summary">翻译长度 <b>143 个氨基酸</b><span>续写前 83 个 · 未见终止</span></div><div class="cn-bio-foot"><button type="button" class="cn-bio-color-key" data-bio-detail="colors">'+cnBioAaGroups.map(g=>'<i style="background:'+g.color+'"></i>').join('')+'<span>配色</span></button><button type="button" data-bio-detail="dna">完整核酸序列</button><button type="button" data-bio-detail="protein">氨基酸序列</button><button type="button" data-bio-detail="translation">翻译结果</button></div>';
  this.panel.innerHTML=header+sequenceSummary+'<div class="cn-bio-range-bar"><button type="button" class="cn-return-anchor" data-bio-focus title="定位第 301 位，并查看续写边界两侧">续写起点 · 第 301 位</button></div>'+
   '<div class="cn-linked-scroll"><div class="cn-aligned-tracks"><div class="cn-linked-ruler"><span class="cn-side">位置</span><div class="cn-col-labels"></div></div>'+
   this.row('核酸',bases,'cn-bio-nucleotides')+(this.generationOnly?'':this.row('氨基酸',peptide,'cn-bio-peptides'))+'</div></div>'+
   '<div class="cn-bio-readout" aria-live="polite"></div>'+foot;
  const layout=document.createElement('div');layout.className='cn-bio-layout';
  const sequencePane=document.createElement('div');sequencePane.className='cn-bio-sequence-pane';
  this.panel.prepend(layout);layout.append(sequencePane);
  for(const selector of ['.cn-position-controls','.cn-bio-sequence-summary','.cn-bio-origin-key','.cn-global-chart','.cn-bio-range-bar','.cn-linked-scroll','.cn-bio-readout','.cn-bio-summary','.cn-bio-foot']){const element=this.panel.querySelector(selector);if(element)sequencePane.append(element);}
  sequencePane.querySelector('.cn-bio-origin-key').append(sequencePane.querySelector('.cn-bio-range-bar'));
  if(!this.generationOnly){this.foldView||=document.createElement('ceno-fold-view');layout.append(this.foldView);this.foldView.setPrediction?.(this.structure,null);}
  this.range=cnMountRange(this.panel,{sequence:c.full_sequence,state:s,refresh:(...args)=>this.refresh(...args),fitRange:true,inputLength:cnBio.seed_sequence.length});
  this.panel.querySelector('[data-bio-candidate-select]').onchange=e=>{this.state.candidate=Number(e.target.value);this.paint();save();this.keepControlsVisible();};
  dressSelects(this.panel);
  this.panel.classList.toggle('cn-bio-dense',this.range.step<11);this.panel.classList.toggle('cn-bio-compact-aa',this.range.step*3<14);
  if(start<=300&&end>=301){const boundary=document.createElement('i');boundary.className='cn-bio-continuation-boundary';boundary.style.left=(this.range.step*(300-start+1))+'px';boundary.title='第 301 位开始续写';this.panel.querySelector('.cn-bio-nucleotides').append(boundary);}
  this.select(s.selected,false);if(this.drawer)this.drawDetail();
 }
 select(p,remember=true){
  const s=this.state.bioWindow;s.selected=p;const o=this.orf,c=this.candidate,idx=!this.generationOnly&&p>=o.start1&&p<=o.end1?Math.floor((p-o.start1)/3)+1:null;
  this.panel.querySelectorAll('[data-bio-pos]').forEach(b=>{const on=Number(b.dataset.bioPos)===p;b.classList.toggle('is-active',on);b.setAttribute('aria-pressed',on);b.tabIndex=on?0:-1});
  this.panel.querySelectorAll('[data-bio-aa]').forEach(b=>{const on=Number(b.dataset.bioAa)===idx;b.classList.toggle('is-active',on);b.setAttribute('aria-pressed',on)});
  this.range.reveal(p);
  let info='<span>第 <b>'+p+'</b> 位 · <b>'+c.full_sequence[p-1]+'</b> · '+(p>300?'新增':'输入')+'</span>';
  if(idx){const a=o.start1+(idx-1)*3,triplet=c.full_sequence.slice(a-1,a+2);info+='<span'+(idx===84?' title="跨界密码子：第 300 位来自输入，第 301–302 位来自续写"':'')+'>'+a+'–'+(a+2)+' nt · <b>'+triplet+' → '+o.protein_sequence[idx-1]+'</b> · 第 '+idx+' 个氨基酸</span>';}
  else if(!this.generationOnly)info+='<span>'+ (p===480?'末端剩余 1 nt，不足一个密码子':'不在当前展示的编码区')+'</span>';
  this.panel.querySelector('.cn-bio-readout').innerHTML=info;
  this.foldView?.selectResidue(idx);
  if(this.drawer&&this.detail==='protein')this.drawDetail();if(remember)save();
 }
 handleClick(e){const b=e.target.closest('button');if(!b||!this.contains(b))return;
  if(b.dataset.bioPos)this.select(Number(b.dataset.bioPos));
  else if(b.dataset.bioAa){this.locate(this.orf.start1+(Number(b.dataset.bioAa)-1)*3);}
  else if(b.dataset.bioDetail)this.openDetail(b.dataset.bioDetail);
  else if(b.dataset.bioDownload)this.download(b.dataset.bioDownload);
  else if(b.dataset.bioRegion==='all')this.refresh(1,480,this.state.bioWindow.selected);
  else if(b.dataset.bioRegion==='input')this.refresh(1,300,this.clamp(this.state.bioWindow.selected,1,300));
  else if(b.dataset.bioRegion==='generated')this.refresh(301,180,301);
  else if(b.hasAttribute('data-bio-focus'))this.refresh(291,20,301);
 }
 closeDetail(restore=true){if(!this.drawer)return;this.drawer.remove();this.drawer=null;document.removeEventListener('keydown',this.escapeHandler);document.removeEventListener('focusin',this.drawerFocusHandler);if(restore&&this.returnFocus?.isConnected)this.returnFocus.focus({preventScroll:true});}
 openDetail(type){
  if(type==='structure')return;
  if(this.drawer&&!this.drawer.isConnected)this.closeDetail(false);
  document.querySelectorAll('ceno-biology').forEach(v=>{if(v!==this)v.closeDetail(false)});
  this.detail=type==='orfs'||type==='orf'?'translation':type==='sources'?'dna':type;if(!this.drawer){
   this.returnFocus=document.activeElement;this.drawer=document.createElement('aside');this.drawer.className='cn-bio-drawer';this.drawer.setAttribute('role','dialog');this.drawer.setAttribute('aria-modal','false');this.drawer.setAttribute('aria-label','序列解读详情');
   this.drawer.innerHTML='<div class="asset-drawer-head"><div><h2></h2><small></small></div><button type="button" class="asset-drawer-close" data-close aria-label="关闭详情">×</button></div><div class="asset-drawer-body"></div><div class="cn-bio-file-actions cn-bio-drawer-footer" hidden></div>';
   document.body.append(this.drawer);this.drawer.querySelector('[data-close]').onclick=()=>this.closeDetail();
   this.escapeHandler=e=>{if(e.key==='Escape'){e.preventDefault();this.closeDetail()}};document.addEventListener('keydown',this.escapeHandler);
   this.drawerFocusHandler=e=>{
    if(!this.drawer||this.drawer.contains(e.target)||document.querySelector('dialog[open]'))return;
    const target=e.target.getBoundingClientRect(),drawer=this.drawer.getBoundingClientRect();
    if(target.width&&target.right>drawer.left&&target.left<drawer.right&&target.top<drawer.bottom&&target.bottom>drawer.top)this.closeDetail(false);
   };document.addEventListener('focusin',this.drawerFocusHandler);
   this.drawer.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.drawerAa){this.locate(this.orf.start1+(Number(b.dataset.drawerAa)-1)*3);this.drawDetail();this.drawer.querySelector('[data-drawer-aa="'+b.dataset.drawerAa+'"]')?.focus({preventScroll:true});}if(b.dataset.bioDownload)this.download(b.dataset.bioDownload);});
  }this.drawDetail();this.drawer.querySelector('[data-close]').focus({preventScroll:true});
 }
 table(headers,rows){return '<div class="cn-bio-table"><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
 kv(rows){return '<dl class="cn-bio-kv">'+rows.map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl>'}
 drawDetail(){
  const c=this.candidate,o=this.orf,p=this.state.bioWindow.selected,aa=p>=51&&p<=479?Math.floor((p-51)/3)+1:null;let title='',body='';
  if(this.detail==='protein'){
   title='氨基酸序列';body=this.kv([['核酸区间','51–479 nt · 正链'],['翻译长度','续写前 83 个；续写后 143 个氨基酸'],['当前状态','未检出终止密码子，仍为片段'],['来源范围','第 1–83 个来自输入；第 84 个跨界；第 85–143 个来自新增段']]);
   body+='<div class="cn-bio-protein-grid" role="group" aria-label="选择氨基酸查看密码子">'+Array.from(o.protein_sequence,(b,i)=>{const g=cnBioAaGroup(b);return '<button type="button" data-drawer-aa="'+(i+1)+'" class="'+(i===83?'is-mixed':i>83?'is-generated':'')+'" style="--aa-color:'+g.color+'" aria-pressed="'+(i+1===aa)+'" aria-label="第 '+(i+1)+' 个氨基酸 '+b+' · '+g.name+'" title="第 '+(i+1)+' 个 · '+b+' · '+g.name+'">'+b+'</button>'}).join('')+'</div>';
   if(aa){const a=51+(aa-1)*3;body+=this.kv([['当前氨基酸','第 '+aa+' 位 · '+o.protein_sequence[aa-1]],['对应密码子',a+'–'+(a+2)+' · '+c.full_sequence.slice(a-1,a+2)],['区域归属',aa===84?'1 个输入碱基 + 2 个生成碱基':aa<84?'原始输入':'全部来自新增段']]);}
   body+='<p class="cn-bio-evidence">3 个核苷酸（nt）组成一个密码子；编码密码子对应 1 个氨基酸（aa），终止密码子不计入氨基酸。这里是候选编码区的计算翻译，尚未确认实际表达或功能。</p>';
  }else if(this.detail==='translation'){
   title='翻译结果';
   const before=cnBio.baseline_primary_orf,seedLength=cnBio.seed_length;
   const interval=r=>r.start1+'–'+r.end1;
   const tail=(r,sequence)=>r.untranslated_end_nt?.length?'<code>'+esc(r.untranslated_end_nt)+'</code> · 第 '+(sequence.length-r.untranslated_end_nt.length+1)+(r.untranslated_end_nt.length>1?'–'+sequence.length:'')+' 位':'无';
   const section=(label,headers,rows,cls='')=>'<section class="cn-bio-translation-section '+cls+'"><h3>'+label+'</h3>'+this.table(headers,rows)+'</section>';
   body='<div class="cn-bio-translation"><div class="cn-bio-coordinate-note">坐标：1-based，两端包含 · nt 核苷酸 · aa 氨基酸</div>';
   body+=section('读框与翻译参数',['参数','结果'],[
    ['链 / 读框',(o.strand==='+'?'正链 (+)':'反链 (−)')+' / '+(o.strand==='+'?'+':'−')+o.oriented_frame],
    ['起点选择','延续输入读框 · 第 '+before.start1+' 位'],
    ['遗传密码表','NCBI 表 1 · Standard'],
    ['起始密码子','<code>'+esc(o.start_codon)+'</code> · '+o.start1+'–'+(o.start1+2)+' nt'],
    ['终止状态',o.stop_codon?'<code>'+esc(o.stop_codon)+'</code>':'本读框未检出终止 · 3′端未闭合'],
    ['注释状态','计算候选 · 未确认为 CDS']
   ],'cn-bio-translation-parameters');
   body+=section('续写前后对照',['指标','续写前','续写后'],[
    ['核酸全长 (nt)',cnBio.seed_sequence.length,c.full_sequence.length],
    ['翻译区间 (nt)',interval(before),interval(o)],
    ['参与翻译 (nt)',before.length_nt,o.length_nt],
    ['氨基酸长度 (aa)',before.length_aa,o.length_aa],
    ['末端未翻译',tail(before,cnBio.seed_sequence),tail(o,c.full_sequence)]
   ],'cn-bio-translation-comparison');
   const boundaryIndex=Math.floor((seedLength-o.start1)/3)+1,boundaryStart=o.start1+(boundaryIndex-1)*3;
   const boundaryCrosses=boundaryStart<=seedLength&&boundaryStart+2>seedLength;
   if(boundaryCrosses){
    body+=section('续写边界',['氨基酸','核酸位置 (nt)','密码子','碱基来源'],[[
     boundaryIndex+' · <code>'+o.protein_sequence[boundaryIndex-1]+'</code>',boundaryStart+'–'+(boundaryStart+2),'<code>'+c.full_sequence.slice(boundaryStart-1,boundaryStart+2)+'</code>',
     '输入 '+(seedLength-boundaryStart+1)+' + 新增 '+(boundaryStart+2-seedLength)
    ]],'cn-bio-translation-boundary');
   }
   const codons=Array.from(o.protein_sequence,(residue,i)=>{
    const start=o.start1+i*3,end=start+2,origin=end<=seedLength?'输入':start>seedLength?'新增':'跨界';
    return '<tr data-codon-index="'+(i+1)+'"'+(origin==='跨界'?' class="is-boundary"':'')+'><td>'+(i+1)+'</td><td>'+start+'–'+end+'</td><td><code>'+c.full_sequence.slice(start-1,end)+'</code></td><td><code>'+residue+'</code></td><td>'+origin+'</td></tr>';
   }).join('');
   body+='<section class="cn-bio-translation-section"><h3>逐密码子明细 <span>'+o.length_aa+' 条</span></h3><div class="cn-bio-table cn-bio-codon-table" tabindex="0" role="region" aria-label="全部 '+o.length_aa+' 条密码子翻译记录"><table><thead><tr><th scope="col">aa 编号</th><th scope="col">核酸位置 (nt)</th><th scope="col">密码子</th><th scope="col">氨基酸</th><th scope="col">来源</th></tr></thead><tbody>'+codons+'</tbody></table></div></section></div>';
  }else if(this.detail==='structure'){
   title='片段结构预测';const structure=this.structure;
   if(!structure?.pdb)body='<p>尚未取得当前候选的结构预测结果。这里仅展示对当前 143 个氨基酸实际计算得到的结构。</p>';
   else {
    body=this.kv([['模型',esc(structure.model)],['服务',esc(structure.provider)],['模型版本','服务未报告精确权重版本'],['计算时间',esc(structure.computed_at.replace('T',' ').replace(/\.\d+Z$/,' UTC'))],['序列核验','143 个残基逐位一致'],['平均 pLDDT',structure.mean_plddt.toFixed(1)],['输入区 1–83',structure.input_mean_plddt.toFixed(1)],['新增区 85–143',structure.generated_mean_plddt.toFixed(1)]]);
    body+='<p class="cn-bio-evidence">pLDDT（0–100）反映模型对局部结构的把握。第 84 个氨基酸跨越输入与生成边界，不计入上述两个分区均值。</p>';
    if(Number.isFinite(structure.ptm))body+=this.kv([['整体构象 pTM',structure.ptm.toFixed(3)+'（0–1）']]);
    body+='<p class="cn-bio-evidence">PDB 包含原子三维坐标、氨基酸编号，以及写在 B-factor 字段中的逐位 pLDDT。下载文件不包含当前图片、配色图例或文字报告；可在结构查看器中重新显示。</p><div class="cn-bio-file-actions"><button data-bio-download="pdb">下载预测 PDB</button></div>';
   }
  }else if(this.detail==='colors'){
   title='氨基酸颜色';body='<p>按 Zappo 的理化性质分组，并调低色彩饱和度。颜色始终表示同一类氨基酸，缩小后可用色块阅读，悬停或点击可查看字母与位置。</p><div class="cn-bio-color-legend">'+cnBioAaGroups.map(g=>'<div><i style="background:'+g.color+'"></i><span>'+g.name+'</span><code>'+g.letters.split('').join(' ')+'</code></div>').join('')+'</div>';
  }else if(this.detail==='compare'){
   title='比较三条候选';body=this.table(['续写候选','核酸长度','沿原读框翻译','平均 pLDDT'],cnBio.candidates.map((r,i)=>['候选 '+(i+1),'480 nt','143 aa',window.CENO_BIOLOGY_STRUCTURES?.candidates.find(s=>s.id===r.id)?.mean_plddt.toFixed(1)||'—']));
   const differences=[[0,1],[0,2],[1,2]].map(([a,b])=>{const x=cnBio.candidates[a].primary_orf.protein_sequence.slice(83),y=cnBio.candidates[b].primary_orf.protein_sequence.slice(83);return ['候选 '+(a+1)+' / '+(b+1),Array.from(x).filter((v,i)=>v!==y[i]).length+' / 60'];});
   body+='<h3>后续 60 个氨基酸位置</h3>'+this.table(['比较','不同位置数'],differences)+'<p class="cn-bio-evidence">前 83 aa 相同，第 84 位跨输入与生成边界。</p>';
   body+=cnBio.candidates.map((r,i)=>'<h3>候选 '+(i+1)+' · aa 84–143</h3><pre class="cn-bio-mono">'+r.primary_orf.protein_sequence.slice(83).match(/.{1,30}/g).join('\n')+'</pre>').join('');
  }else{
   title='续写后的完整核酸序列';
   body=this.kv([['完整长度','480 nt · 一条连续核酸序列'],['输入保留','第 1–300 位 · 300 nt'],['续写新增','第 301–480 位 · 180 nt']]);
   const lines=(seq,offset,kind)=>seq.match(/.{1,40}/g).map((line,i)=>'<div class="cn-bio-dna-line '+kind+'"><span>'+ (offset+i*40) +'</span><code>'+line.match(/.{1,10}/g).join(' ')+'</code><span>'+ (offset+i*40+line.length-1) +'</span></div>').join('');
   body+='<div data-bio-full-sequence><h3>原始输入 · 1–300</h3><div class="cn-bio-dna-block">'+lines(c.full_sequence.slice(0,300),1,'is-prefix')+'</div><h3>续写起点 301 · 新增至 480</h3><div class="cn-bio-dna-block">'+lines(c.full_sequence.slice(300),301,'is-generated')+'</div></div>';
   body+='<p class="cn-bio-evidence">按输入与新增区域分段预览；导出时合并为一条 FASTA 记录。完整序列包含本次续写后的全部 480 nt。</p>';
  }
  this.drawer.querySelector('h2').textContent=title;this.drawer.querySelector('.asset-drawer-head small').textContent=c.label;this.drawer.querySelector('.asset-drawer-body').innerHTML=body;
  const footer=this.drawer.querySelector('.cn-bio-drawer-footer');
  const exportLabel={dna:'导出完整核酸 FASTA',protein:'导出氨基酸 FAA',translation:'导出翻译结果'}[this.detail];
  footer.hidden=!exportLabel;
  footer.innerHTML=exportLabel?'<button type="button" data-bio-download="'+this.detail+'">'+exportLabel+'</button>':'';
 }
 download(kind){const c=this.candidate;let name,body,type='text/plain;charset=utf-8';
  if(kind==='pdb'){if(!this.structure?.pdb)return;name=c.id+'-predicted.pdb';body=this.structure.pdb;type='chemical/x-pdb';}
  else if(kind==='translation'){
   const o=this.orf,rows=[['氨基酸编号','核酸起点','核酸终点','密码子','氨基酸','来源','链','读框','遗传密码表']];
   Array.from(o.protein_sequence,(residue,i)=>{
    const start=o.start1+i*3,end=start+2,origin=end<=cnBio.seed_length?'输入':start>cnBio.seed_length?'新增':'跨界';
    rows.push([i+1,start,end,c.full_sequence.slice(start-1,end),residue,origin,o.strand,o.oriented_frame,1]);
   });
   name=c.id+'-translation.csv';type='text/csv;charset=utf-8';
   body='\uFEFF'+rows.map(row=>row.map(value=>'"'+String(value).replace(/"/g,'""')+'"').join(',')).join('\r\n')+'\r\n';
  }
  else if(kind==='protein'){name=c.id+'-protein.faa';body='>'+c.id+'|orf_51 partial_no_stop\n'+c.primary_orf.protein_sequence.match(/.{1,60}/g).join('\n')+'\n';}
  else if(kind==='dna'){name=c.id+'-480nt.fasta';body='>'+c.id+' length=480 input=1-300 generated=301-480\n'+c.full_sequence.match(/.{1,60}/g).join('\n')+'\n';}
  else if(kind==='orfs'){name=c.id+'-orfs.tsv';body='start1\tend1\tstrand\tlength_aa\tstatus\tgeneration_relation\n'+c.orfs.map(r=>[r.start1,r.end1,r.strand,r.length_aa,r.status,r.generation_relation].join('\t')).join('\n')+'\n';}
  else{name='CENO-generation-biology.json';body=cnResultBody('biology1');type='application/json;charset=utf-8'}
  downloadDatasetBlob(new Blob([body],{type}),name);
 }
});
