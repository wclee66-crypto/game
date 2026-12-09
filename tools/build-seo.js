/* 새록 — 검색용 페이지 만들기
 *
 * 앱 자체는 화면 하나짜리라 검색에 거의 걸리지 않습니다.
 * 그래서 게임마다 '글이 있는 페이지'를 따로 만들어 둡니다.
 * 내용은 게임 파일에서 그대로 읽어 오므로, 게임이 늘면 페이지도 저절로 늘어납니다.
 *
 *   node tools/build-seo.js
 *
 * 만들어지는 것 (모두 지웠다가 다시 만듭니다)
 *   /sudoku/index.html …      게임마다 한 장 (한국어)
 *   /en/sudoku/index.html …   영어
 *   /print/index.html         종이 문제지 안내 — 검색에서 가장 값어치 있는 자리
 *   /sitemap.xml  /robots.txt
 */
var fs = require('fs');
var path = require('path');

var ROOT = path.join(__dirname, '..');
var SITE = process.env.SAEROK_SITE || 'https://playsaerok.com';

/* ================= 게임 파일 읽어 오기 ================= */

/** 게임 파일들은 브라우저에서 도는 것이라, 없는 것을 흉내 내 준다 */
function loadGames(lang) {
  var w = {};
  w.window = w;
  w.navigator = { language: lang };
  w.location = { search: '', hash: '', href: '', pathname: '/' };
  w.document = {
    documentElement: { setAttribute: function () {}, dataset: {} },
    getElementById: function () { return null; },
    querySelector: function () { return null; },
    querySelectorAll: function () { return []; },
    createElement: function () { return { style: {}, classList: { add: function () {} } }; },
    addEventListener: function () {}
  };
  w.addEventListener = function () {};
  w.setTimeout = function () {}; w.clearTimeout = function () {};
  w.setInterval = function () {}; w.clearInterval = function () {};
  w.requestAnimationFrame = function () {};
  w.localStorage = { getItem: function () { return null; }, setItem: function () {}, removeItem: function () {} };
  w.matchMedia = function () { return { matches: false, addEventListener: function () {}, addListener: function () {} }; };
  w.fetch = function () { return { then: function () { return this; }, catch: function () { return this; } }; };
  w.Store = {
    settings: function () { return { lang: lang, fontScale: 'md', sound: true }; },
    setSetting: function () {}, dayKey: function () { return '2026-01-01'; },
    getSession: function () { return null; }, saveSession: function () {}, clearSession: function () {},
    addRecord: function () {}, bestEver: function () { return null; }, dayBest: function () { return {}; },
    getWrong: function () { return []; }, labelOf: function () { return { text: '', month: 1, date: 1 }; }
  };
  w.UI = {
    esc: function (s) { return String(s); }, h: function () { return w.document.createElement(); },
    toast: function () {}, modal: function () { return { card: w.document, close: function () {} }; },
    confirm: function () {}, beep: function () {}, comma: function (n) { return n; },
    fmtTime: function () { return ''; }, resultModal: function () {}, barChart: function () { return ''; }
  };
  w.App = { go: function () {}, showRules: function () {}, gameSwitcher: function () {}, version: function () { return ''; } };
  w.Print = { dialog: function () {}, coloringNow: function () {}, mixedDialog: function () {} };
  w.Suggest = { open: function () {} };

  function run(rel) {
    var code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    /* with(w) 로 감싸 브라우저의 window 처럼 보이게 한다 */
    var fn = new Function('window', 'with (window) { ' + code + '\n }');
    fn(w);
  }

  run('js/i18n.js');
  run('js/lang/en.js');
  run('js/lang/ja.js');
  w.I18N.set(lang);
  run('js/data/quiz-data.js');
  run('js/data/quiz-data-en.js');
  run('js/data/words.js');
  run('js/data/words-en.js');
  run('js/data/order-words.js');
  run('js/data/order-words-en.js');
  run('js/data/pictures.js');
  run('js/data/listen-data.js');

  ['sudoku', 'wordsearch', 'math', 'wordorder', 'quiz', 'coloring', 'spot', 'maze', 'mathcross', 'copyfig', 'dot2dot', 'shapecount', 'clock', 'listen', 'numsearch', 'shadow', 'numpair', 'numrule', 'numpath', 'cardmatch', 'nonogram', 'queens', 'altlink', 'changedpicplay', 'visualmemory'].forEach(function (id) {
    run('js/games/' + id + '.js');
  });

  var out = [];
  Object.keys(w.Games).forEach(function (id) {
    var G = w.Games[id];
    if (G.langs && G.langs.indexOf(lang) < 0) return;       /* 그 말로 못 하는 게임은 뺀다 */
    out.push({
      id: id, name: G.name, tagline: G.tagline || '',
      rules: G.rules, levels: G.levels, order: G.levelOrder || [],
      canPrint: !!G.makeForPrint,
      modes: G.modes || null,
      langs: G.langs || null                                  /* 어느 말에서 되는 게임인가 */
    });
  });
  return { games: out, T: w.I18N.t };
}

/* ================= 글 ================= */

var COPY = {
  ko: {
    brand: '새록',
    siteName: '새록 · 두뇌 훈련',
    home: '홈으로',
    play: '지금 해 보기',
    printPage: '문제지 인쇄하기',
    otherGames: '다른 게임',
    levels: '난이도 5단계',
    scoring: '점수 규칙',
    free: '모두 무료입니다. 회원가입도 필요 없습니다.',
    /* 게임 페이지마다 검색 결과에 나오는 제목·설명·첫 문단을 다르게 한다 (2026-11-21).
     * 예전에는 모든 게임이 같은 소개글로 시작해, 구글이 페이지를 서로 같은 것으로 보았다. */
    gameTitle: function (g) { return g.name + (g.canPrint ? ' 무료 인쇄 문제지 · 어르신 두뇌 훈련 · ' : ' · ') + '새록'; },
    gameDesc: function (g) {
      return g.name + ' 무료 인쇄 문제지 — ' + sent(g.tagline) + ' 어르신 두뇌 훈련, 난이도 5단계, ' +
        (g.canPrint ? '가입 없이 PDF로 받아 바로 출력하실 수 있습니다.' : '가입 없이 바로 시작하실 수 있습니다.');
    },
    gameIntro: function (g) {
      return '「' + g.name + '」 — ' + sent(g.tagline) + ' 난이도가 5단계라 처음 하시는 어르신부터 익숙하신 분까지 맞춰 하실 수 있습니다. ' +
        (g.canPrint ? '문제지를 A4 용지에 무료로 인쇄하거나 PDF로 내려받아 종이로도 푸실 수 있습니다.' : '가입 없이 휴대폰과 컴퓨터에서 바로 하실 수 있습니다.');
    },
    intro: '새록은 그림 기억하기와 숫자 계산을 무료로 즐기는 ' +
           '두뇌 훈련 놀이터입니다. 컴퓨터·태블릿·휴대폰 어디서나 열리고, ' +
           '화면이 불편하시면 문제를 인쇄하여 사용하실 수도 있습니다.',
    printTitle: '어르신 두뇌 훈련 문제지',
    printLead: '어르신이 집이나 센터에서 풀 수 있는 ' +
               '스도쿠·낱말찾기·숫자 계산·단어 순서·색칠 공부·틀린그림찾기 게임을 ' +
               'A4 용지에 몇 장이든 무료로 인쇄하실 수 있습니다.',
    printWho: '요양보호사·사회복지사·주간보호센터·노인복지관에서 그대로 쓰실 수 있습니다. ' +
              '누를 때마다 새 문제가 만들어지므로 같은 문제지를 다시 쓸 일이 없습니다.',
    printHow: '인쇄 방법',
    printSteps: [
      '홈 화면 아래쪽의 「문제 인쇄」을 누릅니다.',
      '어떤 게임을, 몇 단계로, 몇 장 인쇄할지 고릅니다.',
      '「만들기」를 누르면 인쇄 창이 열립니다.',
      '종이에 찍지 않고 파일로 두시려면, 인쇄 창의 프린터를 「Microsoft Print to PDF」나 「PDF로 저장」으로 바꾸세요.'
    ],
    printNote: '문제지에는 시간·점수 같은 화면용 정보가 인쇄되지 않습니다. 정답지도 함께 인쇄하실 수 있습니다.',
    printList: '인쇄 가능 문제지',
    pdfTitle: '문제지 내려받기 (PDF)',
    pdfLead: '아래에서 바로 내려받아 인쇄하실 수 있습니다. ' +
             '한 파일에 문제지 네 장과 정답지가 함께 들어 있습니다.',
    pdfFresh: '내려받는 파일은 미리 만들어 둔 것이라 늘 같은 문제입니다. ' +
              '누를 때마다 새 문제를 받으시려면 홈에서 「문제 인쇄」를 쓰십시오.',
    pdfEach: '내려받기',
    langNote: 'English',
    aboutTitle: '이 사이트는',
    story: '제가 치매를 앓으시는 어머니를 위해 인터넷에서 문제를 검색하다가 찾기가 너무 힘들어 ' +
           '직접 만들어 쓰던 것입니다. 다른 분들에게도 도움이 되면 좋겠다는 생각에 올려 봅니다.',
    shotCap: '실제로 인쇄되는 문제지입니다. 누를 때마다 새 문제가 만들어집니다.',
    shotList: '문제지 미리 보기',
    /* 일반인용 두뇌 게임 안내 (/brain-games/) — 치매·어르신 이야기는 하지 않는다 */
    brainLink: '무료 두뇌 게임',
    brainTitle: '무료 두뇌 게임 — 매일 10분 두뇌 퍼즐',
    brainLead: '스도쿠·네모로직·퀸 놓기·짝 맞추기·계산 퍼즐·미로 등 {n}가지 두뇌 게임을 무료로 즐기세요. ' +
               '가입도 설치도 없이 휴대폰과 컴퓨터에서 바로 열립니다.',
    brainPlay: '두뇌 게임 시작하기',
    brainDailyH: '날마다 바뀌는 오늘의 도전',
    brainDaily: '매일 세 가지 게임이 「오늘의 도전」으로 나옵니다. 같은 날에는 누구에게나 같은 셋이라 ' +
                '가족·친구와 점수를 견주어 보기 좋습니다. 하루 10분이면 충분합니다.',
    brainListH: '어떤 게임이 있나요',
    brainWhyH: '이렇게 즐기세요',
    brainWhy: [
      '난이도는 다섯 단계입니다. 편한 단계에서 시작해 한 단계씩 올려 보세요.',
      '날짜별 점수가 이 기기에 저절로 기록되어, 내가 얼마나 꾸준히 했는지 그래프로 볼 수 있습니다.',
      '틀려도 점수가 깎이지 않습니다. 시간이 남으면 보너스가 붙을 뿐입니다.',
      '문제는 매번 새로 만들어집니다. 같은 문제를 두 번 풀 일이 없습니다.'
    ],
    faqH: '자주 묻는 질문',
    faq: [
      ['정말 무료인가요?', '네. 모든 게임이 무료이고, 앞으로도 무료입니다.'],
      ['가입해야 하나요?', '아니요. 주소를 열면 바로 시작됩니다. 점수는 이 기기에만 저장됩니다.'],
      ['휴대폰에서도 되나요?', '네. 휴대폰·태블릿·컴퓨터 어디서나 됩니다. 홈 화면에 앱처럼 설치하면 인터넷 없이도 열립니다.'],
      ['어르신용 쉬운 게임도 있나요?', '네. 첫 화면에서 「인지 훈련」을 고르시면 큰 글씨와 쉬운 단계, 무료 인쇄 문제지가 있습니다.']
    ],
    /* 묶음 문제지 (2026-11-13) */
    packsTitle: '묶음 문제지 (PDF)',
    packsLead: '여러 게임을 한 파일에 모았습니다. 정답은 모두 맨 뒤에 있습니다.',
    packs: {
      xmas: ['크리스마스·겨울 활동지', '크리스마스·겨울 낱말찾기, 트리·선물 상자·눈사람·리스·종 색칠, 미로, 스도쿠'],
      d30e: ['30일 두뇌 훈련 문제지 (쉬움)', '하루 한 장씩 30일 · 맨 앞에 30칸 체크표'],
      d30n: ['30일 두뇌 훈련 문제지 (보통)', '하루 한 장씩 30일 · 맨 앞에 30칸 체크표']
    },
    xmasTitle: '크리스마스·겨울 어르신 활동지 — 무료 인쇄 PDF',
    xmasLead: '크리스마스와 겨울을 주제로 한 낱말찾기, 크리스마스트리·선물 상자·눈사람·리스·종 색칠 공부, 미로와 스도쿠를 ' +
              '한 파일에 모았습니다. 요양원·주간보호센터의 연말 활동이나 가족과 함께하는 시간에 그대로 쓰실 수 있습니다.',
    d30Title: '30일 두뇌 훈련 문제지 — 하루 한 장, 무료 인쇄 PDF',
    d30Lead: '하루에 한 장씩 30일 동안 풀 수 있도록 스도쿠·숫자 계산·미로·낱말찾기·색칠 공부 등 여러 게임을 골고루 섞었습니다. ' +
             '맨 앞 장의 30칸 체크표에 다 푼 날을 표시하면 꾸준함이 눈에 보입니다.',
    packWhoH: '이렇게 쓰세요',
    packWho: [
      '파일을 내려받아 그대로 인쇄하시면 됩니다. 회원가입이나 이메일이 필요 없습니다.',
      '정답은 맨 뒤에 모아 두었습니다. 문제지만 나눠 드리고 정답은 따로 두실 수 있습니다.',
      '같은 문제가 싫으시면 홈의 「문제 인쇄」에서 누를 때마다 새 문제를 만드실 수 있습니다.'
    ],
    packDl: 'PDF 내려받기'
  },
  en: {
    brand: 'Saerok',
    siteName: 'Saerok · Brain Training',
    home: 'Home',
    play: 'Play online — no app to install',
    printPage: 'Free printable worksheets',
    otherGames: 'Other games',
    levels: 'Five levels',
    scoring: 'Scoring',
    free: 'Everything is free. No sign-up.',
    gameTitle: function (g) { return g.name + (g.canPrint ? ' — Free Printable Puzzle for Seniors | Saerok' : ' | Saerok'); },
    gameDesc: function (g) {
      return g.name + ' — free printable puzzle for seniors. ' + sent(g.tagline) + ' Five levels, no sign-up' +
        (g.canPrint ? ', download the PDF or print an A4 sheet.' : '.');
    },
    gameIntro: function (g) {
      return g.name + ' — ' + sent(g.tagline) + ' It has five levels, from a gentle first step to a real challenge. ' +
        (g.canPrint ? 'Print the worksheet on A4 paper for free, or download it as a PDF.' : 'Play free in your browser, no sign-up.');
    },
    intro: 'Saerok is a brain-training playground where games that help with early dementia and ' +
           'mild cognitive decline are free to play. It works on a computer, a tablet or a phone, ' +
           'and if the screen is hard to use you can print the puzzles instead.',
    printTitle: 'Free printable brain puzzles for seniors',
    printLead: 'Print as many A4 worksheets as you like — sudoku, word search, mental math, word order, ' +
               'colour by number and spot the difference. No sign-up, no cost.',
    printWho: 'Made for carers, care homes, day centres and families. Every sheet is generated fresh, ' +
              'so you never hand out the same worksheet twice.',
    printHow: 'How to print',
    printSteps: [
      'Open the home screen and tap “Print puzzles” near the bottom.',
      'Choose which game, which level and how many sheets.',
      'Tap “Make it” and the print window opens.',
      'To save a file instead of printing, set the printer to “Microsoft Print to PDF” or “Save as PDF”.'
    ],
    printNote: 'Times and scores are never printed on a worksheet. Answer sheets are optional.',
    printList: 'What you can print',
    pdfTitle: 'Download the worksheets (PDF)',
    pdfLead: 'Download and print straight away — no sign-up, no email. ' +
             'Each file holds four worksheets and the answer sheets.',
    pdfFresh: 'These files are prepared in advance, so they always hold the same puzzles. ' +
              'For a fresh set every time, use “Print puzzles” on the site itself.',
    pdfEach: 'Download',
    langNote: 'Korean',
    aboutTitle: 'About this site',
    story: 'I went looking online for puzzles for my mother, who lives with dementia, and found it ' +
           'far too hard to find good ones — so I made these for her. I am putting them here in the ' +
           'hope that they help someone else too.',
    shotCap: 'A real worksheet. Every sheet is generated fresh when you print.',
    shotList: 'Worksheet preview',
    brainLink: 'Free brain games',
    brainTitle: 'Free Brain Games Online — Daily Puzzles',
    brainLead: 'Play {n} free brain games — Sudoku, Nonogram, Queens, Memory Match, Math Crossword, mazes and more. ' +
               'No sign-up, no download: it opens right away on your phone or computer.',
    brainPlay: 'Play brain games now',
    brainDailyH: 'A new Daily Challenge every day',
    brainDaily: 'Every day three games are picked as the Daily Challenge. Everyone gets the same three on the same day, ' +
                'so it is easy to compare scores with family and friends. Ten minutes a day is plenty.',
    brainListH: 'The games',
    brainWhyH: 'How it works',
    brainWhy: [
      'Each game has five levels. Start where it feels comfortable and move up one step at a time.',
      'Your daily scores are saved on your device automatically, so you can see your streak on a chart.',
      'Mistakes never cost points. Finishing with time to spare simply earns a bonus.',
      'Every puzzle is generated fresh, so you never solve the same one twice.'
    ],
    faqH: 'Frequently asked questions',
    faq: [
      ['Is it really free?', 'Yes. Every game is free, and will stay free.'],
      ['Do I need an account?', 'No. Open the page and start playing. Your scores are stored only on your device.'],
      ['Does it work on a phone?', 'Yes — on phones, tablets and computers. Add it to your home screen and it even works offline.'],
      ['Are there easier games for seniors?', 'Yes. Choose “Senior Brain Training” on the first screen for large print, gentle levels and free printable worksheets.']
    ],
    packsTitle: 'Activity packs (PDF)',
    packsLead: 'Several puzzles gathered in one file. All the answers are at the back.',
    packs: {
      xmas: ['Christmas & Winter Activity Pack', 'Christmas and winter word searches, five colour-by-number designs, a maze and sudoku'],
      d30e: ['30-Day Brain Activity Pack (Easy)', 'One page a day for 30 days · a 30-day tick chart at the front'],
      d30n: ['30-Day Brain Activity Pack (Medium)', 'One page a day for 30 days · a 30-day tick chart at the front']
    },
    xmasTitle: 'Free Printable Christmas Activities for Seniors (PDF)',
    xmasLead: 'Christmas and winter word searches, five colour-by-number designs (tree, gift box, snowman, wreath and bells), plus a maze and sudoku — ' +
              'all in one free PDF. Ready to print for care homes, day centres, memory care or a family afternoon.',
    d30Title: '30-Day Brain Activity Pack — One Printable Page a Day (Free PDF)',
    d30Lead: 'Thirty days of puzzles, one page a day: sudoku, mental math, mazes, word search, colour by number and more, mixed so every day is different. ' +
             'Tick off each day on the chart at the front and watch the habit grow.',
    packWhoH: 'How to use it',
    packWho: [
      'Download the file and print. No sign-up, no email.',
      'All the answers are at the back, so you can hand out the puzzles and keep the answers.',
      'Want new puzzles? Use “Print puzzles” on the site to make a fresh set every time.'
    ],
    packDl: 'Download PDF'
  },
  ja: {
    brand: 'サエロク',
    siteName: 'サエロク · 脳トレ',
    home: 'ホーム',
    play: 'いますぐ遊ぶ — インストール不要',
    printPage: '無料プリント',
    otherGames: 'ほかのゲーム',
    levels: 'レベルは 5 段階',
    scoring: '点数のルール',
    free: 'すべて無料です。登録もいりません。',
    gameTitle: function (g) { return g.name + (g.canPrint ? ' 無料プリント｜高齢者の脳トレ｜サエロク' : '｜サエロク'); },
    gameDesc: function (g) {
      return g.name + ' — 高齢者向けの無料脳トレ。' + sent(g.tagline) + '5段階のレベル、登録不要' +
        (g.canPrint ? '、PDFをダウンロードして A4 で印刷できます。' : '。');
    },
    gameIntro: function (g) {
      return '「' + g.name + '」 — ' + sent(g.tagline) + '初めての方から慣れた方まで、5段階のレベルで遊べます。' +
        (g.canPrint ? 'プリントは A4 用紙に無料で印刷でき、PDF でも保存できます。' : '登録なしで、スマホやパソコンからすぐ遊べます。');
    },
    intro: 'サエロクは、初期の認知症や軽い物忘れの予防に役立つゲームを無料で遊べる脳トレの広場です。' +
           'パソコン・タブレット・スマホのどれでも開け、画面が使いにくいときは問題を印刷して紙で解くこともできます。',
    printTitle: '高齢者向け 無料脳トレプリント',
    printLead: 'ナンプレ・計算ドリル・迷路・点つなぎ・まちがいさがし・数字ぬり絵などの A4 プリントを、' +
               '何枚でも無料で印刷できます。登録も費用もいりません。',
    printWho: '介護施設・デイサービス・ご家庭でそのままお使いいただけます。' +
              '押すたびに新しい問題が作られるので、同じプリントを配ることがありません。',
    printHow: '印刷のしかた',
    printSteps: [
      'ホーム画面の「プリント印刷」を押します。',
      'どのゲームを、どのレベルで、何枚印刷するかえらびます。',
      '「作る」を押すと印刷画面が開きます。',
      '紙に出さずファイルにするには、印刷画面のプリンターを「PDF に保存」に変えてください。'
    ],
    printNote: 'プリントに時間や点数は印刷されません。答えのページも一緒に印刷できます。',
    printList: '印刷できるプリント',
    pdfTitle: 'プリントのダウンロード (PDF)',
    pdfLead: 'ここからすぐダウンロードして印刷できます。' +
             '1 ファイルにプリント 4 枚と答えが入っています。',
    pdfFresh: 'ダウンロードのファイルは作りおきなので、いつも同じ問題です。' +
              '毎回新しい問題がほしいときは、ホームの「プリント印刷」をお使いください。',
    pdfEach: 'ダウンロード',
    langNote: '日本語',
    aboutTitle: 'このサイトについて',
    story: '認知症の母のために問題を探しても、なかなか良いものが見つからず、自分で作って使っていたものです。' +
           'ほかの方のお役にも立てばと思い、公開しています。',
    shotCap: '実際に印刷されるプリントです。押すたびに新しい問題が作られます。',
    shotList: 'プリントの見本',
    brainLink: '無料 脳トレゲーム',
    brainTitle: '無料 脳トレゲーム — 毎日10分のパズル',
    brainLead: 'ナンプレ・お絵かきロジック・クイーン置き・神経衰弱・計算パズル・迷路など {n} 種類の脳トレゲームを無料で。' +
               '登録もインストールもいらず、スマホでもパソコンでもすぐ遊べます。',
    brainPlay: '脳トレゲームを始める',
    brainDailyH: '日替わりの「今日のチャレンジ」',
    brainDaily: '毎日3つのゲームが「今日のチャレンジ」になります。同じ日はだれでも同じ3つなので、' +
                '家族や友だちと点数をくらべるのも楽しいです。1日10分で十分です。',
    brainListH: 'どんなゲームがありますか',
    brainWhyH: '遊び方',
    brainWhy: [
      'レベルは5段階です。楽なレベルから始めて、1段階ずつ上げてみましょう。',
      '日ごとの得点がこの端末に自動で記録され、どれだけ続けたかをグラフで見られます。',
      'まちがえても減点はありません。時間が残ればボーナスがつくだけです。',
      '問題は毎回新しく作られます。同じ問題を2回解くことはありません。'
    ],
    faqH: 'よくある質問',
    faq: [
      ['本当に無料ですか？', 'はい。すべてのゲームが無料で、これからも無料です。'],
      ['登録は必要ですか？', 'いいえ。開けばすぐに始まります。得点はこの端末にだけ保存されます。'],
      ['スマホでも遊べますか？', 'はい。スマホ・タブレット・パソコンのどれでも遊べます。ホーム画面に追加すれば、ネットがなくても開けます。'],
      ['高齢の方向けのやさしいゲームもありますか？', 'はい。最初の画面で「認知トレーニング」をえらぶと、大きな文字とやさしい段階、無料の印刷プリントがあります。']
    ],
    packsTitle: 'まとめプリント (PDF)',
    packsLead: 'いくつものパズルを1つのファイルにまとめました。答えはすべて最後にあります。',
    packs: {
      xmas: ['クリスマス・冬のプリント集', 'ツリー・プレゼント・雪だるま・リース・ベルのぬり絵、迷路、ナンプレ、計算'],
      d30e: ['30日間 脳トレプリント (やさしい)', '1日1枚を30日 · 最初のページに30日チェック表'],
      d30n: ['30日間 脳トレプリント (ふつう)', '1日1枚を30日 · 最初のページに30日チェック表']
    },
    xmasTitle: 'クリスマス・冬の高齢者向けプリント — 無料 PDF',
    xmasLead: 'ツリー・プレゼント・雪だるま・リース・ベルのぬり絵、迷路、ナンプレ、計算を1つの無料 PDF にまとめました。' +
              '介護施設やデイサービスの年末レクリエーション、ご家族との時間にそのまま使えます。',
    d30Title: '30日間 脳トレプリント — 1日1枚、無料 PDF',
    d30Lead: '1日1枚ずつ30日間解けるように、ナンプレ・計算・迷路・ぬり絵などをまんべんなく混ぜました。' +
             '最初のページのチェック表に解いた日の印をつけると、続けた日々が目に見えます。',
    packWhoH: '使い方',
    packWho: [
      'ダウンロードしてそのまま印刷してください。登録もメールもいりません。',
      '答えは最後にまとめてあります。問題だけ配って答えは手元に置けます。',
      '新しい問題がほしいときは、ホームの「プリント印刷」で毎回新しく作れます。'
    ],
    packDl: 'PDF をダウンロード'
  }
};

/* ================= 문제지 미리보기 그림 ================= *
 * 왜 넣는가 — 사람들은 '치매 문제지'를 이미지 검색으로 찾아 그림을 보고 들어옵니다.
 * 그러려면 진짜 문제지 그림이 페이지에 있어야 하고, alt(그림 설명)에
 * 찾을 만한 말이 들어 있어야 합니다. 그림은 tools/build-images.js 가 만듭니다.
 */
var SHOT_IDS = ['sudoku', 'wordsearch', 'math', 'wordorder', 'coloring', 'spot', 'maze', 'mathcross', 'copyfig', 'dot2dot', 'shapecount', 'clock', 'numsearch', 'shadow', 'numpair', 'numrule', 'numpath', 'cardmatch', 'nonogram', 'queens', 'altlink'];

/** PNG 앞머리에서 가로·세로를 읽는다 (그림 파일 규칙상 늘 같은 자리에 있다) */
function pngSize(f) {
  try {
    var b = fs.readFileSync(path.join(ROOT, 'images', f));
    return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  } catch (e) { return null; }          /* 그림이 아직 없어도 페이지는 만들어져야 한다 */
}

/* 말마다 다른 것들을 한 곳에 모아 둔다 — 새 말을 더할 때 여기와 COPY 만 채우면 된다 */
var LX = {
  ko: { base: '',    qs: '',         tail: '',    og: 'saerok-og.png',    self: '한국어' },
  en: { base: '/en', qs: '?lang=en', tail: '-en', og: 'saerok-og-en.png', self: 'English' },
  ja: { base: '/ja', qs: '?lang=ja', tail: '-ja', og: 'saerok-og-ja.png', self: '日本語' }
};
var ALL_LANGS = ['ko', 'en', 'ja'];

/** 그 게임이 그 말에서 되는가 */
function playable(g, lang) { return !g.langs || g.langs.indexOf(lang) >= 0; }

/* 말별로 한 벌씩 — 영어 그림은 -en, 일본어 그림은 -ja 가 붙는다 */
var SHOT = { ko: {}, en: {}, ja: {} };
ALL_LANGS.forEach(function (lang) {
  var tail = LX[lang].tail;
  SHOT_IDS.forEach(function (id) {
    var f = id + '-worksheet' + tail + '.png';
    var d = pngSize(f);
    if (d) SHOT[lang][id] = { f: f, w: d.w, h: d.h };
  });
});

/** 그 게임·그 말의 문제지 그림 — 없으면 null */
function shot(id, lang) { return (SHOT[lang] || {})[id] || null; }

/** 카톡·페이스북에 나올 가로 그림 이름 */
function ogName(id, lang) { return id + '-og' + LX[lang].tail + '.png'; }

/** 그림 설명 — 검색에 걸리는 것은 사실상 이 문장이다 */
function shotAlt(name, lang) {
  if (lang === 'ko') return name + ' 무료 인쇄 문제지 — 어르신 두뇌 훈련 활동지 (A4 한 장)';
  if (lang === 'ja') return name + ' 無料プリント — 高齢者の認知症予防 脳トレ活動シート (A4 一枚)';
  return name + ' printable worksheet — free A4 brain training activity sheet for seniors';
}

/** 그림이 있으면 페이지에 붙일 조각을 돌려준다 */
function shotFigure(id, name, lang, C, aboveFold) {
  var sh = shot(id, lang);
  if (!sh) return '';
  var caption = aboveFold ? (lang === 'ja' ? 'プリントの見本（画像を選ぶと拡大）' : 'Select the sample to enlarge it') : C.shotCap;
  var image = '/images/' + sh.f;
  return '<figure class="doc__shot">\n' +
    '  ' + (aboveFold ? '<a href="' + image + '">' : '') +
    '<img src="' + image + '" width="' + sh.w + '" height="' + sh.h + '" ' +
      (aboveFold ? 'fetchpriority="high" ' : 'loading="lazy" ') +
      'alt="' + esc(shotAlt(name, lang)) + '">' + (aboveFold ? '</a>' : '') + '\n' +
    '  <figcaption>' + esc(caption) + '</figcaption>\n' +
    '</figure>\n';
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** 페이지 한 장의 뼈대.
 *  o.alts: [{lang, href}] — 이 페이지의 말별 주소들 (자기 자신 포함).
 *  구글이 나라에 맞는 말의 페이지를 보여 주게 하는 표시다. */
/* 한 줄 소개 끝에 마침표를 하나만 붙인다 (이미 있으면 그대로) */
function sent(t) {
  t = String(t || '').replace(/[.。\s]+$/, '');
  return t + (/[぀-ヿ一-鿿]/.test(t) ? '。' : '.');
}

function page(o) {
  var alt = (o.alts || []).map(function (a) {
    return '<link rel="alternate" hreflang="' + a.lang + '" href="' + a.href + '">';
  }).join('\n');
  return '<!DOCTYPE html>\n' +
'<html lang="' + o.lang + '">\n' +
'<head>\n' +
'<meta charset="utf-8">\n' +
'<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
'<meta name="naver-site-verification" content="f0a6ed93a3d035f79ca2cdc2ab93f8002d5d9ad0">\n' +
'<meta name="google-adsense-account" content="ca-pub-7612136827411712">\n' +
'<title>' + esc(o.title) + '</title>\n' +
'<meta name="description" content="' + esc(o.desc) + '">\n' +
'<link rel="canonical" href="' + o.url + '">\n' +
alt + (alt ? '\n' : '') +
'<link rel="alternate" hreflang="x-default" href="' + SITE + '/">\n' +
'<meta property="og:type" content="website">\n' +
'<meta property="og:title" content="' + esc(o.title) + '">\n' +
'<meta property="og:description" content="' + esc(o.desc) + '">\n' +
'<meta property="og:url" content="' + o.url + '">\n' +
'<meta property="og:site_name" content="' + esc(o.siteName || '') + '">\n' +
'<meta property="og:image" content="' + SITE + '/images/' + (o.image || LX[o.lang].og) + '">\n' +
'<meta property="og:image:width" content="1200">\n' +
'<meta property="og:image:height" content="630">\n' +
'<meta property="og:image:alt" content="' + esc(o.imageAlt || o.title) + '">\n' +
'<meta name="twitter:card" content="summary_large_image">\n' +
'<link rel="icon" href="/favicon.ico" sizes="any">\n' +
'<link rel="icon" href="/icons/favicon-32.png" sizes="32x32">\n' +
'<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">\n' +
'<link rel="preconnect" href="https://fonts.googleapis.com">\n' +
'<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
'<link href="https://fonts.googleapis.com/css2?family=Gothic+A1:wght@400;500;700;800;900&family=Manrope:wght@600;700;800&display=swap" rel="stylesheet">\n' +
'<link rel="stylesheet" href="/css/style.css">\n' +
'<link rel="stylesheet" href="/css/page.css">\n' +
'<script src="/js/analytics.js" defer></script>\n' +
'</head>\n' +
'<body class="doc">\n' +
o.body +
'\n</body>\n</html>\n';
}

var editorial = require('./editorial');
function header(C, lang, altLinks) {
  var others = (altLinks || []).map(function (a) {
    return '  <a class="doc__lang" href="' + a.href + '">' + a.label + '</a>\n';
  }).join('');
  return '<header class="doc__top">\n' +
    '  <a class="doc__brand" href="/' + LX[lang].qs + '">' +
      '<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="26" fill="currentColor"></rect>' +
      '<g fill="#fff"><path d="M45 80 Q40.8 58.8 22 48 Q26.2 69.3 45 80 Z" opacity=".55"></path>' +
      '<path d="M56 80 Q75.2 66.4 77 43 Q57.8 56.6 56 80 Z" opacity=".78"></path>' +
      '<path d="M50 81 Q61.5 49 50 17 Q38.5 49 50 81 Z"></path></g></svg>' +
      '<span>' + C.brand + '</span></a>\n' +
    (lang === 'ko' ? '<a class="doc__lang" href="/guides/">두뇌 건강 가이드</a>' : '') + others +
    '</header>\n';
}

/** 같은 페이지의 다른 말 주소들 — 머리(눈에 보이는 링크)와 head(구글용)가 함께 쓴다 */
function altsOf(kind, lang, avail) {
  return (avail || ALL_LANGS).filter(function (l) { return l !== lang; }).map(function (l) {
    return { lang: l, label: LX[l].self, href: SITE + LX[l].base + '/' + kind + '/' };
  });
}

function footer(C, lang, games, hereId) {
  var links = games.filter(function (g) { return g.id !== hereId; }).map(function (g) {
    return '<a href="' + LX[lang].base + '/' + g.id + '/">' + esc(g.name) + '</a>';
  }).join('');
  return '<nav class="doc__more">\n' +
    '  <h2>' + C.otherGames + '</h2>\n' +
    '  <div class="doc__links">' + links + '</div>\n' +
    '</nav>\n' +
    '<footer class="doc__foot">\n' +
    '  <a href="/' + LX[lang].qs + '">' + C.home + '</a> · ' +
    '<a href="' + LX[lang].base + '/print/">' + C.printPage + '</a> · ' +
    '<a href="' + LX[lang].base + '/brain-games/">' + C.brainLink + '</a> · ' +
    '<a href="' + LX[lang].base + '/privacy/">' + PRIVACY[lang].title + '</a>\n' +
    '<nav><a href="/about/">' + ({ko:'사이트 소개',en:'About (Korean)',ja:'サイト紹介（韓国語）'})[lang] + '</a> · <a href="/terms/">' + ({ko:'이용약관',en:'Terms (Korean)',ja:'利用規約（韓国語）'})[lang] + '</a> · <a href="/contact/">' + ({ko:'문의하기',en:'Contact (Korean)',ja:'お問い合わせ（韓国語）'})[lang] + '</a></nav><small>© ' + C.brand + '</small>' +
    '  <p>' + C.free + '</p>\n' +
    '</footer>\n';
}

/* ================= 내려받는 문제지(PDF) ================= *
 * 왜 넣는가 — 영어권 사람들은 인쇄 창이 아니라 **파일 받기**를 기대합니다.
 * 미리 만들어 둔 PDF 를 한 번 눌러 받게 해 두면 그냥 나가 버리는 일이 줄고,
 * 구글이 PDF 도 검색에 넣어 주므로 파일 하나하나가 들어오는 길이 됩니다.
 * 파일은 tools/build-pdf.js 가 만듭니다. 아직 없으면 이 자리는 통째로 사라집니다.
 */
var pdfUrls = [];                       /* sitemap 에 적을 목록 */

/** 그 게임·그 단계의 PDF 가 실제로 있으면 크기(KB)를 돌려준다 */
function pdfKb(lang, id, n) {
  try {
    return Math.round(fs.statSync(path.join(ROOT, 'pdf', lang, id + '-level' + n + '.pdf')).size / 1024);
  } catch (e) { return 0; }
}

/** 받았을 때 남을 파일 이름 — 주소는 영어로 두고, 이름만 알아보기 쉽게 준다 */
function pdfName(lang, g, n) {
  if (lang === 'ko') return g.name + '-' + n + '단계-문제지.pdf';
  if (lang === 'ja') return g.name + '-レベル' + n + '-プリント.pdf';
  return (g.name + ' level ' + n + ' worksheets').replace(/\s+/g, '-').toLowerCase() + '.pdf';
}

/** 게임 하나치 — 단계마다 단추 하나 */
function pdfRow(lang, g) {
  var links = g.order.map(function (k, i) {
    var L = g.levels[k], n = i + 1;
    var kb = pdfKb(lang, g.id, n);
    if (!kb) return '';
    var href = '/pdf/' + lang + '/' + g.id + '-level' + n + '.pdf';
    pdfUrls.push(href);
    return '<a class="doc__dl" href="' + href + '" download="' + esc(pdfName(lang, g, n)) + '">' +
      '<b>' + esc(lang === 'ko' ? L.step + '단계' : lang === 'ja' ? 'レベル' + L.step : L.step) + '</b>' +
      '<span>' + esc(L.name) + '</span>' +
      '<em>PDF · ' + kb + 'KB</em></a>';
  }).join('');
  if (!links) return '';
  return '<div class="doc__dlrow"><h3>' + esc(g.name) + '</h3>' +
    '<div class="doc__dls">' + links + '</div></div>';
}

/** 여러 게임치를 한 덩어리로 */
function pdfBlock(lang, C, list) {
  var rows = list.map(function (g) { return pdfRow(lang, g); }).join('');
  if (!rows) return '';
  return '<h2 id="download">' + esc(C.pdfTitle) + '</h2>\n' +
    '<p>' + esc(C.pdfLead) + '</p>\n' +
    '<div class="doc__dlwrap">' + rows + '</div>\n' +
    '<p class="doc__note">' + esc(C.pdfFresh) + '</p>\n';
}

/* 핀 등에서 문제지 하나로 바로 들어오면, 견본과 PDF를 첫 화면에서 함께 본다. */
function worksheetLanding(g, lang, C) {
  if (lang === 'ko' || !g.canPrint || !shot(g.id, lang)) return '';
  var downloads = pdfBlock(lang, C, [g]);
  if (!downloads) return '';
  return '<section class="doc__worksheet" aria-labelledby="download">\n' +
    '<div class="doc__worksheet-preview">' + shotFigure(g.id, g.name, lang, C, true) + '</div>\n' +
    '<div class="doc__worksheet-downloads">' + downloads + '</div>\n</section>\n';
}

/* ================= 게임 한 장 ================= */

function gamePage(g, lang, C, games) {
  var base = LX[lang].base;
  var url = SITE + base + '/' + g.id + '/';
  /* 이 게임이 되는 말들끼리만 서로 가리킨다 */
  var avail = ALL_LANGS.filter(function (l) { return playable(g, l); });
  var alts = altsOf(g.id, lang, avail);
  var playOnly = g.modes && g.modes.indexOf('care') < 0;
  var careUrl = '/?mode=care' + (lang === 'ko' ? '' : '&amp;lang=' + lang);
  var appUrl = playOnly ? playHref(lang, g.id) : careUrl + '#' + g.id;

  var lv = g.order.map(function (k) {
    var L = g.levels[k];
    return '<li><b>' + esc((lang === 'ko' ? L.step + '단계 ' : lang === 'ja' ? 'レベル' + L.step + ' ' : L.step + '. ') + L.name) + '</b>' +
      (L.note ? ' — ' + esc(L.note) : '') + '</li>';
  }).join('');

  var rules = (g.rules && g.rules.lines || []).map(function (l) {
    return '<tr><th>' + esc(l[0]) + '</th><td>' + esc(l[1]) + '</td></tr>';
  }).join('');

  var guides = {
    maze: ['첫걸음은 5칸 미로입니다. 출발점과 도착점을 먼저 찾아보세요.', '갈림길에서 손가락으로 두 길을 짚어 보세요. 막다른 길이면 직전 갈림길로 돌아오세요. 곁에서는 출구 위치만 가리켜 주세요.'],
    math: ['첫걸음은 답이 10 이하인 덧셈과 뺄셈입니다. 예를 들어 3 + 2는 3에서 두 번 더 세어 5가 됩니다.', '종이에서는 답을 빈칸에 쓰고, 화면에서는 숫자 단추를 누르세요. 어려워하시면 첫 번째 수를 함께 읽고 기다려 주세요.'],
    shadow: ['첫걸음부터 시작하세요. 위의 물건과 윤곽이 같은 그림자를 아래에서 골라 보세요.', '예를 들어 열쇠라면 둥근 머리와 끝의 톱니를 차례로 살펴보세요. 곁에서는 “끝부분이 어떻게 생겼나요?”라고 물어보세요.']
  };
  var guide = lang === 'ko' && guides[g.id];
  var landing = worksheetLanding(g, lang, C);
  var worksheetName = lang === 'ja' ? g.name + 'の無料プリント' : 'Free ' + g.name + ' Worksheets';
  var body =
    header(C, lang, alts) +
    '<main class="doc__main">\n' +
    '<h1>' + esc(landing ? worksheetName : g.name) + '</h1>\n' +
    '<p class="doc__lead">' + esc(g.tagline) + '</p>\n' +
    landing +
    '<p class="doc__cta"><a class="doc__btn" href="' + appUrl + '">' + C.play + '</a>' +
      (g.canPrint && !playOnly ? '<a class="doc__btn doc__btn--ghost" href="' + base + '/print/">' + C.printPage + '</a>' : '') +
    '</p>\n' +
    (guide ? '<h2>처음 함께 해보기</h2><p>' + esc(guide[0]) + '</p><p>' + esc(guide[1]) + '</p>' : playOnly ? '' : '<p>' + esc(C.gameIntro(g)) + '</p>\n') +
    (landing ? '' : shotFigure(g.id, g.name, lang, C)) +
    (g.canPrint && !landing ? pdfBlock(lang, C, [g]) : '') +
    (lv ? '<h2>' + C.levels + '</h2>\n<ul class="doc__lv">' + lv + '</ul>\n' : '') +
    (rules ? '<h2>' + C.scoring + '</h2>\n<table class="doc__tbl"><tbody>' + rules + '</tbody></table>\n' : '') +
    (playOnly ? '' : '<p class="doc__note">' + esc(C.story) + '</p>\n') +
    (lang === 'ko' ? editorial.guide(g.id) : '') +
    '</main>\n' +
    footer(C, lang, games, g.id);

  return {
    dir: base + '/' + g.id,
    html: page({
      lang: lang, url: url,
      alts: avail.map(function (l) { return { lang: l, href: SITE + LX[l].base + '/' + g.id + '/' }; }),
      title: playOnly ? g.name + ' · ' + C.brand : C.gameTitle(g),
      desc: !g.canPrint || playOnly ? g.name + ' · ' + g.tagline : C.gameDesc(g),
      siteName: C.siteName,
      image: shot(g.id, lang) && ogName(g.id, lang),        /* 그 게임 카드가 카톡에 나오게 */
      imageAlt: shotAlt(g.name, lang),
      body: body
    })
  };
}

/* ================= 문제지 안내 한 장 ================= */

function printPage(lang, C, games) {
  var base = LX[lang].base;
  var url = SITE + base + '/print/';
  var alts = altsOf('print', lang);

  var list = games.filter(function (g) { return g.canPrint; }).map(function (g) {
    return '<li><a href="' + base + '/' + g.id + '/"><b>' + esc(g.name) + '</b></a> — ' + esc(g.tagline) + '</li>';
  }).join('');

  var steps = C.printSteps.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');

  /* 문제지 그림을 늘어놓는다 — 이미지 검색으로 들어오는 길이 된다 */
  var gallery = games.filter(function (g) { return shot(g.id, lang); }).map(function (g) {
    var sh = shot(g.id, lang);
    return '<a class="doc__tile" href="' + base + '/' + g.id + '/">' +
      '<img src="/images/' + sh.f + '" width="' + sh.w + '" height="' + sh.h + '" loading="lazy" ' +
        'alt="' + esc(shotAlt(g.name, lang)) + '">' +
      '<span>' + esc(g.name) + '</span>' +
      (lang !== 'ko' && g.order.some(function (_, i) { return pdfKb(lang, g.id, i + 1) > 0; })
        ? '<small>' + (lang === 'en' ? 'Preview and PDFs' : '見本とPDF') + '</small>' : '') + '</a>';
  }).join('');
  var previews = gallery ? '<h2' + (lang === 'ko' ? '' : ' id="worksheet-gallery"') + '>' + C.shotList +
    '</h2>\n<div class="doc__tiles">' + gallery + '</div>\n' : '';
  var firstLink = lang === 'en' ? 'Browse worksheets' : 'プリントを選ぶ';

  var body =
    header(C, lang, alts) +
    '<main class="doc__main">\n' +
    '<h1>' + esc(C.printTitle) + '</h1>\n' +
    (lang === 'ko' ? '<p class="doc__lead">오늘 풀 문제를 새로 만들거나, 준비된 활동지를 골라 인쇄하세요.</p>' +
      '<p class="doc__cta"><a class="doc__btn" href="/?mode=care&amp;worksheet=new">새 문제 만들어 인쇄</a><a class="doc__btn doc__btn--ghost" href="#download">준비된 PDF 보기</a></p>' +
      '<p>새 문제를 만들 때는 난이도와 정답지를 고르고 발행 기관명을 넣을 수 있습니다. 준비된 PDF는 다시 열어도 같은 문제입니다.</p>' +
      '<h2>처음 해볼 활동지</h2><div class="doc__tiles">' + games.filter(function (g) {
        return ['maze', 'math', 'shadow'].indexOf(g.id) >= 0;
      }).map(function (g) {
        return '<a class="doc__tile" href="/' + g.id + '/"><img src="/images/' + shot(g.id, lang).f + '" alt="' + esc(g.name) + ' 문제지 예시"><span>' + esc(g.name) + ' 안내 보기</span></a>';
      }).join('') + '</div>' :
    '<p class="doc__lead">' + esc(C.printLead) + '</p>\n' +
    '<p class="doc__cta">' + (lang !== 'ko' && previews ? '<a class="doc__btn" href="#worksheet-gallery">' + firstLink + '</a>' : '') +
      '<a class="doc__btn' + (lang !== 'ko' && previews ? ' doc__btn--ghost' : '') + '" href="/' + LX[lang].qs + '">' + C.play + '</a></p>\n' +
    previews + '<p>' + esc(C.printWho) + '</p>\n') +
    packsBlock(lang, C, null, true) +
    pdfBlock(lang, C, games.filter(function (g) { return g.canPrint; })) +
    (lang === 'ko' ? previews : '') +
    '<h2>' + C.printList + '</h2>\n<ul class="doc__lv">' + list + '</ul>\n' +
    '<h2>' + C.printHow + '</h2>\n<ol class="doc__lv">' + steps + '</ol>\n' +
    '<p>' + esc(C.printNote) + '</p>\n' +
    '<p class="doc__note">' + esc(C.story) + '</p>\n' +
    (lang === 'ko' ? editorial.guide('print') : '') +
    '</main>\n' +
    footer(C, lang, games, null);

  return {
    dir: base + '/print',
    html: page({
      lang: lang, url: url,
      alts: ALL_LANGS.map(function (l) { return { lang: l, href: SITE + LX[l].base + '/print/' }; }),
      /* 한국어는 사람들이 실제로 치는 말(치매 예방 · 무료 인쇄 · PDF)을 제목에 넣는다 (2026-11-21) */
      title: lang === 'ko' ? '어르신 무료 인쇄 문제지 · A4 PDF 내려받기 · ' + C.brand : C.printTitle + ' · ' + C.brand,
      desc: C.printLead,
      siteName: C.siteName,
      body: body
    })
  };
}

/* ================= 일반인용 두뇌 게임 안내 한 장 (/brain-games/) ================= *
 * 2026-11-01 「두뇌 게임」 입구를 열며 더했다. 다른 페이지는 모두 어르신·치매 쪽 말이라
 * '무료 두뇌 게임'을 찾는 일반인이 들어올 길이 없었다.
 * 단추는 모두 ?mode=play 를 달고 있어, 누르면 입구 고르기 없이 두뇌 게임 쪽으로 바로 들어간다.
 * 어떤 게임을 뺄지·어떤 순서로 놓을지는 js/app.js 의 PLAY_HIDE·PLAY_ORDER 를 그대로 읽어 온다.
 */
function playLists() {
  var src = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8');
  function grab(name) {
    var m = new RegExp('var ' + name + ' = \\[([^\\]]*)\\]').exec(src);
    return m ? (m[1].match(/'[^']+'/g) || []).map(function (s) { return s.slice(1, -1); }) : [];
  }
  return { hide: grab('PLAY_HIDE'), order: grab('PLAY_ORDER') };
}
var PLAY = playLists();

function playHref(lang, id) {
  return '/' + (LX[lang].qs ? LX[lang].qs + '&' : '?') + 'mode=play' + (id ? '#' + id : '');
}

function brainPage(lang, C, games) {
  var base = LX[lang].base;
  var url = SITE + base + '/brain-games/';
  var alts = altsOf('brain-games', lang);
  var at = function (g) { var i = PLAY.order.indexOf(g.id); return i < 0 ? 99 : i; };
  var list = games.filter(function (g) { return (!g.modes || g.modes.indexOf('play') >= 0) && PLAY.hide.indexOf(g.id) < 0; })
    .sort(function (a, b) { return at(a) - at(b); });

  var items = list.map(function (g) {
    return '<li><a href="' + playHref(lang, g.id) + '"><b>' + esc(g.name) + '</b></a> — ' + esc(g.tagline) + '</li>';
  }).join('');
  var why = C.brainWhy.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
  var faq = C.faq.map(function (q) { return '<h3>' + esc(q[0]) + '</h3>\n<p>' + esc(q[1]) + '</p>'; }).join('\n');
  /* 자주 묻는 질문을 구글이 알아보는 꼴로도 적는다 — 검색 결과에 질문이 펼쳐져 나올 수 있다 */
  var ld = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: C.faq.map(function (q) {
      return { '@type': 'Question', name: q[0], acceptedAnswer: { '@type': 'Answer', text: q[1] } };
    })
  }).replace(/</g, '\\u003c');
  var lead = C.brainLead.replace('{n}', list.length);

  var body =
    header(C, lang, alts) +
    '<main class="doc__main">\n' +
    '<h1>' + esc(C.brainTitle) + '</h1>\n' +
    '<p class="doc__lead">' + esc(lead) + '</p>\n' +
    '<p class="doc__cta"><a class="doc__btn" href="' + playHref(lang) + '">' + esc(C.brainPlay) + '</a></p>\n' +
    '<h2>' + esc(C.brainDailyH) + '</h2>\n<p>' + esc(C.brainDaily) + '</p>\n' +
    '<h2>' + esc(C.brainListH) + '</h2>\n<ul class="doc__lv">' + items + '</ul>\n' +
    '<h2>' + esc(C.brainWhyH) + '</h2>\n<ul class="doc__lv">' + why + '</ul>\n' +
    '<p class="doc__cta"><a class="doc__btn" href="' + playHref(lang) + '">' + esc(C.brainPlay) + '</a></p>\n' +
    '<h2>' + esc(C.faqH) + '</h2>\n' + faq + '\n' +
    '</main>\n' +
    '<script type="application/ld+json">' + ld + '</script>\n' +
    footer(C, lang, games, null);

  return {
    dir: base + '/brain-games',
    html: page({
      lang: lang, url: url,
      alts: ALL_LANGS.map(function (l) { return { lang: l, href: SITE + LX[l].base + '/brain-games/' }; }),
      title: C.brainTitle + ' · ' + C.brand,
      desc: lead,
      siteName: C.siteName,
      image: fs.existsSync(path.join(ROOT, 'images', 'brain-og' + LX[lang].tail + '.png')) ? 'brain-og' + LX[lang].tail + '.png' : null,
      body: body
    })
  };
}

/* ================= 묶음 문제지 (2026-11-13) ================= *
 * tools/build-pdf.js 가 만드는 묶음 파일들. 파일이 없으면 그 자리는 통째로 빠진다.
 * 문제지 안내(/print/) 맨 위에 모아 두고, 크리스마스·30일 묶음은 따로 한 장씩 안내 페이지를 둔다
 * (사람들이 'christmas activities for seniors printable', '30 day brain activity pack' 으로 찾는다). */
var PACKS = [
  { key: 'xmas', file: 'christmas-winter-pack.pdf', page: 'christmas-worksheets' },
  { key: 'd30e', file: '30day-pack-easy.pdf', page: '30-day-worksheets' },
  { key: 'd30n', file: '30day-pack-normal.pdf', page: '30-day-worksheets' }
];

function packKb(lang, file) {
  try { return Math.round(fs.statSync(path.join(ROOT, 'pdf', lang, file)).size / 1024); } catch (e) { return 0; }
}

/** 묶음 내려받기 단추들 — keys 를 주면 그것만 */
function packsBlock(lang, C, keys, withHead) {
  var rows = PACKS.filter(function (pk) { return !keys || keys.indexOf(pk.key) >= 0; }).map(function (pk) {
    var kb = packKb(lang, pk.file);
    if (!kb) return '';
    var href = '/pdf/' + lang + '/' + pk.file;
    pdfUrls.push(href);
    var t = C.packs[pk.key];
    return '<div class="doc__dlrow"><h3><a href="' + LX[lang].base + '/' + pk.page + '/">' + esc(t[0]) + '</a></h3>' +
      '<p class="doc__note">' + esc(t[1]) + '</p>' +
      '<div class="doc__dls"><a class="doc__dl" href="' + href + '" download="' + esc(t[0].replace(/[\\/:*?"<>|]/g, '') + '.pdf') + '">' +
        '<b>PDF</b><span>' + esc(C.packDl) + '</span><em>' + kb + 'KB</em></a></div></div>';
  }).join('');
  if (!rows) return '';
  return (withHead ? '<h2 id="packs">' + esc(C.packsTitle) + '</h2>\n<p>' + esc(C.packsLead) + '</p>\n' : '') +
    '<div class="doc__dlwrap">' + rows + '</div>\n';
}

/** 묶음 하나의 안내 페이지 — kind: 'xmas' | 'd30' */
function packPage(lang, C, games, kind) {
  var base = LX[lang].base;
  var slug = kind === 'xmas' ? 'christmas-worksheets' : '30-day-worksheets';
  var url = SITE + base + '/' + slug + '/';
  var title = kind === 'xmas' ? C.xmasTitle : C.d30Title;
  var lead = kind === 'xmas' ? C.xmasLead : C.d30Lead;
  var keys = kind === 'xmas' ? ['xmas'] : ['d30e', 'd30n'];
  var tail = LX[lang].tail;

  /* 그림 — 크리스마스는 그 주제 문제지, 30일은 여러 게임 문제지 */
  var picIds = kind === 'xmas'
    ? (lang === 'ja' ? ['christmas-tree-coloring', 'gift-coloring'] : ['christmas-wordsearch', 'christmas-tree-coloring', 'gift-coloring'])
    : ['sudoku', 'maze', 'nonogram', 'math'];
  var pics = picIds.map(function (id) {
    var f = id + '-worksheet' + tail + '.png', d = pngSize(f);
    return d ? { f: f, w: d.w, h: d.h, alt: title } : null;
  }).filter(Boolean);
  var gallery = pics.map(function (p) {
    return '<span class="doc__tile"><img src="/images/' + p.f + '" width="' + p.w + '" height="' + p.h + '" loading="lazy" alt="' + esc(p.alt) + '"></span>';
  }).join('');
  var who = C.packWho.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
  var og = (kind === 'xmas' ? 'christmas-og' : '30day-og') + tail + '.png';

  var body =
    header(C, lang, altsOf(slug, lang)) +
    '<main class="doc__main">\n' +
    '<h1>' + esc(title) + '</h1>\n' +
    '<p class="doc__lead">' + esc(lead) + '</p>\n' +
    packsBlock(lang, C, keys, false) +
    (gallery ? '<h2>' + C.shotList + '</h2>\n<div class="doc__tiles">' + gallery + '</div>\n' : '') +
    '<h2>' + esc(C.packWhoH) + '</h2>\n<ul class="doc__lv">' + who + '</ul>\n' +
    '<p class="doc__cta"><a class="doc__btn" href="/' + LX[lang].qs + '">' + C.play + '</a>' +
      '<a class="doc__btn doc__btn--ghost" href="' + base + '/print/">' + C.printPage + '</a></p>\n' +
    '<p class="doc__note">' + esc(C.story) + '</p>\n' +
    (lang === 'ko' ? editorial.guide(slug) : '') +
    '</main>\n' +
    footer(C, lang, games, null);

  return {
    dir: base + '/' + slug, pics: pics,
    html: page({
      lang: lang, url: url,
      alts: ALL_LANGS.map(function (l) { return { lang: l, href: SITE + LX[l].base + '/' + slug + '/' }; }),
      title: title + ' · ' + C.brand,
      desc: lead,
      siteName: C.siteName,
      image: fs.existsSync(path.join(ROOT, 'images', og)) ? og : null,
      imageAlt: title,
      body: body
    })
  };
}

/* ================= 개인정보 처리방침 =================
 * 2026-11-19 구글 애드센스를 신청하면서 만들었다 — 애드센스는 이 안내가 있어야 승인해 준다.
 * 사실만 적는다: 계정이 없고, 점수는 이 기기에만 있고, 서버로 보내는 것은
 * 방문 통계(구글 애널리틱스)·건의하기(Web3Forms)·광고(애드센스)뿐이다.
 * 기능을 더해 밖으로 보내는 것이 생기면 이 글도 함께 고친다.
 */
var PRIVACY = {
  ko: {
    title: '개인정보 처리방침',
    lead: '새록은 가입 없이 쓰는 무료 두뇌 훈련 홈페이지입니다. 어떤 정보를 어디에 두는지 숨김없이 적어 둡니다.',
    date: '시행일: 2026년 11월 19일',
    parts: [
      ['가입·로그인이 없습니다', ['이름·전화번호·주소 같은 개인정보를 받지 않습니다.']],
      ['점수와 설정은 이 기기에만 저장됩니다', ['게임 점수, 글씨 크기 같은 설정은 쓰시는 기기의 브라우저 저장 공간에만 남고, 새록의 서버로 보내지 않습니다. (새록에는 서버가 없습니다)', '브라우저 기록을 지우면 점수도 함께 지워집니다. 설정의 「내보내기」로 따로 보관하실 수 있습니다.']],
      ['방문 통계 (구글 애널리틱스)', ['몇 분이 어느 페이지를 보셨는지 알기 위해 Google 애널리틱스를 씁니다. 이를 위해 쿠키를 쓰며, 이름이나 연락처는 알 수 없는 익명 통계(방문한 페이지, 기기 종류, 대략적인 지역 등)만 모입니다.', '원하지 않으시면 Google 애널리틱스 차단 부가 기능(tools.google.com/dlpage/gaoptout)을 쓰실 수 있습니다.']],
      ['광고 (구글 애드센스)', ['새록은 무료로 운영하기 위해 Google 애드센스 광고를 보여 드릴 수 있습니다. 광고는 게임을 푸는 화면과 인쇄 문제지에는 넣지 않습니다.', 'Google을 포함한 제3자 광고 업체는 쿠키를 사용하여 이 사이트나 다른 사이트를 방문한 기록을 바탕으로 광고를 보여 줍니다.', 'Google은 광고 쿠키를 써서 사용자의 방문 기록에 맞는 광고를 보여 줄 수 있습니다. 맞춤 광고를 원하지 않으시면 Google 광고 설정(adssettings.google.com)에서 끄실 수 있습니다. 다른 업체의 맞춤 광고는 www.aboutads.info 에서 끄실 수 있습니다.']],
      ['건의하기', ['「건의하기」로 보내 주신 글과 (적으신 경우) 이메일 주소는 Web3Forms 서비스를 거쳐 운영자 메일로 전달됩니다. 답장을 드리는 데에만 쓰고 다른 곳에 쓰지 않습니다.']],
      ['쿠팡 파트너스·유튜브 링크', ['홈 화면의 상품 링크는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다. 링크를 누르시면 쿠팡으로 이동하며, 그곳에서는 쿠팡의 개인정보 처리방침이 적용됩니다.', '유튜브 채널 링크를 누르시면 유튜브로 이동하며, 그곳에서는 Google의 정책이 적용됩니다.']],
      ['문의', ['궁금하신 점은 홈 화면 아래의 「건의하기」로 보내 주세요.']]
    ]
  },
  en: {
    title: 'Privacy Policy',
    lead: 'Saerok is a free brain-training website you can use without signing up. Here is exactly what is stored and where.',
    date: 'Effective date: November 19, 2026',
    parts: [
      ['No accounts, no sign-in', ['We never ask for your name, phone number or address.']],
      ['Your scores stay on your device', ['Scores and settings (such as text size) are saved only in your own browser and are never sent to a Saerok server. (Saerok has no server.)', 'Clearing your browser data also clears your scores. You can keep a copy with "Export" in Settings.']],
      ['Visitor statistics (Google Analytics)', ['We use Google Analytics to see how many people visit and which pages they read. It uses cookies and collects anonymous statistics only (pages visited, device type, approximate region). It cannot tell us your name or contact details.', 'You can opt out with the Google Analytics Opt-out Browser Add-on (tools.google.com/dlpage/gaoptout).']],
      ['Advertising (Google AdSense)', ['To keep Saerok free, we may show Google AdSense ads. Ads are never placed on the game screens or on printed worksheets.', 'Third-party vendors, including Google, use cookies to serve ads based on your prior visits to this website or other websites.', "Google's use of advertising cookies enables it and its partners to serve ads based on your visits to this and other sites. You can opt out of personalized advertising in Google Ads Settings (adssettings.google.com), and opt out of other vendors' personalized ads at www.aboutads.info."]],
      ['Suggestions', ['Messages sent with "Suggest" (and your email, if you add one) are delivered to us by the Web3Forms service. We use them only to reply to you.']],
      ['Contact', ['Please use "Suggest" at the bottom of the home screen.']]
    ]
  },
  ja: {
    title: 'プライバシーポリシー',
    lead: 'セロクは登録なしで使える無料の脳トレサイトです。どんな情報をどこに保存するかを、そのままお知らせします。',
    date: '施行日：2026年11月19日',
    parts: [
      ['登録・ログインはありません', ['お名前・電話番号・住所などの個人情報はいただきません。']],
      ['点数と設定はこの端末にだけ保存されます', ['ゲームの点数や文字の大きさなどの設定は、お使いのブラウザの中にだけ保存され、セロクのサーバーには送られません。（セロクにはサーバーがありません）', 'ブラウザの履歴を消すと点数も消えます。設定の「書き出し」で保管できます。']],
      ['アクセス統計（Google アナリティクス）', ['何人がどのページを見たかを知るために Google アナリティクスを使っています。Cookie を使い、名前や連絡先が分からない匿名の統計（見たページ、端末の種類、おおよその地域など）だけを集めます。', '望まない場合は Google アナリティクス オプトアウト アドオン（tools.google.com/dlpage/gaoptout）をお使いください。']],
      ['広告（Google アドセンス）', ['無料で運営するため、Google アドセンスの広告を表示することがあります。広告はゲームを解く画面と印刷プリントには入れません。', 'Google などの第三者配信事業者は Cookie を使用して、このサイトや他のサイトへの過去のアクセス情報に基づいて広告を配信します。', 'パーソナライズ広告は Google 広告設定（adssettings.google.com）で無効にできます。他社のパーソナライズ広告は www.aboutads.info で無効にできます。']],
      ['ご意見', ['「ご意見」から送られた文章と（書かれた場合は）メールアドレスは、Web3Forms を通じて運営者に届きます。お返事のためにだけ使います。']],
      ['お問い合わせ', ['ホーム画面下の「ご意見」からお送りください。']]
    ]
  }
};

function privacyPage(lang, C, games) {
  var P = PRIVACY[lang], base = LX[lang].base;
  var url = SITE + base + '/privacy/';
  var parts = P.parts.map(function (pt) {
    return '<h2>' + esc(pt[0]) + '</h2>\n' + pt[1].map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('\n');
  }).join('\n');
  var body =
    header(C, lang, altsOf('privacy', lang)) +
    '<main class="doc__main">\n' +
    '<h1>' + esc(P.title) + '</h1>\n' +
    '<p class="doc__lead">' + esc(P.lead) + '</p>\n' +
    parts + '\n' + (lang === 'ko' ? '<p><a href="https://myadcenter.google.com/">Google 맞춤 광고 설정 열기</a> · <a href="https://optout.aboutads.info/">참여 광고업체의 맞춤 광고 설정 열기</a></p>' : '') +
    '<p class="doc__note">' + esc(P.date) + '</p>\n' +
    '</main>\n' +
    footer(C, lang, games, null);
  return {
    dir: base + '/privacy',
    html: page({
      lang: lang, url: url,
      alts: ALL_LANGS.map(function (l) { return { lang: l, href: SITE + LX[l].base + '/privacy/' }; }),
      title: P.title + ' · ' + C.brand,
      desc: P.lead,
      siteName: C.siteName,
      body: body
    })
  };
}

/* ================= 만들기 ================= */

function rmrf(p) {
  if (!fs.existsSync(p)) return;
  fs.readdirSync(p).forEach(function (f) {
    var q = path.join(p, f);
    if (fs.statSync(q).isDirectory()) rmrf(q); else fs.unlinkSync(q);
  });
  fs.rmdirSync(p);
}

function write(rel, html) {
  var dir = path.join(ROOT, rel);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
}

var made = [];
var shots = {};          /* 페이지마다 딸린 그림 — 이미지 검색에 알리려고 */
ALL_LANGS.forEach(function (lang) {
  var loaded = loadGames(lang);
  var C = COPY[lang];
  var games = loaded.games;
  var careGames = games.filter(function (g) { return !g.modes || g.modes.indexOf('care') >= 0; });

  games.forEach(function (g) {
    var p = gamePage(g, lang, C, careGames);
    write(p.dir, p.html);
    made.push(p.dir + '/');
    var sh = shot(g.id, lang);
    if (sh) shots[p.dir + '/'] = [{ f: sh.f, alt: shotAlt(g.name, lang) }];
  });
  var pp = printPage(lang, C, careGames);
  write(pp.dir, pp.html);
  made.push(pp.dir + '/');
  var bp = brainPage(lang, C, games);
  write(bp.dir, bp.html);
  made.push(bp.dir + '/');
  var pv = privacyPage(lang, C, careGames);
  write(pv.dir, pv.html);
  made.push(pv.dir + '/');
  ['xmas', 'd30'].forEach(function (kind) {
    var kp = packPage(lang, C, careGames, kind);
    write(kp.dir, kp.html);
    made.push(kp.dir + '/');
    shots[kp.dir + '/'] = kp.pics.map(function (p) { return { f: p.f, alt: p.alt }; });
  });
  /* 문제지 안내 페이지에는 그림이 다 모여 있다 */
  shots[pp.dir + '/'] = games.filter(function (g) { return shot(g.id, lang); }).map(function (g) {
    return { f: shot(g.id, lang).f, alt: shotAlt(g.name, lang) };
  });
});

/* sitemap.xml — 주소와 함께 그 페이지의 그림도 적는다.
   이미지 검색에 문제지 그림이 걸리려면 이 목록이 있는 편이 훨씬 빠르다. */
fs.writeFileSync(path.join(ROOT,'js/data/activity-guides-ko.js'),'window.SaerokGuides = '+JSON.stringify(Object.fromEntries(Object.keys(editorial.activities).map(id => [id,editorial.guide(id)])))+';\n');
var koreanGames = loadGames('ko').games;
var names = Object.fromEntries(koreanGames.map(g => [g.id,g.name]));
Object.assign(names, {print:'무료 A4 활동지', 'christmas-worksheets':'크리스마스 활동지', '30-day-worksheets':'30일 활동지'});
function editorialPage(slug, title, desc, content) {
  var html = page({lang:'ko',url:SITE+'/'+slug+'/',title:title+' · 새록',desc:desc,siteName:'새록',
    body:header(COPY.ko,'ko')+'<main class="doc__main">'+content+'</main>'+footer(COPY.ko,'ko',koreanGames,null)});
  write(slug,html);
  made.push('/'+slug+'/');
  return html;
}
var cards = editorial.columns.map(function(row) {
  editorialPage('guides/'+row[0],row[1],row[2],editorial.column(row,names));
  return '<h2><a href="/guides/'+row[0]+'/">'+row[1]+'</a></h2><p>'+row[2]+'</p>';
});
editorialPage('guides','두뇌 건강 가이드','가정과 주간보호센터에서 함께할 숫자, 말, 공간 놀이와 일주일 활동 계획을 살펴보세요.','<h1>두뇌 건강 가이드</h1>'+cards.join('') + '<aside class="editorial"><h2>인지 건강에 관한 근거</h2><p>놀이에서 어떤 능력을 쓰는지와 오래 지속되는 건강 효과는 구분해서 살펴야 합니다. <a href="https://www.nia.nih.gov/health/cognitive-health-and-older-adults/">미국 국립노화연구소의 인지 건강 안내</a>와 <a href="https://www.who.int/publications/i/item/9789240123557">세계보건기구의 치매 위험 감소 지침</a>에서 연구 결과를 읽을 수 있습니다.</p></aside>');
Object.entries(editorial.trust).forEach(function(entry) {
  var slug=entry[0], data=entry[1];
  var html=editorialPage(slug,data[0],data[1],'<h1>'+data[0]+'</h1><p>'+data[1]+'</p>'+data[2]);
  fs.writeFileSync(path.join(ROOT,slug+'.html'),html);
});
fs.copyFileSync(path.join(ROOT,'privacy/index.html'),path.join(ROOT,'privacy.html'));
made.push('/health/');
var urls = ['/'].concat(made).map(function (u) {
  var imgs = (shots[u] || []).map(function (im) {
    return '\n    <image:image><image:loc>' + SITE + '/images/' + im.f + '</image:loc>' +
      '<image:title>' + esc(im.alt) + '</image:title></image:image>';
  }).join('');
  return '  <url><loc>' + SITE + u + '</loc>' + imgs + (imgs ? '\n  ' : '') + '</url>';
}).join('\n');

/* 내려받는 문제지도 적는다 — 구글은 PDF 도 검색에 넣어 준다 */
if (pdfUrls.length) {
  /* 게임 페이지와 안내 페이지 양쪽에서 담기므로 겹치는 것을 걸러 낸다 */
  pdfUrls = pdfUrls.filter(function (u, i) { return pdfUrls.indexOf(u) === i; });
  urls += '\n' + pdfUrls.map(function (u) { return '  <url><loc>' + SITE + u + '</loc></url>'; }).join('\n');
}

fs.writeFileSync(path.join(ROOT, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n' +
  '        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' + urls + '\n</urlset>\n');

/* robots.txt */
fs.writeFileSync(path.join(ROOT, 'robots.txt'),
  'User-agent: *\nAllow: /\n\nSitemap: ' + SITE + '/sitemap.xml\n');

console.log('만든 페이지 ' + made.length + '장');
made.forEach(function (m) { console.log('  ' + m); });
console.log('sitemap.xml · robots.txt 도 새로 만들었습니다.');
