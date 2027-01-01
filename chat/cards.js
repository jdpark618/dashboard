/* 차트덱 챗봇 · 카드: 사이트 자료를 차트 · 목록 · 분석 문장으로
   글자는 모두 textContent 로만 넣음. 색은 widget.css 의 --cb-* 변수 */
const Cards = (() => {
  const { md, mdy, short, cut } = Deck;
  const NS = 'http://www.w3.org/2000/svg', MORE = 5;
  let ask = () => {}, mini = () => {};
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const sv = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const rk = v => v ? `${v}위` : '밖';
  /* 카드 단추: 지금 화면에서 그 게임 상세 · 메뉴를 엶 */
  function open(l) {
    if (l.game) { openGameDetail(l.game.name, { pkg: l.game.pkg, store: l.game.st, country: l.game.c }); if (l.tab) gdGo(l.tab); return; } mini();
    if (l.report != null) return COUNTRY === 'kr' && STORE === 'gp' ? openReport(l.report) : (rpState.week = l.report, setScope('kr', 'gp', 'report'));
    if (l.steam) { switchView('steam'); if (l.steam === 'tag') { const tab = n => { const b = document.querySelector('#stmTabs [data-t="tag"]'); b ? b.click() : n && setTimeout(tab, 200, n - 1); }; tab(40); } else if (l.steam !== true) STM.openGame(l.steam); return; }
    if (l.ads) { adsSel = l.ads; adsMedia = null; return COUNTRY === 'kr' && STORE === 'gp' ? switchView('ads') : setScope('kr', 'gp', 'ads'); }
    const k = l.go, biz = k.startsWith('biz:'); if (l.pick) taSel = l.pick; if (l.date) Object.assign(mvState, { c: l.c, date: l.date });
    if (k === 'global' && l.k) { glSetChart(l.k); if (l.st !== STORE) return setScope(l.st === 'gp' && COUNTRY === 'cn' ? 'kr' : COUNTRY, l.st, k); }
    if (l.c && (l.c !== COUNTRY || l.st !== STORE)) { const sec = biz ? k.slice(4) : k === 'monthly' ? k : ''; if (sec) mkSection = sec; return setScope(l.c, l.st, sec ? 'business' : k); }
    /^(biz:|ranking$|market$|monthly$)/.test(k) ? sbGo(k) : switchView(k); if (l.biz) setTimeout(() => document.querySelector('#nwSecs [data-s="biz"]')?.click(), 60);
  }
  const go = l => { if (l.u) { const a = el('a', 'cb-go', l.t); a.href = l.u; return a; } const b = el('button', 'cb-go', l.t || '차트덱에서 보기'); b.type = 'button'; b.onclick = () => open(l); return b; };

  function icon(url, name, px = 28) {
    const e = el('span', 'cb-ic'), none = () => { e.classList.add('none'); e.textContent = thumbCh(name); }; e.style.width = e.style.height = px + 'px'; e.setAttribute('aria-hidden', 'true'); if (!/^https?:/.test(url || '')) { none(); return e; }
    const load = again => {                                       // 사이트 목록과 같은 크기라 이미 받은 그림을 그대로 씀. 못 받으면 첫 글자로 두고 4초 뒤 한 번 더
      const i = new Image(); i.alt = ''; if (!again) { i.loading = 'lazy'; e.append(i); } i.onload = () => { if (again) { e.classList.remove('none'); e.replaceChildren(i); } }; i.onerror = () => { none(); if (!again) setTimeout(load, 4000, true); }; i.src = playIconSize(url, 128);
    }; load(); return e;
  }
  function shift(v) {                                           // 순위표에 적힌 변동 값 그대로: "-", "▲ 1", "▼ 2", "NEW"
    const e = el('span', 'cb-df'), s = String(v ?? '').trim();
    if (/new/i.test(s)) { e.classList.add('new'); e.textContent = 'NEW'; } else if (/^[▲▼]/.test(s)) { e.classList.add(s[0] === '▲' ? 'up' : 'dn'); e.textContent = s.replace(/\s+/g, ''); } else { e.classList.add('eq'); e.textContent = '-'; } return e;
  }
  const bold = (e, t) => { String(t).split('**').forEach((x, i) => x && e.append(i % 2 ? el('b', '', x) : document.createTextNode(x))); return e; };

  /* ── 순위 선 차트: 위가 1위, 100위 밖에서 선이 끊김 ── */
  function plot(series, { h = 132, marks = [], label } = {}) {
    const box = el('div', 'cb-plot'), M0 = series.map(s => new Map(s.days.map((d, i) => [d, s.v[i]]))); let D = [...new Set(series.flatMap(s => s.days))].sort();
    const from = D.findIndex(d => M0.some(m => m.get(d))); D = D.slice(Math.max(0, Math.min(from - 1, D.length - 14))); const n = D.length, V = M0.map(m => D.map(d => m.get(d) || 0));      // 순위가 생기기 전 빈 기간은 줄임
    const hi = Math.max(...V.flat(), 2), top = [5, 10, 20, 30, 50, 100].find(x => x >= hi) || 100, M = marks.filter(m => D.includes(m.d)), L = 28, R = 36, T = 9, B = M.length ? 32 : 20;
    const two = n > 1 && D[0].slice(0, 4) !== D[n - 1].slice(0, 4), day = d => two ? `${d.slice(2, 4)}/${md(d)}` : mdy(d);      // 해를 넘긴 차트는 날짜에 연도
    const tip = el('div', 'cb-tip'); tip.hidden = true; let W = 0, px;
    const y = v => T + (v - 1) / (top - 1) * (h - T - B);
    function draw() {
      const w = Math.round(box.clientWidth); if (!w || w === W) return; W = w; box.querySelector('svg')?.remove();
      const s = sv('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, role: 'img', 'aria-label': label || '' }), x = i => n < 2 ? (L + w - R) / 2 : L + i / (n - 1) * (w - L - R); px = x;
      for (const t of [1, Math.round(top / 2), top]) { s.append(sv('line', { x1: L, x2: w - R, y1: y(t), y2: y(t), class: 'g' })); const e = sv('text', { x: L - 6, y: y(t) + 4, 'text-anchor': 'end', class: 'ax' }); e.textContent = t; s.append(e); }
      [[0, 'start'], [n - 1, 'end']].slice(0, n > 1 ? 2 : 1).forEach(([i, a]) => { const e = sv('text', { x: x(i), y: h - 3, 'text-anchor': a, class: 'ax' }); e.textContent = day(D[i]); s.append(e); });
      M.forEach(m => { const c = x(D.indexOf(m.d)), b = h - 19; s.append(sv('path', { d: `M${c - 4} ${b}h8l-4 -7z`, class: 'mk' + (m.s === '중' ? ' mid' : '') })); });
      const ends = [];
      V.forEach((v, k) => {
        let d = '', pen = false; v.forEach((r, i) => { if (!r) { pen = false; return; } d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)} ${y(r).toFixed(1)}`; if (!pen && !v[i + 1]) d += 'h.01'; pen = true; });
        s.append(sv('path', { d, class: 'ln s' + series[k].tone, ...(series[k].dash ? { 'stroke-dasharray': '5 4' } : {}) })); const r = v.at(-1); if (r) ends.push({ k, r, y: y(r) });
      });
      ends.sort((a, b) => a.y - b.y); ends.forEach((e, i) => { e.t = i ? Math.max(e.y, ends[i - 1].t + 13) : e.y; }); const over = ends.length ? Math.max(0, ends.at(-1).t - (h - B + 4)) : 0;
      ends.forEach(e => { s.append(sv('circle', { cx: x(n - 1), cy: e.y, r: 4, class: 'dot s' + series[e.k].tone })); const t = sv('text', { x: w - R + 8, y: e.t - over + 4, class: 'en' }); t.textContent = `${e.r}위`; s.append(t); });
      s.append(sv('line', { x1: 0, x2: 0, y1: T - 3, y2: h - B + 3, class: 'cr' })); box.prepend(s);
    }
    const hide = () => { tip.hidden = true; box.classList.remove('on'); };
    const move = e => {
      if (!px) draw(); if (!px) return; const r = box.getBoundingClientRect(), k = r.width / W || 1, i = Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / k - L) / (W - L - R) * (n - 1)))), c = px(i), cr = box.querySelector('.cr'); cr.setAttribute('x1', c); cr.setAttribute('x2', c); box.classList.add('on');
      tip.replaceChildren(el('b', '', day(D[i]))); series.forEach((s, j) => { const p = el('p'); p.append(el('i', 'k s' + s.tone), el('span', '', cut(short(s.name), 12)), el('em', '', rk(V[j][i]))); tip.append(p); });
      M.filter(m => m.d === D[i]).slice(0, 1).forEach(m => tip.append(el('small', '', `업데이트${m.s ? `(${m.s})` : ''} · ${cut(m.t, 40)}`))); tip.hidden = false; const tw = tip.offsetWidth; tip.style.left = Math.max(0, Math.min(W - tw, c < W / 2 ? c + 10 : c - tw - 10)) + 'px';
    };
    box.append(tip); box.addEventListener('pointermove', move); box.addEventListener('pointerdown', move); box.addEventListener('pointerleave', hide); new ResizeObserver(draw).observe(box); return box;
  }
  const legend = (S, mk) => { const e = el('div', 'cb-lg'); S.forEach(s => { const i = el('span'); i.append(el('i', 'k s' + s.tone), document.createTextNode(cut(short(s.name), 16))); e.append(i); }); if (mk) { const i = el('span'); i.append(el('i', 'tri'), document.createTextNode('업데이트')); e.append(i); } return e; };
  /* 줄 여러 개 → 처음 몇 개만, 나머지는 더 보기 */
  function more(list, mk, { n = MORE, box = el('div', 'cb-rows') } = {}) {
    const rest = list.length - n > 1 ? list.length - n : 0; list.forEach((r, i) => { const e = mk(r, i); if (rest && i >= n) e.hidden = true; box.append(e); });
    if (rest) { const b = el('button', 'cb-more', `${rest}개 더 보기`); b.type = 'button'; b.onclick = () => { const on = b.dataset.open = b.dataset.open ? '' : '1'; [...box.children].forEach((e, i) => { if (e !== b && i >= n) e.hidden = !on; }); b.textContent = on ? '접기' : `${rest}개 더 보기`; const L = b.closest('.cb-log'); if (!on && L && b.getBoundingClientRect().top < L.getBoundingClientRect().top + 60) b.scrollIntoView({ block: 'end' }); }; box.append(b); }
    return box;
  }
  /* q 가 있으면 그 말을 다시 물음 (hint = 어느 게임인지), u 가 있으면 그 주소로 감 (지금 창에서. 돌아오면 대화는 chat.js 가 되살림) */
  function row(r) {
    const u = /^https:\/\//.test(r.u || ''), b = el(r.q ? 'button' : u ? 'a' : 'div', 'cb-row' + (r.me ? ' me' : '') + (r.wrap ? ' wrap' : '')); if (r.q) { b.type = 'button'; b.onclick = () => ask(r.q, r.hint); } else if (u) { b.href = r.u; }
    b.title = r.name; if (r.ic !== undefined) b.append(icon(r.ic, r.name)); const t = el('span', 'cb-nm'), s = el('small'); t.append(el('b', '', r.name)); if (r.chip) s.append(el('i', 'cb-chip' + (r.hot ? ' hot' : ''), r.chip)); if (r.sub) s.append(document.createTextNode(r.sub)); if (s.childNodes.length) t.append(s); b.append(t);
    const v = el('span', 'cb-v'); if (r.val != null) v.append(el('b', '', r.val)); else if (r.rank) v.append(el('b', '', rk(r.rank))); if (r.note) v.append(el('small', '', r.note)); else if (r.chg != null) v.append(shift(r.chg)); if (v.childNodes.length) b.append(v); return b;
  }
  /* 사이트의 분석 문장: 물음 → 결론 → 근거 → 해석 */
  function story(b) {
    const e = el('div', 'cb-sy'); if (b.q) e.append(el('h5', '', b.q.replace(/\*\*/g, ''))); if (b.c) e.append(bold(el('p', 'c'), b.c)); if (b.ev?.length) { const u = el('ul'); b.ev.forEach(x => u.append(bold(el('li'), x))); e.append(u); } if (b.i) e.append(bold(el('p', 'i'), b.i)); return e;
  }
  function bars(rows, tone) {
    const f = el('div', 'cb-bars' + (rows[0]?.n ? ' co' : '')), hi = Math.max(...rows.map(r => r.v), 1);
    return more(rows, r => { const e = el('div', 'cb-bar'), t = el('span', 't'), i = el('i', 's' + tone), nm = el('span', 'n', r.t); nm.title = r.t; i.style.width = Math.max(1.5, r.v / hi * 100) + '%'; t.append(i); e.append(nm, t, el('b', '', `${r.v.toFixed(r.v < 10 ? 1 : 0)}%`)); if (r.n) e.append(el('em', '', r.n)); else if (r.d != null) e.append(el('em', Math.abs(r.d) < .05 ? '' : r.d > 0 ? 'up' : 'dn', Math.abs(r.d) < .05 ? '±0' : `${r.d > 0 ? '+' : '-'}${Math.abs(r.d).toFixed(1)}`)); return e; }, { n: 8, box: f });
  }

  /* 광고 소재를 누르면 마케팅 추적과 같은 '크게 보기' 창. ← → 는 이 카드의 같은 매체 소재끼리 넘김. Ctrl · Shift 를 누른 채 누르면 원본 광고 */
  async function zoom(items, x, e) {
    if (e.classList.contains('wait')) return; e.classList.add('wait');
    const k = x.m === 'Meta' ? 'meta' : 'google', L = items.filter(i => i.m === x.m && i.pkg), P = [...new Set(L.map(i => i.pkg))], file = u => String(u || '').split('/').pop(), M = new Map(await Promise.all(P.map(async p => [p, await Deck.creatives(p).then(b => b.P[k].items, () => [])])));
    /* 같은 이미지를 여러 소재가 함께 쓰면 집행 일수가 가장 가까운 것 */
    const T = L.map(i => { const A = M.get(i.pkg), far = c => Math.abs((c.dur || 0) - (i.days || 0)); return { i, c: i.url && A.find(c => c.url === i.url) || i.img && A.filter(c => file(c.thumb) === file(i.img)).sort((a, b) => far(a) - far(b))[0] }; }).filter(t => t.c), n = T.findIndex(t => t.i === x); e.classList.remove('wait');
    if (n < 0) { if (x.url) location.href = x.url; else open({ ads: x.pkg }); return; } if (!e.isConnected) return;
    ADS_MEDIA['cb-' + k] = { k, L: T.map(t => t.c) }; adsMediaOpen('cb-' + k, n); const pop = document.getElementById('adsMediaPop');
    /* 여러 게임의 소재를 넘겨 볼 때는 어느 게임인지 함께. 닫으면 누른 소재로 돌아옴 */
    const seen = () => { if (pop.classList.contains('hidden')) { ob.disconnect(); if (e.isConnected) e.focus({ preventScroll: true }); return; } const h = P.length > 1 && adsMediaCur && pop.querySelector('[role="dialog"] span.muted'), g = h && T[adsMediaCur.i]?.i.copy; if (g && !h.dataset.g) { h.dataset.g = '1'; h.append(` · ${g}`); } }, ob = new MutationObserver(seen); ob.observe(pop, { childList: true, attributes: true, attributeFilter: ['class'] }); seen();
  }

  const B = {
    /* 게임 한 칸: 지금 순위와 변동, 날짜별 순위 선 */
    game(c) {
      const f = document.createDocumentFragment(), g = el('div', 'cb-st');
      c.stats.forEach(s => { const e = el('div', s.k), v = el('p'); v.append(el('b', '', s.v)); if (s.chg != null) v.append(shift(s.chg)); else if (s.note) v.append(el('span', 'cb-df', s.note)); e.append(el('span', '', s.t), v); g.append(e); }); f.append(g);
      const S = c.series.filter(s => s.v.some(Boolean)).map(s => ({ ...s, tone: s.k })), M = (c.marks || []).filter(m => S[0]?.days.includes(m.d)); if (S.length) f.append(legend(S, M.length), plot(S, { marks: M, label: `${c.title} 순위` })); return f;
    },
    line(c) { const f = document.createDocumentFragment(), S = c.series.map((s, i) => ({ ...s, tone: s.tone || (c.series.length > 1 ? 'c' + i % 5 : c.tone || 'sales') })); if (S.length > 1) f.append(legend(S)); f.append(plot(S, { h: 156, marks: c.marks || [], label: c.title })); return f; },
    /* 나라 × 스토어 순위표 */
    grid(c) {
      const g = el('div', 'cb-gr' + (c.sts.length < 2 ? ' one' : '')); g.setAttribute('role', 'table'); const top = el('div', 'h'); top.append(el('span')); c.sts.forEach(t => top.append(el('span', 'w', t))); const h = el('div', 'h'); h.append(el('span')); c.sts.forEach(() => h.append(el('span', '', '매출'), el('span', '', '인기'))); if (c.sts.length > 1) g.append(top); g.append(h);
      c.rows.forEach(r => { const e = el('div', 'r'); e.append(el('b', '', r.t)); r.v.forEach(x => { const b = el(x.q ? 'button' : 'span', 'x'); if (x.q) { b.type = 'button'; b.title = x.q; b.onclick = () => ask(x.q, x.hint); } if (x.rank) b.append(el('b', '', `${x.rank}위`), shift(x.chg)); else b.append(el('s', '', x.out ? '밖' : '-')); e.append(b); }); g.append(e); }); return g;
    },
    story(c) { return more(c.blocks, story, { n: c.n || 2, box: el('div', 'cb-sys') }); },
    /* 매출 | 인기, 나라별처럼 나눠 보는 목록 */
    tabs(c) {
      const f = el('div'), bar = el('div', 'cb-seg'), body = el('div'), T = c.tabs; bar.setAttribute('role', 'group');
      const pick = i => { const t = T[i]; body.replaceChildren(t.bars ? bars(t.bars, t.tone || 'sales') : t.rows?.length ? more(t.rows, row, { n: c.n || 10 }) : el('p', 'cb-none', t.none || '해당하는 게임이 없어요')); [...bar.children].forEach((b, j) => b.setAttribute('aria-pressed', i === j)); };
      T.forEach((t, i) => { const b = el('button', '', t.t); b.type = 'button'; b.onclick = () => pick(i); bar.append(b); }); if (T.length > 1) f.append(bar); f.append(body); pick(Math.max(0, c.first || 0)); return f;
    },
    list(c) { return c.rows.length ? more(c.rows, row, { n: c.n }) : el('p', 'cb-none', c.none || '해당하는 게임이 없어요'); },
    bars(c) { return bars(c.rows, c.tone || 'sales'); },
    /* 업데이트 노트: 스토어에 올라온 글 그대로, 두 줄만 보이고 누르면 펼침 */
    notes(c) { return more(c.rows, r => { const e = el('button', 'cb-nt'), h = el('span', 'h'); e.type = 'button'; e.setAttribute('aria-expanded', 'false'); e.onclick = () => e.setAttribute('aria-expanded', e.getAttribute('aria-expanded') !== 'true'); h.append(el('time', '', mdy(r.d))); if (r.v) h.append(el('i', 'cb-chip', r.v)); if (r.x) h.append(el('i', 'cb-chip', '앱스토어')); e.append(h, el('p', '', r.n || '노트 없음')); return e; }, { n: 4 }); },
    links(c) { return !c.rows.length ? el('p', 'cb-none', c.none || '해당하는 소식이 없어요') : more(c.rows, r => { const ok = /^https:\/\//.test(r.u || ''), e = el(ok ? 'a' : 'div', 'cb-ln'); if (ok) e.href = r.u; e.append(el('time', '', r.d ? mdy(r.d) : '미정'), el('p', '', r.t)); if (r.s) e.append(el('small', '', r.s)); return e; }, { n: c.n }); },
    ads(c) {
      const f = el('div', 'cb-cr'); f.tabIndex = 0; f.setAttribute('role', 'group'); f.setAttribute('aria-label', c.title);
      c.items.forEach(x => {
        const ok = /^https:\/\//.test(x.url || ''), e = el(ok ? 'a' : x.pkg ? 'button' : 'div', 'cb-it'), p = el('span', 'im'), none = () => p.prepend(el('em', '', x.fmt || '소재')); if (ok) e.href = x.url; else if (x.pkg) e.type = 'button';
        if (x.pkg) { e.title = '소재 크게 보기'; e.onclick = v => { if (ok && (v.ctrlKey || v.metaKey || v.shiftKey)) return; v.preventDefault(); zoom(c.items, x, e); }; }
        if (/^https:\/\//.test(x.img || '')) { const i = new Image(); i.loading = 'lazy'; i.alt = ''; i.referrerPolicy = 'no-referrer'; i.onerror = () => { i.remove(); none(); }; i.src = x.img; p.append(i); } else none();
        if (x.win) p.append(el('i', 'w', '위닝')); e.append(p, el('b', '', `${x.m} · ${x.days}일 집행`), el('small', '', x.copy || '')); f.append(e);
      }); return f;
    }
  };
  function render(c) {
    const f = el('section', 'cb-card'), h = el('header', 'cb-ch'), t = el('div'); f.dataset.type = c.type; if (c.ic !== undefined) h.append(icon(c.ic, c.title, 34)); t.append(el('h4', '', c.title)); if (c.sub) t.append(el('p', '', c.sub)); h.append(t); f.append(h, (B[c.type] || (() => el('p')))(c)); if (c.foot) f.append(el('small', 'cb-foot', c.foot)); if (c.link) f.append(go(c.link)); return f;
  }
  return { render, icon, open, set: o => { ask = o.ask || ask; mini = o.mini || mini; } };
})();
