/* Public execution summaries from verified inputs and outputs, shown only in CENO conversations. */
const CN_PROCESS_VERSION = 9;
const CN_PROCESS_STEPS = Object.freeze({
 read: { name: '读取基因序列', icon: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>' },
 score: { name: '计算序列评分', icon: '<path d="M4 19V9m8 10V4m8 15v-7M2 22h20"/>' },
 positions: { name: '分析逐位特征', icon: '<path d="M3 3v18h18M5 13h3l3-7 4 11 3-6h3"/>' },
 variant: { name: '比较序列变异', icon: '<path d="M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4"/>' },
 generate: { name: '续写基因序列', icon: '<path d="M6 3c0 7 12 11 12 18M18 3C18 10 6 14 6 21M7 6h10M8 18h8M10 10h4M10 14h4"/>' },
 coding: { name: '分析候选编码区', icon: '<path d="m7 5-5 7 5 7m10-14 5 7-5 7M10 8l4 8M14 8l-4 8"/>' },
 structure: { name: '预测蛋白结构', icon: '<circle cx="6" cy="6" r="3"/><circle cx="18" cy="7" r="3"/><circle cx="10" cy="18" r="3"/><path d="m9 6 6 1M7 9l2 6m3 1 4-6"/>' },
 save: { name: '保存分析结果', icon: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12l4 4v12a2 2 0 0 1-2 2ZM7 3v6h10V3M7 21v-8h10v8"/>' }
});
const cnProcessStep = (k, d, io = []) => {
 if (!CN_PROCESS_STEPS[k]) throw new Error('Unknown gene execution step: ' + k);
 return { k, n: CN_PROCESS_STEPS[k].name, d, io, st: 'ok' };
};
const cnProcessIcon = k => '<svg class="cn-process-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (CN_PROCESS_STEPS[k]?.icon || CN_PROCESS_STEPS.read.icon) + '</svg>';

function cnProcessSteps(k,run){
 const step=cnProcessStep;
 const done=step('save','已整理分析数据和文件，保存到本次任务结果。');
 if(k==='u1')return [
  step('read','读取 FASTA 文件中的 DNA 序列，共 '+u1stats.length+' nt。',[['输入文件',CENO_INPUTS.u1.name],['序列数量','1 条'],['序列长度',u1stats.length+' nt']]),
  step('score','CENO 完成整条序列的模型评分，共 '+CD.profile.length+' 个位置参与计算。',[['调用工具','CENO · ceno_score_sequences'],['模型',CD.model],['评分方式','平均对数似然 · nats/base'],['评分位置',CD.profile.length+' 个']]),
  step('positions','CENO 返回逐位预测数据，已解析碱基概率、负对数似然和信息量。',[['调用工具','CENO · ceno_forward'],['分析范围','第 '+CD.profile[0].p+'–'+CD.profile.at(-1).p+' 位'],['分析项目','四碱基概率、NLL、信息量'],['第 1 位','无前文，未评分']]),
  step('save','已核对整体评分与逐位数据，整理结果并保存。',[['结果文件','CENO-u1-result.json']])
 ];
 if(k==='v1')return [
  step('read','读取 444 nt 参考 DNA，核对三个独立替换方案。',[['输入文件',CENO_INPUTS.v1.name],['方案 1','第 6 位 G→A'],['方案 2','第 5 位 T→C'],['方案 3','第 19 位 G→T']]),
  step('variant','CENO 完成三个替换方案与同一原始参考的评分比较，每次只修改一处。',[['调用工具','CENO · ceno_vep'],['参考评分',cnNum(CE.result.reference_score)],...CE.result.variants.map(v=>[v.ref+v.position+v.alt+' 分差',cnSign(v.delta_score)])]),done
 ];
 if(k==='g2')return [
  step('read','读取 12 nt 前缀，两次尝试各续写 8 nt。',[['前缀',cnInputSeq(k)],['随机种子','42、43']]),
  step('generate','CENO 完成两次续写，得到两条不同候选。',[['调用工具','CENO · ceno_generate'],...CD.metrics.short_generation.map((g,i)=>['候选 0'+(i+1),g.sequence])]),
  step('save','已保存两条完整 20 nt 序列，整理新增片段组成和生成评分。',CD.metrics.short_generation.map((g,i)=>['候选 0'+(i+1),'8 nt · GC '+g.gc_percent+'% · 评分 '+cnNum(g.conditional_suffix_logp)]))
 ];
 if(k==='g1')return [
  step('read','读取 100 nt 重复前缀，每次续写 100 nt。',[['输入文件',CENO_INPUTS.g1.name],['随机种子','42、43']]),
  step('generate','CENO 完成两次续写，每次新增 100 nt；两次新增片段相同。',[['调用工具','CENO · ceno_generate'],['生成尝试','2 次'],['不同候选','1 条']]),
  step('save','已保存完整序列与续写概率，标记第 101–200 位为新增片段。',[['完整长度','200 nt'],['新增区间','101–200 nt']])
 ];
 const rows=cnBatchRows(run),counts=run?cnTaskCounts(run):{total:3,completed:3,failed:0};
 return [
  step('read','读取三条 DNA 序列，每条 12 nt。',[['输入文件',CENO_INPUTS.b1.name],['序列数量','3 条']]),
  step('score','CENO 使用相同评分方式计算三条序列的整体评分。',[['调用工具','CENO · ceno_score_sequences'],...rows.map(r=>[r.name,'已完成 · '+cnNum(r.score)])]),
  step('save','已保存逐条评分、汇总结果和下载文件。',[['完成 / 总数',counts.completed+' / '+counts.total],['失败',counts.failed+' 条']])
 ];
}

function cnScoreComparisonSteps(){
 const m=CD.metrics.repeat_generation;
 return [
  cnProcessStep('read','读取已保存的续写序列和评分记录。',[['完整序列','200 nt'],['新增片段','100 nt']]),
  cnProcessStep('score','读取 CENO 的既有评分与生成概率，按各自的上下文口径整理。',[['计算来源','CENO · ceno_score_sequences、ceno_generate'],['完整序列',cnNum(m.full_score)],['带前缀的新增段',cnNum(m.conditional_suffix_score_from_generate_probs)],['新增段单独评分',cnNum(m.standalone_suffix_score)],['执行方式','复用历史计算结果']]),
  cnProcessStep('save','已将评分比较补充到本次任务结果。')
 ];
}

function cnEnsureProcess(message, k, run) {
  if (!message || message.role !== 'ai' || !CASES[k]) return;
  const previous = message.cot?.cenoProcess ? message.cot : null;
  message.cot = {
    t: 'cot', id: previous?.id || uid('ceno-process'), cenoProcess: true,
    cenoVersion: CN_PROCESS_VERSION, case: k, open: previous ? previous.open : !['total','hbb','biology1'].includes(k)&&!window.matchMedia('(max-height: 680px)').matches,
    steps: cnProcessSteps(k, run), inspect: previous?.cenoVersion === CN_PROCESS_VERSION ? previous.inspect || {} : {}
  };
}
function cnSyncProcesses() {
  for (const messages of Object.values(CONV)) for (const message of messages) {
    const card = message.cards?.find(c => c.t === 'cenoOpen' && CASES[c.key]);
    if (card) {
      cnEnsureProcess(message, card.key, getRun(card.runId || cnCaseRunId(card.key)));
      message.text = CASES[card.key].summary;
    }
    const analysis = message.cards?.find(c => c.t === 'cenoBiologyAnalysis');
    if (analysis) {
      const previous = message.cot?.cenoProcess ? message.cot : null;
      const run = getRun(analysis.runId);
      message.text = (analysis.legacyCombined || run?.cenoBioLegacyCombined ? '本次基于 300 nt 输入生成了三条候选，每条新增 180 nt，再对拼接后的完整序列进行解析。\n\n' : '') + cnBioAnalysisSummary;
      message.cot = {
        t: 'cot', id: previous?.id || uid('ceno-biology-analysis'), cenoProcess: true,
        cenoVersion: CN_PROCESS_VERSION, case: 'biology1', open: previous?.open ?? false,
        steps: analysis.legacyCombined || run?.cenoBioLegacyCombined ? cnBioLegacySteps() : cnBioAnalysisSteps(),
        inspect: previous?.cenoVersion === CN_PROCESS_VERSION ? previous.inspect || {} : {}
      };
    }
    if(message.cards?.some(c=>c.t==='cenoScoreComparison')&&message.cot?.cenoProcess){if(message.cot.cenoVersion!==CN_PROCESS_VERSION)message.cot.inspect={};message.cot.cenoVersion=CN_PROCESS_VERSION;message.cot.steps=cnScoreComparisonSteps();}
  }
}

// Match NexoMiner's compact completed-step timeline, without depending on its code.
const cnProcessCheck = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
const cnPreviousProcessCard = CARD.cot;
CARD.cot = function (c) {
  if (!c.cenoProcess) return cnPreviousProcessCard(c);
  const rows = c.steps.map((step, i) => {
    const status = step.st === 'err' ? 'err' : step.st === 'skip' ? 'skip' : 'done';
    return '<li class="cn-process-item" data-state="' + status + '" data-step-kind="' + esc(step.k) + '" style="--cn-step:' + i + '"><span class="cn-process-dot" aria-hidden="true">' + (status === 'done' ? cnProcessIcon(step.k) : status === 'err' ? '!' : '–') + '</span><strong>' + esc(step.n) + '</strong>' + (step.d ? '<span class="cn-process-desc">' + esc(step.d) + '</span>' : '') + '</li>';
  }).join('');
  return '<details class="cot cn-process" data-process-id="' + esc(c.id) + '"' + (c.open ? ' open' : '') + '><summary class="cn-process-summary"><b>执行过程</b><span>' + c.steps.length + ' 步</span><span class="cn-process-status" aria-live="polite">' + cnProcessCheck + '已完成</span><small>历史回放</small></summary><ol class="cn-process-list">' + rows + '</ol></details>';
};

const cnProcessHost = document.getElementById('view');
cnProcessHost.addEventListener('toggle', event => {
  const process = event.target;
  if (!process.isConnected || !process.matches('.cn-process')) return;
  const trace = cardById(process.dataset.processId);
  if (!trace?.cenoProcess) return;
  if (process.dataset.cnPlaying != null) {
    if (!process.open) process.cnFinishReplay?.(false);
    return;
  }
  trace.open = process.open;
  keepSoon();
}, true);

// Only newly submitted requests replay. Opening a saved case never reruns computation.
function cnReplayProcess(trace) {
  const process = [...cnProcessHost.querySelectorAll('.cn-process')].find(el => el.dataset.processId === trace.id);
  if (!process) return;
  const turn = process.closest('.turn-ai'), rows = [...process.querySelectorAll('.cn-process-item')];
  if (!turn || !rows.length) return;
  const flag = process.querySelector('.cn-process-status'), timers = [], wasOpen = !!trace.open;
  let finished = false;
  const reveal = target => {
    if (!target?.isConnected || !target.offsetHeight) return;
    const hostTop = cnProcessHost.getBoundingClientRect().top;
    const composerTop = cnProcessHost.querySelector('.chat-ask')?.getBoundingClientRect().top || innerHeight;
    const rect = target.getBoundingClientRect();
    const gap = rect.height < composerTop - hostTop - 48 ? 40 : 12;
    cnProcessHost.scrollTop += rect.top - hostTop - gap;
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    requestAnimationFrame(() => requestAnimationFrame(() => reveal(turn.querySelector('.turn-p') || process)));
    return;
  }
  process.dataset.cnPlaying = ''; turn.dataset.cnPlaying = ''; process.open = true;
  flag.textContent = '回放中';
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (!finished && process.isConnected) reveal(process);
  }));
  const tick = n => rows.forEach((row, i) => {
    row.hidden = i > n;
    row.classList.toggle('is-working', i === n);
  });
  const done = (open = wasOpen) => {
    if (finished) return;
    finished = true; timers.forEach(clearTimeout);
    rows.forEach(row => { row.hidden = false; row.classList.remove('is-working'); });
    flag.innerHTML = cnProcessCheck + '已完成';
    process.open = open; trace.open = open;
    delete process.dataset.cnPlaying; delete turn.dataset.cnPlaying;
    delete process.cnFinishReplay; keepSoon();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!turn.isConnected) return;
      const output = turn.querySelector('.turn-p') || turn.querySelector('ceno-biology,.cn-answer-card,.cn-inline-result');
      reveal(output || process);
    }));
  };
  process.cnFinishReplay = done;
  tick(0);
  for (let i = 1; i <= rows.length; i++) timers.push(setTimeout(() => {
    if (!process.isConnected || i === rows.length) done();
    else tick(i);
  }, i * 480));
}
const cnProcessPreviousSend = agentSend;
agentSend = function (...args) {
  const before = new Set(convOf().map(message => message.cot?.id));
  const result = cnProcessPreviousSend.apply(this, args);
  const trace = convOf().at(-1)?.cot;
  if (trace?.cenoProcess && !before.has(trace.id)) requestAnimationFrame(() => cnReplayProcess(trace));
  return result;
};
