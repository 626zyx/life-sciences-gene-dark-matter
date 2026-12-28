/* CENO-only cases. Core capabilities guide routing; titles remain concrete. */
const CN_UNDERSTANDING='基因序列理解与变异预测',CN_GENERATION='基因序列生成';
const CN_CASE_ORDER=['u1','v1','g2','g1','b1'],CN_HOME_CASES=['u1','v1','g2','g1'];
delete CASES.u2;
Object.assign(CASES.u1,{
 short:'序列解读',name:'解读上传的 DNA 片段',date:'2026-12-11',question:'帮我解读文件中的基因序列',
 desc:'查看整体评分和逐位预测结果。',method:'读取 FASTA → score / forward → 数值解析与位置对应 → 结果展示',evidence:['840 bp 合成示例 DNA','839 个位置参与默认因果评分']
});
CASES.v1={
 name:'比较参考 DNA 的三个替换方案',short:'变异比较',id:'HBB-REFERENCE-444',length:444,date:'2026-12-11',
 question:'附件 reference_dna_444nt.fasta 是我要比较的 444 nt 参考 DNA。我想分别尝试第 6 位 G→A、第 5 位 T→C、第 19 位 G→T，每次只做一种替换。请用 CENO 比较这三种修改与原序列的评分，标出修改位置，并说明哪些方案的模型评分变化更大。',
 summary:'三个替换分别与同一条参考 DNA 比较。第 19 位 G→T 的评分变化最大，分差为 −0.027009。',
 desc:'比较独立替换的评分差值，并对照原始位置。',method:'校验参考与替换 → ceno_vep → 对应输入编号 → 分差与序列对照',evidence:['444 nt 公开参考 DNA','3 个独立单碱基替换']
};
CASES.g2.short='候选续写';CASES.g2.date='2026-12-11';
CASES.g2.question='以 ACGTTCAGGTCA 为开头，用两个不同的随机种子分别续写 8 bp。请比较两条新增序列的 GC 含量和生成评分，并给出拼接后的完整序列，方便我选择后续研究的候选。';
CASES.g1.short='重复续写';CASES.g1.date='2026-12-10';CASES.g1.question='请把附件里的序列再续写 100 bp，试两次，看看结果是否一样。帮我标出从哪里开始是新增的。';CASES.b1.batch=true;CASES.b1.date='2026-12-11';
for(const[key,value]of Object.entries(CASES)){value.group=key.startsWith('g')?CN_GENERATION:CN_UNDERSTANDING;value.tools=['CENO'];}
CENO_INPUTS.v1={id:'ceno-upload-v1-v2',name:'reference_dna_444nt.fasta',record:'HBB_REFERENCE_444',sequence:CE.reference_sequence,description:'public reference DNA example'};
const CN_FOLLOWUPS={
 u1:[{label:'如何理解位置图？',text:'如何理解位置图中的高低变化？'}],
 v1:[{label:'分差大说明什么？',text:'分差的正负和大小分别说明什么？'}],
 b1:[{label:'分数高意味着什么？',text:'CENO 分数更高就代表序列功能更好吗？'}],
 g2:[{label:'新增段评分怎么算？',text:'新增段评分和每个碱基的概率有什么关系？'},{label:'换一条长序列续写',next:'g1'}],
 g1:[{label:'为什么两次结果相同？',text:'为什么两个随机种子的续写结果一样？'},{label:'比较不同范围的评分',text:'新增段、完整序列和单独评分这三个分数有什么区别？'}]
};
function cnFollowupBar(k){if(S.route!=='chat'||cnKey()!==k)return '';return '<div class="cn-followups" aria-label="快捷追问"><span>继续追问</span>'+(CN_FOLLOWUPS[k]||[]).map((q,i)=>'<button type="button" data-rw="cnFollowup" data-id="'+k+'/'+i+'">'+esc(q.label)+'</button>').join('')+'</div>';}
function cnCaseRunId(k){return 'RUN-CENO-'+k.toUpperCase()+'-'+(CASES[k].date||CD.date).replaceAll('-','');}
function cnCaseTools(k){return CASES[k].tools||['CENO'];}
function cnScienceResult(k){return k==='v1'?{...CE.result,reference_sequence:CE.reference_sequence,variants:CE.result.variants.map(v=>({...v,sequence:CE.reference_sequence.slice(0,v.position-1)+v.alt+CE.reference_sequence.slice(v.position)}))}:null;}
function cnScienceMetadata(k){return {mode:'demo_replay',computed_at:CASES[k].date,source:'archived_actual_scp_response',processing:'platform_deterministic_code',model:CD.model,service_version:CD.version};}
function cnScienceFollowup(k,text){
 if(k!=='v1')return null;
 if(/位置|替换|原始|序列/.test(text)&&!/评分|分差/.test(text))return '三个方案分别替换第 6 位、第 5 位或第 19 位，互不叠加。';
 return '分差为正表示整体评分升高，为负表示降低。绝对值越大，评分变化越大。';
}
