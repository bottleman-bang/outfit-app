"""2단계: OSM에서 못 찾은 골프장을 Nominatim(이름·주소)으로 좌표 찾기 → step2.json (1초에 1번, 캐시)"""
import json, sys, time, math, re, os, urllib.request, urllib.parse
IN, OUT, CACHE = sys.argv[1:4]
cache = json.load(open(CACHE)) if os.path.exists(CACHE) else {}
BAD = {'아난티클럽제주', '블랙스톤제주'}  # 이름이 비슷한 다른 골프장과 잘못 이어짐

def km(a, b, c, d):
    r = math.radians
    return 6371 * math.hypot((r(d) - r(b)) * math.cos(r((a + c) / 2)), r(c) - r(a))

def q(s):
    if s in cache: return cache[s]
    u = 'https://nominatim.openstreetmap.org/search?' + urllib.parse.urlencode({'format': 'jsonv2', 'countrycodes': 'kr', 'limit': 5, 'q': s, 'accept-language': 'ko'})
    req = urllib.request.Request(u, headers={'User-Agent': 'morningpick-golf-list/1.0 (personal non-commercial)'})
    try: res = json.load(urllib.request.urlopen(req, timeout=20))
    except Exception as e: print('err', s, e); res = []
    cache[s] = res; time.sleep(1.1)
    json.dump(cache, open(CACHE, 'w'), ensure_ascii=False)
    return res

d = json.load(open(IN))
fixed = 0
for r in d:
    if r['src'] and r.get('score', 0) >= 0.8 and r['name'] not in BAD: continue
    lim = 15 if r['aq'] == 'dong' else 35
    addr = re.sub(r'\(.*?\)', '', r['addr']).strip()
    base = re.sub(r'\(.*?\)|㈜', '', r['name']).strip()
    tries = [base, addr, re.sub(r'\s*\d[\d\-]*$', '', addr)]
    hit = None
    for s in tries:
        for x in q(s):
            la, lo = float(x['lat']), float(x['lon'])
            if r['alat'] and km(r['alat'], r['alon'], la, lo) > lim: continue
            hit = (la, lo, 'nominatim:' + ('name' if s == base else 'addr')); break
        if hit: break
    if hit:
        r.update(lat=hit[0], lon=hit[1], src=hit[2]); fixed += 1
    elif not r['src'] or r['name'] in BAD:
        r.update(lat=r['alat'], lon=r['alon'], src='dong' if r['aq'] == 'dong' else 'area')
    if r['name'] in BAD: r['en'] = None
json.dump(d, open(OUT, 'w'), ensure_ascii=False, indent=0)
from collections import Counter
print(fixed, Counter(x['src'] if not str(x['src']).startswith('nom') else x['src'] for x in d))
