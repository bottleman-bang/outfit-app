"""1단계: 공식 골프장 목록(문체부 CSV)에 OpenStreetMap 좌표·영문 이름 붙이기 → step1.json"""
import csv, json, re, sys, math
from difflib import SequenceMatcher

CSV, OSM, REG, OUT = sys.argv[1:5]

SUFFIX = re.compile(r'(골프앤리조트|골프&리조트|골프리조트|컨트리클럽|컨트리크럽|골프클럽|골프클럽앤리조트|골프장|골프코스|골프링크스|클럽|리조트|c\.?c\.?|g\.?c\.?|country\s*club|golf\s*club|golf|resort|cc|gc|\(.*?\)|[\s\.\-&·,㈜])', re.I)
def core(n):
    return SUFFIX.sub('', (n or '').lower())

# 행정동 중심 좌표 (regions.js) — 주소 검증·대체용
txt = open(REG, encoding='utf-8').read()
sido = json.loads(re.search(r'KR_SIDO=(\[.*?\]);', txt).group(1))
dong = re.search(r'KR_DONG="(.*?)";', txt, re.S).group(1).split('\\n')
D = []
for line in dong:
    p = line.split('|')
    if len(p) == 5: D.append((sido[int(p[0])], p[1], p[2], float(p[3]), float(p[4])))

def km(a, b, c, d):
    r = math.radians
    x = (r(d) - r(b)) * math.cos(r((a + c) / 2)); y = r(c) - r(a)
    return 6371 * math.hypot(x, y)

SIDO_OF = {'강원': '강원', '경기': '경기', '경북': '경상북', '경남': '경상남', '충북': '충청북', '충남': '충청남', '전북': '전북', '전남': '전남', '제주': '제주', '인천': '인천', '부산': '부산', '울산': '울산', '대구': '대구', '광주': '광주', '대전': '대전', '세종': '세종', '서울': '서울'}

def anchor(region, addr):
    """주소의 시군구 + 읍면동으로 가장 가까운 행정동 중심 찾기"""
    toks = re.sub(r'[(),]', ' ', addr).split()
    sd = SIDO_OF[region]
    cand = [d for d in D if d[0].startswith(sd) or (region == '광주' and '광주' in d[0]) or (region == '전남' and '광주' in d[0])]
    gu = [t for t in toks if re.search(r'(시|군|구)$', t) and not re.search(r'(특별시|광역시|도)$', t)]
    if gu:
        c2 = [d for d in cand if all(g in d[1] for g in gu)] or [d for d in cand if gu[0] in d[1]] or [d for d in cand if any(g[:-1] in d[1] for g in gu)]
        if c2: cand = c2
    em = [t for t in toks if re.search(r'[가-힣](읍|면|동|가)$', t) and not re.search(r'\d', t)]
    for e in em:
        c3 = [d for d in cand if d[2] == e] or [d for d in cand if len(e) > 2 and d[2].startswith(e[:-1])]
        if c3: return c3[0][3], c3[0][4], 'dong'
    if cand:
        return sum(d[3] for d in cand) / len(cand), sum(d[4] for d in cand) / len(cand), 'gu'
    return None, None, None

osm = []
for x in json.load(open(OSM))['elements']:
    t = x.get('tags', {})
    n = t.get('name:ko') or t.get('name')
    if not n: continue
    if re.search(r'연습장|스크린|range|driving|파크골프|미니|퍼팅|park\s*golf', (n + ' ' + t.get('name', '')), re.I): continue
    c = x.get('center') or {'lat': x.get('lat'), 'lon': x.get('lon')}
    if c['lat'] is None: continue
    osm.append({'n': n, 'raw': t.get('name'), 'en': t.get('name:en'), 'lat': c['lat'], 'lon': c['lon'], 'k': core(n), 'kr': core(t.get('name')), 'ke': core(t.get('name:en'))})

rows = list(csv.DictReader(open(CSV, encoding='utf-8-sig')))
out, stat = [], {'osm': 0, 'none': 0}
for r in rows:
    name = r['이름'].strip()
    alat, alon, aq = anchor(r['지역'], r['소재지'])
    k = core(name)
    best, bs = None, 0
    for o in osm:
        s = max(SequenceMatcher(None, k, o['k']).ratio() if o['k'] else 0, SequenceMatcher(None, k, o['kr']).ratio() if o['kr'] else 0)
        if k and o['k'] and (k in o['k'] or o['k'] in k) and min(len(k), len(o['k'])) >= 2: s = max(s, 0.85)
        dist = km(alat, alon, o['lat'], o['lon']) if alat else 99
        lim = 12 if aq == 'dong' else 30
        if dist > lim: continue
        s -= dist / 200
        if s > bs: best, bs = o, s
    rec = {'name': name, 'region': r['지역'], 'addr': r['소재지'].strip(), 'holes': int(float(r['홀'] or 0)), 'type': r['구분'], 'sido': r['행정구역_시도명(현행)'], 'sgg': r['행정구역_시군구명'], 'alat': alat, 'alon': alon, 'aq': aq}
    if best and bs >= 0.62:
        rec.update(lat=best['lat'], lon=best['lon'], src='osm', osm=best['n'], en=best['en'], score=round(bs, 2)); stat['osm'] += 1
    else:
        rec.update(src=None); stat['none'] += 1
    out.append(rec)
json.dump(out, open(OUT, 'w'), ensure_ascii=False, indent=0)
print(stat)
