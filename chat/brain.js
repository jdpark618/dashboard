/* 차트덱 챗봇 · 답변 규칙 (12/24 마스터가 정함)
   1. 차트덱이 가진 자료를 가공 없이 그대로   2. 차트를 원하면 원래 순위표 · 순위 선
   3. 국가 · 게임 · 마켓이 있으면 딱 그 칸의 자료   4. 분석은 '시장 분석' 메뉴와 주간 리포트의 문장 그대로
   5. 차트덱에 없는 자료는 없다고 말함 (추정 · 새 통계 · AI 없음)
   읽는 순서: 게임 이름을 먼저 떼고 → 나머지 말에서 나라 · 마켓 · 매출/인기 · 날짜 · 원하는 것 → 답 하나 */
const Brain = (() => {
  const { DB, CN, CO, ST, SS, KD, KS, md, add, cut, short, nz, tail, be, nick, plain } = Deck;

  /* ══ 질문에 쓰이는 말 ══ */
  const START = '2026-09', RX = {
    c: { jp: /일본|재팬|japan|\bjp\b/i, us: /미국|북미|\bus\b|usa/i, tw: /대만|타이완|\btw\b/i, cn: /중국|\bcn\b/i, kr: /한국|국내|\bkr\b/i },
    ios: /애플|아이폰|아이패드|\bios\b/i, gp: /구글|안드로이드|\bgp\b/i, both: /양대\s?(마켓|스토어)|두\s?(마켓|스토어)|(마켓|스토어)\s?(둘|모두|별|마다)/, shop: /원\s?스토어|one\s?store|갤럭시\s?(스토어|앱스?)|삼성\s?(스토어|앱스)|화웨이|텐센트\s?(마켓|스토어)/i,
    abroad: /해외|글로벌|외국|다른\s?나라|나라(별|마다)|국가(별|마다)|전\s?세계|모든\s?나라|(몇|어느|어떤)\s?(개\s?)?나라/, chart: /차트|순위|랭킹|그래프|추이|흐름/, board: /차트|순위표|랭킹|top\s?\d|탑\s?\d|톱\s?\d/i,
    hi: /^((너|넌|네|니)\s?(이름|누구|정체|뭐)|안녕|하이(?![가-힣])|헬로(?!키티)|ㅎㅇ|hi\b|hello|반가|누구|이름|뭐\s?할|뭘\s?할|도움|사용법|어떻게\s?써)/i, thx: /^(고마|감사|땡큐|ㄱㅅ|수고|귀여(워|웡|버)|귀엽(다|네|군|당)|잘했|최고(야|예요|네|다|임|!|~|\s*$)|굿|오케이|ㅇㅋ|좋아(요|!|~|\s*$)|좋네|(ㅋ+|ㅎ+|ㅇㅇ|응+|네|넵|넹|그래|그렇군요?|그렇구나|알겠\S{0,3})[\s~!.ㅋㅎ]*$)/,
    genre: /장르|카테고리/, pub: /퍼블리셔|회사별|점유|배급사|회사\s?(순위|별|중)|(어느|무슨|어떤)\s?회사|(높은|많은|잘나가는|잘\s?되는|큰|1위|1등)\s?(회사|퍼블리셔|게임사)/, newg: /신작|신규\s?게임|새\s?게임|출시(한|된|작)|(나온|런칭한|오픈한)\s?(게임|신작|거|것|애)/, perf: /성과|흥행|성적|안착|잘\s?(됐|나|된)|망|이탈|현황|어때|버티|살아남/,
    plan: /(출시|나올|나오는|발매).{0,6}(예정|일정|게임|작)|게임\s?(출시|발매)|예정작|기대작|곧\s?나|다음\s?(주|달).{0,10}(출시|나와|나오|신작)|(이번\s?(주|달)|오늘|내일|모레|주말|\d월).{0,6}(뭐|뭘|무슨|어떤).{0,8}(나와|나왔|나오|출시|오픈)|출시일|신작\s?달력/, will: /나올|나와|나오(는|나|지)|예정|기대작|출시\s?(할|될|하려)|내려(고|는)|낼\s?(건|까|때|계획|생각)|준비/,
    enter: /새로\s?(들어|올라|진입)|신규\s?진입|첫\s?진입|재진입|들어온|진입한/, move: /급상승|급등|급락|뜨는|떠오르|뜬|핫한|핫해|급부상|오른|오르(는|나|지|고)|올라|상승|떨어|하락|내려|내린|빠진|추락|변동/, down: /떨어|하락|내려|내린|빠진|추락|급락/, week: /이번\s?주|지난\s?주|저번\s?주|금주|주간|요즘|최근|한\s?주|일주일/,
    mkt: /마케팅|광고|소재|\bua\b|집행|카피|크리에이티브|위닝|프로모션/i, upd: /업데이트|업뎃|패치/, why: /왜|이유|요인|원인|비결|분석|배경/, news: /뉴스|기사|소식|보도|이슈|업계|무슨\s?일/, biz: /업계|기업|회사|투자|실적|단독/, prereg: /사전\s?예약|사전\s?등록|사예/, server: /(신규|새|신)\s?서버/, event: /행사|지스타|전시|게임쇼|컨퍼런스|게임스컴|차이나조이|플레이\s?엑스포|\b(agf|gdc|tgs)\b/i,
    steam: /스팀|steam|동접|동시\s?접속/i, top: /상위권|top\s?10|탑\s?10|톱\s?10|상위\s?10/i, report: /리포트|보고서|브리핑|요약|특이\s?사항|주목|시장|주간|무슨\s?변화|분위기/, struct: /시장\s?구조|포지션/, menu: /분석/, hit: /인기\s*(가\s*)?(있|많|좋|게임)|잘\s?나가|대세|핫한|유명/,
    rate: /평점|별점|리뷰/, inst: /다운로드(?!\s?(순위|차트|랭킹))|설치/, rel: /출시|나왔|나온|런칭|오픈/, maker: /회사|퍼블리셔|배급|개발사|어디\s?(꺼|거|게임)|만든/, pick: /추천|할\s?만한|재밌|재미있/, fore: /예상|예측|전망|(될|할|갈|오를|내릴|떨어질|버틸|잘될|망할|뜰)까/,
    day: /크리스마스|성탄|산타|새해|신년|설날|추석|할로윈|핼러윈/,
    pos: [[/인기.{0,8}(높|좋|많).{0,12}매출.{0,8}(낮|없|안|못|적)|매출.{0,8}(낮|없|안|못|적).{0,12}인기.{0,8}(높|좋|많)|인기형/, 'pop'], [/매출.{0,8}(높|좋|많).{0,12}인기.{0,8}(낮|없|안|못|적)|인기.{0,8}(낮|없|안|못|적).{0,12}매출.{0,8}(높|좋|많)|매출형/, 'sales'], [/균형형/, 'bal']]
  };
  /* 차트덱에 없는 자료: [찾는 말, 부르는 이름] */
  const NONE = [[/매출\s?액|얼마나?\s?(벌|버)|수익|영업\s?이익|순이익|거래액/, '매출액'], [/주가|주식|시총|시가\s?총액/, '주가'], [/(이용자|사용자|유저)\s?수|\b[dmw]au\b|활성/i, '이용자 수'], [/광고비|집행비|마케팅비|예산|단가|\b(cpi|cpm|cpc|roas)\b/i, '광고비'], [/리텐션|잔존율|결제율|객단가|\barpp?u\b/i, '이용 지표'], [/연령|나이대|성별|남녀/, '이용자 연령 · 성별'], [/(pc|피씨)\s?방/i, 'PC방 순위'], [/^(?!.*(뉴스|소식|기사|말고|빼|제외|아닌)).*인디/, '인디 게임 구분'], [/^(?!.*(뉴스|소식|기사|소재|말고|빼|제외|아닌)).*((오래된|옛날)\s?(게임|겜)|구작)/, '출시 시기별 순위']];
  const GENRE = ['롤플레잉', '시뮬레이션', '어드벤처', '아케이드', '캐주얼', '스포츠', '레이싱', '카지노', '퍼즐', '전략', '액션', '카드', '보드', '음악', '단어', '교육', '퀴즈'], GALIAS = [[/mmo/i, ''], [/\brpg\b|rpg(?=\s|$|[가-힣])|알피지|롤플/i, '롤플레잉'], [/\bslg\b/i, '전략'], [/시뮬/, '시뮬레이션']];
  const SUBG = /mmo(rpg)?|엠엠오|서브\s?컬[처쳐]|미소녀|수집형|방치형?|키우기|디펜스|머지|합성|오픈\s?월드|소울라이크|로그라이[크트]|리니지\s?(라이크|류)|린라|하이퍼\s?캐주얼|맞고|고스톱|포커|홀덤|슈팅|\bfps\b|\bmoba\b|배틀\s?로얄|\btcg\b|매치\s?3|3\s?매치|삼국지|야구|축구|골프|농구|낚시|좀비|마작|바둑|오목|장기(?=\s?게임)|솔리테어|스도쿠|슬롯|빙고|지뢰\s?찾기|농장|요리|탈출/i;
  /* 스토어 장르에 없는 갈래는 게임 이름에서 찾음 (비슷한 말은 함께) */
  const LIKE = [/방치|키우기/, /머지|합성|merge/i, /고스톱|맞고/, /포커|홀덤|poker/i, /디펜스|defense/i, /축구|풋볼|football|soccer/i, /야구|baseball/i, /매치\s?3|3\s?매치/];
  /* 차트덱 자체를 묻는 말: 정해진 설명 */
  const HELP = [
    [/(데이터|자료|순위|정보|차트).{0,10}(언제|몇\s?시|얼마나\s?자주).{0,8}(업데이트|갱신|바뀌|올라오|들어와)|(어디서|어디에서).{0,10}(가져|가지|모아|모은|나온|수집)|출처/, '순위는 매일 아침 9시쯤 **구글 플레이와 앱스토어의 매출·인기 TOP100**을 모은 기록이에요.\n- 업데이트는 스토어의 업데이트 노트, 마케팅은 Meta와 Google 광고 라이브러리에서 모아요\n- 뉴스는 3시간마다 새로 받아요\n>> 한국 구글 매출 차트 | 이번 주 리포트 보여줘'],
    [/위닝.{0,8}(뭐|뜻|의미|기준|무슨|어떻게\s?(정|나|골))/, '위닝 소재는 **2주 넘게 집행 중이고, 같은 주에 시작한 소재 절반이 끝난 뒤에도 남은 광고**예요. 집행 기간으로 고른 것이고 성과 수치는 아니에요.\n>> 이번 주 마케팅 동향은?'],
    [/(안착|이탈|관찰\s?중).{0,8}(뭐|뜻|의미|기준|무슨|어떻게\s?(정|나))/, '신작이 매출 TOP100에 들어온 뒤 **첫 2주**를 보고 나눈 차트덱 판정이에요.\n- 상위 안착: 대부분을 TOP30 안에서 보냄\n- 중위 안착: TOP100을 지킴\n- 이탈: TOP100에서 빠짐\n- 관찰 중: 아직 2주가 안 됨\n>> 이번 달 신작 성과는?'],
    [/(대형|중형|소형|(업데이트|패치)\s?(규모|크기)).{0,8}(뭐|뜻|의미|기준|무슨|어떻게\s?(정|나))/, '업데이트 규모는 **업데이트 노트 내용**을 보고 차트덱이 나눠요. 새 캐릭터나 서버, 콜라보처럼 큰 콘텐츠가 들어가면 대형이에요.\n>> 이번 주 대형 업데이트는?'],
    [/차트덱(이|은|이란)?\s*(뭐|무엇|무슨|어떤)/, '**차트덱**은 한국·미국·일본·대만·중국의 모바일 게임 순위에 업데이트, 마케팅, 신작, 뉴스를 함께 모아 보는 게임 시장 대시보드예요.\n>> 요즘 인기 있는 장르는? | 한국 구글 매출 차트']
  ];
  /* 플랫폼: [찾는 말, 부르는 이름, 신작 달력 값, 사전 예약 값] · 순위와 업데이트, 마케팅은 모바일 자료 (PC 순위는 스팀) */
  const PLAT = [[/모바일/, '모바일', /모바일/, 'mobile'], [/\bpc\b|피씨|온라인\s?게임/i, 'PC', /PC/, 'pc'], [/콘솔/, '콘솔', /PS|NS|Xbox/, 'console'], [/플레이스테이션|플스\s?\d?|\bps\s?[45]\b/i, '플레이스테이션', /PS/, 'console'], [/닌텐도|스위치/, '닌텐도', /NS/, 'console'], [/엑스박스|\bxbox\b/i, '엑스박스', /Xbox/, 'console']], plat = t => PLAT.filter(p => p[0].test(t)), plats = L => L.length ? L.map(p => p[1]).join('·') + ' ' : '';
  /* 이름이 아닌 말 */
  const ASK = /^(.{2,24}?)(은|는|이|가|의|을|를)?\s+(요즘|지금|최근|순위|왜|어때|업데이트|패치|광고|뉴스|기사|매출|인기|마케팅|소재|언제|알려|보여|차트|추이|현황|성적|출시|나와)/;
  const TALK = /새로(운|이)?|시장|분위기|게임|장르|신작|한국|국내|일본|미국|북미|대만|중국|나라|구글|애플|앱|스토어|스팀|퍼즐|전략|롤플|캐주얼|시뮬|액션|어드벤처|카지노|카드|보드|스포츠|방치|키우기|서브컬|회사|퍼블리셔|이번|지난|다음|오늘|어제|내일|요즘|최근|지금|현재|매출|인기|순위|차트|상위|하위|탑|top|전체|광고|마케팅|소재|업데이트|패치|뉴스|기사|사전|행사|서버|콜라보|이벤트|캐릭터|버전|시즌|대형|대규모|효과|디펜스|삼국지|드래곤|머지|합성|맞고|고스톱|포커|홀덤|수집|mmo|rpg|주가|주식|이용자|사용자|유저|비슷|경쟁|마지막|직전|처음|첫|최고|최저|평균|최신|신규|기존|얼마|몇|언제|어디|누가|누구|그때|당시|같은|다른|주간|월간|일간|하루|실시간|전체|모든|평점|별점|리뷰|다운|설치|출시|글로벌|해외|국가|거기|여기|걔|얘|쟤|이게|저게|저건|뜨|오른|올라|떨어|내린|많이|가장|제일|어떤|무슨|뭐|뭘|왜|그럼|그러면|그거|그건|그게|이거|이건|혹시|너|우리|핫|잘\s?나|\d\s?(일|주|월|달|위)|^(나|내|안|좀|또)\s/i;
  const GEN = /둘|셋|월초|월말|주말|평일|점검|위닝|영상|이미지|배너|플레이어블|문구|키워드|리텐션|이탈|안착|성공|실패|흥행|대작|인디|유저|과금|결제|가챠|뽑기|픽업|확률|할로윈|핼러윈|추석|설날|새해|신년|주년|성탄|산타|여름|겨울|방학|지스타|게임쇼|게임스컴|플레이엑스포|차이나조이|AGF|GDC|업계|돈이|무료|유료|안드로이드|아이폰|갤럭시|프로모션|크리스마스|연말|연초|상반기|하반기|분기|내년|작년|올해|점유|비중|비율|차이|특징|이유|영향|추세|트렌드|상황|국산|외산|보고서|리포트|자료|데이터|정보|차트덱|의미|기준|평소/, PHR = /(하는|하면|되는|있는|없는|나온|나오는|만한|해서|하고|좋은|같은|많은|높은|낮은|이랑|보다|에서|부터|까지)(\s|$)/;
  const MANY = /장르|신작|시장|퍼블리셔|사전\s?(예약|등록)|행사|스팀|게임(들|은|이|도)|게임\s*[?!.]*$|어떤|가장|제일|많이|많은|순위표|상위권|뜨는|리포트|글로벌\s?순위|게임\s?(뉴스|소식|기사)|업계|회사별|점유율|예정작|출시작|기대작/;
  const SAY = /^(그럼|그러면|그리고|그냥|그래\S*|그렇\S*|근데|혹시|아니|그[건게거]\S?|이[건게거]\S?|그|이|저|얘\S*|걔\S*|쟤\S*|다시|한번|좀|더|아직\S?|음+|오+|아+|야|저기|요|나|나도|너|왜\S{0,2}|다|다들|전부|모두|둘|셋|vs|대비|지금|당장|이제|방금|아까|전날|계단|진짜|정말|완전|너무|되게|엄청|꽤|매우|조금|약간|주로|특히|또|및|때|수|할까|일까|한|할|해|함|했\S{0,3}|하(는|고|면|나|니|네|지|던|는데|는지|면서|려고|려면)|해(요|줘|봐|서|도|야|줘요|줄래|주세요|주라|보자)|되(는|나|고|면|니|네|는데|는지)|된|될|돼\S{0,2}|됐\S{0,3}|[있없](어|나|는|니|음|네|다|고|던|을까|는지|는데|었\S*|어요|나요|습니까|으면)|줘\S?|주(세요|라|시\S*)|줄래\S?|봐\S{0,2}|보(고|면|자|는|니)|볼(까|래|만한)|간|가는|가나|갈까|온|오는|왔\S*)$/;
  const COMMON = /보여|알려|찾아|검색|궁금|부탁|어때|어떄|어떰|어떤|어떻|언제|얼마|몇|뭐|무엇|무슨|누가|누구|어디|어느|대해|대한|관련|관해|요약|정리|설명|비교|싶|좋아|좋은|좋다|높은|높아|높게|낮은|낮아|많이|많은|많아|많네|적은|적어|바뀌|바뀐|변한|변했|변화|올랐|내렸|빠졌|들어왔|들어서|들어간|나왔|나오|나와|나갔|잘나|잘되|잘돼|잘됐|잘된|메타|페이스북|인스타(그램)?|유튜브|틱톡|팔리|팔려|돌리|돌려|움직|유지|안정|치열|경쟁작?|계속|시작|끝났|끝난|끝나|줄었|줄인|줄어|줄이|늘었|늘린|늘어|늘리|멈춘|멈췄|멈춤|중단|끊긴|끊은|축소|확대|차지|진행|활발|부진|괜찮|심하|심한|빠르|빨리|느리|반응|결과|전망|방법|경우|사이|동안|내내|이후|이전|직후|직전|초반|초기|후반|중반|무렵|살아|일정|점유율|죽었|망했|망한|제일|가장|최고|최대|최저|평균|자주|매일|매주|매달|요새|그동안|처음|마지막|역대|전체|기간|히스토리|기록|이력|내역|목록|리스트|순서|구성|특징|현황|상황|종류|비슷|주변|근처|앞뒤|위아래|말고|빼고|빼면|빼줘|뺀|제외|아닌|아니고|이외|외에|모든|상관|다른|포함|기준|정도|이상|이하|미만|초과|넘는|넘은|운영|조심|오래|오늘|내일|모레|효과|동향|성과|성적|결산|실적|만든|만드|게임|겜|타이틀|작품|매출|인기|무료|다운로드|순위|데이터|자료|정보|메뉴|화면|차트덱|\d+(\.\d+)?|top/gi;
  const END = /^(?:은|는|이|가|을|를|의|도|만|로|으로|에|에서|에게|한테|랑|이랑|과|와|부터|까지|처럼|보다|하고|란|이란|들|요|야|냐|니|나|나요|고|지|죠|까|까요|인가|이야|예요|이에요|입니다|인데|인|이고|한|하는|하던|할|해|했어|했나|했던|하네|하게|된|되는|됐어|됐나|될|져|졌어|졌나|진|지는|간|가는|갔어|온|오는|왔어|어|어요|었|았|었어|았어|었나|았나|었던|았던|였|였어|였나|였던|있어|있는|있나|없어|없는|중|중인|별|용|급|권|쪽|째|씩|거|것|건|게|거야|적|적인|표|작|작들|자|수|때|초|안|내|위주|면|서|줘|준|잘|못|더|덜|서만|만에|대로|년|월|일|주|달|개월|위|등|개|분기|차|곳|데|데는|사|년도|네|네요|군|다|시|좀|ㅋ+|ㅎ+|ㅠ+)*$/;
  const words = t => t.replace(/[?!~"'“”‘’·,/]/g, ' ').split(/\s+/).filter(Boolean), JO = /(에게|에서|이랑|부터|까지|처럼|보다|하고|이란|이는|이가|은|는|이|가|을|를|의|랑|과|와|도|만|로|나|에|요)$/;
  let V = null; const vocab = () => V ||= [...Object.values(RX.c), ...['ios', 'gp', 'both', 'shop', 'abroad', 'chart', 'genre', 'pub', 'newg', 'perf', 'will', 'enter', 'move', 'week', 'mkt', 'upd', 'why', 'news', 'biz', 'prereg', 'server', 'event', 'steam', 'top', 'report', 'struct', 'hit', 'rate', 'inst', 'rel', 'maker', 'pick', 'fore'].map(k => RX[k]), ...NONE.map(x => x[0]), ...PLAT.map(x => x[0]), new RegExp(GENRE.join('|')), ...GALIAS.map(x => x[0]), SUBG, TALK, GEN, COMMON].map(r => new RegExp(r.source, 'gi'));
  function rest(t) {
    const on = new Uint8Array(t.length), lay = r => { for (const m of t.matchAll(r)) on.fill(1, m.index, m.index + m[0].length); }; vocab().forEach(lay); corpsIn(t).forEach(k => lay(name(k)));
    return [...t.matchAll(/[^\s?!~"'“”‘’·,/]+/g)].filter(m => { const w = m[0]; return w.length > 1 && !SAY.test(w) && !END.test([...w].filter((_, i) => !on[m.index + i]).join('').replace(/[.:()\-_%~]/g, '')); }).map(m => m[0]);
  }

  /* ══ 질문에서 나라 · 마켓 · 날짜 읽기 ══ */
  const tidy = q => String(q).normalize('NFC').replace(/구글\s?플레이(\s?스토어)?|플레이\s?스토어|google\s?play(\s?store)?/gi, '구글').replace(/애플\s?앱\s?스토어|앱\s?스토어|app\s?store/gi, '애플').replace(/(?:top|탑|톱)\s?(\d{1,3})(?!\d)/gi, 'TOP$1').replace(/(한국|일본|미국|대만|중국|구글|애플|매출|인기)(\s?순위)?(이|가)?\s?(말고|빼고|빼면|뺀|제외(하고|한|하면)?|대신|아닌|아니고|이외(에|의)?|외에)/g, ' ').replace(/\s+/g, ' ').trim();
  const ym = (s, n) => { const [y, m] = s.split('-').map(Number), t = new Date(y, m - 1 + n, 1); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}`; };
  function period(t) {
    const Y = +DB.today.slice(0, 4), M1 = +DB.today.slice(5, 7), p2 = n => String(n).padStart(2, '0'), end = a => Deck.add(ym(a, 1) + '-01', -1), mon = a => ({ month: a, from: a + '-01', to: end(a), ahead: a > DB.today.slice(0, 7) }), mm = t.match(/(1[0-2]|[1-9])월/);
    if (/주말/.test(t)) { const w = Deck.monday(DB.today), n = /다음|담\s?주|차주/.test(t) ? 12 : /지난|저번/.test(t) || !/이번/.test(t) && /순위|차트|매출|인기|\d\s?위|오른|올라|떨어|내린|진입/.test(t) && Deck.add(w, 5) > DB.today ? -2 : 5, a = Deck.add(w, n); return { from: a, to: Deck.add(a, 1), ahead: a > DB.today }; }
    if (/다음\s?주|담\s?주|차주/.test(t)) { const a = Deck.add(DB.today, 7 - (new Date(DB.today + 'T00:00').getDay() + 6) % 7); return { from: a, to: Deck.add(a, 6), ahead: true }; }
    if (/다음\s?달|담\s?달|내달/.test(t)) return mon(ym(DB.today, 1));
    if (/내년/.test(t)) { const y = Y + 1, half = t.match(/(상|하)반기/), q4 = t.match(/([1-4])\s?분기/); if (mm) return mon(`${y}-${p2(mm[1])}`); const [a, b] = half ? half[1] === '상' ? [1, 6] : [7, 12] : q4 ? [q4[1] * 3 - 2, q4[1] * 3] : /내년\s?초/.test(t) ? [1, 3] : [1, 12]; return { from: `${y}-${p2(a)}-01`, to: end(`${y}-${p2(b)}`), ahead: true }; }
    if (mm && !/작년|지난해/.test(t)) { const past = `${+mm[1] > M1 ? Y - 1 : Y}-${p2(mm[1])}`; if (past < START || RX.will.test(t) && +mm[1] !== M1) return mon(`${+mm[1] > M1 ? Y : Y + 1}-${p2(mm[1])}`); }
    if (/작년|지난해/.test(t)) { const y = /재작년/.test(t) ? Y - 2 : Y - 1; return mm ? mon(`${y}-${p2(mm[1])}`) : { from: `${y}-01-01`, to: `${y}-12-31` }; }
    const T = DB.today, m = t.match(/(\d+)\s?(일|주|개월|달)/), one = /한\s?달/.test(t) ? 30 : /일주일|한\s?주/.test(t) ? 7 : 0, h = t.match(/(1[0-2]|[1-9])월/);
    if (/지난\s?달|전월|저번\s?달/.test(t)) { const a = ym(T, -1); return { month: a, from: a + '-01', to: Deck.add(T.slice(0, 8) + '01', -1), days: 30 }; }
    if (/이번\s?달|이달|당월/.test(t)) return { month: T.slice(0, 7), from: T.slice(0, 8) + '01', days: Math.max(7, +T.slice(8)) };
    if (h && !m) { const y = +h[1] > +T.slice(5, 7) ? +T.slice(0, 4) - 1 : +T.slice(0, 4), a = `${y}-${h[1].padStart(2, '0')}`; return { month: a, from: a + '-01', to: Deck.add(ym(a + '-01', 1) + '-01', -1), days: 30 }; }
    if (m) { const n = +m[1] * { 일: 1, 주: 7, 개월: 30, 달: 30 }[m[2]]; return { days: n, from: Deck.add(T, -n) }; }
    if (one) return { days: one, from: Deck.add(T, -one) };
    if (/어제|하루|오늘|금일/.test(t)) return { days: 1, from: Deck.add(T, -1) };
    if (/지지난\s?주|저저번\s?주/.test(t)) return { days: 7, from: Deck.monday(Deck.add(T, -14)), to: Deck.add(Deck.monday(T), -8) };
    if (/지난\s?주|저번\s?주|전주/.test(t)) return { days: 7, from: Deck.monday(Deck.add(T, -7)), to: Deck.add(Deck.monday(T), -1) };
    if (/이번\s?주|금주|요즘|요새|최근/.test(t)) return { days: 7, from: Deck.add(T, -7), soft: !/이번\s?주|금주/.test(t), wk: /이번\s?주|금주/.test(t) };
    return {};
  }
  /* 물은 기간 그대로: 오늘 = 하루, 이번 주 = 월요일부터 (순위 변동만 7일 전과 견줌) */
  const per = (s, T = DB.today) => s.date ? { from: s.date, to: s.date } : !s.P?.from || s.P.soft ? null : s.P.days === 1 ? { from: T } : s.P.wk ? { ...s.P, from: Deck.monday(T) } : s.P;
  function day(t) {
    const T = kstTodayStr(), Y = +T.slice(0, 4), mk = (y, m, d) => { const s = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; return +m >= 1 && +m <= 12 && +d >= 1 && +d <= 31 && Deck.iso(Deck.toD(s)) === s ? s : ''; };
    let m = t.match(/(20\d\d)\s?[-./년]\s?(\d{1,2})\s?[-./월]\s?(\d{1,2})/); if (m) return mk(m[1], m[2], m[3]);
    m = t.match(/(\d{1,2})\s?월\s?(\d{1,2})\s?일/) || t.match(/(?:^|\s)(\d{1,2})\/(\d{1,2})(?=\D|$)/); if (m) { const s = mk(/작년|지난해/.test(t) ? Y - 1 : Y, m[1], m[2]); return s > T && !RX.will.test(t) ? mk(Y - 1, m[1], m[2]) : s; }
    m = t.match(/(이번\s?달|이달|당월|지난\s?달|저번\s?달|전월|다음\s?달|내달)\s?(\d{1,2})\s?일(?!\s?(전|간|동안|정도))/); if (m) { const a = ym(T, /이번|이달|당월/.test(m[1]) ? 0 : /다음|내달/.test(m[1]) ? 1 : -1); return mk(a.slice(0, 4), a.slice(5), m[2]); }
    if (/내일|모레/.test(t)) return add(T, /모레/.test(t) ? 2 : 1); if (/그저께|그제|엊그제/.test(t)) return add(T, -2); if (/어제|전날|하루\s?전/.test(t)) return add(T, -1); m = t.match(/(\d+)\s?(일|주|달|개월)\s?전/); if (m) return add(T, -m[1] * { 일: 1, 주: 7, 달: 30, 개월: 30 }[m[2]]);
    return /(일주일|한\s?주)\s?전/.test(t) ? add(T, -7) : /한\s?달\s?전/.test(t) ? add(T, -30) : '';
  }
  /* "11월 1일부터 11월 20일까지": 날짜가 둘이면 기간 */
  function range(t) { const m = t.match(/((?:20\d\d\s?[-./년]\s?)?\d{1,2}\s?(?:[-./]|월\s?)\d{1,2}\s?일?)\s?(?:부터|에서|~|-)\s?((?:20\d\d\s?[-./년]\s?)?\d{1,2}\s?(?:[-./]|월\s?)\d{1,2}\s?일?|\d{1,2}\s?일)/); if (!m) return null; const a = day(m[1]), b = /월|[-./]/.test(m[2]) ? day(m[2]) : a && day(a.slice(0, 8).replace(/-/g, '.') + parseInt(m[2])); return a && b && a <= b ? { from: a, to: b, span: true } : null; }
  const TOPN = /(?:top|상위)\s?\d{1,3}|\d{1,3}\s?위\s?(?:까지|이내|안|권)/i;
  const topn = t => { const m = t.match(/(?:top|상위)\s?(\d{1,3})/i) || t.match(/(\d{1,3})\s?위\s?(?:까지|이내|안|권)/); return m ? Math.min(100, +m[1]) : 0; }, part = t => { const m = t.match(/(\d{1,3})\s?위?\s?(?:부터|에서|~|-)\s?(\d{1,3})\s?위/); return m && +m[1] < +m[2] && +m[2] <= 100 ? [+m[1], +m[2]] : null; }, nth = t => { const m = !topn(t) && t.match(/(\d{1,3})\s?(?:위|등)(?!\s?(?:까지|이내|안|권))/); return m && +m[1] <= 100 ? +m[1] : /일등|일위/.test(t) ? 1 : { 두: 2, 세: 3, 네: 4, 다섯: 5 }[/(두|세|네|다섯)\s?번째(?!\s?주)/.exec(t)?.[1]] || 0; };
  const LOW = /꼴찌|꼴등|최하위|맨\s?(아래|밑|끝)|(제일|가장)\s?(낮은|적은|작은)/;
  /* 매출 | 인기. "인기 있는 게임"의 인기는 차트 이름이 아님 */
  const kind = t => { const p = /(무료|다운로드)\s?(순위|차트|랭킹|게임)|인기(?!\s*(가|는|도|를)?\s*(있|많|좋|없|높|낮|끌|최고|검색|몰이|장르|신작|회사|퍼블|요인|이유|비결|게임|동반))/.test(t), s = /매출(?!\s?액)/.test(t); return p && !s ? 'popular' : s && !p ? 'sales' : ''; };
  const corpIn = t => { const x = nz(t), W = words(t).map(w => nz(w)); return [...Object.keys(Deck.ALIAS).filter(k => k.length > 1), ...firms()].sort((a, b) => b.length - a.length).find(k => /^[a-z]{2,3}$/.test(k) ? W.some(w => w.replace(/[가-힣]+$/, '') === k) : x.includes(nz(k))) || ''; };
  const name = k => new RegExp([...k].map(c => /\W/.test(c) && c.charCodeAt() < 128 ? '\\' + c : c).join('\\s?'), 'gi'), corpsIn = t => { const R = [], at = k => { const i = t.search(name(k)); return i < 0 ? 999 : i; }; let x = t; for (let i = 0, k; i < 3 && (k = corpIn(x)); i++) { if (!R.some(y => Deck.corp(y).source === Deck.corp(k).source)) R.push(k); x = x.replace(name(k), ' '); } return R.sort((a, b) => at(a) - at(b)); };
  let F = null; const firms = () => F ||= [...new Set([...DB.games.values()].filter(G => G.recent).map(G => G.pub.split(/[\s,.]/)[0].toLowerCase()).filter(w => w.length > 4 && !/games?$|studio|mobile|global|entertain|company|limited|company|digital|interactive|network|online|china|korea|japan|super|happy|magic|dream$|royal|puzzle/.test(w)))];
  /* "넥슨 말고" "퍼즐이랑 카드 빼고": 뺄 회사(c) · 장르(g). 스토어에 없는 갈래(x)는 뺄 수 없어 말만 지움 */
  const OUT = /말고|빼고|빼면|빼줘|뺀|제외(하고|한|하면|해)?|아닌|아니고|이외(에|의)?|\s외에/, TIE = /(\s|게임들?|겜|회사|장르|쪽|거|것|은|는|이|가|을|를|도|이랑|랑|하고|와|과|및|,|·)+$/, end = r => new RegExp(`(?:${r.source})$`, 'i');
  function less(t) {
    const m = OUT.exec(t), no = []; if (!m) return { t, no }; let a = t.slice(0, m.index);
    for (;;) {
      a = a.replace(TIE, ''); const c = corpsIn(a).find(k => end(name(k)).test(a)), x = !c && (a.match(end(SUBG))?.[0] || /(?:^|\s)(신작|신규|구작|기존작|인디)$/.exec(a)?.[1]), h = !c && !x && [...GENRE.map(g => [new RegExp(g), g]), ...GALIAS].find(([r, g]) => g && end(r).test(a));
      if (c) no.unshift({ c }); else if (x) no.unshift({ x }); else if (h) no.unshift({ g: h[1] }); else break;
      a = x ? a.slice(0, -x.length) : a.replace(end(c ? name(c) : h[0]), '');
    }
    return no.length ? { t: `${a} ${t.slice(m.index + m[0].length)}`, no } : { t, no };
  }
  function slots(raw) {
    const { t, no } = less(raw), cs = Object.keys(RX.c).map(c => [t.search(RX.c[c]), c]).filter(x => x[0] >= 0).sort((a, b) => a[0] - b[0]).map(x => x[1]), g = RX.gp.test(t), i = RX.ios.test(t), two = range(t), date = two ? '' : day(t), P = two || (date ? {} : period(t)), sub = SUBG.test(t);
    const S = { cs, st: g && i || RX.both.test(t) ? 'both' : i ? 'ios' : g ? 'gp' : '', k: kind(t), date, P, top: topn(t), nth: nth(t), part: part(t), genre: GENRE.find(x => t.includes(x)) || !sub && (GALIAS.find(([r]) => r.test(t)) || [])[1] || '', corp: '', corps: corpsIn(t), abroad: RX.abroad.test(t), no, also: /도\s?(말고|빼|제외)/.test(raw) }; S.corp = S.corps[0] || ''; const top = raw.search(TOPN);
    /* own: "퍼즐 TOP10" = 퍼즐 중 위에서 10개, "TOP10 중 퍼즐" = 전체 10위 안의 퍼즐 */
    S.own = !!S.top && [S.genre ? raw.search(new RegExp([S.genre, ...GALIAS.filter(x => x[1] === S.genre).map(x => x[0].source)].join('|'), 'i')) : -1, S.corp ? raw.search(name(S.corp)) : -1, no.length ? raw.search(OUT) : -1].some(i => i >= 0 && i < top);
    const nat = S.cs.length === 2 && t.match(/(한국|일본|미국|대만|중국)\s?(에서|에|의)?\s.*?(한국|일본|미국|대만|중국)\s?(산|게임|회사|기업|개발사|퍼블리셔)/); if (nat && nat[2]) { S.cs = S.cs.slice(0, 1); S.nat = true; }      // "일본에서 한국 게임": 앞의 나라 순위
    if (/국산|외산/.test(t) || S.cs.length === 1 && /(한국|일본|미국|대만|중국)\s?(산(\s|$)|(회사|기업|게임사|개발사|퍼블리셔)(가|의|에서|이)?\s?(만든|낸|게임))/.test(t)) { S.cs = []; S.nat = true; }      // "중국 회사 게임"
    S.any = !!(cs.length || S.st || S.k || date || P.from && !P.soft || S.top || S.nth || S.part || S.genre || S.corp || S.abroad || no.length); return S;
  }
  const theme = t => { const m = t.match(SUBG); if (!m) return null; const re = LIKE.find(r => r.test(m[0])); return { t: m[0], re: re || new RegExp(m[0].replace(/\s/g, '\\s?'), 'i'), more: !!re }; };
  /* 게임에 대해 묻는 것 */
  const WANT = [['why', t => RX.why.test(t)], ['upd', t => RX.upd.test(t) || /신캐|신규\s?캐릭터|콜라보|협업|(^|\s)\d\.\d(\s?버전|\s|$)/.test(t)], ['mkt', t => RX.mkt.test(t)], ['news', t => /뉴스|기사|소식|보도|이슈/.test(t)], ['rate', t => RX.rate.test(t)], ['inst', t => RX.inst.test(t)], ['genre', t => RX.genre.test(t)], ['maker', t => RX.maker.test(t)], ['rel', t => RX.rel.test(t)]], wants = t => WANT.filter(([, f]) => f(t)).map(x => x[0]), want = t => wants(t)[0] || '';

  /* ══ 답 만들기 ══ */
  const bd = s => `**${String(s).replace(/\*/g, '').replace(/\s+/g, ' ').trim()}**`, ymd = d => d.slice(0, 4) === DB.today.slice(0, 4) ? md(d) : `${+d.slice(0, 4)}년 ${md(d)}`, jb = (n, a, b) => bd(n) + (tail(n) ? a : b), bb = n => bd(n) + (tail(n) ? '이에요' : '예요'), at = (c, st) => `${CN[c]} ${ST[st]}`, pos = r => r ? `${r.rank}위` : '100위 밖', span = (a, b) => { const y = a.slice(0, 4) !== DB.today.slice(0, 4) && Math.abs(Deck.gap(DB.today, a)) > 45 ? `${+a.slice(0, 4)}년 ` : ''; return a === b ? y + md(a) : `${y}${md(a)} ~ ${md(b)}`; }, sub = (...x) => x.filter(Boolean).join(' · ');
  /* 글과 카드를 놓인 순서대로. next = 이어서 물어볼 말 */
  const flat = x => String(x || '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
  function out(items, o = {}) {
    const cards = new Map(), L = [], all = items.flat().filter(Boolean), said = flat(all.filter(x => typeof x === 'string').join(' ')); let i = 0;
    const once = x => { if (x.type !== 'story') return x; const B = x.blocks.map(b => b.c && said.includes(flat(b.c)) ? { ...b, c: '' } : b).filter(b => b.c || b.ev?.length || b.i); return B.length ? { ...x, blocks: B } : x; };      // 말풍선에 쓴 결론은 카드에서 되풀이하지 않음
    for (const x of all) if (typeof x === 'string') L.push(x); else { const id = 'c' + ++i; cards.set(id, once(x)); L.push(`[[${id}]]`); }
    const N = [...new Set((o.next || []).filter(Boolean))].filter(x => x.length < 40).slice(0, 3); if (N.length) L.push('>> ' + N.join(' | ')); return { text: L.join('\n'), box: { cards, used: o.used || [], date: o.date || '' }, route: o.route, lost: !!o.lost };
  }
  /* 여러 답을 한 답으로: 글과 카드는 차례대로, 이어서 물어볼 말은 겹치지 않게 */
  function join(R) {
    const cards = new Map(), L = [], N = []; let i = 0; R.forEach(r => r.text.split('\n').forEach(l => { const m = l.match(/^\[\[(c\d+)\]\]$/); if (l.startsWith('>> ')) N.push(l.slice(3).split(' | ')); else if (m) { const id = 'c' + ++i; cards.set(id, r.box.cards.get(m[1])); L.push(`[[${id}]]`); } else L.push(l); }));
    return { L, N, cards, used: [...new Set(R.flatMap(r => r.box.used))], date: R[0].box.date };
  }
  /* 게임 줄: 누르면 그 게임을 물음. say = 이름 뒤에 붙일 말 */
  const line = (r, say, more) => ({ ic: r.icon, name: r.name, sub: sub(r.genre, r.pub), q: `${cut(short(r.name), 24)} ${say}`, hint: { id: `${r.st || 'gp'}:${r.pkg}`, t: say }, ...more }), rank = (r, k, more) => line(r, `${CN[r.c]} ${SS[r.st]}${k ? ' ' + KD[k] : ''} 순위`, { rank: r.rank, chg: r.chg, ...more });
  const page = (X, t = '게임 상세 보기', tab) => ({ t, game: { name: X.name, pkg: X.pkg, st: X.st, c: X.c }, tab });
  const KRGP = '한국 구글 플레이', only = s => s.cs.some(c => c !== 'kr') || s.st === 'ios', where = s => at(s.cs[0] || 'kr', s.cs[0] === 'cn' ? 'ios' : s.st === 'ios' ? 'ios' : 'gp');
  const scope = s => { const c = s.cs[0] || 'kr'; return [c, c === 'cn' || s.st === 'ios' ? 'ios' : 'gp']; };

  /* ── 게임: 나라 · 마켓 한 칸 ── */
  async function one(G, s, o, t = '') {
    let [c, st] = [s.cs[0], s.st === 'both' ? '' : s.st]; const pre = [], wide = !c || !st; if (c === 'cn' && st === 'gp') { st = 'ios'; pre.push('중국은 앱스토어 순위만 모으고 있어요.'); } if (wide) ({ c, st } = Deck.land(G, c, st));
    o.step('순위 기록 찾는 중'); const X = await Deck.cell(G, c, st), n = nick(G), w = at(c, st); if (!X.any) { if (X.err) throw new Error('순위 기록을 받지 못함'); return nowhere(G, [...pre, `${w}에는 ${bd(n)} 순위 기록이 없어요.`]); }
    const ks = s.k ? [s.k] : KS, A = await Deck.series(X, 'sales', '2000-01-01', '9999-12-31'), days = A.days, D = s.date, P = s.P?.from && !s.P.soft && s.P.days !== 1 ? s.P : null, find = (k, d) => X.rows[k].find(r => r.d === d), had = `${w} 기록은 ${span(days[0], days.at(-1))}이에요.`;
    let from = add(X.date, -29), to = X.date, lead = '', body = [], when = '', stat = k => ({ v: pos(X.now[k]), chg: X.now[k]?.chg, note: X.last[k] ? `마지막 ${md(X.last[k])}` : '' }); const then = d => { when = md(d); stat = k => ({ v: pos(find(k, d)), chg: find(k, d)?.chg }); };
    if (D && D !== X.date) {
      if (!days.includes(D)) pre.push(D > X.date ? `${ymd(D)} 순위는 아직 없어요.` : `${ymd(D)}에는 모은 순위가 없어요. ${had}`);
      else { from = add(D, -14) < days[0] ? days[0] : add(D, -14); to = add(D, 14) > X.date ? X.date : add(D, 14); then(D); const z = ks.map(k => `${KD[k]} ${pos(find(k, D))}`).join(' · '); lead = `${md(D)} ${w}에서 ${jb(n, '은', '는')} **${z}**${/위$/.test(z) ? '였어요' : '이었어요'}.`; }
    } else if (P) {
      const a = days.filter(d => d >= P.from && d <= (P.to || X.date)); if (!a.length) pre.push(P.ahead ? '아직 오지 않은 때라 순위가 없어요.' : `그때는 모은 순위가 없어요. ${had}`);
      else { [from, to] = [a[0], a.at(-1)]; then(to); lead = `${bd(n)} ${w} 순위, ${bd(span(from, to))}이에요.`; body = ks.map(k => `- ${KD[k]}: ${md(from)} ${pos(find(k, from))} → ${md(to)} **${pos(find(k, to))}**`); }
    } else if (LONG.test(t)) { from = days[0]; body = ks.map(k => X.rows[k][0]).map((r, i) => r && `- ${KD[ks[i]]} 첫 기록: ${md(r.d)} **${r.rank}위**${r.d === days[0] ? ' (모으기 시작한 날)' : ''}`); }
    if (/최고|역대|(제일|가장)\s?높/.test(t)) body.push(...ks.map(k => { const L = X.rows[k].filter(r => r.d >= from || !P), r = L.reduce((a, x) => !a || x.rank < a.rank ? x : a, null); return r && `- ${KD[k]} 최고 순위: **${r.rank}위** (${md(r.d)})`; }));
    if (o.lead) { const z = await o.lead(X, days); lead = z[0]; body = z.slice(1); }
    lead ||= `${jb(n, '은', '는')} ${w}${s.k ? ` ${KD[s.k]} **${pos(X.now[s.k])}**` : `에서 **${KS.map(k => `${KD[k]} ${pos(X.now[k])}`).join(' · ')}**`}${X.now[ks.at(-1)] ? '예요' : '이에요'}.`;
    const M = await Deck.marks(X).catch(() => []), S = await Promise.all(ks.map(async k => ({ k, name: KD[k], ...await Deck.series(X, k, from, to) }))), T = wide && !when ? await table(G) : null, ot = SS[st === 'gp' ? 'ios' : 'gp'];
    const card = { type: 'game', ic: X.icon, title: X.name, sub: sub(w, X.genre, X.pub), stats: (s.k ? [s.k, KS.find(k => k !== s.k)] : KS).map(k => ({ k, t: `${when} ${KD[k]} 순위`.trim(), ...stat(k) })), series: S, marks: M.map(u => ({ d: u.d, t: u.n || '노트 없음' })), link: page(X) };
    return out([...pre, lead, ...body, ...(o.facts ? await o.facts(X) : []), card, T?.rows.length > 1 || T?.rows[0]?.v.filter(x => x.rank || x.out).length > 2 ? T : null], { used: ['순위 기록', M.some(u => u.d >= from && u.d <= to) && '업데이트 이력'].filter(Boolean), date: when ? to : X.date, next: o.next || [`${n} 업데이트는?`, `${n} 마케팅은?`, c === 'cn' ? `${n} 나라별 순위` : `${n} ${CN[c]} ${ot} 순위`] });
  }
  const LONG = /초반|초기|처음|첫\s?(날|주|달)|히스토리|그동안|지금까지|전체\s?기간|역대|출시\s?(때|직후|부터|이후|후|당시)/;
  /* 나라 × 스토어 표: 오늘 순위 그대로 */
  async function table(G, { all = false, cs, sts = ['gp', 'ios'] } = {}) {
    const n = nick(G), R = await Deck.today(G, sts), rows = (cs || CO).filter(c => c !== 'cn' || sts.includes('ios')).map(c => ({ t: CN[c], v: sts.flatMap(st => KS.map(k => { const x = R[st][c][k], say = `${CN[c]} ${SS[st]} ${KD[k]} 순위`; return x.rank || x.out ? { ...x, q: `${n} ${say}`, hint: { id: Deck.key(G), t: say } } : x; })) })).filter(r => all || r.v.some(x => x.rank || x.out));
    return { type: 'grid', title: '나라별 순위', sub: `${md(DB.today)} 기준`, sts: sts.map(x => ST[x]), rows };
  }
  async function nowhere(G, lead) { const T = await table(G), n = nick(G); return out([...lead, T.rows.length ? '기록이 있는 곳은 아래와 같아요.' : '지금 100위 안에 있는 나라도 없어요.', T.rows.length ? T : null], { used: ['순위 기록'], next: [`${n} 업데이트는?`, `${n} 마케팅은?`] }); }
  /* 나라만, 또는 마켓만 말했을 때 */
  async function wide(G, s, o) {
    const n = nick(G), c = s.cs[0], sts = s.st && s.st !== 'both' ? [s.st] : c === 'cn' ? ['ios'] : ['gp', 'ios'], T = await table(G, { all: true, cs: s.cs.length ? s.cs : null, sts }), R = await Deck.today(G, sts), cs = (s.cs.length ? s.cs : CO).filter(c => sts.some(st => KS.some(k => R[st][c][k].rank || R[st][c][k].out)));
    if (!cs.length) return nowhere(G, [`${s.cs.length ? s.cs.map(c => CN[c]).join(' · ') : ST[sts[0]]}에는 ${bd(n)} 순위 기록이 없어요.`]);
    const say = (c, st) => KS.filter(k => !s.k || k === s.k).map(k => `${KD[k]} ${R[st][c][k].rank ? R[st][c][k].rank + '위' : R[st][c][k].out ? '100위 밖' : '기록 없음'}`).join(' · ');
    const L = cs.length === 1 && sts.length > 1 ? [`${jb(n, '은', '는')} ${CN[cs[0]]}에서 이런 순위예요.`, ...sts.map(st => `- ${ST[st]}: **${say(cs[0], st)}**`)] : [`${jb(n, '의', '의')} ${s.st && s.st !== 'both' ? ST[s.st] + ' ' : ''}나라별 순위예요.`, ...cs.map(c => `- ${CN[c]}: ${sts.map(st => `${sts.length > 1 ? SS[st] + ' ' : ''}**${say(c, st)}**`).join(', ')}`)];
    const Z = Deck.land(G, cs[0], s.st), X = cs.length === 1 ? await Deck.cell(G, cs[0], Z.st) : null, S = X?.any ? await Promise.all((s.k ? [s.k] : KS).map(async k => ({ k, tone: k, name: KD[k], ...await Deck.series(X, k, add(X.date, -29), X.date) }))) : null;
    return out([...L, T, S?.some(x => x.v.some(Boolean)) ? { type: 'line', ic: X.icon, title: `${at(X.c, X.st)} 순위`, sub: '최근 30일', series: S, link: page(X) } : null], { used: ['순위 기록'], next: [`${n} 업데이트는?`, `${n} 마케팅은?`] });
  }
  /* 게임만 말했을 때: 순위 + 가지고 있는 정보 */
  const about = (G, s, o) => one(G, s, { ...o, facts: async X => {
    const [I, U, A, D] = await Promise.all([gdDlLoad().catch(() => ({})), newest(G, X.c).catch(() => ({ L: [] })), adsIndexLoad().then(() => Deck.adx(G)).catch(() => null), Deck.born(G).catch(() => '')]), inst = G.ents.map(e => e.st === 'gp' && I[e.pkg]).find(Boolean);
    return [`- ${sub(X.genre, X.pub)}${D ? `, ${D} 출시` : ''}`, inst || X.rate ? `- ${sub(inst && `누적 설치 ${Number(inst).toLocaleString('ko-KR')} (전 세계 구글)`, X.rate && `평점 ${X.rate}`)}` : '', U.L[0] ? `- 최근 업데이트 ${md(U.L[0].d)}${U.other ? ` (${ST[U.st]})` : ''}: ${cut(U.L[0].n || '노트 없음', 50)}` : '', A ? `- 집행 중인 소재: Meta ${A.meta_live || 0}개 · Google ${A.google_live || 0}개` : ''];
  } });
  /* 두 게임 이상: 같은 칸에서 나란히 */
  async function versus(L, s, o, t = '') {
    o.step('순위 기록 찾는 중'); const c = s.cs[0] || CO.find(c => L.every(G => G.names[c])) || 'kr', st = c === 'cn' ? 'ios' : s.st && s.st !== 'both' ? s.st : ['gp', 'ios'].find(x => L.every(G => G.ents.some(e => e.st === x && e.C[c]))) || 'gp', k = s.k || 'sales', X = await Promise.all(L.map(G => Deck.cell(G, c, st))), to = s.P?.to && s.P.to < X[0].date ? s.P.to : X[0].date, from = s.P?.from && !s.P.soft && s.P.days !== 1 ? s.P.from : add(to, -29), at1 = s.date && s.date !== X[0].date ? s.date : '';
    const R = X.map(x => at1 ? x.rows[k].find(r => r.d === at1) : x.now[k]), S = await Promise.all(X.map(async (x, i) => ({ name: nick(L[i]), ...await Deck.series(x, k, from, to) })));
    return out([`${md(at1 || X[0].date)} ${at(c, st)} ${KD[k]} 순위는 ${L.map((G, i) => `**${nick(G)} ${X[i].any ? pos(R[i]) : '기록 없음'}**`).join(', ')}${/위$/.test(X.at(-1).any ? pos(R.at(-1)) : '') ? '예요' : '이에요'}.`, S.some(x => x.v.some(Boolean)) ? { type: 'line', title: `${at(c, st)} ${KD[k]} 순위`, sub: span(from, to), series: S } : null, { type: 'list', title: '지금 순위', sub: `${at(c, st)} · 매출 / 인기`, rows: X.map((x, i) => line(x, `${CN[c]} ${SS[st]} 순위`, { val: x.now.sales ? pos(x.now.sales) : '밖', note: `인기 ${x.now.popular ? pos(x.now.popular) : '밖'}`, name: x.name, hint: { id: Deck.key(L[i]), t: `${CN[c]} ${SS[st]} 순위` } })) }], { used: ['순위 기록'], date: at1 || X[0].date, next: [k === 'sales' ? `${L.slice(0, 2).map(nick).join(' ')} 인기 비교` : `${L.slice(0, 2).map(nick).join(' ')} 매출 비교`, `${nick(L[0])} 업데이트는?`] });
  }
  /* 한 게임을 여러 나라에서 */
  async function across(G, s, o) {
    o.step('순위 기록 찾는 중'); const k = s.k || 'sales', cs = s.cs, same = (cs.includes('cn') ? ['ios', 'gp'] : ['gp', 'ios']).find(x => cs.every(c => c === 'cn' || Deck.away(G, c).ents.some(e => e.st === x && e.C[c]))), sts = cs.map(c => c === 'cn' ? 'ios' : /gp|ios/.test(s.st) ? s.st : same || Deck.land(Deck.away(G, c), c).st), X = await Promise.all(cs.map((c, i) => Deck.cell(Deck.away(G, c), c, sts[i]))), n = nick(G), S = await Promise.all(X.map(async x => ({ name: CN[x.c], ...await Deck.series(x, k, add(x.date, -29), x.date) })));
    return out([`${jb(n, '의', '의')} ${KD[k]} 순위는 ${X.map(x => `${at(x.c, x.st)} **${x.any ? pos(x.now[k]) : '기록 없음'}**`).join(', ')}${/위$/.test(X.at(-1).any ? pos(X.at(-1).now[k]) : '') ? '예요' : '이에요'}.`, S.some(x => x.v.some(Boolean)) ? { type: 'line', ic: G.icon, title: `${G.name} ${KD[k]} 순위`, sub: '최근 30일', series: S } : null, await table(G, { all: true, cs })], { used: ['순위 기록'], next: [`${n} 업데이트는?`, `${n} 마케팅은?`] });
  }

  /* ── 게임: 업데이트 · 마케팅 · 뉴스 · 정보 · 분석 ── */
  /* 스토어를 말하지 않으면 구글 플레이. 앱스토어에 3일 넘게 더 새로운 업데이트가 올라와 있으면 그쪽 (사이트의 이력 합치기와 같은 3일) */
  async function newest(G, c, st) {
    if (c === 'cn' || st && st !== 'both') { const x = c === 'cn' ? 'ios' : st; return { st: x, L: await Deck.updates(G, c, x) }; }
    const [g, i] = await Promise.all(['gp', 'ios'].map(x => Deck.updates(G, c, x))); return i[0] && (!g[0] || i[0].d >= add(g[0].d, 3)) ? { st: 'ios', L: i, other: g[0]?.d } : { st: 'gp', L: g };
  }
  async function updates(G, s, o, t = '') {
    o.step('업데이트 이력 찾는 중'); const n = nick(G), said = /캐릭터|신캐|영웅|서버|콜라보|협업|던전|레이드|보스|이벤트|시즌|클래스|직업/.test(t), c = said && G.names.kr ? 'kr' : s.cs[0] || Deck.land(G, '', s.st).c, { st, L, other } = await newest(G, c, s.st);
    const w = at(c, st), soon = s.date > DB.today || s.P?.ahead || /다음\s?업데이트|예정|앞으로/.test(t), P = soon ? null : per(s), R = P ? L.filter(u => u.d >= P.from && u.d <= (P.to || '9999')) : L, X = { name: G.names[c] || G.name, pkg: (G.ents.find(e => e.st === st) || G.ents[0]).pkg, st, c };
    const key = (t.match(/캐릭터|신캐|영웅|서버|콜라보|협업|던전|레이드|보스|이벤트|시즌|클래스|직업/) || [])[0], K = key && R.filter(u => ({ 신캐: /캐릭터|영웅/, 콜라보: /콜라보|협업/, 협업: /콜라보|협업/, 캐릭터: /캐릭터|영웅/ }[key] || new RegExp(key)).test(u.n || '')); if (key && R.length) return out([K.length ? `${jb(n, '의', '의')} 업데이트 노트에 ${bd(key)} 내용이 있는 날은 **${K.length}번**, 최근은 **${md(K[0].d)}**이에요.` : `${jb(n, '의', '의')} 업데이트 노트에는 ${bd(key)} 내용이 없어요.`, notes(X, K.length ? K.slice(0, 30) : R.slice(0, 8), w)], { used: ['업데이트 이력'], next: [`${n} 순위 추이`, `${n} 업데이트는?`, `${n} 마케팅은?`] });
    if (!R.length) return out([L.length ? `${span(P.from, P.to || DB.today)}에는 ${bd(n)} 업데이트 기록이 없어요. 마지막 기록은 **${md(L[0].d)}**이에요.` : `${w}에는 ${bd(n)} 업데이트 기록이 없어요. 업데이트는 11/16부터 모으고 있어요.`, L.length ? notes(X, L.slice(0, 8), w) : null], { used: ['업데이트 이력'], next: [`${n} 순위`, `${n} 마케팅은?`] });
    return out([soon && '다음 업데이트 일정은 차트덱에 없는 자료예요.', `${jb(n, '의', '의')} ${P ? `${span(P.from, P.to || DB.today)} 업데이트는 **${R.length}건**이에요.` : `최근 업데이트는 **${md(R[0].d)}**이에요.${other ? ` (${ST[st]} 기준, 구글 플레이는 ${md(other)})` : ''}`}`, notes(X, R.slice(0, 30), w)], { used: ['업데이트 이력'], next: [`${n} 순위 추이`, `${n} 분석`, `${n} 마케팅은?`] });
  }
  const notes = (X, L, w) => ({ type: 'notes', title: '업데이트 이력', sub: `${w} · 스토어 노트 그대로`, rows: L, link: page(X, '업데이트 이력 보기', 'gdUpd') });
  async function ads(G, s, o) {
    o.step('마케팅 추적 읽는 중'); const n = nick(G), A = await Deck.ads(G); if (!A) return out([`${jb(n, '은', '는')} 마케팅 추적에 없는 게임이에요. 한국에서 순위에 든 게임 ${adsIndex.length}개의 Meta · Google 소재만 모으고 있어요.`], { used: ['마케팅 추적'], next: ['이번 주 마케팅 동향은?', `${n} 순위`, `${n} 업데이트는?`] });
    const { B, R } = A, M = [['meta', 'Meta'], ['google', 'Google']], live = k => B.P[k].items.filter(x => x.live), all = M.reduce((a, [k]) => a + B.P[k].items.length, 0), pick = ([k, m]) => { const W = B.P[k].win.filter(x => x.live), L = W.length ? W : adsPend(B.P[k].items) || [...B.P[k].items].sort((a, b) => b.a1 - a.a1); return L.slice(0, 6).map(x => ({ m, win: W.includes(x), days: x.dur, url: x.url, img: x.thumb, copy: x.copy?.[0] || '', fmt: x.fmtL })); }, I = M.flatMap(pick), any = M.some(([k]) => live(k).length), d0 = R.tracked_at.slice(0, 10), was = d0 < DB.today, now = was ? `${md(d0)} 확인 때` : '지금';
    return out([s.cs.some(c => c !== 'kr') && '마케팅 자료는 한국 광고만 모으고 있어요.', any ? `${jb(n, '은', '는')} ${now} **Meta ${live('meta').length}개 · Google ${live('google').length}개** 소재를 집행 중이${was ? '었어요' : '에요'}.` : all ? `${now} 집행 중인 ${bd(n)} 소재는 없${was ? '었' : ''}어요. 추적한 소재는 모두 ${all}개예요.` : `Meta와 Google에서 ${bd(n)} 광고를 찾지 못했어요. 다른 매체 광고는 모으지 않아요.`, any && I.some(x => x.win) ? `- 위닝 소재 ${I.filter(x => x.win).length}개를 먼저 보여드려요` : '', I.length ? { type: 'ads', title: I.some(x => x.win) ? '위닝 소재' : any ? '집행 중인 소재' : '추적한 소재', sub: `한국 · ${md(d0)} 추적`, items: I.sort((a, b) => b.win - a.win), link: { t: '마케팅 추적 보기', ads: A.x.pkg } } : null], { used: ['마케팅 추적'], date: d0, next: [`${n} 순위 추이`, `${n} 업데이트는?`, '이번 주 마케팅 동향은?'] });
  }
  async function gnews(G, s, o) {
    o.step('뉴스 찾는 중'); const [A, B] = await Promise.all([nwLoad(), nwBizLoad().catch(() => [])]), n = nick(G), K = [...new Set([nz(short(G.name)), nz(n), ...G.keys, ...G.heads.filter(h => h.length > 2)])].filter(k => k.length > 1), hit = x => { const y = nz(x.t); return K.some(k => y.includes(k)); }, P = per(s, kstTodayStr()), R = [...A.filter(hit).map(ruli), ...B.filter(hit).map(mtn)].filter(x => !P || x.d >= P.from && x.d <= (P.to || '9999')).sort((a, b) => b.ts.localeCompare(a.ts));
    const w = P ? span(P.from, P.to || DB.today) : '최근 두 달'; return out([R.length ? `${w} 뉴스에서 ${bd(n)} 기사는 **${R.length}건**이에요.` : `${w} 뉴스에는 ${bd(n)} 기사가 없어요.`, R.length ? { type: 'links', title: `${n} 뉴스`, sub: '게임 뉴스 · 업계 뉴스', rows: R, link: { t: '게임 뉴스 보기', go: 'news' } } : null], { used: ['게임 뉴스'], next: [`${n} 순위`, `${n} 업데이트는?`, '오늘 게임 뉴스'] });
  }
  const ruli = x => ({ d: x.ts.slice(0, 10), ts: x.ts, t: x.t, s: (x.p || []).map(p => NW_PF[p] || p).join(' · '), u: `https://bbs.ruliweb.com/news/read/${x.id}` }), mtn = x => ({ d: x.ts.slice(0, 10), ts: x.ts, t: x.t, s: '업계 뉴스', u: `https://news.mtn.co.kr/${x.u === 'news-detail' ? x.u : 'article'}/${x.id}` });
  function fact(G, s, o, w) {
    const n = nick(G), no = x => [`${jb(n, '의', '의')} ${x} 기록은 차트덱에 없어요.`];
    return one(G, s, { ...o, lead: async (X, days) => {
      if (w === 'inst') { const I = await gdDlLoad(), v = G.ents.map(e => e.st === 'gp' && I[e.pkg]).find(Boolean); return v ? [`${jb(n, '의', '의')} 누적 설치는 ${bb(Number(v).toLocaleString('ko-KR'))}.`, '- 구글 플레이 전 세계 기준'] : no('누적 설치'); }
      if (w === 'rel') { const d = await Deck.born(G), a = [...X.rows.sales, ...X.rows.popular].map(r => r.d).sort()[0], z = `- ${at(X.c, X.st)} 첫 순위 기록: ${ymd(a)}${a === days[0] ? ' (모으기 시작한 날)' : ''}`; return d ? [`${jb(n, '의', '의')} 출시일은 ${bd(d)}이에요.`, z] : [...no('출시일'), z]; }
      if (w === 'rate') return X.rate ? [`${jb(n, '의', '의')} 평점은 **${X.rate}**${be(X.rate).slice(X.rate.length)}.`, `- ${at(X.c, X.st)} 순위표에 적힌 값`] : no('평점'); const v = w === 'genre' ? X.genre : X.pub, k = w === 'genre' ? '스토어 장르는' : '회사는'; return v ? [`${jb(n, '의', '의')} ${k} ${bb(v)}.`.replace(/\*\*(이에요|예요)\./, '**$1.')] : no(k.slice(0, -1));
    } });
  }
  /* 게임 분석: 상위권 분석 메뉴 → 마케팅 동향 · 신작 성과 · 주간 리포트에 적힌 내용 */
  async function why(G, s, o) {
    o.step('분석 메뉴 읽는 중'); const n = nick(G), pk = G.ents.map(e => e.pkg), [T, M] = await Promise.all([taGet(), mtrGet()]), g = T?.games.find(x => pk.includes(x.pkg)), B = [], used = [], pre = only(s) ? [`분석은 ${KRGP} 매출 기준이에요.`] : []; let lead = '';
    if (g) { const y = taStory(g); lead = plain(y.cl); B.push({ q: plain(y.q), c: lead, ev: y.ev.map(plain), i: '→ ' + plain(y.rd).replace(/^→\s*/, '') }); used.push('상위권 분석'); }
    const m = M?.rows.find(x => pk.includes(x.pkg)), d = M?.debut?.list.find(x => pk.includes(x.pkg)); if (d) { B.push({ q: '신작 성과', c: `${bd(d.st)}, 매출 최고 ${d.best}위`, ev: [`${md(d.rel)} 출시 · ${d.age}일 차에 매출 TOP100 진입`, `현재 매출 ${d.now ? d.now + '위' : '100위 밖'}${d.pop ? ` · 인기 최고 ${d.pop}위` : ''}`] }); used.push('신작 성과'); } if (m) { B.push({ q: '이번 주 마케팅', c: mtrPrev(m) == null ? `최근 7일 새 소재 ${m.now}개, 직전 7일은 확인하지 못했어요` : `새 소재 ${m.prev}개 → ${m.now}개 (${MTR_ST[m.st][0]})`, ev: [`최근 7일 Meta ${m.meta}개 · Google ${m.google}개`, `집행 중인 소재 ${m.live}개${m.seen < M.base ? ` · ${md(m.seen)} 확인` : ''}`] }); used.push('마케팅 동향'); }
    const R = await Deck.report().catch(() => null), K = [nz(short(G.name)), nz(n)].filter(k => k.length > 1), has = x => K.some(k => nz(x).includes(k)); if (R) { const L = [...R.Q, R.upd].filter(Boolean).flatMap(b => { const ev = [b.c, ...b.ev, b.i].filter(x => x && has(x)); return ev.length ? [{ q: b.q, ev }] : []; }); if (L.length) { B.push(...L.map(b => ({ ...b, q: `${b.q} · ${R.name} 리포트` }))); used.push('주간 리포트'); } }
    if (!B.length) { const r = await one(G, s, { ...o, facts: async () => ['- 분석 메뉴와 이번 주간 리포트에는 이 게임 내용이 없어요', '- 상위권 분석은 한국 구글 매출 TOP10만 다뤄요'] }); return r; }
    return out([...pre, lead ? bd(n) + ': ' + lead : `${bd(n)}에 대해 분석 메뉴에 적힌 내용이에요.`, { type: 'story', ic: G.icon, title: `${G.name} 분석`, sub: used.join(' · '), blocks: B, n: 3, link: g ? { t: '상위권 분석 보기', go: 'biz:change', c: 'kr', st: 'gp', pick: g.pkg } : d ? { t: '신작 성과 보기', go: 'biz:releases', c: 'kr', st: 'gp' } : m ? { t: '마케팅 동향 보기', go: 'biz:debut', c: 'kr', st: 'gp' } : { t: '주간 리포트 보기', report: R.mon } }], { used, next: [`${n} 순위 추이`, `${n} 업데이트는?`, `${n} 마케팅은?`] });
  }
  async function game(L, s, t, o, w) {
    if (s.cs.length === 1) L = Object.assign(L.map(G => Deck.away(G, s.cs[0])), { alt: L.alt });
    const G = L[0], no = NONE.find(([r]) => r.test(t)), pre = no ? `${no[1]}${tail(no[1]) ? '은' : '는'} 차트덱에 없는 자료예요. 대신 순위를 보여드려요.` : RX.fore.test(t) ? '앞일은 차트덱 자료로 알 수 없어요. 지금까지의 기록을 보여드려요.' : RX.shop.test(t) ? '차트덱은 구글 플레이와 앱스토어 순위만 모으고 있어요.' : '';
    const W = no ? [] : wants(t), span1 = s.date || s.P.from && !s.P.soft, line = /추이|흐름|그래프|차트/.test(t), ranks = s.k || RX.chart.test(t);
    const rankOnly = () => {
      if (L.length > 1) return versus(L.slice(0, 5), s, o, t); if (s.cs.length > 1) return across(G, s, o); if (LONG.test(t) || /최고/.test(t)) return one(G, s, o, t); if (s.abroad && !s.cs.length) return wide(G, s, o);
      if (!span1 && !line && (s.cs.length ? !s.st || s.st === 'both' : s.st && new Set(G.ents.filter(e => s.st === 'both' || e.st === s.st).flatMap(e => Object.keys(e.C))).size > 1)) return wide(G, s, o); return s.any || ranks || pre ? one(G, s, o, t) : about(G, s, o);
    };
    const DO = { upd: g => updates(g, s, o, t), mkt: g => ads(g, s, o), news: g => gnews(g, s, o) }, M = W.filter(x => DO[x]); let r;
    if (W[0] === 'why' || w === 'why' && !W.length && !no) { const c = s.cs.find(c => c !== 'kr'); if (L.length < 2 && c) { r = await rankOnly(); r.text = `분석 메뉴는 한국 구글 플레이만 다뤄요. ${CN[c]}은 순위를 보여드려요.\n`.replace(/(일본|미국|대만|중국)은/, m => CN[c] + (tail(CN[c]) ? '은' : '는')) + r.text; } else r = L.length > 1 ? null : await why(G, s, o); }
    if (!r && M.length + (ranks ? 1 : 0) + (L.length > 1 ? 1 : 0) > 1 && M.length) {                      // 순위 · 업데이트 · 마케팅을 한 번에, 또는 두 게임을 나란히
      const R = []; if (ranks) R.push(await rankOnly()); for (const x of M) for (const g of L.slice(0, 3)) R.push(await DO[x](g)); const J = join(R), n = nick(G); r = out([], { used: J.used, date: J.date }); r.box.cards = J.cards; r.text = [...J.L, '>> ' + [!ranks && `${n} 순위 추이`, !M.includes('upd') && `${n} 업데이트는?`, !M.includes('mkt') && `${n} 마케팅은?`, `${n} 분석`].filter(Boolean).slice(0, 3).join(' | ')].join('\n');
    }
    const x = W[0] || w; r ||= no ? await rankOnly() : DO[x] ? await DO[x](G) : x && x !== 'why' && L.length < 2 ? await fact(G, s, o, x) : await rankOnly();
    if (pre) r.text = pre + '\n' + r.text; const alt = L.alt?.[G.id]; if (alt?.length && !s.any && !W.length) r.text = r.text.replace(/\n>> .*$/, '') + '\n>> ' + alt.map(x => `${nick(x)} 순위`).concat(`${nick(G)} 업데이트는?`).slice(0, 3).join(' | ');
    r.route ||= { kind: 'game', g: L.map(Deck.key), s: /순위 기록이 없어요|업데이트 기록이 없어요\. 업데이트는/.test(r.text) ? { ...s, cs: [], st: '' } : s, w: x || '' }; return r;
  }
  /* 그 게임 위아래 순위 */
  async function near(G, s, o) {
    const { c, st } = Deck.land(G, s.cs[0], s.st), k = s.k || 'sales', n = nick(G); o.step('순위표 찾는 중'); const X = await Deck.chart(c, st, k), i = X.rows.findIndex(r => G.ents.some(e => e.pkg === r.pkg)); if (i < 0) return one(G, { ...s, k }, o); const L = X.rows.slice(Math.max(0, i - 4), i + 5);
    return out([`${jb(n, '은', '는')} ${at(c, st)} ${KD[k]} **${X.rows[i].rank}위**예요. 앞뒤 순위는 아래와 같아요.`, { type: 'list', title: `${at(c, st)} ${KD[k]} 순위`, sub: `${md(X.date)} 기준`, n: 9, rows: L.map(r => rank(r, k, { me: r === X.rows[i] })), link: { t: '전체 순위 보기', go: 'ranking', c, st } }], { used: ['전체 순위'], date: X.date, next: [`${n} 순위 추이`, `${n} 업데이트는?`, `${n} 마케팅은?`] });
  }

  /* ── 차트: 원래 순위표 ── */
  async function chart(t, s, o) {
    const low = LOW.test(t) && !s.nth && !s.top && !s.part;
    const c = s.cs[0] || 'kr', pre = s.nat ? ['게임을 만든 나라는 차트덱에 없는 자료라, 순위표를 그대로 보여드려요.'] : []; let st = !s.st || s.st === 'both' ? 'gp' : s.st; if (c === 'cn') { if (s.st === 'gp' || s.st === 'both') pre.push('중국은 앱스토어 순위만 모으고 있어요.'); st = 'ios'; }
    const P = s.P || {}, old = P.to && P.to < START + '-01', yr = /올해|금년/.test(t) && !P.from && !s.date; if (s.nth && !s.part && yr) return holders(t, { ...s, P: { from: DB.today.slice(0, 4) + '-01-01' } }, o, c, st); if (s.nth && !s.part && !s.date && P.from && !P.soft && P.days !== 1 && !old) return holders(t, s, o, c, st); if (yr) pre.push('순위표는 일간, 주간, 월간까지 있어요.'); if (old) pre.push(`그때는 모은 순위가 없어요. 순위는 2026년 9월부터 있어요.`); const u = old ? '' : P.month ? 'month' : P.from && !P.soft && P.days === 7 || /주간/.test(t) ? 'week' : /월간/.test(t) || P.days === 30 && !P.soft ? 'month' : ''; if (!s.date && u && !s.genre && !s.corp && !s.word && !s.no?.length && !s.abroad && s.cs.length < 2) return ranks(t, s, o, u, c, st);
    o.step('순위표 찾는 중'); const k1 = s.k || (RX.hit.test(t) ? 'popular' : 'sales'), cs = s.cs.length > 1 ? s.cs : s.abroad ? CO : null;
    const T = cs ? cs.map(c => ({ t: CN[c], c, st: c === 'cn' ? 'ios' : st, k: k1 })) : s.st === 'both' && c !== 'cn' ? ['gp', 'ios'].map(x => ({ t: ST[x], c, st: x, k: k1 })) : s.k ? [{ t: KD[s.k], c, st, k: s.k }] : KS.map(k => ({ t: KD[k], c, st, k })), D = await Promise.all(T.map(x => Deck.chart(x.c, x.st, x.k, s.date)));
    if (!D[0].rows) { const r = await chart(t, { ...s, date: '' }, o); r.text = `${ymd(s.date)}에는 모은 순위가 없어요. ${at(T[0].c, T[0].st)} 기록은 ${span(D[0].first, D[0].last)}이에요.\n` + r.text; return r; }
    const d = D[0].date, was = d === DB.today ? '예요' : '였어요', re = s.corp && Deck.corp(s.corp), kp = keep(s), ok = r => (!s.genre || r.genre === s.genre) && (!re || re.test(r.pub)) && (!s.word || s.word.re.test(r.name)) && kp(r.genre, r.pub, r.pkg), some = !!(s.genre || s.corp || s.word || s.no?.length), cn = s.corp ? firm(s.corp) : '', tag = sub(s.genre, cn, s.word?.t), pt = s.part, lim = some && !s.word && s.top && !s.own ? s.top : 100, zone = pt && some ? `${pt[0]}~${pt[1]}위` : `TOP${lim}`, n0 = some || pt ? 0 : low ? D[0].rows.at(-1).rank : s.nth && !s.top ? s.nth : 0, hit = x => low ? x.all.at(-1) : x.all[s.nth > 1 && !s.top ? s.nth - 1 : 0], hs = low ? '가장 낮은' : s.nth > 1 && !s.top ? `${s.nth}번째로 높은` : '가장 높은';
    T.forEach((x, i) => { const L = (D[i].rows || []).filter(r => ok(r) && r.rank <= lim && (!pt || !some || r.rank >= pt[0] && r.rank <= pt[1])); x.all = L; x.rows = (pt ? L.filter(r => r.rank >= pt[0] && r.rank <= pt[1]) : n0 ? L.filter(r => Math.abs(r.rank - n0) <= 2) : s.top ? some && (s.own || s.word) ? L.slice(0, s.top) : L.filter(r => r.rank <= s.top) : L).map(r => rank(r, x.k, { me: n0 === r.rank })); x.tone = x.k; x.none = `${zone}에 든 ${tag || ''} 게임이 없어요`.replace('  ', ' '); });
    const head = cs ? `${md(d)} ${KD[k1]}` : s.st === 'both' ? `${md(d)} ${CN[c]} ${KD[k1]}` : `${md(d)} ${at(c, st)}`, name = x => x.all[0] ? bd(short(x.all[0].name)) : '없음'; let L;
    if (s.word && !T.some(x => x.all.length)) return null; const mix = RX.genre.test(t) && s.top && !some;
    if (mix) L = [`${head} TOP${s.top}의 스토어 장르예요.`, ...T.map(x => `- ${T.length > 1 ? x.t : KD[x.k]}: ${[...x.all.slice(0, s.top).reduce((m, r) => m.set(r.genre || '기타', (m.get(r.genre || '기타') || 0) + 1), new Map())].sort((a, b) => b[1] - a[1]).map(([g, v]) => `${g} **${v}개**`).join(', ')}`)];
    else if (s.word) L = [...(s.word.brand ? [] : ['스토어 장르에는 없는 갈래라, 게임 이름에서 찾았어요.']), `${s.word.brand ? '' : '- '}${head} TOP100에서 이름에 ${bd(s.word.t)}${s.word.more ? ` 같은 말이` : tail(s.word.t) ? '이' : '가'} 들어간 게임: ${T.map(x => `${T.length > 1 ? x.t + ' ' : ''}**${x.all.length}개**`).join(', ')}`, ...T.filter(x => x.all[0]).map(x => `- ${T.length > 1 ? x.t + ' ' : ''}가장 높은 게임: ${bd(short(x.all[0].name))} ${x.all[0].rank}위`)];
    else if (some) L = [T.length === 1 ? `${head} ${KD[T[0].k]} ${zone}에 든 ${tag ? bd(tag) + ' ' : ''}게임은 **${T[0].all.length}개**${was}.` : `${head} ${zone}에 든 ${tag ? bd(tag) + ' ' : ''}게임은 ${T.map(x => `${x.t} **${x.all.length}개**`).join(', ')}${was}.`, ...T.filter(hit).map(x => `- ${T.length > 1 ? x.t + ' ' : ''}${hs} 게임: ${bd(short(hit(x).name))} ${hit(x).rank}위`)];
    else if (pt && !cs) L = [`${head}${T.length === 1 ? ` ${KD[T[0].k]}` : ''} **${pt[0]}위부터 ${pt[1]}위**까지예요.`];
    else if (n0) L = T.map(x => { const r = x.all.find(r => r.rank === n0); return `${T.length > 1 ? '- ' : ''}${head} ${T.length > 1 && !cs ? x.t : cs ? x.t : KD[x.k]} ${n0}위는 ${r ? bd(short(r.name)) : '기록 없음'}${r ? tail(short(r.name)) ? (was === '예요' ? '이에요' : '이었어요') : was : '이에요'}.${r && /바뀌|바뀐|바꼈|그대로|변했/.test(t) ? r.chg === '-' ? ' 전날과 같아요.' : ` 전날 대비 ${r.chg}예요.` : ''}`; });
    else if (cs) L = [`${head} 1위를 나라별로 보면 이래요.`, ...T.map(x => `- ${x.t}${x.st === 'ios' && st === 'gp' ? '(애플)' : ''}: ${name(x)}`)];
    else { const z = short(T.at(-1).all[0]?.name || ''), e = tail(z) ? was === '예요' ? '이에요' : '이었어요' : was; L = [T.length === 1 ? `${head} ${KD[T[0].k]} 1위는 ${name(T[0])}${e}.` : `${head} 1위는 ${T.map(x => `${x.t} ${name(x)}`).join(', ')}${e}.`]; }
    const title = cs ? `나라별 ${KD[k1]} 순위` : s.st === 'both' ? `${CN[c]} ${KD[k1]} 순위` : `${at(c, st)}${s.k ? ` ${KD[s.k]}` : ''} 순위`, link = cs ? { t: '글로벌 순위 보기', go: 'global' } : d === DB.today ? { t: '전체 순위 보기', go: s.st === 'both' ? 'market' : 'ranking', c, st } : { t: '그날 순위 보기', go: 'market', c, st, date: d };
    return out([...pre, ...L, { type: 'tabs', title, sub: sub(`${ymd(d)} 기준`, tag, s.no?.length && outs(s.no) + ' 제외', pt ? `${pt[0]}~${pt[1]}위` : s.top && (some && (s.own || s.word) ? `상위 ${s.top}개` : `TOP${s.top}`)), tabs: T.map(({ t, rows, none }) => ({ t, rows, none })), first: !s.k && !cs && s.st !== 'both' && k1 === 'popular' ? 1 : 0, link }], { used: [cs ? '글로벌 순위' : '전체 순위'], date: d, next: cs ? [`한국 구글 ${KD[k1]} 차트`, '요즘 인기 있는 장르는?'] : [st === 'gp' ? `${CN[c]} 애플 차트` : c === 'cn' ? '나라별 매출 순위' : `${CN[c]} 구글 차트`, '오늘 많이 오른 게임은?', '나라별 매출 순위'] });
  }
  /* 기간 동안 날마다 그 순위였던 게임 */
  async function holders(t, s, o, c, st) {
    o.step('순위 기록 찾는 중'); const k = s.k || 'sales', R = await Deck.holders(c, st, k, s.nth, per(s).from, s.P.to || DB.today); if (!R.days.length) return chart(t, { ...s, P: {} }, o); const z = R.rows[0];
    return out([`${span(R.days[0], R.days.at(-1))} ${at(c, st)} ${KD[k]} ${s.nth}위였던 게임은 **${R.rows.length}개**예요.`, { type: 'list', title: `${at(c, st)} ${KD[k]} ${s.nth}위`, sub: `${span(R.days[0], R.days.at(-1))} · ${R.days.length}일`, n: 8, rows: R.rows.map(r => line({ ...r, st }, `${CN[c]} ${SS[st]} ${KD[k]} 순위`, { val: `${r.n}일`, note: span(r.from, r.to) })), link: { t: '월간 순위 보기', go: 'monthly', c, st } }], { used: ['순위 기록'], next: [`${cut(short(z.name), 20)} 순위 추이`, `${CN[c]} ${SS[st]} 매출 차트`] });
  }
  const firm = k => k === '카겜' ? '카카오게임즈' : Object.keys(Deck.ALIAS).includes(k) && /[가-힣]/.test(k) ? k : k.toUpperCase().length < 5 ? k.toUpperCase() : k[0].toUpperCase() + k.slice(1);
  /* 월간 · 주간 순위 메뉴 */
  async function ranks(t, s, o, u, c, st) {
    o.step(u === 'week' ? '주간 순위 읽는 중' : '월간 순위 읽는 중'); const P = s.P || {}, w = u === 'week' ? /지난\s?주|저번\s?주|전주/.test(t) ? Deck.monday(add(DB.today, -7)) : P.from ? Deck.monday(DB.today) : '' : P.month || '', R = await Deck.periodRank(c, st, u, w), ks = s.k ? [s.k] : KS, name = k => bd(short(R[k][0]?.name || '')), z = short(R[ks.at(-1)][0]?.name || ''), miss = w && R.sel !== w;
    return out([miss ? `그때는 모은 순위가 없어서 ${u === 'week' ? '최근 주간' : '최근 월간'} 순위를 보여드려요.` : '', `${bd(R.label)} ${at(c, st)} ${ks.length > 1 ? `1위는 ${ks.map(k => `${KD[k]} ${name(k)}`).join(', ')}` : `${KD[ks[0]]} 1위는 ${name(ks[0])}`}${tail(z) ? '이에요' : '예요'}.`, { type: 'tabs', title: `${at(c, st)} ${R.unit} 순위`, sub: sub(R.label, '평균 순위'), tabs: ks.map(k => ({ t: KD[k], rows: R[k].slice(0, s.top || 100).map(r => line({ ...r, st, pkg: r.id.replace(/^id:/, '') }, `${CN[c]} ${SS[st]} ${KD[k]} 순위`, { rank: r.rank, note: `평균 ${r.avg}위` })) })), link: { t: `${R.unit} 순위 보기`, go: 'monthly', c, st } }], { used: [`${R.unit} 순위`], next: [`${CN[c]} ${SS[st]} 매출 차트`, '이번 주 리포트 보여줘'] });
  }
  /* 오늘 변동: 순위표에 적힌 ▲ ▼ NEW, 그대로면 -. 자정부터 아침 수집 전까지는 자료가 전날 것이라 날짜로 말함 */
  const SAME = /순위\s?(가|는|를)?\s?(그대로|유지|안\s?(변|바뀌|바뀐|움직))|순위\s?(변동|변화)\s?(이|가)?\s?없/;
  async function moves(t, s, o) {
    if (s.P?.to && s.P.to < START + '-01') return chart(t, s, o); if (s.date === add(DB.today, -1) && /(랑|이랑|보다|대비|하고|와)\s/.test(t)) s = { ...s, date: '' };
    const wk = !/오늘|어제|일간/.test(t) && !s.date && (s.P?.from && s.P.days !== 1 || /주간/.test(t)); if (wk) return shifts(t, s, o);
    const [c, st] = scope(s), k = s.k || 'sales', en = RX.enter.test(t); o.step('순위표 찾는 중');
    const X = await Deck.chart(c, st, k, s.date), [G, mine] = among(s), rows = (X.rows || (await Deck.chart(c, st, k)).rows).filter(mine), by = (m, L = rows.filter(r => r.chg.startsWith(m))) => L.sort((a, b) => (b.chg.match(/\d+/)?.[0] || 0) - (a.chg.match(/\d+/)?.[0] || 0) || a.rank - b.rank).map(r => rank(r, k)), up = by('▲'), dn = by('▼'), nw = rows.filter(r => /new/i.test(r.chg)).map(r => rank(r, k)), first = en ? 2 : RX.down.test(t) ? 1 : 0, d = X.rows ? X.date : DB.today, day = d === kstTodayStr() ? '오늘' : md(d);
    if (SAME.test(t)) { const L = rows.filter(r => r.chg === '-').map(r => rank(r, k)); return out([`${day} ${at(c, st)} ${KD[k]} 순위가 전날과 같은 ${G}게임은 **${L.length}개**예요.`, { type: 'list', title: `${at(c, st)} ${KD[k]} 순위 유지`, sub: sub(md(d), '전날 대비', G.trim()), n: 8, none: '해당하는 게임이 없어요', rows: L, link: { t: '전체 순위 보기', go: 'ranking', c, st } }], { used: ['전체 순위'], date: d, next: ['오늘 많이 오른 게임은?', '오늘 많이 내린 게임은?'] }); }
    const z = [up, dn, nw][first][0], today = !z ? `${day} ${at(c, st)} ${KD[k]}에서 ${['오른', '내린', '새로 들어온'][first]} ${G}게임이 없어요.` : first === 2 ? `${day} ${at(c, st)} ${KD[k]} TOP100에 새로 들어온 ${G}게임은 **${nw.length}개**예요. 가장 높은 게임은 ${bd(short(z.name))} ${z.rank}위예요.` : `${day} ${at(c, st)} ${KD[k]}에서 가장 많이 ${first ? '내린' : '오른'} ${G}게임은 **${short(z.name)}** ${z.chg.replace(/\s/g, '')} · ${z.rank}위예요.`;
    const card = { type: 'tabs', title: `${at(c, st)} ${KD[k]} 변동`, sub: sub(md(d), '전날 대비', G.trim()), first, n: 6, tabs: [{ t: '오른 게임', rows: up }, { t: '내린 게임', rows: dn }, { t: '새로 진입', rows: nw }], link: { t: '전체 순위 보기', go: 'ranking', c, st } }, next = [k === 'sales' ? `${CN[c]} ${SS[st]} 인기 변동` : `${CN[c]} ${SS[st]} 매출 변동`, '이번 주 리포트 보여줘', '업데이트 효과 큰 게임은?'];
    return out([today, card], { used: ['전체 순위'], date: d, next });
  }

  /* 장르 · 회사를 함께 물으면 그 게임만: [이름 앞에 붙일 말, 고르는 식] */
  /* 빼 달라고 한 회사 · 장르 · 게임 거르기, 그 이름 */
  /* 스토어 장르에 없는 갈래(방치형 · 디펜스 …)로 목록을 물으면 게임 이름으로 거르고 그렇게 했다고 밝힘. 이름에 하나도 없으면 나눌 수 없다고 말하고 전체를 보여줌 */
  const kin = (t, s, names) => { const th = !s.genre && !(s.no || []).some(x => x.x) && theme(t); return !th ? { ok: () => true } : names.some(n => th.re.test(n)) ? { ok: n => th.re.test(n), g: th.t, say: '스토어 장르에는 없는 갈래라, 게임 이름에서 찾았어요.' } : { ok: () => true, say: `차트덱에는 스토어가 정한 장르만 있어서 ${bd(th.t)} 같은 갈래는 나눠 볼 수 없어요. 전체 게임으로 보여드려요.` }; };
  const keep = s => (g, p, pkg) => !(s.no || []).some(x => x.g ? x.g === g : x.c ? Deck.corp(x.c).test(p || '') : x.pk?.includes(pkg)), outs = L => L.map(x => x.g || x.x || x.n || firm(x.c)).join(', ');
  const among = s => { const co = s.corp && Deck.corp(s.corp), kp = keep(s); return [[co && firm(s.corp), s.genre].filter(Boolean).map(x => x + ' ').join(''), r => (!s.genre || r.genre === s.genre) && (!co || co.test(r.pub)) && kp(r.genre, r.pub, r.pkg)]; };
  async function shifts(t, s, o) {
    const [c, st] = scope(s), k = s.k || 'sales', en = RX.enter.test(t), down = RX.down.test(t), P = s.P?.from ? s.P : { from: add(DB.today, -7), days: 7 }, week = P.days === 7, a0 = P.month || P.to && week ? add(P.from, -1) : P.from, b0 = P.to && P.to < DB.today ? P.to : DB.today, day = async d => { const X = await Deck.chart(c, st, k, d); if (X.rows) return X; const n = X.dates.filter(x => x <= d).at(-1) || X.dates[0]; return Deck.chart(c, st, k, n); };
    o.step('두 날의 순위표를 맞춰 보는 중'); const [A, B] = await Promise.all([day(a0), day(b0)]), [G, mine] = among(s), N = s.top || 100, m = R => new Map(R.filter(r => r.rank <= N).map(r => [r.pkg, r.rank])), MA = m(A.rows), MB = m(B.rows), L = B.rows.filter(r => r.rank <= N && mine(r)), gap = r => (MA.get(r.pkg) || 0) - r.rank, two = r => rank(r, k, { chg: null, val: `${MA.get(r.pkg)} → ${r.rank}위` });
    const up = L.filter(r => gap(r) > 0 && MA.has(r.pkg)).sort((x, y) => gap(y) - gap(x)), dn = L.filter(r => gap(r) < 0 && MA.has(r.pkg)).sort((x, y) => gap(x) - gap(y)), nw = L.filter(r => !MA.has(r.pkg)), gone = A.rows.filter(r => r.rank <= N && mine(r) && !MB.has(r.pkg)), first = en ? 2 : down ? 1 : 0, z = [up, dn, nw][first][0], w = `${span(A.date, B.date)} ${at(c, st)} ${KD[k]}`;
    const say = !z ? `${w}에서 ${['오른', '내린', '새로 들어온'][first]} ${G}게임이 없어요.` : first === 2 ? `${w} TOP${N}에 새로 들어온 ${G}게임은 **${nw.length}개**예요. 지금 가장 높은 게임은 ${bd(short(z.name))} ${z.rank}위예요.` : `${w}에서 가장 많이 ${first ? '내린' : '오른'} ${G}게임은 **${short(z.name)}**(${MA.get(z.pkg)} → ${z.rank}위)${tail('위') ? '이에요' : '예요'}.`;
    const card = { type: 'tabs', title: `${at(c, st)} ${KD[k]} 변동`, sub: sub(`${md(A.date)} 순위표 → ${md(B.date)} 순위표`, G.trim()), first, n: 6, tabs: [{ t: '오름', rows: up.map(two) }, { t: '내림', rows: dn.map(two) }, { t: '새로 진입', rows: nw.map(r => rank(r, k, { chg: null, val: `${r.rank}위` })) }, { t: '빠짐', rows: gone.map(r => rank(r, k, { chg: null, val: `${r.rank}위 → 밖` })) }], link: { t: '순위 보기', go: 'market', c, st } }, next = [k === 'sales' ? `${CN[c]} ${SS[st]} 인기 변동` : `${CN[c]} ${SS[st]} 매출 변동`, '이번 주 리포트 보여줘', '업데이트 효과 큰 게임은?'];
    const R = week && c === 'kr' && st === 'gp' && k === 'sales' && !s.top && !G ? await Deck.report(P.to ? P.from : '').catch(() => null) : null, q = R?.Q[en ? 0 : down ? 2 : 1]; return out([say, card, q && { type: 'story', title: `${R.name} 주간 리포트`, sub: `${KRGP} · ${R.range}`, blocks: [q], link: { t: '주간 리포트 보기', report: R.mon } }], { used: ['전체 순위', q && '주간 리포트'].filter(Boolean), date: B.date, next });
  }

  /* ── 분석: 시장 분석 메뉴와 주간 리포트의 문장 그대로 ── */
  async function genre(t, s, o) {
    if (s.cs.length > 1) { const R = []; for (const c of s.cs.slice(0, 3)) R.push(await genre(t, { ...s, cs: [c] }, o)); const J = join(R), r = out([], { used: J.used }); r.box.cards = J.cards; r.text = [...J.L, '>> ' + ['나라별 매출 순위', '회사별 점유율은?'].join(' | ')].join('\n'); return r; }
    const [c, st] = scope(s); o.step('시장 구조 읽는 중'); const R = await Deck.structure(c, st); if (!R?.sales.genres.length) throw new Error('장르 비중을 계산할 기록이 없음'); const a = R.sales.genres[0], b = R.popular.genres[0], pc = x => `${Math.round(x.v)}%`, f = s.genre && KS.map(k => R[k].genres.find(x => x.t === s.genre));
    const lead = !f && LOW.test(t) ? `지난주 ${at(c, st)}에서 비중이 가장 작은 장르는 ${KS.map(k => { const x = R[k].genres.at(-1); return `${KD[k]} ${bd(x.t)} ${x.v.toFixed(1)}%`; }).join(', ')}예요.` : f ? `${at(c, st)}에서 ${bd(s.genre)} 비중은 **매출 ${f[0] ? pc(f[0]) : '0%'} · 인기 ${f[1] ? pc(f[1]) : '0%'}**예요.` : `지난주 ${at(c, st)}에서 가장 큰 장르는 매출 ${bd(a.t)}, 인기 ${bb(b.t)}.`.replace(/\*\*(이에요|예요)\./, '**$1.');
    return out([lead, R.sales.genre && `- 매출: ${R.sales.genre}`, R.popular.genre && `- 인기: ${R.popular.genre}`, { type: 'tabs', title: `${at(c, st)} 장르 비중`, sub: `${span(R.mon, R.end)} · TOP100`, first: s.k === 'popular' || f && !f[0] ? 1 : 0, tabs: KS.map(k => ({ t: KD[k], bars: R[k].genres, tone: k })), foot: '오른쪽 숫자: 전주 대비 %p', link: { t: '시장 구조 보기', go: 'biz:structure', c, st } }], { used: ['시장 구조'], next: [f ? `${CN[c]} ${SS[st]} ${s.genre} 순위` : `${CN[c]} ${SS[st]} ${a.t} 순위`, c === 'kr' ? '일본 장르 비중은?' : '한국 장르 비중은?', '회사별 점유율은?'] });
  }
  async function pubs(t, s, o) {
    const [c, st] = scope(s); o.step('시장 구조 읽는 중'); const R = await Deck.structure(c, st), C = s.corps || [], mine = x => C.some(k => Deck.corp(k).test(x.t)), kp = keep(s), ten = k => s.no?.length ? R[k].all.filter(x => kp('', x.t)).slice(0, 10) : R[k].pubs, pc = v => v < .05 ? '0.1% 미만' : `${v.toFixed(1)}%`;
    const own = C.map(k => { const z = KS.map(m => { const L = R[m].all.filter(x => Deck.corp(k).test(x.t)).slice(0, 2); return `${KD[m]} ${L.length ? L.map(x => `${L.length > 1 ? x.t + ' ' : ''}**${pc(x.v)}**(${x.i}위)`).join(' · ') : '**0%**'}`; }); return `${C.length > 1 ? '- ' : `지난주 ${at(c, st)}에서 `}${bd(firm(k))} 비중은 ${z.join(', ')}예요.`; }); if (own.length > 1) own.unshift(`지난주 ${at(c, st)}의 회사별 비중이에요.`);
    return out([...own, !own.length && `지난주 ${at(c, st)}에서 비중이 가장 큰 회사는 매출 ${bd(ten('sales')[0]?.t || '-')}, 인기 ${bb(ten('popular')[0]?.t || '-')}.`, ...(s.no?.length ? [] : KS).map(k => R[k].pub && `- ${KD[k]}: ${R[k].pub}`), { type: 'tabs', title: `${at(c, st)} 회사별 비중`, sub: `${span(R.mon, R.end)} · 순위 점수`, first: s.k === 'popular' ? 1 : 0, tabs: KS.map(k => ({ t: KD[k], bars: [...ten(k), ...R[k].all.slice(10).filter(mine)], tone: k })), foot: '오른쪽: TOP100에 든 게임 수', link: { t: '시장 구조 보기', go: 'biz:structure', c, st } }], { used: ['시장 구조'], next: ['넥슨 게임 순위', '요즘 인기 있는 장르는?'] });
  }
  async function position(t, s, o, v) {
    const [c, st] = scope(s); o.step('시장 구조 읽는 중'); const R = await Deck.position(c, st, v), N = { pop: '인기형', sales: '매출형', bal: '균형형' }[v];
    return out([`${at(c, st)}에서 ${bd(N)} 게임은 **${R.length}개**예요.`, `- ${{ pop: '인기 순위가 매출 순위보다 두 배 넘게 높은 게임', sales: '매출 순위가 인기 순위보다 두 배 넘게 높은 게임', bal: '매출과 인기 순위가 비슷한 게임' }[v]}`, { type: 'list', title: `${N} 게임`, sub: `${at(c, st)} · 시장 구조`, n: 8, rows: R.map(r => line(r, `${CN[c]} ${SS[st]} 순위`, { val: `매출 ${r.sr || '밖'}`, note: `인기 ${r.pr || '밖'}` })), link: { t: '시장 구조 보기', go: 'biz:structure', c, st } }], { used: ['시장 구조'], next: ['요즘 인기 있는 장르는?', '회사별 점유율은?'] });
  }
  async function top10(t, s, o) {
    o.step('상위권 분석 읽는 중'); const T = await taGet(); if (!T) throw new Error('상위권 분석을 받지 못함'); const b = Deck.block(Deck.dom(taSummary(T.games).full), '.ta-q', '.ta-cl', '.ta-ev li', '.ta-rd');
    return out([only(s) && `상위권 분석은 ${KRGP} 매출 TOP10만 다뤄요.`, b.c + '.', { type: 'story', title: '상위권 분석', sub: `${KRGP} 매출 TOP10 · ${md(T.base)}`, blocks: [b] }, { type: 'list', title: '게임별 분석', sub: '누르면 그 게임의 분석', n: 10, rows: T.games.map(g => line(g, '분석', { chip: TA_CASE[g.case]?.[0] || g.case, sub: g.genre, rank: g.rank, note: g.trend })), link: { t: '상위권 분석 보기', go: 'biz:change', c: 'kr', st: 'gp' } }], { used: ['상위권 분석'], date: T.base, next: [`${cut(short(T.games[0].name), 20)} 분석`, '이번 주 리포트 보여줘', '이번 주 마케팅 동향은?'] });
  }
  /* 묻는 변화 → 마케팅 동향의 표시: 줄인 = 감소 · 중단, 멈춘 = 중단만, 늘린 = 급증 · 시작, 새로 시작한 = 시작만 */
  const SHIFT = [[/줄[인어였이었]|감소|축소/, ['감소', '중단']], [/중단|멈[춘췄춤]|끊/, ['중단']], [/늘[린어렸리었]|급증|확대/, ['급증', '시작']], [/시작[한했]|새로\s?시작/, ['시작']]];
  async function trend(t, s, o) {
    o.step('마케팅 동향 읽는 중'); const D = await mtrGet(); if (!D) throw new Error('마케팅 동향을 받지 못함'); const kp = keep(s), kn = kin(t, s, D.rows.map(r => r.name)), ask = t.split(/[?!]\s*/).filter(x => SHIFT.some(m => m[0].test(x))).pop() || '', mv = new Set(SHIFT.flatMap(m => m[0].test(ask) ? m[1] : []));
    const b = Deck.block(Deck.dom(mtrSummary(D)), '.mtr-q', '.mtr-cl', '.mtr-ev li', '.mtr-rd'), best = /위닝|오래|장기|장수|베스트|잘\s?(만든|한)|좋은/.test(t) && D.best[0], gen = r => Deck.of('gp:' + r.pkg)?.genre || '', co = s.corp && Deck.corp(s.corp), most = !best && !mv.size && /제일|가장|많이|순위|1위/.test(t), P = D.rows.filter(r => (!s.genre || gen(r) === s.genre) && (!co || co.test(r.pub)) && kp(gen(r), r.pub, r.pkg) && kn.ok(r.name) && (!mv.size || mv.has(r.st))).sort((a, b) => mv.size ? Math.abs(b.now - b.prev) - Math.abs(a.now - a.prev) : 0), on = P.filter(r => r.now || mtrPrev(r)), B = D.best.filter(x => { const g = Deck.of('gp:' + x.pkg); return (!s.genre || g?.genre === s.genre) && (!co || co.test(g?.pub || '')) && kp(g?.genre, g?.pub, x.pkg) && kn.ok(g?.name || x.game); }), N = s.genre || co || s.no?.length || mv.size || most || kn.g, G = [co && firm(s.corp), s.genre, kn.g].filter(Boolean).map(x => x + ' ').join('');
    const how = mv.has('중단') && mv.has('시작') ? '새 소재 투입이 크게 바뀐' : mv.has('감소') ? '새 소재를 줄이거나 멈춘' : mv.has('중단') ? '새 소재가 끊긴' : mv.has('급증') ? '새 소재를 크게 늘리거나 새로 시작한' : '새 소재 투입을 시작한';
    const L = { type: 'list', title: '이번 주 집행 순위', sub: sub(G.trim(), '새 소재 수', '최근 7일'), n: 6, none: '해당하는 게임이 없어요', rows: (on.length ? on : P).map(r => line(r, '마케팅은?', { chip: MTR_ST[mtrSt(r)][0], hot: /시작|급증/.test(r.st), sub: sub(r.seen < D.base && `${md(r.seen)} 확인`, r.pub), val: `${r.now}개`, note: mtrPrev(r) == null ? '' : `직전 ${r.prev}개` })) }, W = { type: 'ads', title: '장기 집행 소재', sub: '지금도 집행 중', items: (B[0] ? B : D.best).map(x => ({ m: x.media, days: x.days, img: x.thumb, copy: short(x.game), fmt: x.fmt })) }, S = { type: 'story', title: '마케팅 동향', sub: `한국 · Meta · Google · ${md(D.base)}`, blocks: [b], link: { t: '마케팅 동향 보기', go: 'biz:debut', c: 'kr', st: 'gp' } };
    return out([s.cs.some(c => c !== 'kr') && '마케팅 자료는 한국 광고만 모으고 있어요.', /회사|퍼블리셔|게임사/.test(t) && '회사별로 더한 자료는 없어서 게임별로 보여드려요.', kn.say, best ? B[0] ? `지금 가장 오래 집행 중인 ${G}소재는 ${bd(short(B[0].game))}의 **${B[0].days.toLocaleString('ko-KR')}일** 된 소재예요.` : `장기 집행 소재 목록에 ${G}게임은 없어요. 전체 목록을 보여드려요.` : N ? !P.length ? `최근 7일 자료에 해당하는 ${G}게임이 없어요.` : mv.size ? `최근 7일 ${how} ${G}게임은 **${P.length}개**예요.` : !P[0].now ? `최근 7일 동안 새로 시작한 ${G}소재는 확인되지 않았어요.` : `${G ? G + '게임 중 ' : ''}새 소재가 가장 많은 게임은 ${bd(short(P[0].name))}, 최근 7일 **${P[0].now}개**예요.` : b.c + '.', ...(best ? [W, S] : N ? [L, S] : [S, L])], { used: ['마케팅 동향'], date: D.base, next: [`${cut(short(D.rows[0].name), 20)} 마케팅은?`, best ? '이번 주 마케팅 동향은?' : '가장 오래 집행한 소재는?', '업데이트 효과 큰 게임은?'] });
  }
  async function perf(t, s, o) {
    o.step('신작 성과 읽는 중'); const D = (await mtrGet())?.debut; if (!D?.list) throw new Error('신작 성과를 받지 못함'); const P = per(s), bad = /망|이탈|부진|실패/.test(t); let L = P ? D.list.filter(x => x.rel >= P.from && x.rel <= (P.to || '9999')) : D.list; if (bad) L = L.filter(x => /이탈/.test(x.st)); if (s.corp || s.genre || s.no?.length) L = L.filter(x => { const g = Deck.of('gp:' + x.pkg); return (!s.corp || Deck.corp(s.corp).test(g?.pub || '')) && (!s.genre || g?.genre === s.genre) && keep(s)(g?.genre, g?.pub, x.pkg); }); const tn = s.top || 100; L = L.filter(x => x.best <= tn);
    const w = [P ? P.month ? `${+P.month.slice(5)}월` : span(P.from, P.to || DB.today) : '최근 8주', s.corp && firm(s.corp), s.genre].filter(Boolean).join(' '), z = L.reduce((a, x) => !a || x.best < a.best ? x : a, null), all = plain(mkRelPerfLine(D)).replace(/^→\s*/, '');
    if (!z && s.corp && !bad) return plan(t, s, o, `${w} 출시작 중 매출 TOP100에 든 게임은 없어요.`);
    return out([only(s) && `신작 성과는 ${KRGP} 매출 기준이에요.`, z && bad ? `${w} 출시작 중 매출 TOP100에 들었다가 이탈한 게임은 **${L.length}개**예요. 가장 높이 올랐던 게임은 ${bd(short(z.name))}(최고 ${z.best}위)예요.` : z ? `${w} 출시작 중 매출 TOP${tn}에 든 게임은 **${L.length}개**, 가장 높이 오른 게임은 ${bd(short(z.name))}(최고 ${z.best}위)예요.` : `${w} 출시작 중 ${bad ? '이탈한' : `매출 TOP${tn}에 든`} 게임은 없어요.`, `- 전체: ${all}`, L.length ? { type: 'list', title: '신작 성과', sub: `${KRGP} 매출 · ${w}`, n: 8, rows: L.map(x => line(x, '분석', { chip: x.st, hot: /상위/.test(x.st), sub: `${md(x.rel)} 출시`, val: x.now ? `${x.now}위` : '밖', note: `최고 ${x.best}위` })), link: { t: '신작 성과 보기', go: 'biz:releases', c: 'kr', st: 'gp' } } : null], { used: ['신작 성과'], next: [z && `${cut(short(z.name), 20)} 분석`, '이번 달 출시 예정작은?', '이번 주 리포트 보여줘'] });
  }
  async function newTrend(t, s, o) {
    o.step('신작 동향 읽는 중'); await Deck.releases(); const mob = plat(t).length > 0 || !!document.getElementById('mkRelMobileOnly')?.checked, R = mkRelRows(mob), L = mkRelLines(R), B = [['주차별 출시', L.week], ['퍼블리셔별', L.pub], ['출시 요일', L.day]].filter(x => x[1]).map(([q, c]) => ({ q, c: plain(c) })), i = /요일/.test(t) ? B.length - 1 : /회사|퍼블리셔|많이\s?(내|낸)/.test(t) ? 1 : 0;
    return out([(i ? '' : '신작 출시: ') + B[i].c + '.', { type: 'story', title: '신작 동향', sub: '신작 일정 기준' + (mob ? ' · 모바일만 보기' : ''), n: 3, blocks: B, link: { t: '신작 동향 보기', go: 'biz:releases' } }], { used: ['신작 동향'], next: ['이번 달 출시 예정작은?', '이번 달 신작 성과는?'] });
  }
  async function weekly(t, s, o) {
    if (only(s)) { const r = await genre(t, { ...s, genre: '' }, o); r.text = `주간 리포트는 ${KRGP}만 다뤄요. 대신 ${where(s)}의 시장 구조를 보여드려요.\n` + r.text; return r; }
    o.step('주간 리포트 읽는 중'); const m = t.match(/(1[0-2]|[1-9])월\s?(\d|첫|둘|두|셋|세|넷|네|마지막)\s?(?:번?째\s?)?주/), all = rpAllWeeks(), nm = m && `${m[1]}월 ${{ 첫: 1, 둘: 2, 두: 2, 셋: 3, 세: 3, 넷: 4, 네: 4 }[m[2]] || m[2]}주차`, wk = nm ? all.find(x => rpWeekName(x) === nm) : /지지난\s?주|2주\s?전/.test(t) ? all[1] : '', R = await Deck.report(wk);
    return out([nm && !wk && `${nm} 리포트는 없어서 최근 리포트를 보여드려요.`, R.head || R.Q[0]?.c, ...R.sum.map(([k, v]) => `- ${bd(k)}: ${v}`), { type: 'story', title: `${R.name} 주간 리포트`, sub: `${KRGP} · ${R.range}`, n: /리포트|보고서|브리핑/.test(t) ? 9 : 2, blocks: [...R.Q, R.upd].filter(Boolean), link: { t: '주간 리포트 보기', report: R.mon } }], { used: ['주간 리포트'], next: ['매출 TOP10 분석', '업데이트 효과 큰 게임은?', '요즘 인기 있는 장르는?'] });
  }
  async function effect(t, s, o) {
    o.step('주간 리포트 읽는 중'); const R = await Deck.report(), b = R.upd; if (!b) return weekly(t, s, o);
    return out([only(s) && `업데이트 효과는 ${KRGP} 매출 기준이에요.`, b.c + '.', { type: 'story', title: '업데이트 효과', sub: `${R.name} 주간 리포트`, blocks: [b], link: { t: '주간 리포트 보기', report: R.mon } }, R.ups.length ? { type: 'list', title: '업데이트 뒤 오른 게임', sub: `${R.range} · 매출`, n: 6, rows: R.ups.map(x => line({ pkg: x.p, name: x.n, icon: Deck.of('gp:' + x.p)?.icon }, '업데이트는?', { chip: SIZE[x.size], hot: x.size === '대', sub: `${md(x.d)} ${x.note || ''}`, val: `${Math.round(x.b)} → ${Math.round(x.a)}위` })) } : null], { used: ['주간 리포트'], next: ['이번 주 대형 업데이트는?', R.ups[0] && `${cut(short(R.ups[0].n), 20)} 업데이트는?`, '매출 TOP10 분석'] });
  }
  const SIZE = { 대: '대형', 중: '중형', 소: '소형' };
  async function patch(t, s, o) {
    o.step('업데이트 이력 찾는 중'); const E = await Deck.events(), soon = s.date > DB.today || s.P?.ahead || /예정|앞으로/.test(t), co = s.corp && Deck.corp(s.corp), kn = kin(t, s, E.ev.map(x => x.n)), G = [co && firm(s.corp), (s.genre || kn.g) && (s.genre || kn.g) + ' 게임'].filter(Boolean).map(x => x + ' ').join(''), P = !soon && per(s) || (G || RX.day.test(t) || /효과|순위|오른|올라|떨어|내린|하락|최근|요즘|요새/.test(t) ? { from: add(DB.today, -14) } : { from: Deck.monday(DB.today) }), big = /대형|대규모|큰/.test(t), w = span(P.from, P.to && P.to < DB.today ? P.to : DB.today), cat = [['콜라보', /콜라보|협업/], ['신규 캐릭터', /캐릭터|영웅/], ['신규 서버', /서버/], ['크리스마스', /크리스마스|성탄|산타|홀리데이|christmas/i], ['새해', /새해|신년|설날|new\s?year/i], ['추석', /추석|한가위/], ['할로윈', /할로윈|핼러윈|halloween/i]].find(x => x[1].test(t)), low = RX.down.test(t), mv = low || /효과|순위|오른|올라/.test(t), at1 = x => cat && ((x.nt || '').split('\n').find(l => cat[1].test(l)) || '').replace(/^[^\p{L}\p{N}[(<《「『‘'"“]+/u, '').trim();
    const L = E.ev.filter(x => x.d >= P.from && x.d <= (P.to || '9999') && (!big || x.size === '대') && (!co || co.test(Deck.of('gp:' + x.p)?.pub || '')) && (!s.genre || Deck.of('gp:' + x.p)?.genre === s.genre) && keep(s)(Deck.of('gp:' + x.p)?.genre, Deck.of('gp:' + x.p)?.pub, x.p) && kn.ok(x.n) && (!cat || cat[1].test(`${x.nt || ''} ${x.note || ''} ${(x.cats || []).join(' ')}`)) && (!low || x.b && x.a > x.b)).sort((a, b) => low ? (b.a - b.b) - (a.a - a.b) : mv ? !!(b.a && b.b) - !!(a.a && a.b) || (b.b - b.a) - (a.b - a.a) : b.d.localeCompare(a.d) || '대중소'.indexOf(a.size) - '대중소'.indexOf(b.size));
    const z = L[0], up = mv && !low && z?.a && z.b > z.a; return out([soon && '앞으로의 업데이트 일정은 차트덱에 없는 자료예요. 지금까지의 기록을 보여드려요.', only(s) && `업데이트 목록은 ${KRGP} 순위에 든 게임 기준이에요.`, kn.say, up ? `${w} ${G}${cat ? cat[0] + ' ' : ''}업데이트 **${L.length}건** 중 매출 순위가 가장 많이 오른 게임은 ${bd(short(z.n))} **${Math.round(z.b)} → ${Math.round(z.a)}위**예요.` : low ? `${w} ${G}업데이트 뒤 매출 순위가 내려간 경우는 **${L.length}건**이에요.` : `${w} ${G}${big ? '대형 ' : ''}${cat ? cat[0] + ' ' : ''}업데이트는 ${L.length ? `**${L.length}건**이에요` : '없어요'}.`, L.length ? { type: 'list', title: `${big ? '대형 ' : ''}업데이트`, sub: `${KRGP} · 매출 순위 앞뒤 비교`, n: 8, rows: L.map(x => line({ pkg: x.p, name: x.n, icon: Deck.of('gp:' + x.p)?.icon }, '업데이트는?', { chip: SIZE[x.size], hot: x.size === '대', sub: `${md(x.d)} ${cut(at1(x) || x.note || '노트 없음', 60)}`, val: x.b && x.a ? `${Math.round(x.b)} → ${Math.round(x.a)}위` : undefined })) } : null], { used: ['업데이트 이력'], date: E.base, next: ['업데이트 효과 큰 게임은?', big ? '이번 주 업데이트한 게임은?' : '이번 주 대형 업데이트는?'] });
  }

  /* ── 소식 ── */
  async function news(t, s, o) {
    o.step('뉴스 찾는 중'); const biz = RX.biz.test(t), L = (biz ? await nwBizLoad() : await nwLoad()).map(biz ? mtn : ruli), P = per(s, kstTodayStr()), pl = plat(t), pf = pl.map(p => ({ mobile: '모바일', pc: 'PC', console: '콘솔' })[p[3]]), br = pl.filter((p, i) => p[1] !== pf[i]), w = [...(s.corp ? [firm(s.corp)] : []), ...rest(t).map(x => x.replace(JO, ''))].filter(x => x.length > 1), key = /지스타|게임스컴|서버|콜라보|이벤트|인디/.exec(t)?.[0] || '', ks = [...w, key].filter(Boolean).map(nz);
    const M = L.filter(x => (!pl.length || biz || pf.some(p => x.s.includes(p))) && (!br.length || br.some(p => p[0].test(x.t))) && ks.every(k => nz(x.t).includes(k))), A = P ? M.filter(x => x.d >= P.from && x.d <= (P.to || '9999')) : M, R = A.length ? A : M, T = kstTodayStr(), now = P?.from === T, name = biz ? '업계 뉴스' : `${plats(pl)}게임 뉴스`, q = [...w, key].filter(Boolean).join(' '), nm = `${P ? (now ? '오늘' : span(P.from, P.to || T)) + ' ' : ''}${q ? bd(q) + ' ' : ''}${name}`;
    return out([!A.length ? `${nm}는 ${now ? '아직 ' : ''}없어요.${R.length ? ' 가장 최근 것을 보여드려요.' : ''}` : ks.length || P ? `${nm}는 **${A.length}건**이에요.` : `가장 최근 ${name}예요.`, R.length ? { type: 'links', title: name, sub: `${md(R[0].d)}까지`, n: 6, rows: R.slice(0, 30), link: { t: biz ? '업계 뉴스 보기' : '게임 뉴스 보기', go: 'news', biz } } : null], { used: ['게임 뉴스'], next: [biz ? '오늘 게임 뉴스' : '업계 뉴스 보여줘', '이번 달 출시 예정작은?', '다가오는 행사는?'] });
  }
  const pfs = x => String(x || '').replace(/\s*\/\s*/g, '·');
  /* 말한 기간을 달력 그대로: 오늘 = 하루, 이번 주 = 월~일, 이번 달 = 말일까지, n일 = 앞으로 n일(지난 일을 물으면 지난 n일) */
  function cal(t, s, past) {
    const T = kstTodayStr(), P = s.P || {}; if (s.date) return { from: s.date, to: s.date }; if (!P.from || P.soft) return null; if (P.days === 1) return { from: T, to: T };
    return P.to ? P : P.month ? { ...P, to: add(ym(P.month + '-01', 1) + '-01', -1) } : P.wk ? { from: Deck.monday(T), to: add(Deck.monday(T), 6) } : past ? { from: P.from, to: T } : { from: T, to: add(T, P.days) };
  }
  async function plan(t, s, o, lead) {
    o.step('신작 일정 찾는 중'); const R = await Deck.releases(), T = kstTodayStr(), will = RX.will.test(t), past = !will && !s.P?.ahead && !(s.date > T) && /출시(한|된|했|됐)|나온|나왔|최근|요즘|요새/.test(t), mine = x => nz(x.pub).includes(nz(s.corp)) || Deck.corp(s.corp).test(x.pub), all = lead && !(s.P?.from && !s.P.soft), P = all ? { from: '2000-01-01', to: '9999-12-31' } : cal(t, s, past) || (will ? { from: T, to: add(T, 30) } : past ? { from: add(T, -13), to: T } : { from: Deck.monday(T), to: add(Deck.monday(T), 6) }), pl = plat(t), ok = x => (!pl.length || pl.some(p => p[2].test(x.pf))) && (!s.corp || mine(x)) && !(s.no || []).some(n => n.c && (nz(x.pub).includes(nz(n.c)) || Deck.corp(n.c).test(x.pub))), from = (will || P.ahead) && P.from < T ? T : P.from, to = past && P.to > T ? T : P.to;
    const L = R.filter(x => x.d >= from && x.d <= to && ok(x)), w = all ? '' : span(from, to) + ' ', who = s.corp ? firm(s.corp) + ' ' : '', next = !L.length && !past && !all ? R.filter(x => x.d > to && ok(x)).sort((a, b) => a.d.localeCompare(b.d)).slice(0, 8) : [], rows = L.length ? L : next; if (past || all) L.sort((a, b) => b.d.localeCompare(a.d));
    return out([lead, all ? L.length ? `신작 달력에 있는 ${bd(firm(s.corp))} 일정은 **${L.length}개**예요.` : `신작 달력에도 ${bd(firm(s.corp))} 일정은 없어요.` : `${w}${who}${plats(pl)}출시 일정은 ${L.length ? `**${L.length}개**예요` : '없어요'}.${next.length ? ' 그다음 일정은 아래와 같아요.' : ''}`, rows.length ? { type: 'list', title: '신작 일정', sub: `${w && L.length ? w + '· ' : ''}신작 달력`, n: 8, rows: rows.map(x => ({ ic: x.icon, name: x.name, chip: pfs(x.pf) || undefined, sub: x.pub, val: md(x.d), note: x.type })), link: { t: '신작 달력 보기', go: 'calendar' } } : null], { used: [lead && '신작 성과', '신작 달력'].filter(Boolean), next: ['사전 예약 중인 게임은?', '이번 달 신작 성과는?', '신작 동향 보여줘'] });
  }
  async function prereg(t, s, o) {
    o.step('사전 예약 찾는 중'); const J = await prLoad(), T = kstTodayStr(), sv = RX.server.test(t), op = !sv && /시작|새로/.test(t), did = op && /시작\s?(한|했|된|됐)/.test(t), PN = { mobile: '모바일', pc: 'PC', console: '콘솔' }, pl = plat(t), P0 = s.P?.days === 1 && !s.date && !sv && !op && !/출시|나오|나와|발매|론칭|런칭/.test(t) ? null : cal(t, s, did), P = P0 && did && P0.to > T && P0.from <= T ? { ...P0, to: T } : P0, k = op ? 'ps' : 'rd', name = sv ? '신규 서버' : '사전 예약';
    const A = J.items.filter(x => (x.k || 'new') === (sv ? 'server' : 'new') && !x.gone && (!pl.length || pl.some(p => (x.plat || []).includes(p[3])))), now = A.filter(x => !(x.rd && !x.ra && x.rd < T)), st = now.filter(x => x.ps && (!did || x.ps <= T)), hit = P ? A.filter(x => x[k] && x[k] >= P.from && x[k] <= P.to) : op ? st : now, soon = hit.length ? [] : op ? st : now.filter(x => x.rd && !x.ra && x.rd >= T), old = sv && !hit.length && !soon.length, L = (hit.length ? hit : old ? A.filter(x => x.rd) : soon).sort((a, b) => op ? b.ps.localeCompare(a.ps) : old ? b.rd.localeCompare(a.rd) : (a.rd && !a.ra ? a.rd : '9').localeCompare(b.rd && !b.ra ? b.rd : '9') || String(b.ps || '').localeCompare(a.ps || ''));
    const what = P ? `${span(P.from, P.to)} ${op ? `사전 예약을 시작${did ? '한' : '하는'} ${plats(pl)}게임은` : sv ? plats(pl) + '신규 서버는' : `출시하는 ${plats(pl)}사전 예약 게임은`}` : op ? `사전 예약 시작일이 있는 ${plats(pl)}게임은` : `지금 ${sv ? `예정된 ${plats(pl)}신규 서버는` : `${plats(pl)}사전 예약 중인 게임은`}`;
    return out([`${what} ${hit.length ? `**${hit.length}개**예요` : '없어요'}.${op && L.length && !(P && hit.length) ? ' 최근에 시작한 순서로 보여드려요.' : soon.length ? ' 그다음 일정은 아래와 같아요.' : old && L.length ? ' 최근에 연 서버를 보여드려요.' : ''}`, L.length ? { type: 'list', title: name, sub: `${md(J.updated.slice(0, 10))} 기준`, n: 8, rows: L.map(x => ({ ic: x.ic ? DATA_BASE + x.ic : '', name: x.n, chip: (x.plat || []).map(p => PN[p] || p).join('·') || undefined, sub: sub(x.genre, x.pub), val: x.rd && !x.ra ? md(x.rd) : '미정', note: x.ps ? `${md(x.ps)} 시작` : '', u: x.url })), link: { t: '사전 예약 보기', go: 'prereg' } } : null], { used: ['사전 예약'], next: ['이번 달 출시 예정작은?', sv ? '사전 예약 중인 게임은?' : '신규 서버 여는 게임은?'] });
  }
  async function events(t, s, o) {
    o.step('행사 일정 찾는 중'); const J = await evLoad(), T = kstTodayStr(), P = cal(t, s), key = (/지스타|게임스컴|차이나조이|플레이\s?엑스포|게임쇼|\b(?:agf|gdc|tgs)\b/i.exec(t)?.[0] || '').replace(/^tgs$/i, '도쿄 게임쇼'), L = J.events.filter(e => key ? nz(e.title).includes(nz(key)) : P ? e.s <= P.to && e.e >= P.from : e.e >= T).sort((a, b) => a.s.localeCompare(b.s)), near = L.find(e => e.e >= T) || L.at(-1), soon = P && !L.length ? J.events.filter(e => e.e >= T && e.s > P.to).sort((a, b) => a.s.localeCompare(b.s)) : [], rows = L.length ? L : soon, it = key && L.filter(e => nz(t + key).includes(nz(e.st))).sort((a, b) => a.st.length - b.st.length).at(-1), rel = it ? L.filter(e => nz(e.title).includes(nz(it.st))) : rows;
    return out([it ? `${jb(it.st, '은', '는')} **${span(it.s, it.e)}**에 ${it.e < T ? '열렸어요' : '열려요'}.${rel.length > 1 ? ` 관련 일정은 ${rel.length}건이에요.` : ''}` : near ? key || P ? `${key ? bd(key) : span(P.from, P.to)} 행사는 **${L.length}건**이에요.` : `가장 가까운 행사는 ${bd(near.st)}(${span(near.s, near.e)})예요.` : key ? `${bd(key)} 일정은 행사 달력에 없어요.` : P ? `${span(P.from, P.to)}에는 등록된 행사가 없어요.${soon.length ? ' 그다음 행사는 아래와 같아요.' : ''}` : '앞으로 등록된 행사가 없어요.', rel.length ? { type: 'links', title: '행사 일정', sub: '행사 달력', n: 6, rows: rel.map(e => ({ d: e.s, t: e.st, s: sub(span(e.s, e.e), cut(e.loc || '', 28)), u: e.url })), link: { t: '행사 달력 보기', go: 'events' } } : null], { used: ['행사 달력'], next: ['업계 뉴스 보여줘', '이번 달 출시 예정작은?'] });
  }
  /* ── 스팀: PC 순위 (모바일과 합치지 않음) ── */
  async function steam(t, s, o) {
    o.step('스팀 차트 찾는 중'); const S = await Deck.steam(), m = /찜|위시|기대/.test(t) ? 'wish' : /신작|신규|새로/.test(t) ? 'fresh' : /동접|동시\s?접속|인기|많이\s?(하|플)/.test(t) ? 'ccu' : 'sales', cc = S.names.find(([, n]) => n !== '글로벌' && t.includes(n)) || S.names.find(([k]) => k === (s.cs[0] || 'gl').toUpperCase()) || S.names[0], name = rest(t.replace(/스팀|steam|동접|동시\s?접속(자)?|찜|위시(리스트)?/gi, ' ')).join(' ');
    if (name) { await SBS.loadSteam(); const L = SBS.searchSteam(name); if (L.length) { const g = L[0], R = [['매출(글로벌)', S.sales('GL')], ['매출(한국)', S.sales('KR')], ['동시접속', S.ccu], ['인기 찜', S.wish], ['인기 신작', S.fresh]].map(([k, A]) => [k, A.find(x => String(x.a) === String(g.a))]); return out([`${jb(g.n, '은', '는')} 스팀에서 ${R.filter(x => x[1]).map(([k, x]) => `${k} **${x.rank}위**`).join(', ') || '지금 100위 안에 없'}${R.some(x => x[1]) ? '예요' : '어요'}.`, R[2][1] ? `- 지금 동시접속 ${bd(R[2][1].now.toLocaleString('ko-KR'))}명, 오늘 최고 ${R[2][1].max.toLocaleString('ko-KR')}명` : '', { type: 'list', title: g.n, sub: sub(g.dev, g.pub !== g.dev && g.pub), rows: R.map(([k, x]) => ({ name: k, val: x ? `${x.rank}위` : '밖' })), link: { t: '스팀 상세 보기', steam: g.a } }], { used: ['스팀 차트'], next: ['스팀 매출 순위', '스팀 동접 순위'] }); } }
    const A = m === 'sales' ? S.sales(cc[0]) : S[m], N = { sales: `${cc[1]} 매출`, ccu: '동시접속', wish: '인기 찜', fresh: '인기 신작' }[m], z = A[0], L = s.top ? A.slice(0, s.top) : A, d0 = new Date(S.start * 1000).toISOString().slice(0, 10);
    return out([`스팀 ${N} 1위는 ${bb(z.name)}.`, { type: 'list', title: `스팀 ${N} 순위`, sub: m === 'sales' ? `${span(d0, add(d0, 6))} 주간` : `${md(S.at.slice(0, 10))} 기준`, n: 10, rows: L.map(x => ({ ic: x.icon, name: x.name, sub: x.sub, rank: x.rank, note: m === 'sales' ? x.last > 0 ? `지난주 ${x.last}위` : '새로 진입' : m === 'ccu' ? `${x.now.toLocaleString('ko-KR')}명` : '', u: `https://store.steampowered.com/app/${x.a}/` })), link: { t: '스팀 차트 보기', steam: true } }], { used: ['스팀 차트'], next: [m === 'ccu' ? '스팀 매출 순위' : '스팀 동접 순위', '스팀 인기 신작', '한국 스팀 매출 순위'] });
  }

  /* ── 이름을 못 찾았을 때 · 모르는 말 ── */
  const BASE = ['한국', '일본', '미국', '대만', '중국', '구글', '애플', '매출', '인기', '순위', '차트', '장르', '신작', '업데이트', '마케팅', '리포트', '뉴스', '행사'];
  const near1 = (a, b) => { a = [...a.normalize('NFD')]; b = [...b.normalize('NFD')]; if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; const x = a.slice(i).join(''), y = b.slice(i).join(''); return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1); };
  async function unknown(t, s, o, w) {
    o.step('전체 기간에서 찾는 중'); await Deck.loadFull(); const L = Deck.spot(t, { all: true, c: s.cs[0], st: s.st === 'both' ? '' : s.st }); if (L.length) return game(L, slots(L.rest), L.rest, o, want(L.rest));
    const q = w.map(x => x.replace(JO, '')).join(' ') || w.join(' '), k = nz(q), [R, P] = await Promise.all([Deck.releases().catch(() => []), prLoad().then(J => J.items).catch(() => []), SBS.loadSteam()]), a = k.length > 1 ? R.filter(x => nz(x.name).includes(k)) : [], b = k.length > 1 ? P.filter(x => nz(x.n).includes(k) || nz(x.en).includes(k)) : [], c = k.length > 2 ? SBS.searchSteam(q) : [], near = Deck.like(q).map(x => x[1]);
    const kin = k.length > 1 ? [...DB.games.values()].filter(G => G.now < 400 && G.keys.some(x => x.includes(k))) : []; if (kin.length === 1) return game(kin, s, t.replace(q, ' '), o, want(t)); if (kin.length && !want(t)) { const r = await chart(t, { ...s, word: { t: q, re: new RegExp([...k].map(c => /\W/.test(c) && c.charCodeAt() < 128 ? '\\' + c : c).join('\\s?'), 'i'), brand: true } }, o); if (r) return r; }
    const fix = !o.fixed && !near.length && !a.length && !b.length && !c.length && w.map(x => { const y = [x, x.replace(JO, '')].find(y => BASE.some(z => near1(y, z))); return y && [y, BASE.find(z => near1(y, z))]; }); if (fix && fix.every(Boolean)) { const n = fix.reduce((a, [y, z]) => a.replace(y, z), t), r = await route(n, { ...o, fixed: true }); r.text = `${bd(n)} 결과예요.\n` + r.text; return r; }
    if (!a.length && !b.length && !c.length) return out([`차트덱 기록에서 ${bd(q)} 게임을 찾지 못했어요.`, near.length ? '혹시 이 게임을 찾으셨나요?' : '모바일은 순위 100위 안에 든 적이 있는 게임만 있어요.'], { lost: true, next: near.length ? near.map(G => `${nick(G)} 순위`) : ['한국 구글 매출 차트', '이번 달 출시 예정작은?'] });
    const rows = [...b.map(x => ({ ic: x.ic ? DATA_BASE + x.ic : '', name: x.n, chip: '사전 예약', sub: x.pub, val: x.rd ? md(x.rd) : '미정', u: x.url })), ...a.map(x => ({ ic: x.icon, name: x.name, chip: '신작 달력', sub: sub(pfs(x.pf), x.pub), val: md(x.d), note: x.type })), ...c.map(x => ({ ic: x.img ? `https://shared.akamai.steamstatic.com/store_item_assets/${x.img}` : '', name: x.n, chip: '스팀', sub: x.dev, u: `https://store.steampowered.com/app/${x.a}/` }))];
    return out([`${jb(q, '은', '는')} 모바일 순위 기록에는 없고, ${[b.length && '사전 예약', a.length && '신작 달력', c.length && '스팀 차트'].filter(Boolean).join(' · ')}에 있어요.`, { type: 'list', title: `${q} 찾은 결과`, sub: '순위 자료와 따로 모은 자료', rows, link: c.length ? { t: '스팀 상세 보기', steam: c[0].a } : a.length ? { t: '신작 달력 보기', go: 'calendar' } : { t: '사전 예약 보기', go: 'prereg' } }], { used: [b.length && '사전 예약', a.length && '신작 달력', c.length && '스팀 차트'].filter(Boolean), next: ['이번 달 출시 예정작은?', '사전 예약 중인 게임은?'] });
  }
  const lost = () => out(['차트덱 자료로 답할 수 있는 질문을 알려 주세요.', '- 게임: "도깨비의세계 한국 구글 매출 순위"', '- 차트: "일본 애플 인기 차트"', '- 분석: "이번 주 리포트 보여줘"'], { lost: true, next: ['한국 구글 매출 차트', '이번 주 리포트 보여줘', '요즘 인기 있는 장르는?'] });

  /* ══ 질문 → 답 하나 ══ */
  /* PC · 콘솔만 물었는데 모바일 자료뿐인 것: 있는 곳을 알려 줌 */
  const mobOnly = t => out(['차트덱의 순위, 업데이트, 마케팅 기록은 **모바일 게임** 자료예요.', '- PC: 스팀 차트, 신작 달력, 사전 예약, 뉴스', '- 콘솔: 신작 달력, 사전 예약, 뉴스'], { lost: true, next: plat(t).some(p => p[3] === 'pc') ? ['스팀 매출 순위', 'PC 신작 일정', 'PC 게임 뉴스'] : ['콘솔 신작 일정', '콘솔 게임 뉴스', '스팀 매출 순위'] });
  const un = x => (x || '').replace(new RegExp(SUBG.source, 'gi'), ' ');   // 앞 질문에서 세부 장르만 뺌
  async function themed(t, s, o) {
    const th = theme(t), [c, st] = scope(s), r = await chart(t, { ...s, word: th, P: s.P.soft ? {} : s.P }, o) || out([`차트덱에는 스토어가 정한 장르만 있어서 ${bd(th.t)} 같은 갈래는 나눠 볼 수 없어요. 이름에 그 말이 들어간 게임도 지금 ${at(c, st)} ${s.k ? KD[s.k] + ' ' : ''}TOP100에는 없어요.`], { lost: true, next: ['요즘 인기 있는 장르는?', '한국 구글 롤플레잉 순위', '한국 구글 매출 차트'] });
    if (!r.lost) r.route ||= { kind: 'theme', t, s }; return r;
  }
  const RUN = { mobOnly, theme: themed, steam, prereg, news, events, trend, effect, patch, plan, perf, newTrend, genre, pubs, top10, moves, weekly, chart };
  /* "넥슨이랑 넷마블 비교": 회사마다 따로 답해 이어 붙임 */
  async function each(k, t, s, o) {
    if (!(s.corps?.length > 1) || !/^(chart|patch|trend|news|plan|perf|moves)$/.test(k)) return RUN[k](t, s, o);
    const R = []; for (const corp of s.corps) R.push(await RUN[k](t, { ...s, corp, corps: [] }, o)); R.slice(1).forEach(r => r.box.cards.forEach((c, id) => { if (c.type === 'story') r.text = r.text.replace(`[[${id}]]\n`, ''); }));
    const J = join(R), r = out([], { used: J.used, date: J.date }); r.box.cards = J.cards; r.text = [...J.L, '>> ' + [...new Set(J.N.flat())].slice(0, 3).join(' | ')].join('\n'); return r;
  }
  /* 빼 달라고 한 것: 뺐으면 뺐다고, 뺄 수 없는 자료면 그렇다고 먼저 말함 */
  async function run(k, t, s, o) {
    const no = s.no || [], can = no.filter(x => !x.x && (/^(chart|theme|moves|trend|perf|patch)$/.test(k) || x.c && /^(plan|pubs)$/.test(k))), cant = no.filter(x => !can.includes(x)), r = await each(k, t, { ...s, no: can }, o), say = (L, a, b) => bd(outs(L)) + (tail(outs(L)) ? a : b);
    r.text = [can.length && `${say(can, '을', '를')} 뺀 결과예요.`, cant.length && `${say(cant, '은', '는')} 이 자료에서 뺄 수 없어 전체를 보여드려요.`, r.text].filter(Boolean).join('\n'); return r;
  }
  function pick(t, s) {
    if (SAME.test(t) && !s.nth && !s.top && !RX.steam.test(t)) return 'moves';
    if (RX.steam.test(t)) return 'steam'; if (/바뀐|바뀌|변화가\s?큰/.test(t) && RX.chart.test(t)) return 'moves'; if (RX.prereg.test(t) || RX.server.test(t) && !RX.upd.test(t)) return 'prereg'; if (RX.news.test(t) && !/업계\s?(순위|비중)/.test(t)) return 'news'; if (RX.event.test(t)) return 'events';
    if (s.nat) return 'chart'; if (RX.newg.test(t) && s.top && !RX.will.test(t)) return 'perf';
    const pl = plat(t); if (pl.length && !pl.some(p => p[3] === 'mobile')) return RX.upd.test(t) || RX.mkt.test(t) ? 'mobOnly' : !/순위|차트|랭킹|인기|매출|성과|흥행|성적|잘\s?(된|됐|되|나|팔)/.test(t) && (RX.plan.test(t) || RX.newg.test(t) || /출시|발매|나온|나와|나왔|나오|기대/.test(t)) ? 'plan' : pl.some(p => p[3] === 'pc') ? 'steam' : 'mobOnly';
    if (/신작\s?(동향|추세|추이|트렌드)|신작.{0,10}(몇\s?(개|편)|요일|많이)|(요일).{0,8}출시|출시.{0,8}요일|신작.{0,6}(회사|퍼블리셔)/.test(t)) return 'newTrend';
    if (RX.mkt.test(t)) return 'trend'; if (RX.upd.test(t)) return /콜라보|협업|캐릭터|서버/.test(t) || RX.down.test(t) || s.corp || s.genre || s.no?.length || s.P?.from && !s.P.soft && s.P.days !== 7 ? 'patch' : /효과|영향|오른|올라|상승|순위|성과|매출/.test(t) ? 'effect' : 'patch'; if (/콜라보|협업/.test(t) || RX.day.test(t)) return 'patch'; if (/출시|나온|나와서|신작/.test(t) && /잘\s?(됐|된|되|나가|나갔)|성공|흥행|망한|망했|실패|안착|성과|성적|살아남/.test(t) && !/예정|나올|앞으로|다음/.test(t)) return 'perf'; if (RX.plan.test(t) && !/리포트|보고서|브리핑/.test(t)) return 'plan'; if (RX.newg.test(t)) return RX.will.test(t) && !/성과|흥행|성적/.test(t) || s.P?.ahead ? 'plan' : RX.perf.test(t) || RX.move.test(t) || /성공|실패|순위|매출/.test(t) ? 'perf' : /일정|목록|달력|뭐|어떤|있|오늘|이번\s?주|다음/.test(t) ? 'plan' : 'perf';
    if (RX.genre.test(t)) return s.top || s.genre && /상위|순위|차트|게임|1위|잘나가/.test(t) && !/비중|점유|비율/.test(t) ? 'chart' : 'genre'; if (RX.pub.test(t) || s.corp && /비중|점유/.test(t)) return 'pubs'; if (RX.top.test(t) && (RX.why.test(t) || /상위권/.test(t))) return 'top10'; if (RX.move.test(t) || RX.enter.test(t)) return 'moves'; if (/(글로벌|월간|주간|전체)\s?순위/.test(t)) return 'chart'; if (RX.report.test(t) && !(s.k && RX.chart.test(t))) return 'weekly';
    if (s.genre && !RX.chart.test(t) && !s.k && /어때|비중|요즘|추세|동향/.test(t)) return 'genre'; if (s.genre || s.corp || s.k || s.top || s.nth || s.date || RX.board.test(t) || RX.chart.test(t) || RX.hit.test(t) || RX.pick.test(t) || (s.cs.length || s.st || s.abroad || pl.length) && !rest(t).length) return 'chart'; if (RX.why.test(t)) return 'weekly'; return '';
  }
  /* 앞 질문에서 나라 · 마켓 · 지표만 바꿔 이어 묻기: "일본은?", "애플은?", "업데이트는?" */
  const same = (x, y) => !!x && !!y && Deck.corp(x).source === Deck.corp(y).source, merge = (a, b, ng = b.no?.some(x => x.g && x.g === a.genre), nc = b.no?.some(x => same(x.c, a.corp))) => ({ ...b, no: b.no?.length ? b.also ? [...(a.no || []), ...b.no] : b.no : b.corp || b.genre ? [] : a.no || [], cs: b.abroad ? b.cs : b.cs.length ? b.cs : a.cs, st: b.st || a.st, k: b.k || a.k, date: b.date || (b.P.from ? '' : a.date), P: b.P.from ? b.P : b.date ? {} : a.P, genre: b.genre || (b.corp || ng ? '' : a.genre), corp: b.corp || (b.genre || nc ? '' : a.corp), corps: b.corp ? b.corps : b.genre || nc ? [] : a.corps, top: b.top || a.top, own: b.top ? b.own || !b.genre && !b.corp && !!(a.genre || a.corp || a.no?.length) : !!(b.genre || b.corp || b.no?.length) || a.own, nth: b.nth || a.nth, part: b.part || a.part, abroad: b.abroad || !b.cs.length && a.abroad, any: a.any || b.any });
  /* 앞 답에 장르 · 회사 · TOPn 만 얹는 짧은 말("넥슨은?") · 앞 답의 보는 방향을 바꾸는 말("내린 건?" "실패한 건?") */
  const LONE = { chart: ['genre', 'corp', 'top'], patch: ['genre', 'corp'], trend: ['genre', 'corp'], moves: ['genre', 'corp', 'top'], genre: ['genre'], pubs: ['corp'], perf: ['corp', 'top'], plan: ['corp'], news: ['corp'] };
  const TUNE = { trend: /제일|가장|많이|줄[인어였이]|늘[린어렸리]|멈[춘췄]|중단|끊|시작[한했]|위닝|오래|장기/, perf: /실패|망|이탈|성공|안착/, patch: /대형|대규모|떨어|내린|오른|콜라보|협업|캐릭터|서버/, moves: /떨어|내린|하락|오른|상승|새로|들어온|신규/, newTrend: /요일|회사|퍼블리셔/ };
  /* "전체에서는?" "다른 회사는?" "장르 상관없이": 앞에서 좁힌 회사 · 장르 · TOPn 을 풂 */
  const WIDE = /(시장\s?)?(전체|전부|모든|모두)(\s?(회사|퍼블리셔|게임사|장르|게임|시장))?|(장르|회사|퍼블리셔|게임사)\s?(구분|상관)\s?없이?|(다른|딴)\s?(회사|퍼블리셔|게임사|장르|게임)들?/;
  function follow(t, s, p) {
    if (!p) return null; const bare = !rest(t).length; if (p.kind === 'steam' && bare && !s.cs.length && !s.st && /찜|동접|접속|매출|인기|신작|새로/.test(t) && !/장르|성과|흥행|동향|분석|리포트|시장/.test(t)) return { kind: 'steam', t: '스팀 ' + t, s }; const go = /^(그럼|그러면|그리고)/.test(t), full = !go && (s.cs.length && s.st && s.k || (s.cs.length || s.st || s.k) && RX.board.test(t) || (s.genre || s.corp || s.top) && !(words(t).length < 3 && !RX.chart.test(t) && !want(t) && LONE[p.kind]?.some(x => s[x]))), ref = /(^|\s)(그|이|저|해당|방금)\s?(게임|겜)|(^|\s)(얘|걔|쟤|얘네|걔네|그거|이거|그건|이건)/.test(t), w = want(t);
    if (!p.g && !full && WIDE.test(t) && !s.corp && !s.genre && !s.top && (p.s?.corp || p.s?.genre || p.s?.top || p.s?.part || p.s?.nth || p.s?.no?.length || theme(p.t || ''))) {
      const m = t.match(WIDE)[0], q = t.replace(m, ' '), k = pick(q, slots(q)), to = !/^(chart|theme)$/.test(p.kind) || !/^(다른|딴|모든|전체)/.test(m) ? '' : /장르/.test(m) ? 'genre' : /회사|퍼블리셔|게임사/.test(m) ? 'pubs' : '';
      p = { ...p, t: un(p.t), kind: p.kind === 'theme' ? 'chart' : p.kind, s: { ...p.s, corp: '', corps: [], genre: '', top: 0, nth: 0, part: null, no: [] } }; if (!rest(q).length && (!k || k === p.kind) && !TUNE[p.kind]?.test(q)) return { kind: to || p.kind, t: p.t, s: merge(p.s, s) };
    }
    if (p.g && !RX.steam.test(t) && (ref || NEAR.test(t) && !RX.newg.test(t) && !RX.plan.test(t) || bare && !MANY.test(t) && !full && (w || s.any || RX.chart.test(t) || LONG.test(t)))) { const G = p.g.map(Deck.of).filter(Boolean); return G.length ? { G, s: { ...merge(p.s, s), ...(w && !s.k && !RX.chart.test(t) && { k: '' }) }, w: w || (RX.chart.test(t) || s.k || p.w === 'news' && (s.cs.length || s.st) ? '' : p.w) } : null; }
    const pf = plat(t), cut = x => PLAT.reduce((a, q) => a.replace(new RegExp(q[0].source, 'gi'), ' '), x); if (pf.length && bare && /^(plan|prereg|news)$/.test(p.kind) && !pick(cut(t), s)) return { kind: p.kind, t: `${cut(p.t)} ${pf.map(q => t.match(q[0])[0]).join(' ')}`, s: merge(p.s, s) };
    /* "광고 줄인 게임은?" 다음의 "방치형은?": 묻던 것은 그대로 두고 갈래만 바꿈 */
    const th = !p.g && bare && !full && !s.genre && !s.corp && /^(trend|patch|theme)$/.test(p.kind) && theme(t), T1 = /^(trend|patch|theme)$/.test(p.kind) && (s.corp || s.genre) ? un(p.t) : p.t; if (th) { const q = t.replace(th.t, ' '); if (!pick(q, slots(q))) return { kind: p.kind, t: `${th.t} ${un(p.t)}`, s: merge({ ...p.s, genre: '' }, s) }; }
    const k = pick(t, s); if (!p.g && bare && !full && TUNE[p.kind]?.test(t) && (!k || k === p.kind)) return { kind: p.kind, t: k ? t : `${T1} ${t}`, s: merge(p.s, s) };
    /* "넥슨 업데이트" 다음의 "광고는?": 회사 · 장르는 그대로 두고 주제만 바꿈 */
    const c0 = /^(chart|patch|trend|moves|news|plan|perf|pubs)$/.test(k) && p.s?.corp, g0 = /^(chart|patch|trend|moves|genre)$/.test(k) && p.s?.genre, t0 = !c0 && !g0 && /^(patch|trend)$/.test(k) && !theme(t) && theme(p.t || ''); if (!p.g && bare && k !== p.kind && !s.corp && !s.genre && words(t).length < 3 && (c0 || g0 || t0)) return { kind: k, t: t0 ? `${t0.t} ${t}` : t, s: { ...s, ...(c0 && { corp: c0, corps: p.s.corps }), ...(g0 && { genre: g0 }) } };
    const only = !pick(t.replace(/(top|상위)\s?\d+/gi, ' '), { ...s, cs: [], st: '', k: '', genre: '', corp: '', top: 0, nth: 0, date: '', P: {} }); return !p.g && p.kind && bare && s.any && only && !full ? { kind: p.kind === 'theme' && (s.corp || s.genre) ? 'chart' : p.kind, t: T1, s: merge(p.s, s) } : null;
  }
  const NEAR = /비슷한\s?(순위|게임)|(주변|근처|앞뒤|위아래)\s?(순위|게임)|바로\s?(위|아래)|경쟁\s?(작|게임)|라이벌/, VS = /비교|\bvs\b|중에|(랑|이랑|하고|와|과)(\s|$)/i;
  async function route(t, o) {
    const all = async () => { o.step('전체 기간에서 찾는 중'); await Deck.loadFull(); };
    if (o.hint) { let G = Deck.of(o.hint.id); if (!G) { await all(); G = Deck.of(o.hint.id); } if (G) return game([G], slots(o.hint.t), o.hint.t, o, want(o.hint.t)); }
    const help = HELP.find(([r]) => r.test(t)); if (help) return out([help[1]]);
    /* "인기 1위 게임은 매출 몇 위": 그 자리의 게임을 찾아 답함 */
    const who = t.match(/(매출|인기)\s?(\d{1,3})\s?(위|등).*(매출|인기).*(몇|순위|어때)/); if (who && who[1] !== who[4]) { const s = slots(t), [c, st] = scope(s), X = await Deck.chart(c, st, who[1] === '매출' ? 'sales' : 'popular'), r = X.rows.find(r => r.rank === +who[2]), G = r && Deck.of(`${st}:${r.pkg}`); if (G) return one(G, { ...s, cs: [c], st, k: '', top: 0, nth: 0 }, o); }
    const far = t.match(/(한국|미국|일본|대만|중국)\D{0,14}(\d{1,3})\s?(위|등)\D*(한국|미국|일본|대만|중국)\D*(몇|순위|어때)/); if (far && far[1] !== far[4]) { const s = slots(t), cs = [far[1], far[4]].map(n => Object.keys(CN).find(c => CN[c] === n)), [c, st] = scope({ ...s, cs }), k = s.k || 'sales', X = await Deck.chart(c, st, k), x = X.rows.find(r => r.rank === +far[2]), G = x && Deck.of(`${st}:${x.pkg}`); if (G) { const r = await across(G, { ...s, cs, k, top: 0, nth: 0 }, o); r.text = `${md(X.date)} ${at(c, st)} ${KD[k]} ${far[2]}위는 ${bb(short(x.name))}.\n` + r.text; return r; } }
    const c0 = Object.keys(RX.c).find(c => RX.c[c].test(t)), s0 = slots(t).st, at0 = { c: c0, st: s0 === 'both' ? '' : s0 };
    /* "도깨비의세계 빼고 매출 순위": 그 게임만 뺌 */
    const X = OUT.exec(t), A = X ? t.slice(0, X.index).replace(TIE, '') : '', g0 = A ? Deck.spot(t.slice(0, X.index), at0) : [], drop = g0.length && words(g0.rest.replace(TIE, '')).at(-1) !== words(A).at(-1) ? g0.map(g => ({ n: nick(g), pk: g.ents.map(e => e.pkg) })) : [], own = drop.length > 0 && X.index < t.search(TOPN); if (drop.length) t = `${g0.rest} ${t.slice(X.index + X[0].length)}`;
    let G = Deck.spot(t, at0);
    /* "템빨이랑 비교해줘": 앞에서 묻던 게임과 나란히 */
    const was = G.length === 1 && o.prev?.g?.length === 1 && /비교|\bvs\b/i.test(t) && Deck.of(o.prev.g[0]), pair = !!was && was.id !== G[0].id; if (pair) G = Object.assign([was, ...G], { rest: G.rest, alt: G.alt });
    if (G.length) {
      let r0 = G.rest, miss = ''; const s = pair ? merge(o.prev.s, slots(r0)) : slots(r0); if (RX.steam.test(r0)) return steam(t, s, o); if (NEAR.test(r0)) return near(G[0], s, o);
      const w = rest(r0); if (w.length && VS.test(t)) { await all(); const M = Deck.spot(r0, { all: true, ...at0 }).filter(g => !G.some(x => x.id === g.id)); if (M.length) G = Object.assign([...G, ...M].slice(0, 5), { alt: G.alt }); else miss = w.map(x => x.replace(JO, '')).join(' '); }
      const r = await game(G, s, r0, o, want(r0)); if (miss) r.text = `${bd(miss)} 게임은 차트덱 기록에서 찾지 못했어요.\n` + r.text; return r;
    }
    const s = slots(t); if (s.no.length) t = less(t).t; if (drop.length) { s.no = [...s.no, ...drop]; s.any = true; s.own ||= own; } if (RX.thx.test(t)) return out([o.who?.thx || '도움이 됐다니 기뻐요!']); if (RX.hi.test(t) && !s.any) return out(['안녕하세요! 차트덱 자료로 답하는 **차트덱 AI**예요.', '- 순위: 나라, 게임, 마켓을 함께 물으면 딱 그 순위를 보여드려요', '- 차트: 순위표를 그대로 보여드려요', '- 분석: 시장 분석 메뉴와 주간 리포트 내용을 보여드려요', '- 소식: 신작 일정, 사전 예약, 뉴스, 행사'], { next: ['한국 구글 매출 차트', '이번 주 리포트 보여줘', '이번 달 신작 성과는?'] });
    const no = NONE.find(([r]) => r.test(t)); if (no) return out([`${bd(no[1])}${tail(no[1]) ? '은' : '는'} 차트덱에 없는 자료예요.`, '차트덱에는 순위, 업데이트, 마케팅 소재, 신작 일정, 뉴스가 있어요.'], { lost: true, next: ['한국 구글 매출 차트', '이번 주 마케팅 동향은?', '이번 주 리포트 보여줘'] });
    if (RX.shop.test(t)) return out(['차트덱은 **구글 플레이와 앱스토어** 순위만 모으고 있어요.'], { lost: true, next: ['한국 구글 매출 차트', '한국 애플 매출 차트'] });
    /* "한국 일본 둘 다 상위권인 게임": 순위표를 서로 맞춰 고르는 건 가공이라 하지 않음 */
    if (/(둘|두\s?나라|양쪽|양국)\s?(다|모두|에서|에)\s(\S{1,4}\s)?(상위|있|높|든|들어|순위권|잘)|에만\s?(있|나온|올라)|있(는데|고|지만).{0,14}없|없(는데|고|지만).{0,14}있|겹치는|공통/.test(t) && (s.cs.length || s.st || /인기.*매출|매출.*인기/.test(t)) && !want(t)) { const r = await run('chart', t, { ...s, ...(s.cs.length === 1 && s.st !== 'both' && { cs: [], abroad: true }) }, o); r.text = '순위표를 서로 맞춰 게임을 골라 드리지는 않아요. 나란히 보여드려요.\n' + r.text; return r; }
    const f = follow(t, s, o.prev); if (f?.G) return NEAR.test(t) ? near(f.G[0], f.s, o) : game(f.G, f.s, t, o, f.w); if (f) { const r = await run(f.kind, f.t, f.s, o); r.route ||= { kind: f.kind, t: f.t, s: f.s }; return r; }
    const w = rest(t), v = RX.pos.find(([r]) => r.test(t)), k = v ? 'position' : pick(t, s), first = !!w.length && t.startsWith(w[0]);
    /* 모르는 낱말이 이름 자리에 있으면 전체 기간 · 신작 일정 · 스팀에서 찾음 */
    if (w.length && !v && !/news|events|steam|prereg/.test(k) && (!k || first || words(t).length <= 4)) { const r = await unknown(t, s, o, w); if (!r.lost || !k || first) return r; }
    if (!s.genre && !s.no.some(x => x.x) && theme(t) && /^(chart|genre|moves|perf|weekly|)$/.test(k)) return themed(t, s, o);
    if (!k && (RX.rate.test(t) || RX.inst.test(t))) { const n = RX.rate.test(t) ? '평점' : '누적 설치', X = await Deck.chart('kr', 'gp', 'sales'); return out([`${jb(n, '은', '는')} 게임마다 모으고 있어요. 게임 이름과 함께 물어보세요.`], { lost: true, next: X.rows.slice(0, 3).map(r => `${cut(short(r.name), 20)} ${n}`) }); }
    if (!k) return lost(); const r = v ? await position(t, s, o, v[1]) : await run(k, t, s, o); if (r.lost) return r; const nd = /^(patch|effect|trend)$/.test(k) && /(업데이트|패치|광고|마케팅|소재)\S{0,2}\s?(안\s?(하|한|했)|없이|없는|없던|못\s?한|하지\s?않)/.exec(t); if (nd) r.text = `${jb(nd[1], '을', '를')} 하지 않은 게임은 따로 모으지 않아서, ${k === 'trend' ? '마케팅 동향' : '업데이트한 게임'}을 보여드려요.\n` + r.text; if (RX.fore.test(t)) r.text = '앞일은 차트덱 자료로 알 수 없어요. 지금까지의 기록을 보여드려요.\n' + r.text; else if (RX.pick.test(t)) r.text = '추천은 하지 않고, 순위를 그대로 보여드려요.\n' + r.text; r.route ||= v ? undefined : { kind: k, t, s }; return r;
  }
  async function answer(q, { prev, hint, signal, step, who } = {}) {
    await Deck.load(); const halt = () => { if (signal?.aborted) throw Object.assign(new Error('멈춤'), { code: 'cancelled' }); }, r = await route(tidy(q), { prev, hint, who, step: x => { halt(); step?.(x); } }); halt(); return r;
  }
  return { answer, slots, rest, tidy, pick: q => { const t = tidy(q), G = Deck.spot(t), s = slots(G.length ? G.rest : t); return { G: G.map(g => g.name), k: G.length ? want(G.rest) || 'game' : pick(t, s), s, rest: rest(t) }; } };
})();
