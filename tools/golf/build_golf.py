"""3단계: 앱용 골프장 DB(golf.js) 만들기 — 한글/영문 이름, 별칭, 주소, 홀, 구분, 좌표
사용: python3 build_golf.py step2.json ../../golf.js
- 영문 이름: OSM name:en(확실히 같은 곳일 때) > 외래어 사전 + 국어 로마자 표기법 자동 변환
- 같은 이름·주소로 나뉜 인허가(회원제/대중제)는 하나로 합쳐요
"""
import json, re, sys
IN, OUT = sys.argv[1:3]

# 외래어(한글 표기) → 영어 — 길이가 긴 것부터 맞춰요
LOAN = {
 '컨트리클럽': 'Country Club', '컨트리': 'Country', '칸트리클럽': 'Country Club', '칸트리': 'Country', '구락부': 'Club',
 '골프앤리조트': 'Golf & Resort', '골프&리조트': 'Golf & Resort', '골프리조트': 'Golf Resort', '골프클럽': 'Golf Club', '골프링크스': 'Golf Links',
 '골프장': 'Golf Course', '골프': 'Golf', '클럽': 'Club', '리조트': 'Resort', '퍼블릭': 'Public', '대중제': 'Public', '대중형': 'Public', '대중': 'Public',
 '일반대중홀': 'Public', '일반대중': 'Public', '비회원제': 'Non-member', '비회원': 'Non-member', '회원제': 'Members', '회원': 'Members', '앤': '&', '호텔': 'Hotel',
 '라이프스타일': 'Lifestyle', '파빌리온': 'Pavilion', '코스': 'Course', '레전드': 'Legend', '복지센터': 'Welfare Center', '운영': '', '목장': 'Ranch',
 '레이크사이드': 'Lakeside', '레이크': 'Lake', '사이드': 'Side', '시사이드': 'Seaside', '베이사이드': 'Bayside', '힐스': 'Hills', '힐': 'Hill', '밸리': 'Valley', '벨리': 'Valley',
 '파인': 'Pine', '스톤': 'Stone', '블랙': 'Black', '블루': 'Blue', '그린': 'Green', '골드': 'Gold', '실버': 'Silver', '로얄': 'Royal', '로열': 'Royal', '오션': 'Ocean',
 '비치': 'Beach', '마운틴': 'Mountain', '포레스트': 'Forest', '포레': 'Foret', '스카이': 'Sky', '뷰': 'View', '스프링스': 'Springs', '스프링': 'Spring', '빌': 'Ville',
 '파크': 'Park', '시티': 'City', '센추리': 'Century', '프라자': 'Plaza', '플라자': 'Plaza', '팰리스': 'Palace', '제이드': 'Jade', '오크': 'Oak', '이스트': 'East',
 '웨스트': 'West', '사우스': 'South', '노스': 'North', '레스피아': 'Respia', '오로라': 'Aurora', '메이플': 'Maple', '버치': 'Birch', '크리크': 'Creek', '베어': 'Bear',
 '베어즈': 'Bears', '베스트': 'Best', '크리스탈': 'Crystal', '다이아몬드': 'Diamond', '가든': 'Garden', '그레이스': 'Grace', '오렌지': 'Orange', '듄스': 'Dunes',
 '해피니스': 'Happiness', '코스모스': 'Cosmos', '레인보우': 'Rainbow', '플라밍고': 'Flamingo', '빅토리아': 'Victoria', '마이다스': 'Midas', '캐슬': 'Castle',
 '나인': 'Nine', '링크': 'Link', '링크스': 'Links', '월드컵': 'World Cup', '인터불고': 'Inter-Burgo', '잭': 'Jack', '니클라우스': 'Nicklaus', '코리아': 'Korea',
 '뉴': 'New', '더': 'The', '휘닉스': 'Phoenix', '알펜시아': 'Alpensia', '하이원': 'High1', '엘리시안': 'Elysian', '소노펠리체': 'Sono Felice', '비발디파크': 'Vivaldi Park',
 '용평': 'Yongpyong', '웰리힐리': 'Welli Hilli', '오너스': "Owner's", '마스터스': 'Masters', '시스타': 'Sista', '에콜리안': 'Ecolian', '골프존카운티': 'Golfzon County',
 '카운티': 'County', '베네스트': 'Benest', '스마트': 'Smart', '아난티': 'Ananti', '클럽디': 'Club D', '세이지우드': 'Sagewood', '오시아노': 'Oceano', '솔라시도': 'Solaseado',
 '마에스트로': 'Maestro', '샴발라': 'Shambhala', '라싸': 'Lhasa', '렉스필드': 'Rexfield', '세라지오': 'Seragio', '페럼': 'Ferrum', '프리스틴': 'Pristine', '아라미르': 'Aramir',
 '샤인빌': 'Shineville', '팬텀': 'Phantom', '사이프러스': 'Cypress', '핀크스': 'Pinx', '스카이힐': 'Sky Hill', '떼제베': 'TGV', '센테리움': 'Centerium', '힐데스하임': 'Hildesheim',
 '올데이': 'All Day', '옥스필드': 'Oxfield', '벨라스톤': 'Bellastone', '벨라': 'Bella', '카스카디아': 'Cascadia', '스프링베일': 'Springvale', '글렌로스': 'Glenross',
 '라비돌': 'La Vie d\'Or', '발리오스': 'Balios', '비전': 'Vision', '솔트베이': 'Salt Bay', '로제비앙': 'Rose Bien', '더반': 'Durban', '크로스비': 'Crosby', '아도니스': 'Adonis',
 '스타휴': 'Star Hue', '아리지': 'Ariji', '리베라': 'Rivera', '헤븐': 'Heaven', '아세코': 'Aseko', '에이치원': 'H1', '윈체스트': 'Winchest', '포웰': 'Powell',
 '에덴': 'Eden', '드비치': 'De Beach', '마우나': 'Mauna', '디아너스': 'The Honors', '선리치': 'Sunrich', '오펠': 'Opel', '펜타뷰': 'Penta View', '샤인힐': 'Shine Hill',
 '노블리아': 'Noblia', '마린': 'Marine', '하이스트': 'Highest', '베이스타즈': 'Baystars', '인서울': 'In Seoul', '필드': 'Field', '그랜드': 'Grand', '레이나': 'Reina',
 '르오네뜨': 'Le Honnete', '엘리체': 'Elyse', '조아': 'Joa', '아네스빌': 'Anesville', '에스페란사': 'Esperanza', '볼카노': 'Volcano', '시에나': 'Siena', '아덴': 'Aden',
 '라온': 'Raon', '골드리버': 'Gold River', '리버': 'River', '파인스톤': 'Pine Stone', '로얄링스': 'Royal Links', '솔라고': 'Solago', '로얄포레': 'Royal Foret', '스카이뷰': 'Sky View',
 '에스파크': 'S Park', '에스지': 'SG', '에스앤': 'S&', '메이': 'May', '라데나': 'Ladena', '파가니카': 'Paganica', '클럽모우': 'Club Mow', '이스턴': 'Eastern', '루트': 'Route',
 '레이크힐스': 'Lake Hills', '모우': 'Mow', '오투': 'O2', '하늘': 'Haneul', '바다': 'Bada', '제이엔제이': 'JNJ', '부민': 'Bumin', '디케이': 'DK', '레저': 'Leisure',
 '레저타운': 'Leisure Town', '타운': 'Town', '꿈드림': 'Kkumdeurim', '썬': 'Sun', '국제': 'International', '체력단련장': 'Golf Course', '트룬': 'Troon', '크리스': 'Chris', '캐슬렉스': 'Castlex', '마론': 'Maron', '설해원': 'Seolhaewon', '케이': 'K',
 '스테이': 'Stay', '카이': 'Kai', '와이': 'Y', '엠': 'M', '제이': 'J', '에스': 'S', '티': 'T', '씨': 'C', '지': 'G', '디': 'D',
}
KEYS = sorted(LOAN, key=len, reverse=True)
SEP = {'Country Club', 'Golf Club', 'Golf Course', 'Golf & Resort', 'Golf Resort', 'Golf Links', 'Club', 'Resort', 'Public', 'Members', 'Non-member', 'Course'}

# 국어의 로마자 표기법(간이): 초성·중성·종성 + 받침 연음 일부
CHO = ['g','kk','n','d','tt','r','m','b','pp','s','ss','','j','jj','ch','k','t','p','h']
JUNG = ['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i']
JONG = ['','k','k','k','n','n','n','t','l','k','m','l','l','l','p','l','m','p','p','t','t','ng','t','t','k','t','p','t']
def rom(s):
    out, prev = [], None
    for ch in s:
        c = ord(ch) - 0xAC00
        if not 0 <= c < 11172: out.append(ch); prev = None; continue
        i, m, f = c // 588, (c % 588) // 28, c % 28
        ini = CHO[i]
        if prev is not None and out:
            pf = prev  # 앞 글자 받침 + 이 글자 'ㅇ' → 연음
            if i == 11 and JONG[pf] and pf not in (21,):
                last = out.pop(); tail = JONG[pf]
                link = {'k': 'g', 't': 'd', 'p': 'b', 'l': 'r'}.get(tail, tail)
                out.append(last[:-len(tail)] if last.endswith(tail) else last); ini = link
            elif JONG[pf] == 'l' and i == 2: ini = 'l'
            elif JONG[pf] == 'n' and i == 5: out[-1] = out[-1][:-1] + 'l'; ini = 'l'
        out.append(ini + JUNG[m] + JONG[f]); prev = f
    return ''.join(out)

def english(name):
    s = re.sub(r'\((회원제|비회원제|대중제|대중형|회원|비회원|군 체력단련장)\)|㈜|주식회사', ' ', name).replace('(', ' ').replace(')', ' ')
    s = s.replace('Ⅱ', ' II').replace('·', ' ')
    s = re.sub(r'(?i)c\.c\.?', ' CC', s); s = re.sub(r'(?i)g\.c\.?', ' GC', s)
    words, i, buf = [], 0, ''
    def flush():
        nonlocal buf
        if buf: words.append(rom(buf).capitalize()); buf = ''
    while i < len(s):
        ch = s[i]
        if '가' <= ch <= '힣':
            for k in KEYS:
                if s.startswith(k, i) and (len(k) > 1 or not buf):
                    flush(); v = LOAN[k]
                    if v: words.append(v)
                    i += len(k); break
            else:
                buf += ch; i += 1
        else:
            flush()
            m = re.match(r'[A-Za-z0-9\-&\']+', s[i:])
            if m:
                w = m.group(0); words.append(w.upper() if w.lower() in ('cc', 'gc', 'ok', 'sk', 'jnj', 'ku') else (w if not w.islower() else w.capitalize())); i += len(w)
            else: i += 1
    flush()
    e = ' '.join(w for w in words if w)
    e = re.sub(r'\s+', ' ', e).replace(' & ', ' & ').replace('S& ', 'S&').strip()
    e = re.sub(r'\bClub D\b', 'Club D', e)
    return e

def clean_en(en):
    if not en: return None
    en = re.sub(r'[가-힣]+', '', en).strip(' -()').replace('Jeje', 'Jeju')  # OSM 오타
    return en or None

SIDO_SHORT = {'강원특별자치도': '강원', '경기도': '경기', '경상북도': '경북', '경상남도': '경남', '충청북도': '충북', '충청남도': '충남', '전북특별자치도': '전북', '전라남도': '전남',
              '제주특별자치도': '제주', '인천광역시': '인천', '부산광역시': '부산', '울산광역시': '울산', '대구광역시': '대구', '광주광역시': '광주', '대전광역시': '대전', '세종특별자치시': '세종', '서울특별시': '서울'}

def full_addr(r):
    a = re.sub(r'\s+', ' ', r['addr']).strip()
    a = re.sub(r'^(경기도|강원도|강원특별자치도|경상북도|경상남도|충청북도|충청남도|전라북도|전북특별자치도|전라남도|전남|제주특별자치도|인천시|인천광역시|부산광역시|울산광역시|대구광역시|광주광역시|대전광역시|대전|세종특별자치시|서울특별시)\s*', '', a)
    sgg = r['sgg'] or ''
    if sgg and not a.startswith(sgg.split()[0]):
        a = (sgg + ' ' + a) if not re.match(r'^(북구|남구|동구|서구|중구)', a) else (sgg.split()[0] + ' ' + a) if ' ' in sgg else a
    return SIDO_SHORT.get(r['sido'], r['region']) + ' ' + a

# 공식 목록 좌표 바로잡기 (OSM에서 확인한 실제 골프장 위치)
FIX = {'블랙스톤제주': (33.338, 126.309), '광릉CC(회원제)': (37.757, 127.244), '광릉CC(비회원제)': (37.757, 127.244), '김포SEASIDE 컨트리클럽': (37.703, 126.534),
       '에스지아름다운골프&리조트': (36.845, 126.919), '거창친환경대중골프장': (35.693, 128.054), '오로라 골프 앤 리조트': (37.204, 128.048), '나주힐스CC': (34.892, 126.725),
       '소노펠리체 컨트리클럽 비발디파크 웨스트': (37.640, 127.677), '케이밸리컨트리클럽': (36.074, 127.355)}
NO_ALIAS = {'아난티클럽제주', '블랙스톤제주', '광릉CC(회원제)', '광릉CC(비회원제)', '나주힐스CC'}
# 공식 목록(2024.12)에 없는 골프장 — 군 체력단련장, 이후 개장 등 (OSM)
EXTRA = [('알펜시아 트룬CC', 'Alpensia Troon CC', '강원 평창군 대관령면', 37.654, 128.658, '회원제'),
 ('세인트포 골프앤리조트', 'Saint Four Golf & Resort', '제주 제주시 구좌읍', 33.520, 126.738, '대중제'),
 ('제주컨트리클럽', 'Jeju Country Club', '제주 제주시 영평동', 33.431, 126.582, '회원제'),
 ('제주힐CC', 'Jeju Hill Country Club', '제주 제주시', 33.439, 126.603, '대중제'),
 ('라온프라이빗CC', 'Raon Private CC', '제주 제주시 한림읍', 33.378, 126.241, '회원제'),
 ('담양다이너스티CC', 'Damyang Dynasty CC', '전남 담양군', 35.308, 127.021, '대중제'),
 ('순창CC', 'Sunchang Country Club', '전북 순창군', 35.389, 127.123, '대중제'),
 ('아산CC', 'Asan CC', '충남 아산시', 36.843, 127.015, '대중제'),
 ('더시에나 벨루토CC', 'The Siena Velluto CC', '강원 횡성군', 37.328, 127.658, '회원제'),
 ('사우스링스 영암', 'South Links Yeongam', '전남 영암군 삼호읍', 34.737, 126.431, '대중제'),
 ('레이크힐스경남CC', 'Lake Hills Gyeongnam CC', '경남 고성군', 35.310, 128.573, '대중제'),
 ('칼레이트CC', 'Calate CC', '경북 군위군', 36.211, 128.524, '대중제'),
 ('남수원CC (군 체력단련장)', 'Namsuwon CC', '경기 수원시', 37.217, 127.007, '군 체력단련장'),
 ('처인CC (군 체력단련장)', 'Cheoin CC', '경기 용인시 처인구', 37.171, 127.221, '군 체력단련장'),
 ('구룡대CC (군 체력단련장)', 'Guryongdae CC', '충남 계룡시', 36.317, 127.235, '군 체력단련장'),
 ('선봉대 체력단련장', 'Seonbongdae Golf Course', '경기 용인시', 37.248, 127.182, '군 체력단련장'),
 ('서울공항 체력단련장', 'Seoul Air Base Golf Course', '경기 성남시', 37.431, 127.111, '군 체력단련장'),
 ('오산 체력단련장', 'Osan Air Base Golf Course', '경기 평택시', 37.076, 127.002, '군 체력단련장'),
 ('해병대 체력단련장', 'ROK Marine Corps Golf Course', '경기 화성시', 37.157, 126.940, '군 체력단련장'),
 ('상무대 체력단련장', 'Sangmudae Golf Course', '전남 장성군', 35.251, 126.592, '군 체력단련장'),
 ('충성대 체력단련장', 'Chungseongdae Golf Course', '경북 영천시', 35.997, 128.994, '군 체력단련장'),
 ('사천 체력단련장', 'Sacheon Air Base Golf Course', '경남 사천시', 35.101, 128.084, '군 체력단련장'),
 ('육군 체력단련장 (함안)', 'ROK Army Golf Course Haman', '경남 함안군', 35.280, 128.359, '군 체력단련장')]

d = json.load(open(IN))
for r in d:
    if r['name'] in FIX: r['lat'], r['lon'] = FIX[r['name']]; r['src'] = 'osm'
    if r['name'] in NO_ALIAS: r['osm'] = None
merged = {}
for r in d:
    base = re.sub(r'\s*\((회원제|비회원제|대중제|대중형|회원|비회원)\)\s*$', '', r['name']).strip()
    key = (base, re.sub(r'\s', '', r['addr']))
    if key in merged:
        m = merged[key]; m['holes'] += r['holes']
        if r['type'] not in m['types']: m['types'].append(r['type'])
        continue
    merged[key] = dict(r, base=base, types=[r['type']])

out = []
for r in merged.values():
    en = clean_en(r.get('en')) if r.get('score', 0) >= 0.9 else None
    auto = english(r['base'])
    aliases = []
    if r.get('osm') and r.get('score', 0) >= 0.8:
        o = re.sub(r'\s*(클럽하우스|clubhouse)\s*', '', r['osm'], flags=re.I).strip()
        o = re.sub(r'\s+[A-Za-z].*$|\s*\(.*$', '', o) if re.search(r'[가-힣]', o) else o
        if re.sub(r'\s', '', o) != re.sub(r'\s', '', r['base']): aliases.append(o)
    eo = clean_en(r.get('en')) if r.get('score', 0) >= 0.8 else None
    if eo and eo != en and r['name'] not in NO_ALIAS: aliases.append(re.sub(r'\s*\(.*$', '', eo))
    if en and auto.lower() != en.lower(): aliases.append(auto)
    t = '·'.join(sorted(set({'비회원제': '대중제'}.get(x, x) for x in r['types']), key=lambda x: x != '회원제'))
    out.append([r['base'], en or auto, '|'.join(dict.fromkeys(aliases)), full_addr(r), r['holes'], t, round(r['lat'], 4), round(r['lon'], 4), 1 if str(r['src']).startswith(('osm', 'nominatim')) else 0])

for n, e, a, la, lo, t in EXTRA:
    auto = english(n)
    out.append([n, e, auto if auto.lower() != e.lower() else '', a, 0, t, la, lo, 1])
MORE = {'국가보훈부 88골프장': '88CC|88컨트리클럽|88 Country Club', '클럽72(바다)': '스카이72 바다|Sky72 Ocean', '클럽72(하늘)': '스카이72 하늘|Sky72 Sky'}
for x in out:
    if x[0] in MORE: x[2] = '|'.join(filter(None, [x[2], MORE[x[0]]]))
out.sort(key=lambda x: x[0])
js = ('/* 국내 골프장 DB — 문화체육관광부 전국 골프장 현황(2024.12, 공공누리) + 좌표: OpenStreetMap(ODbL)·Nominatim\n'
      '   [이름, 영문, 별칭(|), 주소, 홀, 구분, 위도, 경도, 좌표정밀(1=골프장 위치, 0=읍면동 중심)]\n'
      '   다시 만들기: tools/golf/README.md */\n'
      'window.GOLF=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')).replace('],[', '],\n[') + ';\n')
open(OUT, 'w', encoding='utf-8').write(js)
print(len(out), 'courses,', len(js.encode()), 'bytes')
