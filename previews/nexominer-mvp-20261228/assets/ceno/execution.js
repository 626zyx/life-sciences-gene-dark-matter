/* Batch tasks are whole research tasks. Per-input results stay inside the task. */
runState.cenoItemParents ||= {};
for (const r of runs()) {
  if (r.geneCase === 'b1' && r.cenoRole === 'item' && r.parent) runState.cenoItemParents[r.id] = r.parent;
}
runState.runs = runs().filter(r => !(r.geneCase === 'b1' && r.cenoRole === 'item'));
ui.tab = '批量任务';
ui.source = '全部';
remember();

const cnPreviousBatchQuestion = '附件里是 WIN-A、WIN-B、WIN-C 三条 DNA 序列。请对每条序列分别做相同的 CENO 评分，汇总比较它们的长度和分数。作为一个批量任务处理，并保留每条序列的运行记录，方便后续逐条复核。';
let cnDraftUpdated = false;
for (const key of Object.keys(runState.drafts)) if (runState.drafts[key] === cnPreviousBatchQuestion) { runState.drafts[key] = CASES.b1.question; cnDraftUpdated = true; }
if (S.ask === cnPreviousBatchQuestion) S.ask = CASES.b1.question;
if (cnDraftUpdated) saveDrafts();
for (const messages of Object.values(CONV)) {
  for (const m of messages) {
    if (m.cenoInputCase === 'b1' && m.text === cnPreviousBatchQuestion) m.text = CASES.b1.question;
    if (m.role === 'ai' && m.cards?.some(c => c.t === 'cenoOpen' && c.key === 'b1')) m.text = CASES.b1.summary;
  }
}

function cnTaskCounts(r) {
  const total = r.entries.length, completed = count(r, '完成');
  const failed = count(r, '失败') + count(r, '输入有误');
  const stopped = count(r, '已停止');
  const pending = Math.max(0, total - completed - failed - stopped);
  return { total, completed, failed, pending, stopped, progress: total ? Math.round((completed + failed + stopped) / total * 100) : 0 };
}

function cnIsGeneBatch(r){return r?.geneCase==='b1';}

function cnSetRunExecution(r){
 if(!r?.geneCase||!CASES[r.geneCase])return r;
 const batch=cnIsGeneBatch(r);r.cenoRole=batch?'batch':'analysis';r.source=batch?'批量执行':'对话分析';r.logicalTasks=1;delete r.steps;delete r.execution;
 if(batch){r.batch||='BATCH-'+r.id;r.scope=CENO_INPUTS.b1.name+' · 3 条 DNA · 每条 12 bp';r.entries=CENO_INPUTS.b1.records.map((input,index)=>({name:input.name,seq:input.seq,version:'v1',status:'完成',records:1,score:CD.metrics.candidate_scores.scores[index].score,scored_bases:CD.metrics.candidate_scores.scores[index].scored_bases}));}
 else{r.batch='';if(r.geneCase==='g2')r.entries=[{name:'12 bp 共同前缀',version:'v1',seq:cnInputSeq('g2'),records:1,generated_candidates:2,status:'完成'}];for(const entry of r.entries){delete entry.steps;delete entry.runId;}}
 try{const doc=JSON.parse(r.artifact.body);delete doc.execution;if(r.cenoScoreComparison&&doc.results)doc.results.score_comparison=r.cenoScoreComparison;if(batch)doc.task={type:'batch',id:r.batch,...cnTaskCounts(r),items:r.entries.map(entry=>({name:entry.name,sequence:entry.seq,status:entry.status,score:entry.score}))};r.artifact.body=JSON.stringify(doc,null,2);}catch{}
 return r;
}

taskContent = function () {
  ui.tab = '批量任务';
  const q = ui.query.trim().toLowerCase();
  const batches = runs().filter(r => r.batch && !r.parent
    && (r.name + r.id + r.batch + stamp(r.at)).toLowerCase().includes(q)
    && (ui.status === '全部' || ui.status === r.state));
  return batches.length ? table(['批量任务', '处理项总数', '完成', '失败', '处理进度', '状态'], batches.map(r => {
    const n = cnTaskCounts(r);
    return tr([btn(r.name, 'batch', r.batch, 'link') + '<small>' + esc(r.batch) + '</small>', n.total, n.completed, n.failed,
      '<div class="cn-task-progress"><progress aria-label="处理进度" max="100" value="' + n.progress + '"></progress><span>' + n.progress + '%</span></div>', tag(r.state)]);
  })) : hint('暂无匹配的批量任务。可从对话提交需要批量处理的输入。');
};

taskPage = function () {
  ui.tab = '批量任务'; ui.source = '全部'; remember();
  return page(title('批量任务', '按整体任务查看处理数量、进度与结果')
    + '<div class="rw-filters"><input type="search" data-rw-query placeholder="搜索名称或编号" aria-label="搜索任务" value="' + esc(ui.query) + '">'
    + '<select aria-label="状态" data-rw-filter="status">' + options(['全部', '排队中', '运行中', '待补充', '已完成', '部分成功', '失败', '已停止'], ui.status).replace('>全部<', '>全部状态<')
    + '</select></div><div id="rw-task-body">' + taskContent() + '</div>');
};
V.tasklist = V.schedules = V.schedulenew = V.scheduledetail = taskPage;

function cnBatchTaskDetail(r) {
  return batchRunDetail(r).replaceAll('运行信息', '任务信息').replaceAll('运行编号', '任务编号');
}

function cnBatchDownloadPanel(r){return '<section class="rw-output"><small>批量评分结果 · '+esc(r.state)+'</small><h3>'+esc(r.artifact.file)+'</h3>'+cnCard(r.geneCase,r)+'<footer>'+btn('下载完整结果 JSON','download',r.id)+btn('下载评分表 CSV','cnScoreCsv',r.id)+'</footer></section>';}
const cnPreviousBatchOutput = outputPreview;
outputPreview = function (r, compact) {
  return cnIsGeneBatch(r) && r.batch && ['runview', 'batchdetail'].includes(S.route)
    ? cnBatchDownloadPanel(r) : cnPreviousBatchOutput(r, compact);
};

function cnDownloadCsv(rows, name) {
  const body = '\uFEFF' + rows.map(row => row.map(value => typeof value === 'number' ? String(value) : csvCell(value)).join(',')).join('\r\n');
  downloadDatasetBlob(new Blob([body], { type: 'text/csv;charset=utf-8' }), name);
}
actions.cnScoreCsv = id => {
  const r = getRun(id); if (r?.geneCase !== 'b1') return;
  cnDownloadCsv([['序列', '输入序列', '长度(bp)', '评分位置数', '平均对数似然', '状态'], ...r.entries.map(e => [e.name, e.seq, e.seq.length, e.scored_bases, e.score, e.status])], 'CENO-b1-scores.csv');
};
const cnPreviousEntryCsv = actions.entryCsv;
actions.entryCsv=id=>{const r=getRun(id);if(!cnIsGeneBatch(r))return cnPreviousEntryCsv(id);cnDownloadCsv([['输入名称或编号','版本','状态','记录数','得分','原因'],...r.entries.map(e=>[e.name,e.version,e.status,e.records,e.score,e.reason||''])],id+'-执行明细.csv');};
const cnPreviousEntryResult = actions.entryResult;
actions.entryResult = key => {
  const [id, index] = key.split('/'), r = getRun(id);
  if (!cnIsGeneBatch(r)) return cnPreviousEntryResult(key);
  const e = r.entries[Number(index)]; if (!e || e.status !== '完成') return;
  const all = JSON.parse(r.artifact.body), original = CD.metrics.candidate_scores.scores[Number(index)];
  const result = { metadata: { ...all.metadata, schema: 'ceno.score.item.v1', task_id: r.batch }, input: { name: e.name, sequence: e.seq, version: e.version }, result: { ...original, status: e.status } };
  const text = [e.name + ' · ' + e.version + ' · ' + e.status, '输入序列：' + e.seq, '长度：' + e.seq.length + ' bp', '评分位置数：' + e.scored_bases, '平均对数似然：' + e.score].join('\n');
  formDialog(e.name, '<pre style="white-space:pre-wrap;overflow-wrap:anywhere">' + esc(text) + '</pre>', '下载此项结果', () => downloadDatasetBlob(new Blob([JSON.stringify(result, null, 2)], { type: 'application/json;charset=utf-8' }), 'CENO-' + e.name + '-result.json'));
};

function cnTaskRecord(id) { return getRun(runState.cenoItemParents[id] || id); }
const cnPreviousRunView = V.runview;
V.runview = function () {
  const r = cnTaskRecord(ui.run);
  if (!r) return page(btn('← 批量任务', 'list', '', 'back') + hint('该任务暂不可用。'));
  ui.run = r.id;
  if (cnIsGeneBatch(r)) return cnBatchTaskDetail(r);
  if (r.batch) {
    const template = document.createElement('template');
    template.innerHTML = cnPreviousRunView();
    for (const h of template.content.querySelectorAll('h2')) if (/本批次的运行|失败项重试记录/.test(h.textContent)) { h.nextElementSibling?.remove(); h.remove(); }
    return template.innerHTML.replaceAll('运行信息', '任务信息').replaceAll('运行编号', '任务编号');
  }
  return page(btn('← 返回', 'back', '', 'back') + title(r.name, '分析结果') + outputPreview(r));
};
V.batchdetail = function () {
  const r = related('batch', ui.batch).find(r => !r.parent);
  if (!r) return taskPage();
  ui.run = r.id; return V.runview();
};
const cnPreviousShowRun = showRun;
showRun = function (id) {
  const r = cnTaskRecord(id);
  if (r && !r.batch && r.session) { selectThread(r.session); return; }
  cnPreviousShowRun(r?.id || id);
};
actions.run = showRun;
if (typeof NAVNAME !== 'undefined') { NAVNAME.runview = '任务详情'; NAVNAME.batchdetail = '任务详情'; }

// Keep existing task/result actions, but remove the obsolete product terminology.
const cnPreviousTaskRender = render;
render = function () {
  const result = cnPreviousTaskRender.apply(this, arguments);
  const root = document.getElementById('view');
  if (root) for (const node of root.querySelectorAll('button,a,th,dt')) {
    const label = node.textContent.trim();
    if (!/^(查看运行|查看该次运行|来源运行|查看原运行|查看重试运行)$/.test(label)) continue;
    const r = cnTaskRecord(node.dataset.id || '');
    node.textContent = label.startsWith('来源') ? '来源任务' : r?.batch ? '查看任务' : '查看结果';
  }
  return result;
};

for (const r of runs()) {
  if (!r.geneCase && (r.teachingMethod === 'score' || r.teachingMethod === 'extend'
    || ['三份作物材料的抗病评分对比', '作物材料抗病效果评分与排序'].includes(r.name))) {
    r.cenoLegacy = true;
    if (!r.name.startsWith('早期模拟 · ')) r.name = '早期模拟 · ' + r.name;
  }
}

