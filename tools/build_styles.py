# ガイドライン2026 の抽出データ(ents.json)から、色合い・数値の問題を各スタイル章の原稿に追加する
import json, sys, re, os
ents = json.load(open(sys.argv[1], encoding='utf-8')); src = sys.argv[2]
CH = {
 'S01': '42-52', 'S02': '38-41,53-56', 'S03': '59-60,64-66', 'S04': '67-71,74-76',
 'S05': '22,27-30,34-35,61-63,72-73', 'S06': '77-83,89-90', 'S07': '84-88,91-95',
 'S08': '57-58,96-110', 'S09': '1-15', 'S10': '16-21,23-26,31-33,36-37',
}
# 数値（アルコール度数・苦味価）を出題する代表的なスタイル
NUM = set(sys.argv[3].split(','))
def rng(spec):
    s = set()
    for p in spec.split(','):
        a, _, b = p.partition('-'); s |= set(range(int(a), int(b or a) + 1))
    return s
MARK = '# --- 自動生成（build_styles.py）：ここから下は手で編集しない ---'
for ch, spec in CH.items():
    nums = rng(spec)
    lines = []
    for e in ents:
        base = int(e['no'].split('-')[0])
        if base not in nums: continue
        nm = e['name']
        if e.get('color') and 'ベース' not in e['color'] and len(e['color']) <= 45:
            c = e['color'].replace('の範囲', '').strip('、 ')
            lines.append(f"2 | {nm}の色合いの範囲は？（ガイドライン2026） | {c} | | {e['no']}")
        if e['no'] in NUM:
            if e.get('abv'):
                lines.append(f"3 | {nm}のアルコール度数の範囲は？（ガイドライン2026） | {e['abv'].replace(' ABV','')} | | {e['no']}")
            if e.get('ibu'):
                lines.append(f"3 | {nm}の苦味価の範囲は？（ガイドライン2026） | {e['ibu']} | | {e['no']}")
    p = os.path.join(src, ch + '.tsv')
    body = open(p, encoding='utf-8').read() if os.path.exists(p) else f'# {ch}\n'
    body = body.split(MARK)[0].rstrip('\n') + '\n\n' + MARK + '\n' + '\n'.join(lines) + '\n'
    open(p, 'w', encoding='utf-8').write(body)
    print(ch, 'auto', len(lines))
