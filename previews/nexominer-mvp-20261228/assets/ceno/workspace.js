/* Injected only inside the existing MVP block. All changes are scoped to CENO. */
{
const CD=window.CENO_SNAPSHOT;
const CE=window.CENO_EVIDENCE;
const CC={A:'#e5c278',C:'#96cad0',G:'#c4d890',T:'#bfb2dd'};
const CASES={
 u1:{name:"检查上传的 DNA 序列",short:'序列理解',id:'GENE_DEMO_01',length:CD.sequence.length,group:'变异与序列理解',question:"帮我解读文件中的基因序列",desc:'查看整体评分与逐位模型分布。',method:'score → forward → 逐位解析',summary:'',steps:['核对输入与评分范围','读取整体评分和逐位分布','定位变化并保留原始证据'],evidence:['840 bp 合成演示序列','839 个位置参与因果评分']},
 g1:{name:"续写并检查重复序列",short:'单候选续写',id:'REPEAT-100 · candidate 01',length:200,group:'基因组序列生成',question:"附件是我准备的 100 bp 重复序列。请在它后面续写 100 bp，用两个不同的随机种子各试一次，看看会继续重复，还是产生不同的片段。把原来的部分和新增部分标清楚，方便对照。",desc:'看清生成边界、模型轨迹和重复结构。',method:'generate → 拼接／质检 → forward 复核',summary:'',steps:['确认 100 bp 前缀和新增长度','拼接生成片段并标注边界','检查重复与新增段模型分布'],evidence:['100 bp 前缀 + 100 bp 新增','2 次实际生成，1 条唯一结果']},
 g2:{name:"生成并比较两个候选",short:'多候选探索',id:'CEN-201 · candidate set',length:20,group:'基因组序列生成',question:"以 ACGTTCAGGTCA 为开头，用两个不同的随机种子分别续写 8 bp。把两条新增序列、GC 含量和生成评分放在一起比较，并给出拼接后的完整序列，方便我选择后续要研究的候选。",desc:'比较生成路径、片段差异与组成，保留完整结果。',method:'generate × 2 → 去重 → 候选比较',summary:'',steps:['对相同前缀使用两组 seed','保留完整序列与生成路径','比较独立指标并保存完整结果'],evidence:['12 bp 共同前缀 + 8 bp 新增','2 次实际生成，2 条唯一候选']}
};

CASES.b1={name:'批量比较三条 DNA 序列',short:'批量序列评分',id:'DNA-SCORE-BATCH',length:36,group:'批量执行',question:'附件里是 WIN-A、WIN-B、WIN-C 三条 DNA 序列。请批量计算每条序列的 CENO 评分，汇总比较它们的长度和分数，并说明完成了多少条、有没有失败的条目。',desc:'同一分析方法处理多条输入，在一个任务内查看进度与结果。',method:'批次校验 → score（3 条输入）→ 逐项解析 → 汇总入库',summary:'已完成 3 条 DNA 的评分，失败 0 条。按评分从高到低依次为 WIN-C、WIN-A、WIN-B。',steps:['读取附件并核对 3 条独立输入','使用相同方法评分并逐项关联结果','汇总比较并保存完整结果'],evidence:['3 条 DNA 序列 · 每条 12 bp','同一模型、同一评分方法']};
const CENO_INPUTS={
 u1:{id:'ceno-upload-u1-v1',name:'gene_fragment_840bp.fasta',record:'GENE_DEMO_01',sequence:CD.sequence},
 g1:{id:'ceno-upload-g1-v1',name:'repeat_prefix_100bp.fasta',record:'REPEAT_100',sequence:'AGTCCGATCACTGATAGCCT'.repeat(5)},
 b1:{id:'ceno-upload-b1-v1',name:'dna_candidates_3.fasta',records:teachingWindows.map(w=>({name:w.name,seq:w.seq})),sequence:teachingWindows.map(w=>w.seq).join('')}
};
/* CENO_SCIENCE_CONFIG */
const cnFasta=f=>f.records?f.records.map(r=>'>'+r.name+(r.description?' '+r.description:'')+'\n'+r.seq).join('\n')+'\n':'>'+f.record+' '+(f.description||'synthetic demonstration sequence')+'\n'+(f.sequence.match(/.{1,60}/g)||[]).join('\n')+'\n';
const cnInputNote=f=>f===CENO_INPUTS.hbb?'FASTA · 转录本片段 · '+f.sequence.length+' nt':'FASTA · '+(f.records?f.records.length+' 条 DNA · 共 ':'1 条 DNA · ')+f.sequence.length+' '+(f.unit||'bp');
const cnInputSeq=k=>CENO_INPUTS[k]?.sequence||'ACGTTCAGGTCA';
const cnInputStats=seq=>{const known=[...seq].filter(b=>/[ACGT]/.test(b));return {length:seq.length,gc:known.length?100*known.filter(b=>b==='G'||b==='C').length/known.length:null,uncertain:seq.length-known.length};};
const u1stats=cnInputStats(CD.sequence);
CASES.g1.summary='基于输入的 100 nt 重复序列，两次使用不同随机种子的续写都得到相同的 100 nt 新增片段，继续延伸了原有的 20 nt 重复模式。因此，这次实际尝试了两次，但只得到一条不同的完整候选。\n\n拼接后共 200 nt，第 1–100 位来自输入，第 101–200 位为新增。下方已标明续写起点，并保留新增碱基的预测概率，便于沿着重复单元核对。';
function cnRegisterInput(k){
 const f=CENO_INPUTS[k];if(!f)return null;
 const files=runState.imports||=[];
 if(!files.some(x=>x.id===f.id))files.push({id:f.id,name:f.name,body:cnFasta(f),origin:'user_upload_example',cenoExample:true,version:'v1'});
 return {id:f.id,name:f.name,version:'用户上传（案例）· v1',body:cnFasta(f),catalog:false,cenoInput:k};
}
function cnInputManifest(k){const f=CENO_INPUTS[k];if(f?.records)return {kind:'user_upload_example',file_id:f.id,file_name:f.name,version:'v1',records:f.records.map(r=>({id:r.name,sequence:r.seq,length:r.seq.length})),record_count:f.records.length,total_length:f.sequence.length};return {kind:f?'user_upload_example':'pasted_sequence',...(f?{file_id:f.id,file_name:f.name,version:'v1'}:{}),record_id:f?.record||'WIN_A',sequence:cnInputSeq(k),length:cnInputSeq(k).length};}
function cnResultBody(k){
 const input=cnInputManifest(k),meta={schema:'ceno.result.v2',case:k,model:CD.model,service_version:CD.version,source:'archived_actual_scp_response',computed_at:CD.date,...cnScienceMetadata(k)};
 if(k==='v1')return JSON.stringify({metadata:meta,input,results:cnScienceResult(k)},null,2);
 const results=k==='b1'?{...CD.metrics.candidate_scores,scores:cnBatchRows()}:
 k==='u1'?{sequence:CD.sequence,stats:cnInputStats(CD.sequence),score:CD.metrics.numerical_checks.demo840_score,position_tracks:CD.profile}:
 k==='g1'?{prefix:input.sequence,generated_sequence:cnSeq(k).slice(input.length),full_sequence:cnSeq(k),sampled_probs:cnRepeatProbabilities,metrics:{seeds:CD.metrics.repeat_generation.seeds,attempted:CD.metrics.repeat_generation.attempted,unique:CD.metrics.repeat_generation.unique,suffix_length:CD.metrics.repeat_generation.suffix_length,same_as_prompt:CD.metrics.repeat_generation.same_as_prompt,conditional_suffix_score_from_generate_probs:CD.metrics.repeat_generation.conditional_suffix_score_from_generate_probs},position_tracks:CD.generated}:
 {prefix:input.sequence,candidates:CD.short.map((g,i)=>({...g,seed:42+i,full_sequence:input.sequence+g.sequence,...CD.metrics.short_generation[i]}))};
 return JSON.stringify({metadata:meta,input,results},null,2);
}
runState.cenoDraftCases||={};

runState.cenoViews||={};runState.cenoSelections||={};runState.cenoSessionCases||={};runState.cenoSessionRuns||={};
const cnV=k=>{const v=runState.cenoViews[(cnKey()?sid()+'/':'')+k]||={tab:'overview',start:1,size:CASES[k].length,entropy:false,selected:k==='u1'||k==='positions1'?Math.min(2,CD.sequence.length):k==='g1'?101:5,variant:'T5A',candidate:0,letters:false};if(!v.wideChatVersion){v.hidden=true;v.wideChatVersion=1;}return v;};
const cnNum=(n,d=6)=>Number(n).toFixed(d),cnSign=n=>(n>=0?'+':'')+cnNum(n);
const cnBtn=(label,action,id='',primary=false)=>'<button type="button" class="cn-btn'+(primary?' primary':'')+'" data-rw="'+action+'" data-id="'+esc(id)+'">'+label+'</button>';
const cnKey=()=>runState.cenoSessionCases[sid()]||Object.keys(CASES).find(k=>sid()==='ceno-'+k);
const cnRun=k=>getRun(runState.cenoSessionCases[sid()]===k&&runState.cenoSessionRuns[sid()]||cnCaseRunId(k));
let cnSeq=k=>k==='u1'?CD.sequence:k==='g1'?'AGTCCGATCACTGATAGCCT'.repeat(10):k==='g2'?'ACGTTCAGGTCA'+CD.short[cnV(k).candidate].sequence:cnInputSeq(k);
const cnRows=k=>k==='u1'?CD.profile:k==='g1'?CD.generated:CD.reference;
function cnMetric(label,value,unit=''){return '<div class="cn-metric"><span>'+label+'</span><strong>'+value+'</strong><small>'+unit+'</small></div>';}
function cnSeed(k){
 const c=CASES[k],id='ceno-'+k;
 if(!SESSIONS.some(s=>s.id===id))SESSIONS.unshift({id,title:c.name,at:nowStamp(),example:true,ceno:true});
 MV_DIR[id]='resist';
 if(!CONV[id]?.length)CONV[id]=[{role:'me',text:c.question,cenoInputCase:k},{role:'ai',text:c.summary,usedTools:cnCaseTools(k),cards:[{t:'cenoOpen',key:k}]}];
 cnRegisterInput(k);
 const first=CONV[id][0];if(first?.role==='me'&&SESSIONS.find(s=>s.id===id)?.example){first.text=c.question;first.cenoInputCase=k;if(CONV[id][1]?.cards?.some(x=>x.t==='cenoOpen'))CONV[id][1].text=c.summary;}const oldQuestions={"u1": "这段 840 bp 的 DNA 有哪些位置值得进一步检查？", "u2": "第 5 位 T 分别替换为 A、G、C，模型证据如何变化？", "g1": "用这段 100 bp 的前缀续写 100 bp，并检查新增片段。", "g2": "从相同的 12 bp 前缀生成两个 8 bp 候选，比较后保留一个。"};
 if(first?.role==='me'&&(first.text===oldQuestions[k]||first.text===c.question||c.previousQuestions?.includes(first.text))){first.text=c.question;first.cenoInputCase=k;if(CONV[id][1]?.cards?.some(x=>x.t==='cenoOpen'))CONV[id][1].text=c.summary;}
 const session=SESSIONS.find(x=>x.id===id);if(session?.example)session.title=c.name;
 if(!getRun(cnCaseRunId(k))){
  const r=record({id:cnCaseRunId(k),name:c.name,source:c.batch?'批量执行':'对话分析',session:id,batch:c.batch?'BATCH-CENO-'+k.toUpperCase():'',state:'已完成',at:new Date((c.date||'2026-12-10')+'T03:42:00Z').getTime(),scope:c.id+' · 已验证结果',entries:[{name:c.id,version:'实测 v1',status:'完成',records:k==='v1'?3:1}]});
  r.geneCase=k;r.artifact={id:r.id,file:'CENO-'+k+'-result.json',body:JSON.stringify({case:k,input:c.id,date:CD.date,model:CD.model,service_version:CD.version,source:'archived_actual_scp_response',result:k==='u1'?{length:CD.sequence.length,score:CD.metrics.numerical_checks.demo840_score}:k==='u2'?CD.metrics.variants:k==='g1'?CD.metrics.repeat_generation:CD.metrics.short_generation},null,2)};
 }
 const result=getRun(cnCaseRunId(k));result.artifact.body=cnResultBody(k);result.input=cnInputManifest(k);cnSetRunExecution(result);
 return id;
}
function cnOpen(k){if(!CASES[k])return;const id=cnSeed(k);S.useTools=['CENO'];MV_EXPERT='resist';selectThread(id);save();render();}
function cnLegend(){return '<div class="cn-legend">'+Object.entries(CC).map(([b,c])=>'<span><i style="background:'+c+'"></i>'+b+'</span>').join('')+'</div>';}
/* CENO_VIEWER_CORE */
function cnTrack(k){const s=cnV(k);return '<div class="cn-toolbar"><span class="cn-small cn-muted">模型信息量 <span class="cn-modelmeta"> / bits</span></span><div class="cn-actions"><label><input type="checkbox" data-cn-entropy="'+k+'" '+(s.entropy?'checked':'')+'> 显示熵</label><label>范围 <select aria-label="显示范围" data-cn-range="'+k+'">'+cnWindowOptions(CASES[k].length,s.size)+'</select></label>'+cnBtn('−','cnZoom',k+'/out')+cnBtn('＋','cnZoom',k+'/in')+'</div></div><ceno-track class="cn-chart" case="'+k+'"></ceno-track><div class="cn-toolbar" style="margin-top:10px">'+cnLegend()+'<span class="cn-modelmeta">'+s.start+'–'+(s.start+s.size-1)+' / '+CASES[k].length+' bp · 滚轮缩放，概览可拖选</span></div><div class="cn-readout" data-cn-readout="'+k+'"></div><p class="cn-caption">'+(k==='u1'?'第 1 位未评分。':'101 为新增片段起点。')+'</p>'+(s.size<=40?'<button class="cn-btn text" data-rw="cnLetters" data-id="'+k+'">'+(s.letters?'收起':'查看')+'当前窗口的原始碱基</button>'+(s.letters?'<div class="cn-sequence">'+esc(cnSeq(k).slice(s.start-1,s.start+s.size-1))+'</div>':''):'');}

function cnSequenceBlock(k){
 if(k==='g1')return cnGeneViewer({sequence:cnInputSeq(k),suffix:cnSeq(k).slice(cnInputSeq(k).length),probabilities:cnRepeatProbabilities,viewKey:k});
 return cnGeneViewer({sequence:cnSeq(k)});
}
// Output types decide which existing platform card renderer is used.
function cnOutputBlocks(k){

 if(k==='g1')return [{type:'sequence'}];
 return [];
}
function cnBatchRows(run){
 const input=run?.cenoRole==='item'?run.entries:CENO_INPUTS.b1.records;
 return input.map((w,i)=>{const index=CENO_INPUTS.b1.records.findIndex(r=>(r.seq===w.seq)&&(r.name===w.name));return {...CD.metrics.candidate_scores.scores[index>=0?index:i],name:w.name,sequence:w.seq};});
}
let cnBatchResult;
function cnCard(k,run){
 if(k==='v1')return cnScienceCard(k,run)+cnFollowupBar(k);
 const c=CASES[k];
 const cards=k==='b1'?cnBatchResult(run):cnOutputBlocks(k).map(block=>'<section data-output-type="'+block.type+'">'+(block.type==='sequence'?cnSequenceBlock(k):'<h3>'+block.title+'</h3><div class="mini-stats">'+block.stats.map(([label,value])=>'<span>'+label+' <b>'+value+'</b></span>').join('')+'</div><div class="cn-content cn-card-content">'+cnTrack(k)+'</div>')+'</section>').join('');
 return '<div class="cn cn-answer-card"><div class="mini-fig">'+cards+'</div><span class="reply-tool-tag">'+toolIcon('resist')+toolNameMarkup(dnaTool)+'</span></div>'+cnFollowupBar(k);
}
function cnPage(k){const s=cnV(k);S.ask=runState.drafts[sid()]??s.draft??'';return oldChat();}

function cnRespond(k,text){
 const state=cnV(k);let reply;
 if(k==='g1'&&/分数|评分/.test(text)){cnShowScoreComparison(text);return;}
 if(k==='v1')reply=cnScienceFollowup(k,text);
 else if(/两个.*(一样|相同)|重复|seed/i.test(text)&&k==='g1')reply='两次续写都延续了原来的 20 bp 重复单元。不同的随机种子也可能得到相同结果。';
 else if(/候选.*(0?[12]|一|二)/.test(text)&&k==='g2'){state.candidate=/候选.*(02|2|二)/.test(text)?1:0;const g=CD.metrics.short_generation[state.candidate];reply='已选择候选 0'+(state.candidate+1)+'。新增片段为 '+g.sequence+'，新增段评分为 '+cnNum(g.conditional_suffix_logp)+'。';}
 else if(k==='g2'&&/评分|分数|概率/.test(text))reply='将新增 8 个碱基各自的预测概率取自然对数，再求平均，得到新增段评分。';
 else if(/功能|抗菌|抗病|致病|更好/.test(text))reply='仅凭模型评分无法判断生物功能或实验效果。';
 else if(k==='u1'&&/GC|碱基组成|碱基含量/i.test(text))reply='这段 DNA 的 GC 含量为 '+cnReadingNumber(u1stats.gc)+'%。';
 else if(k==='u1'&&/不确定|未确定|未知碱基|(?:^|[^a-z])N(?:$|[^a-z])/i.test(text))reply='N 表示该位置的具体碱基尚未确定。这条序列中有 '+u1stats.uncertain+' 个 N。';
 else if(k==='u1'&&/负|评分|分数|NLL/.test(text))reply='这条 DNA 的整体评分是 '+cnReadingNumber(CD.metrics.numerical_checks.demo840_score)+' nats/base。CENO 根据前文预测下一个碱基，对第 2–'+u1stats.length+' 位实际碱基的预测概率取自然对数，再对 '+CD.profile.length+' 个位置求平均；第 1 位没有前文，不参与评分。\n\n对数概率通常为负。在相同模型和评分设置下，分数越高表示模型对序列的偏好越高。你还可以结合下方 NLL 图查看具体位置的预测差异。';
 else if(k==='g1'&&/位置图|高低|柱高|局部|拖选|范围/.test(text))reply='拖选上方的全序列概览即可查看局部。第 101 位起，每根柱子对应模型在续写时赋给该位置所选碱基的概率。';
 else if(/批量|任务|数据库|保存|下载/.test(text))reply=k==='b1'?'3 条 DNA 合并为 1 个批量任务，已完成 3 条，失败 0 条。可在“批量任务”中查看明细并下载结果。':'结果已保存到“数据库 → 我的数据集 → 任务结果”。';
 else if(/原始|片段|序列/.test(text))reply='原始序列和位置编号见上方的'+(k==='g1'||k==='g2'?'基因续写':'基因序列')+'卡片。';
 else if(/负|评分|分数|NLL/.test(text))reply='这里的整体评分采用平均对数似然。比较分数时需要保持模型和评分方式一致。';
 else reply='当前演示仅支持示例数据和预设追问。';
 CONV[sid()].push({role:'me',text},{role:'ai',text:reply,usedTools:[]});state.draft='';S.ask='';setDraft('');delete state.chatScroll;save();keepNow();render();requestAnimationFrame(()=>document.getElementById('ask')?.focus());
}

function cnShowScoreComparison(text){
 const r=cnRun('g1'),reused=!!r.cenoScoreComparison,m=CD.metrics.repeat_generation;
 r.cenoScoreComparison={full_sequence_score:m.full_score,standalone_suffix_score:m.standalone_suffix_score,conditional_suffix_score:m.conditional_suffix_score_from_generate_probs,source:'archived_actual_scp_response'};
 const doc=JSON.parse(r.artifact.body);doc.results.score_comparison=r.cenoScoreComparison;r.artifact.body=JSON.stringify(doc,null,2);
 const response={role:'ai',text:'三个范围参与评分的位置数分别为 199、100 和 99。',usedTools:reused?[]:['CENO'],cards:[{t:'cenoScoreComparison',runId:r.id}]};
 if(!reused)response.cot={t:'cot',id:uid('ceno-comparison'),cenoProcess:true,cenoVersion:CN_PROCESS_VERSION,case:'g1',open:true,steps:cnScoreComparisonSteps()};
 CONV[sid()].push({role:'me',text},response);setDraft('');S.ask='';save();keepNow();render();
}
BARE.cenoScoreComparison=true;
CARD.cenoScoreComparison=c=>{const m=getRun(c.runId)?.cenoScoreComparison;if(!m)return '';return '<div class="cn cn-answer-card"><div class="mini-fig"><section data-output-type="score-comparison"><h3>三个范围的评分</h3><table class="cn-table"><thead><tr><th>评分范围</th><th>评分位置数</th><th>平均对数似然</th></tr></thead><tbody><tr><td>完整 200 bp 序列</td><td>199</td><td class="num">'+cnNum(m.full_sequence_score)+'</td></tr><tr><td>带前缀的新增 100 bp</td><td>100</td><td class="num">'+cnNum(m.conditional_suffix_score)+'</td></tr><tr><td>新增 100 bp 单独评分</td><td>99</td><td class="num">'+cnNum(m.standalone_suffix_score)+'</td></tr></tbody></table><p class="cn-caption">新增段单独评分时，首位未参与评分。</p></section></div></div>';};

function cnReadout(host,k,p){const d=cnRows(k).find(d=>d.p===p);if(!d)return;cnV(k).selected=p;const box=host.closest('.cn-content')?.querySelector('[data-cn-readout]');if(box)box.innerHTML='<strong>位置 '+p+' · '+d.b+'</strong><span>信息量 '+d.info.toFixed(3)+' bits</span><span>NLL '+d.nll.toFixed(3)+'</span><span>H4 '+d.h.toFixed(3)+'</span>'+d.q.map((q,i)=>'<span>'+Object.keys(CC)[i]+' '+(q*100).toFixed(1)+'%</span>').join('');}
function cnPlot(host,height){const width=Math.max(180,host.clientWidth),svg=d3.select(host).append('svg').attr('viewBox',`0 0 ${width} ${height}`).attr('height',height).attr('role','img');return {svg,width,height};}
function cnLine(svg,rows,x,y,key,color,dash){svg.append('path').datum(rows).attr('d',d3.line().x(d=>x(d.p)).y(d=>y(d[key]))).attr('fill','none').attr('stroke',color).attr('stroke-width',1.5).attr('stroke-dasharray',dash||null);}
if(!customElements.get('ceno-track'))customElements.define('ceno-track',class extends HTMLElement{
 connectedCallback(){this.paint();this.ro=new ResizeObserver(()=>{clearTimeout(this.rt);this.rt=setTimeout(()=>{if(this.isConnected)this.paint()},80)});this.ro.observe(this);}
 disconnectedCallback(){this.ro?.disconnect();clearTimeout(this.rt);}
 paint(){this.innerHTML='';const k=this.getAttribute('case'),state=cnV(k),all=cnRows(k),rows=all.filter(r=>r.p>=state.start&&r.p<state.start+state.size),max=Math.max(.05,...rows.map(r=>r.info))*1.08;const {svg,width}=cnPlot(this,state.entropy?330:252),L=35,R=10,top=15,bottom=170,x=d3.scaleLinear().domain([state.start-.5,state.start+state.size-.5]).range([L,width-R]),y=d3.scaleLinear().domain([0,max]).range([bottom,top]);svg.attr('aria-label','全序列模型信息量轨道，拖动底部选区或滚轮缩放');
  [0,max/2,max].forEach(t=>{svg.append('line').attr('x1',L).attr('x2',width-R).attr('y1',y(t)).attr('y2',y(t)).attr('stroke','#eef1ec');svg.append('text').attr('x',L-8).attr('y',y(t)+3).attr('text-anchor','end').text(t.toFixed(1));});
  const bw=(width-L-R)/state.size*.85;rows.forEach(r=>{let base=0;r.q.forEach((q,i)=>{const h=q*r.info;svg.append('rect').attr('x',x(r.p)-bw/2).attr('y',y(base+h)).attr('width',Math.max(.5,bw)).attr('height',Math.max(0,y(base)-y(base+h))).attr('fill',Object.values(CC)[i]);base+=h;});});
  svg.append('g').attr('transform',`translate(0,${bottom+4})`).call(d3.axisBottom(x).ticks(Math.max(3,Math.floor(width/100))).tickFormat(d3.format('d')).tickSize(3));
  if(k==='g1'&&state.start<=101&&state.start+state.size>101){svg.append('line').attr('x1',x(100.5)).attr('x2',x(100.5)).attr('y1',top).attr('y2',bottom).attr('stroke','#b6c8b9').attr('stroke-dasharray','3 3');svg.append('text').attr('x',x(101)+7).attr('y',12).text('新增片段 →');}
  const baseY=state.entropy?260:194;
  if(state.entropy){const ey=d3.scaleLinear().domain([0,2]).range([246,204]);cnLine(svg,rows,x,ey,'h','#a9bda3');svg.append('text').attr('x',L).attr('y',200).text('四碱基熵 / 0–2 bits');}
  const ox=d3.scaleLinear().domain([.5,CASES[k].length+.5]).range([L,width-R]);
  cnDrawNavigatorRail(svg,L,baseY+3,width-L-R);
  const brush=d3.brushX().extent([[L,baseY-3],[width-R,baseY+20]]).on('end',e=>{if(!e.sourceEvent||!e.selection)return;let a=Math.max(1,Math.round(ox.invert(e.selection[0])+.5)),b=Math.min(CASES[k].length,Math.round(ox.invert(e.selection[1])-.5));if(b-a<9)b=Math.min(CASES[k].length,a+9);state.start=a;state.size=b-a+1;save();render();});const bg=svg.append('g').attr('class','cn-position-brush').call(brush);bg.call(brush.move,[ox(state.start-.5),ox(state.start+state.size-.5)]);
  svg.append('g').attr('transform',`translate(0,${baseY+28})`).call(d3.axisBottom(ox).ticks(Math.max(3,Math.floor(width/120))).tickFormat(d3.format('d')).tickSize(3));
  const marker=svg.append('line').attr('y1',top).attr('y2',bottom).attr('stroke','#a7bca9').attr('stroke-dasharray','3 3').attr('class','cn-hover').attr('visibility','hidden');
  svg.append('rect').attr('x',L).attr('y',top).attr('width',width-L-R).attr('height',bottom-top).attr('fill','transparent').on('pointermove click',e=>{const p=Math.max(2,Math.min(CASES[k].length,Math.round(x.invert(d3.pointer(e,svg.node())[0]))));marker.attr('x1',x(p)).attr('x2',x(p)).attr('visibility','visible');cnReadout(this,k,p);}).on('wheel',e=>{e.preventDefault();const center=x.invert(d3.pointer(e,svg.node())[0]);state.size=Math.max(10,Math.min(CASES[k].length,Math.round(state.size*(e.deltaY>0?1.25:.8))));state.start=Math.max(1,Math.min(CASES[k].length-state.size+1,Math.round(center-state.size/2)));save();render();},{passive:false});
  cnReadout(this,k,Math.max(2,Math.min(state.start+state.size-1,Math.max(state.start,state.selected))));
 }
});

Object.assign(actions,{
 cnOpen,cnHome:()=>{S.useTools=['CENO'];MV_EXPERT='resist';newChat();S.useTools=['CENO'];render();},
 cnTab:id=>{const[k,t]=id.split('/');cnV(k).tab=t;save();render();},
 cnDatabase:k=>{DBT.tab='mine';DBT.section='results';go('data');},
 cnLetters:k=>{cnV(k).letters=!cnV(k).letters;save();render();},
 cnZoom:id=>{const[k,dir]=id.split('/'),s=cnV(k),center=s.start+s.size/2;s.size=Math.max(10,Math.min(CASES[k].length,Math.round(s.size*(dir==='in'?.5:2))));s.start=Math.max(1,Math.min(CASES[k].length-s.size+1,Math.round(center-s.size/2)));save();render();},
 cnToggle:k=>{cnV(k).hidden=!cnV(k).hidden;save();render();},
 cnReveal:k=>{cnV(k).hidden=false;save();render();},
 cnAsk:k=>{const text=document.getElementById('ask')?.value.trim();if(text)cnRespond(k,text);}

});
document.addEventListener('change',e=>{const k=e.target.dataset.cnEntropy||e.target.dataset.cnRange;if(!k)return;const s=cnV(k);if(e.target.dataset.cnEntropy)s.entropy=e.target.checked;else{s.size=+e.target.value;s.start=Math.max(1,Math.min(s.start,CASES[k].length-s.size+1));}save();render();});
document.addEventListener('input',e=>{if(e.target.id==='ask'&&cnKey()&&S.route==='chat'){cnV(cnKey()).draft=e.target.value;save();}});
document.addEventListener('scroll',e=>{if(e.target.classList?.contains('cn-chat-log')&&cnKey())cnV(cnKey()).chatScroll=e.target.scrollTop;},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&cnKey()&&!cnV(cnKey()).hidden){e.preventDefault();cnV(cnKey()).hidden=true;save();render();return;}if(e.target.id==='ask'&&cnKey()&&S.route==='chat'&&e.key==='Enter'){if(e.isComposing||e.keyCode===229){e.stopImmediatePropagation();return;}if(!e.shiftKey){e.preventDefault();e.stopImmediatePropagation();agentSend();}}},true);

const platformStartGuide=startGuide;startGuide=function(){
 const html=platformStartGuide();if(!S.useTools?.includes('CENO'))return html;
 const tpl=document.createElement('template');tpl.innerHTML=html;
 const row=tpl.content.querySelector('.start-prompts > div');
 if(row)row.innerHTML=CN_HOME_CASES.map(key=>'<button type="button" data-rw="cnPrompt" data-id="'+key+'">'+CASES[key].short+' ↗</button>').join('');
 return tpl.innerHTML;
};

actions.cnPrompt=k=>{
 const existing=(document.getElementById('ask')?.value||'').trimEnd(),previous=runState.cenoDraftCases[sid()];
 const isExample=Object.values(CASES).some(c=>c.question===existing||c.previousQuestions?.includes(existing));
 runState.refs[sid()]=(runState.refs[sid()]||[]).filter(r=>!r.cenoInput);
 const ref=cnRegisterInput(k);if(ref)runState.refs[sid()].push(ref);
 runState.cenoDraftCases[sid()]=k;
 setDraft(!existing||isExample?CASES[k].question:existing+'\n'+CASES[k].question);
 chooseSceneTool('resist');save();document.getElementById('ask')?.focus();
};
const cenoOriginalUserBody=userMessageBody;
userMessageBody=m=>{
 if(!m.cenoInputCase)return cenoOriginalUserBody(m);
 const k=m.cenoInputCase,f=CENO_INPUTS[k];
 const files=(f?'<div class="cn-input-file">'+fileBox({k:'ceno-input/'+f.id,name:f.name,label:'用户上传（案例）',note:cnInputNote(f),make:()=>cnFasta(f),dl:'data-rw="cnInputDownload" data-id="'+k+'"'})+'</div>':'');
 return files+'<div class="cn-user-question">'+esc(m.text).replaceAll('ACGTTCAGGTCA','<code>ACGTTCAGGTCA</code>')+'</div>';
};
actions.cnInputDownload=k=>{const f=CENO_INPUTS[k];if(f)downloadDatasetBlob(new Blob([cnFasta(f)],{type:'text/plain;charset=utf-8'}),f.name);};
actions.cnFollowup=id=>{const[k,index]=id.split('/'),q=CN_FOLLOWUPS[k]?.[Number(index)];if(!q)return;if(q.next){setDraft('');actions.cnPrompt(q.next);agentSend();}else{setDraft(q.text);agentSend();}};

const oldChat=V.chat;V.chat=function(){const k=cnKey();return k?cnPage(k):oldChat();};
const oldPreview=outputPreview;outputPreview=function(r,compact){return r?.geneCase?cnCard(r.geneCase,r):oldPreview(r,compact);};
BARE.cenoOpen=true;
CARD.cenoOpen=c=>cnCard(c.key,c.runId?getRun(c.runId):undefined);

const oldAgentSend=agentSend;agentSend=function(){
 const text=(document.querySelector('#ask')?.value||S.ask||'').trim();
 const pending=runState.cenoDraftCases[sid()];
 const geneContext=!!(pending||cnKey()||S.useTools?.includes('CENO'));
 const otherDomain=(!geneContext&&/蛋白|氨基酸/.test(text))||/虚拟细胞|脑机理/.test(text)||S.useTools?.some(t=>t!=='CENO'&&sceneTools.some(x=>x.name===t));
 if(cnKey()&&!pending&&S.route==='chat'&&text&&!otherDomain){cnRespond(cnKey(),text);return;}
 if(S.useTools?.includes('CENO')&&text&&!otherDomain){
  const exact=Object.keys(CASES).find(key=>text.replace(/\s/g,'')===CASES[key].question.replace(/\s/g,''));
  const refs=[...(runState.refs[sid()]||[])];
  const sequences=refs.filter(ref=>!ref.cenoAnnotation).flatMap(ref=>{const body=ref.body||runState.imports?.find(f=>f.id===ref.id)?.body||'';return parseSequenceRecords(body).map(x=>x.seq);});
  const inline=(text.match(/[ACGT]{12,}/g)||[]);
  // Accept natural wording for the same archived attachment. Never replay
  // its score for a different sequence or a batch of uploaded records.
  const onlyTotal=/总分|整体评分|全序列评分|整条.{0,8}(?:打分|评分|分数)/.test(text)&&
   !/批量|变异|替换|续写|生成/.test(text)&&
   !/逐位|概率|柱状|信息量/.test(text.replace(/(?:不用|无需|不要|不看|不需要)[^，。！?？]*/g,''));
  const replayTotal=onlyTotal&&sequences.length===1&&sequences[0]===cnInputSeq('total')&&!inline.length;
  const k=exact||(replayTotal?'total':pending)||(/批量/.test(text)?'b1':/变异|替换/.test(text)?'variant1':/候选|两个.*8|两条.*8/.test(text)?'g2':/续写|生成/.test(text)?'generate1':/逐位|分布|位置/.test(text)?'positions1':/解读|概览|组成|特征/.test(text)?'u1':'score1'),c=CASES[k];
  const matches=c.batch?sequences.length===CENO_INPUTS[k].records.length&&CENO_INPUTS[k].records.every((r,i)=>sequences[i]===r.seq):[...sequences,...inline].includes(cnInputSeq(k));
  if(sequences.some(sequence=>/[^ACGTN]/.test(sequence))){acceptMessage(text);push({role:'ai',text:'序列中含有 A、C、G、T、N 以外的字符，请核对后再提交。',usedTools:[]});save();keepNow();render();return;}
  if(!matches||(k==='total'&&!replayTotal&&(sequences.length!==1||inline.length))){
   acceptMessage(text);push({role:'ai',text:sequences.length||inline.length?'当前演示仅支持案例中的序列，请重新选择案例。':'请上传 FASTA 文件、从数据库引用序列，或直接粘贴 DNA。',usedTools:['CENO']});save();keepNow();render();return;
  }
  if(!replayTotal&&text.replace(/\s/g,'')!==c.question.replace(/\s/g,'')){
   acceptMessage(text);push({role:'ai',text:'当前演示仅支持预设问题，请重新选择案例。',usedTools:['CENO']});save();keepNow();render();return;
  }
  acceptMessage(text);const message=convOf().at(-1);message.text=text;message.cenoInputCase=k;message.cenoInputs=[cnInputManifest(k)];
  delete runState.cenoDraftCases[sid()];S.askFiles=[];
  runState.cenoSessionCases[sid()]=k;MV_DIR[sid()]='resist';
  const source=getRun(cnCaseRunId(k)),id=uid('RUN-CENO');
  const r=record({id,name:c.name,source:c.batch?'批量执行':'对话分析',batch:c.batch?uid('BATCH-CENO'):'',session:sid(),state:'已完成',at:Date.now(),scope:c.id+' · 已验证结果',entries:source.entries.map(e=>({...e}))});
  r.geneCase=k;r.artifact={id,file:'CENO-'+k+'-result.json',body:cnResultBody(k)};r.input=cnInputManifest(k);r.sourceRun=source.id;runState.cenoSessionRuns[sid()]=id;cnSetRunExecution(r);
  const response={role:'ai',text:c.summary,usedTools:cnCaseTools(k),cards:[{t:'cenoOpen',key:k,runId:id}]};cnEnsureProcess(response,k,r);push(response);
  cnV(k).draft='';cnV(k).hidden=true;save();keepNow();render();return;
 }
 return oldAgentSend();
};

const tool=sceneTools.find(t=>t.key==='resist');tool.summary='解读 DNA 序列、比较指定变异、从已有序列续写。';
toolTaxonomy.resist.label='基因序列分析（CENO）';toolDetailContent.resist.overview=tool.summary;
startPrompts.resist=['检查上传的 DNA 序列',CASES.u1.question];moreStartPrompts.resist=['比较三个单点变异',CASES.v1.question];
detailScenarios.resist=CN_CASE_ORDER.map(k=>{const c=CASES[k];return detailScene(c.name,c.evidence[0],c.desc,[researcher(c.question),agentReply(c.summary)]);});
// Move old factory entry points out of recommendations, retaining their full histories and runs.
const oldGeneIds=['example-continuation','example-batch-score','example-completed-fasta'];
if(runState.cenoLegacyArchive&&!runState.cenoLegacyRestored){
 for(const item of runState.cenoLegacyArchive.sessions||[])if(!SESSIONS.some(s=>s.id===item.id))SESSIONS.push(item);
 for(const[id,messages]of Object.entries(runState.cenoLegacyArchive.conversations||{}))CONV[id]||=messages;
 for(const r of runState.cenoLegacyArchive.runs||[])if(!getRun(r.id))runState.runs.push(r);
 runState.cenoLegacyRestored=true;
}
let legacyGroup=chatGroups.find(g=>g.id==='ceno-legacy-examples');
if(!legacyGroup){legacyGroup={id:'ceno-legacy-examples',name:'早期基因演示记录',members:[],folded:true};chatGroups.push(legacyGroup);}
legacyGroup.members=[...new Set([...legacyGroup.members,...oldGeneIds.filter(id=>SESSIONS.some(s=>s.id===id))])];
for(const g of chatGroups)if(g!==legacyGroup)g.members=g.members.filter(id=>!oldGeneIds.includes(id));
// Legacy gene-only actions now lead to reviewed cases. Protein actions are unchanged.
actions.rangeReview=()=>cnOpen('g1');actions.rangeStart=()=>cnOpen('g1');actions.variantSample=()=>cnOpen('v1');
actions.compareSample=()=>formDialog('比较口径',hint('同一版本、同一方法的结果才适合直接比较。当前实测仅提供一组 WIN-A 分数，不展示虚构的第二次评分。'),'查看真实变异比较',()=>cnOpen('v1'));
teachingWindows.forEach((w,i)=>w.score=CD.metrics.candidate_scores.scores[i].score);
/* CENO_EXECUTION_EXTENSION */
/* CENO_PROCESS_EXTENSION */
/* CENO_SCIENCE_VIEWS */
/* CENO_BASIC_CASES */
const retired=new Set(['h1','s1','b2','u2']);
const retiredSessions=SESSIONS.filter(s=>s.example&&retired.has(s.id.replace(/^ceno-/,''))).map(s=>s.id);
for(const id of retiredSessions){const i=SESSIONS.findIndex(s=>s.id===id);if(i>=0)SESSIONS.splice(i,1);delete CONV[id];}
for(const group of chatGroups)group.members=group.members.filter(id=>!retiredSessions.includes(id));
const retiredRuns=runs().filter(r=>retired.has(r.geneCase));
runState.runs=runs().filter(r=>!retired.has(r.geneCase));
for(const[id,item]of Object.entries(runState.collection||{}))if(retiredRuns.some(r=>item.run===r.id||item.sourceRun===r.id))delete runState.collection[id];
for(const[id,k]of Object.entries(runState.cenoSessionCases))if(retired.has(k)){delete runState.cenoSessionCases[id];delete runState.cenoSessionRuns[id];}
for(const k of Object.keys(CASES))cnSeed(k);

for(const r of [...runState.runs||[]]){if(r.geneCase&&CASES[r.geneCase]&&r.artifact&&r.cenoRole!=='item'){r.artifact.body=cnResultBody(r.geneCase);r.input=cnInputManifest(r.geneCase);cnSetRunExecution(r);}}
cnSyncProcesses();

let cg=chatGroups.find(g=>g.name==='基因序列分析');if(!cg){cg={id:'ceno-case-group',name:'基因序列分析',members:[],folded:false};chatGroups.push(cg);}cg.members=[...CN_CASE_ORDER.map(k=>'ceno-'+k),...cg.members.filter(x=>!x.startsWith('ceno-'))];LS.set('chat_groups',chatGroups);
save();keepNow();
const direct=new URLSearchParams(location.search).get('gene')||document.body.dataset.geneEntry;
if(direct==='home')setTimeout(actions.cnHome,0);else if(CASES[direct])setTimeout(()=>cnOpen(direct),0);
}
