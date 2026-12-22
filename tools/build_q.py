# 問題原稿（TSV: 難易度<TAB>問題<TAB>回答[<TAB>解説]）からアプリ用 JS と確認用 CSV を作る
# 使い方: python3 build_q.py 原稿フォルダ 出力dataフォルダ CSV出力先
import sys, os, json, csv, glob, re
src, out, csvp = sys.argv[1], sys.argv[2], sys.argv[3]
rows = []
for f in sorted(glob.glob(os.path.join(src, '*.tsv'))):
    ch = os.path.splitext(os.path.basename(f))[0]
    n = {1: 0, 2: 0, 3: 0}; lines = []
    for ln, line in enumerate(open(f, encoding='utf-8'), 1):
        line = line.rstrip('\n')
        if not line.strip() or line.startswith('#'): continue
        p = [x for x in (line.split('\t') if '\t' in line else line.split('|'))]
        if len(p) < 3: raise SystemExit(f'{f}:{ln}: 列が足りません: {line}')
        lv = int(p[0]); q, a = p[1].strip(), p[2].strip()
        note = p[3].strip() if len(p) > 3 else ''
        styleNo = p[4].strip() if len(p) > 4 else ''
        m = re.search(r'（(\d+)つ', q)
        items = len(a.split('、'))
        if items > 1 and not m: print(f'  注意 {f}:{ln}: 回答が複数なのに個数がない: {q}')
        if m and int(m.group(1)) != items: print(f'  注意 {f}:{ln}: 個数{m.group(1)}と回答数{items}が違う: {q} / {a}')
        n[lv] += 1
        qid = f'{ch}-{lv}-{n[lv]:03d}'
        # 除外した問題: 番号だけ使って出力しない（後ろの問題の ID がずれないように）
        if q.startswith('【除外】'): continue
        lines.append((qid, q, a, note, styleNo))
        rows.append([qid, ch, lv, q, a, note, styleNo])
    with open(os.path.join(out, f'{ch}.js'), 'w', encoding='utf-8') as w:
        w.write(f'// {ch} の問題（問題原稿/{ch}.tsv から生成）\n')
        for qid, q, a, note, sn in lines:
            opt = {}
            if note: opt['note'] = note
            if sn: opt['styleNo'] = sn
            w.write('Q(%s, %s, %s%s);\n' % (json.dumps(qid, ensure_ascii=False), json.dumps(q, ensure_ascii=False), json.dumps(a, ensure_ascii=False), (', ' + json.dumps(opt, ensure_ascii=False)) if opt else ''))
    print(ch, len(lines), n)
with open(csvp, 'w', encoding='utf-8-sig', newline='') as w:
    c = csv.writer(w); c.writerow(['ID', 'チャプター', '難易度', '問題', '回答', '解説', 'スタイル番号']); c.writerows(rows)
print('total', len(rows))
