"""index.html(다크) → light.html(라이트) 자동 생성. 직접 light.html 을 고치지 말고 여기 색 표를 고친다.
커밋할 때 .git/hooks/pre-commit 이 실행해 light.html 을 함께 커밋한다.
방식: 다크 전용으로 박힌 색(CSS·스크립트·Tailwind 설정)을 라이트 값으로 일괄 치환 — 다크 화면은 전혀 건드리지 않음.
실행: python tools/build_light.py  (저장소 루트에서)"""
import re, os, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src, dst = os.path.join(root, 'index.html'), os.path.join(root, 'light.html')
s = open(src, encoding='utf-8').read()

def once(a, b):
    global s
    assert s.count(a) == 1, f'build_light: 찾을 수 없음 → {a[:60]}'
    s = s.replace(a, b)

# 0) 이 파일은 라이트
once("const PAGE_THEME = 'dark';", "const PAGE_THEME = 'light';")
once('<head>', '<head>\n<!-- 자동 생성 파일: tools/build_light.py 가 index.html 에서 만듦. 직접 고치지 말 것 -->')

# 1) Tailwind 색: slate(뉴트럴)는 밝기를 뒤집고, 다크에서 글자용으로 쓰던 밝은 의미색(200~400)은 진하게
once("slate: { 50:'#f7f8f8', 100:'#e8eaed', 200:'#dfe1e3', 300:'#c3c7ca', 400:'#a0a7ad', 500:'#6f767b', 600:'#50575c', 700:'#343a3e', 800:'#292f33', 900:'#202428', 950:'#16191c' }",
     "slate: { 50:'#0f172a', 100:'#1e293b', 200:'#273449', 300:'#334155', 400:'#64748b', 500:'#94a3b8', 600:'#cbd5e1', 700:'#e2e8f0', 800:'#f1f5f9', 900:'#ffffff', 950:'#f7f8fa' }, " + ", ".join(
         f"{k}: {{ 200:'{a}', 300:'{a}', 400:'{b}' }}" for k, a, b in [
             ('amber', '#b45309', '#d97706'), ('emerald', '#047857', '#059669'), ('rose', '#be123c', '#e11d48'), ('red', '#b91c1c', '#dc2626'),
             ('sky', '#0369a1', '#0284c7'), ('teal', '#0f766e', '#0d9488'), ('violet', '#6d28d9', '#7c3aed'), ('blue', '#1d4ed8', '#2563eb'),
             ('green', '#15803d', '#16a34a'), ('yellow', '#a16207', '#ca8a04'), ('orange', '#c2410c', '#ea580c'), ('cyan', '#0e7490', '#0891b2'), ('pink', '#be185d', '#db2777')]))
once("indigo: { 100:'#e6e3ff', 200:'#d2ccff', 300:'#bdb5ff', 400:'#a59aff', 500:'#7d72f0', 600:'#6257e8', 700:'#5046c8', 800:'#3d3690', 900:'#302d4d' }",
     "indigo: { 100:'#2e2878', 200:'#3d3690', 300:'#4b40c8', 400:'#5b4fe0', 500:'#6257e8', 600:'#6257e8', 700:'#5046c8', 800:'#ddd8ff', 900:'#ece9ff' }")

# 1-1) 주간 리포트 결과물(A4 쪽)은 인쇄·PDF로 나가므로 다크 버전과 똑같이 — 색 변환에서 빼 두었다가 마지막에 되돌림
#      · CSS: '.rp-' 규칙 줄 (불러오는 중 표시 .rp-load 는 화면 일부라 변환)
#      · 스크립트: 리포트 그리는 부분 (RP_CLASSES ~ applyRankData 앞)
KEEP = []
def keep(m):
    KEEP.append(m.group(0)); return f'\x00KEEP{len(KEEP) - 1}\x00'
s = re.sub(r'^[^\n]*(?:\.rp-(?!load)|#reportPages|#rpPrintPages)[^\n]*$', keep, s, flags=re.M)   # 리포트 색 변수(--ink·--mute 등) 줄 포함
s = re.sub(r"const RP_CLASSES = .*?(?=function applyRankData\()", keep, s, flags=re.S)
assert len(KEEP) > 40, f'build_light: 리포트 보호 구간이 너무 적음 ({len(KEEP)})'

# 2) 직접 쓴 색 (CSS · 스크립트 안 인라인 색 모두)
HEX = {
    # 뉴트럴: 배경 → 흰/연회색, 글자 → 진회색
    '#15191c': '#f1f5f9', '#16191c': '#eef2f6', '#191d20': '#f7f8fa', '#1b1f22': '#f8fafc', '#1b2024': '#ffffff', '#1e2327': '#fafbfc',
    '#202428': '#ffffff', '#202529': '#ffffff', '#22272b': '#f8fafc', '#25292d': '#f8fafc', '#292e32': '#f8fafc', '#292f33': '#f1f5f9',
    '#2b3034': '#eef2f6', '#2b3236': '#e8ecf2', '#343a3e': '#e2e8f0', '#50575c': '#cbd5e1', '#6f767b': '#7d7c78', '#8a9298': '#64748b',
    '#929ba1': '#64748b', '#a0a7ad': '#64748b', '#c3c7ca': '#334155', '#dfe1e3': '#273449', '#e8eaed': '#1e293b', '#f0f1f2': '#1e293b', '#f7f8f8': '#0f172a',
    # 보라: 다크 바탕 위 밝은 보라 글자 → 진한 보라, 보라 틴트 바탕 → 연보라
    '#a59aff': '#5b4fe0', '#d2ccff': '#4b40c8', '#bdb5ff': '#4b40c8', '#302d4d': '#ece9ff',
    # 12/22: 흰 바탕에서 흐리던 글자 (안내 회색 · 사전예약/업데이트 보라 · 뉴스 플랫폼 태그 · 분홍)
    '#8b9297': '#64748b', '#8b9298': '#64748b', '#8b9196': '#64748b', '#8b80f9': '#5b4fe0', '#a99ffb': '#5b4fe0', '#7c6cf0': '#5b4fe0',
    '#2f9e8f': '#0f766e', '#e08a2f': '#b45309', '#f472b6': '#db2777', '#f9a8d4': '#be185d',
    # 12/23: 라이트 값이 없어 흰 바탕에서 안 보이던 색 (순위표 '지금' 상승·하락 칸 · 업데이트 버전/버튼 보라 · 매체 색 · 정식 출시 초록)
    '#fecaca': '#b91c1c', '#bfdbfe': '#1d4ed8', '#c7c2ff': '#4b40c8', '#a5b4fc': '#5b4fe0',
    # 12/25: 메뉴 NEW · UPDATE 이름표 (옅은 바탕 + 진한 글자)
    '#412c2f': '#fde4e4', '#1d3a33': '#dcf5ea', '#6ee7b7': '#047857',
    '#3a4147': '#cbd5e1',   # 12/25: 업데이트 히스토리 점선 · 빈 상자 (라이트 값이 없어 검게 보이던 것)
    # 12/25: 상위권 분석 업데이트 분류 (보라 3단계 · 회색 3단계, 흰 바탕에서는 진한 쪽이 먼저)
    '#b0a6ff': '#4a3fd0', '#7a6ef0': '#7f73ee', '#554aac': '#ada3fb', '#d0d5d9': '#555c63', '#596167': '#c3c9cf',
    '#7c848a': '#a3a9b0', '#20c997': '#0b7f5c', '#2589e8': '#1a6fc4', '#5aa8f0': '#1a6fc4', '#22c55e': '#15803d',
    # 의미색 (매출·인기·상승·하락·신작 등): 흰 바탕에서 읽히는 진한 값
    '#fbbf24': '#d97706', '#2dd4bf': '#0d9488', '#f87171': '#dc2626', '#60a5fa': '#2563eb', '#a78bfa': '#7c3aed', '#fb7185': '#e11d48',
    '#34d399': '#059669', '#86efac': '#15803d', '#fcd34d': '#b45309', '#fde68a': '#92400e', '#93c5fd': '#1d4ed8', '#fca5a5': '#b91c1c',
    '#c4b5fd': '#6d28d9', '#99f6e4': '#0f766e', '#38bdf8': '#0284c7', '#22d3ee': '#0891b2', '#f59e0b': '#d97706', '#a3e635': '#4d7c0f',
}
s = re.sub(r'#[0-9a-fA-F]{6}\b', lambda m: HEX.get(m.group(0).lower(), m.group(0)), s)
RGBA = {
    '52,58,62': '226,232,240', '41,47,51': '241,245,249', '32,36,40': '255,255,255', '80,87,92': '203,213,225', '160,167,173': '100,116,139',
    '25,29,32': '247,248,250', '111,118,123': '148,163,184',
    '251,191,36': '217,119,6', '45,212,191': '13,148,136', '248,113,113': '220,38,38', '96,165,250': '37,99,235', '167,139,250': '124,58,237',
    '165,154,255': '91,79,224', '189,181,255': '91,79,224', '245,158,11': '217,119,6',
}
s = re.sub(r'rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)', lambda m: 'rgba(' + RGBA.get(f'{m.group(1)},{m.group(2)},{m.group(3)}', f'{m.group(1)},{m.group(2)},{m.group(3)}'), s)

# 매체 색: 스크립트 안에 숫자로만 적혀 있어 위 표에 안 걸리는 것 (Meta · Google, 12/25)
s = s.replace("'37,137,232'", "'26,111,196'").replace("'32,201,151'", "'11,127,92'")
# 순위 비교 선: 흰 바탕에서 흐린 보라 · 주황만 진하게 (같은 보라를 장르 색에도 써서 이 줄만, 12/25)
s, n = re.subn(r"(const SEARCH_CHIP_PALETTE = \[)([^\]]*)", lambda m: m.group(1) + m.group(2).replace('#c084fc', '#9333ea').replace('#fb923c', '#c2410c'), s)
assert n == 1, 'build_light: 순위 비교 선 색을 찾을 수 없음'

# 2-0) 그림자: 다크용 진한 검정 그림자(rgba(0,0,0,.3~.6))는 흰 바탕에서 얼룩처럼 보이므로 남색 계열로 1/5 세기
def soft(m):
    return re.sub(r'rgba\(0,\s*0,\s*0,\s*([.\d]+)\)', lambda a: f'rgba(15,23,42,{round(float(a.group(1)) * .2, 3)})', m.group(0))
s = re.sub(r'box-shadow:[^;}]*', soft, s)

# 2-1) 흰 글자: 흰 바탕에서 안 보이는 곳만 진하게 (빨강 배지 위 흰 글자 · 주간 리포트는 그대로)
s = s.replace('color:#ffffff', 'color:#2e2878')
s = '\n'.join(l if ('hd-new' in l or 'rp-' in l) else re.sub(r'color:#fff\b', 'color:#0f172a', l) for l in s.split('\n'))
s = s.replace('hover:text-white', 'hover:text-slate-50')
once("ctx.fillStyle = p.hl ? '#ffffff'", "ctx.fillStyle = p.hl ? '#0f172a'")

# 3) 그 밖의 다크 전용 설정
once('color-scheme: dark;', 'color-scheme: light;')
once('<meta name="theme-color" content="#f7f8fa">', '<meta name="theme-color" content="#ffffff">')
# 그림자는 흰 바탕에서 훨씬 옅게 · 로고 타일은 원래 연보라 · 애플 아이콘은 선택된(보라) 버튼 위에서 흰색
once('</head>', """<style>/* 라이트 보정 (tools/build_light.py) */
#gdCty .mk-seg button i.fa-brands { color:inherit !important; }   /* 상세 패널 스토어 버튼 아이콘 = 대시보드 스토어 선택과 같은 색 (선택 흰색 · 기본 회색) */
.gl-flag { box-shadow:0 0 0 1px rgba(15,23,42,.10), 0 1px 2px rgba(15,23,42,.14); }   /* 흰 바탕 국기(일본 등)가 배경에 묻히지 않게 */
.sb-logo { background:#ece9ff !important; color:#3d3690 !important; }
:root { --line:#e8ecf2; }
.top-bar { background:#ffffff !important; }
.card { background:#ffffff; border:1px solid #e8ecf2; box-shadow:0 1px 2px rgba(15,23,42,.03); }
#detailPanel, #releaseDetailPanel { box-shadow:0 1px 2px rgba(15,23,42,.03); }
/* Tailwind 그림자(shadow-lg · shadow-black/30 등)도 옅게 — 일간 순위 필터바 등 */
.shadow-lg { box-shadow:0 1px 2px rgba(15,23,42,.03) !important; }
/* 스팀 차트 (12/01): 흰 바탕용 구간 · 비교선 색 */
#view-steam, #steamPanel { --stm-h2:#b9b1f7; --stm-h3:#e2deff; --stm-ln:#dfe3e9; --stm-s1:#5b4fe0; --stm-s2:#008f80; --stm-s3:#c2700a; --stm-gb:rgba(16,24,40,.022); --stm-gl:rgba(16,24,40,.08); --stm-hb:transparent; --stm-hl:#e2e8f0; }
#view-steam .card { border-color:#e2e8f0 !important; box-shadow:0 1px 3px rgba(0,0,0,.03) !important; } .stm-tb th { color:rgb(30,41,59) !important; font-weight:700; border-bottom-width:1.5px; }
:root { --filter-bg:#ffffff; --filter-border:#cbd5e1; --filter-border-hover:rgb(148,163,184); --filter-focus-border:#6366f1; --filter-focus-ring:rgba(99,102,241,.16); --filter-label:rgb(100,116,139); --filter-text:rgb(30,41,59); --filter-placeholder:rgb(148,163,184); }   /* 필터 색 (전 페이지) */   /* rgb(): 아래 '따뜻한 회색' 치환에서 빼려고 */
.mk-sec.on { color:#5046c8; }   /* 선택 탭 글자: 다크용 연보라가 흰 바탕에서 안 보임 */
#steamPanel:not(.translate-x-full) { box-shadow:-12px 0 32px rgba(16,24,40,.12) !important; }
/* 테마 스위치: 밝은 바탕 위 흰 캡슐 */
.theme-seg { background:#eef2f6; border-color:#e2e8f0; } .theme-seg .ts-knob { background:#ffffff; box-shadow:0 1px 2px rgba(15,23,42,.12); }
#detailPanel:not(.translate-x-full) { box-shadow:-12px 0 32px rgba(16,24,40,.12) !important; }
.mk-seg button.on .fa-apple, .mk-seg button.on .text-slate-100 { color:#fff !important; }
/* 게임 상세 국가 × 스토어 표: 흰 표 + 회색 머리글 + 또렷한 칸 구분 (다크의 톤온톤을 그대로 뒤집으면 머리글·본문이 같은 회색이 됨) */
:is(#detailPanel) .gd-ctab { background:#fff !important; box-shadow:0 0 0 1px #e8ecf2; }
.gd-ctab thead th { background:#f8fafc; color:#64748b; }
.gd-ctab2 th.gd-sh { color:#1e293b; }
.gd-ctab2 tbody td { border-top:1px solid #eef2f6; }
.gd-ctab2 td:first-child { background:#fbfcfd; }
.gd-ctab2 td.on { background:#f1efff !important; }
</style>
</head>""")
# 4) 글자만 따뜻한 회색 (11/04 노션풍에서 유지) — 바탕·선은 1안 무채색(쿨 그레이) 그대로 둠 (11/05)
WARM = {'#0f172a': '#37352f', '#1e293b': '#37352f', '#273449': '#45433d', '#334155': '#55534e', '#64748b': '#686764', '#94a3b8': '#a5a4a0'}   # 보조 글자 #787774 → #686764 (12/25): 회색 띠·연보라 줄 위에서도 읽히게
s = re.sub(r'#[0-9a-fA-F]{6}\b', lambda m: WARM.get(m.group(0).lower(), m.group(0)), s)
WARM_RGBA = {'100,116,139': '104,103,100', '148,163,184': '165,164,160'}
s = re.sub(r'rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)', lambda m: 'rgba(' + WARM_RGBA.get(f'{m.group(1)},{m.group(2)},{m.group(3)}', f'{m.group(1)},{m.group(2)},{m.group(3)}'), s)
s = s.replace('border-bottom:1px solid rgba(241,245,249,.8)', 'border-bottom:1px solid #eceef1')   # 카드 머리·달력 행 구분선: 흰 카드 위에서도 보이게
once('</head>', """<style>/* 프레임 (tools/build_light.py, 11/05 1안) — 본문 바탕 아주 연한 회색 + 카드 흰색 + 얇은 테두리, 글자는 따뜻한 회색 유지 */
body, main { background:#f6f7f9 !important; }
.top-bar { background:#ffffff !important; }
.side-nav { background:#ffffff !important; }   /* 틀(로고·상단 바·메뉴) = 흰색 한 톤, 본문만 연회색 */
.card { background:#ffffff !important; border-color:#e6e8ed !important; box-shadow:none !important; transition:box-shadow .15s; }
.card:hover { box-shadow:0 2px 8px rgba(15,23,42,.05) !important; }   /* 그림자는 마우스를 올렸을 때만 약하게 */
.card thead.bg-slate-900 { background:#ffffff !important; }   /* 카드 안 고정 표 머리 = 카드 색 */
.inbox { background:#ffffff !important; box-shadow:0 1px 3px rgba(15,23,42,.07) !important; }   /* 카드 안의 카드 (11/09 1안): 흰 카드 + 조금 진한 테두리 + 옅은 그림자로 살짝 띄움 (연회색 면은 바탕과 같아 구멍처럼 보였음) */
.inbox:not(.border-indigo-500):not([class*="hover:border"]:hover) { border-color:#dfe3e9 !important; }
.inbox .bg-slate-950 { background-color:#eef0f3 !important; }
.evb { color:#1f2328 !important; background:color-mix(in srgb, var(--c) 16%, #ffffff) !important; }   /* 행사 달력 막대 (11/09) */
.ev-cell:hover { background:#f7f8fa !important; } .ev-cell.sel { background:#f4f2ff !important; box-shadow:inset 0 0 0 1.5px #5046c8 !important; }
.ev-cell.today .ev-dn span { background:#5046c8 !important; }
.ev-dn, .ev-one .ev-it { color:#50575c !important; } .ev-cell.sat .ev-dn { color:#2563eb !important; } .ev-cell.sun .ev-dn { color:#dc2626 !important; } .ev-cell.out .ev-dn { color:#c4c9cd !important; }   /* 행사 달력 정리 (11/20) */
.cal-chip b { opacity:1; }   /* 고르지 않은 단추의 개수: 흐림이 겹치면 흰 바탕에서 안 보임 (12/23) */
.cal-cell.past .cal-items { opacity:.8; } .cal-cell.past .cal-date, .cal-day.past .cal-row { opacity:.82; }   /* 신작 달력 지난 날: 다크용 흐림(.55)이 흰 바탕에서는 너무 옅음 (12/23) */
/* 매출 · 인기 색 글자와 스팀 평가 % 글자: 흰 바탕에서 한 단계 진하게, 선 · 막대는 그대로 (12/25) */
.t-sales, .stm-c .r1, .sta-gr .sc.lo, .stm-cd b.lo { color:#b45309; } .t-pop, .mka-rk-el, .mka-rk-ed { color:#0f766e; } .sta-gr .sc.hi, .stm-cd b.hi { color:#047857; }
.nw-it .d { color:#686764 !important; }   /* 게임 뉴스 요약: 라이트는 다른 보조 글자와 같은 색 (12/25) · 다크는 한 단계 밝게 #929eaa (11/20) */
.mka-mnav { background:#ffffff !important; border-color:#dfe3e9 !important; color:#1f2328 !important; box-shadow:0 2px 8px rgba(15,23,42,.12); }   /* 소재 크게 보기 좌우 버튼 (11/09) */
@media (max-width:767px){ .mka-mx { background:#ffffff !important; border-color:#dfe3e9 !important; color:#1f2328 !important; box-shadow:0 2px 8px rgba(15,23,42,.12); } }
.nw-pf { color:#5f5e5b; }   /* 뉴스 플랫폼 이름표: 회색 바탕 위 글자를 한 단계 진하게 (12/23) */
.mka-rk-el { background:rgba(255,255,255,.92) !important; }   /* 광고 차트 진입 이름표: 어두운 바탕이 남아 안 읽힘 (12/22) */
.gd-ctab2 thead tr:first-child th.gd-sh { border-bottom-color:#e3e5ea !important; }   /* 상세 표: 스토어 이름 줄 ↔ 매출·인기 줄 구분선 */
.gs-tab.on { background:#5046c8 !important; color:#ffffff !important; }   /* 순위 비교 검색 드롭다운 탭: 다른 선택 버튼과 같은 진한 보라 + 흰 글자 (다크용 흰 글자가 연보라 위에서 안 보이던 것) */
.cal-navbtn, .cal-today-btn, .more-btn { background:#ffffff !important; border-color:#e6e8ed !important; }   /* 달력 이전/다음 · 오늘 · 목록/더보기 버튼: 페이지 배경(#f6f7f9)에 묻혀서 카드처럼 흰 바탕 + 테두리 (11/06) */
.cal-navbtn:hover, .cal-today-btn:hover, .more-btn:hover { border-color:#5046c8 !important; }
.rank-chip { background:#f6f7f9 !important; border-color:#e6e8ed !important; color:#37352f !important; }   /* 흰 카드 안 순위 칩: 연회색 칩 */
.summary-card-hover:hover, .wl-row:hover, .cal-row:hover, [class*="hover:bg-slate-8"]:hover { background:#f8f9fb !important; }   /* 행 Hover */
:root { --line:#e6e8ed !important; }
.card-hd, .cal-row { border-bottom-color:#eceef1 !important; }
/* 선: 원래 라이트에서 안 보이던 흰 선은 계속 안 보이게, 보이던 선만 같은 대비로 */
[class*="border-slate-9"] { border-color:transparent !important; }
[class*="divide-slate-9"] > :not(:first-child) { border-color:transparent !important; }
[class*="border-slate-8"] { border-color:#eceef1 !important; }
[class*="border-slate-7"] { border-color:#e3e5ea !important; }
</style>
</head>""")
s = re.sub(r'\x00KEEP(\d+)\x00', lambda m: KEEP[int(m.group(1))], s)   # 리포트 구간 원래대로 (모든 변환이 끝난 뒤)
open(dst, 'w', encoding='utf-8', newline='\n').write(s)
print(f'light.html 생성 ({len(s):,}자)')
