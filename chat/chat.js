/* ChartDeck AI · 채팅창
   화면(view): closed 닫힘 → open 대화창 → mini 최소화
   기분(mood): idle · think 분석 중 · wait 대기(답이 오래 걸릴 때) · talk 답을 쓰는 중 · done 답변 완료 */
const Chat = (() => {
  const WHO = { name: 'ChartDeck AI', short: '차트덱 AI', thx: '도움이 됐다니 기뻐요! 더 궁금한 게 있으면 편하게 물어봐 주세요.' };
  const T = { idle: '게임 데이터를 찾아드려요!', think: '분석 중이에요…', wait: '잠시만 기다려주세요…', talk: '답변을 쓰고 있어요…', done: '답변을 완료했어요!', hi: '안녕하세요!', ph: '궁금한 내용을 입력해주세요…' };
  const SLOW = 8000;                                                             // 이보다 오래 걸리면 대기 상태로
  const I = {                                                                   // 말풍선과 종이비행기는 두 테마 모두 흰색 (마스터 지정 12/28)
    chat: '<svg viewBox="0 0 48 48"><path d="M13 10h22a8 8 0 0 1 8 8v10a8 8 0 0 1-8 8H19.500l-7 5.600c-1 .8-2.300.1-2.100-1.200l.7-4.600A8 8 0 0 1 5 28V18a8 8 0 0 1 8-8z" fill="#fff"/><g fill="var(--cb-key)"><circle cx="15.500" cy="23" r="2.700"/><circle cx="24" cy="23" r="2.700"/><circle cx="32.500" cy="23" r="2.700"/></g></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 1.500c1.200 6.300 4.200 9.300 10.500 10.500-6.300 1.200-9.300 4.200-10.500 10.500-1.200-6.300-4.200-9.300-10.500-10.500 6.300-1.200 9.300-4.200 10.500-10.500z"/></svg>',
    bars: '<svg class="cb-bi" viewBox="0 0 21 18"><rect x="1" y="1" width="5" height="17" rx="1"/><rect x="8" y="1" width="5" height="17" rx="1"/><rect x="15" y="1" width="5" height="17" rx="1"/></svg>',
    check: '<svg class="cb-ok" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11.500"/><path d="m7.300 12.400 3.200 3.200 6.200-6.700"/></svg>', dots: '<span class="cb-ds"><i></i><i></i><i></i></span>',
    tail: '<svg class="cb-tl" viewBox="0 0 18 16"><path d="M6.700 1.700C6.900 6.400 5.700 10.500 2.400 13.400c5 .8 10 .5 13.600-1"/></svg>', drop: '<svg class="cb-dn" viewBox="0 0 12 8"><path d="M1 .300C1.200 3 .900 5.500.500 7.300 4 6 8 3.500 10.500.300"/></svg>',
    x: '<svg class="cb-i" viewBox="0 0 24 24"><path d="M18.500 5.500l-13 13M5.500 5.500l13 13"/></svg>', min: '<svg class="cb-i" viewBox="0 0 24 24"><path d="M5 12h14"/></svg>', fresh: '<svg class="cb-i" viewBox="0 0 24 24"><path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.400 2.600a2.100 2.100 0 0 1 3 3L12.400 14.600l-4 1 1-4z"/></svg>', down: '<svg class="cb-i" viewBox="0 0 24 24"><path d="m5 8.500 7 7 7-7"/></svg>',
    up: '<svg class="cb-i" viewBox="0 0 24 24"><path d="M12 19.500v-14M5.500 11.500 12 5l6.500 6.500"/></svg>', send: '<svg viewBox="0 0 24 24"><path d="M20.300 3.200 3.400 9.500c-.9.300-.9 1.500 0 1.900l6.200 2.700 2.700 6.200c.4.900 1.600.9 1.900 0z" fill="#fff"/><path d="m9.700 14.300 5-5" stroke="var(--cb-key)" stroke-width="1.700" stroke-linecap="round"/></svg>', stop: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2.600" fill="var(--cb-on)"/></svg>',
    me: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.600" r="4.100"/><path d="M4.500 19.600c.7-4 3.700-6 7.500-6s6.800 2 7.500 6z"/></svg>'
  };
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const html = (t, c, h) => { const e = el(t, c); e.innerHTML = h; return e; };       // 위의 고정된 그림에만 사용
  const btn = (c, label, h) => { const b = html('button', c, h || ''); b.type = 'button'; b.setAttribute('aria-label', label); b.title = label; return b; };
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(pointer: coarse)'), narrow = matchMedia('(max-width: 1023px)'), wait = ms => new Promise(r => setTimeout(r, ms));
  let R, U = {}, view = 'closed', mood = 'idle', note = '', hot = false, busy = null, pack = null, turns = [], hold = 0, seen = false, asked = [], tops = [], opening = null, tap = null, y0 = 0, egAt = 0;

  /* ══ 캐릭터: 픽셀 프레임 ══
     한 장 = [캐릭터 칸, 보여 줄 시간 ms, 느낌 그림 칸(없으면 -1), 뛰는 높이 px]. once 는 한 번만, loop 는 되풀이. 시간이 없는 장은 멈춘 그림.
     캐릭터 칸: 0~2 숨쉬기 3 깜빡 4·5 웃음 6 말하기 7·8 분석 9·10 완료 11~13 졸기 14~16 최소화 숨쉬기 17 깜빡 (닫힘은 따로 0~2 숨 3 깜빡 4·5 웃음)
     느낌 그림 칸: 0 인사 선 1 분석 선 2 완료 별 3 별 작게 4 별 크게 5~7 zZ 8 최소화 선 */
  const breathe = (a, b, c, lid, fx = -1) => () => [...(Math.random() < .65 ? [[a, 900, fx], [lid, 150, fx], [a, 650, fx]] : [[a, 1500, fx]]), [b, 160, fx], [c, 760, fx], [b, 160, fx]];      // 호흡 2~3px · 눈 깜빡임 0.15초
  const HOP = [[5, 70], [4, 90, -1, -7], [4, 70, -1, -4], [5, 80]];                                                            // 호출 반응: 한 번만 통통
  const SEQ = {
    launch: { rest: { loop: breathe(0, 1, 2, 3) }, hover: { loop: [[4]] }, call: { once: HOP, loop: [[4]] }, nudge: { once: HOP, loop: breathe(0, 1, 2, 3) } },
    top: {
      rest: { loop: breathe(0, 1, 2, 3) }, still: { loop: [[0]] }, hi: { loop: [[4, 1100, 0], [5, 700, 0]] }, talk: { loop: [[6]] },
      think: { loop: [[7, 520, 1], [8, 380, -1]] },                                                                            // 분석 중: 점멸
      wait: { loop: [[11, 1000, 7], [12, 260, 7], [13, 900, 5], [12, 260, 6]] },                                               // 졸기: 느린 숨 + zZ
      done: { once: [[9, 90, 3], [10, 120, 4], [9, 120, 2], [10, 120, 2]], loop: [[9, 0, 2]] }                                 // 별 반짝임 1회
    },
    nub: { rest: { loop: breathe(14, 15, 16, 17, 8) } }
  };
  SEQ.strip = SEQ.top; const A = {};
  function actor(at, w) {
    const e = html('span', 'cb-char at-' + at, at === 'launch' ? '<i class="ray"></i><i class="sp"></i>' : '<i class="sp"></i><i class="fx"></i>'), a = A[at] = { e, sp: e.querySelector('.sp'), fx: e.querySelector('.fx'), seq: SEQ[at], n: at === 'launch' ? 8 : 9, name: '', q: [], t: 0 };
    e.style.setProperty('--w', w + 'px'); e.setAttribute('aria-hidden', 'true'); if (at === 'launch') { const ring = html('span', 'cb-ring', I.chat); a.hand = el('i', 'hand'); ring.append(el('i', 'cb-bdg')); e.append(ring, a.hand); } if (at === 'top' || at === 'strip') { const o = html('span', 'cb-orb', I.bars); o.append(html('i', '', I.drop).firstChild); e.append(o); } step(a, [at === 'nub' ? 14 : 0]); return e;
  }
  function step(a, [c, , fx = -1, y = 0]) {
    a.sp.style.backgroundPosition = `${c % a.n * 100 / (a.n - 1)}% ${c < a.n ? 0 : 100}%`; for (const x of [a.sp, a.hand]) if (x) x.style.transform = y ? `translateY(${y}px)` : '';
    if (a.fx) { a.fx.style.visibility = fx < 0 ? 'hidden' : ''; if (fx >= 0) a.fx.style.backgroundPosition = `${fx * 12.5}% 0`; } a.cell = c;
  }
  function run(a) { clearTimeout(a.t); const s = a.seq[a.name]; if (!s) return; if (!a.q.length) a.q = typeof s.loop === 'function' ? s.loop() : [...s.loop]; const f = a.q.shift(); step(a, f); if (f[1] && !calm.matches && !document.hidden) a.t = setTimeout(run, f[1], a); }
  function act(a, name) { if (a.name === name) return; a.name = name; a.q = name && !calm.matches ? [...(a.seq[name].once || [])] : []; run(a); }
  /* 보이는 캐릭터만 움직임. 글을 쓰는 동안에만 숨쉬기·깜빡임을 멈춤 (12/28: 답이 끝난 뒤에는 다시 움직임) */
  function face() {
    const typing = R.classList.contains('has'), up = mood !== 'idle' ? mood : typing ? 'still' : R.dataset.greet && !turns.length ? 'hi' : 'rest';
    const peek = view === 'mini' && mood === 'idle' && gone(); U.win.inert = view !== 'open'; U.launch.inert = view !== 'closed' && !peek; U.mini.inert = view !== 'mini' || peek;
    act(A.launch, view !== 'closed' && !peek ? '' : opening ? 'call' : hot ? 'hover' : R.dataset.nudge ? 'nudge' : 'rest'); act(A.top, view === 'open' ? up : ''); act(A.strip, view === 'mini' && mood !== 'idle' ? mood : ''); act(A.nub, view === 'mini' && mood === 'idle' && !peek ? 'rest' : '');
  }
  const again = () => { for (const k in A) { A[k].q = []; run(A[k]); } }; document.addEventListener('visibilitychange', () => document.hidden || again()); calm.addEventListener('change', again);

  /* ══ 상태 글 ══ */
  function feel(m, ms = 0, text = '') { clearTimeout(hold); mood = R.dataset.mood = m; note = text; bar(); face(); if (ms || text) hold = setTimeout(() => feel('idle'), ms || 4200); }
  function bar() {
    const t = note || T[mood], ic = note || mood === 'idle' ? '' : mood === 'done' ? 'check' : 'dots'; U.st.textContent = t; U.miniT.textContent = mood === 'idle' ? '' : t; for (const x of [U.ic, U.miniI]) if (x.dataset.k !== ic) { x.dataset.k = ic; x.innerHTML = I[ic] || ''; } if (mood !== 'idle' && mood !== 'talk' || note) U.live.textContent = t;
  }
  /* 처음 열면 웃으며 인사하고, 5초 뒤나 글을 쓰기 시작하면 말풍선을 거둠 */
  function hello() { clearTimeout(hello.t); if (turns.length || busy) return; R.dataset.greet = '1'; hello.t = setTimeout(bye, 5000); }
  function bye() { clearTimeout(hello.t); if (R.dataset.greet) { delete R.dataset.greet; face(); } }

  /* ══ 열고 닫기 ══ */
  function show(v) {
    view = R.dataset.view = v; nudge(); if (v === 'open') { delete R.dataset.unread; delete R.dataset.side; } else { bye(); tips(false); } face();
  }
  /* 누르면 한 번 통통 뛰고 창이 열림 */
  const open = () => view === 'open' ? Promise.resolve() : opening ||= (async () => {
    await null; seen = true; mark('seen'); aside(false); if (view === 'closed' && !calm.matches) { nudge(); face(); await wait(310); } hello(); show('open'); boot().catch(() => { }); if (matchMedia('(pointer: fine)').matches) setTimeout(() => U.ta.focus({ preventScroll: true }), 60);
  })().finally(() => opening = null);
  function close(v = 'closed') { const inside = U.win.contains(document.activeElement); show(v); if (inside) (v === 'mini' ? U.mini : U.launch).focus({ preventScroll: true }); }
  function nudge(text, q, sticky) {
    clearTimeout(nudge.t); const n = U.nudge; if (!text) { n.hidden = true; if (R.dataset.nudge) { delete R.dataset.nudge; face(); } return; }
    const p = el('p'); text.split('**').forEach((x, i) => p.append(i % 2 ? el('b', '', x) : document.createTextNode(x))); n.replaceChildren(p, html('i', '', I.tail).firstChild); n.hidden = false; R.dataset.nudge = '1'; face(); n.onclick = async () => { await open(); if (q) send(q); }; if (!sticky) nudge.t = setTimeout(() => nudge(), 9000);
  }
  /* 좁은 화면: 내려가며 읽는 동안은 화면 끝으로 비켜서 빼꼼 보고 있고, 위로 올리거나 맨 위 · 맨 끝에 오면 돌아옴 */
  const gone = () => R.dataset.side === 'out'; function aside(on) { on = !!on && narrow.matches && view !== 'open'; if (on !== gone()) { R.dataset.side = on ? 'out' : 'in'; face(); } }
  function scrolled() { const y = scrollY, d = y - y0, end = y < 40 || y + innerHeight > document.documentElement.scrollHeight - 48; if (!end && Math.abs(d) < 12) return; y0 = y; aside(!end && d > 0); }
  const mark = k => { try { localStorage.setItem('gmi.chat.' + k, kstTodayStr()); } catch { } }, marked = k => { try { return localStorage.getItem('gmi.chat.' + k) === kstTodayStr(); } catch { return false; } };      // 하루에 한 번

  /* ══ 자료 불러오기 · 첫 질문 고르기 ══ */
  const boot = () => pack ||= Deck.load().then(async () => { asked = await Deck.movers().catch(() => []); tops = await Deck.tops().catch(() => []); return true; }).catch(e => { pack = null; throw e; });
  const chip = (q, from, redo) => { const b = el('button', 'cb-chipq', redo ? Deck.cut(q, 36) : q); b.type = 'button'; b.onclick = redo || (() => send(q, null, true, from)); return b; };      // 추천 질문은 그 자체로 완결된 말이라 앞 대화를 이어받지 않음. redo = 실패한 질문을 그때 그대로 다시
  const FIRST = ['요즘 인기 있는 장르는?', '이번 달 신작 성과는?', '한국 구글 매출 차트'], chips = () => U.chips.replaceChildren(...FIRST.map(q => chip(q)));
  /* 빈 입력칸을 누르면 나오는 예시. 게임 이름은 오늘 한국 구글 매출 상위권에서 */
  const EG = () => { const [a, b = a, c = b] = tops; return [
    ['순위', ['한국 구글 매출', '일본 앱스토어 인기', '많이 오른 게임', '스팀 순위']], ['게임', a ? [`${a} 요즘 어때?`, `${b} 업데이트 이력`, `${c} 광고 소재`] : []],
    ['분석', ['인기 있는 장르', '이번 달 신작 성과', '마케팅 동향', '주간 리포트']], ['소식', ['오늘 게임 뉴스', '다음 주 신작', '사전 예약 게임', '행사 일정']]
  ]; }, SAME = ['한국 구글 매출', '인기 있는 장르', '이번 달 신작 성과'];                    // 첫 화면의 세 질문과 같은 것
  function tips(on) {
    on = !!on; if (on === !!R.dataset.eg) return; U.eg.inert = !on; if (!on) { delete R.dataset.eg; return; } const skip = turns.length || touch.matches ? [] : SAME;
    U.eg.firstChild.replaceChildren(...EG().map(([k, L]) => { const r = el('div', 'r'), w = el('div', 'w'); w.append(...L.filter(q => !skip.includes(q)).map(q => chip(q))); r.append(el('b', '', k), w); return r; }).filter(r => r.lastChild.children.length)); U.eg.firstChild.scrollTop = 0; R.dataset.eg = '1'; egAt = performance.now();
  }
  /* 말풍선: 오늘 한국 구글 매출에서 가장 많이 오른 게임 (순위표에 적힌 변동) */
  function hail() { const r = asked[0]; if (!r) return ['궁금한 게임이 있으면 물어보세요!', '']; const n = Deck.nick(r.G); return [`**${Deck.cut(n, 14)}** ${Deck.DB.today === kstTodayStr() ? '오늘 ' : ''}매출 ▲${r.up} · ${r.rank}위!\n순위 흐름을 볼까요?`, `${n} 한국 구글 순위`]; }

  /* ══ 글 → 화면 (굵게 · 목록 · 해석 줄만) ══ */
  function rich(text) {
    const f = document.createDocumentFragment(); let ul = null, n = 0;
    /* 날짜는 줄 끝에서 끊기지 않게, 가운뎃점은 줄 첫머리에 오지 않게 */
    for (let s of text.split('\n')) {
      s = s.replace(/^#+\s*/, '').replace(/(\d)-(?=\d\d)/g, '$1-\u2060').replace(/ · /g, '\u00a0· ').trim(); if (!s) { ul = null; continue; } const li = /^[-•*]\s+/.test(s), so = /^→/.test(s); if (li) s = s.replace(/^[-•*]\s+/, ''); if ((s.match(/\*\*/g) || []).length % 2) s = s.replace(/\*\*(?!.*\*\*)/, '');
      const e = el(li ? 'li' : 'p', so ? 'so' : !li && !n ? 'top' : ''); s.split('**').forEach((x, i) => x && e.append(i % 2 ? el('b', '', x) : document.createTextNode(x))); if (li) { if (!ul) f.append(ul = el('ul')); ul.append(e); } else { ul = null; f.append(e); } n++;
    }
    return f;
  }
  function parse(raw, live) {
    let next = [], t = String(raw || '').replace(/^\s*>>\s*(.*)$/gm, (_, q) => { next = q.split('|').map(x => x.replace(/\*\*/g, '').trim()).filter(x => x && x.length < 40).slice(0, 3); return ''; });
    if (live) t = t.replace(/\[\[?c?\d*\]?$/, '').replace(/\n\s*>\s*$/, ''); const P = t.split(/\s*\[\[(c\d+)\]\]\s*/); return { next, segs: P.filter((_, i) => !(i % 2)).map(x => x.trim()), ids: P.filter((_, i) => i % 2) };
  }

  /* ══ 대화 한 번 ══ */
  function turnOf(q, from) {
    const e = el('div', 'cb-turn'), Q = el('div', 'cb-q'), A = el('div', 'cb-a'), P = el('div', 'cb-ps'), S = el('div', 'cb-sd'); S.append(el('span', 'cb-av')); if (from) { const k = from.card.dataset.type === 'grid' ? '표' : '목록', b = btn('cb-bk', `보던 ${k}${k === '표' ? '로' : '으로'}`, I.up); b.append(el('span', '', k)); b.onclick = x => home(from, x); S.append(b); }
    Q.append(el('p', '', q), html('span', 'cb-me', I.me)); A.append(S, P); e.append(Q, A); U.log.append(e); return { q, e, P, from, segs: [], cards: new Map(), text: '', live: true };
  }
  function paint(t) {
    const X = parse(t.text, t.live), want = [], put = id => { if (!t.box?.cards.has(id)) return; let c = t.cards.get(id); if (!c) { c = Cards.render(t.box.cards.get(id)); t.cards.set(id, c); } if (!want.includes(c)) want.push(c); };
    X.segs.forEach((s, i) => { const b = t.segs[i] ||= el('div', 'cb-b'); if (s) { if (b.dataset.s !== s) { b.dataset.s = s; b.classList.remove('wait'); b.replaceChildren(rich(s)); } want.push(b); } else if (!i && t.live) { if (!b.classList.contains('wait')) { b.classList.add('wait'); b.append(html('span', '', I.dots), el('span')); } b.lastChild.textContent = t.step || '질문 읽는 중'; want.push(b); } if (X.ids[i]) put(X.ids[i]); });
    if (!t.live) { if (t.note) want.push(t.noteE ||= el('p', 'cb-note', t.note)); if (t.src) want.push(t.srcE ||= el('p', 'cb-src', t.src)); }
    want.forEach((w, i) => { if (t.P.children[i] !== w) t.P.insertBefore(w, t.P.children[i] || null); }); while (t.P.children.length > want.length) t.P.lastChild.remove();
    if (!t.live && (X.next.length || t.redo) && !t.nextE) { t.nextE = el('div', 'cb-next'); t.nextE.append(...(t.redo ? [chip(t.q, null, t.redo)] : X.next.map(q => chip(q, t.from)))); t.e.append(t.nextE); }
  }
  /* 목록에서 게임을 누른 자리: 그 줄과, 누를 때 화면에서의 높이. 돌아가면 그 줄이 같은 높이에 옴 */
  const spot = () => tap && { el: tap, card: tap.closest('.cb-card'), dy: tap.getBoundingClientRect().top - U.log.getBoundingClientRect().top };
  function home(f, e) {
    const on = f.el?.isConnected && f.el.offsetParent, x = on ? f.el : f.card, dy = on ? Math.max(0, Math.min(f.dy, U.log.clientHeight - 60)) : 12; U.log.scrollTo({ top: U.log.scrollTop + x.getBoundingClientRect().top - U.log.getBoundingClientRect().top - dy, behavior: calm.matches ? 'auto' : 'smooth' });
    if (on) { x.classList.remove('hit'); void x.offsetWidth; x.classList.add('hit'); } if (!e.detail && on) x.focus({ preventScroll: true }); else if (!touch.matches) U.ta.focus({ preventScroll: true });
  }
  const room = () => { [...U.log.children].forEach((c, i, L) => c.style.minHeight = i === L.length - 1 ? U.log.clientHeight - 14 + 'px' : ''); };

  async function send(q, hint, alone, from) {
    q = String(q || '').replace(/\s+/g, ' ').trim().slice(0, 400); if (!q) return; if (view !== 'open') await open(); if (busy) stop(); bye(); tips(false);
    const ac = busy = new AbortController(), t = turnOf(q, from), t0 = performance.now(), mine = () => busy === ac; const prev = alone ? undefined : turns.filter(x => x.route).at(-1)?.route; turns.push(t); const first = !R.dataset.talk; R.dataset.talk = '1'; R.dataset.busy = '1'; U.log.setAttribute('aria-busy', 'true'); U.send.setAttribute('aria-label', '멈추기'); U.ta.value = ''; if (touch.matches) U.ta.blur(); else U.ta.focus({ preventScroll: true }); size(); paint(t);
    feel('think'); setTimeout(() => { room(); U.log.scrollTo({ top: t.e.offsetTop - 12, behavior: first || calm.matches ? 'auto' : 'smooth' }); }, first ? 0 : 30);
    const slow = setTimeout(() => { if (mine() && mood === 'think') feel('wait'); }, SLOW), doing = s => { if (mine() && !t.text) { t.step = s; paint(t); } };
    try {
      await boot(); const r = await Brain.answer(q, { who: WHO, prev, hint, signal: ac.signal, step: doing }), left = 750 - (performance.now() - t0); if (left > 0) await wait(left); if (!mine()) return;
      const used = r.box.used; Object.assign(t, { text: r.text, box: r.box, route: r.route, live: false }); if (used.length) t.src = `${Deck.md(r.box.date || Deck.DB.today)} 자료 기준 · ${used.slice(0, 2).join(', ')}${used.length > 2 ? ` 외 ${used.length - 2}` : ''}`;
      paint(t); end(); if (view !== 'open') R.dataset.unread = '1'; if (r.lost) feel('idle', 0, '조금만 더 알려 주세요!'); else feel('done', 5200); if (view === 'closed') { aside(false); nudge(T.done, '', true); }
    } catch (e) {
      if (!mine() && !ac.signal.aborted) return; t.live = false; const cut = ac.signal.aborted || e?.code === 'cancelled'; if (cut) t.note = '여기서 멈췄어요'; else { t.text = '앗, 자료를 불러오지 못했어요. 잠시 뒤 다시 물어봐 주세요.'; t.redo = () => send(q, hint, alone, from); console.error('[chat]', e); }
      paint(t); if (mine()) { end(); feel('idle', 0, cut ? '알겠어요, 멈췄어요' : '연결이 잠깐 끊겼어요'); }
    } finally { clearTimeout(slow); }
  }
  function end() { busy = null; delete R.dataset.busy; U.log.setAttribute('aria-busy', 'false'); U.send.setAttribute('aria-label', '보내기'); room(); }
  function stop() { const b = busy; if (!b) return; b.abort(); const t = turns.at(-1); if (t?.live) { t.live = false; t.note = '여기서 멈췄어요'; paint(t); } end(); feel('idle', 0, '알겠어요, 멈췄어요'); }
  function reset() { if (busy) stop(); tips(false); turns = []; U.log.replaceChildren(); delete R.dataset.talk; feel('idle'); chips(); if (!touch.matches) U.ta.focus({ preventScroll: true }); }      // 휴대폰에서는 자판이 올라오지 않게
  const size = () => { const a = U.ta; a.style.height = 'auto'; a.style.height = Math.min(a.scrollHeight, 112) + 'px'; const on = !!a.value.trim(); if (on !== R.classList.contains('has')) { R.classList.toggle('has', on); if (on) { bye(); tips(false); } face(); } };

  /* ══ 만들기 ══ */
  function mount(o = {}) {
    R = el('div', 'cb'); R.dataset.view = 'closed'; R.dataset.mood = 'idle'; Cards.set({ ask: (q, h) => send(q, h, false, spot()), mini: () => { if (view === 'open') close('mini'); } }); U.live = el('p', 'cb-sr'); U.live.setAttribute('role', 'status');
    U.launch = btn('cb-launch', WHO.name + ' 열기'); U.launch.removeAttribute('title'); U.launch.append(actor('launch', 101)); U.launch.onclick = () => view === 'mini' ? U.mini.onclick() : open(); U.launch.onpointerenter = e => { if (e.pointerType === 'mouse') { hot = true; face(); } }; U.launch.onpointerleave = () => { hot = false; face(); }; U.nudge = el('button', 'cb-nudge'); U.nudge.type = 'button'; U.nudge.hidden = true;
    /* 최소화: 일하는 동안은 막대, 쉬는 동안은 캐릭터와 버튼 */
    U.mini = btn('cb-mini', WHO.name + ' 펼치기'); U.mini.removeAttribute('title'); const strip = el('span', 'cb-strip'), nub = el('span', 'cb-nub'), mt = el('span', 'cb-mt'), mb = el('b', '', WHO.name), ring = html('span', 'cb-ring', I.chat), tag = el('span', 'cb-tag', WHO.short); mb.append(el('i', 'cb-dot')); U.miniT = el('small'); U.miniI = el('span', 'cb-mi'); mt.append(mb, U.miniT); strip.append(actor('strip', 146), mt, U.miniI);
    ring.append(el('i', 'cb-bdg')); tag.append(html('i', '', I.down).firstChild, html('i', '', I.drop).firstChild); nub.append(el('i', 'bed'), actor('nub', 103), ring, tag); U.mini.append(strip, nub); U.mini.onclick = () => { show('open'); room(); };
    U.win = el('section', 'cb-win'); U.win.setAttribute('role', 'dialog'); U.win.setAttribute('aria-label', WHO.name); const top = el('div', 'cb-top'), box = el('div', 'cb-box'), hd = el('header', 'cb-hd'), tt = el('div', 'cb-tt'), h = el('h3', '', WHO.name), acts = el('div', 'cb-acts'), hi = el('div', 'cb-say', T.hi); h.append(el('i', 'cb-dot')); hi.append(html('i', '', I.tail).firstChild); top.append(actor('top', 146), hi);
    U.st = el('p', '', T.idle); U.ic = el('span', 'cb-mi'); tt.append(h, U.st); const nw = btn('cb-ab new', '새 대화', I.fresh), mn = btn('cb-ab', '최소화', I.min), cl = btn('cb-ab', '닫기', I.x); nw.onclick = reset; mn.onclick = () => close('mini'); cl.onclick = () => close(); acts.append(nw, mn, cl); hd.append(tt, U.ic, acts);
    U.log = el('div', 'cb-log'); U.log.setAttribute('role', 'log'); U.log.setAttribute('aria-live', 'polite'); U.log.tabIndex = -1; U.log.addEventListener('click', e => { tap = e.target.closest('button.cb-row,button.x'); }, true);
    U.form = el('form', 'cb-form'); const inp = el('label', 'cb-in'); U.ta = el('textarea'); Object.assign(U.ta, { rows: 1, placeholder: T.ph, maxLength: 400, enterKeyHint: 'send', autocomplete: 'off' }); U.ta.setAttribute('aria-label', '질문'); inp.append(html('span', 'cb-sk', I.star), U.ta); U.send = btn('cb-send', '보내기', `<span class="go">${I.send}</span><span class="st">${I.stop}</span>`); U.eg = el('div', 'cb-eg'); U.eg.inert = true; U.eg.setAttribute('role', 'group'); U.eg.setAttribute('aria-label', '예시 질문'); U.eg.append(el('div')); U.form.append(U.eg, inp, U.send); U.chips = el('div', 'cb-chips');
    U.form.onsubmit = e => { e.preventDefault(); if (busy && !U.ta.value.trim()) stop(); else if (U.ta.value.trim()) send(U.ta.value); else U.ta.focus(); }; U.send.onclick = () => U.form.requestSubmit(); U.ta.oninput = size; U.ta.onclick = () => { if (!busy && !U.ta.value.trim()) tips(true); };
    /* 입력칸을 빠르게 두 번 누를 때, 그 자리로 온 예시가 눌리거나 바로 닫히지 않게 */
    const early = () => performance.now() - egAt < 350; for (const k of ['mousedown', 'click']) U.eg.addEventListener(k, e => { if (early()) { e.preventDefault(); e.stopPropagation(); } }, true);
    document.addEventListener('pointerdown', e => { if (!early() && !e.target.closest?.('.cb-eg,.cb-in')) tips(false); }); U.ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); if (U.ta.value.trim()) send(U.ta.value); } };
    box.append(hd, U.log, U.form, U.chips); U.win.append(top, box); R.append(U.live, U.nudge, U.launch, U.mini, U.win); document.body.append(R); R.addEventListener('keydown', e => { if (typeof adsMediaCur !== 'undefined' && adsMediaCur) return; if (e.key === 'Escape' && view === 'open') { e.stopPropagation(); if (R.dataset.eg) { U.ta.focus({ preventScroll: true }); return tips(false); } close(turns.length ? 'mini' : 'closed'); } });
    const fit = () => { const v = window.visualViewport, k = v ? Math.max(0, innerHeight - v.height - v.offsetTop) : 0; R.style.setProperty('--vh', (v ? v.height : innerHeight) + 'px'); R.style.setProperty('--vw', document.documentElement.clientWidth + 'px'); R.style.setProperty('--kb', (k > 60 ? k : 0) + 'px'); size(); room(); }; addEventListener('resize', fit); window.visualViewport?.addEventListener('resize', fit); fit(); y0 = scrollY; addEventListener('scroll', scrolled, { passive: true }); narrow.addEventListener('change', () => aside(false)); U.log.addEventListener('transitionend', e => { if (e.target === U.log) room(); });
    show('closed'); chips(); feel('idle'); back(); addEventListener('pagehide', keep); document.addEventListener('visibilitychange', () => document.hidden && keep()); if (o.nudge !== false) { setTimeout(() => boot().catch(() => { }), 600); setTimeout(async function hey() { if (seen || marked('seen') || view !== 'closed') return; await boot().catch(() => { }); if (gone()) return setTimeout(hey, 2000); if (!seen && view === 'closed') { mark('seen'); nudge(...hail()); } }, o.nudgeAfter || 3500); } return api;
  }
  /* ══ 이어 보기: 링크로 다른 페이지에 다녀오거나 새로고침하거나 밝기를 바꿔도, 같은 탭에서는 대화와 쓰다 만 글이 그대로. 탭을 닫거나 날이 바뀌면 새로 시작 ══
     답은 카드 자료째 담아 두고 다시 그림. ui = 고른 탭 · 펼친 목록 · 펼친 노트, from = 돌아갈 [답, 카드, 줄, 높이] */
  const TALK = 'gmi.chat.talk', all = (t, s) => [...t.e.querySelectorAll(s)], lines = c => [...c.querySelectorAll('.cb-row,.x')];
  function keep() {
    try {
      const K = turns.filter(t => !t.live && t.box).slice(-12), at = f => { const i = K.findIndex(t => t.e.contains(f.card)); return i < 0 ? undefined : [i, all(K[i], '.cb-card').indexOf(f.card), lines(f.card).indexOf(f.el), Math.round(f.dy)]; };
      const L = K.map(t => ({ q: t.q, text: t.text, src: t.src, route: t.route, cards: [...t.box.cards], from: t.from && at(t.from), ui: [all(t, '.cb-seg').map(s => [...s.children].findIndex(b => b.getAttribute('aria-pressed') === 'true')), all(t, '.cb-more').map(b => +!!b.dataset.open), all(t, '.cb-nt').map(b => +(b.getAttribute('aria-expanded') === 'true'))] }));
      const draft = U.ta.value.trim(); if (L.length || draft) sessionStorage.setItem(TALK, JSON.stringify({ day: kstTodayStr(), view, draft, top: L.length ? U.log.scrollTop - K.at(-1).e.offsetTop : 0, L })); else sessionStorage.removeItem(TALK);
    } catch { try { sessionStorage.removeItem(TALK); } catch { } }
  }
  function back() {
    let S; try { S = JSON.parse(sessionStorage.getItem(TALK)); } catch { } if (S?.day !== kstTodayStr()) return; if (S.draft) { U.ta.value = S.draft; size(); } if (!S.L?.length) return; seen = true; R.dataset.back = R.dataset.talk = '1';
    for (const x of S.L) {
      const w = x.from, c = w && turns[w[0]] && all(turns[w[0]], '.cb-card')[w[1]], t = Object.assign(turnOf(x.q, c && { card: c, el: lines(c)[w[2]], dy: w[3] }), { text: x.text, src: x.src, route: x.route, box: { cards: new Map(x.cards) }, live: false }); t.e.classList.add('old'); turns.push(t); paint(t);
      all(t, '.cb-seg').forEach((s, i) => s.children[x.ui[0][i]]?.click()); ['.cb-more', '.cb-nt'].forEach((s, j) => all(t, s).forEach((b, i) => x.ui[j + 1][i] && b.click()));
    }
    show(S.view); room(); U.log.scrollTop = turns.at(-1).e.offsetTop + S.top; setTimeout(() => { delete R.dataset.back; }, 80);
  }
  /* 시안 확인용: 상태를 바로 보기 */
  async function demo(s) {
    await boot().catch(() => { }); const work = s === 'think' || s === 'wait' || s === 'done'; if (!busy && !work) feel('idle');
    if (s === 'closed') close(); else if (s === 'nudge') { close(); nudge(...hail(), true); } else if (s === 'mini') close('mini'); else if (s === 'open') { if (turns.length) reset(); close(); await wait(260); await open(); }
    else if (s === 'chat') { if (!turns.length) return send('이번 주 순위 많이 오른 게임은?'); if (view !== 'open') { show('open'); room(); } } else if (work && !busy) { if (view !== 'open' || !turns.length) show('mini'); feel(s); }
  }
  const api = { mount, open: () => open(), close, send, demo, get view() { return view; }, get mood() { return mood; }, get turns() { return turns; }, get frames() { return Object.fromEntries(Object.entries(A).map(([k, a]) => [k, [a.name, a.cell]])); }, el: () => R };
  return api;
})();
