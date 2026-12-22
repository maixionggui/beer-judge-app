(function () {
  "use strict";

  var STORE_KEY = "beerjudge.v1";
  var RATES = [
    { key: "known", label: "分かった", desc: "正しく答えられた" },
    { key: "forgot", label: "思い出せなかった", br: "思い出せ<wbr>なかった", desc: "知っているはず" },
    { key: "wrong", label: "間違えた", desc: "答えたが誤り" },
    { key: "unknown", label: "全く分からなかった", br: "全く<wbr>分からなかった", desc: "知らなかった" }
  ];
  var TARGETS = [{ key: "none", label: "未回答" }].concat(RATES);
  var LABEL = {}; TARGETS.forEach(function (t) { LABEL[t.key] = t.label; });
  var SECTION = { knowledge: "知識編", style: "ビアスタイル編" };

  var CH = window.CHAPTERS;
  var QS = window.QUESTIONS;
  var GL = window.GLOSSARY || [];
  var CH_BY_ID = {}; CH.forEach(function (c) { CH_BY_ID[c.id] = c; });
  var view = document.getElementById("view");
  var titleEl = document.getElementById("title");

  // ---------- 保存 ----------
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(STORE_KEY));
      if (d && d.version === 1) return d;
    } catch (e) { /* 壊れた記録は無視 */ }
    return { version: 1, records: {}, lastSettings: {}, prefs: {} };
  }
  var db = load();
  function save() { localStorage.setItem(STORE_KEY, JSON.stringify(db)); }
  function lastOf(id) { var r = db.records[id]; return r ? r.last : "none"; }

  // ---------- 表示設定 ----------
  function applyPrefs() {
    var root = document.documentElement;
    root.classList.toggle("dark", !!db.prefs.dark);
    root.classList.remove("fs-s", "fs-l");
    if (db.prefs.fs === "s") root.classList.add("fs-s");
    if (db.prefs.fs === "l") root.classList.add("fs-l");
  }
  applyPrefs();

  // ---------- 小物 ----------
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function render(title, html) {
    titleEl.textContent = title;
    view.innerHTML = html;
    window.scrollTo(0, 0);
  }
  function on(sel, ev, fn) {
    Array.prototype.forEach.call(view.querySelectorAll(sel), function (el) { el.addEventListener(ev, fn); });
  }
  function countBy(list) {
    var c = { none: 0, known: 0, forgot: 0, wrong: 0, unknown: 0 };
    list.forEach(function (q) { c[lastOf(q.id)]++; });
    return c;
  }
  function stackBar(c, total) {
    if (!total) return '<div class="stack"></div>';
    return '<div class="stack">' + RATES.map(function (r) {
      return '<span style="width:' + (c[r.key] / total * 100) + '%;background:var(--' + r.key + ')"></span>';
    }).join("") + "</div>";
  }
  function pct(c, total) { return total ? Math.round(c.known / total * 100) : 0; }
  function legend() {
    return '<div class="legend">' + TARGETS.map(function (t) {
      return '<span><i class="dot" style="background:var(--' + t.key + ')"></i>' + t.label + "</span>";
    }).join("") + "</div>";
  }

  // ---------- アイコン ----------
  var ICON = {
    knowledge: '<svg class="ico" viewBox="0 0 40 40"><rect x="7" y="6" width="26" height="29" rx="5" fill="#ff9600"/><rect x="11" y="11" width="18" height="3" rx="1.5" fill="#fff"/><rect x="11" y="17" width="14" height="3" rx="1.5" fill="#fff"/><rect x="11" y="23" width="16" height="3" rx="1.5" fill="#fff"/></svg>',
    style: '<svg class="ico" viewBox="0 0 40 40"><path d="M11 12h15v20a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3z" fill="#ffc800"/><path d="M26 16h3a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-3" fill="none" stroke="#d9a800" stroke-width="3"/><path d="M10 13c0-4 3-6 6-5 2-3 7-3 9 0 3-1 5 1 4 4H10z" fill="#fff" stroke="#e5e5e5" stroke-width="1.5"/></svg>',
    all: '<svg class="ico" viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="#58cc02"/><path d="M13 20l5 5 9-10" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    weak: '<svg class="ico" viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="#ff4b4b"/><path d="M20 12v10" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="20" cy="28" r="2.5" fill="#fff"/></svg>',
    glossary: '<svg class="ico" viewBox="0 0 40 40"><rect x="6" y="9" width="28" height="22" rx="4" fill="#ce82ff"/><path d="M20 10v20" stroke="#a35fd6" stroke-width="2"/><rect x="10" y="15" width="7" height="2.5" rx="1" fill="#fff"/><rect x="23" y="15" width="7" height="2.5" rx="1" fill="#fff"/><rect x="10" y="21" width="6" height="2.5" rx="1" fill="#fff"/><rect x="23" y="21" width="6" height="2.5" rx="1" fill="#fff"/></svg>',
    map: '<svg class="ico" viewBox="0 0 40 40"><path d="M5 10l10-4 10 4 10-4v24l-10 4-10-4-10 4z" fill="#1cb0f6"/><path d="M15 6v24M25 10v24" stroke="#fff" stroke-width="1.5" opacity=".6"/><circle cx="21" cy="18" r="4" fill="#ff9600" stroke="#fff" stroke-width="2"/></svg>',
    stats: '<svg class="ico" viewBox="0 0 40 40"><rect x="7" y="20" width="6" height="13" rx="2" fill="#ffc800"/><rect x="17" y="13" width="6" height="20" rx="2" fill="#ff9600"/><rect x="27" y="7" width="6" height="26" rx="2" fill="#58cc02"/></svg>',
    settings: '<svg class="ico" viewBox="0 0 40 40"><circle cx="20" cy="20" r="13" fill="#afafaf"/><circle cx="20" cy="20" r="5" fill="#fff"/></svg>',
    mug: '<svg viewBox="0 0 72 72"><path d="M18 22h28v36a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6z" fill="#ffc800"/><path d="M18 40h28v18a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6z" fill="#ff9600"/><path d="M46 28h6a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6h-6" fill="none" stroke="#cd7900" stroke-width="5"/><path d="M15 24c0-7 6-11 12-9 4-6 13-6 17 0 6-2 10 3 8 9z" fill="#fff" stroke="#e5e5e5" stroke-width="2"/><circle cx="27" cy="34" r="2" fill="#fff" opacity=".7"/><circle cx="35" cy="46" r="2.5" fill="#fff" opacity=".6"/></svg>'
  };

  // ---------- ホーム ----------
  function home() {
    stopKeys();
    function tile(act, name, sub, extra) {
      return '<button class="tile" data-act="' + act + '">' + ICON[act] + "<b>" + name + '</b><span class="muted">' + sub + "</span>" + (extra || "") + "</button>";
    }
    function sec(secId) {
      var list = QS.filter(function (q) { return CH_BY_ID[q.chapter] && CH_BY_ID[q.chapter].section === secId; });
      var c = countBy(list);
      return [list.length + "問 ・ 習得 " + pct(c, list.length) + "%", stackBar(c, list.length)];
    }
    var k = sec("knowledge"), st = sec("style");
    var all = QS.length, cAll = countBy(QS);
    var weak = cAll.wrong + cAll.forgot + cAll.unknown;
    render("ビアジャッジ単語帳",
      '<div class="hero">' + ICON.mug + "<div><b>今日もビールについて<wbr>学ぼう</b>" +
      '<span class="muted">全' + all + "問のうち " + cAll.known + "問を習得</span>" + stackBar(cAll, all) + "</div></div>" +
      '<div class="grid">' +
      tile("knowledge", "知識編", k[0], k[1]) +
      tile("style", "ビアスタイル編", st[0], st[1]) +
      tile("all", "総合テスト", "全チャプターから出題") +
      tile("weak", "苦手問題", "要復習 " + weak + "問") +
      "</div><h2>付録</h2>" +
      '<div class="grid">' +
      tile("glossary", "用語集", GL.length + "語を検索") +
      tile("map", "ビールの地図", "地名をタップして解説") +
      "</div><h2>記録</h2>" +
      '<div class="grid">' +
      tile("stats", "成績", "チャプター別の集計") +
      tile("settings", "設定", "バックアップ・表示") +
      "</div>");
    on("[data-act]", "click", function () {
      var a = this.getAttribute("data-act");
      if (a === "stats") return stats();
      if (a === "settings") return settings();
      if (a === "glossary") return glossary();
      if (a === "map") return mapView();
      setup(a);
    });
  }

  // ---------- 出題設定 ----------
  function setup(mode) {
    stopKeys();
    var secs = mode === "knowledge" || mode === "style" ? [mode] : ["knowledge", "style"];
    var chapters = CH.filter(function (c) { return secs.indexOf(c.section) >= 0; });
    var saved = db.lastSettings[mode] || {};
    var s = {
      chapters: saved.chapters || (mode === "all" || mode === "weak" ? chapters.map(function (c) { return c.id; }) : [chapters[0].id]),
      levels: saved.levels || (mode === "all" || mode === "weak" ? [1, 2, 3] : [1]),
      targets: saved.targets || (mode === "weak" ? ["wrong", "forgot", "unknown"] : ["none", "forgot", "wrong", "unknown"]),
      limit: saved.limit || "all"
    };
    var titles = { knowledge: "知識編", style: "ビアスタイル編", all: "総合テスト", weak: "苦手問題" };

    function chapterRows(sec) {
      var rows = chapters.filter(function (c) { return c.section === sec; }).map(function (c) {
        var n = QS.filter(function (q) { return q.chapter === c.id; }).length;
        return '<label class="chk"><input type="checkbox" name="ch" value="' + c.id + '"' +
          (s.chapters.indexOf(c.id) >= 0 ? " checked" : "") + '><span>' + esc(c.title) +
          '</span><span class="cnt">' + n + "問</span></label>";
      }).join("");
      return '<div class="box"><h3>' + SECTION[sec] + ' のチャプター<span><button class="link" data-all="' + sec +
        '">全選択</button><button class="link" data-none="' + sec + '">解除</button></span></h3>' + rows + "</div>";
    }
    function chips(name, items, sel) {
      return '<div class="chips">' + items.map(function (it) {
        var onx = sel.indexOf(it.v) >= 0;
        return '<label class="chip' + (onx ? " on" : "") + '"><input type="checkbox" name="' + name + '" value="' + it.v + '"' +
          (onx ? " checked" : "") + ">" + (it.dot ? '<i class="dot" style="background:var(--' + it.v + ')"></i>' : "") + it.l + "</label>";
      }).join("") + "</div>";
    }
    function radios(name, items, sel) {
      return '<div class="chips">' + items.map(function (it) {
        var onx = String(sel) === String(it.v);
        return '<label class="chip' + (onx ? " on" : "") + '"><input type="radio" name="' + name + '" value="' + it.v + '"' +
          (onx ? " checked" : "") + ">" + it.l + "</label>";
      }).join("") + "</div>";
    }

    render(titles[mode],
      secs.map(chapterRows).join("") +
      '<div class="box"><h3>難易度</h3>' + chips("lv", [{ v: "1", l: "1 入門" }, { v: "2", l: "2 検定中級" }, { v: "3", l: "3 ジャッジ" }], s.levels.map(String)) + "</div>" +
      '<div class="box"><h3>出題対象（前回の評価）</h3>' + chips("tg", TARGETS.map(function (t) { return { v: t.key, l: t.label, dot: true }; }), s.targets) + "</div>" +
      '<div class="box"><h3>出題数</h3>' + radios("lim", [{ v: "10", l: "10問" }, { v: "20", l: "20問" }, { v: "50", l: "50問" }, { v: "all", l: "すべて" }], s.limit) + "</div>" +
      '<div class="sticky-foot"><button id="start" class="btn primary block"></button></div>');

    function read() {
      function vals(n) { return Array.prototype.map.call(view.querySelectorAll('input[name="' + n + '"]:checked'), function (i) { return i.value; }); }
      s.chapters = vals("ch");
      s.levels = vals("lv").map(Number);
      s.targets = vals("tg");
      s.limit = (vals("lim")[0]) || "all";
    }
    function pool() {
      return QS.filter(function (q) {
        return s.chapters.indexOf(q.chapter) >= 0 && s.levels.indexOf(q.level) >= 0 && s.targets.indexOf(lastOf(q.id)) >= 0;
      });
    }
    function refresh() {
      read();
      Array.prototype.forEach.call(view.querySelectorAll(".chip"), function (l) { l.classList.toggle("on", l.querySelector("input").checked); });
      var n = pool().length;
      var take = s.limit === "all" ? n : Math.min(n, Number(s.limit));
      var b = document.getElementById("start");
      b.disabled = n === 0;
      b.textContent = n === 0 ? "条件に合う問題がありません" : "開始（" + take + "問 / 該当 " + n + "問）";
    }
    on("input", "change", refresh);
    on("[data-all]", "click", function () { setChecks(this.getAttribute("data-all"), true); });
    on("[data-none]", "click", function () { setChecks(this.getAttribute("data-none"), false); });
    function setChecks(sec, val) {
      chapters.filter(function (c) { return c.section === sec; }).forEach(function (c) {
        view.querySelector('input[name="ch"][value="' + c.id + '"]').checked = val;
      });
      refresh();
    }
    document.getElementById("start").addEventListener("click", function () {
      read();
      db.lastSettings[mode] = { chapters: s.chapters, levels: s.levels, targets: s.targets, limit: s.limit };
      save();
      var list = shuffle(pool().slice());
      if (s.limit !== "all") list = list.slice(0, Number(s.limit));
      quiz(list, titles[mode], function () { setup(mode); });
    });
    refresh();
  }

  // ---------- 出題 ----------
  var keyHandler = null;
  function stopKeys() { if (keyHandler) { document.removeEventListener("keydown", keyHandler); keyHandler = null; } }

  function quiz(list, title, back) {
    var i = 0, shown = false, answers = [];
    stopKeys();

    function rate(key) {
      var q = list[i];
      var rec = db.records[q.id] || { last: "none", counts: { known: 0, forgot: 0, wrong: 0, unknown: 0 } };
      answers.push({ q: q, prev: JSON.parse(JSON.stringify(db.records[q.id] || null)), key: key });
      rec.last = key; rec.lastAt = new Date().toISOString(); rec.counts[key]++;
      db.records[q.id] = rec; save();
      i++; shown = false;
      if (i >= list.length) return finish();
      draw();
    }
    function undo() {
      if (!answers.length) return;
      var a = answers.pop();
      if (a.prev) db.records[a.q.id] = a.prev; else delete db.records[a.q.id];
      save(); i--; shown = false; draw();
    }
    function finish() { stopKeys(); result(answers, list, title, back); }

    function draw() {
      var q = list[i], ch = CH_BY_ID[q.chapter];
      render(title,
        '<div class="quiz">' +
        '<div class="qmeta"><span>' + esc(ch.title) + "</span><span>" + (i + 1) + " / " + list.length + "</span></div>" +
        '<div class="progress"><div style="width:' + (i / list.length * 100) + '%"></div></div>' +
        '<div class="qcard"><span class="lv">難易度 ' + q.level + '</span><div class="qtext">' + esc(q.q) + "</div>" +
        (shown ? '<div class="atext">' + esc(q.a) + (q.note ? '<div class="note">' + esc(q.note) + "</div>" : "") + "</div>" : "") +
        "</div>" +
        '<div class="qfoot">' +
        (shown
          ? '<div class="rates ' + (db.prefs.layout || "soft") + '">' + RATES.map(function (r) {
              return '<button class="rate r-' + r.key + '" data-rate="' + r.key + '">' + (r.br || r.label) + "</button>";
            }).join("") + "</div>"
          : '<button id="show" class="btn primary block show">答えを見る</button>') +
        '<div class="qtools"><button class="link" id="undo"' + (answers.length ? "" : " disabled") + '>1問戻る</button><button class="link" id="quit">中断する</button></div>' +
        "</div></div>");
      var showBtn = document.getElementById("show");
      if (showBtn) showBtn.addEventListener("click", function () { shown = true; draw(); });
      on("[data-rate]", "click", function () { rate(this.getAttribute("data-rate")); });
      document.getElementById("undo").addEventListener("click", undo);
      document.getElementById("quit").addEventListener("click", finish);
    }
    keyHandler = function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (!shown && (e.key === " " || e.key === "Enter")) { e.preventDefault(); shown = true; draw(); }
      else if (shown && /^[1-4]$/.test(e.key)) { rate(RATES[Number(e.key) - 1].key); }
      else if (e.key === "Backspace") { e.preventDefault(); undo(); }
    };
    document.addEventListener("keydown", keyHandler);
    draw();
  }

  // ---------- 結果 ----------
  function result(answers, list, title, back) {
    var c = { known: 0, forgot: 0, wrong: 0, unknown: 0 };
    answers.forEach(function (a) { c[a.key]++; });
    var n = answers.length;
    var notKnown = answers.filter(function (a) { return a.key !== "known"; }).map(function (a) { return a.q; });
    render(title + " 結果",
      '<div class="box" style="text-align:center"><div class="muted">' + n + " / " + list.length + '問 回答</div><div class="big">' +
      (n ? Math.round(c.known / n * 100) : 0) + "%</div><div class=\"muted\">分かった の割合</div>" + stackBar(c, n) + "</div>" +
      '<div class="box"><table>' + RATES.map(function (r) {
        return '<tr><td><i class="dot" style="background:var(--' + r.key + ')"></i> ' + r.label + "</td><td>" + c[r.key] + "問</td></tr>";
      }).join("") + "</table></div>" +
      (notKnown.length ? '<div class="box"><h3>分かった 以外の問題</h3><div class="qlist">' + notKnown.map(function (q) {
        return "<div>" + esc(q.q) + '<br><span class="ans">' + esc(q.a) + "</span></div>";
      }).join("") + "</div></div>" : "") +
      '<div class="row" style="flex-direction:column;align-items:stretch">' +
      (notKnown.length ? '<button class="btn primary" id="retry-nk">分かった 以外をもう一度（' + notKnown.length + "問）</button>" : "") +
      '<button class="btn" id="again">同じ設定でもう一度</button>' +
      '<button class="btn" id="gohome">ホームへ</button></div>');
    var r = document.getElementById("retry-nk");
    if (r) r.addEventListener("click", function () { quiz(shuffle(notKnown.slice()), title, back); });
    document.getElementById("again").addEventListener("click", back);
    document.getElementById("gohome").addEventListener("click", home);
  }

  // ---------- 成績 ----------
  function stats() {
    stopKeys();
    var html = legend();
    ["knowledge", "style"].forEach(function (sec) {
      html += "<h2>" + SECTION[sec] + "</h2>";
      CH.filter(function (c) { return c.section === sec; }).forEach(function (c) {
        var list = QS.filter(function (q) { return q.chapter === c.id; });
        var cAll = countBy(list);
        html += '<div class="box"><h3><span>' + esc(c.title) + '</span><span class="muted">習得 ' + pct(cAll, list.length) + "%</span></h3>" +
          stackBar(cAll, list.length) +
          "<table><tr><th>難易度</th><th>問題数</th>" + TARGETS.map(function (t) { return '<th title="' + t.label + '"><i class="dot" style="background:var(--' + t.key + ')"></i></th>'; }).join("") + "</tr>" +
          [1, 2, 3].map(function (lv) {
            var l = list.filter(function (q) { return q.level === lv; }); var cc = countBy(l);
            return "<tr><td>" + lv + "</td><td>" + l.length + "</td>" + TARGETS.map(function (t) { return "<td>" + cc[t.key] + "</td>"; }).join("") + "</tr>";
          }).join("") + "</table>" +
          '<div class="row" style="margin-top:8px"><button class="link" data-list="' + c.id + '">問題一覧</button><button class="link" data-go="' + c.id + '">このチャプターを出題</button></div></div>';
      });
    });
    render("成績", html);
    on("[data-list]", "click", function () { chapterList(this.getAttribute("data-list")); });
    on("[data-go]", "click", function () {
      var id = this.getAttribute("data-go"); var sec = CH_BY_ID[id].section;
      var prev = db.lastSettings[sec] || {};
      db.lastSettings[sec] = { chapters: [id], levels: prev.levels || [1, 2, 3], targets: prev.targets || ["none", "forgot", "wrong", "unknown"], limit: prev.limit || "all" };
      save(); setup(sec);
    });
  }

  function chapterList(id) {
    var c = CH_BY_ID[id];
    var list = QS.filter(function (q) { return q.chapter === id; }).sort(function (a, b) { return a.id < b.id ? -1 : 1; });
    render("問題一覧",
      '<p><b>' + esc(c.title) + "</b></p>" + legend() +
      '<div class="box qlist">' + list.map(function (q) {
        var r = db.records[q.id]; var l = lastOf(q.id);
        var cnt = r ? RATES.map(function (x) { return x.label.slice(0, 2) + r.counts[x.key]; }).join(" ") : "";
        return '<div><i class="dot" style="background:var(--' + l + ')"></i> <span class="muted">難' + q.level + "</span> " + esc(q.q) +
          '<br><span class="ans">' + esc(q.a) + '</span> <span class="muted">' + cnt + "</span></div>";
      }).join("") + "</div>" +
      '<button class="btn block" id="back">成績へ戻る</button>');
    document.getElementById("back").addEventListener("click", stats);
  }

  // ---------- 付録：用語集 ----------
  var glState = { q: "", cat: "" };
  // 検索用の正規化：全角半角をそろえ、カタカナをひらがなにし、記号と空白を除く
  function normKana(x) {
    x = (x || "").normalize ? x.normalize("NFKC") : (x || "");
    return x.toLowerCase().replace(/[\u30a1-\u30f6]/g, function (ch) { return String.fromCharCode(ch.charCodeAt(0) - 0x60); })
      .replace(/[\s・･（）()「」、。ー\-－]/g, "");
  }
  function glossary() {
    stopKeys();
    var cats = (window.GLOSSARY_CATS || []).slice();
    GL.forEach(function (g) { if (cats.indexOf(g.c) < 0) cats.push(g.c); });
    var cnt = {}; GL.forEach(function (g) { cnt[g.c] = (cnt[g.c] || 0) + 1; });
    render("用語集",
      '<div class="gl-top"><div class="searchbox"><span class="sicon" aria-hidden="true">🔍</span>' +
      '<input id="gq" class="search" type="search" placeholder="用語・読み・説明で検索" value="' + esc(glState.q) + '" aria-label="用語集を検索">' +
      '<button class="sclear" id="gclear" aria-label="検索をクリア">×</button></div></div>' +
      '<div class="chips gl-cats">' + [""].concat(cats).map(function (c) {
        return '<button class="chip' + (glState.cat === c ? " on" : "") + '" data-cat="' + esc(c) + '">' + (c ? esc(c) : "すべて") +
          '<span class="n">' + (c ? cnt[c] : GL.length) + "</span></button>";
      }).join("") + "</div>" +
      '<p class="muted" id="gcount"></p><div id="glist"></div>');
    function draw() {
      var q = normKana(glState.q);
      var list = GL.filter(function (g) {
        if (glState.cat && g.c !== glState.cat) return false;
        if (!q) return true;
        return normKana(g.t + " " + (g.r || "") + " " + g.d).indexOf(q) >= 0;
      });
      // 用語名・読みに一致したものを先に出す
      if (q) list.sort(function (x, y) {
        var hx = normKana(x.t + (x.r || "")).indexOf(q) >= 0 ? 0 : 1, hy = normKana(y.t + (y.r || "")).indexOf(q) >= 0 ? 0 : 1;
        return hx - hy;
      });
      document.getElementById("gcount").textContent = (q ? "「" + glState.q.trim() + "」の検索結果：" : "") + list.length + "語";
      document.getElementById("gclear").style.visibility = glState.q ? "visible" : "hidden";
      var html = "";
      if (!list.length) html = '<div class="box"><p class="muted">見つかりませんでした。別の言い方やひらがなでも試してください。</p></div>';
      else if (q) html = '<div class="box">' + list.map(termHtml).join("") + "</div>";
      else cats.forEach(function (c) {
        var items = list.filter(function (g) { return g.c === c; });
        if (items.length) html += '<h2 class="gl-h">' + esc(c) + '<span class="n">' + items.length + '語</span></h2><div class="box">' + items.map(termHtml).join("") + "</div>";
      });
      document.getElementById("glist").innerHTML = html;
    }
    function termHtml(g) {
      return '<div class="term"><b>' + esc(g.t) + "</b>" + (glState.cat || !normKana(glState.q) ? "" : '<span class="cat">' + esc(g.c) + "</span>") + "<p>" + esc(g.d) + "</p></div>";
    }
    var gq = document.getElementById("gq");
    gq.addEventListener("input", function () { glState.q = this.value; draw(); });
    document.getElementById("gclear").addEventListener("click", function () { glState.q = ""; gq.value = ""; draw(); gq.focus(); });
    on("[data-cat]", "click", function () {
      glState.cat = this.getAttribute("data-cat");
      Array.prototype.forEach.call(view.querySelectorAll("[data-cat]"), function (b) { b.classList.toggle("on", b.getAttribute("data-cat") === glState.cat); });
      draw();
    });
    draw();
  }

  // ---------- 付録：ビールの地図 ----------
  var mapState = { map: "europe", zoom: 1, sel: -1 }, mapRO = null;
  function mercY(lat) { return Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * 180 / Math.PI; }
  function mapView() {
    stopKeys();
    var SH = window.MAP_SHAPES, PL = window.MAP_PLACES;
    var m = SH[mapState.map];
    var b = m.bbox, x0 = b[0], y0 = mercY(b[1]), sc = m.w / (b[2] - b[0]);
    function P(lon, lat) { return [(lon - x0) * sc, m.h - (mercY(lat) - y0) * sc]; }
    var EU = ["uk", "de", "be"], overview = mapState.map === "europe";
    var places = PL.map(function (p, i) { return { p: p, i: i }; }).filter(function (o) {
      return o.p.map === mapState.map || (overview && EU.indexOf(o.p.map) >= 0);
    });
    var svg = '<svg viewBox="0 0 ' + m.w + " " + m.h + '" role="img" aria-label="' + esc(m.title) + 'の地図">' +
      m.lands.map(function (l) { return '<path class="land' + (l.hl ? " hl" : "") + '" d="' + l.d + '"/>'; }).join("") +
      m.lands.filter(function (l) { return l.hl && l.lx != null; }).map(function (l) {
        return '<text class="cname" x="' + l.lx + '" y="' + l.ly + '">' + esc(l.name) + "</text>";
      }).join("") +
      places.map(function (o) {
        var xy = P(o.p.lon, o.p.lat), left = o.p.side === "left";
        return '<g class="pin' + (o.i === mapState.sel ? " on" : "") + '" data-pi="' + o.i + '" tabindex="0" role="button" aria-label="' + esc(o.p.name) + '">' +
          '<circle cx="' + xy[0].toFixed(1) + '" cy="' + xy[1].toFixed(1) + '" r="7"/>' +
          (overview ? "" : '<text data-x="' + xy[0].toFixed(1) + '" data-y="' + xy[1].toFixed(1) + '" data-side="' + (left ? -1 : 1) + '" data-dy="' + (o.p.dy || 0) + '"' + (left ? ' text-anchor="end"' : "") + ">" + esc(o.p.short || o.p.name) + "</text>") + "</g>";
      }).join("") + "</svg>";
    render("ビールの地図",
      '<div class="tabs">' + ["europe", "uk", "de", "be", "america", "japan"].map(function (k) {
        return '<button class="tab' + (k === mapState.map ? " on" : "") + '" data-map="' + k + '">' + esc(SH[k].title) + "</button>";
      }).join("") + "</div>" +
      '<div class="row" style="justify-content:space-between;margin-bottom:8px"><span class="muted">' + (overview ? "点をタップすると解説が出ます。地名は各地域の地図で表示" : "地名をタップすると解説が出ます") + '</span><span class="row">' +
      '<button class="btn" id="zout" aria-label="縮小"' + (mapState.zoom === 1 ? " disabled" : "") + '>－</button><button class="btn" id="zin" aria-label="拡大"' + (mapState.zoom === 3 ? " disabled" : "") + ">＋</button></span></div>" +
      '<div class="mapwrap z' + mapState.zoom + '" id="mapwrap">' + svg + "</div>" +
      '<div id="place" class="place"></div>' +
      '<h2>' + esc(m.title) + 'の地名一覧</h2><div class="box plist">' + places.map(function (o) {
        return '<button data-pi="' + o.i + '">' + esc(o.p.name) + "<span>" + esc(o.p.country) + "</span></button>";
      }).join("") + "</div>" +
      '<p class="muted">地図データ：Natural Earth、dataofjapan/land（簡略化）。位置はおおよそです。</p>');
    function show(i, scroll) {
      mapState.sel = i;
      var p = PL[i];
      Array.prototype.forEach.call(view.querySelectorAll(".pin"), function (g) { g.classList.toggle("on", Number(g.getAttribute("data-pi")) === i); });
      fit();
      var el = document.getElementById("place");
      el.innerHTML = '<div class="box"><h3>' + esc(p.name) + '</h3><div class="muted">' + esc(p.country) + "</div>" +
        "<ul>" + p.facts.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>" +
        (p.styles.length ? '<div class="tags">' + p.styles.map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") + "</div>" : "") + "</div>";
      if (scroll) el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    on("[data-map]", "click", function () { mapState.map = this.getAttribute("data-map"); mapState.sel = -1; mapView(); });
    on("[data-pi]", "click", function () { show(Number(this.getAttribute("data-pi")), true); });
    on(".pin", "keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); show(Number(this.getAttribute("data-pi")), true); } });
    // 画面の幅に関係なく、文字と点が一定の大きさで見えるように調整する
    function fit() {
      var w = document.getElementById("mapwrap"); if (!w) return;
      var svgEl = w.querySelector("svg"); var k = m.w / svgEl.clientWidth;
      svgEl.style.setProperty("--k", k);
      Array.prototype.forEach.call(svgEl.querySelectorAll(".pin circle"), function (c) { c.setAttribute("r", (c.parentNode.classList.contains("on") ? 9 : 7) * k); });
      Array.prototype.forEach.call(svgEl.querySelectorAll(".pin text"), function (t) {
        t.setAttribute("x", Number(t.getAttribute("data-x")) + Number(t.getAttribute("data-side")) * 11 * k);
        t.setAttribute("y", Number(t.getAttribute("data-y")) + (4.5 + Number(t.getAttribute("data-dy"))) * k);
      });
    }
    if (mapRO) mapRO.disconnect();
    mapRO = new ResizeObserver(fit); mapRO.observe(document.getElementById("mapwrap"));
    function zoom(d) {
      var w = document.getElementById("mapwrap");
      var cx = (w.scrollLeft + w.clientWidth / 2) / w.scrollWidth, cy = (w.scrollTop + w.clientHeight / 2) / w.scrollHeight;
      mapState.zoom = Math.max(1, Math.min(3, mapState.zoom + d));
      w.className = "mapwrap z" + mapState.zoom;
      w.scrollLeft = cx * w.scrollWidth - w.clientWidth / 2; w.scrollTop = cy * w.scrollHeight - w.clientHeight / 2;
      document.getElementById("zin").disabled = mapState.zoom === 3;
      document.getElementById("zout").disabled = mapState.zoom === 1;
      fit();
    }
    document.getElementById("zin").addEventListener("click", function () { zoom(1); });
    document.getElementById("zout").addEventListener("click", function () { zoom(-1); });
    if (mapState.sel >= 0 && PL[mapState.sel].map === mapState.map) show(mapState.sel, false);
  }

  // ---------- 設定 ----------
  function settings() {
    stopKeys();
    var answered = Object.keys(db.records).length;
    render("設定",
      '<div class="box"><h3>表示</h3>' +
      '<label class="chk"><input type="checkbox" id="dark"' + (db.prefs.dark ? " checked" : "") + "><span>ダークモード</span></label>" +
      '<div class="row" style="margin-top:8px">文字サイズ ' + ["s", "m", "l"].map(function (k) {
        var cur = db.prefs.fs || "m";
        return '<button class="btn' + (cur === k ? " primary" : "") + '" data-fs="' + k + '">' + { s: "小", m: "中", l: "大" }[k] + "</button>";
      }).join("") + "</div>" +
      '<div style="margin-top:12px">評価ボタンの配置</div><div class="chips" style="margin-top:6px">' + [["grid", "2×2"], ["wide", "1＋3"], ["soft", "1＋3（控えめ）"]].map(function (o) {
        var cur = db.prefs.layout || "soft";
        return '<button class="chip' + (cur === o[0] ? " on" : "") + '" data-layout="' + o[0] + '">' + o[1] + "</button>";
      }).join("") + "</div></div>" +
      '<div class="box"><h3>学習記録のバックアップ</h3><p class="muted">記録はこの端末のブラウザ内にだけ保存されます。PC とスマホで引き継ぐときや、ブラウザのデータを消す前に書き出してください。（回答済み ' + answered + "問）</p>" +
      '<div class="row"><button class="btn primary" id="exp">書き出す</button><label class="btn">読み込む<input type="file" id="imp" accept=".json,application/json" hidden></label></div></div>' +
      '<div class="box"><h3>学習記録のリセット</h3><div class="row"><select id="rs-ch" class="btn"><option value="">すべてのチャプター</option>' +
      CH.map(function (c) { return '<option value="' + c.id + '">' + SECTION[c.section] + "：" + esc(c.title) + "</option>"; }).join("") +
      '</select><button class="btn danger" id="reset">リセット</button></div><p class="muted" id="rs-msg"></p></div>' +
      '<p class="muted">問題数 ' + QS.length + "問</p>");
    document.getElementById("dark").addEventListener("change", function () { db.prefs.dark = this.checked; save(); applyPrefs(); });
    on("[data-layout]", "click", function () { db.prefs.layout = this.getAttribute("data-layout"); save(); settings(); });
    on("[data-fs]", "click", function () { db.prefs.fs = this.getAttribute("data-fs"); save(); applyPrefs(); settings(); });
    document.getElementById("exp").addEventListener("click", function () {
      var blob = new Blob([JSON.stringify(db, null, 1)], { type: "application/json" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "beerjudge-record-" + new Date().toISOString().slice(0, 10) + ".json";
      document.body.appendChild(a); a.click(); a.remove();
    });
    document.getElementById("imp").addEventListener("change", function () {
      var f = this.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var d = JSON.parse(rd.result);
          if (!d || d.version !== 1 || typeof d.records !== "object") throw new Error();
          db = d; db.prefs = db.prefs || {}; db.lastSettings = db.lastSettings || {}; save(); applyPrefs(); settings();
          document.getElementById("rs-msg").textContent = "記録を読み込みました。";
        } catch (e) { document.getElementById("rs-msg").textContent = "読み込めませんでした。書き出したファイルを選んでください。"; }
      };
      rd.readAsText(f);
    });
    var armed = false;
    document.getElementById("reset").addEventListener("click", function () {
      var ch = document.getElementById("rs-ch").value;
      var msg = document.getElementById("rs-msg");
      if (!armed) { armed = true; this.textContent = "本当にリセットする"; msg.textContent = (ch ? CH_BY_ID[ch].title : "すべて") + " の記録を消します。もう一度押すと実行します。"; return; }
      Object.keys(db.records).forEach(function (id) { if (!ch || id.indexOf(ch + "-") === 0) delete db.records[id]; });
      save(); settings();
      document.getElementById("rs-msg").textContent = (ch ? CH_BY_ID[ch].title : "すべて") + " の記録をリセットしました。";
    });
  }

  document.getElementById("btn-home").addEventListener("click", home);

  // オフライン対応（https または localhost のときのみ）
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    navigator.serviceWorker.register("sw.js");
  }

  home();
})();
