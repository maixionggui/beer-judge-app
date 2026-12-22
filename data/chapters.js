// チャプター定義（並び順は表示順。K15 は後から追加したため K01 の次に置いている）
window.CHAPTERS = [
  { id: "K01", section: "knowledge", title: "ビールの基礎と分類" },
  { id: "K15", section: "knowledge", title: "スタイル体系と酒類の区分" },
  { id: "K02", section: "knowledge", title: "ビールの歴史と文化" },
  { id: "K03", section: "knowledge", title: "麦芽と副原料" },
  { id: "K04", section: "knowledge", title: "ホップ" },
  { id: "K05", section: "knowledge", title: "酵母と発酵" },
  { id: "K06", section: "knowledge", title: "水" },
  { id: "K07", section: "knowledge", title: "醸造工程" },
  { id: "K08", section: "knowledge", title: "成分と数値指標" },
  { id: "K09", section: "knowledge", title: "官能評価とテイスティング" },
  { id: "K10", section: "knowledge", title: "オフフレーバー" },
  { id: "K11", section: "knowledge", title: "品質管理・保存・提供" },
  { id: "K12", section: "knowledge", title: "ビアジャッジング" },
  { id: "K13", section: "knowledge", title: "世界と日本のビール" },
  { id: "K14", section: "knowledge", title: "ビールと料理" },
  { id: "S01", section: "style", title: "ドイツ・チェコ・オーストリアのラガー" },
  { id: "S02", section: "style", title: "北米・インターナショナルのラガー" },
  { id: "S03", section: "style", title: "ドイツ系エールと小麦ビール" },
  { id: "S04", section: "style", title: "ベルギー・フランスのエール" },
  { id: "S05", section: "style", title: "サワーと野生酵母のビール" },
  { id: "S06", section: "style", title: "英国のエール" },
  { id: "S07", section: "style", title: "ポーター・スタウトとアイルランド・スコットランドのエール" },
  { id: "S08", section: "style", title: "北米のエール" },
  { id: "S09", section: "style", title: "フルーツ・スパイス・特殊原料のビール" },
  { id: "S10", section: "style", title: "熟成・木樽・スモーク・その他スペシャルティ" }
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
