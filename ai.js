/* ================== 🤖 AI 메뉴 (오늘 · 모델 순위 · 신기술) ==================
   데이터: outfit-data의 ai.json (7·17시). AI 한 스푼은 daily.json 그대로 (daily.js의 tipCard).
   점수는 공식 공개 데이터(Arena·Epoch AI, CC BY 4.0)를 그대로 보여 주고, 앱이 고치거나 합치지 않아요. */
let aiSub = 'today', aiSrc = 'arena', aiBoard = 'overall', aiStoryIdx = 0;
const AI_ORG = {openai: ['OpenAI', '#10A37F'], anthropic: ['Anthropic', '#D97757'], google: ['Google', '#4285F4'], 'google deepmind': ['Google', '#4285F4'],
  meta: ['Meta', '#0866FF'], 'meta ai': ['Meta', '#0866FF'], xai: ['xAI', '#6B6B6B'], deepseek: ['DeepSeek', '#4D6BFE'], alibaba: ['Alibaba', '#FF6A00'],
  mistral: ['Mistral', '#FA520F'], amazon: ['Amazon', '#FF9900'], moonshot: ['Moonshot', '#7A5AF8'], zhipu: ['Zhipu', '#3B82F6'], microsoft: ['Microsoft', '#00A4EF'],
  nvidia: ['NVIDIA', '#76B900'], bytedance: ['ByteDance', '#325AB4'], tencent: ['Tencent', '#1E9FFF'], 'black forest labs': ['BFL', '#333'], naver: ['NAVER', '#03C75A'], lg: ['LG', '#A50034']};
const aiOrg = o => AI_ORG[String(o || '').toLowerCase()] || [o || '', '#9AA0A6'];
const AI_LINE = ['#E8590C', '#1C7ED6', '#2F9E44', '#AE3EC9', '#F08C00', '#0C8599'];
const aiData = () => dcLoad('ai')?.data || null;
const aiWhen = iso => { const d = new Date(iso); return isNaN(d) ? '' : `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const aiMd = s => { if (!s) return ''; const [, m, d] = String(s).split('-'); return `${+m}/${+d}`; };
const aiLink = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener">${t}</a>`;

/* ---- 오늘 ---- */
function aiNewsItem(x, full){
  const meta = [x.s, x.p ? ago(x.p) : '', x.n > 1 ? `${x.n}곳 보도` : '', x.grade === 'A' ? '공식 발표' : ''].filter(Boolean).join(' · ');
  return `<article class="ain${full ? '' : ' sm'}">
    <div class="ain-c">${esc(x.catKo || '')}${x.new ? '<span class="ain-new">오후 추가</span>' : ''}</div>
    <h3 class="ain-t">${aiLink(x.u, esc(x.title))}</h3>
    ${full && x.what ? `<p class="ain-w">${esc(x.what)}</p>` : ''}
    ${full && x.why ? `<p class="ain-y">💡 ${esc(x.why)}</p>` : ''}
    ${full && (x.tags || []).length ? `<div class="ain-tags">${x.tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
    <div class="ain-m">${esc(meta)}${(x.alt || []).length && full ? ` · 다른 보도 ${x.alt.slice(0, 2).map(a => aiLink(a.u, esc(a.s))).join(', ')}` : ''}</div>
  </article>`;
}
function aiToday(A){
  const N = A.news || {}, top = N.top || [], more = N.more || [];
  const news = `<section class="card aic"><div class="tt">☀️ 오늘의 AI ${top.length ? top.length + '가지' : '소식'}</div>
    ${top.length ? top.map(x => aiNewsItem(x, true)).join('') : more.slice(0, 5).map(x => aiNewsItem(x, false)).join('') || '<p class="np">아직 모인 소식이 없어요</p>'}
    ${top.length && more.length ? `<details class="nread"><summary><span class="c">소식 ${more.length}개 더 보기 ▾</span><span class="o">접기 ▴</span></summary>${more.map(x => aiNewsItem(x, false)).join('')}</details>` : ''}
    <p class="aisrc">${top.length ? 'AI(Gemini)가 공식 발표·기사만 읽고 정리했어요. 원문을 꼭 확인해 주세요' : 'AI 정리가 아직 없어서 원래 제목을 보여 드려요'}</p></section>`;
  const D = typeof duData === 'function' ? duData() : null;
  const tip = S.tipOn !== false && D ? tipCard(D) : '';
  const pk = (A.picks || [])[0], picks = pk && (pk.items || []).length ? `<section class="card aic"><div class="tt">🆕 이번 주 써볼 만한 것</div>
    ${pk.items.map(p => `<div class="aipk"><b>${esc(p.name)}</b><p>${esc(p.what)}</p>${p.how ? `<p class="aipk-h">👉 ${esc(p.how)}</p>` : ''}
      ${(p.tags || []).length ? `<div class="ain-tags">${p.tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
      ${p.caution ? `<p class="aipk-c">⚠️ ${esc(p.caution)}</p>` : ''}<div class="ain-m">근거: ${aiLink(p.u, esc(p.s))}</div></div>`).join('')}</section>` : '';
  const ar = A.rank?.arena?.boards?.[0], rk = ar ? `<section class="card aic"><div class="tt">🏆 사람 투표 순위 <span class="nd">${aiMd(ar.at)} 발행</span></div>
    ${ar.rows.slice(0, 3).map(r => `<div class="aimini"><b>${r.r}</b><i style="background:${aiOrg(r.org)[1]}"></i><span>${esc(r.name)}</span>${aiMove(r)}</div>`).join('')}
    <button class="set-item" data-aisub="rank">모델 순위·8주 변화 보기 <span>›</span></button></section>` : '';
  const st = (A.stories || [])[0], story = st ? `<section class="card aic"><div class="tt">🔭 이번 주 기술 이야기 <span class="badge">${esc(st.catKo || '')}</span></div>
    <h3 class="ntitle">${esc(st.title)}</h3><p class="np">${esc(st.what)}</p>
    <button class="set-item" data-aisub="tech">이어서 읽기 <span>›</span></button></section>` : '';
  return [news, tip, picks, rk, story].filter(Boolean);
}

/* ---- 모델 순위 ---- */
function aiMove(r){
  if (r.new) return '<em class="aimv new">NEW</em>';
  if (r.was == null) return '';
  const d = r.was - r.r;
  return d > 0 ? `<em class="aimv up">▲${d}</em>` : d < 0 ? `<em class="aimv dn">▼${-d}</em>` : '<em class="aimv">–</em>';
}
// 점수: 같은 축 위의 점(●)과 신뢰구간(─). 막대 길이로 작은 차이를 부풀리지 않아요
function aiRows(rows, unit, dec){
  if (!rows.length) return '';
  const lo = Math.min(...rows.map(r => r.lo)), hi = Math.max(...rows.map(r => r.hi)), sp = hi - lo || 1;
  const x = v => ((v - lo) / sp * 100).toFixed(1);
  return `<div class="airk">${rows.map(r => { const [on, c] = aiOrg(r.org); return `<div class="airow">
      <b class="airn">${r.r}</b>
      <div class="airm"><div class="airname">${esc(r.name)} ${aiMove(r)}</div>
        <div class="airo"><i style="background:${c}"></i>${esc(on)}${r.open ? ' · 공개 모델' : ''}${r.votes ? ` · ${r.votes.toLocaleString('ko-KR')}표` : ''}${r.rel ? ` · ${aiMd(r.rel)} 출시` : ''}</div>
        <div class="airbar" aria-hidden="true"><span class="ci" style="left:${x(r.lo)}%;width:${(x(r.hi) - x(r.lo)).toFixed(1)}%;background:${c}"></span><span class="dot" style="left:${x(r.score ?? r.eci)}%;background:${c}"></span></div></div>
      <div class="airs">${fmt(r.score ?? r.eci, dec)}<small>${unit}</small></div></div>`; }).join('')}
    <div class="airaxis"><span>${fmt(lo, dec)}</span><span>● 점수 · 띠 신뢰구간</span><span>${fmt(hi, dec)}</span></div></div>`;
}
// 8주 순위 변화 (범프 차트): 1위가 맨 위. 10위 밖이면 아래 칸
function aiBump(h){
  const ds = h?.dates || [], ss = h?.series || [];
  if (ds.length < 2) return '';
  const W = 340, H = 196, L = 26, R = 20, T = 12, B = 26, MAX = 10;
  const xs = i => L + i * (W - L - R) / (ds.length - 1), ys = r => T + (Math.min(r, MAX + 1) - 1) * (H - T - B) / MAX;
  const grid = Array.from({length: MAX}, (_, k) => `<text x="4" y="${ys(k + 1) + 4}" class="bx">${k + 1}</text>`).join('') +
    `<text x="2" y="${ys(MAX + 1) + 4}" class="bx">밖</text>` + ds.map((d, i) => `<text x="${xs(i)}" y="${H - 6}" class="bx" text-anchor="middle">${aiMd(d)}</text>`).join('');
  const lines = ss.map((s, k) => {
    const c = AI_LINE[k % AI_LINE.length], pts = s.ranks.map((r, i) => r == null ? null : [xs(i), ys(r)]);
    let path = '', pen = false;
    pts.forEach(p => { if (!p){ pen = false; return; } path += (pen ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1); pen = true; });
    return `<path d="${path}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>` +
      pts.map(p => p ? `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.4" fill="${c}"/>` : '').join('');
  }).join('');
  return `<div class="nkw-h">📈 최근 ${ds.length}주 순위 변화</div>
    <svg class="aibump" viewBox="0 0 ${W} ${H}" role="img" aria-label="최근 순위 변화 그래프">${grid}${lines}</svg>
    <div class="ailg">${ss.map((s, k) => `<span><i style="background:${AI_LINE[k % AI_LINE.length]}"></i>${esc(s.name)}</span>`).join('')}</div>
    <p class="aisrc">주마다 마지막으로 발행된 공식 순위를 이었어요. 빈 곳은 그 주 순위표에 없었다는 뜻이에요</p>`;
}
function aiRank(A){
  const R = A.rank || {}, ar = R.arena, ec = R.eci;
  const seg = `<div class="seg2 aiseg" id="aiSrc"><button data-src="arena" class="${aiSrc === 'arena' ? 'on' : ''}">🗳️ 사람 투표</button><button data-src="eci" class="${aiSrc === 'eci' ? 'on' : ''}">🧠 종합 능력</button></div>`;
  let body = '';
  if (aiSrc === 'arena'){
    if (!ar) body = '<p class="np">순위를 불러오지 못했어요. 다음 업데이트에서 다시 시도해요</p>';
    else {
      const b = ar.boards.find(x => x.key === aiBoard) || ar.boards[0];
      const close = b.rows.filter(r => r.close).length;
      body = `<div class="variants" id="aiBoard">${ar.boards.map(x => `<button data-b="${x.key}" class="${x.key === b.key ? 'on' : ''}">${esc(x.name)}</button>`).join('')}</div>
        <p class="aidesc">${esc(b.desc)}</p>${aiRows(b.rows, '점', 0)}
        ${close ? '<p class="aisrc">이웃한 모델의 신뢰구간이 겹치면 실력 차이가 뚜렷하지 않다는 뜻이에요. 순위 숫자만으로 판단하지 마세요</p>' : ''}
        ${aiBump(b.hist)}
        <p class="aisrc">출처: ${aiLink(ar.url, 'LMArena')} 공개 데이터(${aiLink(ar.data, esc(ar.license))}) · ${aiMd(b.at)} 발행${b.prevAt ? ` · ▲▼는 ${aiMd(b.prevAt)} 발행분과 비교` : ''}</p>`;
    }
  } else {
    if (!ec) body = '<p class="np">지수를 불러오지 못했어요. 다음 업데이트에서 다시 시도해요</p>';
    else body = `<p class="aidesc">${esc(ec.desc)}</p>${aiRows(ec.rows, '', 1)}
      ${ec.hist?.dates?.length >= 2 ? aiBump(ec.hist) : '<p class="aisrc">📈 순위 변화 그래프는 모닝픽이 매일 저장한 기록으로 그려요. 다음 주부터 쌓여요</p>'}
      <p class="aisrc">출처: ${aiLink(ec.url, 'Epoch AI')} (${esc(ec.license)}) · 자료 ${aiMd(ec.fileAt)} 갱신 · 점수는 출시일 순이 아니라 지금 계산 기준이에요</p>`;
  }
  return [`<section class="card aic"><div class="tt">🏆 AI 모델 순위</div>${seg}${body}
    <p class="aisrc">두 기관의 점수는 재는 방법이 달라서 섞지 않아요. 무료 앱에서 쓰는 모델과 다를 수 있고, 한국어나 실제 쓰기 편한 정도는 순위와 다를 수 있어요</p></section>`];
}

/* ---- 신기술 ---- */
function aiTech(A){
  const sts = A.stories || [];
  if (!sts.length) return ['<section class="card aic"><div class="tt">🔭 이번 주 기술 이야기</div><p class="np">이번 주 이야기를 준비 중이에요</p></section>'];
  const st = sts[Math.min(aiStoryIdx, sts.length - 1)];
  const story = `<section class="card aic note"><div class="tt">🔭 기술 이야기 <span class="badge">${esc(st.catKo || '')}</span><span class="nd">${esc(st.week || '')}</span></div>
    <h3 class="ntitle">${esc(st.title)}</h3>
    <div class="nkw-h">🤔 무슨 기술인가요?</div><p class="np">${esc(st.what)}</p>
    ${(st.life || []).length ? `<div class="nkw-h">🏠 우리 생활은 어떻게 달라지나요?</div><ul class="aili">${st.life.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${st.now ? `<div class="nkw-h">📍 지금 어디까지 왔나요? ${st.stage ? `<span class="aistage">${esc(st.stage)}</span>` : ''}</div><p class="np">${esc(st.now)}</p>` : ''}
    ${(st.watch || []).length ? `<div class="nkw-h">👀 더 지켜볼 것</div><ul class="aili">${st.watch.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${st.tip ? `<div class="ntake">✅ ${esc(st.tip)}</div>` : ''}
    ${sts.length > 1 ? `<div class="nkw-h">📚 지난 이야기</div><div class="nhist">${sts.map((x, j) => `<button data-si="${j}" class="${x === st ? 'on' : ''}"><b>${esc(x.week || '')}</b> ${esc(x.title)}</button>`).join('')}</div>` : ''}
    <p class="aisrc">AI(Gemini)가 이번 주 기사 제목을 참고해 쓴 해설이에요. 출시 시기·가격은 추측하지 않도록 했지만, 틀릴 수 있어요</p></section>`;
  const old = (A.picks || []).filter(p => (p.items || []).length);
  const picks = old.length ? `<section class="card aic"><div class="tt">🆕 써볼 만한 것 모음</div>${old.map(p => p.items.map(i =>
    `<div class="aipk sm"><b>${esc(i.name)}</b> <span class="nd">${esc(p.week)}</span><p>${esc(i.what)}</p><div class="ain-m">${aiLink(i.u, esc(i.s))}</div></div>`).join('')).join('')}</section>` : '';
  return [story, picks].filter(Boolean);
}

/* ---- 화면 ---- */
async function renderAI(force){
  const el = $('#aiBody');
  let A = aiData();
  if (!A || force){
    if (!A) el.innerHTML = '<div class="empty"><div class="e">🤖</div>AI 소식을 불러오는 중이에요…</div>';
    try { A = await loadData('ai', force); } catch(e){ if (!A){ el.innerHTML = '<div class="empty"><div class="e">📡</div>불러오지 못했어요.<br>인터넷 연결을 확인해 주세요.</div>'; return; } }
  } else if (needsFeedCheck('ai')) loadData('ai', true).then(() => { if ($('#v-ai').classList.contains('on')) renderAI(); }).catch(() => {});
  if (S.tipOn !== false && typeof duData === 'function' && !duData()) loadData('daily').then(() => { if ($('#v-ai').classList.contains('on') && aiSub === 'today') renderAI(); }).catch(() => {});
  updateFeedLabel('ai', A);
  document.querySelectorAll('#aiSub button').forEach(b => b.classList.toggle('on', b.dataset.aisub === aiSub));
  const parts = aiSub === 'rank' ? aiRank(A) : aiSub === 'tech' ? aiTech(A) : aiToday(A);
  const half = Math.ceil(parts.length / 2);
  el.innerHTML = parts.length > 1 ? `<div class="cols"><div class="col">${parts.slice(0, half).join('')}</div><div class="col">${parts.slice(half).join('')}</div></div>` : parts.join('');
  const at = A.news?.at || A.updated; if (at && S.aiSeen !== at){ S.aiSeen = at; save(); }
  $('#aiDot').hidden = true;
  trackDaily('tab/ai', 'AI 탭');
}
function aiDotCheck(){ const A = aiData(), at = A && (A.news?.at || A.updated); $('#aiDot').hidden = !at || S.aiSeen === at; }
$('#aiSub').addEventListener('click', e => { const b = e.target.closest('[data-aisub]'); if (!b) return; aiSub = b.dataset.aisub; renderAI(); scrollTo(0, 0); });
$('#aiBody').addEventListener('click', e => {
  const sb = e.target.closest('[data-aisub]'); if (sb){ aiSub = sb.dataset.aisub; renderAI(); scrollTo(0, 0); return; }
  const src = e.target.closest('#aiSrc [data-src]'); if (src){ aiSrc = src.dataset.src; renderAI(); return; }
  const bd = e.target.closest('#aiBoard [data-b]'); if (bd){ aiBoard = bd.dataset.b; renderAI(); return; }
  const si = e.target.closest('[data-si]'); if (si){ aiStoryIdx = +si.dataset.si; renderAI(); scrollTo(0, 0); return; }
  const a = e.target.closest('a[href]'); if (a) track('ai/open', 'AI 소식 원문');
});
$('#aiRefresh').onclick = () => { toast('AI 소식을 새로 불러와요'); renderAI(true); };
loadData('ai').then(aiDotCheck).catch(() => {});
