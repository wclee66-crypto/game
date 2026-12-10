/* 새록 — 인쇄(PDF 저장)
 *
 * 화면용 게임과는 별개로, 연필로 풀 수 있는 A4 문제지를 만든다.
 * 시간·힌트·실수 같은 화면용 정보는 넣지 않고 문제만 크게 담는다.
 *
 * 인쇄 창에서 프린터를 'Microsoft Print to PDF'(윈도우) 나 'PDF로 저장'(크롬·엣지)으로
 * 바꾸면 종이 대신 PDF 파일이 된다. 창 모양은 브라우저마다 달라서 둘 다 안내한다.
 */
window.Print = (function () {

  function esc(s) { return UI.esc(s); }

  function sheetHead(title, level, sub) {
    return '<div class="ps-head">' +
      '<div class="ps-head__left">' +
        '<span class="ps-title">' + esc(title) + '<em>' + esc(level) + '</em></span>' +
      '</div>' +
      ('<div class="ps-name">' + T('이름') + ' <span class="ps-blank"></span> ' + T('날짜') + ' <span class="ps-blank ps-blank--sm"></span></div>') +
    '</div>' +
    (sub ? '<p class="ps-sub">' + esc(sub) + '</p>' : '');
  }

  /* ---------------- 스도쿠 ---------------- */

  /** b = {n, br, bc} 판 모양, cells = 채울 값 */
  function sudokuGrid(b, cells, opts) {
    opts = opts || {};
    var N = b.n;
    var out = '<table class="ps-sd" style="--pn:' + N + '"><tbody>';
    for (var r = 0; r < N; r++) {
      out += '<tr>';
      for (var c = 0; c < N; c++) {
        var i = r * N + c;
        var cls = [];
        if (c % b.bc === b.bc - 1 && c !== N - 1) cls.push('br');
        if (r % b.br === b.br - 1 && r !== N - 1) cls.push('bb');
        var v = cells[i];
        var given = opts.givens ? opts.givens[i] : v;
        if (opts.answer && !given) cls.push('ans');     // 정답지에서 채워 넣은 칸
        out += '<td class="' + cls.join(' ') + '">' + (v ? v : '') + '</td>';
      }
      out += '</tr>';
    }
    return out + '</tbody></table>';
  }

  function sudokuSheets(o) {
    var pages = [];
    for (var n = 0; n < o.count; n++) {
      var made = Games.sudoku.makeForPrint(o.level);
      pages.push('<section class="ps-sheet">' +
        sheetHead(T('스도쿠'), made.levelName + (o.count > 1 ? ' · ' + T('{n}번', { n: n + 1 }) : ''),
          T('가로줄·세로줄·굵은 네모 칸마다 1부터 {n}까지 한 번씩만 들어갑니다.', { n: made.n })) +
        sudokuGrid(made, made.puzzle) +
      '</section>');

      if (o.answer) {
        pages.push('<section class="ps-sheet ps-sheet--ans">' +
          sheetHead(T('스도쿠 정답'), made.levelName + (o.count > 1 ? ' · ' + T('{n}번', { n: n + 1 }) : ''), '') +
          sudokuGrid(made, made.solution, { givens: made.puzzle, answer: true }) +
        '</section>');
      }
    }
    return pages.join('');
  }

  /* ---------------- 낱말찾기 ---------------- */

  function wsGrid(b, marked) {
    var out = '<table class="ps-ws" style="--n:' + b.size + '"><tbody>';
    for (var r = 0; r < b.size; r++) {
      out += '<tr>';
      for (var c = 0; c < b.size; c++) {
        var i = r * b.size + c;
        out += '<td' + (marked && marked[i] ? ' class="ans"' : '') + '>' + esc(b.grid[i]) + '</td>';
      }
      out += '</tr>';
    }
    return out + '</tbody></table>';
  }

  function wsWords(b) {
    return '<ul class="ps-ws-words">' +
      b.placed.map(function (p) { return '<li>' + esc(p.word) + '</li>'; }).join('') +
    '</ul>';
  }

  function wordsearchSheets(o) {
    var pages = [];
    for (var n = 0; n < o.count; n++) {
      var b = Games.wordsearch.makeForPrint(o.level, o.themeId);
      pages.push('<section class="ps-sheet">' +
        sheetHead(T('낱말찾기'), (T('주제') + ' ') + b.theme + (o.count > 1 ? ' · ' + T('{n}번', { n: n + 1 }) : ''),
          T('아래 낱말을 글자판에서 찾아 동그라미를 치세요. 가로·세로·대각선 모두 있습니다.')) +
        wsWords(b) +
        wsGrid(b) +
      '</section>');

      if (o.answer) {
        var marked = {};
        b.placed.forEach(function (p) { p.cells.forEach(function (i) { marked[i] = true; }); });
        pages.push('<section class="ps-sheet ps-sheet--ans">' +
          sheetHead(T('낱말찾기 정답'), (T('주제') + ' ') + b.theme + (o.count > 1 ? ' · ' + T('{n}번', { n: n + 1 }) : ''), '') +
          wsWords(b) +
          wsGrid(b, marked) +
        '</section>');
      }
    }
    return pages.join('');
  }

  /* ---------------- 숫자 계산 ---------------- */

  /** 숫자와 기호를 칸마다 놓아 같은 위치의 숫자·기호·답칸이 세로로 맞게 한다. */
  function mathRow(it, ans) {
    var parts = it.q.split(' ');
    if (!it.noeq) parts.push('=', '□');
    return '<li>' + parts.map(function (part, index) {
      var col = part === '=' ? ' pm-equals' : (index === parts.length - 1 ? ' pm-result' : '');
      if (part === '□') {
        return '<span class="pm-box' + col + (ans != null ? ' pm-a' : '') + '">' +
          (ans != null ? esc(ans) : '') + '</span>';
      }
      return '<span class="pm-q' + col + '">' + esc(part) + '</span>';
    }).join('') + '</li>';
  }

  function mathSheets(o) {
    var pages = [];
    for (var n = 0; n < o.count; n++) {
      var b = Games.math.makeForPrint(o.level, 30);   /* 두 칸 × 열다섯 줄 — 한 장이 꽉 찬다 */
      var list = '<ol class="ps-math ps-math--calc' + (o.level === 'hard' ? ' ps-math--chain' : '') + '">';
      var body = list + b.items.map(function (it) {
        return mathRow(it);
      }).join('') + '</ol>';

      pages.push('<section class="ps-sheet ps-sheet--left">' +
        sheetHead(T('숫자 계산'), b.levelName + (o.count > 1 ? ' · ' + T('{n}번', { n: n + 1 }) : ''),
          T('빈칸에 답을 적으세요.')) +
        body +
      '</section>');

      if (o.answer) {
        pages.push('<section class="ps-sheet ps-sheet--left ps-sheet--ans">' +
          sheetHead(T('숫자 계산 정답'), b.levelName + (o.count > 1 ? ' · ' + T('{n}번', { n: n + 1 }) : ''), '') +
          list + b.items.map(function (it) {
            return mathRow(it, it.a);
          }).join('') + '</ol>' +
        '</section>');
      }
    }
    return pages.join('');
  }

  /* ---------------- 단어 순서 바로잡기 ---------------- */

  /** 한 줄 = 뒤섞인 낱말 · 화살표 · 답 쓸 네모
   *  종이에서는 연필로 쓰면 되므로, 화면에서 쓰는 '고를 글자'는 넣지 않는다. */
  function woRows(items, answer) {
    return '<table class="ps-wo"><tbody>' + items.map(function (it) {
      var boxes = it.w.split('').map(function (ch) {
        return '<span class="pw-box' + (answer ? ' ans' : '') + '">' + (answer ? esc(ch) : '') + '</span>';
      }).join('');
      /* 영어처럼 긴 낱말은 네모를 작게 — 한 줄에 다 안 들어가면 두 줄로 꺾여 A4 를 넘친다 */
      var len = it.w.length;
      return '<tr' + (len >= 8 ? ' class="is-xlong"' : len >= 6 ? ' class="is-long"' : '') + '>' +
        '<td class="pw-q">' + esc(it.s) + '</td>' +
        '<td class="pw-arrow">···▸</td>' +
        '<td class="pw-a">' + boxes + '</td>' +
      '</tr>';
    }).join('') + '</tbody></table>';
  }

  function wordorderSheets(o) {
    var pages = [];
    for (var n = 0; n < o.count; n++) {
      var b = Games.wordorder.makeForPrint(o.level, 10);

      pages.push('<section class="ps-sheet">' +
        sheetHead(T('단어 순서 바로잡기'), b.levelName + (o.count > 1 ? ' · ' + T('{n}번', { n: n + 1 }) : ''),
          T('글자 순서가 뒤섞인 낱말입니다. 바른 순서로 오른쪽 네모에 한 글자씩 적으세요.')) +
        woRows(b.items, false) +
      '</section>');

      if (o.answer) {
        pages.push('<section class="ps-sheet ps-sheet--ans">' +
          sheetHead(T('단어 순서 정답'), b.levelName + (o.count > 1 ? ' · ' + T('{n}번', { n: n + 1 }) : ''), '') +
          woRows(b.items, true) +
        '</section>');
      }
    }
    return pages.join('');
  }

  /* ---------------- 틀린그림찾기 ---------------- */

  /** 두 그림을 위아래로 놓는다. 정답지에는 다른 곳에 번호와 동그라미가 붙는다. */
  function spotPanel(b, body, marks, cap) {
    return '<figure class="ps-sp">' +
      '<figcaption>' + esc(cap) + '</figcaption>' +
      '<svg viewBox="0 0 ' + b.w + ' ' + b.h + '" xmlns="http://www.w3.org/2000/svg">' +
        body + (marks || '') +
      '</svg>' +
    '</figure>';
  }

  function spotSheets(o) {
    var pages = [];
    for (var n = 0; n < o.count; n++) {
      var b = Games.spot.makeForPrint(o.level);
      var no = o.count > 1 ? ' · ' + T('{n}번', { n: n + 1 }) : '';

      pages.push('<section class="ps-sheet">' +
        sheetHead(T('틀린그림찾기'), b.levelName + no,
          T('두 그림을 견주어 보고, 모양이 다른 곳 {n}군데를 찾아 동그라미를 치세요.', { n: b.count })) +
        spotPanel(b, b.first, '', T('첫째 그림')) +
        spotPanel(b, b.second, '', T('둘째 그림')) +
      '</section>');

      if (o.answer) {
        pages.push('<section class="ps-sheet ps-sheet--ans">' +
          sheetHead(T('틀린그림찾기 정답'), b.levelName + no, '') +
          spotPanel(b, b.first, b.marksA, T('첫째 그림')) +
          spotPanel(b, b.second, b.marksB, T('둘째 그림')) +
        '</section>');
      }
    }
    return pages.join('');
  }

  /* ---------------- 색칠 공부 ---------------- */

  /** 도안 한 장.
   *  fills 를 주면 그 색으로 칠해진 그림이 된다.
   *  아직 안 칠한 칸에는 번호를 남긴다 — 칠하다 만 그림을 종이로 이어서 칠할 수 있도록.
   */
  function coloringSvg(pic, fills, showNums) {
    var s = '<svg class="ps-cl" viewBox="' + pic.viewBox + '" xmlns="http://www.w3.org/2000/svg">';
    pic.regions.forEach(function (r, i) {
      var c = fills ? fills[i] : 0;
      s += '<path d="' + r.d + '" fill="' + (c ? PICTURES.hexOf(c) : '#FFFFFF') +
           '" stroke="#000" stroke-width="0.45" stroke-linejoin="round"></path>';
    });
    (pic.strokes || []).forEach(function (d) {
      s += '<path d="' + d + '" fill="none" stroke="#000" stroke-width="0.45"></path>';
    });
    if (showNums) {
      pic.regions.forEach(function (r, i) {
        if (fills && fills[i]) return;                 // 이미 칠한 칸에는 번호를 적지 않는다
        s += '<text x="' + r.x + '" y="' + r.y + '" class="ps-cl-num">' + r.c + '</text>';
      });
    }
    return s + '</svg>';
  }

  /** 아래쪽 색깔표 — 1:빨강 / 2:노랑 … */
  function coloringLegend(pic) {
    return '<p class="ps-cl-legend">' +
      pic.colors.map(function (n) {
        return '<span><i style="background:' + PICTURES.hexOf(n) + '"></i>' + n + ':' + PICTURES.nameOf(n) + '</span>';
      }).join('') + '</p>';
  }

  function coloringSheet(pic, fills, noNumbers, title, tag, answer) {
    /* 번호를 적는 것이 뜻이 있는가 — '마음대로 칠하기'로 만든 그림에는 번호가 없다 */
    var showNums = !noNumbers;
    var left = 0;
    if (showNums) {
      pic.regions.forEach(function (r, i) { if (!fills || !fills[i]) left++; });
    }

    if (!title) {
      title = !fills ? T('색칠 공부') : (left ? T('칠하던 그림') : T('내가 칠한 그림'));
    }
    var sub = !fills
      ? (noNumbers ? T('마음대로 색을 골라 칠해 보세요.')
                   : T('칸마다 적힌 번호를 보고, 아래 색깔표대로 칠하세요.'))
      : (left ? T('남은 {n}칸은 번호대로 칠해 보세요.', { n: left }) : '');

    return '<section class="ps-sheet ps-sheet--cl' + (answer ? ' ps-sheet--ans' : '') + '">' +
      sheetHead(title, pic.name + (tag || ''), sub) +
      coloringSvg(pic, fills, showNums) +
      (left ? coloringLegend(pic) : '') +
    '</section>';
  }

  function coloringSheets(o) {
    var pages = [];
    for (var n = 0; n < o.count; n++) {
      var pic = Games.coloring.makeForPrint(o.level, o.picId);
      var no = o.count > 1 ? ' · ' + T('{n}번', { n: n + 1 }) : '';
      pages.push(coloringSheet(pic, null, false, T('색칠 공부'), no));
      if (o.answer) {
        pages.push(coloringSheet(pic, pic.regions.map(function (r) { return r.c; }), false, T('완성 견본'), no, true));
      }
    }
    return pages.join('');
  }

  /** 화면에서 칠하던 그림을 그대로 인쇄한다 */
  function coloringNow(pic, fills, noNumbers) {
    printHtml(coloringSheet(pic, fills, noNumbers));
  }

  /* ---------------- 여러 게임 섞어 뽑기 ---------------- */

  /** 종이로 뽑을 수 있는 게임 목록 (지금 고른 말로 할 수 있는 것만) */
  function printable() {
    var out = [];
    var mode = Store.settings().mode === 'play' ? 'play' : 'care';
    Object.keys(window.Games).forEach(function (id) {
      var G = window.Games[id];
      if (!G.makeForPrint || !SHEETS[id]) return;
      if (G.modes && G.modes.indexOf(mode) < 0) return;
      var L = G.langs;
      if (L && L.indexOf(I18N.get()) < 0) return;      /* 그 말로 못 하는 게임은 뺀다 */
      out.push(id);
    });
    return out;
  }

  /** 매수만큼 '서로 다른 게임'을 골라 한 장씩 만든다.
   *  같은 게임을 여러 장 뽑는 것이 아니라, 종목을 돌아가며 뽑는다.
   *  게임 수보다 많이 뽑으면 한 바퀴 더 돈다 (문제는 그때마다 새로 만들어진다). */
  function mixedSheets(o) {
    var ids = printable();
    if (!ids.length) return '';

    var order = [], i;
    if (o.game !== 'mixed' && SHEETS[o.game]) {
      for (i = 0; i < o.count; i++) order.push(o.game);   /* 한 종목만 여러 장 */
    } else {
      /* 짝 맞추기는 푸는 문제지가 아니라 오려 쓰는 카드라 섞어 뽑기에는 넣지 않는다 */
      var pool = ids.filter(function (id) { return id !== 'cardmatch'; });
      var bag = pool.slice();                             /* 종목을 돌아가며 */
      while (order.length < o.count) {
        if (!bag.length) bag = pool.slice();
        order.push(bag.splice(Math.floor(Math.random() * bag.length), 1)[0]);
      }
    }

    return order.map(function (id) {
      var G = window.Games[id];
      var lv = o.level;
      if (!G.levels || !G.levels[lv]) {                /* 그 게임에 없는 단계면 가운데 단계로 */
        var ord = G.levelOrder || Object.keys(G.levels || {});
        lv = ord[Math.min(ord.length - 1, 2)];
      }
      return SHEETS[id]({ level: lv, count: 1, answer: o.answer, picId: o.game === 'coloring' ? o.picId : 'random' });
    }).join('');
  }

  /** 홈의 '문제 인쇄' — 여러 종목을 섞어 한 묶음으로 */
  function mixedDialog() {
    var ids = printable();
    if (!ids.length) { UI.toast(T('지금 언어로 인쇄할 수 있는 게임이 없습니다.')); return; }

    var pick = { game: 'mixed', level: 'easy', count: 4, answer: false, picId: 'random' };
    var LV = [
      ['step1', T('1단계')], ['step2', T('2단계')], ['easy', T('3단계')],
      ['normal', T('4단계')], ['hard', T('5단계')]
    ];
    /* 무엇을 뽑을지부터 고른다 — 섞어서, 또는 한 종목만 */
    var GM = [['mixed', T('섞어서')]].concat(ids.map(function (id) {
      return [id, window.Games[id].name];
    }));
    var seasonal = [['random', T('아무거나')]].concat(PICTURES.list.filter(function (p) {
      return p.seasonal;
    }).map(function (p) { return [p.id, p.name]; }));

    var body =
      '<p class="modal__msg">' +
        T('연필로 풀 수 있는 <b>A4 문제지</b>를 만듭니다. 매번 새 문제가 나옵니다.') +
      '</p>' +
      '<p class="modal__msg small">' + T('종이에 찍지 않고 <b>PDF 파일로 저장</b>하시려면, 인쇄 창의 <b>프린터</b>를 <b>“Microsoft Print to PDF”</b> 또는 <b>“PDF로 저장”</b>으로 바꾸고 인쇄를 누르세요.') + '</p>' +
      '<div class="settings">' +
        ('<div class="set set--stack"><span class="set__lbl">' + T('무엇을') + '</span>') + seg('mxGame', GM, pick.game) +
          '<span class="set__hint" id="mxHint">' + T('“섞어서”는 한 장에 한 종목씩 돌아가며 나옵니다.') + '</span></div>' +
        '<div class="set set--stack" id="mxColoring" hidden><span class="set__lbl">' + T('크리스마스 도안') + '</span>' +
          seg('mxPic', seasonal, pick.picId) + '</div>' +
        ('<div class="set set--stack"><span class="set__lbl">' + T('난이도') + '</span>') + seg('mxLevel', LV, pick.level) + '</div>' +
        ('<div class="set set--stack"><span class="set__lbl">' + T('장수') + '</span>') +
          seg('mxCount', [['2', T('2장')], ['4', T('4장')], ['6', T('6장')], ['10', T('10장')]], '4') + '</div>' +
        ('<div class="set"><span class="set__lbl">' + T('정답지') + '</span>') +
          seg('mxAns', [['no', T('없이')], ['yes', T('함께')]], 'no') + '</div>' +
        issuerField() +
      '</div>';

    var m = UI.modal({
      title: T('문제 인쇄'),
      body: body,
      actions: [
        { label: T('취소') },
        { label: T('만들기'), kind: 'accent', onClick: function () {
          printHtml(mixedSheets(pick), m.card.querySelector('.print-issuer').value);
        } }
      ]
    });

    function bind(id, fn) {
      m.card.querySelectorAll('#' + id + ' button').forEach(function (b) {
        b.addEventListener('click', function () {
          m.card.querySelectorAll('#' + id + ' button').forEach(function (x) { x.classList.remove('is-on'); });
          b.classList.add('is-on');
          fn(b.dataset.v);
        });
      });
    }
    bind('mxGame', function (v) {
      pick.game = v;
      m.card.querySelector('#mxColoring').hidden = v !== 'coloring';
      var h = m.card.querySelector('#mxHint');
      if (h) h.textContent = (v === 'mixed')
        ? T('“섞어서”는 한 장에 한 종목씩 돌아가며 나옵니다.')
        : v === 'coloring' ? T('도안을 고르거나 “아무거나”로 뽑아 보세요.')
          : T('{name}만 장수만큼 인쇄합니다. 문제는 장마다 다릅니다.', { name: window.Games[v].name });
    });
    bind('mxPic', function (v) { pick.picId = v; });
    bind('mxLevel', function (v) { pick.level = v; });
    bind('mxCount', function (v) { pick.count = +v; });
    bind('mxAns', function (v) { pick.answer = (v === 'yes'); });
  }

  /* ---------------- 인쇄 실행 ---------------- */

  /** 게임마다 문제지를 만드는 함수 — 새 게임을 지원할 때 여기에 한 줄 더한다 */
  /* ---------------- 도형 세기 ---------------- */

  function shapecountSheets(o) {
    var pages = [];
    for (var n = 0; n < o.count; n++) {
      var b = Games.shapecount.makeForPrint(o.level, 6);
      var no = o.count > 1 ? ' · ' + T('{n}번', { n: n + 1 }) : '';

      /* 문제지와 정답지가 같은 그림을 쓴다 — b 를 한 번만 만든다 */
      var grid = function (withAns) {
        return '<div class="ps-scgrid">' + b.items.map(function (it, i) {
          return '<div class="ps-scitem">' + it.svg +
            '<p class="ps-scq">' + (i + 1) + '. ' + esc(it.q) + ' ' +
            '<span class="ps-scbox' + (withAns ? ' ps-a' : '') + '">' + (withAns ? it.a : '') + '</span></p></div>';
        }).join('') + '</div>';
      };

      pages.push('<section class="ps-sheet">' +
        sheetHead(T('도형 세기'), b.levelName + no,
          T('그림마다 묻는 도형이 몇 개인지 세어 네모 칸에 적으세요.')) +
        grid(false) +
      '</section>');

      if (o.answer) {
        pages.push('<section class="ps-sheet ps-sheet--ans">' +
          sheetHead(T('도형 세기 정답'), b.levelName + no, '') +
          grid(true) +
        '</section>');
      }
    }
    return pages.join('');
  }

  /* ---------------- 시계 보기 ---------------- */

  function clockSheets(o) {
    var pages = [];
    for (var n = 0; n < o.count; n++) {
      var b = Games.clock.makeForPrint(o.level, 6);
      var no = o.count > 1 ? ' · ' + T('{n}번', { n: n + 1 }) : '';

      /* 문제지와 정답지가 같은 시계를 쓴다 — b 를 한 번만 만든다 */
      var grid = function (withAns) {
        return '<div class="ps-ckgrid">' + b.items.map(function (it, i) {
          return '<div class="ps-ckitem">' + it.svg +
            '<p class="ps-ckq">' + (i + 1) + '. ' +
            (withAns ? '<span class="ps-cka">' + esc(it.a) + '</span>' : esc(T('__ 시 __ 분'))) +
            '</p></div>';
        }).join('') + '</div>';
      };

      pages.push('<section class="ps-sheet">' +
        sheetHead(T('시계 보기'), b.levelName + no,
          T('시계가 가리키는 시각을 빈칸에 적으세요.')) +
        grid(false) +
      '</section>');

      if (o.answer) {
        pages.push('<section class="ps-sheet ps-sheet--ans">' +
          sheetHead(T('시계 보기 정답'), b.levelName + no, '') +
          grid(true) +
        '</section>');
      }
    }
    return pages.join('');
  }

  /* ---------------- 그림자 맞추기 ---------------- */
  /* 한 장에 넉 문제 — 보기가 여덟 개까지도 나오므로 한 줄에 하나씩(세로로) 쌓는다.
     보기마다 번호를 붙여, 종이에서는 그 번호를 네모 칸에 적게 한다. */
  function shadowSheets(o) {
    var pages = [];
    for (var n = 0; n < o.count; n++) {
      var b = Games.shadow.makeForPrint(o.level, 4);
      var no = o.count > 1 ? ' · ' + T('{n}번', { n: n + 1 }) : '';

      var list = function (withAns) {
        return '<div class="ps-sdlist">' + b.items.map(function (it, i) {
          return '<div class="ps-sditem">' +
            '<div class="ps-sdhead">' +
              '<span class="ps-sdno">' + (i + 1) + '.</span>' +
              it.targetSvg +
              '<span class="ps-sdbox' + (withAns ? ' ps-a' : '') + '">' + (withAns ? it.a : '') + '</span>' +
            '</div>' +
            '<div class="ps-sdopts">' + it.opts.map(function (svg, k) {
              return '<span class="ps-sdopt">' + svg + '<em>' + (k + 1) + '</em></span>';
            }).join('') + '</div>' +
          '</div>';
        }).join('') + '</div>';
      };

      pages.push('<section class="ps-sheet">' +
        sheetHead(T('그림자 맞추기'), b.levelName + no,
          T('맨 앞 그림과 똑같은 모양의 그림자를 찾아, 그 번호를 네모 칸에 적으세요.')) +
        list(false) +
      '</section>');

      if (o.answer) {
        pages.push('<section class="ps-sheet ps-sheet--ans">' +
          sheetHead(T('그림자 맞추기 정답'), b.levelName + no, '') +
          list(true) +
        '</section>');
      }
    }
    return pages.join('');
  }

  /* ---------------- 숫자 찾기 ---------------- */

  /** 숫자판 한 장을 SVG 로 */
  function nsSvg(grid, size) {
    var u = 20, W = size * u, out = [], i, r, c;
    var fs = size >= 6 ? 8.5 : size >= 5 ? 9.5 : 11;
    for (i = 0; i < grid.length; i++) {
      r = Math.floor(i / size); c = i % size;
      out.push('<rect x="' + (c * u) + '" y="' + (r * u) + '" width="' + u + '" height="' + u + '" fill="none" stroke="#000" stroke-width="1"/>');
      out.push('<text x="' + (c * u + u / 2) + '" y="' + (r * u + u / 2 + fs * 0.36) + '" text-anchor="middle" font-size="' + fs +
        '" font-weight="800" fill="#000">' + grid[i] + '</text>');
    }
    return '<svg class="ps-nssvg" viewBox="-1 -1 ' + (W + 2) + ' ' + (W + 2) + '" xmlns="http://www.w3.org/2000/svg">' + out.join('') + '</svg>';
  }

  /* 정답지는 만들지 않는다 — 답이 '숫자를 차례대로'라서 적을 것이 없고,
     이은 선을 그려 보았더니 실뭉치처럼 얽혀 아무것도 알아볼 수 없었다. */
  function numsearchSheets(o) {
    var pages = [];
    for (var n = 0; n < o.count; n++) {
      var b = Games.numsearch.makeForPrint(o.level, 4);
      var no = o.count > 1 ? ' · ' + T('{n}번', { n: n + 1 }) : '';
      var last = b.size * b.size;

      pages.push('<section class="ps-sheet">' +
        sheetHead(T('숫자 찾기'), b.levelName + no,
          b.rev ? T('{n}부터 거꾸로 1까지 차례대로 찾아 연필로 이으세요.', { n: last })
                : T('1부터 {n}까지 차례대로 찾아 연필로 이으세요.', { n: last })) +
        '<div class="ps-nsgrid">' + b.grids.map(function (g, i) {
          return '<div class="ps-nsitem">' +
            '<p class="ps-nsq">' + (i + 1) + '. ' +
              esc(b.rev ? T('{n} → 1', { n: last }) : T('1 → {n}', { n: last })) + '</p>' +
            nsSvg(g, b.size) +
            '</div>';
        }).join('') + '</div>' +
      '</section>');
    }
    return pages.join('');
  }

  /* ---------------- 번갈아 잇기 ---------------- */

  /** 판 한 장을 SVG 로 — 숫자는 동그라미, 글자는 (옅게 칠한) 네모라 흑백으로 인쇄해도 구별된다 */
  function alSvg(grid, size) {
    var u = 20, W = size * u, out = [], i, r, c, v, cx, cy;
    var fs = size >= 6 ? 8.5 : size >= 5 ? 9.5 : 11;
    for (i = 0; i < grid.length; i++) {
      r = Math.floor(i / size); c = i % size; v = grid[i];
      if (!v) continue;
      cx = c * u + u / 2; cy = r * u + u / 2;
      if (v > 0) out.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + (u / 2 - 1.2) + '" fill="none" stroke="#000" stroke-width="1"/>');
      else out.push('<rect x="' + (c * u + 1.6) + '" y="' + (r * u + 1.6) + '" width="' + (u - 3.2) + '" height="' + (u - 3.2) +
        '" rx="2.5" fill="#E8E8E8" stroke="#000" stroke-width="1.3"/>');
      out.push('<text x="' + cx + '" y="' + (cy + fs * 0.36) + '" text-anchor="middle" font-size="' + fs +
        '" font-weight="800" fill="#000">' + esc(Games.altlink.label(v)) + '</text>');
    }
    return '<svg class="ps-nssvg" viewBox="-1 -1 ' + (W + 2) + ' ' + (W + 2) + '" xmlns="http://www.w3.org/2000/svg">' + out.join('') + '</svg>';
  }

  /* 정답지는 만들지 않는다 — 숫자 찾기와 같다. 답이 '번갈아 차례대로'라서 적을 것이 없다. */
  function altlinkSheets(o) {
    var pages = [];
    for (var n = 0; n < o.count; n++) {
      var b = Games.altlink.makeForPrint(o.level, 4);
      var no = o.count > 1 ? ' · ' + T('{n}번', { n: n + 1 }) : '';
      pages.push('<section class="ps-sheet">' +
        sheetHead(T('번갈아 잇기'), b.levelName + no,
          T('숫자(동그라미)와 글자(네모)를 번갈아 차례대로 찾아 연필로 이으세요.')) +
        '<div class="ps-nsgrid">' + b.grids.map(function (g, i) {
          return '<div class="ps-nsitem">' +
            '<p class="ps-nsq">' + (i + 1) + '. ' + esc(Games.altlink.rule()) + '</p>' +
            alSvg(g, b.size) +
            '</div>';
        }).join('') + '</div>' +
      '</section>');
    }
    return pages.join('');
  }

  /* ---------------- 규칙 찾기 ---------------- */

  /** 숫자 배열 한 줄 — 빈칸 자리만 네모 상자(pm-box, 숫자 계산과 같은 모양)로 그린다 */
  function nrRow(it, showAns) {
    return '<li style="--nr-cells:' + it.seq.length + '">' + it.seq.map(function (v, i) {
      var cell = i === it.blank
        ? '<span class="pm-box' + (showAns ? ' pm-a' : '') + '">' + (showAns ? it.a : '') + '</span>'
        : '<span class="pm-q">' + v + '</span>';
      return '<span class="pnr-cell">' + cell + '</span>';
    }).join('') + '</li>';
  }

  function numruleSheets(o) {
    var pages = [];
    for (var n = 0; n < o.count; n++) {
      var b = Games.numrule.makeForPrint(o.level, 20);   /* 두 칸 × 열 줄 */
      var no = o.count > 1 ? ' · ' + T('{n}번', { n: n + 1 }) : '';

      pages.push('<section class="ps-sheet ps-sheet--left">' +
        sheetHead(T('규칙 찾기'), b.levelName + no, T('빈칸에 들어갈 숫자를 적으세요.')) +
        '<ol class="ps-math ps-nr">' + b.items.map(function (it) { return nrRow(it); }).join('') + '</ol>' +
      '</section>');

      if (o.answer) {
        pages.push('<section class="ps-sheet ps-sheet--left ps-sheet--ans">' +
          sheetHead(T('규칙 찾기 정답'), b.levelName + no, '') +
          '<ol class="ps-math ps-nr">' + b.items.map(function (it) { return nrRow(it, true); }).join('') + '</ol>' +
        '</section>');
      }
    }
    return pages.join('');
  }

  /* ---------------- 숫자 짝 찾기 ---------------- */

  /** 네모난 판이 아니라 cols 줄짜리 판이라 nsSvg 와 따로 둔다.
   *  mark 에 든 자리는 배경을 옅은 초록으로 물들인다 — 정답지에서 짝을 보여 줄 때 쓴다. */
  function npSvg(grid, cols, mark) {
    var u = 20, rows = Math.ceil(grid.length / cols), W = cols * u, H = rows * u;
    var out = [], i, r, c;
    for (i = 0; i < grid.length; i++) {
      r = Math.floor(i / cols); c = i % cols;
      if (mark && mark.indexOf(i) >= 0) {
        out.push('<rect x="' + (c * u) + '" y="' + (r * u) + '" width="' + u + '" height="' + u + '" fill="#E2F4EB"/>');
      }
      out.push('<rect x="' + (c * u) + '" y="' + (r * u) + '" width="' + u + '" height="' + u + '" fill="none" stroke="#000" stroke-width="1"/>');
      out.push('<text x="' + (c * u + u / 2) + '" y="' + (r * u + u / 2 + 3.6) + '" text-anchor="middle" font-size="9.5" font-weight="800" fill="#000">' + grid[i] + '</text>');
    }
    return '<svg class="ps-npsvg" viewBox="-1 -1 ' + (W + 2) + ' ' + (H + 2) + '" xmlns="http://www.w3.org/2000/svg">' + out.join('') + '</svg>';
  }

  /** 판에서 두 번씩 나오는 숫자의 자리를 찾는다 — 정답지 색칠에 쓴다 */
  function npPairIdx(grid) {
    var idx = [];
    grid.forEach(function (v, i) {
      if (grid.indexOf(v) !== i || grid.lastIndexOf(v) !== i) idx.push(i);
    });
    return idx;
  }

  function numpairSheets(o) {
    var pages = [];
    for (var n = 0; n < o.count; n++) {
      var b = Games.numpair.makeForPrint(o.level, 4);
      var no = o.count > 1 ? ' · ' + T('{n}번', { n: n + 1 }) : '';

      pages.push('<section class="ps-sheet">' +
        sheetHead(T('숫자 짝 찾기'), b.levelName + no,
          T('똑같은 숫자가 두 번 나오는 자리를 찾아 두 칸 모두 동그라미 치세요. ({n}쌍)', { n: b.pairs })) +
        '<div class="ps-npgrid">' + b.grids.map(function (g, i) {
          return '<div class="ps-npitem"><p class="ps-npq">' + (i + 1) + '.</p>' + npSvg(g, b.cols) + '</div>';
        }).join('') + '</div>' +
      '</section>');

      if (o.answer) {
        pages.push('<section class="ps-sheet ps-sheet--ans">' +
          sheetHead(T('숫자 짝 찾기 정답'), b.levelName + no, '') +
          '<div class="ps-npgrid">' + b.grids.map(function (g, i) {
            return '<div class="ps-npitem"><p class="ps-npq">' + (i + 1) + '.</p>' + npSvg(g, b.cols, npPairIdx(g)) + '</div>';
          }).join('') + '</div>' +
        '</section>');
      }
    }
    return pages.join('');
  }

  /* ---------------- 숫자 이어가기 ---------------- */

  /** 빈칸은 큰 네모만 남기고, 정답지에는 길의 모든 숫자를 넣는다. */
  function ntSvg(b, answer) {
    var u = 18, n = b.n, W = n * u, out = [], i, r, c, v;
    var fs = n >= 7 ? 7.5 : 9;
    for (i = 0; i < b.answer.length; i++) {
      r = Math.floor(i / n); c = i % n; v = answer ? b.answer[i] : b.shown[i];
      if (answer && !b.shown[i]) out.push('<rect x="' + (c * u) + '" y="' + (r * u) + '" width="' + u + '" height="' + u + '" fill="#E2F4EB"/>');
      out.push('<rect x="' + (c * u) + '" y="' + (r * u) + '" width="' + u + '" height="' + u + '" fill="none" stroke="#000" stroke-width="1"/>');
      if (v) out.push('<text x="' + (c * u + u / 2) + '" y="' + (r * u + u / 2 + fs * .36) + '" text-anchor="middle" font-size="' + fs + '" font-weight="800" fill="#000">' + v + '</text>');
    }
    return '<svg class="ps-ntsvg" viewBox="-1 -1 ' + (W + 2) + ' ' + (W + 2) + '" xmlns="http://www.w3.org/2000/svg">' + out.join('') + '</svg>';
  }
  function numpathSheets(o) {
    var pages = [];
    for (var n = 0; n < o.count; n++) {
      var b = Games.numpath.makeForPrint(o.level, 4);
      var no = o.count > 1 ? ' · ' + T('{n}번', { n: n + 1 }) : '';
      pages.push('<section class="ps-sheet">' + sheetHead(T('숫자 이어가기'), b.levelName + no, T('1부터 마지막 숫자까지 가로·세로로 맞닿게 빈칸을 채우세요.')) + '<div class="ps-ntgrid">' + b.boards.map(function (q, i) { return '<div class="ps-ntitem"><p class="ps-ntq">' + (i + 1) + '.</p>' + ntSvg(q, false) + '</div>'; }).join('') + '</div></section>');
      if (o.answer) pages.push('<section class="ps-sheet ps-sheet--ans">' + sheetHead(T('숫자 이어가기 정답'), b.levelName + no, '') + '<div class="ps-ntgrid">' + b.boards.map(function (q, i) { return '<div class="ps-ntitem"><p class="ps-ntq">' + (i + 1) + '.</p>' + ntSvg(q, true) + '</div>'; }).join('') + '</div></section>');
    }
    return pages.join('');
  }

  /* ---------------- 점 잇기 ---------------- */

  function dot2dotSheets(o) {
    var pages = [];
    for (var n = 0; n < o.count; n++) {
      var b = Games.dot2dot.makeForPrint(o.level);
      var no = o.count > 1 ? ' · ' + T('{n}번', { n: n + 1 }) : '';

      pages.push('<section class="ps-sheet">' +
        sheetHead(T('점 잇기'), b.levelName + no,
          T('1부터 순서대로 점을 연필로 이으세요. 마지막 점은 1번과 이으면 그림이 완성됩니다.')) +
        '<div class="ps-ddwrap">' + b.body + '</div>' +
      '</section>');

      if (o.answer) {
        pages.push('<section class="ps-sheet ps-sheet--ans">' +
          sheetHead(T('점 잇기 정답'), b.levelName + no, '') +
          '<div class="ps-ddwrap">' + b.answer + '</div>' +
        '</section>');
      }
    }
    return pages.join('');
  }

  /* ---------------- 따라 그리기 ---------------- */

  function copyfigSheets(o) {
    var pages = [];
    for (var n = 0; n < o.count; n++) {
      var b = Games.copyfig.makeForPrint(o.level);
      var no = o.count > 1 ? ' · ' + T('{n}번', { n: n + 1 }) : '';

      pages.push('<section class="ps-sheet">' +
        sheetHead(T('따라 그리기'), b.levelName + no,
          T('왼쪽 그림을 보고 오른쪽 점판에 똑같이 그려 보세요.')) +
        '<div class="ps-cfwrap">' + b.body + '</div>' +
      '</section>');

      if (o.answer) {
        pages.push('<section class="ps-sheet ps-sheet--ans">' +
          sheetHead(T('따라 그리기 정답'), b.levelName + no, '') +
          '<div class="ps-cfwrap">' + b.answer + '</div>' +
        '</section>');
      }
    }
    return pages.join('');
  }

  /* ---------------- 계산 퍼즐 ---------------- */

  function mathcrossSheets(o) {
    var pages = [];
    for (var n = 0; n < o.count; n++) {
      var b = Games.mathcross.makeForPrint(o.level);
      var no = o.count > 1 ? ' · ' + T('{n}번', { n: n + 1 }) : '';

      pages.push('<section class="ps-sheet">' +
        sheetHead(T('계산 퍼즐'), b.levelName + no,
          T('가로와 세로가 모두 맞도록 빈칸에 숫자를 넣으세요. 답은 1부터 9까지입니다.')) +
        '<div class="ps-mcwrap' + (b.big ? ' ps-mcwrap--big' : '') + '">' + b.body + '</div>' +
      '</section>');

      if (o.answer) {
        pages.push('<section class="ps-sheet ps-sheet--ans">' +
          sheetHead(T('계산 퍼즐 정답'), b.levelName + no, '') +
          '<div class="ps-mcwrap' + (b.big ? ' ps-mcwrap--big' : '') + '">' + b.answer + '</div>' +
        '</section>');
      }
    }
    return pages.join('');
  }

  /* ---------------- 미로찾기 ---------------- */

  function mazeSheets(o) {
    var pages = [];
    for (var n = 0; n < o.count; n++) {
      var b = Games.maze.makeForPrint(o.level);
      var no = o.count > 1 ? ' · ' + T('{n}번', { n: n + 1 }) : '';

      pages.push('<section class="ps-sheet">' +
        sheetHead(T('미로찾기'), b.levelName + no,
          T('왼쪽 위에서 출발해 오른쪽 아래 겹동그라미로 나가는 길을 연필로 그으세요.')) +
        '<div class="ps-maze">' + b.body + '</div>' +
      '</section>');

      if (o.answer) {
        pages.push('<section class="ps-sheet ps-sheet--ans">' +
          sheetHead(T('미로찾기 정답'), b.levelName + no,
            T('지름길은 {n}걸음입니다.', { n: b.steps })) +
          '<div class="ps-maze">' + b.answer + '</div>' +
        '</section>');
      }
    }
    return pages.join('');
  }

  /* ---------------- 짝 맞추기 (오려 쓰는 카드) ---------------- */

  /** 종이에서는 짝 맞추기를 '풀' 수가 없어, 카드 한 벌을 찍어 오려 쓰게 한다.
   *  요양 기관에서 탁자에 엎어 놓고 함께 하기 좋다. 정답지는 필요 없다. */
  function cardmatchSheets(o) {
    var pages = [];
    for (var n = 0; n < o.count; n++) {
      var b = Games.cardmatch.makeForPrint(o.level);
      var no = o.count > 1 ? ' · ' + T('{n}번', { n: n + 1 }) : '';
      pages.push('<section class="ps-sheet">' +
        sheetHead(T('짝 맞추기 카드'), b.levelName + no,
          T('점선을 따라 카드 {n}장을 오리세요. 뒤집어 섞어 놓고 두 장씩 열어 같은 그림을 찾습니다.', { n: b.cards.length })) +
        '<div class="ps-cmgrid" style="--pc:' + (b.cards.length <= 6 ? 3 : (b.cards.length <= 16 ? 4 : 5)) + '">' +
          b.cards.map(function (svg) { return '<div class="ps-cmcard">' + svg + '</div>'; }).join('') +
        '</div>' +
      '</section>');
    }
    return pages.join('');
  }

  /* ---------------- 네모로직 ---------------- */

  /** 숫자 줄까지 한 그림에 담는다. answer 면 칠할 칸을 검게 채운다. */
  function ngSvg(b, n, answer) {
    var u = 10, fs = 5.6;
    var rw = Math.max.apply(null, b.rows.map(function (x) { return x.length; }));
    var ch = Math.max.apply(null, b.cols.map(function (x) { return x.length; }));
    var L = rw * 6 + 3, Tp = ch * 6.4 + 3, W = L + n * u, H = Tp + n * u;
    var out = [], r, c;
    b.rows.forEach(function (row, r) {
      row.forEach(function (v, k) {
        out.push('<text x="' + (L - 3 - (row.length - 1 - k) * 6) + '" y="' + (Tp + r * u + u / 2 + 2) + '" text-anchor="end" font-size="' + fs + '" font-weight="800">' + v + '</text>');
      });
    });
    b.cols.forEach(function (col, c) {
      col.forEach(function (v, k) {
        out.push('<text x="' + (L + c * u + u / 2) + '" y="' + (Tp - 3 - (col.length - 1 - k) * 6.4) + '" text-anchor="middle" font-size="' + fs + '" font-weight="800">' + v + '</text>');
      });
    });
    for (r = 0; r < n; r++) for (c = 0; c < n; c++) {
      var on = answer && b.sol.charAt(r * n + c) === '1';
      out.push('<rect x="' + (L + c * u) + '" y="' + (Tp + r * u) + '" width="' + u + '" height="' + u + '" fill="' + (on ? '#000' : 'none') + '" stroke="#000" stroke-width=".35"/>');
    }
    /* 다섯 칸마다 굵은 선과 바깥 테두리 — 칸을 세기 쉽게 */
    for (var k = 0; k <= n; k++) {
      var w = (k === 0 || k === n) ? 1 : (k % 5 === 0 ? .8 : 0);
      if (!w) continue;
      out.push('<line x1="' + (L + k * u) + '" y1="' + Tp + '" x2="' + (L + k * u) + '" y2="' + H + '" stroke="#000" stroke-width="' + w + '"/>');
      out.push('<line x1="' + L + '" y1="' + (Tp + k * u) + '" x2="' + W + '" y2="' + (Tp + k * u) + '" stroke="#000" stroke-width="' + w + '"/>');
    }
    return '<svg class="ps-ngsvg" viewBox="-1 -1 ' + (W + 2) + ' ' + (H + 2) + '" xmlns="http://www.w3.org/2000/svg" font-family="Manrope, sans-serif">' + out.join('') + '</svg>';
  }

  function nonogramSheets(o) {
    var pages = [];
    for (var n = 0; n < o.count; n++) {
      var b = Games.nonogram.makeForPrint(o.level);
      var no = o.count > 1 ? ' · ' + T('{n}번', { n: n + 1 }) : '';
      var cls = 'ps-nggrid' + (b.boards.length <= 2 ? ' ps-nggrid--one' : '');
      var item = function (q, i, ans) {
        return '<div class="ps-ngitem"><p class="ps-ngq">' + (i + 1) + '.</p>' + ngSvg(q, b.n, ans) + '</div>';
      };
      pages.push('<section class="ps-sheet">' +
        sheetHead(T('네모로직'), b.levelName + no,
          T('줄마다 적힌 숫자만큼 칸을 이어서 칠하세요. 숫자가 둘 이상이면 사이를 한 칸 이상 띄웁니다.')) +
        '<div class="' + cls + '">' + b.boards.map(function (q, i) { return item(q, i, false); }).join('') + '</div>' +
      '</section>');
      if (o.answer) {
        pages.push('<section class="ps-sheet ps-sheet--ans">' +
          sheetHead(T('네모로직 정답'), b.levelName + no, '') +
          '<div class="' + cls + '">' + b.boards.map(function (q, i) { return item(q, i, true); }).join('') + '</div>' +
        '</section>');
      }
    }
    return pages.join('');
  }

  /* ---------------- 퀸 놓기 ---------------- */

  /** 구역은 옅은 색과 굵은 경계선 둘 다로 나눈다 — 흑백으로 찍혀도 굵은 선만으로 구역이 보인다.
   *  정답지에는 왕관 자리에 검은 왕관을 그린다. */
  function qnSvg(B, answer) {
    var n = B.n, u = 10, out = [], i, y, x;
    var colors = Games.queens.colors;
    for (i = 0; i < n * n; i++) {
      y = Math.floor(i / n); x = i % n;
      out.push('<rect x="' + (x * u) + '" y="' + (y * u) + '" width="' + u + '" height="' + u + '" fill="' + colors[B.reg[i] % colors.length] + '" stroke="#000" stroke-width=".25"/>');
    }
    for (i = 0; i < n * n; i++) {
      y = Math.floor(i / n); x = i % n;
      if (x < n - 1 && B.reg[i + 1] !== B.reg[i]) out.push('<line x1="' + ((x + 1) * u) + '" y1="' + (y * u) + '" x2="' + ((x + 1) * u) + '" y2="' + ((y + 1) * u) + '" stroke="#000" stroke-width="1.3" stroke-linecap="square"/>');
      if (y < n - 1 && B.reg[i + n] !== B.reg[i]) out.push('<line x1="' + (x * u) + '" y1="' + ((y + 1) * u) + '" x2="' + ((x + 1) * u) + '" y2="' + ((y + 1) * u) + '" stroke="#000" stroke-width="1.3" stroke-linecap="square"/>');
    }
    out.push('<rect x="0" y="0" width="' + (n * u) + '" height="' + (n * u) + '" fill="none" stroke="#000" stroke-width="1.6"/>');
    if (answer) B.sol.forEach(function (c, r) {
      out.push('<g transform="translate(' + (c * u + 1.8) + ' ' + (r * u + 1.8) + ') scale(.27)">' +
        '<path d="M3 8l4.5 3.5L12 5l4.5 6.5L21 8l-2 10H5L3 8z"/><rect x="5" y="19.2" width="14" height="2" rx="1"/></g>');
    });
    return '<svg class="ps-qnsvg" viewBox="-1 -1 ' + (n * u + 2) + ' ' + (n * u + 2) + '" xmlns="http://www.w3.org/2000/svg">' + out.join('') + '</svg>';
  }

  function queensSheets(o) {
    var pages = [];
    for (var k = 0; k < o.count; k++) {
      var b = Games.queens.makeForPrint(o.level);
      var no = o.count > 1 ? ' · ' + T('{n}번', { n: k + 1 }) : '';
      var item = function (q, i, ans) {
        return '<div class="ps-ngitem"><p class="ps-ngq">' + (i + 1) + '.</p>' + qnSvg(q, ans) + '</div>';
      };
      pages.push('<section class="ps-sheet">' +
        sheetHead(T('퀸 놓기'), b.levelName + no,
          T('가로줄·세로줄·굵은 선으로 나뉜 구역마다 동그라미를 하나씩 그리세요. 동그라미끼리는 대각선으로도 닿으면 안 됩니다.')) +
        '<div class="ps-nggrid">' + b.boards.map(function (q, i) { return item(q, i, false); }).join('') + '</div>' +
      '</section>');
      if (o.answer) {
        pages.push('<section class="ps-sheet ps-sheet--ans">' +
          sheetHead(T('퀸 놓기 정답'), b.levelName + no, '') +
          '<div class="ps-nggrid">' + b.boards.map(function (q, i) { return item(q, i, true); }).join('') + '</div>' +
        '</section>');
      }
    }
    return pages.join('');
  }

  function changedPictureSheets(o) {
    var G = Games.changedpicplay, pages = [];
    function grid(pictures, cols, changes) {
      return '<div class="ps-change-grid" style="--cols:' + cols + '">' + pictures.map(function (picture, i) {
        var marked = changes.indexOf(i) >= 0;
        return '<div class="ps-change-cell' + (marked ? ' is-changed' : '') + '">' + Games.cardmatch.pictureSvg(picture) + '</div>';
      }).join('') + '</div>';
    }
    for (var i = 0; i < o.count; i++) {
      var b = G.makeForPrint(o.level);
      pages.push('<section class="ps-sheet">' + sheetHead(G.name, b.levelName,
        T('두 그림판을 비교해서 바뀐 자리 {n}곳에 동그라미를 그려 보세요.', { n: b.changes.length })) +
        '<p class="ps-change-label">' + T('처음 그림판') + '</p>' + grid(b.before, b.cols, []) +
        '<p class="ps-change-label">' + T('나중 그림판') + '</p>' + grid(b.after, b.cols, []) + '</section>');
      if (o.answer) pages.push('<section class="ps-sheet ps-sheet--ans">' +
        sheetHead(T('바뀐 그림 찾기 정답'), b.levelName, T('굵은 테두리로 표시한 곳이 바뀐 자리입니다.')) +
        grid(b.after, b.cols, b.changes) + '</section>');
    }
    return pages.join('');
  }

  function photoGrid(items, render, numbered) {
    return '<div class="ou-paper photo-grid photo-grid--' + items.length + '">' + items.map(function (item, i) {
      var number = numbered ? '<strong>' + T('{n}번째', {n:i+1}) + '</strong>' : '';
      return '<div>' + number + render(item) + '</div>';
    }).join('') + '</div>';
  }

  function objectUseSheets(o) {
    var game = Games.objectuse, pages = [];
    function card(name) {
      return '<span class="ou-picture">' + game.picture(name) + '</span><b>' + T(name) + '</b>';
    }
    for (var i = 0; i < o.count; i++) {
      var q = game.makeForPrint(o.level), level = T('난이도 {n}단계', {n:game.levels[o.level].step});
      pages.push('<section class="ps-sheet photo-sheet">' + sheetHead(game.name, level, q.text) +
        '<p>' + T('알맞은 물건 {n}개에 동그라미를 하세요.', {n:q.answers.length}) + '</p>' +
        photoGrid(q.choices, card) + '</section>');
      if (o.answer) pages.push('<section class="ps-sheet ps-sheet--ans photo-sheet">' +
        sheetHead(game.name, level, q.text) + '<h2>' + T('정답') + '</h2>' + photoGrid(q.answers, card) + '</section>');
    }
    return pages.join('');
  }
  var SHEETS = {
    lifesteps: function(o) {
      var g = Games.lifesteps, pages = [], level = g.levels[o.level];
      for (var i = 0; i < o.count; i++) {
        var q = g.makeForPrint(o.level);
        var guide = level.step === 5 ? T('순서에 맞게 사진에 1, 2를 써 주세요.') : T('알맞은 사진에 동그라미를 하세요.');
        var head = sheetHead(g.name, T('난이도 {n}단계', {n:level.step}), level.step === 5 ? T('다음 두 행동은 무엇일까요?') : g.prompt(level.step-1));
        var scenes = '<div class="ls-scenes">' + g.scene('지금 장면', q.start) +
          (q.end !== null ? g.scene('나중 장면', q.end) : '') + '</div>';
        pages.push('<section class="ps-sheet photo-sheet photo-sheet--steps">' + head + scenes +
          '<p>' + guide + '</p>' + photoGrid(q.choices, g.photo) + '</section>');
        if (o.answer) pages.push('<section class="ps-sheet ps-sheet--ans photo-sheet photo-sheet--steps">' +
          head + scenes + '<h2>' + T('정답') + '</h2>' + photoGrid(q.answers, g.photo, q.answers.length > 1) + '</section>');
      }
      return pages.join('');
    },
    objectuse: objectUseSheets,
    sudoku: sudokuSheets,
    wordsearch: wordsearchSheets,
    math: mathSheets,
    wordorder: wordorderSheets,
    coloring: coloringSheets,
    spot: spotSheets,
    maze: mazeSheets,
    mathcross: mathcrossSheets,
    copyfig: copyfigSheets,
    dot2dot: dot2dotSheets,
    shapecount: shapecountSheets,
    clock: clockSheets,
    numsearch: numsearchSheets,
    shadow: shadowSheets,
    numpair: numpairSheets,
    numrule: numruleSheets,
    numpath: numpathSheets,
    cardmatch: cardmatchSheets,
    changedpicplay: changedPictureSheets,
    nonogram: nonogramSheets,
    queens: queensSheets,
    altlink: altlinkSheets
  };

  /* 인쇄 내용은 **인쇄 창이 닫힌 뒤에** 지운다.
   *
   * 예전에는 1초 뒤에 지웠는데, 인쇄 창을 열어 놓고 'PDF로 저장'을 고르는 동안
   * 내용이 사라져 빈 종이가 저장되는 일이 생긴다.
   * (크롬은 window.print() 가 창이 닫힐 때까지 멈춰 있지만, 휴대폰·다른 브라우저는 그렇지 않다.)
   * afterprint 를 받지 못하는 브라우저를 위해 넉넉한 예비 시간도 함께 둔다.
   */
  function run(game, o) {
    var make = SHEETS[game];
    if (!make) {                                  // 인쇄 방법을 아직 안 만든 게임
      UI.toast(T('이 게임은 아직 종이로 만들 수 없습니다.'));
      return;
    }
    printHtml(make(o), o.issuer);
  }

  /** 만들어진 종이를 인쇄 창에 올리고, 창이 닫힌 뒤에 지운다 */
  /* 종이마다 맨 아래 여백에 주소 한 줄 — 2026-11-12 에 더했다.
   * 내려받은 문제지가 복지관·가족에게 돌면서 다시 찾아오는 길이 된다
   * (내려받기가 방문 횟수보다 많았다). 문제지 칸 안이 아니라 종이 여백(@page)에 찍으므로
   * 문제 자리를 조금도 차지하지 않고, 한 장짜리가 두 장으로 넘어가는 일도 없다.
   * 크롬·엣지와 그것으로 만든 PDF 에서 나온다. (여백 글을 못 찍는 브라우저에서는 그냥 빠진다)
   * 2026-11-20 글자를 8.5pt → 13pt 로 키웠다 ('너무 작다'는 사용자 말). 여백이 12mm(≈34pt)라
   * 한 줄 13pt(≈6mm)는 문제 자리를 침범하지 않는다. 더 키우려면 여백 높이를 넘지 않게 본다. */
  function footStyle() {
    var t = T('더 많은 무료 문제지와 두뇌 게임 · playsaerok.com').replace(/"/g, '');
    return '<style>@media print{@page{@bottom-center{content:"' + t + '";' +
      'font-family:Manrope,"Gothic A1",sans-serif;font-size:13pt;font-weight:800;color:#222;}}}</style>';
  }

  function printHtml(html, issuer) {
    var root = document.getElementById('printRoot');
    root.innerHTML = footStyle() + html;

    var name = (issuer || '').trim();
    if (name) {
      root.querySelectorAll('.ps-sheet').forEach(function (sheet) {
        var label = document.createElement('p');
        label.className = 'ps-issuer';
        label.textContent = T('발행 기관 · {name}', { name: name });
        sheet.insertBefore(label, sheet.firstChild);
      });
    }

    var cleared = false;
    function cleanup() {
      if (cleared) return;
      cleared = true;
      window.removeEventListener('afterprint', cleanup);
      root.innerHTML = '';
    }
    window.addEventListener('afterprint', cleanup);

    // 글꼴·표가 자리를 잡은 뒤 인쇄 창을 연다
    setTimeout(function () {
      window.print();
      setTimeout(cleanup, 180000);              // 3분 — 저장을 다 마칠 때까지 기다려 준다
    }, 200);
  }

  /* ---------------- 설정 창 ---------------- */

  function issuerField() {
    return '<label class="set set--stack"><span class="set__lbl">' + T('발행 기관명 (선택)') + '</span>' +
      '<input class="print-issuer" type="text" maxlength="48" autocomplete="off" placeholder="' +
      esc(T('예: 일산주간보호센터')) + '">' +
      '<span class="set__hint">' + T('입력한 기관명은 문제지와 정답지 위쪽에 인쇄됩니다.') + '</span></label>';
  }

  function seg(id, items, current) {
    return '<div class="seg" id="' + id + '">' +
      items.map(function (it) {
        return '<button data-v="' + it[0] + '"' + (it[0] === current ? ' class="is-on"' : '') + '>' + esc(it[1]) + '</button>';
      }).join('') +
    '</div>';
  }

  function dialog(game) {
    var G = Games[game];
    var cl = (game === 'coloring');                 // 색칠은 T('문제지')가 아니라 T('도안')이다
    var order = G.levelOrder || Object.keys(G.levels);
    var levelItems = order.map(function (k) { return [k, T('{n}단계', { n: G.levels[k].step })] ; });
    var pick = { level: levelItems[0][0], count: 1, answer: false, picId: 'random' };

    var picItems = cl
      ? [['random', T('아무거나')]].concat(PICTURES.list.map(function (p) { return [p.id, p.name]; }))
      : null;

    var body =
      (cl
        ? '<p class="modal__msg">' + T('크레파스나 색연필로 칠할 <b>A4 색칠 도안</b>을 만듭니다. 번호와 색깔표가 함께 인쇄됩니다.') + '</p>'
        : '<p class="modal__msg">' + T('연필로 풀 수 있는 <b>A4 문제지</b>를 만듭니다.') + '</p>') +
      '<p class="modal__msg small">' + T('종이에 찍지 않고 <b>PDF 파일로 저장</b>하시려면, 인쇄 창의 <b>프린터</b>를 <b>“Microsoft Print to PDF”</b> 또는 <b>“PDF로 저장”</b>으로 바꾸고 인쇄를 누르세요.') + '</p>' +
      '<div class="settings">' +
        ('<div class="set set--stack"><span class="set__lbl">' + T('난이도') + '</span>') + seg('prLevel', levelItems, pick.level) +
          '<span class="set__hint" id="prHint">' + esc(G.levels[pick.level].note || '') + '</span></div>' +
        (cl ? ('<div class="set set--stack"><span class="set__lbl">' + T('그림') + '</span>') + seg('prPic', picItems, 'random') + '</div>' : '') +
        ('<div class="set"><span class="set__lbl">' + T('장수') + '</span>') +
          seg('prCount', [['1', T('1장')], ['2', T('2장')], ['4', T('4장')]], '1') + '</div>' +
        '<div class="set"><span class="set__lbl">' + (cl ? T('완성 견본') : T('정답지')) + '</span>' +
          seg('prAns', [['no', T('없이')], ['yes', T('함께')]], 'no') + '</div>' +
        issuerField() +
      '</div>' +
      (cl
        ? ('<p class="modal__msg small">' + T('“완성 견본”을 함께로 두면 도안 다음 장에 다 칠한 모습이 색으로 인쇄됩니다.') + ' ') +
          (T('보고 따라 칠할 때 좋습니다. (컬러로 나오게 하려면 인쇄 창에서 <b>컬러</b>를 골라 주세요.)') + '</p>')
        : ('<p class="modal__msg small">' + T('문제지에는 시간·점수 같은 것은 인쇄되지 않습니다.') + ' ') +
          (T('정답지를 “함께”로 두면 문제지 다음 장에 정답이 나옵니다.') + '</p>'));

    var m = UI.modal({
      title: cl ? T('색칠 도안 만들기') : T('인쇄용 문제지 만들기'),
      body: body,
      actions: [
        { label: T('취소') },
        { label: T('만들기'), kind: 'accent', onClick: function () {
          pick.issuer = m.card.querySelector('.print-issuer').value;
          run(game, pick);
        } }
      ]
    });

    function bind(id, fn) {
      m.card.querySelectorAll('#' + id + ' button').forEach(function (b) {
        b.addEventListener('click', function () {
          m.card.querySelectorAll('#' + id + ' button').forEach(function (x) { x.classList.remove('is-on'); });
          b.classList.add('is-on');
          fn(b.dataset.v);
        });
      });
    }
    bind('prLevel', function (v) {
      pick.level = v;
      var h = m.card.querySelector('#prHint');
      if (h) h.textContent = G.levels[v].note || '';
    });
    if (cl) bind('prPic', function (v) { pick.picId = v; });
    bind('prCount', function (v) { pick.count = +v; });
    bind('prAns', function (v) { pick.answer = (v === 'yes'); });
  }

  /** 인쇄 창을 열지 않고 문제지 종이만 만들어 돌려준다.
   *  화면 없이 미리보기 그림을 만드는 도구(tools/build-images.js)가 쓴다. */
  function sheets(game, o) {
    var make = SHEETS[game];
    if (!make) return '';
    return footStyle() + make({
      level: o && o.level, count: (o && o.count) || 1,
      answer: !!(o && o.answer), picId: (o && o.picId) || 'random',
      themeId: (o && o.themeId) || null
    });
  }

  return { dialog: dialog, mixedDialog: mixedDialog, coloringNow: coloringNow, sheets: sheets };
})();
