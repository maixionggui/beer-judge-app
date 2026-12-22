// チャプター定義（並び順は表示順）。問題は data/K01.js〜S10.js（問題原稿/*.tsv から tools/build_q.py で生成）
window.CHAPTERS = [
  { id: "K01", section: "knowledge", title: "ビールの基礎・分類と酒類の区分" },
  { id: "K02", section: "knowledge", title: "ビールの歴史と文化" },
  { id: "K03", section: "knowledge", title: "麦芽・副原料と水" },
  { id: "K04", section: "knowledge", title: "ホップ" },
  { id: "K05", section: "knowledge", title: "酵母と発酵" },
  { id: "K06", section: "knowledge", title: "醸造工程" },
  { id: "K07", section: "knowledge", title: "成分と数値指標" },
  { id: "K08", section: "knowledge", title: "官能評価とテイスティング" },
  { id: "K09", section: "knowledge", title: "オフフレーバー" },
  { id: "K10", section: "knowledge", title: "保存・提供と料理" },
  { id: "K11", section: "knowledge", title: "ビアジャッジング" },
  { id: "K12", section: "knowledge", title: "世界と日本のビール" },
  { id: "S01", section: "style", title: "ドイツ・チェコ・オーストリアのラガー" },
  { id: "S02", section: "style", title: "北米・インターナショナルのラガー" },
  { id: "S03", section: "style", title: "ドイツ系エールと小麦ビール" },
  { id: "S04", section: "style", title: "ベルギー・フランスのエール" },
  { id: "S05", section: "style", title: "サワーと野生酵母のビール" },
  { id: "S06", section: "style", title: "イギリスのエール" },
  { id: "S07", section: "style", title: "ポーター・スタウトとアイルランド・スコットランドのエール" },
  { id: "S08", section: "style", title: "アメリカと新世界のエール" },
  { id: "S09", section: "style", title: "アメリカン・ウィートと副材料のビール" },
  { id: "S10", section: "style", title: "アルコール度数・熟成・スモーク・ヒストリカル" }
];
window.QUESTIONS = [];
// 問題追加用: Q("K01-1-001", "問題文", "回答", { note, styleNo, source })
// ID は「チャプター-難易度-連番」。学習記録は ID に紐づくため、一度付けた ID は変えないこと。
window.Q = function (id, q, a, opt) {
  opt = opt || {};
  var p = id.split("-");
  window.QUESTIONS.push({
    id: id, chapter: p[0], level: Number(p[1]), q: q, a: a,
    note: opt.note || "", styleNo: opt.styleNo || null, source: opt.source || "general"
  });
};
