/* ================== 데이터 (뉴스·증시) 공통 ================== */
const DATA = (window.APP_CONFIG || {}).dataUrl || 'https://raw.githubusercontent.com/bottleman-bang/outfit-data/data/';
const DC = {};  // 메모리 캐시 {news, market}
// 💵 우리 집 지갑 한 줄: 원/달러가 지난 거래일보다 오르내린 만큼 '100달러 결제'에 드는 원화로 (예측·권유 없이 방향만)
function walletLine(mac){
  const x = (mac.exchange || []).find(e => e.id === 'FX_USDKRW');
  if (!x || !Number.isFinite(x.price) || !Number.isFinite(x.chg)) return '';
  const krw = Math.round(x.price * 100), d = Math.round(Math.abs(x.chg) * 100);
  const at = x.at ? new Date(x.at) : null, atTxt = at && !isNaN(at) ? `${at.getMonth() + 1}/${at.getDate()} ${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')} 기준` : '';
  const dir = Math.abs(x.chg) < 0.05 ? 0 : x.chg > 0 ? 1 : -1;
  const head = dir === 0 ? '지난 거래일과 거의 같아요' : `지난 거래일보다 ${fmt(Math.abs(x.chg), 1)}원 ${dir > 0 ? '올랐어요' : '내렸어요'}`;
  const body = dir === 0 ? `해외 직구·여행에서 100달러는 원화로 약 ${krw.toLocaleString('ko-KR')}원이에요`
    : `같은 100달러를 결제하면 원화로 약 ${d.toLocaleString('ko-KR')}원 ${dir > 0 ? '더' : '덜'} 들어요 (약 ${krw.toLocaleString('ko-KR')}원)`;
  return `<div class="wallet"><div class="wt">💵 우리 집 지갑 · 달러당 <b>${fmt(x.price, 1)}원</b> <span class="mc ${dir ? updn(x.chg) : ''}">${head}</span></div>
    <div class="wb">${body}</div><div class="wn">${atTxt ? atTxt + ' · ' : ''}실제 카드·환전 환율은 은행·카드사 수수료에 따라 달라요</div></div>`;
}

function dcLoad(name){
  if (DC[name]) return DC[name];
  try { const c = JSON.parse(localStorage.getItem('outfit.' + name)); if (c && c.data) DC[name] = c; } catch(e){}
  return DC[name];
}
const pendingData = {};
const failedData = {};
function loadData(name, force){
  if (pendingData[name]) return pendingData[name];
  pendingData[name] = fetchData(name, force).finally(() => delete pendingData[name]);
  return pendingData[name];
}
async function fetchData(name, force){
  const c = dcLoad(name);
  if (!force && c && Date.now() - c.at < 8 * 60e3) return c.data;
  try {
    const r = await fetch(`${DATA}${name}.json?t=${Math.floor(Date.now() / 6e4)}`, {cache: 'no-store'});
    if (!r.ok) throw 0;
    const data = await r.json();
    delete failedData[name];
    DC[name] = {at: Date.now(), data};
    try { localStorage.setItem('outfit.' + name, JSON.stringify(DC[name])); } catch(e){}
    return data;
  } catch(e){
    failedData[name] = Date.now();
    if (c) return c.data;
    throw e;
  }
}
const ago = iso => {
  const minutes = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 60000));
  if (!Number.isFinite(minutes)) return '';
  if (minutes < 1) return '방금';
  if (minutes < 60) return minutes + '분 전';
  if (minutes < 1440) return Math.floor(minutes / 60) + '시간 전';
  return Math.floor(minutes / 1440) + '일 전';
};
const kstStamp = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});
function feedTimes(name){
  const now = Date.now();
  const midnight = Math.floor((now + 9 * 3600e3) / 86400e3) * 86400e3 - 9 * 3600e3;
  const hours = name === 'daily' ? [7] : [7, 17];
  const slots = [-1, 0, 1].flatMap(day => hours.map(hour => midnight + day * 86400e3 + hour * 3600e3));
  const next = slots.findIndex(slot => slot > now);
  return {due: slots[next - 1], next: slots[next], midnight};
}
function updateFeedLabel(name, data){
  const {due, next, midnight} = feedTimes(name);
  const hour = time => fmtHour(new Date(time + 9 * 3600e3).getUTCHours());
  const updated = Date.parse(data.updated);
  const edition = new Date(due + 9 * 3600e3).toISOString().slice(0, 10);
  const missing = name === 'daily' ? ['talks', 'tips'].some(k => data[k]?.[0]?.date !== edition) : updated < due;
  const pieces = [Number.isFinite(updated) ? kstStamp.format(updated) + ' 기준 (' + ago(data.updated) + ')' : '생성 시각 미확인'];
  if (missing) pieces.push(hour(due) + ' 회차 대기 중');
  pieces.push('다음 예정 ' + (next >= midnight + 86400e3 ? '내일 ' : '') + hour(next) + ' · 한국시간');
  if (data.focus) pieces.push(data.focus === 'us' ? '미국 증시 중심' : '한국 증시 중심');
  if (failedData[name]) pieces.push('연결 실패 · 저장본 표시');
  $({market:'#mkUpd', news:'#nwUpd', daily:'#duUpd', ai:'#aiUpd'}[name]).textContent = pieces.join(' · ');
}
function needsFeedCheck(name){
  const last = dcLoad(name)?.at || 0;
  return !pendingData[name] && Date.now() - (failedData[name] || 0) >= 60000 &&
    (Date.now() - last >= 8 * 60000 || last < feedTimes(name).due);
}
const hhmm = iso => { const d = new Date(iso); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
const updn = v => v > 0.004 ? 'up' : v < -0.004 ? 'dn' : 'fl';
const krVal = v => v == null ? '–' : v >= 1e6 ? `${(v / 1e6).toFixed(2)}조` : `${fmt(v / 100, 0)}억`;          // 백만원 → 조/억
const krCap = v => v == null ? '–' : v >= 1e4 ? `${fmt(v / 1e4, v >= 1e5 ? 0 : 1)}조` : `${fmt(v, 0)}억`;       // 억원
const usVal = v => v == null ? '–' : v >= 1e12 ? `$${(v / 1e12).toFixed(2)}조` : v >= 1e8 ? `${fmt(v / 1e8, 0)}억 달러` : `${fmt(v / 1e4, 0)}만 달러`;
function spark(arr, cls, w = 74, h = 26){
  if (!arr || arr.length < 2) return '';
  const mn = Math.min(...arr), mx = Math.max(...arr), r = mx - mn || 1;
  const pts = arr.map((v, i) => `${(i / (arr.length - 1) * w).toFixed(1)},${(h - 2 - (v - mn) / r * (h - 4)).toFixed(1)}`).join(' ');
  return `<svg class="spk ${cls}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
function upColors(){
  document.documentElement.classList.toggle('usclr', S.upColor === 'us');
}

/* ================== 증시 탭 ================== */
let MK_MAP = null; // 마켓맵 타일 정보 (탭할 때)
function statusKo(s){ return s === 'OPEN' ? '장중' : s === 'CLOSE' ? '마감' : s === 'PREOPEN' ? '장 시작 전' : ''; }


function idxTile(x, big){
  const c = updn(x.pct);
  return `<a class="idx ${big ? 'ibig' : ''}" href="${esc(x.url || '#')}" target="_blank" rel="noopener">
    <div class="in">${esc(x.name)}<small>${statusKo(x.status)}</small></div>
    <div class="ip ${c}">${fmt(x.price)}</div>
    <div class="ic ${c}">${sgn(x.chg)} (${pctTxt(x.pct)})</div>${spark(x.spark, c, big ? 140 : 74, big ? 34 : 26)}</a>`;
}
function macroRow(x, unit = '', dec = 2, bp){
  if (!x) return '';
  const c = updn(x.pct ?? x.chg);
  return `<div class="mrw"><span class="mn">${esc(x.name)}</span><span class="mv">${fmt(x.price, dec)}${unit}</span>
    <span class="mc ${c}">${bp ? sgn(x.chg * 100, 1) + 'bp' : pctTxt(x.pct)}</span></div>`;
}

function treemap(items, W, H){
  const total = items.reduce((a, b) => a + b.v, 0);
  if (!total || W <= 0 || H <= 0) return [];
  const scale = W * H / total;
  let rest = items.map(it => ({...it, a: it.v * scale})), x = 0, y = 0, w = W, h = H;
  const out = [], worst = (row, len) => {
    const s = row.reduce((a, b) => a + b.a, 0), mx = Math.max(...row.map(r => r.a)), mn = Math.min(...row.map(r => r.a));
    return Math.max(len * len * mx / (s * s), (s * s) / (len * len * mn));
  };
  while (rest.length){
    const len = Math.min(w, h); let row = [rest[0]], i = 1;
    while (i < rest.length && worst(row.concat(rest[i]), len) <= worst(row, len)){ row.push(rest[i]); i++; }
    const s = row.reduce((a, b) => a + b.a, 0);
    if (w >= h){ const rw = s / h; let yy = y; for (const r of row){ const rh = r.a / rw; out.push({...r, x, y: yy, w: rw, h: rh}); yy += rh; } x += rw; w -= rw; }
    else { const rh = s / w; let xx = x; for (const r of row){ const r2 = r.a / rh; out.push({...r, x: xx, y, w: r2, h: rh}); xx += r2; } y += rh; h -= rh; }
    rest = rest.slice(row.length);
  }
  return out;
}
function heat(p){
  const i = Math.min(Math.abs(p || 0) / 4, 1);
  if (Math.abs(p || 0) < 0.05) return ['var(--flat-bg)', 'var(--ink)'];
  const up = S.upColor === 'us' ? 150 : 4, dn = S.upColor === 'us' ? 4 : 214, hue = p > 0 ? up : dn;
  const dark = matchMedia('(prefers-color-scheme: dark)').matches;
  const L = dark ? 26 + 14 * i : 88 - 40 * i;
  return [`hsl(${hue} ${p > 0 ? 62 : 58}% ${L}%)`, (dark || i > 0.55) ? '#fff' : 'var(--ink)'];
}
let mapW = 0, mapT;   // 마켓맵 너비 (폴드 접고 펼칠 때만 다시 그리기)
function renderMap(M, mkt){
  const box = $('#mkMap'); if (!box) return;
  const list = mkt === 'kr' ? (M.kr?.map || []).filter(x => x.cap) : (M.us?.map || []);
  if (!list.length){ box.innerHTML = '<div class="empty" style="padding:30px">데이터가 없어요</div>'; return; }
  const W = box.clientWidth || 340, H = Math.round(Math.min(460, Math.max(300, W * 1.05))); mapW = W;
  box.style.height = H + 'px';
  const groups = {};
  list.forEach(x => (groups[x.sector] ||= []).push(x));
  const secs = Object.entries(groups).map(([name, L]) => ({name, L, v: L.reduce((a, b) => a + Math.pow(b.cap, 0.8), 0)})).sort((a, b) => b.v - a.v);
  MK_MAP = [];
  let html = '';
  for (const sr of treemap(secs, W, H)){
    const head = sr.w > 54 && sr.h > 44 ? 15 : 0;
    html += `<div class="sec" style="left:${sr.x}px;top:${sr.y}px;width:${sr.w}px;height:${sr.h}px">${head ? `<span class="sl">${esc(sr.name)}</span>` : ''}</div>`;
    const tiles = treemap(sr.L.map(s => ({...s, v: Math.pow(s.cap, 0.8)})).sort((a, b) => b.v - a.v), sr.w - 2, sr.h - head - 2);
    for (const t of tiles){
      const [bg, fg] = heat(t.pct), mn = Math.min(t.w, t.h), i = MK_MAP.push(t) - 1;
      const fs = Math.max(8.5, Math.min(15, mn / 3.6));
      const lbl = mn >= 26 && t.w >= 34 ? `<b style="font-size:${fs}px">${esc(t.name)}</b>${mn >= 34 ? `<i style="font-size:${Math.max(8, fs - 2)}px">${pctTxt(t.pct)}</i>` : ''}` : '';
      html += `<button class="tile" data-i="${i}" style="left:${sr.x + 1 + t.x}px;top:${sr.y + head + 1 + t.y}px;width:${Math.max(0, t.w - 1)}px;height:${Math.max(0, t.h - 1)}px;background:${bg};color:${fg}">${lbl}</button>`;
    }
  }
  box.innerHTML = html;
}
function topRows(L, mkt){
  if (!L || !L.length) return '<div class="empty" style="padding:24px">데이터가 없어요</div>';
  return L.map((x, i) => {
    const c = updn(x.pct);
    const url = mkt === 'kr' ? `https://m.stock.naver.com/domestic/stock/${x.code}/total` : `https://finance.yahoo.com/quote/${encodeURIComponent((x.sym || '').replace('/', '-'))}`;
    return `<a class="trow" href="${url}" target="_blank" rel="noopener"><span class="rk">${i + 1}</span>
      <span class="tn">${esc(x.name)}<small>${mkt === 'kr' ? (x.mkt === 'KOSDAQ' ? '코스닥' : '코스피') : esc(x.sym)}</small></span>
      <span class="tp">${mkt === 'kr' ? fmt(x.price, 0) + '원' : '$' + fmt(x.price)}<small>${mkt === 'kr' ? krVal(x.val) : usVal(x.val)}</small></span>
      <span class="tc ${c}">${pctTxt(x.pct)}</span></a>`;
  }).join('');
}
function calRows(M){
  const now = Date.now() - 2 * 3600e3;
  const ev = (M.calendar || []).filter(e => new Date(e.t) >= now);
  const ea = M.earnings || [];
  let html = '';
  if (ev.length){
    let lastDay = '';
    html += ev.slice(0, 14).map(e => {
      const d = new Date(e.t), key = `${d.getMonth() + 1}/${d.getDate()} (${'일월화수목금토'[d.getDay()]})`;
      const head = key !== lastDay ? `<div class="cday">${key}${d.toDateString() === new Date().toDateString() ? ' · 오늘' : ''}</div>` : '';
      lastDay = key;
      return head + `<div class="crow"><span class="ct">${hhmm(e.t)}</span><span class="cf">${e.flag}</span>
        <span class="cn">${esc(e.ko || e.en)}${e.imp === 'High' ? ' <b class="imp">중요</b>' : ''}<small>${[e.a && '발표 ' + e.a, e.f && '예상 ' + e.f, e.p && '이전 ' + e.p].filter(Boolean).join(' · ')}</small></span></div>`;
    }).join('');
  } else html += '<div class="why" style="padding:6px 2px">이번 주 남은 주요 일정이 없어요</div>';
  if (ea.length){
    html += `<div class="cday">💼 미국 실적 발표 (시총 300억 달러 이상)</div>` + ea.slice(0, 10).map(e =>
      `<div class="crow"><span class="ct">${e.date.slice(5).replace('-', '/')}</span><span class="cf">🇺🇸</span><span class="cn">${esc(e.name)} <small style="display:inline">${esc(e.sym)} ${e.time ? '· ' + e.time : ''}</small>
       <small>${e.eps ? `EPS ${esc(e.eps)} (예상 ${esc(e.est)})` : e.est ? `예상 EPS ${esc(e.est)}` : ''}</small></span></div>`).join('');
  }
  return html;
}

async function renderMarket(force){
  upColors();
  const el = $('#mkBody');
  let M = dcLoad('market')?.data;
  if (!M || force){
    if (!M) el.innerHTML = '<div class="empty"><div class="e">📈</div>시장 데이터를 불러오는 중이에요…</div>';
    try { M = await loadData('market', force); } catch(e){ if (!M){ el.innerHTML = '<div class="empty"><div class="e">📡</div>데이터를 불러오지 못했어요.<br>인터넷 연결을 확인해 주세요.</div>'; return; } }
  } else if (needsFeedCheck('market')) loadData('market', true).then(() => renderMarket()).catch(() => {});
  updateFeedLabel('market', M);
  const mac = M.macro || {}, find = (cat, id) => (mac[cat] || []).find(x => x.id === id);
  const brief = (M.brief && M.brief.length) ? M.brief : ruleMarketBrief(M);
  const regions = ['미국', '아시아', '유럽'];
  const inv = M.kr?.investor || {};
  const invRow = (k, lab) => { const v = inv[k]; if (!v) return '';
    const mx = Math.max(1, ...['personal', 'foreign', 'inst'].map(z => Math.abs(v[z] || 0)));
    return `<div class="invh">${lab}</div>` + [['개인', 'personal'], ['외국인', 'foreign'], ['기관', 'inst']].map(([n, z]) => `<div class="inv"><span>${n}</span>
      <span class="bar"><i class="${updn(v[z])}" style="width:${Math.abs(v[z] || 0) / mx * 50}%;${(v[z] || 0) >= 0 ? 'left:50%' : `right:50%`}"></i></span>
      <b class="${updn(v[z])}">${sgn(v[z], 0)}억</b></div>`).join(''); };
  const usd = find('exchange', 'FX_USDKRW');
  const coins = (M.crypto?.coins || []).map(c => {
    const kp = c.krw && usd ? (c.krw / (c.price * usd.price) - 1) * 100 : null;
    return `<div class="mrw"><span class="mn">${esc(c.sym)} <small>${esc(c.name)}</small></span>
      <span class="mv">$${fmt(c.price, c.price < 10 ? 3 : c.price < 1000 ? 2 : 0)}${c.krw ? `<small>${fmt(c.krw, c.krw < 1000 ? 1 : 0)}원${kp != null ? ` · 김프 ${kp >= 0 ? '+' : ''}${kp.toFixed(1)}%` : ''}</small>` : ''}</span>
      <span class="mc ${updn(c.pct)}">${pctTxt(c.pct)}</span></div>`; }).join('');
  const fg = M.crypto?.fg;
  const mkt = S.mapMkt || S.mkt || 'kr', tk = S.topKind || 'value', tm = S.topMkt || S.mkt || 'kr';
  el.innerHTML = `<div class="cols"><div class="col">
    <section class="card mbrief"><div class="tt">📌 시장 한눈에 <span class="badge">${M.ai && M.brief?.length ? 'AI 요약' : '자동 정리'}</span></div>
      <ul>${brief.map(l => `<li>${l}</li>`).join('')}</ul></section>
    ${commentaryCard(M)}
    <section class="card"><h2>🇰🇷 국내</h2><div class="idxg">${(M.kr?.indices || []).map(x => idxTile(x, true)).join('')}</div>
      ${inv.KOSPI ? `<div class="invbox">${invRow('KOSPI', '코스피 투자자별 순매수')}${invRow('KOSDAQ', '코스닥')}</div>` : ''}</section>
    <section class="card"><h2>🌏 해외 지수</h2>${regions.map(r => {
      const L = (M.world || []).filter(x => x.region === r); if (!L.length) return '';
      return `<div class="rg">${r}</div><div class="idxg sm">${L.map(x => idxTile(x)).join('')}</div>`; }).join('')}</section>
    <section class="card"><h2>💱 환율 · 금리 · 원자재</h2>
      ${walletLine(mac)}
      <div class="mgrid">
        <div><div class="rg">환율</div>${(mac.exchange || []).map(x => macroRow(x, x.id === '.DXY' ? '' : '원', x.id === '.DXY' ? 2 : 2)).join('')}</div>
        <div><div class="rg">국채 10년물 금리</div>${(mac.bond || []).map(x => macroRow({...x, name: x.name.replace(' 국채 10년', '')}, '%', 3, true)).join('')}</div>
        <div><div class="rg">원자재</div>${[...(mac.energy || []).filter(x => ['CLcv1', 'LCOcv1', 'NGcv1'].includes(x.id)), ...(mac.metals || []).filter(x => x.id !== 'M04020000')].map(x => macroRow(x, '', 2)).join('')}</div>
        <div><div class="rg">기준금리</div>${(mac.standardInterest || []).map(x => `<div class="mrw"><span class="mn">${esc(x.name.replace('미국연방준비은행', '미국 연준'))}</span><span class="mv">${fmt(x.price, 2)}%</span><span class="mc fl"></span></div>`).join('')}</div>
      </div></section>
    <section class="card"><h2>🪙 코인 ${fg ? `<span class="fgb">공포탐욕 ${fg.value} · ${FG_KO(fg.value)}</span>` : ''}</h2>${coins}</section>
    </div><div class="col">
    <section class="card"><div class="mhead"><h2>🗺️ 마켓맵</h2><div class="seg2" id="mapTabs"><button data-m="kr" class="${mkt === 'kr' ? 'on' : ''}">국내</button><button data-m="us" class="${mkt === 'us' ? 'on' : ''}">미국</button></div></div>
      <div class="why" style="margin:0 0 8px">크기는 시가총액, 색은 오늘 등락률이에요 · 칸을 누르면 자세히</div>
      <div class="tmap" id="mkMap"></div><div class="tmleg"><span class="dn">−4%</span><span class="lg"></span><span class="up">+4%</span></div></section>
    <section class="card"><div class="mhead"><h2>🔥 인기 TOP 10</h2><div class="seg2" id="topMkt"><button data-m="kr" class="${tm === 'kr' ? 'on' : ''}">국내</button><button data-m="us" class="${tm === 'us' ? 'on' : ''}">미국</button></div></div>
      <div class="variants" id="topKind" style="margin:4px 0 10px"><button data-k="value" class="${tk === 'value' ? 'on' : ''}">💰 거래대금</button><button data-k="up" class="${tk === 'up' ? 'on' : ''}">🔺 상승</button><button data-k="down" class="${tk === 'down' ? 'on' : ''}">🔻 하락</button></div>
      <div id="topList">${topRows(((tm === 'kr' ? M.kr : M.us)?.top || {})[tk], tm)}</div>
      <div class="why" style="margin:8px 0 0;font-size:12.5px">${tm === 'kr' ? '상승·하락은 거래대금 100억 원 이상 종목 기준' : '상승·하락은 시가총액 50억 달러 이상 종목 기준'}</div></section>
    <section class="card"><h2>📅 이번 주 경제 일정</h2>${calRows(M)}</section>
    </div></div>
    <p class="disc">투자 참고용이며 투자 권유가 아니에요. 데이터는 네이버 증권·Nasdaq·CoinGecko·Upbit·ForexFactory 등 무료 공개 자료이고 15분 이상 늦을 수 있어요.</p>`;
  renderMap(M, mkt);
  trackDaily('tab/market', '증시 탭');
}
document.addEventListener('click', e => {
  const t = e.target.closest('#mapTabs button'); if (t){ S.mapMkt = t.dataset.m; save(); renderMarket(); return; }
  const tm = e.target.closest('#topMkt button'); if (tm){ S.topMkt = tm.dataset.m; save(); renderMarket(); return; }
  const tk = e.target.closest('#topKind button'); if (tk){ S.topKind = tk.dataset.k; save(); renderMarket(); return; }
  const tile = e.target.closest('#mkMap .tile');
  if (tile && MK_MAP){
    const x = MK_MAP[+tile.dataset.i], kr = !!x.code;
    $('#tipBox').innerHTML = `<b>${esc(x.name)}</b> <span class="${updn(x.pct)}">${pctTxt(x.pct)}</span><br>
      <small>${kr ? fmt(x.price, 0) + '원 · 시총 ' + krCap(x.cap) + ' · 거래대금 ' + krVal(x.val) : '$' + fmt(x.price) + ' · 시총 ' + usVal(x.cap) + ' · ' + esc(x.sector)}</small>
      <a href="${kr ? `https://m.stock.naver.com/domestic/stock/${x.code}/total` : `https://finance.yahoo.com/quote/${encodeURIComponent(x.sym.replace('/', '-'))}`}" target="_blank" rel="noopener">자세히 보기 ›</a>`;
    $('#tipBox').classList.add('on'); clearTimeout(renderMarket.tt); renderMarket.tt = setTimeout(() => $('#tipBox').classList.remove('on'), 4500);
  }
});
addEventListener('resize', () => { clearTimeout(mapT); mapT = setTimeout(() => {
  const box = $('#mkMap'); if (!box || !$('#v-market')?.classList.contains('on') || Math.abs(box.clientWidth - mapW) < 4) return;
  const M = dcLoad('market')?.data; if (M) renderMap(M, S.mapMkt || S.mkt || 'kr'); }, 150); });

/* ---- AI 시장 해설 ---- */
function commentaryCard(M){
  const c = M.commentary; if (!c || !(c.paragraphs || []).length) return '';
  const P = c.paragraphs;
  return `<section class="card note mcom"><div class="tt">🧭 오늘의 시장 해설 <span class="badge">AI</span></div>
    ${c.headline ? `<h3 class="ntitle">${esc(c.headline)}</h3>` : ''}
    <p class="np">${esc(P[0])}</p>
    ${P.length > 1 || (c.watch || []).length ? `<details class="nread"><summary><span class="c">이어서 읽기 ▾</span><span class="o">접기 ▴</span></summary>
      ${P.slice(1).map(p => `<p class="np">${esc(p)}</p>`).join('')}
      ${(c.watch || []).length ? `<div class="nkw-h">👀 앞으로 볼 것</div><ul class="nsum">${c.watch.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}</details>` : ''}
  </section>`;
}
