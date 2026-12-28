/* Basic research questions first. Extended analyses stay in the same conversation. */
const CN_BASIC_VERSION = 3;
const CN_BASIC_CASES = ['total','score1','variant1','generate1','positions1'];
cnBatchResult=function(run){
 const rows=cnBatchRows(run),single=run?.cenoRole==='item';
 return '<section data-output-type="batch-scores"><h3>'+(single?'序列评分结果':'批量评分汇总')+'</h3><div class="mini-stats"><span>输入 <b>'+rows.length+' 条</b></span><span>完成 <b>'+rows.length+' / '+rows.length+'</b></span><span>模型 <b>'+esc(CD.model)+'</b></span></div><div class="cn-batch-table"><table class="cn-table"><thead><tr><th>序列</th><th>输入</th><th>长度</th><th>评分位置数</th><th>平均对数似然 <small>nats/base</small></th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+esc(r.name)+'</td><td><code>'+esc(r.sequence)+'</code></td><td>'+r.sequence_length+' bp</td><td>'+r.scored_bases+'</td><td>'+cnNum(r.score)+'</td></tr>').join('')+'</tbody></table></div></section>';
};
CN_HOME_CASES.splice(0,CN_HOME_CASES.length,'total','u1','variant1','generate1');
// Archived CENO continuation. The annotated protein belongs to the reference only.
const cnHbb=window.CENO_HBB_REFERENCE;
if(cnHbb?.continuation){
 const {meta,continuation:run}=cnHbb;
 CASES.hbb={name:'续写 HBB 片段并解读',short:'续写与解读',id:meta.ref+':495-594',length:run.full_sequence.length,date:meta.checked,group:CN_GENERATION,tools:['CENO'],
  question:'请把这段 HBB 序列续写 8 个碱基，展示拼接后的序列。和参考转录本相比，新增部分有哪些差异？它参与编码蛋白质吗？',
  summary:'续写后共 108 个碱基。新增的 8 位中，2 位与参考一致，6 位不同。按 HBB 参考转录本的注释，这 8 位都在 3′ 非翻译区，不编码血红蛋白 β 链。',
  desc:'查看续写后的完整片段，逐位对照参考转录本，判断新增部分是否落在编码区。',evidence:['HBB 转录本片段 FASTA · 100 nt','CENO 续写记录 · NCBI RefSeq']};
 CENO_INPUTS.hbb={id:'hbb-nm000518-495-594',name:'HBB_495-594.fasta',record:CASES.hbb.id,sequence:run.prefix,description:'Homo sapiens HBB mRNA fragment'};
 CN_HOME_CASES.push('hbb');
 CN_BASIC_CASES.push('hbb');
 CN_FOLLOWUPS.hbb=[
  {label:'查看 HBB 参考蛋白',text:'那 HBB 参考转录本的哪一段编码蛋白？帮我对照蛋白序列和三维结构查看。'},
  {label:'为什么不编码蛋白？',text:'为什么新增的 8 个碱基不参与编码血红蛋白 β 链？'},
  {label:'6 处不同意味着什么？',text:'续写片段和参考有 6 处不同，能说明什么？'}
 ];
 BARE.hbbProtein=true;
 CARD.hbbProtein=c=>'<div class="cn cn-answer-card"><div class="mini-fig"><section data-output-type="hbb-reference"><ceno-hbb data-id="'+esc(c.runId||sid())+'"></ceno-hbb></section></div></div>'+(cnKey()==='hbb'&&S.route==='chat'?'<div class="cn-followups"><span>继续追问</span><button type="button" data-rw="hbbExplain" data-id="length">为什么结构少了一个氨基酸？</button><button type="button" data-rw="hbbExplain" data-id="function">β 链有什么作用？</button></div>':'');
 actions.hbbExplain=id=>{setDraft(id==='length'?'蛋白序列有 147 个氨基酸，为什么结构里只有 146 个？':'β 链在血红蛋白中有什么作用？');agentSend()};
}
CN_CASE_ORDER.splice(0,CN_CASE_ORDER.length,...CN_HOME_CASES);
const cnU1NllPeak=CD.profile.reduce((highest,row)=>row.nll>highest.nll?row:highest);
Object.assign(CASES.u1,{
 short:'序列解读',name:'解读上传的 DNA 片段',question:'帮我解读文件中的基因序列',
 previousQuestions:['帮我解读','请帮我解读附件 gene_fragment_840bp.fasta，看看这段 DNA 的碱基组成和整体评分。能按位置查看预测结果吗？'],
 summary:'已完成 gene_fragment_840bp.fasta 中这条 '+u1stats.length+' nt DNA 的序列解读。GC 含量为 '+u1stats.gc.toFixed(2)+'%'+(u1stats.uncertain?'（按已确定的 A、C、G、T 计算），另有 '+u1stats.uncertain+' 个 N 表示碱基未确定。':'，未发现用 N 标记的未确定碱基。')+'\n\nCENO 给出的整体评分为 '+cnReadingNumber(CD.metrics.numerical_checks.demo840_score)+' nats/base，采用平均对数似然。参与评分的是第 2–'+u1stats.length+' 位，共 '+CD.profile.length+' 个位置；第 1 位没有前文，不计入本次评分。这个分数描述模型对序列的偏好。\n\n逐位结果中，第 '+cnU1NllPeak.p+' 位 '+CD.sequence[cnU1NllPeak.p-1]+' 的负对数似然（NLL）最高，为 '+cnReadingNumber(cnU1NllPeak.nll)+' nats。它表示模型根据前文给该处原有碱基的概率较低。\n\n点选下方的碱基或柱子，在「逐位负对数似然」中查看四碱基预测概率。切到「逐位信息量」，同一位置会显示总信息量和四个色段的高度，单位为 bits。切换图表或拖选范围都不会改变整体评分。',
 desc:'查看整体评分、逐位负对数似然、逐位信息量和四碱基预测概率。'
});
CN_FOLLOWUPS.u1=[{label:'整体评分怎么理解？',text:'这条 DNA 的整体评分怎么理解？'}];
const cnBasicVariant=CE.result.variants[0];
const cnBasicScore=CD.metrics.candidate_scores.scores[0];
// The archived ceno-score-840 response is independent of the position tracks.
// Its count comes from scored_bases, not the viewport or the number of plot rows.
const cnTotalScore={sequence_index:0,sequence_length:840,scored_bases:839,
 score:CD.metrics.numerical_checks.demo840_score,mean_log_likelihood:CD.metrics.numerical_checks.demo840_score};
CENO_INPUTS.total=CENO_INPUTS.u1;
Object.assign(CASES,{
 total:{name:'只看整条 DNA 的总分',short:'只看总分',id:CENO_INPUTS.total.record,length:cnInputSeq('total').length,date:CASES.u1.date,group:CN_UNDERSTANDING,tools:['CENO'],
  question:'帮我给附件里的 DNA 打个分，只看总分就好。',
  summary:'这条 DNA 的总分是 '+cnReadingNumber(cnTotalScore.score)+' nats/base。第 1 位没有前文，评分从第 2 位开始。',
  desc:'查看整条 DNA 的总分，按位置核对原序列中的碱基。',evidence:[cnInputSeq('total').length+' bp 合成示例 DNA',cnTotalScore.scored_bases+' 个位置参与评分']},
 score1:{name:'查看一条 DNA 的整体评分',short:'单条评分',id:'WIN-A',length:12,date:'2026-12-11',group:CN_UNDERSTANDING,tools:['CENO'],
  question:'请计算这条 DNA 的整体模型评分：ACGTTCAGGTCA。',
  summary:'ACGTTCAGGTCA 共 12 nt，CENO 的整体模型评分为 '+cnReadingNumber(cnBasicScore.score)+' nats/base。此次对第 2–12 位的碱基预测概率取自然对数后求平均，共 11 个位置参与评分；首位没有前文，因此不计分。\n\n在相同模型和评分设置下，分数越高表示模型对序列的偏好越高。这里的负值来自对数概率。下方保留原始序列与评分，便于核对。',
  desc:'一条序列，一个整体评分。',evidence:['12 bp 示例 DNA','整体平均评分']},
 variant1:{name:'比较一个单点替换',short:'变异比较',id:'HBB-ONE-VARIANT',length:444,date:'2026-12-11',group:CN_UNDERSTANDING,tools:['CENO'],
  question:'附件 reference_dna_444nt.fasta 是我的参考 DNA。把第 6 位 G 改成 A 后，整条 DNA 的模型评分有什么变化？',
  summary:'按 reference_dna_444nt.fasta 从第 1 个碱基开始计数，已将第 6 位 G 替换为 A，其余位置保持原样。参考与替换后序列均为 444 nt，使用相同的 CENO 评分设置进行比较。\n\n参考序列评分为 '+cnNum(CE.result.reference_score)+'，替换后为 '+cnNum(cnBasicVariant.variant_score)+' nats/base；按“替换后 − 参考”计算，分差为 '+cnSign(cnBasicVariant.delta_score)+'。因此，这次 G6A 替换使整条序列的模型评分降低，表示模型对替换后序列的偏好较低。\n\n下方双行序列已标出唯一的替换位置，可以对照原序列查看；若继续比较其他替换，各方案都会独立作用于同一条原始参考。',
  desc:'对照原始序列，只比较一处替换。',evidence:['444 bp 参考 DNA','第 6 位 G→A']},
 generate1:{name:'从已有 DNA 续写一段序列',short:'序列续写',id:'CENO-SINGLE-GENERATION',length:20,date:'2026-12-11',group:CN_GENERATION,tools:['CENO'],
  question:'请以 ACGTTCAGGTCA 为开头，继续生成 8 个碱基，并标出新增部分。',
  summary:'已按要求保留 ACGTTCAGGTCA 作为前缀，并续写 8 个碱基：'+CD.short[0].sequence+'。拼接后的完整序列为 ACGTTCAGGTCA'+CD.short[0].sequence+'，共 20 nt。\n\n第 1–12 位来自原始输入，第 13–20 位为 CENO 新增。下方分别标出两部分，并可逐位查看新增碱基的预测概率。这个结果是一条模型生成候选；你可以继续用同一前缀生成另一个候选，再对照它们的序列差异。',
  desc:'一次续写，查看新增片段和完整序列。',evidence:['12 bp 前缀','新增 8 bp']},
 positions1:{name:'查看 DNA 的逐位模型分布',short:'逐位分布',id:'GENE_DEMO_01',length:CD.sequence.length,date:'2026-12-11',group:CN_UNDERSTANDING,tools:['CENO'],
  question:'请分析附件 gene_fragment_840bp.fasta，按位置展示模型对 A、C、G、T 的预测分布，让我能放大局部并查看具体位置。',
  summary:'已为 gene_fragment_840bp.fasta 中的 840 nt DNA 整理逐位预测结果，覆盖第 2–840 位，共 839 个位置。第 1 位没有前文，因此显示为未评分，不以 0 代替。\n\n在「逐位负对数似然」中点选柱子，下方显示该位置 A、C、G、T 的预测概率。柱子越高，模型给原序列碱基的概率越低。\n\n切换到「逐位信息量」会保留选中位置。彩色柱越高，预测越集中。下方显示该位置的总信息量和四个色段各自的高度，单位为 bits。拖选或定位只改变显示范围。',
  desc:'按位置查看负对数似然、四碱基预测概率及信息量。',evidence:['840 bp 示例 DNA','839 个逐位结果']}
});
CENO_INPUTS.variant1={...CENO_INPUTS.v1};
CENO_INPUTS.positions1={...CENO_INPUTS.u1};
Object.assign(CN_FOLLOWUPS,{
 total:[{label:'总分怎么算？',text:'这个总分是怎么算出来的？'}],
 score1:[{label:'分数怎么理解？',text:'这个整体评分应该怎么理解？'}],
 variant1:[{label:'分差正负是什么意思？',text:'这个变异分差的正负是什么意思？'},{label:'再比较另外两个替换',next:'v1'}],
 generate1:[{label:'再生成一个候选',next:'g2'},{label:'换一条长序列续写',next:'g1'}],
 positions1:[{label:'图中高低是什么意思？',text:'位置图的高低分别表示什么？'}]
});
CASES.g2.question='沿用 ACGTTCAGGTCA 这个前缀和新增 8 bp 的要求，再生成一个候选，并与前一个结果放在一起比较。';
CASES.g2.summary='沿用同一个 12 nt 前缀后，两次续写分别新增 '+CD.short[0].sequence+' 和 '+CD.short[1].sequence+'。两条完整序列均为 20 nt，前 12 位相同，差异位于第 13–20 位的新增部分。\n\n下方将两条候选的新增序列、GC 含量和新增段评分放在一起，并保留各自的完整拼接序列。新增段评分描述在相同前缀条件下模型对该续写的偏好；GC 含量描述碱基组成。';
CASES.v1.question='沿用 reference_dna_444nt.fasta，再分别比较第 5 位 T→C 和第 19 位 G→T，并与前面的第 6 位 G→A 放在一起。每个替换都独立作用于原序列。';
CASES.v1.summary='已沿用 444 nt 原始参考，将第 5 位 T→C、第 19 位 G→T 与此前的第 6 位 G→A 放在同一口径下比较。每个方案只改动原始参考的一处，不把三个替换叠加。\n\n相对参考的整体评分变化分别为：'+CE.result.variants.map(v=>v.ref+v.position+v.alt+' '+cnSign(v.delta_score)).join('；')+' nats/base。分差按“替换后 − 参考”计算，正值表示模型偏好升高，负值表示降低。\n\n下方可切换替换方案，查看对应的双行序列对照和评分。';

const cnExistingSeq=cnSeq;
cnSeq=k=>k==='hbb'?cnHbb.continuation.full_sequence:k==='generate1'?'ACGTTCAGGTCA'+CD.short[0].sequence:k==='positions1'?CD.sequence:cnExistingSeq(k);
const cnExistingResultBody=cnResultBody;
cnResultBody=function(k){
 if(k==='hbb')return JSON.stringify({metadata:{schema:'hbb.continuation.v1',case:k,mode:'archived_actual_scp_response',verified_at:cnHbb.meta.checked,ref_check:cnHbb.meta.tool},input:cnInputManifest(k),results:cnHbb.continuation,reference_only:cnHbb.meta},null,2);
 if(!CN_BASIC_CASES.includes(k))return cnExistingResultBody(k);
 const input=cnInputManifest(k),metadata={schema:'ceno.basic.result.v1',case:k,...cnScienceMetadata(k)};
 let results;
 if(k==='total')results={model:CD.model,model_family:'CENO',reduce_method:'mean',average_reverse_complement:false,prepend_bos:false,score_definition:'causal_next_token_log_likelihood',score_units:'natural_log_per_predicted_base',scores:[cnTotalScore]};
 if(k==='score1')results={model:CD.model,reduce_method:'mean',average_reverse_complement:false,prepend_bos:false,scores:[{...cnBasicScore,record_id:input.record_id}]};
 if(k==='variant1')results={...CE.result,reference_sequence:CE.reference_sequence,variants:[{...cnBasicVariant}]};
 if(k==='generate1'){
  const g=CD.short[0];results={prefix:input.sequence,sequence:g.sequence,full_sequence:input.sequence+g.sequence,generated_tokens:g.generated_tokens,sampled_probs:g.sampled_probs,sampled_probs_definition:g.sampled_probs_definition,request:{enable_sampled_probs:true,num_tokens:8,random_seed:42,temperature:.7,top_k:3,top_p:0},attempt_count:1,unique_count:1};
 }
 if(k==='positions1')results={sequence:CD.sequence,position_tracks:CD.profile,scored_bases:CD.profile.length};
 return JSON.stringify({metadata,input,results},null,2);
};

const cnExistingCard=cnCard;
const cnBasicShell=(body,k)=>'<div class="cn cn-answer-card"><div class="mini-fig">'+body+'</div><span class="reply-tool-tag">'+toolIcon('resist')+toolNameMarkup(dnaTool)+'</span></div>'+cnFollowupBar(k);
const cnPositionChart=()=>'<ceno-basic-position class="cn-chart" data-output-type="position-probability" aria-label="逐位分析"></ceno-basic-position>';
function cnTotalCard(k){
 const sequence=cnInputSeq(k);
 return '<section class="cn-total-only" data-output-type="single-score">'+
  '<div class="cn-reading-score"><span>全序列总分</span><strong>'+cnReadingNumber(cnTotalScore.score)+'</strong>'+
  '<small>平均对数似然 · nats/base</small><small class="cn-scored-count">'+cnTotalScore.scored_bases+' 个位置参与评分</small></div>'+
  cnGeneViewer({sequence,viewKey:k})+'</section>';
}
function cnOverview(){
 const score=CD.metrics.numerical_checks.demo840_score;
 const note=u1stats.uncertain?'<p class="cn-explanation">有 '+u1stats.uncertain+' 个位置用 N 标记，具体碱基未确定。</p>':'';
 return '<section data-output-type="sequence-overview"><div class="cn-reading-title"><h3>序列解读</h3></div>'+
  '<div class="cn-reading-score"><span>全序列评分</span><strong>'+cnReadingNumber(score)+'</strong><small>平均对数似然 · nats/base</small></div>'+note+
  cnPositionChart()+'</section>';
}
function cnContinuation(index,multi=false){
 const candidate=CD.short[index];
 return cnGeneViewer({sequence:cnInputSeq('generate1'),suffix:candidate.sequence,probabilities:candidate.sampled_probs,choice:multi?index:null,viewKey:multi?'g2':'generate1'});
}
function cnCandidateComparison(){
 const rows=CD.metrics.short_generation,i=cnV('g2').candidate;
 return '<section data-output-type="candidate-sequence">'+cnContinuation(i,true)+'</section>'+
  '<section data-output-type="candidates"><h3>续写候选比较</h3><table class="cn-table cn-candidates"><thead><tr><th>候选</th><th>新增片段</th><th>GC 含量</th><th>新增段评分</th></tr></thead><tbody>'+
  rows.map((g,j)=>'<tr><td>0'+(j+1)+'</td><td><code>'+esc(g.sequence)+'</code></td><td>'+g.gc_percent+'%</td><td class="num">'+cnNum(g.conditional_suffix_logp)+'</td></tr>').join('')+
  '</tbody></table></section>';
}
cnCard=function(k,run){
 if(k==='total')return cnBasicShell(cnTotalCard(k),k);
 if(k==='hbb')return cnBasicShell('<section data-output-type="hbb-continuation"><hbb-continuation data-id="'+esc(run?.id||sid())+'"></hbb-continuation></section>',k);
 if(k==='u1')return cnBasicShell(cnOverview(),k);
 if(k==='score1')return cnBasicShell('<section data-output-type="sequence">'+cnGeneViewer({sequence:cnInputSeq(k)})+'</section><section data-output-type="single-score"><h3>整体模型评分</h3><div class="cn-basic-score"><strong>'+cnReadingNumber(cnBasicScore.score)+'</strong><span>平均对数似然 · nats/base</span></div><div class="mini-stats"><span>序列长度 <b>12 bp</b></span><span>评分位置 <b>11 个</b></span></div></section>',k);
 if(k==='generate1')return cnBasicShell('<section data-output-type="single-generation">'+cnContinuation(0)+'</section>',k);
 if(k==='g2')return cnBasicShell(cnCandidateComparison(),k);
 if(k==='variant1')return cnBasicShell(cnVariantContent(k),k);
 if(k==='positions1')return cnBasicShell('<section data-output-type="sequence-overview"><h3>逐位分析</h3>'+cnPositionChart()+'</section>',k);
 return cnExistingCard(k,run);
};

// Only format at the display boundary. All computations keep the archived values.
function cnReadingNumber(value){
 return Number.isFinite(value)?value.toFixed(4):'—';
}
function cnReadingPercent(value){
 return Number.isFinite(value)?cnReadingNumber(100*value)+'%':'—';
}
// The replay stores conditional A/C/G/T proportions and their combined mass.
function cnReadingProbabilities(row){
 return row.q.map(share=>share*row.mass);
}
function cnObservedProbability(row){
 const i='ACGT'.indexOf(row.b);
 return i>=0?cnReadingProbabilities(row)[i]:Math.exp(-row.nll);
}
// One palette for the sequence strip, both plots, legends and probability bars.
const cnBaseColors={A:'#a9bd8a',C:'#86b6ba',G:'#d8bd83',T:'#cf9b9b'};
const cnBaseInks={A:'#546a36',C:'#396d72',G:'#806831',T:'#855154'};
function cnBaseProbabilities(row,bases){
 const probabilities=cnReadingProbabilities(row);
 return probabilities.map((prob,i)=>{
  const b=bases[i];
  return '<div data-base="'+b+'" data-probability="'+prob+'" style="--base-color:'+cnBaseColors[b]+';--base-ink:'+cnBaseInks[b]+'">'+
   '<span>'+b+'</span><b>'+cnReadingPercent(prob)+'</b>'+
   '<i><em style="width:'+(100*prob)+'%"></em></i></div>';
 }).join('');
}
// The detail and the SVG must use the same unrounded segment heights.
function cnSegmentBits(row,i){
 return row.q[i]*row.info;
}
function cnPositionDetail(row,bases,title,logo){
 if(!row)return '<div class="cn-position-detail-title">'+title+'<span>首位没有前文，未参与评分。</span></div>';
 const metric=logo?'总信息量 <b>'+cnReadingNumber(row.info)+' bits</b>':'负对数似然 <b>'+cnReadingNumber(row.nll)+' nats</b>';
 const heading='<div class="cn-position-detail-title">'+title+'<span>'+metric+'</span></div>';
 if(!logo)return heading+'<div class="cn-detail-label">四碱基预测概率</div>'+
  '<div class="cn-base-probabilities">'+cnBaseProbabilities(row,bases)+'</div>';
 const segments=bases.map((b,i)=>{
  const bits=cnSegmentBits(row,i);
  const number=bits>0&&bits<.0001?bits.toFixed(6):cnReadingNumber(bits);
  return '<div data-base="'+b+'" data-bits="'+bits+'" style="--base-color:'+cnBaseColors[b]+';--base-ink:'+cnBaseInks[b]+'" title="'+b+' 色段 '+bits.toFixed(8)+' bits">'+
   '<span>'+b+'</span><b>'+number+'</b></div>';
 }).join('');
 return heading+'<div class="cn-detail-label">各碱基对柱高的贡献（bits）</div>'+
  '<div class="cn-base-information">'+segments+'</div>';
}
// Only display the archived four-base shares and information values in the replay.
function cnReadingModes(logo,bases){
 const option=(id,text)=>'<button type="button" data-cn-mode="'+id+'" aria-pressed="'+(logo===(id==='logo'))+'">'+text+'</button>';
 const switches='<div class="cn-reading-modes" role="group" aria-label="逐位图表">'+option('nll','逐位负对数似然')+option('logo','逐位信息量')+'</div>';
 const legend='<div class="cn-logo-key" aria-label="四碱基图例">'+bases.map(b=>'<span style="--ink:'+cnBaseInks[b]+';--swatch:'+cnBaseColors[b]+'">'+b+'</span>').join('')+'</div>';
 return '<div class="cn-reading-graph-title cn-reading-tools">'+switches+legend+'<span class="cn-chart-reading" aria-live="polite"></span></div>';
}
function cnDrawLogoStack(svg,r,bases,cx,y,step){
 const width=step<5?step:Math.min(28,step*.76),left=cx-width/2;
 const stack=svg.append('g').attr('class','cn-logo-stack').attr('data-position',r.p).attr('data-value',r.info);
 // Use the same base order as the legend.
 let cursor=0;
 for(const [i,b] of bases.entries()){
  const h=cnSegmentBits(r,i),low=y(cursor);
  cursor+=h;
  const high=y(cursor),height=Math.max(0,low-high);
  stack.append('rect').attr('fill',cnBaseColors[b]).attr('data-base',b).attr('data-bits',h)
   .attr('x',left).attr('y',high).attr('width',width).attr('height',height);
 }
}
if(!customElements.get('ceno-basic-position'))customElements.define('ceno-basic-position',class extends HTMLElement{
 connectedCallback(){
  this.paint();
  this.ro=new ResizeObserver(()=>{
   if(this.lastWidth===this.clientWidth)return;
   clearTimeout(this.rt);this.rt=setTimeout(()=>{if(this.isConnected)this.paint();},90);
  });
  this.ro.observe(this);
 }
 disconnectedCallback(){this.ro?.disconnect();clearTimeout(this.rt);}
 paint(){
  this.lastWidth=this.clientWidth;
  const state=cnV('positions1'),sequence=CD.sequence,length=sequence.length,all=CD.profile,bases=Object.keys(cnBaseColors);
  if(!length){this.textContent='暂无序列';return;}
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  if(state.windowLength!==length||!state.linkedRange){
   state.windowLength=length;state.linkedRange=true;state.size=Math.min(20,length);
   state.selected=clamp(state.selected||2,1,length);state.start=state.selected-Math.floor(state.size/2);
  }
  const size=state.size=clamp(state.size||20,Math.min(2,length),length);
  const start=state.start=clamp(state.start,1,length-size+1),end=start+size-1;
  state.selected=clamp(state.selected||start,start,end);
  const rows=all.filter(r=>r.p>=start&&r.p<=end);
  const positions=Array.from({length:size},(_,i)=>start+i);
  const logo=state.readingMode==='logo';
  const value=logo?r=>r.info:r=>r.nll;
  const unit=logo?'bits':'nats',axisLabel=logo?'逐位信息量（bits）':'逐位负对数似然（nats）';
  this.dataset.readingMode=logo?'logo':'nll';
  const refresh=(from,n,p,focus)=>{
   state.size=clamp(n,Math.min(2,length),length);state.start=clamp(from,1,length-state.size+1);
   state.selected=clamp(p,state.start,state.start+state.size-1);this.paint();save();
   if(focus)this.querySelector(focus)?.focus({preventScroll:true});
  };
  this.innerHTML=cnRangeHeader({length,start,size,selected:state.selected,title:'<span class="cn-position-title">基因序列</span>',label:'逐位图'})+
    cnReadingModes(logo,bases)+
    '<div class="cn-linked-scroll" role="group" aria-label="原序列位置与'+axisLabel+'">'+
      '<div class="cn-aligned-tracks">'+
        '<ceno-gene-viewer linked mode="plain"><div class="cn-linked-ruler"><span class="cn-side">位置</span><div class="cn-col-labels"></div></div>'+
        '<div class="cn-linked-seq"><h3 class="cn-side">原序列</h3><div class="cn-linked-bases"></div></div></ceno-gene-viewer>'+
        '<div class="cn-linked-plot"><div class="cn-side cn-y-axis"><small>'+unit+'</small></div><div class="cn-chart-main"></div></div>'+

      '</div></div>'+
    '<div class="cn-position-detail" aria-live="polite" aria-atomic="true"></div>';
  const get=selector=>this.querySelector(selector);
  get('.cn-reading-modes').onclick=e=>{
   const mode=e.target.closest('[data-cn-mode]')?.dataset.cnMode;
   if(!mode||mode===this.dataset.readingMode)return;
   state.readingMode=mode;
   this.paint();save();
   get('[data-cn-mode="'+mode+'"]').focus({preventScroll:true});
  };
  const {w,step,x,field,reveal}=cnMountRange(this,{sequence,state,refresh,fitRange:true});
  const track=get('.cn-linked-bases'),plot=get('.cn-chart-main'),dense=step<12;
  this.classList.toggle('cn-dense-range',dense);
  let stripCursor;
  if(dense){
   // Keep exact source coordinates even if multiple bases share a screen pixel.
   const strip=d3.select(track).attr('role','slider').attr('tabindex',0).attr('aria-label','原序列位置')
    .attr('aria-valuemin',start).attr('aria-valuemax',end)
    .append('svg').attr('viewBox','0 0 '+w+' 24').attr('height',24).attr('aria-hidden','true');
   strip.selectAll('rect').data(positions).join('rect')
    .attr('x',p=>x(p-.5)).attr('width',step).attr('y',2).attr('height',20)
    .attr('fill',p=>cnBaseColors[sequence[p-1]]).attr('data-pos',p=>p);
   stripCursor=strip.append('line').attr('y1',0).attr('y2',24).attr('stroke','#1e3f77').attr('stroke-width',2);
  }else{
   track.innerHTML=positions.map(p=>'<button type="button" tabindex="-1" class="cn-seq-track-base" data-pos="'+p+'" aria-label="第 '+p+' 位 '+esc(sequence[p-1])+'">'+esc(sequence[p-1])+'</button>').join('');
  }
  const height=dense?174:142,top=22,bottom=height-10;
  const svg=d3.select(get('.cn-chart-main')).append('svg').attr('viewBox','0 0 '+w+' '+height).attr('height',height).attr('role','img').attr('aria-label',axisLabel).attr('focusable','false');
  // NLL retains a fixed scale. The information scale uses all positions in the selection.
  const ceiling=logo?Math.max(.001,d3.max(rows,value)||0):Math.max(.05,d3.max(all,value)||0);
  const y=d3.scaleLinear().domain([0,ceiling]).nice(logo?5:3).range([bottom,top]);
  const labels=get('.cn-y-axis');
  y.ticks(logo?5:3).forEach(t=>{
   svg.append('line').attr('x1',0).attr('x2',w).attr('y1',y(t)).attr('y2',y(t)).attr('stroke','#e7edf6');
   const l=document.createElement('span');l.style.top=y(t)+'px';l.textContent=String(t);labels.append(l);
  });
  const band=svg.append('rect').attr('width',step).attr('height',bottom).attr('fill',logo?'#f1f5fc':'#ebf1fc');
  const barWidth=step<4?step:Math.min(26,step*(dense ? .76 : .55));
  if(start===1&&!dense)svg.append('text').attr('class','cn-missing-value').attr('x',x(1)).attr('y',bottom-6).attr('text-anchor','middle').text('—');
  for(const r of rows){
   if(logo){cnDrawLogoStack(svg,r,bases,x(r.p),y,step);continue}
   const v=value(r),barHeight=bottom-y(v),base=sequence[r.p-1];
   svg.append('rect').attr('class','cn-info-segment').attr('data-position',r.p).attr('data-value',v)
    .attr('x',x(r.p)-barWidth/2).attr('y',y(v)).attr('width',barWidth).attr('height',Math.max(0,barHeight))
    .attr('rx',dense?0:Math.min(2,barHeight/3)).attr('data-base',base).attr('fill',cnBaseColors[base]);
  }
  const marker=svg.append('line').attr('y1',0).attr('y2',height).attr('stroke','#809ec6').attr('stroke-dasharray','3 3');
  const dot=svg.append('circle').attr('r',4).attr('stroke','#fff').attr('stroke-width',1.3).attr('fill','#365995');
  const detail=get('.cn-position-detail'),reading=get('.cn-chart-reading');
  const columns=track.children;
  let active;
  const highlight=(index,on)=>{
   if(dense||index===undefined)return;
   columns[index].classList.toggle('is-pin',on);
   columns[index].tabIndex=on?0:-1;
   columns[index].setAttribute('aria-pressed',String(on));
  };
  const choose=(p,initial=false)=>{
   p=clamp(p,start,end);
   const r=all[p-2],observed=sequence[p-1];
   highlight(active,false);active=p-start;state.selected=p;
   field.value=p;highlight(active,true);
   if(dense){
    stripCursor.attr('x1',x(p)).attr('x2',x(p));
    track.setAttribute('aria-valuenow',p);
    track.setAttribute('aria-valuetext','第 '+p+' 位 '+observed+'，'+(r?cnReadingNumber(value(r))+' '+unit:'未评分'));
   }
   marker.attr('x1',x(p)).attr('x2',x(p)).attr('y2',r?y(value(r)):bottom-15);
   band.attr('x',x(p)-step/2);
   dot.attr('visibility',r&&!logo?'visible':'hidden');if(r&&!logo)dot.attr('cx',x(p)).attr('cy',y(value(r)));
   detail.dataset.position=reading.dataset.position=p;
   reading.innerHTML='<span>第 '+p+' 位'+(logo?' · 信息量':'')+'</span><b>'+(r?cnReadingNumber(value(r))+' '+unit:'未评分')+'</b>';
   const title='<strong>第 '+p+' 位 <span>原序列 '+esc(observed)+'</span></strong>';
   detail.innerHTML=cnPositionDetail(r,bases,title,logo);
   reveal(p);
   if(!initial)save();
  };
  const focusPosition=()=> (dense?track:columns[active]).focus({preventScroll:true});
  const pick=e=>{
   const rect=e.currentTarget.getBoundingClientRect();
   choose(start+Math.floor((e.clientX-rect.left)*size/rect.width));
   focusPosition();
  };
  plot.onclick=pick;
  track.onclick=dense?pick:e=>{const el=e.target.closest('[data-pos]');if(el)choose(Number(el.dataset.pos));};
  track.onkeydown=e=>{
   const next={ArrowLeft:state.selected-1,ArrowRight:state.selected+1,Home:start,End:end}[e.key];
   if(next===undefined)return;
   e.preventDefault();e.stopPropagation();
   choose(next);
   focusPosition();
  };
  choose(state.selected,true);
 }
});

const cnExistingRespond=cnRespond;
cnRespond=function(k,text){
 if(k==='hbb'){
  const showProtein=/三维|查看.*参考蛋白|蛋白序列|结构图/.test(text)&&!/146|少了|少一|起始|甲硫|编号/.test(text);
  const reply=showProtein?
   '下面单独展示人类 HBB 的参考蛋白。它来自完整参考转录本的第 51–494 位，和本次续写区域没有重叠。点击氨基酸可对照原始密码子和 4HHB 实验结构。':
   /146|少了|少一|起始|甲硫|编号/.test(text)?
   '翻译产物的第 1 位是起始甲硫氨酸，成熟时已被移除。UniProt P68871 的第 2–147 位对应 4HHB 中 B、D 两条 β 链各自的第 1–146 位。选中序列开头的 M，可以看到它没有对应的结构坐标。':
   /不同|差异|准确|一致|命中/.test(text)?
   '按相同位置对照，只有第 598 和 601 位与参考相同。这些差异都位于本次续写的 8 nt 新增段。':
   /不参与|不编码|续写|新增|非翻译|为什么不/.test(text)?
   '参考转录本的编码区在第 494 位结束。输入取自第 495–594 位，续写的 8 位对应第 595–602 位，全部落在 3′ 非翻译区。这个对照能说明位置关系，无法据此推断其他生物学功能。':
   /作用|功能|四聚体|氧气|血红素/.test(text)?
   'β 链与 α 链各两条，共同组成成人血红蛋白。每条链都带有血红素，参与氧气运输。切到「四聚体」可查看四条链的位置。4HHB 记录的是脱氧状态，图中棕色部分是血红素。':
   /编码区|怎么确定|翻译|终止|依据|来源|444|147/.test(text)?
   'NCBI RefSeq 的 NM_000518.5 记录把第 51–494 位标注为编码区。最后 3 个碱基是终止密码子，其余 441 个碱基对应 147 个氨基酸。用 Biopython 复核后，翻译结果与 NP_000509.1、UniProt P68871 逐位一致。':
   '本例可对照续写结果与 HBB 原始记录，也可以追问编码区的位置或查看参考蛋白。';
  const answer={role:'ai',text:reply,usedTools:[]};
  if(showProtein)answer.cards=[{t:'hbbProtein',runId:cnRun(k)?.id||sid()}];
  CONV[sid()].push({role:'me',text},answer);cnV(k).draft='';S.ask='';setDraft('');save();keepNow();render();
  const session=sid();
  requestAnimationFrame(()=>{
   if(sid()!==session||S.route!=='chat')return;
   const view=document.getElementById('view'),card=Array.from(view.querySelectorAll('[data-output-type="hbb-reference"]')).at(-1);
   if(!showProtein||!card)return scrollEnd();
   view.scrollTop+=card.getBoundingClientRect().top-view.getBoundingClientRect().top-(innerHeight<640?12:96);
  });
  return;
 }
 if((k==='generate1'||k==='g2'||k==='g1')&&/概率/.test(text)&&!/评分|分数/.test(text)){
  const requested=text.match(/候选\s*0?([12])/);
  const index=k==='g2'?(requested?Number(requested[1])-1:cnV(k).candidate):0;
  const offset=cnInputSeq(k).length;
  const candidate=k==='g1'?{sequence:cnSeq(k).slice(offset),sampled_probs:cnRepeatProbabilities}:CD.short[index];
  const asked=text.match(/第\s*(\d+)\s*位/);
  const position=asked?Number(asked[1]):(cnV(k).extensionPosition||offset+1);
  const i=position-offset-1,prob=candidate.sampled_probs?.[i];
  const label=k==='g2'?'候选 0'+(index+1)+' 的':'';
  const message=position<1||position>offset+candidate.sequence.length?'请输入 1 到 '+(offset+candidate.sequence.length)+' 之间的位置。':
   position<=offset?'第 '+position+' 位属于原始前缀，没有续写概率。':
   Number.isFinite(prob)?label+'第 '+position+' 位是 '+candidate.sequence[i]+'，预测概率为 '+(prob*100).toFixed(1)+'%。':'这一位没有返回预测概率。';
  const response={role:'ai',text:message,usedTools:[]};
  CONV[sid()].push({role:'me',text},response);
  cnV(k).draft='';S.ask='';setDraft('');save();keepNow();render();return;
 }
 if((k==='u1'||k==='positions1')&&/负对数似然|NLL/i.test(text)){
  const p=cnV('positions1').selected,r=CD.profile[p-2];
  const reply=r?'第 '+p+' 位原序列碱基的预测概率为 '+cnReadingPercent(cnObservedProbability(r))+'，取自然对数后再取相反数，得到 NLL '+cnReadingNumber(r.nll)+' nats。':'第 1 位未参与评分，没有对应的 NLL。';
  CONV[sid()].push({role:'me',text},{role:'ai',text:reply,usedTools:[]});cnV(k).draft='';setDraft('');S.ask='';save();keepNow();render();return;
 }
  if((k==='u1'||k==='positions1')&&(/logo|信息量|色带/i.test(text)||(cnV('positions1').readingMode==='logo'&&/逐位|按位置|位置图|概率|四碱基|偏好|柱子|柱高|高低|曲线/.test(text)))){
   const p=cnV('positions1').selected,r=CD.profile[p-2];
   const reply=(r?'第 '+p+' 位的总信息量为 '+cnReadingNumber(r.info)+' bits。':'第 1 位没有前文，未参与评分。')+
    '彩色柱越高，模型的预测越集中。「逐位信息量」下方显示 A、C、G、T 四个色段各自的高度，单位为 bits。四段相加得到该位置的总信息量。要看预测概率，请切回「逐位负对数似然」。';
   CONV[sid()].push({role:'me',text},{role:'ai',text:reply,usedTools:[]});cnV(k).draft='';setDraft('');S.ask='';save();keepNow();render();return;
  }
  if(k==='u1'&&/逐位|按位置|位置图|碱基概率|四碱基|偏好|柱子|柱高|高低|最高概率/.test(text)){
  const reply='柱子越高，模型给原序列中该碱基的预测概率越低。点选上方原序列中的碱基，可以查看对应位置的四项预测概率。';
  CONV[sid()].push({role:'me',text},{role:'ai',text:reply,usedTools:[]});cnV(k).draft='';setDraft('');S.ask='';save();keepNow();render();return;
 }
 if(!CN_BASIC_CASES.includes(k))return cnExistingRespond(k,text);
 let reply;
 if(k==='total'){
  const sequence=cnInputSeq(k),pos=text.match(/第\s*(\d+)\s*(?:个碱基|位)/);
  if(pos&&!/概率|得分|打分|评分/.test(text)){
   const p=Number(pos[1]);
   reply=p>=1&&p<=sequence.length?'原序列第 '+p+' 位是 '+sequence[p-1]+'。':'请输入 1 到 '+sequence.length+' 之间的位置。';
  }else if(/概率|柱状|逐位|信息量|位置图/.test(text))reply='本次只计算了整条序列的总分。查看器里的字母来自原始文件。要查看各位置的预测结果，可以打开「解读上传的 DNA 片段」。';
  else if(/总分|分数|评分|得分|高低|理解|负|怎么.*算/.test(text))reply='CENO 根据前面的碱基预测下一位，取实际碱基对应概率的自然对数，再对 '+cnTotalScore.scored_bases+' 个参与评分的位置求平均，得到 '+cnReadingNumber(cnTotalScore.score)+' nats/base。';
  else return cnExistingRespond(k,text);
 }
 else if(k==='score1'&&/分数|评分|高低|理解|负/.test(text))reply='这条 12 nt DNA 有 11 个位置参与评分。CENO 根据前文预测各位置的碱基，把原序列中实际碱基的预测概率取自然对数，再求平均，得到 '+cnReadingNumber(cnBasicScore.score)+' nats/base。\n\n概率取对数通常为负。比较序列时，需要使用相同模型和评分设置；分数越高表示模型偏好越高。';
 else if(k==='variant1'&&/分差|正负|高低|评分|理解/.test(text))reply='本次分差按“替换后整条 DNA 的评分 − 参考评分”计算，即 '+cnNum(cnBasicVariant.variant_score)+' −（'+cnNum(CE.result.reference_score)+'）= '+cnSign(cnBasicVariant.delta_score)+' nats/base。结果为负，说明 G6A 替换后，模型对整条 444 nt 序列的偏好降低。\n\n正分差表示同一评分口径下的模型偏好升高，负分差表示降低。';
 else if(k==='positions1'&&/曲线|概率|高低|位置|理解/.test(text))reply='柱高表示原序列碱基的负对数似然。柱子越高，模型给这个碱基的预测概率越低。';
 else reply='当前演示仅支持示例数据和预设追问。';
 CONV[sid()].push({role:'me',text},{role:'ai',text:reply,usedTools:[]});cnV(k).draft='';setDraft('');S.ask='';save();keepNow();render();
};
// Previously saved probability-only turns still render in older conversations.
BARE.cenoBasicGenerationProbability=true;
CARD.cenoBasicGenerationProbability=card=>{
 const index=card.index??0,candidate=CD.short[index],probabilities=candidate?.sampled_probs;
 if(!Array.isArray(probabilities)||probabilities.length!==candidate.sequence.length||!probabilities.every(p=>Number.isFinite(p)&&p>=0&&p<=1))return '<p class="cn-explanation">暂无逐位概率数据。</p>';
 const offset=cnInputSeq('generate1').length;
 const title='新增碱基的预测概率'+(card.multi?' · 候选 0'+(index+1):'');
 return '<div class="cn cn-answer-card"><div class="mini-fig"><section class="cn-suffix-probs" data-output-type="generation-probability"><h3>'+title+'</h3>'+
  '<div class="cn-suffix-values">'+probabilities.map((p,i)=>{
   const pos=offset+i+1,value=(p*100).toFixed(1)+'%',base=esc(candidate.sequence[i]);
   return '<span data-pos="'+pos+'" aria-label="第 '+pos+' 位 '+base+'，预测概率 '+value+'"><span><b>'+base+'</b> · '+pos+'</span><strong>'+value+'</strong><i><em style="width:'+value+'"></em></i></span>';
  }).join('')+'</div></section></div></div>';
};
const cnExistingSteps=cnProcessSteps;
cnProcessSteps=function(k,run){
 const step=cnProcessStep;
 if(k==='hbb')return [
  step('read','读取 100 nt FASTA 片段，与 HBB 参考转录本记录核对一致。',[['参考序列','NCBI RefSeq · NM_000518.5'],['对应位置','495–594 nt'],['输入长度','100 nt']]),
  step('generate','CENO 完成两次 8 nt 续写，返回结果一致，拼接后共 108 nt。',[['调用工具','CENO · ceno_generate'],['实测日期',cnHbb.meta.checked],['新增长度','8 nt']]),
  step('save','依据 NCBI RefSeq 注释核对新增位置，保存续写与参考对照结果。',[['参考对照','595–602 nt'],['结果文件','HBB-continuation-108nt.json']])];
 if(k==='total')return [
  step('read','从 FASTA 文件读取 1 条 DNA，共 '+cnInputSeq(k).length+' 个碱基。'),
  step('score','CENO 对整条序列评分，共 '+cnTotalScore.scored_bases+' 个位置参与计算。'),
  step('save','已保存原序列和全序列总分。')];
 if(k==='score1')return [
  step('read','解析输入的 DNA 序列，共 12 nt。',[['序列数量','1 条'],['输入序列',cnInputSeq(k)]]),
  step('score','CENO 完成整体评分，11 个位置参与计算。',[['调用工具','CENO · ceno_score_sequences'],['整体评分',cnReadingNumber(cnBasicScore.score)],['评分位置','11 个']]),
  step('save','已保存整体评分、计算参数和输入来源。',[['结果文件','CENO-score1-result.json']])];
 if(k==='variant1')return [
  step('read','读取 444 nt 参考 DNA，核对第 6 位 G→A 的替换方案。',[['输入文件',CENO_INPUTS.variant1.name],['序列长度','444 nt'],['替换方案','第 6 位 G→A'],['坐标规则','从第 1 位开始计数']]),
  step('variant','CENO 比较指定替换前后的整条序列，评分分差为 '+cnSign(cnBasicVariant.delta_score)+'。',[['调用工具','CENO · ceno_vep'],['替换方式','独立替换，只修改第 6 位'],['评分分差',cnSign(cnBasicVariant.delta_score)]]),
  step('save','已保存参考与替换后序列的对照，以及整体评分和分差。',[['结果文件','CENO-variant1-result.json']])];
 if(k==='generate1')return [
  step('read','读取 12 nt 前缀，要求新增 8 nt。',[['输入序列',cnInputSeq(k)],['新增长度','8 nt']]),
  step('generate','CENO 完成续写，本次新增 '+CD.short[0].sequence+'。',[['调用工具','CENO · ceno_generate'],['新增序列',CD.short[0].sequence],['完整长度','20 nt']]),
  step('save','已保存完整序列，关联第 13–20 位新增碱基与各自的预测概率。',[['结果文件','CENO-generate1-result.json']])];
 if(k==='positions1')return [
  step('read','读取 FASTA 文件中的 DNA，共 840 nt。',[['输入文件','gene_fragment_840bp.fasta']]),
  step('positions','CENO 返回第 2–840 位的模型预测数据，已解析为逐位特征。',[['调用工具','CENO · ceno_forward'],['评分位置','839 个'],['第 1 位','无前文，未评分']]),
  step('save','已保存逐位预测结果及位置对应关系。',[['结果文件','CENO-positions1-result.json']])];
 if(k==='g2')return [
  step('read','沿用 12 nt 前缀与前一候选，要求再续写一次。',[['前次新增序列','GAGAGCTG'],['本次新增长度','8 nt']]),
  step('generate','CENO 新增 TGGCTGGC，共 8 nt，与前次候选不同。',[['调用工具','CENO · ceno_generate'],['本次新增序列','TGGCTGGC'],['完整长度','20 nt']]),
  step('save','已保存两个候选的完整序列、生成概率和评分对照。',[['结果文件','CENO-g2-result.json']])];
 if(k==='v1')return [
  step('read','沿用 444 nt 参考 DNA 和第 6 位 G→A 的比较结果。',[['输入文件',CENO_INPUTS.v1.name],['新增方案 1','第 5 位 T→C'],['新增方案 2','第 19 位 G→T']]),
  step('variant','CENO 分别比较另外两个替换，每次只修改原始参考的一处。',[['调用工具','CENO · ceno_vep'],['比较方式','各方案独立，不叠加替换'],...CE.result.variants.map(v=>[v.ref+v.position+v.alt+' 分差',cnSign(v.delta_score)])]),
  step('save','已保存三个方案的序列对照、整体评分与分差。',[['结果文件','CENO-v1-result.json']])];
 return cnExistingSteps(k,run);
};
const cnExistingExecution=cnSetRunExecution;
cnSetRunExecution=function(r){
 cnExistingExecution(r);
 if(!r||!CN_BASIC_CASES.includes(r.geneCase))return r;
 const k=r.geneCase;r.entries=[{name:CASES[k].id,seq:cnInputSeq(k),version:'v1',status:'完成',records:1,...(k==='generate1'?{generated_candidates:1}:{})}];
  if(k==='hbb'&&r.artifact){r.artifact.file='HBB-continuation-108nt.json';r.entries[0].generated_candidates=1;r.name=CASES.hbb.name;r.scope=CASES.hbb.id+' · SCP 续写实测记录'}

 return r;
};

/* Keep advanced examples available by follow-up, outside the first-level case list. */
let cnAdvancedGroup=chatGroups.find(g=>g.id==='ceno-advanced-cases');
if(!cnAdvancedGroup){cnAdvancedGroup={id:'ceno-advanced-cases',name:'基因序列 · 进阶案例',members:[],folded:true};chatGroups.push(cnAdvancedGroup);}
cnAdvancedGroup.members=['score1','positions1','v1','g2','g1','b1'].map(k=>'ceno-'+k);
startPrompts.resist=[CASES.total.name,CASES.total.question];
moreStartPrompts.resist=[CASES.u1.name,CASES.u1.question];
detailScenarios.resist=CN_HOME_CASES.map(k=>{const c=CASES[k];return detailScene(c.name,c.evidence[0],c.desc,[researcher(c.question),agentReply(c.summary)]);});
