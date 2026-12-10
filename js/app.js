/* 새록 — 화면 전환과 홈·기록 화면 */
window.App = (function () {

  var APP_VERSION = 'v126';

  /* 게임 목록은 index.html 에서 불러온 순서 그대로 저절로 만들어진다.
   * 새 게임을 넣을 때 여기에 이름을 적을 필요가 없다 —
   * index.html 에 <script> 한 줄만 더하면 홈·게임 고르기·기록 화면에 함께 나타난다.
   * 보이는 순서를 바꾸고 싶으면 index.html 의 <script> 순서를 바꾸면 된다. */
  /* 낱말찾기처럼 그 나라 말이 있어야만 되는 게임은 langs 를 적어 둔다.
     적지 않은 게임(숫자·그림)은 어느 말에서나 그대로 쓸 수 있다. */
  function playableIn(id, code) {
    var L = window.Games[id] && window.Games[id].langs;
    return !L || L.indexOf(code) >= 0;
  }
  var ALL_GAMES = Object.keys(window.Games || {});
  var GAMES = ALL_GAMES;                 // 말을 고를 때 다시 추린다 (relist)
  var NEED_ENTRY = false;                // 입구를 아직 고르지 않았으면 대문을 보여 준다
  /* 대문(입구 고르기)을 다시 보여 드려야 할 만큼 큰 변화가 있을 때만 이 숫자를 올린다.
     2026-11-09 에는 버전이 바뀔 때마다 대문을 다시 보였는데, 고칠 때마다 버전이 오르니
     매일 오시는 어르신이 날마다 고르기 화면을 만나 헷갈리셨다. 2026-11-13 에 떼어 냈다 (사용자가 정함).
     예전 방식으로 한 번이라도 고르신 분(entryVersion 이 있는 분)은 이미 고르신 것으로 친다. */
  var ENTRY_ROUND = 2;

  /* ================= 입구 둘 =================
   * 'care' 인지 훈련 — 처음부터 있던 새록. 어르신·보호자를 위한 곳이다.
   * 'play' 두뇌 게임 — 누구나 즐기는 곳. 2026-11-01 에 더했다.
   *   '치매 예방' 만 내세우니 일반 사람은 자기 얘기가 아니라고 여기고 나갔다.
   *   게임은 같고, 첫인상(문구·색·고르는 게임·오늘의 도전)만 다르다.
   * 고른 입구는 설정(mode)에 남는다. 점수 기록은 두 입구가 함께 쓴다. */
  function mode() { return Store.settings().mode === 'play' ? 'play' : 'care'; }

  /* 두뇌 게임 입구에서는 인지 활동 성격이 짙은 것을 뺀다 —
     일반 사람에게는 너무 쉬워 '어린이용인가' 하고 나가게 된다.
     (그림자 맞추기는 2026-11-01 사용자가 '인지활동 수준'이라 하여 더 뺐다) */
  var PLAY_HIDE = ['clock', 'copyfig', 'dot2dot', 'shadow', 'changedpic', 'cupball', 'coloring'];
  /* 퍼즐 맛이 진한 것부터 — 처음 온 사람이 '제대로 된 두뇌 게임'이라 느끼게 */
  var PLAY_ORDER = ['sudoku', 'nonogram', 'queens', 'cardmatch', 'changedpicplay', 'mathcross', 'numpath', 'numrule', 'wordsearch', 'maze', 'spot',
                    'numpair', 'math', 'wordorder', 'quiz', 'shapecount', 'numsearch', 'altlink', 'listen'];

  function relist() {
    var code = I18N.get();
    var entry = mode();
    GAMES = ALL_GAMES.filter(function (g) {
      var game = Games[g];
      return (!game.modes || game.modes.indexOf(entry) >= 0) && playableIn(g, code);
    });
    if (entry === 'play') {
      var at = function (g) { var i = PLAY_ORDER.indexOf(g); return i < 0 ? 99 : i; };
      GAMES = GAMES.filter(function (g) { return PLAY_HIDE.indexOf(g) < 0; })
        .map(function (g, i) { return { g: g, i: i }; })
        .sort(function (a, b) { return at(a.g) - at(b.g) || a.i - b.i; })
        .map(function (x) { return x.g; });
    }
    MAX_DAY = MAX_PER_GAME * GAMES.length;
  }

  /** 오늘의 도전 — 날짜로 셋을 고른다. 같은 날이면 누구에게나 같은 셋이 나온다.
      (매일 바뀌는 것이 있어야 내일 또 들어온다) */
  function dailyPicks() {
    var k = Store.dayKey(), seed = 7, pool = GAMES.slice(), out = [];
    for (var i = 0; i < k.length; i++) seed = (Math.imul(seed, 31) + k.charCodeAt(i)) >>> 0;
    while (out.length < Math.min(DAY_GOAL, GAMES.length)) {
      seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
      out.push(pool.splice((seed >>> 8) % pool.length, 1)[0]);
    }
    return out;
  }

  var MAX_PER_GAME = 1250;               // 한 게임에서 받을 수 있는 최고 점수
  var MAX_DAY = MAX_PER_GAME * GAMES.length;   // relist() 에서 다시 센다
  var DAY_GOAL = 3;                      // 하루에 이만큼 종목을 하면 목표 달성
  var HOME_GAMES = 3;                    // 좁은 화면에서 홈에 추려 보여 줄 개수

  /* 컴퓨터처럼 넓은 화면(게임 칸이 두세 줄로 놓이는 폭)에서는 홈에 모두 보여 준다.
     휴대폰·태블릿은 한 줄로 쌓여 홈이 너무 길어지므로 셋만 보여 주고
     '게임 모두 보기' 로 넘어가게 둔다. 기준 폭은 css/style.css 의 격자와 같다. */
  function wideScreen() {
    return !!(window.matchMedia && window.matchMedia('(min-width: 1100px)').matches);
  }

  var view, current = null, here = 'home';

  /* ================= 앱 설치 ================= */
  /* 크롬 계열은 설치 조건을 만족하면 beforeinstallprompt 를 보내 준다.
     그 순간을 잡아 두었다가 맨 위 줄의 '앱 설치' 단추에 연결한다. */
  var installEvent = null;
  var installed = false;                  // 이 판에서 설치를 마쳤는가

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    installEvent = e;
    syncInstallBtn();
  });
  window.addEventListener('appinstalled', function () {
    installEvent = null;
    installed = true;                     // 설치했는데 또 권하면 안 된다
    UI.toast(T('홈 화면에 설치되었습니다.'));
    syncInstallBtn();
  });

  function ua() { return navigator.userAgent || ''; }

  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
           navigator.standalone === true;
  }
  function isIOS() {
    return /iPad|iPhone|iPod/.test(ua()) ||
           (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  /** 카카오톡·네이버 등 앱 안에 들어 있는 간이 브라우저 — 설치가 아예 불가능하다 */
  function isInApp() {
    return /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|FB_IAB|Line\/|DaumApps|everytimeApp|kakaostory|Snapchat/i.test(ua());
  }
  /** iOS에서 진짜 Safari인지 (크롬·엣지 등은 설치가 제대로 되지 않는다) */
  function isIOSSafari() {
    return isIOS() && !/CriOS|FxiOS|EdgiOS|OPiOS|Whale/i.test(ua());
  }

  /* 이 사이트가 무엇을 하는 곳인지 한 번은 알려 드린다.
     처음 오신 분에게는 꼭 필요하지만, 매일 오시는 분에게는 자리만 차지하므로
     닫으면 다시 나오지 않는다. (설정에 introDone 으로 남는다) */
  /* 검색용 낱장 페이지로 가는 길. 말에 따라 주소가 다르다. */
  function aboutHref() {
    var l = I18N.get();
    return (l === 'ko' ? '' : '/' + l) + '/print/';
  }

  function introCard() {
    if (mode() === 'play') return playIntro();
    if (Store.settings().introDone) return '';
    return '<section class="about">' +
      '<button class="about__x" id="hmAboutX" aria-label="' + T('닫기') + '">×</button>' +
      '<h2 class="about__h">' + T('어르신을 위한 두뇌 놀이와 무료 활동지') + '</h2>' +
      '<p class="about__p">' +
        T('그림을 기억하고, 숫자를 계산하고, 미로에서 길을 찾아보세요. 화면에서 바로 즐기거나 A4로 뽑아 가족·보호자와 함께 풀 수 있습니다.') +
      '</p>' +
      /* 왜 만들었는지를 짧게 적는다 — 처음 오신 분이 믿고 써 보시게 하는 것은 기능 설명이 아니다 */
      '<p class="about__p about__note">' +
        T('제가 치매를 앓으시는 어머니를 위해 인터넷에서 문제를 검색하다가 찾기가 너무 힘들어 ' +
          '직접 만들어 쓰던 것입니다. 다른 분들에게도 도움이 되면 좋겠다는 생각에 올려 봅니다.') +
      '</p>' +
      '<button class="about__more" id="hmAbout">' + T('종이 문제지 안내 보기') + '</button>' +
    '</section>';
  }

  /* 두뇌 게임 입구의 첫 안내 — 치료·예방 이야기는 하지 않는다.
     닫은 것은 인지 훈련 쪽과 따로 기억한다 (introPlayDone). */
  function playIntro() {
    if (Store.settings().introPlayDone) return '';
    return '<section class="about">' +
      '<button class="about__x" id="hmAboutX" aria-label="' + T('닫기') + '">×</button>' +
      '<h2 class="about__h">' + T('하루 10분, 머리를 깨우는 퍼즐') + '</h2>' +
      '<p class="about__p">' +
        T('스도쿠·계산 퍼즐·미로·낱말찾기 등 {n}가지 두뇌 게임을 무료로 즐기실 수 있습니다. ' +
          '가입도 설치도 필요 없습니다. 날마다 바뀌는 오늘의 도전 세 가지부터 해 보세요.', { n: GAMES.length }) +
      '</p>' +
    '</section>';
  }

  /* 설치 안내에 무엇을 적을지 한 곳에서 정한다.
     null 이면 안내할 것이 없다 (이미 앱으로 실행 중).
     예전에는 홈 맨 위에 상자로 놓였는데, 매일 오시는 분에게는 자리만 차지해
     2026-08-22 에 맨 위 줄의 작은 단추로 옮겼다. */
  function installInfo() {
    if (isStandalone() || installed) return null;      // 이미 앱이거나 방금 설치함

    if (isInApp()) {
      return { title: T('여기서는 설치할 수 없습니다'),
        detail: T('카카오톡·네이버 앱 안에서 열린 화면입니다.<br>오른쪽 위 <b>⋮</b> 또는 <b>⋯</b> → <b>다른 브라우저로 열기</b> 를 눌러<br>크롬이나 삼성 인터넷에서 다시 열어 주세요.') };
    }

    if (installEvent) {                                // 크롬 계열이 설치 가능하다고 알려 온 상태
      return { now: true, title: T('앱으로 설치하기'),
        detail: T('홈 화면에 아이콘이 생기고, 인터넷 없이도 열립니다') };
    }

    if (isIOSSafari()) {
      return { title: T('앱으로 설치하려면'),
        detail: T('아래쪽 <b>공유 버튼 ⬆</b> → <b>홈 화면에 추가</b> 를 누르세요.<br>아이폰은 이것이 정식 설치 방법입니다.') };
    }
    if (isIOS()) {
      return { title: T('Safari로 열어 주세요'),
        detail: T('아이폰·아이패드는 <b>Safari</b>에서만 앱으로 설치됩니다.<br>이 주소를 Safari에서 다시 열어 주세요.') };
    }

    return { title: T('앱으로 설치하려면'),
      detail: T('브라우저 메뉴 <b>⋮</b> → <b>앱 설치</b> 를 누르세요.<br>“홈 화면에 추가”만 보이면 <b>새로고침</b> 한 번 뒤 다시 열어 보세요.') };
  }

  /** 맨 위 줄의 설치 단추를 보이거나 감춘다 */
  function syncInstallBtn() {
    var b = document.getElementById('btnInstall');
    if (b) b.hidden = !installInfo();
  }

  /** 설치 단추를 눌렀을 때 */
  function showInstall() {
    var info = installInfo();
    if (!info) return;
    if (info.now) { doInstall(); return; }             // 바로 설치할 수 있으면 곧장 띄운다
    UI.modal({
      title: info.title,
      body: '<p class="modal__msg">' + info.detail + '</p>',
      actions: [{ label: T('알겠습니다'), kind: 'primary' }]
    });
  }

  function doInstall() {
    if (!installEvent) return;
    installEvent.prompt();
    installEvent.userChoice.then(function (res) {
      if (res && res.outcome === 'accepted') installEvent = null;
      syncInstallBtn();
      if (here === 'home' && view) renderHome();
    });
  }

  /* ================= 라우터 ================= */

  function go(route) {
    if (current && Games[current]) Games[current].unmount();
    current = GAMES.indexOf(route) >= 0 ? route : null;
    here = route;

    // 게임 화면에 있을 때는 '게임 고르기' 탭이 켜진 것으로 본다
    var tabRoute = GAMES.indexOf(route) >= 0 ? 'games' : route;
    document.querySelectorAll('.tab').forEach(function (t) {
      t.classList.toggle('is-on', t.dataset.route === tabRoute);
    });
    document.getElementById('btnBack').hidden = (route === 'home' || route === 'door');
    /* 쿠팡 상품 단추는 홈에서만 — 게임을 푸는 도중에는 광고를 보이지 않는다 */
    var ts = document.getElementById('topShop');
    if (ts) ts.hidden = !(route === 'home' && ts.innerHTML);
    /* 입구 고르기 화면에는 아래 탭을 두지 않는다 — 아직 어느 쪽인지 고르지 않았으므로 */
    document.body.classList.toggle('is-door', route === 'door');

    /* 화면 위 제목 — 게임 화면의 제목·설명은 게임 파일이 스스로 들고 있다.
     * (name 과 tagline) 그래서 게임이 늘어도 여기는 손대지 않는다. */
    var FIXED = {
      door:    [T('새록'), T('어느 쪽으로 들어가실까요')],
      home:    titles_default(),
      games:   [T('게임 고르기'), T('오늘은 무엇을 해 볼까요')],
      records: [T('나의 기록'), T('날짜별 점수를 모아 봅니다')]
    };
    var titles = FIXED[route] ||
      (Games[route] ? [Games[route].name, Games[route].tagline || ''] : titles_default());
    document.getElementById('appTitle').textContent = titles[0];
    document.getElementById('appSub').textContent = titles[1];

    view.innerHTML = '';
    view.scrollTop = 0;
    window.scrollTo(0, 0);

    if (route === 'door') renderDoor();
    else if (route === 'home') renderHome();
    else if (route === 'games') renderPicker();
    else if (route === 'records') renderRecords();
    else Games[route].mount(view);

    var reading = document.getElementById('readingArea');
    var korean = I18N.get() === 'ko';
    document.getElementById('guideNav').hidden = !korean || (route !== 'door' && route !== 'home');
    reading.innerHTML = '';
    if (korean && current && window.SaerokGuides[current]) {
      reading.innerHTML = '<details><summary>' + T('활동 방법과 자주 묻는 질문') + '</summary>' + window.SaerokGuides[current] + '</details>';
    } else if (korean && (route === 'door' || route === 'home')) {
      reading.innerHTML = '<h2><a href="/guides/">' + T('두뇌 건강 가이드') + '</a></h2><p>' + T('가족과 함께 푸는 방법과 일주일 활동 계획을 읽어 보세요.') + '</p>';
    }
    reading.hidden = !reading.innerHTML;
    location.hash = route;
  }
  function titles_default() {
    return mode() === 'play' ? [T('새록'), T('매일 10분, 두뇌 운동')]
                             : [T('새록'), T('매일 조금씩, 기억이 새록새록')];
  }

  /* ================= 입구 고르기 ================= */

  /* 두 입구를 처음 화면에 나란히 둔다. 버전이 바뀌면 한 번 더 고르게 한다.
     인지 훈련은 지금까지의 새록 그대로이고, 두뇌 게임은 누구나를 위한 새 입구다. */
  var DOOR_ART = {
    play: '<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round">' +
          '<rect x="9" y="9" width="30" height="30" rx="4"></rect><path d="M19 9v30M29 9v30M9 19h30M9 29h30"></path>' +
          '<rect x="20.5" y="20.5" width="7" height="7" rx="1.5" fill="#fff" stroke="none"></rect></svg>',
    care: '<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="#fff">' +
          '<path d="M45 80 Q40.8 58.8 22 48 Q26.2 69.3 45 80 Z" opacity=".55"></path>' +
          '<path d="M56 80 Q75.2 66.4 77 43 Q57.8 56.6 56 80 Z" opacity=".78"></path>' +
          '<path d="M50 81 Q61.5 49 50 17 Q38.5 49 50 81 Z"></path></g></svg>'
  };

  function renderDoor() {
    var door = function (m, who, name, desc, go) {
      var text = '<span class="doorcard__text">' +
        '<span class="doorcard__who">' + who + '</span>' +
        '<span class="doorcard__name">' + name + '</span>' +
        '<span class="doorcard__desc">' + desc + '</span>' +
      '</span>';
      var art = '<span class="doorcard__art">' + DOOR_ART[m] + '</span>';
      /* 두뇌 게임은 그림과 글을 한 줄에 묶어, 좁은 화면에서도 단추가 아래로 내려가게 한다 */
      var inner = m === 'play' ? '<span class="doorcard__main">' + art + text + '</span>' : art + text;
      return '<button class="doorcard doorcard--' + m + '" data-mode="' + m + '">' +
        inner + '<span class="doorcard__go">' + go + ' →</span>' +
      '</button>';
    };
    /* 이 홈페이지의 본래 목적은 인지 훈련이므로 위에 크게, 두뇌 게임은 아래에 작게 둔다 */
    view.innerHTML =
      '<section class="door">' +
        '<h2 class="door__h">' + T('무엇을 해 볼까요?') + '</h2>' +
        '<p class="door__lead">' + T('게임은 모두 무료이고, 가입하지 않아도 됩니다.') + '</p>' +
        '<div class="door__list">' +
          door('care', T('어르신 · 보호자 · 요양 기관'), T('어르신 인지 훈련'),
            T('큰 글씨로 편하게 보세요. 쉬운 단계부터 시작하거나 종이 문제지를 골라 보세요.'),
            T('인지 훈련 하기')) +
          '<a class="doorcard doorcard--play doorcard--paper" href="' + (I18N.get() === 'ko' ? '' : '/' + I18N.get()) + '/print/">' +
            '<span class="doorcard__main"><span class="doorcard__art" aria-hidden="true">A4</span><span class="doorcard__text">' +
            '<span class="doorcard__name">' + T('무료 A4 활동지') + '</span><span class="doorcard__desc">' +
            T('새 문제를 만들거나 준비된 PDF를 골라 인쇄하세요.') + '</span></span></span>' +
            '<span class="doorcard__go">' + T('활동지 보기') + ' →</span></a>' +
          door('play', T('누구나'), T('일반 두뇌 게임'),
            T('스도쿠·계산 퍼즐·미로 같은 퍼즐을 매일 10분씩. 날마다 바뀌는 오늘의 도전이 기다립니다.'),
            T('두뇌 게임 하기')) +
        '</div>' +
        '<p class="door__foot">' + T('나중에 설정(⚙)에서 언제든 바꾸실 수 있습니다. 점수 기록은 함께 쓰입니다.') + '</p>' +
      '</section>';

    view.querySelectorAll('[data-mode]').forEach(function (b) {
      b.addEventListener('click', function () { enterMode(b.dataset.mode); });
    });
  }

  /** 입구를 고른다. 게임 목록·색·글이 모두 달라지므로 처음부터 다시 연다. */
  function enterMode(m) {
    var same = mode() === m;              // 고르기 전에도 인지 훈련으로 열려 있다
    Store.setSetting('mode', m);
    Store.setSetting('entryRound', ENTRY_ROUND);   // 입구를 골랐음을 기억한다
    if (same) { go('home'); return; }
    location.hash = 'home';
    location.reload();
  }

  /* ================= 홈 ================= */

  /** 오늘 점수를 고리로 보여 준다.
   *
   * 고리는 '점수 대비 만점'이 아니라 **오늘 몇 종목을 했는가**를 나타낸다.
   * 게임이 계속 늘어나면 하루 만점도 끝없이 커져서 고리가 늘 텅 비어 보이기 때문이다.
   * 목표는 하루 GOAL 종목이고, 그 이상 하면 고리가 가득 찬다.
   */
  function progressRing(total) {
    var best = Store.dayBest();
    var doneCount = GAMES.filter(function (g) { return best[g] != null; }).length;
    var goal = Math.min(DAY_GOAL, GAMES.length);
    var pct = Math.max(0, Math.min(1, doneCount / goal));
    var R = 28, C = 2 * Math.PI * R;

    return '<div class="ring">' +
      '<svg class="ring__svg" width="72" height="72" viewBox="0 0 72 72" aria-label="' + T('오늘 {n}종목 완료', { n: doneCount }) + '">' +
        '<circle class="ring__track" cx="36" cy="36" r="' + R + '" fill="none" stroke-width="9"></circle>' +
        '<circle class="ring__fill" cx="36" cy="36" r="' + R + '" fill="none" stroke-width="9" stroke-linecap="round"' +
          ' stroke-dasharray="' + (C * pct).toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 36 36)"></circle>' +
        '<text class="ring__txt" x="36" y="41" text-anchor="middle">' + (doneCount >= goal ? T('다 함') : doneCount + '/' + goal) + '</text>' +
      '</svg>' +
      '<div class="ring__body">' +
        '<div class="today__score"><b>' + UI.comma(total) + ('</b><span>' + T('점') + '</span></div>') +
        '<p class="today__meta">' +
          (doneCount >= goal ? T('오늘 {n}종목 · 목표를 채우셨습니다', { n: doneCount })
                             : T('오늘 {n}종목 완료 · 목표 {g}종목', { n: doneCount, g: goal })) +
        '</p>' +
      '</div>' +
    '</div>';
  }

  /** 게임 한 칸. 홈과 '게임 고르기' 화면이 같은 모양을 쓴다. */
  function gameCard(g) {
    var G = Games[g];
    var s = Store.dayBest()[g];
    var resume = G.hasProgress();
    var sub = resume ? T('이어서 할 수 있어요') : (s != null ? T('오늘 최고 기록') : T('아직 안 하셨어요'));

    /* 오늘 한 게임은 칸 전체를 옅은 초록으로 물들인다 —
       기호를 없앤 대신 T('무엇을 했는지')가 한눈에 보이도록. */
    var state = s != null ? ' is-done' : (resume ? ' is-resume' : '');
    var right = s != null
      ? '<span class="gcard__go">' + UI.comma(s) + ('<small>' + T('점') + '</small></span>')
      : '<span class="gcard__go is-new' + (resume ? ' is-resume' : '') + '">' +
        (resume ? T('이어하기') : T('시작하기')) + '</span>';
    return '<button class="gcard' + state + '" data-go="' + g + '">' +
      '<span class="gcard__body">' +
        '<span class="gcard__name">' + G.name + '</span>' +
        '<span class="gcard__sub">' + sub + '</span>' +
      '</span>' + right +
    '</button>';
  }

  /** 홈에 올릴 몇 가지를 고른다 — 이어서 할 것 > 아직 안 한 것 > 이미 한 것 */
  function pickForHome(best) {
    var rank = function (g) {
      if (Games[g].hasProgress()) return 0;
      if (best[g] == null) return 1;
      return 2;
    };
    return GAMES.slice()
      .map(function (g, i) { return { g: g, r: rank(g), i: i }; })
      .sort(function (a, b) { return a.r - b.r || a.i - b.i; })
      .slice(0, wideScreen() ? GAMES.length : HOME_GAMES)
      .map(function (x) { return x.g; });
  }

  /* ================= 게임 고르기 ================= */

  function careGroups() {
    var groups = [
      [T('숫자와 계산'), 'math mathcross sudoku numrule clock', T('덧셈·뺄셈과 숫자 규칙')],
      [T('기억하기'), 'changedpic cupball cardmatch listen', T('그림 기억, 컵 속 공, 카드 짝 맞추기')],
      [T('말과 상식'), 'objectuse lifesteps wordsearch wordorder quiz', T('낱말 찾기, 단어 순서, 상식 퀴즈')],
      [T('찾고 비교하기'), 'spot shadow numpair numsearch shapecount', T('틀린 그림과 같은 모양·숫자 찾기')],
      [T('그리기와 길 찾기'), 'maze copyfig coloring dot2dot numpath altlink nonogram queens', T('점 잇기, 색칠하기, 미로 찾기')]
    ];
    var symbols = ['<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M8 7h8M8 12h2m4 0h2m-8 5h2m4 0h2"/>',
      '<path d="M4 7v5h5M4 12a8 8 0 1 1 2.4 5.7M12 7v5l3 2"/>',
      '<path d="M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3zM12 6v15"/>',
      '<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
      '<path d="m4 16 12-12 4 4L8 20l-5 1zM13 7l4 4"/>'];
    return groups.map(function (group, i) {
      var ids = group[1].split(' ').filter(function (id) { return GAMES.indexOf(id) >= 0; });
      if (!ids.length) return '';
      return '<details name="care-group" class="care-kind kind-' + i + '"><summary>' +
        '<span class="kind-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + symbols[i] + '</svg></span>' +
        '<span class="kind-copy"><strong>' + group[0] + '</strong><span class="kind-desc">' + group[2] + '</span></span>' +
        '</summary><div class="gamelist">' + ids.map(gameCard).join('') + '</div></details>';
    }).join('');
  }

  function renderPicker() {
    var best = Store.dayBest();
    var done = GAMES.filter(function (g) { return best[g] != null; }).length;

    view.innerHTML =
      '<section class="picker">' +
        '<p class="picker__lead">' + T('오늘 <b>{n}가지</b>를 하셨습니다.', { n: done }) + ' ' +
          (T('골고루 하실수록 좋습니다.') + '</p>') +
        (mode() === 'care' ? careGroups() : '<div class="gamelist">' + GAMES.map(gameCard).join('') + '</div>') +
        ('<p class="tipline">' + T('게임은 앞으로 계속 늘어납니다.') + '<br>' + T('새 게임이 생기면 이 화면에 나타납니다.') + '</p>') +
      '</section>';

    view.querySelectorAll('[data-go]').forEach(function (b) {
      b.addEventListener('click', function () { go(b.dataset.go); });
    });
  }

  /* 새록 유튜브 채널(새록퀴즈) — 2026-11-13 사용자가 열어 홈에 소개하기로 함.
     2026-11-14 채널 이름이 「새록새록퀴즈」→「새록퀴즈」로 바뀌었다. 주소는 @이름 대신
     채널 고유 번호(UC…)로 적는다 — 이름·@주소를 또 바꿔도 링크가 끊기지 않는다.
     영상이 한국어뿐이라 한국어 화면에서만 보인다. 새 창으로 열어 새록 화면은 그대로 남긴다.
     홈 하단의 상품 링크 안내문 바로 위에 둔다. */
  var YT_URL = 'https://www.youtube.com/channel/UCYP6EIWB2qyx0W5QAFOnasA';
  function ytCard() {
    if (I18N.get() !== 'ko') return '';
    /* 유튜브 채널 배너를 본떠 글자로 그린다 — 그림을 붙이면 휴대폰에서 글씨가 깨알만 해지고,
       입구마다 바탕색(초록·남색)을 바꿀 수 없다. 바탕색은 css 가 입구(data-mode)를 보고 고른다. */
    return '<a class="ytban" href="' + YT_URL + '" target="_blank" rel="noopener"' +
        ' aria-label="' + T('유튜브 새록퀴즈 채널 열기') + '">' +
      '<span class="ytban__spark ytban__spark--a" aria-hidden="true">✦</span>' +
      '<span class="ytban__spark ytban__spark--b" aria-hidden="true">✦</span>' +
      /* 새록 새싹 잎을 크게, 옅게 — 채널 배너의 지구본·전구 자리 */
      '<svg class="ytban__leaf" viewBox="0 0 100 100" aria-hidden="true"><g fill="#fff">' +
        '<path d="M45 80 Q40.8 58.8 22 48 Q26.2 69.3 45 80 Z" opacity=".55"></path>' +
        '<path d="M56 80 Q75.2 66.4 77 43 Q57.8 56.6 56 80 Z" opacity=".78"></path>' +
        '<path d="M50 81 Q61.5 49 50 17 Q38.5 49 50 81 Z"></path></g></svg>' +
      '<span class="ytban__body">' +
        '<span class="ytban__kicker">' +
          '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="1.5" y="4.5" width="21" height="15" rx="4.5" fill="#FF3B30"></rect><path d="M10 8.6v6.8l5.8-3.4z" fill="#fff"></path></svg>' +
          T('새록 유튜브 채널') +
        '</span>' +
        '<span class="ytban__title">' + T('새록퀴즈') + '</span>' +
        '<span class="ytban__pill">' + T('역사 · 과학 · 우리말 · 상식 · 기억력 게임') + '</span>' +
        '<span class="ytban__tag">' + T('보고, 맞히고, 머리가 새록새록 깨어나는 시간') + '</span>' +
      '</span>' +
      '<span class="ytban__go">' +
        '<span class="ytban__play" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M8 5.5v13l11-6.5z" fill="currentColor"></path></svg></span>' +
        '<span class="ytban__golbl">' + T('영상 보기') + '</span>' +
      '</span>' +
    '</a>';
  }

  function healthLinks() {
    var locale = I18N.get() === 'ko' ? '' : '&amp;locale=' + I18N.get();
    return '<section class="health-home" aria-labelledby="health-title">' +
      '<div class="health-heading"><h2 id="health-title">' + T('인지 건강 자료') + '</h2></div>' +
      '<div class="health-shortcuts">' +
        '<a class="health-shortcut health-shortcut--video" href="health/?kind=video' + locale + '">' +
          '<span class="health-icon"><span class="health-youtube" aria-hidden="true"></span></span>' +
          '<span><strong>' + T('관련 영상 보기') + '</strong><small>' + T('유튜브 · 전문의 인터뷰와 건강강좌') + '</small></span>' +
          '<span class="health-chevron" aria-hidden="true">›</span></a>' +
        '<a class="health-shortcut" href="health/?kind=article' + locale + '">' +
          '<span class="health-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          '<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zm0 0v14M6 9h3m6 0h3M6 13h3m6 0h3"/></svg></span>' +
          '<span><strong>' + T('관련 글 읽기') + '</strong><small>' + T('인지 건강에 관한 글을 읽어보세요') + '</small></span>' +
          '<span class="health-chevron" aria-hidden="true">›</span></a>' +
      '</div></section>';
  }

  function renderHome() {
    var today = Store.dayKey();
    var best = Store.dayBest(today);
    var total = Store.dayTotal(today);
    var lbl = Store.labelOf(today);
    var streak = Store.streak();

    var days = Store.lastDays(7);
    var chartData = days.map(function (k) {
      var l = Store.labelOf(k);
      return { label: l.weekday, value: Store.dayTotal(k), today: k === today };
    });
    var chartMax = Math.max(1000, Math.max.apply(null, chartData.map(function (d) { return d.value; })));

    var play = mode() === 'play';
    /* 두뇌 게임 입구는 '오늘의 도전' 셋을 먼저 보이고, 넓은 화면이면 나머지를 그 아래에 둔다 */
    var homeList = play ? dailyPicks() : pickForHome(best);
    var restList = play && wideScreen()
      ? GAMES.filter(function (g) { return homeList.indexOf(g) < 0; }) : [];
    var shown = homeList.length + restList.length;

    view.innerHTML =
      '<section class="home">' +

        introCard() +

        /* 점수 칸을 홀쭉하게 줄이고, 오른쪽에 「문제 인쇄」를 나란히 둔다 —
           종이로 푸는 분들이 화면 맨 아래까지 내려가지 않게 하기 위해서다.
           두뇌 게임 입구에는 종이 문제지를 두지 않는다 (2026-11-01 사용자가 정함).
           인쇄 칸은 그대로 그리고 css 가 감춘다 — 아래의 단추 연결을 갈라 쓰지 않으려고. */
        '<div class="today-row">' +
          '<div class="card card--today">' +
            '<div class="today__head">' +
              '<span class="today__date">' + lbl.text + '</span>' +
              (streak > 0 ? '<span class="badge">' + T('연속 {n}일째', { n: streak }) + '</span>' : ('<span class="badge badge--soft">' + T('오늘 시작해요') + '</span>')) +
            '</div>' +
            progressRing(total) +
          '</div>' +
          '<button class="printcard" id="hmPrint">' +
            '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
              '<path d="M6 9V3h12v6"></path>' +
              '<path d="M6 18H4.5A1.5 1.5 0 0 1 3 16.5v-5A2.5 2.5 0 0 1 5.5 9h13A2.5 2.5 0 0 1 21 11.5v5a1.5 1.5 0 0 1-1.5 1.5H18"></path>' +
              '<rect x="6" y="14" width="12" height="7" rx="1"></rect>' +
            '</svg>' +
            '<span class="printcard__name">' + T('문제 인쇄') + '</span>' +
            '<span class="printcard__sub">' + T('A4 인쇄 · PDF 저장') + '</span>' +
            '<span class="printcard__note">' + T('매번 새 문제가 나옵니다.') + '</span>' +
          '</button>' +
        '</div>' +

        (!play && I18N.get() === 'ko'
          ? '<section class="card winter-class-card"><div><h2>' + T('주간보호센터 인지활동 수업 책자') + '</h2><p>' +
            T('《겨울 추억》 활동지·정답지·수업 진행 순서를 한 권에 담았습니다.') + '</p><strong>' +
            T('1일차 견본 무료 · 30일치 PDF 3,000원') + '</strong></div><a class="btn btn--primary" href="/winter-class/">' +
            T('무료 견본과 책자 보기') + '</a></section>' : '') +
        (play
          ? '<h2 class="sec">' + T('오늘의 도전') + '<span class="sec__note">' + T('날마다 바뀝니다') + '</span></h2>'
          : '<div class="home-game-heading"><h2 class="sec">' + T('게임 고르기') + '</h2><p>' +
            T('오늘 해 보고 싶은 놀이를 골라 보세요.') + '</p></div>') +
        (play ? '<div class="gamelist">' + homeList.map(gameCard).join('') + '</div>' : careGroups()) +
        (restList.length
          ? '<h2 class="sec">' + T('나머지 게임') + '</h2>' +
            '<div class="gamelist">' + restList.map(gameCard).join('') + '</div>'
          : '') +
        (play && shown < GAMES.length
          ? '<button class="btn btn--ghost btn--wide" id="hmMore">' + T('게임 모두 보기 ({n}가지)', { n: GAMES.length }) + '</button>'
          : '') +

        ('<h2 class="sec">' + T('최근 일주일') + '</h2>') +
        '<div class="card">' +
          UI.barChart(chartData, chartMax) +
          ('<p class="card__foot">' + T('막대는 그날의 총점입니다. 같은 게임을 여러 번 하면 가장 높은 점수만 더해집니다.') + '</p>') +
        '</div>' +
        (!play ? healthLinks() : '') +

        '<div class="row2 home-actions">' +
          ('<button class="btn btn--ghost" id="hmRules">' + T('점수 규칙 한눈에') + '</button>') +
          ('<button class="btn btn--ghost" id="hmRecords">' + T('기록 자세히') + '</button>') +
        '</div>' +

        (play ? '<p class="tipline">' + T('오늘의 도전은 날마다 바뀝니다. 내일 또 만나요.') + '</p>' : '') +
        /* 다른 입구로 가는 길 — 잘못 들어오신 분이 설정을 뒤지지 않아도 되게 */
        '<button type="button" class="home-door doorcard--' + (play ? 'care' : 'play') + '" id="hmDoor">' +
          '<span class="home-door__icon" aria-hidden="true">' + DOOR_ART[play ? 'care' : 'play'] + '</span><strong>' +
          (play ? T('어르신용 인지 훈련으로 가기') : T('누구나 하는 두뇌 게임으로 가기')) +
          '</strong><span aria-hidden="true">→</span></button>' +
        /* 개인정보 처리방침 — 애드센스 심사가 첫 화면에서 찾는다 (2026-11-19) */
        '<a class="linkbtn" href="' + (I18N.get() === 'ko' ? '' : '/' + I18N.get()) + '/privacy/">' + T('개인정보 처리방침') + '</a>' +
        /* 쿠팡 파트너스 — 넓은 화면은 맨 위 단추(Shop.top) + 여기 알림 한 줄,
           휴대폰은 여기 카드(알림 문구 포함). 어느 쪽을 보일지는 css 가 화면 너비로 고른다. */
        Shop.card(mode()) + ytCard() +
        '<div class="home-foot">' + Shop.note() +
          (Suggest.ready() ? '<button class="linkbtn" id="hmSuggest">' + T('건의하기') + '</button>' : '') +
        '</div>' +
      '</section>';

    view.querySelectorAll('[data-go]').forEach(function (b) {
      b.addEventListener('click', function () { go(b.dataset.go); });
    });
    var ax = view.querySelector('#hmAboutX');
    if (ax) ax.addEventListener('click', function () {
      Store.setSetting(play ? 'introPlayDone' : 'introDone', true);
      renderHome();
    });
    view.querySelector('#hmDoor').addEventListener('click', function () { enterMode(play ? 'care' : 'play'); });
    var mb = view.querySelector('#hmMore');
    if (mb) mb.addEventListener('click', function () { go('games'); });
    view.querySelector('#hmRules').addEventListener('click', function () { showRules('all'); });
    view.querySelector('#hmRecords').addEventListener('click', function () { go('records'); });
    view.querySelector('#hmPrint').addEventListener('click', function () { Print.mixedDialog(); });
    var sg = view.querySelector('#hmSuggest');
    if (sg) sg.addEventListener('click', function () { Suggest.open(); });
    var ab = view.querySelector('#hmAbout');
    if (ab) ab.addEventListener('click', function () { location.href = aboutHref(); });
  }

  /* ================= 기록 ================= */

  function renderRecords() {
    var st = Store.stats();
    var today = Store.dayKey();
    var days14 = Store.lastDays(14);
    var chartData = days14.map(function (k) {
      var l = Store.labelOf(k);
      return { label: l.date, value: Store.dayTotal(k), today: k === today };
    });
    var chartMax = Math.max(1000, Math.max.apply(null, chartData.map(function (d) { return d.value; })));

    var all = Store.allRecords();
    var keys = Object.keys(all).sort().reverse().slice(0, 60);

    view.innerHTML =
      '<section class="records">' +

        '<div class="stats">' +
          '<div class="stat"><b>' + UI.comma(st.plays) + ('</b><span>' + T('총 판수') + '</span></div>') +
          '<div class="stat"><b>' + UI.comma(st.days) + ('</b><span>' + T('플레이한 날') + '</span></div>') +
          '<div class="stat"><b>' + UI.comma(Store.streak()) + ('</b><span>' + T('연속 일수') + '</span></div>') +
          '<div class="stat"><b>' + UI.comma(st.avg) + ('</b><span>' + T('판당 평균') + '</span></div>') +
        '</div>' +

        ('<h2 class="sec">' + T('최근 2주 총점') + '</h2>') +
        '<div class="card">' + UI.barChart(chartData, chartMax) + '</div>' +

        ('<h2 class="sec">' + T('게임별 최고 기록') + '</h2>') +
        '<div class="card bestlist">' +
          GAMES.map(function (g) {
            var b = Store.bestEver(g);
            var s = st.byGame[g] || { plays: 0, sum: 0, best: 0 };
            return '<div class="bestrow">' +
              '<span class="bestrow__name">' + Games[g].name +
                '<em>' + (s.plays ? T('{p}판 · 평균 {avg}점', { p: s.plays, avg: Math.round(s.sum / s.plays) }) : T('기록 없음')) + '</em></span>' +
              '<span class="bestrow__score">' + (b ? UI.comma(b.score) + '<em>' + T('점 · {m}/{d}', { m: Store.labelOf(b.day).month, d: Store.labelOf(b.day).date }) + '</em>' : '—') + '</span>' +
            '</div>';
          }).join('') +
        '</div>' +

        ('<h2 class="sec">' + T('날짜별 기록') + '</h2>') +
        (keys.length ? '<div class="daylist">' + keys.map(dayBlock).join('') + '</div>'
                     : ('<div class="card empty">' + T('아직 기록이 없습니다.') + '<br>' + T('게임을 한 판 해 보세요.') + '</div>')) +

        '<div class="row2">' +
          ('<button class="btn btn--ghost" id="rcExport">' + T('기록 내보내기') + '</button>') +
          ('<button class="btn btn--ghost" id="rcImport">' + T('기록 가져오기') + '</button>') +
        '</div>' +
        '<div class="row2">' +
          ('<button class="btn btn--ghost btn--danger" id="rcReset">' + T('기록 지우기') + '</button>') +
        '</div>' +
        '<input type="file" id="rcFile" accept="application/json,.json" hidden>' +
      '</section>';

    view.querySelectorAll('.day__head').forEach(function (h) {
      h.addEventListener('click', function () { h.parentElement.classList.toggle('is-open'); });
    });
    view.querySelector('#rcExport').addEventListener('click', exportRecords);
    view.querySelector('#rcImport').addEventListener('click', function () { view.querySelector('#rcFile').click(); });
    view.querySelector('#rcFile').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      var fr = new FileReader();
      fr.onload = function () {
        try {
          var n = Store.importJSON(String(fr.result));
          UI.toast(n ? n + T('판의 기록을 불러왔습니다.') : T('새로 불러올 기록이 없습니다.'));
          renderRecords();
        } catch (err) {
          UI.modal({
            title: T('기록 가져오기'),
            body: ('<p class="modal__msg">' + T('파일을 읽지 못했습니다.') + '<br>') + UI.esc(err.message || '') + '</p>',
            actions: [{ label: T('닫기'), kind: 'accent' }]
          });
        }
      };
      fr.readAsText(f);
      e.target.value = '';
    });
    view.querySelector('#rcReset').addEventListener('click', function () {
      UI.confirm(T('기록 지우기'), T('지금까지의 모든 점수 기록이 사라집니다. 정말 지울까요?'), function () {
        Store.resetRecords();
        UI.toast(T('기록을 모두 지웠습니다.'));
        renderRecords();
      }, T('모두 지우기'));
    });
  }

  function dayBlock(key) {
    var lbl = Store.labelOf(key);
    var list = Store.dayRecords(key).slice().reverse();
    var total = Store.dayTotal(key);
    var best = Store.dayBest(key);

    return '<div class="day' + (key === Store.dayKey() ? ' is-open' : '') + '">' +
      '<button class="day__head">' +
        '<span class="day__date">' + lbl.text + '</span>' +
        '<span class="day__count">' +
          T('{n}종목', { n: GAMES.filter(function (g) { return best[g] != null; }).length }) +
        '</span>' +
        '<span class="day__total">' + UI.comma(total) + (T('점') + '</span>') +
      '</button>' +
      '<ul class="day__list">' +
        list.map(function (r) {
          var t = new Date(r.at);
          var hh = String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0');
          return '<li>' +
            '<span class="rec__name">' + (Games[r.game] ? Games[r.game].name : r.game) +
              '<em>' + UI.esc(r.difficulty) + ' · ' + hh + ' · ' + UI.fmtTime(r.duration) + '</em></span>' +
            '<span class="rec__score">' + UI.comma(r.score) + '</span>' +
          '</li>';
        }).join('') +
      '</ul>' +
    '</div>';
  }

  function exportRecords() {
    var text = Store.exportJSON();
    var name = T('새록-기록-{d}.json', { d: Store.dayKey() });
    try {
      var blob = new Blob([text], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      UI.toast(T('기록 파일을 내려받았습니다.'));
    } catch (e) {
      UI.modal({
        title: T('기록 내보내기'),
        body: ('<p class="modal__msg">' + T('아래 내용을 복사해 보관하세요.') + '</p><textarea class="export" readonly>') + UI.esc(text) + '</textarea>',
        actions: [{ label: T('닫기'), kind: 'accent' }]
      });
    }
  }

  /* ================= 규칙 / 게임 전환 / 설정 ================= */

  function rulesTable(g) {
    return '<h3 class="rules__h">' + Games[g].rules.title + '</h3>' +
      '<table class="rules"><tbody>' +
      Games[g].rules.lines.map(function (l) {
        return '<tr><th>' + UI.esc(l[0]) + '</th><td>' + UI.esc(l[1]) + '</td></tr>';
      }).join('') +
      '</tbody></table>';
  }

  function showRules(which) {
    var body = which === 'all'
      ? '<p class="modal__msg">' + T('모든 게임이 <b>기본 1,000점 만점</b>이고, 어려운 난이도를 고르면 보너스가 더해집니다. 하루 만점은 {n}점입니다.', { n: UI.comma(MAX_DAY) }) + '</p>' +
        GAMES.map(rulesTable).join('') +
        ('<p class="modal__msg small">' + T('같은 게임을 여러 번 해도 그날 총점에는 <b>가장 높은 점수</b>만 반영됩니다. 판마다의 기록은 모두 남습니다.') + '</p>')
      : rulesTable(which);

    UI.modal({ title: which === 'all' ? T('점수 규칙') : '', body: body, actions: [{ label: T('닫기'), kind: 'accent' }] });
  }

  /* 게임을 나타내는 작은 그림. 게임 파일의 art 를 그대로 쓴다.
     art 가 없는 게임은 동그라미 하나로 대신한다 — 화면이 비지 않게. */
  var RECORDS_ART = '<path d="M4 20V10M10 20V4M16 20v-7M4 20h16"/>';
  function gameArt(g) {
    var d = g === 'records' ? RECORDS_ART : (Games[g] && Games[g].art);
    if (!d) d = '<circle cx="12" cy="12" r="7"/>';
    return '<svg class="switcher__art" viewBox="0 0 24 24" aria-hidden="true" fill="none" ' +
      'stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  }

  function gameSwitcher(from) {
    /* 하던 게임도 목록에 남겨 둔다 — 눌러 들어가면 단계 고르는 화면이 나와서
       단계를 바꿔 다시 시작할 수 있다. */
    var others = GAMES.concat(['records']);
    var body = '<div class="switcher">' + others.map(function (g) {
      var name = g === 'records' ? T('나의 기록') : Games[g].name;
      var sub = g === 'records' ? T('날짜별 점수 보기')
        : g === from ? T('단계 다시 고르기')
        : (Games[g].hasProgress() ? T('진행 중인 판이 있습니다') : T('새로 시작하기'));
      return '<button class="switcher__item" data-go="' + g + '">' +
        '<span class="switcher__txt">' + name + '<em>' + sub + '</em></span>' +
        gameArt(g) + '</button>';
    }).join('') + '</div>';

    var m = UI.modal({
      title: T('어디로 갈까요?'),
      body: body,
      actions: [{ label: T('계속 하기'), kind: 'accent' }]
    });
    m.card.querySelectorAll('[data-go]').forEach(function (b) {
      b.addEventListener('click', function () { m.close(); go(b.dataset.go); });
    });
  }

  function showSettings() {
    var s = Store.settings();
    var body =
      '<div class="settings">' +
        '<div class="set">' +
          '<span class="set__lbl">' + T('입구') + '</span>' +
          '<div class="seg" id="setMode">' +
            [['play', T('두뇌 게임')], ['care', T('인지 훈련')]].map(function (o) {
              return '<button data-v="' + o[0] + '"' + (mode() === o[0] ? ' class="is-on"' : '') + '>' + o[1] + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="set">' +
          '<span class="set__lbl">' + T('언어') + '</span>' +
          '<div class="seg" id="setLang">' +
            I18N.langs.map(function (o) {
              return '<button data-v="' + o.code + '"' + (I18N.get() === o.code ? ' class="is-on"' : '') +
                '>' + o.name + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="set">' +
          ('<span class="set__lbl">' + T('글씨 크기') + '</span>') +
          '<div class="seg" id="setFs">' +
            [['md', T('보통')], ['lg', T('크게')], ['xl', T('아주 크게')]].map(function (o) {
              return '<button data-v="' + o[0] + '"' + (s.fontScale === o[0] ? ' class="is-on"' : '') + '>' + o[1] + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
        /* 마우스 화살표는 마우스가 있는 기기(컴퓨터)에서만 나온다 —
           손가락으로 누르는 휴대폰·태블릿에는 화살표가 없어 고를 것이 없다. */
        (hasMouse() ? ('<div class="set">' +
          ('<span class="set__lbl">' + T('마우스 화살표') + '</span>') +
          '<div class="seg" id="setCur">' +
            [['md', T('보통')], ['lg', T('크게')]].map(function (o) {
              return '<button data-v="' + o[0] + '"' + ((s.cursor || 'lg') === o[0] ? ' class="is-on"' : '') + '>' + o[1] + '</button>';
            }).join('') +
          '</div>' +
        '</div>') : '') +
        '<div class="set">' +
          ('<span class="set__lbl">' + T('소리') + '</span>') +
          '<div class="seg" id="setSound">' +
            '<button data-v="on"' + (s.sound ? ' class="is-on"' : '') + ('>' + T('켜기') + '</button>') +
            '<button data-v="off"' + (!s.sound ? ' class="is-on"' : '') + ('>' + T('끄기') + '</button>') +
          '</div>' +
        '</div>' +
        '<div class="set">' +
          ('<span class="set__lbl">' + T('버전') + '</span>') +
          '<span class="set__ver">' + APP_VERSION + '</span>' +
        '</div>' +
        (Suggest.ready() ? ('<button class="btn btn--ghost" id="setSuggest">' + T('건의하기') + '</button>') : '') +
        ('<button class="btn btn--ghost" id="setUpdate">' + T('최신 버전으로 새로 받기') + '</button>') +
        ('<p class="modal__msg small">' + T('기록은 이 기기 안에만 저장됩니다. 앱을 지우거나 브라우저 기록을 삭제하면 점수도 함께 사라지니, 필요하면') + ' <b>' + T('기록 내보내기') + '</b>' + T('로 파일을 보관하세요. (새로 받아도 점수는 지워지지 않습니다.)') + '</p>') +
      '</div>';

    var m = UI.modal({ title: T('설정'), body: body, actions: [{ label: T('닫기'), kind: 'accent' }] });

    m.card.querySelectorAll('#setLang button').forEach(function (b) {
      b.addEventListener('click', function () {
        if (I18N.get() === b.dataset.v) return;
        Store.setSetting('lang', b.dataset.v);
        /* 게임 이름·설명은 파일을 처음 읽을 때 정해지므로 화면만 다시 그려서는 안 바뀐다.
           통째로 다시 열어야 모든 글이 새 말로 바뀐다. 점수 기록은 그대로 남는다. */
        location.reload();
      });
    });

    m.card.querySelectorAll('#setMode button').forEach(function (b) {
      b.addEventListener('click', function () {
        if (mode() === b.dataset.v) return;
        m.close();
        enterMode(b.dataset.v);
      });
    });

    m.card.querySelectorAll('#setFs button').forEach(function (b) {
      b.addEventListener('click', function () {
        Store.setSetting('fontScale', b.dataset.v);
        applySettings();
        m.card.querySelectorAll('#setFs button').forEach(function (x) { x.classList.remove('is-on'); });
        b.classList.add('is-on');
      });
    });
    m.card.querySelectorAll('#setCur button').forEach(function (b) {
      b.addEventListener('click', function () {
        Store.setSetting('cursor', b.dataset.v);
        applySettings();
        m.card.querySelectorAll('#setCur button').forEach(function (x) { x.classList.remove('is-on'); });
        b.classList.add('is-on');
      });
    });
    var sgb = m.card.querySelector('#setSuggest');
    if (sgb) sgb.addEventListener('click', function () { m.close(); Suggest.open(); });
    m.card.querySelector('#setUpdate').addEventListener('click', forceUpdate);

    m.card.querySelectorAll('#setSound button').forEach(function (b) {
      b.addEventListener('click', function () {
        Store.setSetting('sound', b.dataset.v === 'on');
        if (b.dataset.v === 'on') UI.beep('ok');
        m.card.querySelectorAll('#setSound button').forEach(function (x) { x.classList.remove('is-on'); });
        b.classList.add('is-on');
      });
    });
  }

  function applySettings() {
    document.documentElement.dataset.fs = Store.settings().fontScale || 'md';
    document.documentElement.dataset.cursor = Store.settings().cursor || 'lg';
    document.documentElement.dataset.mode = mode();     // 두뇌 게임 입구는 포인트 색이 다르다
  }

  function hasMouse() {
    return !!(window.matchMedia && window.matchMedia('(pointer: fine)').matches);
  }

  /** 서버에서 새 파일을 받아 온다. 점수 기록은 건드리지 않는다.
   *
   * 중요: 저장해 둔 파일을 먼저 지우면 안 된다.
   * 서버에 연결되지 않는 상태에서 지워 버리면 새로 받지도 못하고
   * 저장본까지 사라져 앱이 아예 열리지 않게 된다.
   * 그래서 '연결 확인 → 서비스워커 갱신 → 다시 열기' 순서로만 진행한다.
   * (옛 파일은 새 파일을 다 받은 뒤에 서비스워커가 알아서 정리한다.)
   */
  function forceUpdate() {
    UI.toast(T('연결을 확인하는 중입니다…'), 3000);

    fetch('./index.html?probe=' + Date.now(), { cache: 'no-store' })
      .then(function (res) {
        if (!res || !res.ok) throw new Error('unreachable');

        var step = navigator.serviceWorker
          ? navigator.serviceWorker.getRegistrations().then(function (rs) {
              return Promise.all(rs.map(function (r) { return r.update(); }));
            })['catch'](function () { /* 갱신에 실패해도 다시 열기는 한다 */ })
          : Promise.resolve();

        return step.then(function () {
          var base = location.href.split('#')[0].split('?')[0];
          location.replace(base + '?u=' + Date.now() + '#home');
        });
      })['catch'](function () {
        UI.modal({
          title: T('지금은 새로 받을 수 없습니다'),
          body: ('<p class="modal__msg">' + T('인터넷에 연결되어 있지 않거나, 앱을 내려받은 주소에 연결할 수 없습니다.')) +
                ('<br><br>' + T('걱정하지 않으셔도 됩니다.') + ' <b>' + T('지금 저장된 것으로 게임은 그대로 하실 수 있고, 점수도 안전합니다.') + '</b>') +
                (' ' + T('나중에 인터넷이 연결된 뒤 다시 눌러 주세요.') + '</p>'),
          actions: [{ label: T('확인'), kind: 'accent' }]
        });
      });
  }

  /* ================= 시작 ================= */

  /* index.html 에 박혀 있는 글(아래 탭·브라우저 제목·설명)을 고른 말로 바꾼다 */
  function localizeShell() {
    var TABS = { home: T('홈'), games: T('게임 고르기'), records: T('나의 기록') };
    document.querySelectorAll('.tab').forEach(function (t) {
      var lbl = t.querySelector('.tab__lbl');
      if (lbl && TABS[t.dataset.route]) lbl.textContent = T(TABS[t.dataset.route]);
    });
    var inst = document.getElementById('btnInstall');
    if (inst) {
      inst.querySelector('.appbar__inst-txt').textContent = T('앱 설치');
      inst.setAttribute('aria-label', T('앱으로 설치하기'));
    }
    var ts = document.getElementById('topShop');
    if (ts) ts.innerHTML = Shop.top();    // 한국어가 아니면 빈칸 → go 가 감춘 채로 둔다
    var play = mode() === 'play';
    document.title = play ? T('새록 · 두뇌 게임') : T('새록 · 두뇌 훈련');
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', play
      ? T('스도쿠·계산 퍼즐·미로 등 날마다 바뀌는 두뇌 게임을 무료로. 가입 없이 바로 시작하고, 날짜별 점수가 기록됩니다.')
      : T('스도쿠, 숫자 계산, 미로찾기를 화면이나 A4 활동지로 즐기세요. 화면에서 푼 게임의 점수는 날짜별로 기록됩니다.'));
  }

  /** 처음 한 번(또는 ENTRY_ROUND 를 올렸을 때) 대문에서 입구를 고른다. 점수·다른 설정은 그대로 둔다.
      검색·공유 주소에 ?mode= 가 있으면 해당 입구로 바로 들어간다. */
  function settleMode() {
    var q = /[?&]mode=(play|care)\b/.exec(location.search);
    if (q) {
      Store.setSetting('mode', q[1]);
      Store.setSetting('entryRound', ENTRY_ROUND);
      /* 주소에서 mode 를 지운다 — 남아 있으면 설정에서 입구를 바꿔 다시 열 때 도로 이 입구가 된다 */
      if (window.history && history.replaceState) {
        var rest = location.search.replace(/([?&])mode=(play|care)\b&?/, '$1').replace(/[?&]$/, '');
        try { history.replaceState(null, '', location.pathname + rest + location.hash); } catch (e) {}
      }
      return;
    }
    var st = Store.settings();
    NEED_ENTRY = (st.entryRound || (st.entryVersion ? 1 : 0)) < ENTRY_ROUND;
    if (NEED_ENTRY) return;
    if (Store.settings().mode) return;
    if (Object.keys(Store.allRecords()).length || Store.settings().introDone) Store.setSetting('mode', 'care');
  }


  function init() {
    view = document.getElementById('view');
    settleMode();
    relist();                            // 말은 js/i18n.js 에서 이미 정해졌다
    localizeShell();
    applySettings();

    document.querySelectorAll('.tab').forEach(function (t) {
      t.addEventListener('click', function () { go(t.dataset.route); });
    });
    document.getElementById('btnBack').addEventListener('click', function () { go('home'); });
    document.getElementById('btnSettings').addEventListener('click', showSettings);
    document.getElementById('btnInstall').addEventListener('click', showInstall);
    syncInstallBtn();

    // 화면을 벗어날 때 진행 상황을 저장한다
    window.addEventListener('pagehide', function () { if (current && Games[current]) Games[current].unmount(); });
    document.addEventListener('visibilitychange', function () {
      if (!current || !Games[current]) return;
      if (document.hidden) Games[current].unmount();
      else if (document.getElementById('modalRoot').hidden) Games[current].mount(view);
    });

    /* 넓은 화면 기준을 넘나들면 홈에 보여 줄 개수가 달라지므로 다시 그린다 */
    if (window.matchMedia) {
      var mq = window.matchMedia('(min-width: 1100px)');
      var onWide = function () { if (here === 'home') renderHome(); };
      if (mq.addEventListener) mq.addEventListener('change', onWide);
      else if (mq.addListener) mq.addListener(onWide);
    }

    var start = (location.hash || '').replace('#', '');
    if (['door', 'home', 'records'].concat(GAMES).indexOf(start) < 0) start = 'home';
    /* 게임으로 바로 들어오는 주소(#sudoku 등)는 고르기를 건너뛴다 — 핀·검색 페이지에서 온 분 */
    if (start === 'home' && (NEED_ENTRY || !Store.settings().mode)) start = 'door';
    if (start === 'door' || start === 'home') {
      if (new URLSearchParams(location.search).get('worksheet') === 'new') {
        go('home');
        Print.mixedDialog();
        return;
      }
    }
    go(start);
    if (new URLSearchParams(location.search).get('contact') === '1' && Suggest.ready()) Suggest.open();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  return {
    go: go, showRules: showRules, gameSwitcher: gameSwitcher, showSettings: showSettings,
    version: function () { return APP_VERSION; },
    MAX_PER_GAME: MAX_PER_GAME, MAX_DAY: MAX_DAY
  };
})();
