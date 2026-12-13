/* ⛳ 골프장 — 검색(한글·영문·초성·별칭·지역), 내 주변 골프장, 라운딩 카드
   데이터는 golfdb.js(약 80KB)를 처음 검색할 때 불러와요. 계산은 core.js의 golfDay() */

/* ---- DB 불러오기 ---- */
let golfP = null, GOLF_IDX = null;
function loadGolf(){
  if (window.GOLF) return Promise.resolve(golfIndex());
  return golfP ||= new Promise(res => {
    const sc = document.createElement('script'); sc.src = 'golfdb.js';
    sc.onload = () => res(golfIndex()); sc.onerror = () => { golfP = null; res(null); };
    document.head.appendChild(sc);
  });
}
const CHO_LIST = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const choOf = s => [...s].map(c => { const k = c.charCodeAt(0) - 0xAC00; return k >= 0 && k < 11172 ? CHO_LIST[Math.floor(k / 588)] : c; }).join('');
// 이름 비교용: 소문자, 기호·띄어쓰기 없애고 흔한 꼬리말은 같은 말로
const gNorm = s => String(s || '').toLowerCase()
  .replace(/c\.\s*c\.?|country\s*club|컨트리\s*클럽|칸트리\s*클럽|컨트리|칸트리|구락부/g, 'cc')
  .replace(/g\.\s*c\.?|golf\s*club|골프\s*클럽/g, 'gc')
  .replace(/[\s.·,&()'\-_/]+|㈜/g, '');
const GENERIC = /^(골프장?|골프클럽|골프코스|골프리조트|cc|gc|golf|course|club|resort|퍼블릭|public|대중제?|회원제?)$/;
const gCore = s => gNorm(s).replace(/(cc|gc|골프장|골프리조트|골프앤리조트|골프|리조트|퍼블릭|대중제|대중형|회원제|golf|resort|links|public|club)/g, '');
function golfIndex(){
  if (GOLF_IDX) return GOLF_IDX;
  return (GOLF_IDX = window.GOLF.map((r, id) => {
    const [name, en, alias, addr, holes, type, lat, lon, exact] = r;
    const names = [name, en, ...String(alias || '').split('|')].filter(Boolean);
    return {id, name, en, alias, addr, holes, type, lat, lon, exact,
      keys: names.map(gNorm), cores: names.map(gCore).filter(Boolean), cho: choOf(gNorm(name)), addrN: gNorm(addr)};
  }));
}

// 두 글자씩 겹치는 비율 (영문 오타 허용)
function bigram(a, b){
  if (a.length < 2 || b.length < 2) return 0;
  const A = new Map(); for (let i = 0; i < a.length - 1; i++){ const k = a.slice(i, i + 2); A.set(k, (A.get(k) || 0) + 1); }
  let hit = 0; for (let i = 0; i < b.length - 1; i++){ const k = b.slice(i, i + 2), n = A.get(k); if (n){ hit++; A.set(k, n - 1); } }
  return 2 * hit / (a.length + b.length - 2);
}

function golfSearch(q, limit = 12){
  const idx = GOLF_IDX; if (!idx) return [];
  const toks = q.trim().split(/\s+/).map(gNorm).filter(t => t && !GENERIC.test(t));
  const qn = gNorm(q), qc = gCore(q), isCho = /^[ㄱ-ㅎ]+$/.test(qn);
  const golfWord = /골프|cc|gc|golf|c\.c|g\.c|컨트리|클럽|club/i.test(q);
  if (!qn) return [];
  const out = [];
  for (const g of idx){
    let s = 0;
    if (isCho){ if (qn.length >= 2 && g.cho.includes(qn)) s = g.cho.startsWith(qn) ? 70 : 55; }
    else {
      for (let k = 0; k < g.keys.length; k++){
        const key = g.keys[k], w = k === 0 ? 0 : k === 1 ? 2 : 4;
        if (key === qn) s = Math.max(s, 100 - w);
        else if (key.startsWith(qn)) s = Math.max(s, 90 - w);
        else if (qn.length >= 2 && key.includes(qn)) s = Math.max(s, 80 - w);
      }
      if (qc.length >= 2) for (const c of g.cores){ if (c === qc) s = Math.max(s, 95); else if (c.startsWith(qc)) s = Math.max(s, 85); else if (c.includes(qc)) s = Math.max(s, 75); }
      // 여러 낱말: 모두 이름·주소에 들어 있으면 ("제주 골프", "용인 레이크")
      if (!s && toks.length && toks.every(t => g.keys.some(k => k.includes(t)) || g.addrN.includes(t))) s = toks.some(t => g.keys.some(k => k.includes(t))) ? 68 : golfWord ? 50 : 0;
    }
    if (s) out.push({g, s});
  }
  // 결과가 없으면 영문 오타 허용
  if (!out.length && /^[a-z0-9]{4,}$/.test(qn)) for (const g of idx){
    const b = Math.max(...g.keys.slice(1).concat(g.keys[0]).map(k => Math.max(bigram(qn, k), bigram(qc, gCore(k)))));
    if (b >= 0.55) out.push({g, s: b * 60});
  }
  out.sort((a, b) => b.s - a.s || a.g.name.length - b.g.name.length);
  return out.slice(0, limit).map(x => golfResult(x.g));
}
const golfResult = (g, dist) => ({name: g.name, full: g.addr, lat: g.lat, lon: g.lon, golf: {id: g.id, en: g.en, holes: g.holes, type: g.type, exact: g.exact}, dist,
  sub: [g.en, g.holes ? `${g.holes}홀` : '', g.type].filter(Boolean).join(' · ')});
const kmTo = (a, b, c, d) => { const r = Math.PI / 180, x = (d - b) * r * Math.cos((a + c) / 2 * r), y = (c - a) * r; return 6371 * Math.hypot(x, y); };
function golfNear(lat, lon, n = 15){
  const idx = GOLF_IDX; if (!idx) return [];
  return idx.map(g => [g, kmTo(lat, lon, g.lat, g.lon)]).sort((a, b) => a[1] - b[1]).slice(0, n).map(([g, d]) => golfResult(g, d));
}
const fmtKm = d => d < 1 ? `${Math.round(d * 1000)}m` : `${d < 10 ? d.toFixed(1) : Math.round(d)}km`;

// 검색 결과 한 줄
const golfRow = (x, i) => `<button class="result gres" data-i="${i}"><span class="gflag" aria-hidden="true">⛳</span>
  <span class="gtx"><b>${esc(x.name)}</b><span class="gsub">${esc(x.sub)}</span><span class="gaddr">${esc(x.full)}</span></span>${x.dist != null ? `<span class="gdist">${fmtKm(x.dist)}</span>` : ''}</button>`;

/* ---- 라운딩 카드 ---- */
let golfTee = {};   // 날짜별로 고른 티타임 (이번 실행 동안만)
const GOLF_COLORS = ['', 'var(--g1)', 'var(--g2)', 'var(--g3)', 'var(--g4)', 'var(--g5)'];
function golfRing(score, size = 88){
  const [lv] = GOLF_GRADE(score), r = size / 2 - 7, c = 2 * Math.PI * r;
  return `<svg class="gring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--line)" stroke-width="7"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${GOLF_COLORS[lv]}" stroke-width="7" stroke-linecap="round"
      stroke-dasharray="${(c * score / 100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>`;
}
const wRange = (a, b) => Math.round(a) === Math.round(b) ? `${Math.round(a)}` : `${Math.round(a)}~${Math.round(b)}`;
const teeLabel = t => Number.isInteger(t) ? `${t}시` : hh(t);
const hh = h => { const H = Math.floor(h), M = Math.round((h - H) * 60); return `${H}:${String(M).padStart(2, '0')}`; };

function renderGolf(){
  const el = document.getElementById('golfCard'), L = S.loc;
  if (!L || !L.golf){ el.hidden = true; return; }
  const date0 = (wx() || {}).D?.[day]?.date, bk = date0 && golfBookFor(L, date0);
  const g = golfDay(day, golfTee[date0] ?? (bk ? bookHour(bk) : null), bk ? bk.holes : undefined);
  if (!g){ el.hidden = true; return; }
  el.hidden = false;
  const r = g.sel, [lv, gl] = GOLF_GRADE(r.score), best = g.best, G = L.golf;
  const W = wx(), dt = new Date(g.date + 'T00:00');
  const dayWord = day === 0 ? '오늘' : day === 1 ? '내일' : `${dt.getMonth() + 1}/${dt.getDate()}(${WD[dt.getDay()]})`;
  // 주간 라운딩 지수 (가장 좋은 티타임 기준)
  const week = W.D.slice(0, 10).map(d => { const x = golfDay(d.i); return x ? {i: d.i, s: x.best.score, t: x.best.tee, dt: new Date(d.date + 'T00:00')} : null; }).filter(Boolean);
  const topDay = week.slice(0, 7).reduce((a, b) => !a || b.s > a.s ? b : a, null);
  const reason = r.why.length ? r.why.slice(0, 2).join(' · ') + ' 때문에 감점' : '라운딩하기 딱 좋은 날씨예요';
  const hs = r.hs;
  const tl = hs.map((x, k) => { const sc = r.sc[k].s, [l] = GOLF_GRADE(sc);
    return `<div class="gtc"><div class="gth">${x.hour}시</div>${wxIcon(sky({...x, n: 1}).kind, 28)}
      <div class="gta" style="--th:${hueOf(x.a).toFixed(0)}">${Math.round(x.a)}°</div>
      <div class="gtr">${x.mm >= 0.1 ? `<b>${r1(x.mm)}</b>` : x.p >= 20 ? `${x.p}%` : '<span class="dim0">–</span>'}</div>
      <div class="gtw ${x.w >= 6 ? 'strong' : x.w >= 4 ? 'mid' : ''}"><span class="arr" style="transform:rotate(${(x.dir + 180) % 360}deg)">↑</span>${Math.round(x.w)}${x.g >= 10 ? `<small>${Math.round(x.g)}</small>` : ''}</div>
      <i class="gtb" style="background:${GOLF_COLORS[l]}"></i></div>`; }).join('');
  const teeChips = g.tees.map(t => { const [l] = GOLF_GRADE(t.score);
    return `<button class="gtee ${t.tee === r.tee ? 'on' : ''} ${t.past ? 'past' : ''}" data-tee="${t.tee}" aria-pressed="${t.tee === r.tee}">
      <span class="gtt">${teeLabel(t.tee)}</span><span class="gts" style="--c:${GOLF_COLORS[l]}">${t.score}</span>${t.tee === best.tee ? '<span class="gbest">추천</span>' : ''}${t.dark ? '<span class="gdark">🌙</span>' : ''}</button>`; }).join('');
  const meta = [G.holes ? `${G.holes}홀` : '', G.type, g.elev != null && g.elev >= 150 ? `해발 ${Math.round(g.elev)}m` : ''].filter(Boolean).join(' · ');
  const q = encodeURIComponent(L.name);
  el.innerHTML = `
    <div class="ghead">
      <div class="gtitle"><span class="gbadge">⛳ 라운딩</span><h2>${esc(L.name)}</h2>${G.en ? `<div class="gen">${esc(G.en)}</div>` : ''}<div class="gmeta">${esc(meta)}</div></div>
      <button class="icon-btn" id="golfShare" aria-label="동반자에게 라운딩 날씨 공유"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12"/><path d="M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg></button>
    </div>
    <div class="gscore">
      <div class="gring-w">${golfRing(r.score)}<div class="gnum"><b>${r.score}</b><span>${gl}</span></div></div>
      <div class="gsum">
        ${bk ? `<button class="gbook-on" id="golfBookEdit">📅 예약 ${esc(bk.time)} · ${bk.holes}홀${bk.memo ? ' · ' + esc(bk.memo) : ''}${bk.score0 != null && bk.score0 !== r.score && bookHour(bk) === r.tee ? ` · 저장할 때 ${bk.score0}점 → 지금 ${r.score}점` : ''}</button>` : ''}
        <div class="gsum-t">${dayWord} ${teeLabel(r.tee)} 티오프 <small>${g.holes <= 9 ? '9홀' : '18홀'} · ${hh(r.end)}쯤 끝나요</small></div>
        <div class="gsum-s">${esc(reason)}</div>
        <div class="gstats"><span>체감 <b>${g.A}°</b></span><span>바람 <b>${wRange(g.wAvg, g.wMax)}</b>m/s</span><span>${g.mm >= 0.1 ? `비 <b>${r1(g.mm)}</b>mm` : `강수 <b>${g.pMax}</b>%`}</span></div>
        ${best.tee !== r.tee ? `<button class="gjump" data-tee="${best.tee}">⭐ ${best.tee}시 티오프가 더 좋아요 (${best.score}점)</button>` : ''}
      </div>
    </div>
    ${bk ? '' : `<button class="gbook" id="golfBookNew">📅 이 날 라운딩 예약 저장 <small>· 캘린더에도 넣을 수 있어요</small></button>`}
    <div class="gsec">티타임별 라운딩 지수</div>
    <div class="gtees hscroll-row" id="golfTees">${teeChips}</div>
    <div class="gsun">🌅 일출 ${hh(g.sunrise)} · 🌇 일몰 ${hh(g.sunset)} · 마지막 ${g.holes <= 9 ? '9홀' : '18홀'} 티오프 약 ${g.lastTee}시</div>
    <div class="gsec">라운딩 시간 날씨</div>
    <div class="gtl"><div class="gtc glab"><div class="gth"></div><div style="height:28px"></div><div class="gta">체감</div><div class="gtr">비<small>mm</small></div><div class="gtw">바람<small>m/s</small></div><i class="gtb" style="background:none"></i></div><div class="gtl-s">${tl}</div></div>
    ${g.tips.length ? `<div class="gsec">라운딩 팁</div><div class="gtips">${g.tips.map(([e, t, p]) => `<div class="gtip ${p >= 2 ? 'warn' : ''}"><span class="ge">${e}</span><span>${t}</span></div>`).join('')}</div>` : ''}
    <div class="gsec">골프 옷차림</div>
    <div class="gwear">${g.outfit.wear.map(w => `<span>${esc(w)}</span>`).join('')}</div>
    <div class="gbag"><b>🎒 챙길 것</b> ${g.outfit.bag.map(esc).join(' · ')}</div>
    ${week.length > 1 ? `<div class="gsec">라운딩하기 좋은 날 <small>${topDay ? `· 7일 중 ${topDay.i === 0 ? '오늘' : topDay.i === 1 ? '내일' : `${topDay.dt.getDate()}일(${WD[topDay.dt.getDay()]})`} ${topDay.t}시가 가장 좋아요` : ''}</small></div>
    <div class="gweek">${week.map(w => { const [l] = GOLF_GRADE(w.s);
      return `<button class="gday ${w.i === day ? 'on' : ''}" data-d="${w.i}"><span>${w.i === 0 ? '오늘' : w.i === 1 ? '내일' : WD[w.dt.getDay()]}</span><i style="height:${Math.max(6, w.s * .42).toFixed(0)}px;background:${GOLF_COLORS[l]}"></i><b>${w.s}</b></button>`; }).join('')}</div>` : ''}
    <div class="gsec">코스 정보</div>
    <div class="ginfo"><div>📍 ${esc(L.full || '')}</div>${G.exact === 0 ? '<div class="gnote">위치는 골프장이 있는 읍·면·동 중심이에요 (날씨 차이는 거의 없어요)</div>' : ''}</div>
    <div class="glinks">
      <a class="glink" href="https://map.kakao.com/link/to/${q},${L.lat},${L.lon}" target="_blank" rel="noopener">🚗 카카오맵 길찾기</a>
      <a class="glink" href="https://map.naver.com/p/search/${q}" target="_blank" rel="noopener">🗺️ 네이버 지도</a>
      <a class="glink" href="https://search.naver.com/search.naver?query=${q}+%EC%98%88%EC%95%BD" target="_blank" rel="noopener">📅 예약·전화</a>
      <button class="glink" id="golfCopy">📋 주소 복사</button>
    </div>
    <div class="fcnote">라운딩 지수는 비·낙뢰·바람·체감온도·안개·미세먼지로 계산해요 · ${g.holes <= 9 ? '9홀 약 2시간 30분' : '18홀은 그늘집 포함 약 5시간'} 기준</div>`;
  const on = el.querySelector('.gtee.on'); if (on) on.scrollIntoView({inline: 'center', block: 'nearest'});
}

function golfShareText(){
  const L = S.loc, date0 = (wx() || {}).D?.[day]?.date, bk = date0 && golfBookFor(L, date0);
  const g = golfDay(day, golfTee[date0] ?? (bk ? bookHour(bk) : null), bk ? bk.holes : undefined); if (!g) return '';
  const r = g.sel, dt = new Date(g.date + 'T00:00'), [, gl] = GOLF_GRADE(r.score);
  const lines = [`⛳ ${L.name} ${dt.getMonth() + 1}/${dt.getDate()}(${WD[dt.getDay()]}) ${teeLabel(r.tee)} 티오프`,
    `라운딩 지수 ${r.score}점 (${gl}) · 체감 ${g.A}° · 바람 ${wRange(g.wAvg, g.wMax)}m/s · ${g.mm >= 0.1 ? `비 ${r1(g.mm)}mm` : `강수확률 ${g.pMax}%`}`,
    r.hs.filter((_, k) => k % 2 === 0).map(x => `${x.hour}시 ${Math.round(x.a)}° ${x.mm >= 0.1 ? '☔' : x.p >= 40 ? '🌂' : ''}💨${Math.round(x.w)}`).join(' / '),
    ...g.tips.filter(t => t[2] >= 1).slice(0, 3).map(t => `${t[0]} ${t[1]}`),
    `👕 ${g.outfit.wear.join(', ')}`, `🎒 ${g.outfit.bag.join(', ')}`, '— 모닝픽 https://morningpick.pages.dev/'];
  return lines.join('\n');
}

document.getElementById('golfCard').addEventListener('click', async e => {
  const t = e.target.closest('[data-tee]');
  if (t){ const W = wx(); golfTee[W.D[day].date] = +t.dataset.tee; renderGolf(); return; }
  const d = e.target.closest('.gday'); if (d){ selectDay(+d.dataset.d); return; }
  if (e.target.closest('#golfShare')){
    const text = golfShareText(); if (!text) return;
    track('golf/share', '골프 날씨 공유');
    if (navigator.share) try { await navigator.share({text}); return; } catch(err){ if (err.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); toast('라운딩 날씨를 복사했어요 · 단톡방에 붙여 넣어요'); } catch(err){ toast('복사하지 못했어요'); }
    return;
  }
  if (e.target.closest('#golfBookNew')) return openGolfBook(null);
  if (e.target.closest('#golfBookEdit')){ const W = wx(); return openGolfBook(golfBookFor(S.loc, W.D[day].date)); }
  if (e.target.closest('#golfCopy')){
    try { await navigator.clipboard.writeText(S.loc.full || S.loc.name); toast('주소를 복사했어요'); } catch(err){ toast('복사하지 못했어요'); }
  }
});

/* ---- 라운딩 예약: 저장 · 캘린더(.ics) · 다가오는 라운딩 ---- */
// S.golfBook = [{id, name, en, lat, lon, holes, golf, date:'YYYY-MM-DD', time:'HH:MM', memo, score0, at}]
const bookKey = b => `${(+b.lat).toFixed(3)},${(+b.lon).toFixed(3)}`;
const bookHour = b => +b.time.slice(0, 2) + +b.time.slice(3, 5) / 60;
function golfBookFor(L, date){ return (S.golfBook || []).find(b => b.date === date && bookKey(b) === locKey(L)); }
function golfBooksAhead(days = 14){
  const t = todayStr(), lim = new Date(t + 'T12:00'); lim.setDate(lim.getDate() + days);
  return (S.golfBook || []).filter(b => b.date >= t && b.date <= ymd(lim)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}
function pruneGolfBook(){
  const old = new Date(todayStr() + 'T12:00'); old.setDate(old.getDate() - 1);
  S.golfBook = (S.golfBook || []).filter(b => b.date >= ymd(old));
}
let bookEdit = null;
function openGolfBook(b){
  const L = S.loc, W = wx(), date = W && W.D[day] ? W.D[day].date : todayStr();
  const tee = golfTee[date] ?? (golfDay(day) || {best: {tee: 7}}).best.tee;
  bookEdit = b ? {...b} : {id: null, name: L.name, addr: L.full, en: L.golf.en, lat: L.lat, lon: L.lon, golf: L.golf, holes: L.golf.holes && L.golf.holes <= 9 ? 9 : 18,
    date, time: `${String(tee).padStart(2, '0')}:00`, memo: ''};
  $('#gbTitle').textContent = `${b ? '예약 고치기' : '라운딩 예약 저장'} · ${bookEdit.name}`;
  $('#gbDate').value = bookEdit.date; $('#gbTime').value = bookEdit.time; $('#gbMemo').value = bookEdit.memo || '';
  $('#gbDate').min = todayStr();
  renderGbHoles(); $('#gbDel').hidden = !b;
  openSheet('#golfBookSheet');
}
function renderGbHoles(){ document.querySelectorAll('#gbHoles button').forEach(x => x.classList.toggle('on', +x.dataset.h === bookEdit.holes)); }
document.getElementById('gbHoles').addEventListener('click', e => { const x = e.target.closest('button'); if (!x) return; bookEdit.holes = +x.dataset.h; renderGbHoles(); });
document.getElementById('gbSave').addEventListener('click', () => {
  const date = $('#gbDate').value, time = $('#gbTime').value;
  if (!date || !/^\d\d:\d\d$/.test(time)){ toast('날짜와 티오프 시각을 넣어 주세요'); return; }
  if (date < todayStr()){ toast('지난 날짜예요'); return; }
  Object.assign(bookEdit, {date, time, memo: $('#gbMemo').value.trim().slice(0, 80)});
  const W = wx(), i = W ? W.D.findIndex(d => d.date === date) : -1;
  const isHere = locKey(S.loc) === bookKey(bookEdit);
  if (isHere && i >= 0){ const g = golfDay(i, bookHour(bookEdit), bookEdit.holes); if (g) bookEdit.score0 = g.sel.score; }
  const isNew = !bookEdit.id;
  bookEdit.id ||= 'b' + Date.now().toString(36); bookEdit.at = Date.now();
  S.golfBook = (S.golfBook || []).filter(b => b.id !== bookEdit.id && !(b.date === bookEdit.date && bookKey(b) === bookKey(bookEdit)));
  S.golfBook.push(bookEdit); pruneGolfBook();
  if (isHere && i >= 0){ delete golfTee[date]; day = i; }
  save(); closeSheet(); render();
  toast('라운딩 예약을 저장했어요 ⛳'); if (isNew) track('golf/book', '골프 예약 저장');
});
document.getElementById('gbDel').addEventListener('click', () => {
  if (!confirm('이 라운딩 예약을 지울까요?')) return;
  S.golfBook = (S.golfBook || []).filter(b => b.id !== bookEdit.id); delete golfTee[bookEdit.date];
  save(); closeSheet(); render(); toast('예약을 지웠어요');
});
document.getElementById('gbIcs').addEventListener('click', () => {
  const date = $('#gbDate').value, time = $('#gbTime').value;
  if (!date || !time){ toast('날짜와 시각을 먼저 넣어 주세요'); return; }
  downloadIcs({...bookEdit, date, time, memo: $('#gbMemo').value.trim()});
});

// iCalendar: 한국 시각(Asia/Seoul, 서머타임 없음) · 전날 저녁·2시간 전 알림
function icsText(b){
  const esc2 = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const d = b.date.replace(/-/g, ''), [hh, mm] = b.time.split(':').map(Number);
  const len = GOLF_ROUND_H(b.holes) * 60 * (b.holes > 18 ? b.holes / 18 : 1);
  const end = new Date(`${b.date}T${b.time}:00`); end.setMinutes(end.getMinutes() + Math.round(len));
  const z = n => String(n).padStart(2, '0'), loc = n => `${n.getFullYear()}${z(n.getMonth() + 1)}${z(n.getDate())}T${z(n.getHours())}${z(n.getMinutes())}00`;
  const now = new Date(), stamp = `${now.getUTCFullYear()}${z(now.getUTCMonth() + 1)}${z(now.getUTCDate())}T${z(now.getUTCHours())}${z(now.getUTCMinutes())}${z(now.getUTCSeconds())}Z`;
  let desc = `${b.holes}홀 라운딩${b.memo ? ' · ' + b.memo : ''}`;
  const g = golfShareFor(b); if (g) desc += `\n\n${g}`;
  desc += '\n\n날씨는 모닝픽에서 다시 확인해요: https://morningpick.pages.dev/';
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Morningpick//Golf//KO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VTIMEZONE', 'TZID:Asia/Seoul', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:+0900', 'TZOFFSETTO:+0900', 'TZNAME:KST', 'END:STANDARD', 'END:VTIMEZONE',
    'BEGIN:VEVENT', `UID:${b.id || 'mp-' + d + hh + mm}@morningpick.pages.dev`, `DTSTAMP:${stamp}`,
    `DTSTART;TZID=Asia/Seoul:${d}T${z(hh)}${z(mm)}00`, `DTEND;TZID=Asia/Seoul:${loc(end)}`,
    `SUMMARY:${esc2('⛳ ' + b.name + ' ' + b.time + ' 티오프')}`, `LOCATION:${esc2(b.name + (b.addr ? ', ' + b.addr : ''))}`,
    `GEO:${(+b.lat).toFixed(5)};${(+b.lon).toFixed(5)}`, `DESCRIPTION:${esc2(desc)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:내일 라운딩 · 모닝픽에서 날씨 확인', 'TRIGGER:-PT14H', 'END:VALARM',
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:곧 티오프', 'TRIGGER:-PT2H', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'];
  // 75바이트 줄 접기 (UTF-8 글자 중간에서 자르지 않게)
  const enc = new TextEncoder(), fold = l => { const out = []; let cur = '', n = 0;
    for (const ch of l){ const w = enc.encode(ch).length; if (n + w > (out.length ? 74 : 75)){ out.push(cur); cur = ''; n = 0; } cur += ch; n += w; }
    out.push(cur); return out.join('\r\n '); };
  return lines.map(fold).join('\r\n') + '\r\n';
}
function golfShareFor(b){ // 지금 보는 골프장의 예보가 있으면 일정 메모에 한 줄 담아요
  if (!S.loc || locKey(S.loc) !== bookKey(b)) return '';
  const W = wx(), i = W ? W.D.findIndex(d => d.date === b.date) : -1; if (i < 0) return '';
  const g = golfDay(i, bookHour(b), b.holes); if (!g) return '';
  const now = new Date();
  return `${now.getMonth() + 1}/${now.getDate()} 기준 예보: 라운딩 지수 ${g.sel.score}점 · 체감 ${g.A}° · 바람 ${Math.round(g.wMax)}m/s · ${g.mm >= 0.1 ? `비 ${r1(g.mm)}mm` : `강수확률 ${g.pMax}%`}`;
}
function downloadIcs(b){
  const blob = new Blob([icsText(b)], {type: 'text/calendar;charset=utf-8'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `round-${b.date}.ics`;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  toast('캘린더 파일을 열어 일정에 추가해요'); track('golf/ics', '골프 캘린더');
}

// 홈 맨 위: 다가오는 라운딩 (2주 안)
function renderGolfBooks(){
  const el = document.getElementById('golfBooks'); if (!el) return;
  pruneGolfBook();
  const list = golfBooksAhead(14).filter(b => !(S.loc && locKey(S.loc) === bookKey(b) && (wx() || {}).D?.[day]?.date === b.date));
  if (!list.length){ el.hidden = true; return; }
  el.hidden = false;
  const t = new Date(todayStr() + 'T00:00');
  el.innerHTML = list.slice(0, 3).map(b => { const dd = Math.round((new Date(b.date + 'T00:00') - t) / 864e5), dt = new Date(b.date + 'T00:00');
    return `<button class="gbk" data-bid="${b.id}"><span class="gbk-d">${dd === 0 ? '오늘' : dd === 1 ? '내일' : 'D-' + dd}</span>
      <span class="gbk-t"><b>⛳ ${esc(b.name)}</b><span>${dt.getMonth() + 1}/${dt.getDate()}(${WD[dt.getDay()]}) ${b.time} 티오프 · ${b.holes}홀${b.memo ? ' · ' + esc(b.memo) : ''}</span></span>
      <span class="gbk-go">날씨 보기 ›</span></button>`; }).join('');
}
document.getElementById('golfBooks').addEventListener('click', e => {
  const x = e.target.closest('[data-bid]'); if (!x) return;
  const b = S.golfBook.find(y => y.id === x.dataset.bid); if (!b) return;
  goToBook(b);
});
function goToBook(b){
  let p = S.places.find(q => locKey(q) === bookKey(b));
  if (!p){ addPlace({name: b.name, full: b.addr || b.name, lat: b.lat, lon: b.lon, golf: b.golf}); p = S.places.find(q => locKey(q) === bookKey(b)); if (!p) return; }
  delete golfTee[b.date];
  if (S.locSel !== p.id) selectLoc(p.id);
  const W = wx(), i = W ? W.D.findIndex(d => d.date === b.date) : -1;
  if (i >= 0) selectDay(i); else toast('예보는 16일 앞까지만 있어요 · 가까워지면 다시 확인해요');
  document.getElementById('golfCard').scrollIntoView({behavior: 'smooth', block: 'start'});
}
