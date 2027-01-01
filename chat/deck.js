/* 차트덱 챗봇 · 자료
   사이트가 쓰는 자료와 함수를 그대로 읽어 옴: 순위 = 순위 시트와 스냅샷, 분석 = '시장 분석' 메뉴와 주간 리포트의 문장, 소식 = 뉴스 · 신작 · 사전예약 · 행사 · 스팀 파일.
   여기서 새 통계를 만들지 않음. 화면(index.html)에 있는 전역 함수 이름에 기대므로 그쪽 이름을 바꾸면 같이 바꿀 것 */
const Deck = (() => {
  const CN = { kr: '한국', us: '미국', jp: '일본', tw: '대만', cn: '중국' }, CO = Object.keys(CN), ST = { gp: '구글 플레이', ios: '앱스토어' }, SS = { gp: '구글', ios: '애플' }, KD = { sales: '매출', popular: '인기' }, KS = ['sales', 'popular'], SHEET = { sales: 'DB_매출순위', popular: 'DB_인기순위' };
  const DB = { today: '', games: new Map() };

  /* ── 날짜 · 글자 ── */
  const toD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const iso = t => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  /* 좁은 칸의 지난 날짜: 지난해이고 45일보다 오래됐으면 연도를 붙임 (26/9/8) */
  const mdy = d => { const N = kstTodayStr(); return !d || d.slice(0, 4) === N.slice(0, 4) || d <= N && gap(d, N) <= 45 ? md(d) : `${d.slice(2, 4)}/${md(d)}`; };
  const add = (s, n) => { const t = toD(s); t.setDate(t.getDate() + n); return iso(t); };
  const gap = (a, b) => Math.round((toD(b) - toD(a)) / 864e5);
  const monday = s => add(s, -((toD(s).getDay() + 6) % 7));
  const md = s => s ? `${+s.slice(5, 7)}/${+s.slice(8, 10)}` : '';
  const wd = s => '일월화수목금토'[toD(s).getDay()];
  const nz = s => String(s ?? '').replace(/[™®©]/g, '').normalize('NFKC').toLowerCase().replace(/[\u00e0-\u024f]/g, x => x.normalize('NFD')[0]).replace(/[\s:：·・\-–—_'’"“”!！?？.,，、()（）[\]【】「」『』~〜®™©&+|/#@]/g, '');
  const cut = (s, n) => { s = String(s ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n) + '…' : s; };
  /* 부제와 괄호를 뗀 짧은 이름. 앞부분이 시리즈 이름뿐이면 떼지 않음 */
  const SERIES = /^(붕괴|리버스|일곱 개의 대죄|쿠키런|세븐나이츠|디아블로|원피스|나루토|드래곤볼|포켓몬|메이플스토리|던전앤파이터|크로스파이어|아이돌마스터)$/, CALL = { '승리의 여신': '니케', '리그 오브 레전드': '와일드 리프트' };
  const short = n => { const s = String(n).replace(/\s*[(（][^)）]*[)）]/g, '').replace(/\s+/g, ' ').trim().replace(/^([가-힣][가-힣\d\s!?]*?)\s+[A-Za-z][A-Za-z' ]{4,}!?$/, '$1') || String(n), [h, ...r] = s.split(/\s*[:：]\s*/), a = h.split(/\s*[|｜]\s*|\s[-–]\s/)[0].trim(); return !r.length ? a || s : CALL[a] && nz(s).includes(nz(CALL[a])) ? CALL[a] : SERIES.test(a) ? s : a || s; };
  const tail = s => { const w = String(s).replace(/[^\p{L}\p{N}]+$/u, ''), k = w.charCodeAt(w.length - 1); return k >= 0xac00 && k <= 0xd7a3 ? (k - 0xac00) % 28 > 0 : /(?:^|[^A-Za-z]|[A-Z])(?:[LMNR]|NG)$/.test(w) || /(?:[013678ンん]|[lmn]e?|ng|(?:^|[^aeiou])[aeiou](?:ck|[ckptb]))$/.test(w); };      // 받침이 있는지
  const josa = (s, a, b) => s + (tail(s) ? a : b), be = s => josa(s, '이에요', '예요');
  const strip = v => String(v ?? '').replace(/^'/, '').trim(), has = v => /^(|-|미분류|미상)$/.test(strip(v)) ? '' : strip(v), http = u => /^https?:/.test(u) ? u : '';
  const until = async (f, ms = 20000) => { const t = Date.now(); while (!f() && Date.now() - t < ms) await new Promise(r => setTimeout(r, 150)); return f(); };
  const push = (m, k, v) => { const L = m.get(k); L ? L.includes(v) || L.push(v) : m.set(k, [v]); }, memo = (m, k, f) => { if (!m.has(k)) m.set(k, f().catch(e => { m.delete(k); throw e; })); return m.get(k); };
  const getJ = f => fetch(DATA_BASE + f, { cache: 'no-cache' }).then(r => r.ok ? r.json() : Promise.reject(new Error(`${f} ${r.status}`)));

  /* ── 사이트가 쓴 문장(HTML) → 글. 굵은 글씨만 ** 로 남김 ── */
  const text = n => n.nodeType === 3 ? n.data : n.nodeType !== 1 ? '' : n.tagName === 'BR' ? ' ' : (x => /^(B|STRONG)$/.test(n.tagName) && x.trim() ? x.replace(/^(\s*)([\s\S]*?)(\s*)$/, '$1**$2**$3') : x)([...n.childNodes].map(text).join(''));
  const dom = h => { const t = document.createElement('template'); t.innerHTML = String(h ?? ''); return t.content; }, say = n => n ? [...n.childNodes].map(text).join('').replace(/\s+/g, ' ').trim() : '', plain = h => say(dom(h));
  const block = (e, q, c, li, i) => ({ q: say(e.querySelector(q)), c: say(e.querySelector(c)), ev: [...e.querySelectorAll(li)].map(say).filter(Boolean), i: say(e.querySelector(i)) });

  /* ── 게임 목록: 사이트 검색(SBS)과 같은 목록. 앱 ID 가 같거나, 같은 나라에서 이름과 회사가 같으면 한 게임 ── */
  let keyOf = new Map(), headOf = new Map(), entOf = new Map(); const genre = new Map();
  const JOSA = /(에게|에서|이랑|이나|부터|까지|처럼|보다|하고|이란|이는|이가|은|는|이|가|을|를|의|랑|과|와|도|만|로|나|에)$/;
  const NICK = { lineagem: '리니지M', lineagew: '리니지W', lineage2m: '리니지2M', 뮤: '뮤 모나크2', 피파모바일: 'FC 모바일', 피파: 'FC 모바일', 포켓카드: '포켓몬 카드 게임 Pocket', 포케카: '포켓몬 카드 게임 Pocket', 롤체: '전략적 팀 전투', 롤토체스: '전략적 팀 전투', 와리: '와일드 리프트', 붕스: '붕괴: 스타레일', 스타레일: '붕괴: 스타레일', 젠존제: '젠레스 존 제로', 블아: '블루 아카이브', 브스: '브롤스타즈', 림버스: 'Limbus Company', 페그오: 'Fate/Grand Order', 브더: '브라운더스트2', 브더2: '브라운더스트2', 세나리: '세븐나이츠 리버스', 세나리버스: '세븐나이츠 리버스', 리니지엠: '리니지M', 린엠: '리니지M', 린저씨: '리니지M', 운빨: '운빨존많겜', 냥코: '냥코 대전쟁', 메키: '메이플 키우기', 메이플키우기: '메이플 키우기', 메엠: '메이플스토리M', 로블: '로블록스', 배그모바일: '배틀그라운드', 배그: '배틀그라운드', 클로: '클래시 로얄', 클오클: '클래시 오브 클랜', 카러플: '카트라이더 러쉬플러스', 던파모바일: '던전앤파이터 모바일', 던파모: '던전앤파이터 모바일', 마비모바일: '마비노기 모바일', 마비모: '마비노기 모바일', 우마무스메: '우마무스메 프리티 더비', 컴프야: '컴투스프로야구', 모동숲: '동물의 숲', 콤파스: 'コンパス', 파즈도라: 'パズル&ドラゴンズ', 블리치미러즈하이: 'BLEACH Mirrors High', 화아: '화이트아웃 서바이벌', 화이트아웃: '화이트아웃 서바이벌', 포켓몬고: 'Pokémon GO', 포고: 'Pokémon GO', 포켓몬슬립: 'Pokémon Sleep', 포켓몬챔피언스: 'Pokémon Champions', 포켓: '포켓몬 카드 게임 Pocket', 포카포켓: '포켓몬 카드 게임 Pocket', 피크민: 'Pikmin Bloom', 피크민블룸: 'Pikmin Bloom', 이풋볼: 'eFootball', 유희왕: 'Yu-Gi-Oh! Master Duel', 마스터듀얼: 'Yu-Gi-Oh! Master Duel', 어몽어스: 'Among Us', 원피스: 'ONE PIECE', 바운티러쉬: 'ONE PIECE', 드래곤볼레전즈: 'DRAGON BALL LEGENDS', 디지몬: 'DIGIMON ALYSION', 아이온2: 'AION2', 아이온: 'AION2', 솔인챈트: 'SOL: enchant', 메탈슬러그: 'METAL SLUG RUSH', 블리치: 'BLEACH Mirrors High', 워프레임: 'Warframe', 홀로라이브: 'hololive Dreams', 구스구스덕: 'Goose Goose Duck', 위저드리: 'Wizardry Variants Daphne', 툰블라스트: 'Toon Blast', 우노: 'UNO!', 루미큐브: 'Rummikub', 몹컨트롤: 'Mob Control', 타이디하우스: 'Tidy House', 림버스컴퍼니: 'Limbus Company', 쿠오븐: '쿠키런: 오븐브레이크', 쿠킹덤: '쿠키런: 킹덤', 세나: '세븐나이츠 리버스', 나혼렙: '나 혼자만 레벨업:어라이즈', 명방: '명일방주', 던파: '던전앤파이터 모바일', 검사모: '검은사막 모바일', 캔크: '캔디크러쉬사가',
    몬스트: 'モンスターストライク', 몬스터스트라이크: 'モンスターストライク', 퍼드: 'パズル&ドラゴンズ', 퍼즐앤드래곤: 'パズル&ドラゴンズ', 도칸배틀: 'ドラゴンボールZ ドッカンバトル', 프로스피: 'プロ野球スピリッツA', 프로야구스피리츠: 'プロ野球スピリッツA', 학마스: '学園アイドルマスター', 학원아이돌마스터: '学園アイドルマスター', 프로세카: 'プロジェクトセカイ', 프로젝트세카이: 'プロジェクトセカイ', 드퀘워크: 'ドラゴンクエストウォーク', 드래곤퀘스트워크: 'ドラゴンクエストウォーク', 황야행동: '荒野行動', 방치소녀: '放置少女', 그랑블루판타지: 'グランブルーファンタジー', 주술회전: '呪術廻戦', 앙상블스타즈: 'あんさんぶるスターズ', 신장의야망: '信長の野望', 왕자영요: '王者荣耀', 화평정영: '和平精英', 몽환서유: '梦幻西游', 신마지탑: '神魔之塔', 전설대결: '傳說對決', 모노폴리고: 'MONOPOLY GO!', 코인마스터: 'Coin Master', 포트나이트: 'Fortnite', 프리파이어: 'Free Fire', 콜오브듀티: 'Call of Duty', 빙고블리츠: 'Bingo Blitz' };
  /* 나라마다 앱이 따로인 게임: 한국 이름 → 그 나라 이름 */
  const AWAY = { 블루아카이브: { jp: 'ブルーアーカイブ' }, 우마무스메프리티더비: { jp: 'ウマ娘 プリティーダービー', us: 'Umamusume' }, 마비노기모바일: { jp: 'マビノギモバイル', tw: '瑪奇 Mobile' }, 명일방주엔드필드: { us: 'Arknights: Endfield', jp: 'アークナイツ：エンドフィールド', tw: '明日方舟：終末地', cn: '明日方舟：终末地' }, 명일방주: { us: 'Arknights', jp: 'アークナイツ', tw: '明日方舟', cn: '明日方舟' }, 리니지m: { tw: '天堂M' }, 리니지w: { tw: '天堂W' }, 냥코대전쟁: { jp: 'にゃんこ大戦争', tw: '貓咪大戰爭' }, 오딘: { jp: 'オーディン', tw: '奧丁' }, 승리의여신니케: { tw: '勝利女神', cn: '胜利女神' }, 배틀그라운드: { us: 'PUBG MOBILE', jp: 'PUBG MOBILE', tw: 'PUBG MOBILE', cn: '和平精英' }, 원신: { cn: '原神' }, 붕괴스타레일: { cn: '崩坏：星穹铁道' }, 명조: { cn: '鸣潮' }, 젠레스존제로: { cn: '绝区零' }, 화이트아웃서바이벌: { cn: '无尽冬日' }, 던전앤파이터모바일: { cn: '地下城与勇士' }, 전략적팀전투: { cn: '金铲铲之战' }, 와일드리프트: { cn: '英雄联盟手游', tw: '《英雄聯盟' }, 클래시로얄: { cn: '部落冲突:皇室战争' }, 클래시오브클랜: { cn: '部落冲突' }, 브롤스타즈: { cn: '荒野乱斗' }, 러브앤딥스페이스: { cn: '恋与深空', tw: '戀與深空', jp: '恋と深空' }, 벽람항로: { jp: 'アズールレーン', tw: '碧藍航線' }, 아주르프로밀리아: { jp: 'アズールプロミリア', tw: '藍色星原' }, 트릭컬리바이브: { jp: 'トリッカル' }, 리버스1999: { jp: 'リバース：1999' }, 몬스터헌터아웃랜더스: { jp: 'モンスターハンターアウトランダーズ' }, 몬스터헌터나우: { jp: 'モンスターハンターNow', tw: 'Monster Hunter Now' }, 일곱개의대죄: { us: 'The Seven Deadly Sins', jp: '七つの大罪 光と闇の交戦', tw: '七大罪：光與暗之交戰' }, 드래곤볼레전즈: { jp: 'ドラゴンボール レジェンズ' }, 메멘토모리: { jp: 'メメントモリ', tw: 'MementoMori' }, 삼국지전략판: { tw: '三國志・戰略版', cn: '三国志·战略版' }, 삼국지전기판: { jp: '三國志 戦棋版', tw: '三國志·戰棋版' }, 메이플스토리m: { tw: '楓之谷M' }, 실버팰리스: { cn: '白银之城' } };
  const COMMON = new Set('게임 순위 매출 인기 신작 장르 시장 차트 한국 미국 일본 대만 중국 구글 애플 뉴스 업데이트 마케팅 광고 소재 스팀 퍼즐 전략 액션 카드 보드 스포츠 레이싱 시뮬레이션 롤플레잉 어드벤처 캐주얼 아케이드 비교 분석 요즘 이번 지난 오늘 어제 최근 상위권 하위권 성과 흥행 출시 예정 사전예약 행사 회사 퍼블리셔 방치형 키우기 서바이벌 온라인 모바일 비디오 콜라보 콜라보레이션 히어로 나이트 디펜스 드래곤 삼국지 고스톱 맞고 이벤트 신규 버전 시즌 rpg mmorpg tcg fps game world king hero the 합성 머지 매치 데이터 자료 정보 기준 추천 무료 유료'.split(' ').map(nz));
  const ALIAS = { 넷마블: 'netmarble', 넥슨: 'nexon', 엔씨소프트: '\\bnc(soft| corp)', 엔씨: '\\bnc(soft| corp)', nc: '\\bnc(soft| corp)', ncsoft: '\\bnc(soft| corp)', 카카오게임즈: 'kakao', 카카오: 'kakao', 컴투스: 'com2us', 크래프톤: 'krafton', 데브시스터즈: 'devsisters', 위메이드: 'wemade', 펄어비스: 'pearl ?abyss', 스마일게이트: 'smilegate', 호요버스: 'cognosphere|mihoyo|hoyoverse', 미호요: 'cognosphere|mihoyo|hoyoverse', 슈퍼센트: 'supercent', 모비릭스: 'mobirix', 게임듀오: 'gameduo', 프로젝트문: 'project moon', 마이크로펀: 'microfun', 에피드게임즈: 'epid ?games', 펀플러스: 'funplus', 하이브로: 'highbrow', 감마니아: 'gamania', 킹넷: 'kingnet', 문액티브: 'moon active', 피크게임즈: '^peak\\b', hoyoverse: 'cognosphere|mihoyo|hoyoverse', 센추리게임즈: 'century games', 드림게임즈: 'dream games', 플레이릭스: 'playrix', 슈퍼셀: 'supercell', 텐센트: 'tencent|腾讯|level infinite|proxima', 네오위즈: 'neowiz', 그라비티: 'gravity', 시프트업: 'shift ?up', 반다이남코: 'bandai', 코나미: 'konami', 스퀘어에닉스: 'square enix', 넷이즈: 'netease|网易', 하비: 'habby', 킹: '^king\\b', 로블록스: 'roblox', 웹젠: 'webzen', 더블유게임즈: 'doubleu', '111퍼센트': '111', 쿠로게임즈: 'kuro', 엔에이치엔: '^nhn', nhn: '^nhn', 조이시티: 'joycity', 라인게임즈: 'line games', 그라비티게임즈: 'gravity', 릴리스: 'lilith', 유조이: 'ujoy', 퍼펙트월드: 'perfect world', 카겜: 'kakao', 세이게임즈: 'saygames', 포노스: 'ponos', 스코플리: 'scopely', 쿠카게임즈: 'qookka', ea: 'electronic arts', 요스타: 'yostar', 빌리빌리: 'bilibili', 사이게임즈: 'cygames', 애니플렉스: 'aniplex', 겅호: 'gungho', 코에이: 'koei', 페이퍼게임즈: 'paper games', 하이퍼그리프: 'hypergryph|gryph', 넵튠: 'neptune', 쿡앱스: 'cookapps', 블리자드: 'blizzard', 가레나: 'garena', 라이엇: 'riot games', 플레이티카: 'playtika', 유비소프트: 'ubisoft', 에픽게임즈: 'epic games' };
  const corp = q => { const k = nz(q); return new RegExp(ALIAS[k] || String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); };
  const LABEL = /주년|周年|anniver|\d\s?(회|일|연차|연|뽑|버전|차)|\d+\.\d|오픈|무료|사전|콜라보|collab|コラボ|업데이트|update|시즌|season|지급|증정|기념|이벤트|event|축제|크리스마스|christmas|할로윈|halloween|신규/i;
  function build() {
    const E = [...SBS.index.values()], up = new Map(), id = e => e.st + ':' + e.pkg, root = k => { while (up.get(k) !== k) k = up.get(k); return k; }, join = (a, b) => up.set(root(a), root(b)), pk = new Map(), nm = new Map();
    E.forEach(e => up.set(id(e), id(e)));
    E.forEach(e => {
      const k = id(e); pk.has(e.pkg) ? join(k, pk.get(e.pkg)) : pk.set(e.pkg, k);
      for (const c in e.C) { const x = e.C[c], n = c + ':' + getGameKey(x.name), p = pubKey(x.pub || e.pub), L = nm.get(n) || []; L.forEach(o => pubSame(o.p, p) && join(k, o.k)); L.push({ k, p }); nm.set(n, L); }
    });
    /* 구글과 애플에 회사 이름을 다르게 올린 같은 게임 (라스트 어사일럼: 37GAMES ↔ WISENESS): 한쪽 마켓에만 있는 두 앱의 이름이 똑같거나, 이름 앞부분과 회사가 같을 때. 그런 앱이 마켓마다 하나씩일 때만 이음 */
    const B = new Map(); E.forEach(e => { const r = root(id(e)), g = B.get(r) || B.set(r, { r, st: new Set(), n: new Set(), h: new Set(), p: new Set(), to: new Set() }).get(r); g.st.add(e.st); for (const c in e.C) { const x = e.C[c], p = pubKey(x.pub || e.pub); if (p) g.p.add(p); x.al.forEach(n => { g.n.add(nz(n)); g.h.add(nz(n.split(/[:：\-–—(]/)[0])); }); } });
    const A = [...B.values()], one = (g, st) => g.st.size === 1 && g.st.has(st), kin = (a, b) => [...a.p].some(x => [...b.p].some(y => pubSame(x, y))), tie = (a, b) => { a.to.add(b); b.to.add(a); }, by = f => { const M = new Map(); A.forEach(g => g[f].forEach(k => k.length > 1 && push(M, k, g))); return [...M.values()].filter(L => L.length > 1); };
    for (const L of by('n')) { const g = L.filter(x => one(x, 'gp')), a = L.filter(x => one(x, 'ios')); if (g.length === 1 && a.length === 1) tie(g[0], a[0]); }
    for (const L of by('h')) for (const g of L.filter(x => one(x, 'gp'))) { const M = L.filter(x => x !== g && kin(g, x)); if (M.length === 1 && one(M[0], 'ios') && !L.some(x => x !== g && x !== M[0] && kin(M[0], x))) tie(g, M[0]); }
    A.forEach(g => { const [a] = g.to; if (one(g, 'gp') && g.to.size === 1 && a.to.size === 1) join(a.r, g.r); });
    DB.games = new Map(); keyOf = new Map(); headOf = new Map(); entOf = new Map(); const old = add(DB.today, -14);
    E.forEach(e => { const r = root(id(e)); let G = DB.games.get(r); if (!G) DB.games.set(r, G = { id: r, ents: [], names: {}, all: new Set(), icon: '', genre: '', now: 999, last: '' }); G.ents.push(e); entOf.set(id(e), G); });
    for (const G of DB.games.values()) {
      G.ents.sort((a, b) => (b.st === 'gp') - (a.st === 'gp'));
      for (const e of G.ents) { G.icon ||= e.icon; G.genre ||= genre.get(id(e)) || ''; for (const c in e.C) { const x = e.C[c]; G.names[c] ||= x.name; x.al.forEach(n => G.all.add(n)); if (x.last > G.last) G.last = x.last; for (const k in x.rank || {}) G.now = Math.min(G.now, +x.rank[k] + (c === 'kr' ? 0 : 60) + (k === 'sales' ? 0 : 40)); } }
      const h = CO.find(c => G.names[c]), e = G.ents.find(e => e.C[h]); G.name = G.names[h] || G.ents[0].pkg; G.pub = has(e?.C[h].pub || e?.pub); G.recent = G.last >= old;
      G.keys = [...new Set([...G.all].map(nz))].filter(Boolean); G.heads = [...new Set([...G.all].flatMap(n => { const [a, ...t] = n.split(/[:：\-–(]/), b = t.join(' ').trim(); return [nz(a), b && !LABEL.test(b) && !b.split(/\s+/).every(w => COMMON.has(nz(w))) ? nz(b) : '']; }))].filter(x => x.length > 1);
      G.keys.forEach(k => push(keyOf, k, G)); G.heads.forEach(k => push(headOf, k, G));
    }
  }
  /* ── 불러오기: 먼저 최근 2주 목록(사이트가 이미 받은 스냅샷). 거기 없는 이름을 물을 때만 전체 기간 ── */
  let loading, full = null; const LT = {};
  const latest = st => LT[st] ||= glChartsLoad(st).then(o => { if (Object.values(o).some(x => KS.some(k => x[k]?.err))) delete LT[st]; return o; }).catch(e => { delete LT[st]; throw e; });
  const load = () => loading ||= (async () => {
    await SBS.loadSnap(); const J = await snapLoad().catch(() => null);
    for (const st in J?.charts || {}) for (const c in J.charts[st]) KS.forEach(k => (J.charts[st][c][k]?.rows || []).forEach(r => r[4] && has(r[5]) && genre.set(st + ':' + r[4], has(r[5]))));
    if (!SBS.index.size) await SBS.loadAll(); DB.today = (await latest('gp')).kr?.sales?.date || kstTodayStr(); build(); if (!DB.games.size) throw new Error('게임 목록을 받지 못함'); return DB;
  })().catch(e => { loading = null; throw e; });
  /* 지금 차트에 없는 게임의 장르까지: 업데이트 · 마케팅 자료를 장르나 회사로 거를 때 */
  let filled = null; const fill = () => filled ||= loadFull().then(async () => { for (const k of KS) (await holders('kr', 'gp', k, 100, ym0(DB.today, -3) + '-01', DB.today, true)).rows.forEach(r => r.genre && !genre.has('gp:' + r.pkg) && genre.set('gp:' + r.pkg, r.genre)); build(); return DB; }).catch(e => { filled = null; throw e; });
  const loadFull = () => full ||= load().then(() => SBS.loadAll()).then(() => { build(); return DB; }).catch(e => { full = null; throw e; });

  /* ── 이름 찾기 ── */
  function find(q, max = 8, all = false) {
    const k = nz(NICK[nz(q)] || q), p = strip(q).toLowerCase(), L = []; if (!k) return [];
    for (const G of DB.games.values()) { if (!all && !G.recent) continue; const s = G.keys.includes(k) || G.ents.some(e => e.pkg.toLowerCase() === p) ? 0 : G.heads.includes(k) ? 1 : G.keys.some(x => x.startsWith(k)) ? 2 : k.length > 1 && G.keys.some(x => x.includes(k)) ? 3 : 9; if (s < 9) L.push([s, G]); }
    return L.sort((a, b) => a[0] - b[0] || a[1].now - b[1].now || b[1].last.localeCompare(a[1].last) || a[1].name.length - b[1].name.length).slice(0, max).map(x => x[1]);
  }
  /* 문장 안의 게임 이름: 낱말 1~8개 묶음을 조사 떼고 이름과 맞춰 봄. rest = 이름에 쓰이지 않은 나머지 말
     나라 · 마켓을 말했으면(o.c, o.st) 그곳에 기록이 있는 앱부터, 이름까지 똑같으면 그곳 기록이 더 최근인 앱부터 */
  const seat = (G, o) => o.c || o.st ? G.ents.filter(e => !o.st || e.st === o.st).flatMap(e => o.c ? [e.C[o.c]?.last || ''] : Object.values(e.C).map(x => x.last)).sort().at(-1) || '' : '';
  const COP = /(?:이라(?:던데|면서|는데|고|며)|이(?:었[어나지죠]|에요|예요|야|지|죠|니|냐|네|래|구나|군|요|잖아요?)|인(?:가요|가|지|데요|데|듯)|일까요?|입니[다까]|였[어나지죠]|라(?:던데|면서|는데|고|며)|맞[지아나죠]|예요|에요|구나|군|잖아요?|요|야|지|죠|니|냐|네|래|임)$/, ATTN = /(?:이?든지?|이?라도|조차|마저|밖에|뿐|이?라는|이?라면|이?란|이?면|한테서?|에게서?|으로|님|쪽|들|[꺼거것껀건])(?:은|는|이|가|도|을|를|만|의|로|에)?$/;
  function spot(text, o = {}) {
    const W = String(text).split(/[\s,?!~"'“”‘’]+|\.(?=\s|$)/).filter(Boolean), hit = new Map(), by = {}, used = new Set(), alt = {}; let cop = false; const here = (a, b) => !!seat(b, o) - !!seat(a, o), best = (L, same) => L.filter(G => o.all || G.recent).sort((a, b) => (same ? seat(b, o).localeCompare(seat(a, o)) : here(a, b)) || a.now - b.now || b.last.localeCompare(a.last));
    for (let n = Math.min(8, W.length); n > 0; n--) for (let i = 0; i + n <= W.length; i++) {
      if ([...Array(n)].some((_, j) => used.has(i + j))) continue; const w = W.slice(i, i + n).join(' '), raw = nz(w);
      for (const k of new Set([raw, raw.replace(JOSA, ''), raw.replace(JOSA, '').replace(JOSA, ''), ...(COMMON.has(raw) || headOf.has(raw) ? [] : [raw.replace(COP, ''), raw.replace(ATTN, '')])])) {
        if (k.length < 2 && !NICK[k] || COMMON.has(k) || ALIAS[k] && k !== '로블록스' || /^\d+$/.test(k)) continue;
        let L = best(keyOf.get(k) || [], true), near = false; if (o.c && !(L.length && seat(L[0], o))) { const H = best((headOf.get(k) || []).filter(G => seat(G, o))); if (H.length) L = H; }      // 그 나라에서 쓰는 이름
        if (!L.length) L = best(headOf.get(k) || []); if (!L.length && NICK[k]) L = find(NICK[k], 8, o.all).sort(here).slice(0, 1);
        if (!L.length && k.length > 2 && [raw, raw.replace(JOSA, ''), raw.replace(JOSA, '').replace(JOSA, '')].includes(k) && !(n > 1 && k.length < 5) && !(n < 2 && COMMON.has(raw.replace(JOSA, '')))) { L = best([...DB.games.values()].filter(G => (o.all || G.now < 400) && G.keys.some(x => x.startsWith(k)))); near = true; }
        if (!L.length) continue; hit.set(L[0].id, L[0]); by[L[0].id] ||= k; if (![raw, raw.replace(JOSA, ''), raw.replace(JOSA, '').replace(JOSA, ''), raw.replace(ATTN, '')].includes(k)) cop = true; for (let j = 0; j < n; j++) used.add(i + j);
        if (near && !alt[L[0].id]) { const more = L.slice(1).filter(x => x.now < 260 && short(x.name) !== short(L[0].name)).slice(0, 2); if (more.length) alt[L[0].id] = more; } break;
      }
    }
    return Object.assign([...hit.values()].slice(0, 5), { rest: W.filter((_, i) => !used.has(i)).join(' '), alt, by, cop });
  }
  const like = (w, m = 3) => {
    const g2 = s => { const x = new Set(); for (let i = 0; i < s.length - 1; i++) x.add(s.slice(i, i + 2)); return x; }, a = g2(nz(w)), L = []; if (!a.size) return [];
    for (const G of DB.games.values()) { if (!G.recent) continue; let b = 0; for (const k of [...G.keys, ...G.heads]) { const x = g2(k); let n = 0; a.forEach(v => { if (x.has(v)) n++; }); b = Math.max(b, 2 * n / (a.size + x.size)); } if (b >= .5) L.push([b, G]); }
    return L.sort((p, q) => q[0] - p[0] || p[1].now - q[1].now).slice(0, m);
  };
  /* 그 나라에 다른 앱으로 나온 같은 게임 (블루 아카이브 ↔ ブルーアーカイブ). 없으면 그대로. 앞부분이 같은 다른 게임(명일방주 ↔ 명일방주: 엔드필드)과 섞이지 않게 가장 길게 맞는 이름의 짝만 봄 */
  const PAIR = Object.entries(AWAY).map(([kr, m]) => ({ kr, ...m }));
  function pair(G) {
    const K = [...G.keys, ...G.heads]; let to = null, len = 0;
    for (const m of PAIR) for (const n of Object.values(m)) { const w = nz(n); if (w.length > len && K.some(k => k.startsWith(w))) { to = m; len = w.length; } }
    return to;
  }
  /* 짝에 그 나라 이름이 없으면 한국 앱 (중국 原神 → 일본은 한국과 같은 앱) */
  function away(G, c) { if (!c || G.names[c]) return G; const m = pair(G), at = n => n && find(n, 5, true).find(g => g.names[c] && pair(g) === m); return m && (at(m[c]) || at(m.kr)) || G; }
  /* 나라마다 앱이 따로인 게임인데 최근 2주 목록에 그 나라 앱이 없음: 전체 기간을 불러와야 보임 */
  const lost = (G, c) => !!c && !G.names[c] && !!pair(G) && away(G, c) === G;
  const nick = G => { const s = short(G.name); return spot(s + ' 순위')[0]?.id === G.id ? s : G.name; }, of = k => entOf.get(k), key = G => G.ents[0].st + ':' + G.ents[0].pkg;
  /* 그 나라 이름이 한자 · 가나면 한국 이름을 함께 */
  const local = (G, c) => { const n = G.names[c] || G.name, k = G.names.kr; return c !== 'kr' && k && /[\u3040-\u30ff\u4e00-\u9fff]/.test(n) && nz(short(k)) !== nz(short(n)) ? `${short(n)}(${short(k)})` : short(n); };

  /* ── 순위: 시트의 줄 그대로 (변동도 시트에 적힌 값) ── */
  const row = (r, c, st) => ({ d: rowDate(r), rank: rankOf(r), chg: strip(r[2]), name: gameName(r), pkg: strip(r[4]), genre: has(r[5]), pub: has(r[6]), rate: has(scoreOf(r)), icon: http(strip(r[9])), c, st });
  async function chart(c, st, k, d) {
    const X = (await latest(st))[c]?.[k];
    if (!d || d === X?.date) { if (!X || X.err || !X.rows.length) throw new Error('순위표를 받지 못함'); return { date: X.date, rows: X.rows.map(r => row(r, c, st)) }; }
    const D = await mvDatesLoad(st, c); if (!D.includes(d)) return { date: d, rows: null, first: D[0], last: D.at(-1), dates: D };
    return { date: d, rows: (await mvRowsLoad(st, c, k, d) || []).map(r => row(r, c, st)) };
  }
  /* 일간 요약 메뉴의 '오늘의 시장 요약': 그 화면의 계산 함수에 그날과 바로 앞 수집일의 순위표를 넣음 */
  async function daily(c, st, d) {
    const L = (await latest(st))[c], D = await mvDatesLoad(st, c), a = d || L.sales.date; if (!D.length) throw new Error('수집 날짜를 받지 못함'); if (a !== L.sales.date && !D.includes(a)) return { miss: true, first: D[0], last: D.at(-1) };
    const b = D.filter(x => x < a).at(-1) || '', day = async (k, x) => { if (x === L[k].date && !L[k].err) return L[k].rows; const R = await mvRowsLoad(st, c, k, x); if (!R?.length) { mvState.rows.delete(`${st}:${c}:${k}:${x}`); throw new Error(`${x} 순위표를 받지 못함`); } return R; };
    const R = await Promise.all(KS.map(async k => ({ rows: (await Promise.all([b, a].filter(Boolean).map(x => day(k, x)))).flat() }))), S = buildSnapshotFallback(R[0], R[1]), pop = S.popularTop10[0], rise = S.salesRising[0], still = X => X.length > 0 && X.filter(x => /^(-|0)?$|유지/.test(String(x.change || '').trim())).length / X.length >= .9;
    const own = (x, chg) => x && { rank: x.rank, name: x.name, pkg: strip(x.appId), genre: has(x.genre), pub: has(x.publisher), icon: http(x.iconUrl), c, st, chg: chg || x.change };
    return { date: S.asOfDate, pop: own(pop), sales: own(S.salesTop10[0]), fresh: own(S.newEntries.find(x => x.name !== pop?.name) || S.newEntries[0], 'NEW'), up: rise && own(rise, `▲${rise.diff}`), still: [still(S.salesTop30) && KD.sales, still(S.popularTop30) && KD.popular].filter(Boolean) };
  }
  /* 순위표 여러 장에 함께 든 게임. 글로벌 순위의 '종합 상위권'과 같은 기준: 같은 앱, 많은 순위표에 든 순서, 같으면 평균 순위. 구글과 애플 사이만 게임 목록의 짝으로 이음
     on · off = 순위표 칸 [{ c, st, k }], min = 몇 장 이상. off 에 든 게임은 뺌 (나라마다 앱이 따로인 게임까지) */
  async function common(on, { off = [], min = on.length, top = 100, d, ok = () => true } = {}) {
    const all = [...on, ...off], T = await Promise.all(all.map(x => chart(x.c, x.st, x.k, d))), miss = T.find(x => !x.rows); if (miss) return { miss: true, first: miss.first, last: miss.last };
    const mix = new Set(all.map(x => x.st)).size > 1, id = r => mix && of(`${r.st}:${r.pkg}`)?.id || `${r.st}:${r.pkg}`, no = new Set(T.slice(on.length).flatMap(x => x.rows.map(id))), M = new Map(), avg = L => L.reduce((a, r) => a + r.rank, 0) / L.length;
    on.forEach((x, i) => T[i].rows.forEach(r => { if (r.rank > top) return; const k = id(r), g = M.get(k) || []; if (!g.some(y => y.i === i)) g.push({ ...r, i, k: x.k }); M.set(k, g); }));
    const apart = r => { const G = of(`${r.st}:${r.pkg}`); return !!G && off.some(x => { const H = away(G, x.c); return H !== G && H.ents.some(e => no.has(`${e.st}:${e.pkg}`) || no.has(H.id)); }); };
    return { date: T[0].date, L: [...M].filter(([k, g]) => g.length >= min && g.some(ok) && !no.has(k) && !(off.length && apart(g[0]))).map(x => x[1]).sort((a, b) => b.length - a.length || avg(a) - avg(b)) };
  }
  async function ids(G, st, c) {
    const L = G.ents.filter(e => e.st === st).sort((a, b) => (b.C[c]?.last || '').localeCompare(a.C[c]?.last || '')); if (L.length) return L.slice(0, 3).map(e => e.pkg);
    const o = G.ents.find(e => e.st !== st), x = o ? await gdLink(o.st, o.pkg).catch(() => '') : ''; return x ? [x] : [];
  }
  /* 한 칸(나라 × 스토어): 게임 상세 창과 같은 기록 */
  const IDS = '2026-09-08';
  /* 한국 구글의 첫 8일(8/31 ~ 9/7)은 이름만 적힌 순위 → 사이트 상세 창처럼 이름으로 이음. 파일을 못 읽으면 9/8부터 */
  const early = k => memo(SC, 'early:' + k, async () => (await Promise.all(['2026-08', '2026-09'].map(m => monthOf(rkSheet(SHEET[k], 'kr', 'gp'), m)))).flat().filter(r => rowDate(r) && rowDate(r) < IDS));
  async function cell(G, c, st) {
    const X = { G, c, st, pkg: '', name: G.names[c] || G.name, genre: G.genre, pub: G.pub, icon: G.icon, rate: '', date: '', rows: { sales: [], popular: [] }, now: {}, last: {}, any: false, err: false }; if (st === 'gp' && COUNTRIES[c].ios) return X;
    for (const p of await ids(G, st, c)) {
      const P = (await gdPkgLoad(p, st))?.[c]; if (!P) continue; if (KS.some(k => P[k]?.err)) { X.err = true; gdPkgCache.delete(`${st}:${p}`); }
      X.pkg ||= p; if (!KS.some(k => P[k]?.length)) continue; X.pkg = p; X.any = true; KS.forEach(k => X.rows[k] = (P[k] || []).map(r => row(r, c, st))); break;
    }
    if (X.any && c === 'kr' && st === 'gp') {
      const N = new Set(KS.flatMap(k => X.rows[k].map(r => getGameKey(r.name)))), E = await Promise.all(KS.map(k => early(k).catch(() => [])));
      KS.forEach((k, i) => { const L = E[i].filter(r => N.has(getGameKey(r))).map(r => row(r, c, st)).sort((a, b) => a.d.localeCompare(b.d)); if (L.length) { X.early = true; X.rows[k] = [...L, ...X.rows[k].filter(r => r.d >= IDS)]; } });
    }
    const L = await latest(st); KS.forEach(k => { const d = L[c]?.[k]?.date || '', z = X.rows[k].at(-1); X.now[k] = z && z.d === d ? z : null; X.last[k] = z?.d || ''; if (d > X.date) X.date = d; });
    const A = [...X.rows.sales, ...X.rows.popular].sort((a, b) => a.d.localeCompare(b.d)), z = A.at(-1); if (z) Object.assign(X, { name: z.name, genre: z.genre || X.genre, pub: z.pub || X.pub, icon: z.icon || X.icon, rate: A.filter(r => +r.rate > 0).at(-1)?.rate || '' }); return X;
  }
  /* 오늘 순위표에서 이 게임 자리: { gp: { kr: { sales: { rank, chg } | { out: 1 } (기록은 있으나 오늘은 밖) | {} (기록 없음) } } }. 나라마다 앱이 따로인 게임은 그 나라 앱의 자리 */
  async function today(G, sts) {
    const O = {}; await Promise.all(sts.map(async st => { const L = await latest(st); O[st] = {}; CO.forEach(c => { const E = away(G, c).ents.filter(e => e.st === st), P = new Set(E.map(e => e.pkg)); O[st][c] = {}; KS.forEach(k => { const r = (L[c]?.[k]?.rows || []).find(r => P.has(strip(r[4]))); O[st][c][k] = r ? { rank: rankOf(r), chg: strip(r[2]) } : E.some(e => e.C[c]) ? { out: 1 } : {}; }); }); })); return O;
  }
  /* 적혀 있는 출시일: 상위권 분석 → 신작 성과 → 출시일 파일 */
  async function born(G) { const p = G.ents.map(e => e.pkg), [T, M, D] = await Promise.all([taGet().catch(() => null), mtrGet().catch(() => null), dates().catch(() => ({}))]); return T?.games.find(x => p.includes(x.pkg))?.rel || M?.debut?.list.find(x => p.includes(x.pkg))?.rel || p.map(x => D[x]).find(Boolean) || ''; }
  /* 나라 · 스토어를 말하지 않았을 때: 한국부터, 그 나라에서 기록이 가장 최근인 스토어 (같으면 구글) */
  /* 일본 · 대만 · 중국 이름으로 물었으면 그 이름을 쓰는 나라 */
  const home = (G, k) => { if (!k || !/[\u3040-\u30ff\u4e00-\u9fff]/.test(k)) return ''; const L = CO.filter(c => c !== 'us' && G.ents.some(e => e.C[c])); return L.find(c => nz(G.names[c] || '').includes(k)) || (/[\u3040-\u30ff]/.test(k) ? ['jp'] : ['tw', 'cn', 'jp']).find(c => L.includes(c)) || ''; };
  function land(G, c, st) {
    const one = st && st !== 'both', L = (c ? [c] : CO).flatMap(c => G.ents.filter(e => e.C[c] && (!one || e.st === st)).map(e => ({ c, st: e.st, last: e.C[c].last }))), h = L[0]?.c;
    return L.filter(x => x.c === h).sort((a, b) => b.last.localeCompare(a.last) || (b.st === 'gp') - (a.st === 'gp'))[0] || { c: c || 'kr', st: c === 'cn' ? 'ios' : one ? st : 'gp' };
  }
  /* 첫 8일에서 이름을 찾지 못한 게임은 그 8일을 '100위 밖'으로 세지 않게 뺌 */
  async function series(X, k, from, to) { let D = await gdCountryDates(X.c, X.st); if (!D.length) D = X.rows[k].map(r => r.d); D = D.filter(d => d >= from && d <= to && !(X.c === 'kr' && X.st === 'gp' && d < IDS && !X.early)); const M = new Map(X.rows[k].map(r => [r.d, r.rank])); return { days: D, v: D.map(d => M.get(d) || 0) }; }      // 0 = 100위 밖
  /* 순위 선에 찍는 업데이트 날: 작은 구글 파일에서만 (앱스토어 파일은 몇 MB) */
  const marks = async X => X.st === 'gp' ? ((await gdUpdLoad('gp', X.c))?.[X.pkg] || []).filter(u => u?.d) : [];
  async function updates(G, c, st) { for (const p of await ids(G, st, c)) { const L = await updMerged(st, c, p); if (L.length) return L; } return []; }
  const adx = G => { const p = G.ents.map(e => e.pkg); return (adsIndex || []).find(x => p.includes(x.pkg)) || (adsIndex || []).find(x => G.keys.includes(nz(x.name))) || null; };
  async function ads(G) {
    await adsIndexLoad(); const x = adx(G); if (!x) return null;
    const R = adsCache[x.pkg] ||= await getJ(`ads/${encodeURIComponent(x.pkg)}.json`); return { x, R, B: adsBuild(R) };
  }
  /* 소재 크게 보기에 쓸 그 게임의 소재 전부 */
  const creatives = async p => adsBuild(adsCache[p] ||= await getJ(`ads/${encodeURIComponent(p)}.json`));

  /* ── 다른 나라 · 스토어의 넉 달 순위 (사이트 시장 분석과 같은 범위 · 같은 저장 칸) → 사이트의 계산 함수를 그 자료로 돌림
     넉 달보다 앞은 물은 때가 거기 있을 때만 그 달부터 더 읽음(far). 기록이 시작된 달보다 앞은 묻지 않음 ── */
  const SC = new Map(), IX = new Map(), ym0 = (d, n) => { const [y, m] = d.split('-').map(Number); return iso(new Date(y, m - 1 + n, 1)).slice(0, 7); }, startOf = async (c, st) => (await mvDatesLoad(st, c))[0] || '';
  const monthOf = (sh, m) => memo(SC, `${sh}:${m}`, async () => {
    const past = m < kstTodayStr().slice(0, 7), ck = `${sh}:${m}`, hit = past ? await monthCacheGet(ck) : null; if (Array.isArray(hit?.rows) && Date.now() - hit.savedAt < MONTH_CACHE_TTL) return hit.rows;
    const { rows } = await fetchSheetData(sh, 1, `A >= date '${m}-01' and A < date '${ym0(m, 1)}-01'`); if (past) monthCacheSet(ck, { rows, savedAt: Date.now() }); return rows;
  });
  const rowsOf = async (c, st, k, far) => { const z = (await latest(st))[c][k].date.slice(0, 7), sh = rkSheet(SHEET[k], c, st), L = []; for (let m = far || ym0(z, -3); m <= z; m = ym0(m, 1)) L.push(m); return (await Promise.all(L.map(m => monthOf(sh, m)))).flat(); };
  const firstOf = (c, st, k) => memo(SC, `fs:${st}:${c}:${k}`, async () => {
    const sh = rkSheet(SHEET[k], c, st), [pk, nm] = await Promise.all([mkGvizRows(sh, "select E, min(A) where E is not null and E != '' group by E"), mkGvizRows(sh, 'select D, min(A) where D is not null group by D')]), pkgFirst = new Map(), nameFirst = new Map();
    pk.forEach(x => { const p = String(x[0]?.v || '').trim(), d = gsCellDate(x[1]); if (p.includes('.') && d) pkgFirst.set(p, d); }); nm.forEach(x => { const n = getGameKey(cleanValue(x[0])), d = gsCellDate(x[1]); if (n !== '-' && d && (!nameFirst.has(n) || d < nameFirst.get(n))) nameFirst.set(n, d); });
    return { pkgFirst, nameFirst, pkgStart: [...pkgFirst.values()].sort()[0] || '', nameStart: [...nameFirst.values()].sort()[0] || '' };
  });
  async function scoped(c, st, fn, first, from) {
    const z = (await latest(st))[c]?.sales?.date || DB.today, w0 = ym0(z, -3), a0 = from && from.slice(0, 7) < w0 ? [from, await startOf(c, st)].sort().at(-1).slice(0, 7) : '', far = a0 && a0 < w0 ? a0 : '';
    const here = () => !far && c === COUNTRY && st === STORE, id = `${st}:${c}:${far}`;
    if (here() && await until(() => rawStore.sales && rawStore.popular)) {
      const t = toD(latestDate(rawStore.sales)), miss = [0, 1, 2, 3].some(i => { const a = new Date(t.getFullYear(), t.getMonth() - i, 1); return KS.some(k => !loadedMonths[k].has(ymKey(a.getFullYear(), a.getMonth() + 1))); });
      if (miss) await mkEnsureHistory(); if (first) await Promise.all(KS.map(k => mkLoadFirstSeen(k))); if (here()) return fn();
    }
    const [R, F] = await Promise.all([Promise.all(KS.map(k => rowsOf(c, st, k, far))), first ? Promise.all(KS.map(k => firstOf(c, st, k))) : [null, null]]), ix = IX.get(id) || [null, null];
    const keep = [rawStore.sales, rawStore.popular, mkFirstSeenCache.sales, mkFirstSeenCache.popular, iconIndexSales, iconIndexPopular, mkIndexCache.sales, mkIndexCache.popular];
    try {                                                                     // fn 은 기다림(await) 없이 끝나야 함: 그동안만 사이트 자료를 바꿔 끼움
      KS.forEach((k, i) => { rawStore[k] = ix[i]?.data || { cols: [], rows: R[i] }; mkFirstSeenCache[k] = F[i]; mkIndexCache[k] = ix[i]?.index || null; });
      iconIndexSales = ix[0]?.icons || buildIconIndex(rawStore.sales); iconIndexPopular = ix[1]?.icons || buildIconIndex(rawStore.popular); const out = fn();
      IX.set(id, KS.map((k, i) => ({ data: rawStore[k], index: mkIndexCache[k], icons: i ? iconIndexPopular : iconIndexSales }))); return out;
    } finally { [rawStore.sales, rawStore.popular, mkFirstSeenCache.sales, mkFirstSeenCache.popular, iconIndexSales, iconIndexPopular, mkIndexCache.sales, mkIndexCache.popular] = keep; }
  }
  /* 시장 구조 메뉴: 결론 두 문장과 지난주 비중 */
  const structure = async (c, st, want, first) => { first = await startOf(c, st); return scoped(c, st, () => {
    const lm = mkTargetWeekMonday(); if (!lm) return null; const D = mkGetIndex('sales').dates, mon = want && want < lm ? want : lm, O = { c, st, mon, end: add(mon, 6), last: mon === lm, name: rpWeekName(mon), first: first || D[0], base: D.at(-1) }; if (!D.some(d => d >= mon && d <= O.end)) return { ...O, miss: true };
    KS.forEach(k => {
      const I = mkGetIndex(k), W = mkGenreWeeks(I, mon), P = mkPubScores(I, mon), a = W.lastShare, b = W.prevShare;
      O[k] = { genre: plain(mkGenreLine(W)), pub: plain(mkPubLine(P)), genres: [...a.counts.keys()].filter(g => !bizIsMiscGenre(g)).map(g => ({ t: g, v: mkGenrePct(a, g), d: b?.total ? mkGenrePct(a, g) - mkGenrePct(b, g) : null })).sort((x, y) => y.v - x.v), all: P.arr.map((x, i) => ({ t: x.publisher, v: x.score / P.total * 100, n: `${x.games.size}개`, i: i + 1 })) }; O[k].pubs = O[k].all.slice(0, 10);
    }); return O;
  }, false, want && add(want, -49)); };
  /* 시장 구조의 포지션 맵: 매출형 · 인기형 · 균형형 (사이트의 보기 버튼과 같은 조건) */
  const position = (c, st, v) => scoped(c, st, () => { const D = mkPosData(); if (!D) return []; const f = v === 'long' ? it => it.ten === 'long' : MK_POS_VIEWS[v].f, L = (/new|long/.test(v) ? D.plane : [...D.plane, ...D.edge.sales, ...D.edge.pop]).filter(f); return L.sort((a, b) => v === 'pop' ? (a.pr ?? 999) - (b.pr ?? 999) : (a.sr ?? 999) - (b.sr ?? 999)).map(x => ({ name: x.name, genre: has(x.genre), pub: has(x.publisher), pkg: x.key.replace(/^id:/, ''), st, c, sr: x.sr, pr: x.pr, entry: x.entry, icon: http(getIconUrlForGame(x.name)) })); }, /new|long/.test(v));
  /* 날마다 n위였던 게임: 며칠이었는지, 처음과 마지막 날, 이어진 날(run). up = n위 안에 든 날 */
  const holders = async (c, st, k, n, from, to, up, first) => { first = await startOf(c, st); return scoped(c, st, () => {
    const I = mkGetIndex(k), M = new Map(), seq = [], days = I.dates.filter(d => d >= from && d <= to);
    days.forEach((d, i) => { for (const [id, g] of I.byDate.get(d)) if (up ? g.rank <= n : g.rank === n) { const x = M.get(id) || { id, name: g.name, genre: has(g.genre), pub: has(g.publisher), pkg: id.replace(/^id:/, ''), icon: http(getIconUrlForGame(g.name)), n: 0, from: d }; x.run = x.to && x.to === days[i - 1] ? x.run + 1 : 1; x.n++; x.to = d; M.set(id, x); if (!up) { seq.push({ d, id }); break; } } });
    return { days, seq, first: first || I.dates[0], rows: [...M.values()].sort((a, b) => b.n - a.n) };
  }, false, from); };
  /* 월간 · 주간 순위 메뉴 */
  /* deep: 화면의 '추세' 칸까지 (앞 기간 순위 pp, 비교 제외 part, 첫 차트인 · 재진입 fresh) */
  const periodRank = async (c, st, unit, want, deep, first) => { first = await startOf(c, st); return scoped(c, st, () => {
    const keep = { ...mkMonthly };
    try {
      /* span: 말한 두 날 사이. 월간 순위와 같은 방법으로 셈 */
      const some = I => { const cur = I.dates.filter(d => d >= want[0] && d <= want[1]); return { cur, prev: [], sel: cur.length ? [cur[0], cur.at(-1)] : null, unit: '기간', option: () => '' }; };
      /* 화면의 고르는 칸은 최근 12주까지라, 그보다 앞의 주는 같은 모양으로 직접 */
      const wk0 = I => { if (unit !== 'week' || !want) return null; const has = (a, b) => I.dates.filter(d => d >= a && d <= b), cur = has(want, add(want, 6)), p = add(want, -7), prev = has(p, add(want, -1)); return cur.length && ![...new Set(I.dates.map(mkMonday))].slice(-12).includes(want) ? { sel: want, prevKey: prev.length ? p : null, cur, prev, unit: '주간', option: () => mkWeekLabel(want) } : null; };
      if (unit !== 'span') Object.assign(mkMonthly, { period: unit, ...(want ? { [unit === 'week' ? 'wk' : 'ym']: want } : {}) }); const O = { c, st };
      KS.forEach(k => { const I = mkGetIndex(k), P = unit === 'span' ? some(I) : wk0(I) || mkRankPeriods(I); O.first ||= first || I.dates[0]; O.label = P.option(P.sel).replace(/\b0(?=\d)/g, ''); O.sel = P.sel; O.unit = P.unit; O.back = !!P.prevKey; const pp = new Map(), pd = new Map(), fs = mkFirstSeenCache[k]; if (deep && P.prevKey) { [...mkPosAgg(I, P.prev)].sort((a, b) => mkAvgOrder(a[1], b[1])).forEach(([id], i) => pp.set(id, i + 1)); P.prev.forEach(d => I.byDate.get(d)?.forEach((_, id) => pd.set(id, (pd.get(id) || 0) + 1))); } const more = (id, g) => { if (!deep || !P.prevKey) return {}; const f = mkFirstChartDate(fs, id, g.name); return pp.has(id) ? { pp: pp.get(id), part: (pd.get(id) || 0) < P.prev.length * MK_CMP_MIN } : { fresh: f && f >= (P.prev[0] || P.cur[0]) ? 'first' : 're' }; }; O[k] = [...mkPosAgg(I, P.cur)].sort((a, b) => mkAvgOrder(a[1], b[1])).map(([id, g], i) => ({ id, rank: i + 1, name: g.name, genre: has(g.genre), pub: has(g.publisher), avg: mkFmtAvg(g.rank), icon: http(getIconUrlForGame(g.name)), ...more(id, g) })); }); return O;
    } finally { Object.assign(mkMonthly, keep); }
  }, deep, unit === 'span' ? want[0] : !want ? '' : unit === 'week' ? add(want, deep ? -7 : 0) : (deep ? ym0(want, -1) : want) + '-01'); };
  /* 주간 리포트: 그 주 리포트를 그대로 만들어 문장만 읽음 (한국 구글 플레이) */
  async function report(mon, mk) {
    await Promise.all([rpUpdLoad(), until(() => rawStore.newReleases, 8000), mk ? rpMkLoad() : 0]); const old = rpAllWeeks().includes(mon) ? ym0(mon, -3) + '-01' : '';
    return scoped('kr', 'gp', () => {
      const weeks = rpAllWeeks(); mon = weeks.includes(mon) ? mon : weeks[0]; const D = rpBuild(mon), T = dom(rpRender(D)), Q = [...T.querySelectorAll('.rp-q')].map(e => block(e, '.t', '.c', 'ul.b li', '.i')), num = /^\d+ · /;
      return { mon, weeks, name: rpWeekName(mon), range: rpWeekRange(mon), head: say(T.querySelector('.rp-hl')), Q: Q.filter(b => num.test(b.q)).map(b => ({ ...b, q: b.q.replace(num, '') })), upd: Q.find(b => /^업데이트로/.test(b.q)), mk: Q.find(b => /마케팅을 집중/.test(b.q)), sum: [...T.querySelectorAll('.rp-sum li')].map(e => [say(e.querySelector('.k')).replace(/\*/g, ''), say(e.querySelector('span'))]), ups: D.upd?.up || [], acts: D.mk?.act || [],
        top: Object.fromEntries(KS.map(k => [k, (D.S[k]?.top || []).map(x => ({ ...x, avg: mkFmtAvg(x.avg), ic: http(getIconUrlForGame(x.n)) }))])), types: [...T.querySelectorAll('.rp-t4')].map(e => { const v = e.querySelector('.v'), d = v.querySelector('span'); return { t: strip(e.querySelector('.l').textContent), n: parseInt(v.textContent), d: d ? strip(d.textContent) : '' }; }), rel: [D.relThis || [], D.relNext || []] };
    }, true, old);
  }

  /* ── 신작 DB (순위 자료와 합치지 않음) · 스팀 · 업데이트 목록 ── */
  async function releases(pop) { if (!await until(() => rawStore.newReleases, 12000)) throw new Error('신작 일정을 받지 못함'); return (rawStore.newReleases.rows || []).filter(r => isPopupType(r[4]) === !!pop).map(r => ({ d: rowDate(r), name: strip(r[1]), pf: strip(r[2]), pub: has(r[3]), type: strip(r[4]), icon: http(strip(r[6])), sum: has(r[7]) })).filter(r => /^\d{4}-\d\d-\d\d$/.test(r.d) && r.name).sort((a, b) => a.d.localeCompare(b.d)); }
  const steam = () => memo(SC, 'steam', async () => {
    const [s, d, g] = await Promise.all(['sales', 'daily', 'games'].map(f => getJ(`steam/${f}.json`))), G = a => g.games?.[a], pic = x => x?.img ? `https://shared.akamai.steamstatic.com/store_item_assets/${x.img}` : '';
    const mk = (a, more) => { const x = G(a); return x && !x.ad ? { a, name: x.n, en: x.e || '', sub: [(x.t || [])[0], (x.d || [])[0]].filter(Boolean).join(' · '), icon: pic(x), r: x.r, d: x.r ? iso(new Date(x.r * 1000)) : '', tags: x.t || [], f: !!x.f, ko: !!x.ko, rv: x.rv, pr: x.pr, no: x.no || [], dev: (x.d || [])[0] || '', pub: (x.p || [])[0] || '', ...more } : null; };
    const day2 = v => /^\d{4}-\d\d-\d\d$/.test(v);
    return { rank: (c, a) => (s.sales[c] || []).find(r => r[1] === a)?.[0], langs: async a => (await memo(SC, 'stmrv', () => getJ('steam/reviews.json'))).games?.[a] || [],
      /* 날마다 최고 동접: 화면과 같은 기록 (12월부터는 달마다 한 파일) */
      hist: async a => { const [b, ix] = await Promise.all([memo(SC, 'stmcb', () => getJ('steam/ccu_base.json')), memo(SC, 'stmix', () => getJ('steam/index.json'))]), M = new Map((b.games?.[a]?.d || []).filter(r => day2(r[0]))); for (const m of (ix.ccu || []).slice(-2)) { const F = await memo(SC, 'stmc' + m, () => getJ(`steam/ccu/${m}.json`)); Object.entries(F).forEach(([k, g]) => day2(k) && g[a] && M.set(k, g[a])); } return [...M].sort((x, y) => x[0].localeCompare(y[0])); },
      weeks: () => memo(SC, 'stmwk', async () => { const [ix, wt] = await Promise.all([getJ('steam/index.json'), getJ('steam/wtags.json').catch(() => ({ games: {} }))]), W = ix.weeks.slice(-13), L = await Promise.all(W.map(w => getJ(`steam/weeks/${w}.json`).catch(() => null))), tags = a => (G(a) || wt.games?.[a])?.t || []; return W.map((w, i) => ({ w, L: L[i], tags })).filter(x => x.L); }),
      /* 지난 매출 주(화요일 시작) · 지난 동접 날로 바꿔 끼운 같은 모양. miss = 있는 기록의 범위, gone = 이름을 모으지 않아 목록에서 빠진 게임 수 */
      asOf: async (S, day, cu, c) => {
        const [ix, wt] = await Promise.all([memo(SC, 'stmix', () => getJ('steam/index.json')), memo(SC, 'stmwt', () => getJ('steam/wtags.json').catch(() => ({ games: {} })))]), tg = a => (G(a) || wt.games?.[a])?.t || [], few = L => L.filter(a => !G(a)).length;
        if (cu) { const F = Object.assign({}, ...await Promise.all((ix.ccu || []).map(m => memo(SC, 'stmc' + m, () => getJ(`steam/ccu/${m}.json`))))), D = Object.keys(F).filter(day2).sort(), X = F[day]; if (!X) return { miss: [D[0], D.at(-1)] }; const L = Object.entries(X).sort((a, b) => b[1] - a[1]); return { ...S, old: `${md(day)} `, at: day, gone: few(L.map(x => x[0])), ccu: L.map(([a, n], i) => mk(+a, { rank: i + 1, now: n, max: n })).filter(Boolean), tagged: k => k ? S.tagged(k) : L.map(([a], i) => ({ rank: i + 1, tags: tg(a) })).filter(x => x.tags.length) }; }
        const w = ix.weeks.filter(x => x <= day).at(-1), rd = x => x ? memo(SC, 'stmw' + x, () => getJ(`steam/weeks/${x}.json`)) : null; if (!w) return { miss: [ix.weeks[0]] }; if (w === ix.weeks.at(-1)) return S; const [W, V] = await Promise.all([rd(w), rd(ix.weeks[ix.weeks.indexOf(w) - 1])]); if (!W[c]) return { miss: [], none: true };
        return { ...S, old: `${md(w)} ~ ${md(add(w, 6))} `, start: Date.parse(w + 'T00:00Z') / 1000, gone: few(W[c]), sales: k => (W[k] || []).map((a, i) => mk(a, { rank: i + 1, last: (V?.[k] || []).indexOf(a) + 1 })).filter(Boolean), tagged: k => k ? (W[k] || []).map((a, i) => ({ rank: i + 1, tags: tg(a) })).filter(x => x.tags.length) : S.tagged('') };
      },
      start: s.start, at: d.updated, tagged: c => (c ? s.sales[c] || [] : d.ccu).map(([rank, a]) => ({ rank, tags: G(a)?.t || [] })).filter(x => x.tags.length) /* 비중 계산용: 화면처럼 성인 게임도 셈 */, all: Object.keys(g.games || {}).map(a => mk(+a)).filter(Boolean), names: [['GL', '글로벌'], ...s.countries.filter(x => x[0] !== 'GL')], sales: c => (s.sales[c] || []).map(([rank, a, last, w]) => mk(a, { rank, last, w })).filter(Boolean), ccu: d.ccu.map(([rank, a, now, max]) => mk(a, { rank, now, max })).filter(Boolean), wish: d.wish.map((a, i) => mk(a, { rank: i + 1 })).filter(Boolean), fresh: d.new.map((a, i) => mk(a, { rank: i + 1 })).filter(Boolean) };
  });
  /* 게임 뉴스: 화면은 최근 두 달만 읽음 → 그 전을 물으면 그 달 파일도. first = 모으기 시작한 날 (처음 달까지 읽었을 때만) */
  const news = async from => {
    const A = await nwLoad(), lo = A.at(-1)?.ts.slice(0, 7); if (!from || !lo) return { L: A, first: '' };
    const m0 = from.slice(0, 7), { months: N = [] } = await memo(SC, 'nwix', () => getJ('news/index.json')), X = await Promise.all(N.filter(m => m < lo && m >= m0).map(m => memo(SC, 'nw' + m, () => getJ(`news/${m}.json`)))), L = [...A, ...X.flatMap(j => j.items)].sort((a, b) => b.ts.localeCompare(a.ts));
    return { L, first: m0 <= N[0] ? L.at(-1).ts.slice(0, 10) : '' };
  };
  const events = () => memo(SC, 'upev', () => getJ('update_events.json'));
  const dates = () => memo(SC, 'reld', () => getJ('release_dates.json'));
  /* 말풍선: 오늘 한국 구글 매출에서 가장 많이 오른 게임 (시트의 변동 값) */
  async function movers() { return (await chart('kr', 'gp', 'sales')).rows.map(r => ({ ...r, up: +(r.chg.match(/▲\s*(\d+)/) || [])[1] || 0, G: of('gp:' + r.pkg) })).filter(r => r.up > 2 && r.G).sort((a, b) => b.up - a.up || a.rank - b.rank).slice(0, 3); }

  /* 예시 질문에 쓸 이름: 오늘 한국 구글 매출 위에서부터, 짧게 부르는 이름이 있는 셋 */
  async function tops() { return (await chart('kr', 'gp', 'sales')).rows.slice(0, 10).map(r => of('gp:' + r.pkg)).filter(Boolean).map(nick).filter(n => n.length <= 10).slice(0, 3); }

  return { DB, CN, CO, ST, SS, KD, KS, load, loadFull, fill, latest, chart, daily, common, cell, land, home, series, marks, today, born, updates, adx, ads, creatives, structure, position, holders, periodRank, report, releases, steam, news, events, dates, movers, tops, find, spot, like, away, lost, nick, local, of, key, corp, ALIAS, NICK, COMMON, nz, toD, iso, md, mdy, IDS, cut, add, gap, monday, wd, short, tail, josa, be, dom, say, plain, block, has, http, strip, until };
})();
