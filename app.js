(function () {
  "use strict";

  var STORE_KEY = "beerjudge.v1";
  var RATES = [
    { key: "known", label: "分かった", desc: "正しく答えられた" },
    { key: "forgot", label: "思い出せなかった", desc: "知っているはず" },
    { key: "wrong", label: "間違えた", desc: "答えたが誤り" },
    { key: "unknown", label: "全く分からなかった", desc: "知らなかった" }
  ];
  var TARGETS = [{ key: "none", label: "未回答" }].concat(RATES);
  var LABEL = {}; TARGETS.forEach(function (t) { LABEL[t.key] = t.label; });
  var SECTION = { knowledge: "知識編", style: "ビアスタイル編" };

  var CH = window.CHAPTERS;
  var QS = window.QUESTIONS;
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

  // ---------- ホーム ----------
  function home() {
    stopKeys();
    function tile(act, name, sub) {
      return '<button class="tile" data-act="' + act + '"><b>' + name + '</b><span class="muted">' + sub + "</span></button>";
    }
    function secInfo(sec) {
      var list = QS.filter(function (q) { return CH_BY_ID[q.chapter].section === sec; });
      var c = countBy(list);
      return list.length + "問 ・ 習得 " + pct(c, list.length) + "%" + stackBar(c, list.length);
    }
    var weak = QS.filter(function (q) { var l = lastOf(q.id); return l === "wrong" || l === "forgot" || l === "unknown"; }).length;
    render("ビアジャッジ単語帳",
      '<div class="grid">' +
      tile("knowledge", "知識編", secInfo("knowledge")) +
      tile("style", "ビアスタイル編", secInfo("style")) +
      tile("all", "総合テスト", "全チャプターから出題") +
      tile("weak", "苦手問題", "要復習 " + weak + "問") +
      tile("stats", "成績", "チャプター別の集計") +
      tile("settings", "設定", "記録のバックアップ・表示") +
      "</div>" +
      '<p class="muted" style="margin-top:24px">全' + QS.length + "問 ・ 前回の設定で続ける場合は各メニューを開くと前回の条件が選ばれています。</p>");
    on("[data-act]", "click", function () {
      var a = this.getAttribute("data-act");
      if (a === "stats") return stats();
      if (a === "settings") return settings();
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
          (s.chapters.indexOf(c.id) >= 0 ? " checked" : "") + '><span>' + c.id + " " + esc(c.title) +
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
      '<div class="sticky-foot"><button id="start" class="btn block"></button></div>');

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
        '<div class="qmeta"><span>' + q.chapter + " " + esc(ch.title) + "</span><span>難易度 " + q.level + " ・ " + (i + 1) + " / " + list.length + "</span></div>" +
        '<div class="progress"><div style="width:' + (i / list.length * 100) + '%"></div></div>' +
        '<div class="qcard"><div class="qtext">' + esc(q.q) + "</div>" +
        (shown ? '<div class="atext">' + esc(q.a) + (q.note ? '<div class="note">' + esc(q.note) + "</div>" : "") + "</div>" : "") +
        "</div>" +
        '<div class="qfoot">' +
        (shown
          ? '<div class="rates">' + RATES.map(function (r, n) {
              return '<button class="rate r-' + r.key + '" data-rate="' + r.key + '">' + r.label + "<small>" + (n + 1) + "</small></button>";
            }).join("") + "</div>"
          : '<button id="show" class="btn block" style="padding:18px">答えを見る</button>') +
        '<div class="qtools"><button class="link" id="undo"' + (answers.length ? "" : " disabled") + '>← 1問戻る</button><button class="link" id="quit">中断する</button></div>' +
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
        return "<div>" + esc(q.q) + '<br><b style="color:var(--accent)">' + esc(q.a) + "</b></div>";
      }).join("") + "</div></div>" : "") +
      '<div class="row" style="flex-direction:column;align-items:stretch">' +
      (notKnown.length ? '<button class="btn" id="retry-nk">分かった 以外をもう一度（' + notKnown.length + "問）</button>" : "") +
      '<button class="btn ghost" id="again">同じ設定でもう一度</button>' +
      '<button class="btn ghost" id="gohome">ホームへ</button></div>');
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
        html += '<div class="box"><h3><span>' + c.id + " " + esc(c.title) + '</span><span class="muted">習得 ' + pct(cAll, list.length) + "%</span></h3>" +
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
    render(c.id + " 問題一覧",
      '<p class="muted">' + esc(c.title) + "</p>" + legend() +
      '<div class="box qlist">' + list.map(function (q) {
        var r = db.records[q.id]; var l = lastOf(q.id);
        var cnt = r ? RATES.map(function (x) { return x.label.slice(0, 2) + r.counts[x.key]; }).join(" ") : "";
        return '<div><i class="dot" style="background:var(--' + l + ')"></i> <span class="muted">難' + q.level + "</span> " + esc(q.q) +
          '<br><b style="color:var(--accent)">' + esc(q.a) + '</b> <span class="muted">' + cnt + "</span></div>";
      }).join("") + "</div>" +
      '<button class="btn ghost block" id="back">成績へ戻る</button>');
    document.getElementById("back").addEventListener("click", stats);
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
        return '<button class="btn' + (cur === k ? "" : " ghost") + '" data-fs="' + k + '">' + { s: "小", m: "中", l: "大" }[k] + "</button>";
      }).join("") + "</div></div>" +
      '<div class="box"><h3>学習記録のバックアップ</h3><p class="muted">記録はこの端末のブラウザ内にだけ保存されます。PC とスマホで引き継ぐときや、ブラウザのデータを消す前に書き出してください。（回答済み ' + answered + "問）</p>" +
      '<div class="row"><button class="btn" id="exp">書き出す</button><label class="btn ghost">読み込む<input type="file" id="imp" accept=".json,application/json" hidden></label></div></div>' +
      '<div class="box"><h3>学習記録のリセット</h3><div class="row"><select id="rs-ch" class="btn ghost"><option value="">すべてのチャプター</option>' +
      CH.map(function (c) { return '<option value="' + c.id + '">' + c.id + " " + esc(c.title) + "</option>"; }).join("") +
      '</select><button class="btn ghost" id="reset" style="color:var(--unknown)">リセット</button></div><p class="muted" id="rs-msg"></p></div>' +
      '<p class="muted">問題数 ' + QS.length + "問</p>");
    document.getElementById("dark").addEventListener("change", function () { db.prefs.dark = this.checked; save(); applyPrefs(); });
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
      if (!armed) { armed = true; this.textContent = "本当にリセットする"; msg.textContent = (ch ? ch : "すべて") + " の記録を消します。もう一度押すと実行します。"; return; }
      Object.keys(db.records).forEach(function (id) { if (!ch || id.indexOf(ch + "-") === 0) delete db.records[id]; });
      save(); settings();
      document.getElementById("rs-msg").textContent = (ch ? ch : "すべて") + " の記録をリセットしました。";
    });
  }

  document.getElementById("btn-home").addEventListener("click", home);

  // オフライン対応（https または localhost のときのみ）
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    navigator.serviceWorker.register("sw.js");
  }

  home();
})();
