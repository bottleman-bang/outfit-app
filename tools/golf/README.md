# 골프장 DB 다시 만들기 (`golfdb.js`)

전부 무료 공개 데이터예요. 1년에 한 번쯤(문체부 자료가 새로 나오면) 다시 만들면 돼요.

1. **공식 목록**: 공공데이터포털 [문화체육관광부_전국 골프장 현황](https://www.data.go.kr/data/15118920/fileData.do) CSV 내려받기 → UTF-8로 변환
   (`iconv -f cp949 -t utf-8 원본.csv > u.csv`)
2. **OSM 골프장**(좌표·영문 이름): Overpass API
   ```bash
   curl -s --data-urlencode 'data=[out:json][timeout:170];area["ISO3166-1"="KR"][admin_level=2]->.a;(nwr["leisure"="golf_course"](area.a););out center tags;' https://overpass-api.de/api/interpreter -o osm.json
   ```
3. 실행 (작업 폴더는 아무 데나)
   ```bash
   python3 match.py u.csv osm.json ~/outfit-app/regions.js step1.json      # 공식 목록 ↔ OSM 이름·거리로 연결
   python3 geocode.py step1.json step2.json nomi_cache.json               # 못 찾은 곳은 Nominatim(1초 1번)으로 주소 검색
   python3 build_golf.py step2.json ~/outfit-app/golfdb.js                # 영문 이름·별칭 만들고 합치기
   ```
- `build_golf.py`의 `FIX`(좌표 바로잡기), `EXTRA`(공식 목록에 없는 군 체력단련장·새 골프장), `MORE`(옛 이름 별칭), `LOAN`(외래어→영어 사전)을 손봐요.
- 형식: `[이름, 영문, 별칭(|로 구분), 주소, 홀, 구분, 위도, 경도, 좌표정밀]` — 좌표정밀 0은 읍·면·동 중심 좌표예요.
- 출처 표기: 문화체육관광부(공공누리), © OpenStreetMap 기여자(ODbL)
