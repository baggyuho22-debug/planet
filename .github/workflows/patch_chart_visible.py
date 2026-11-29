#!/usr/bin/env python3
"""시세 그래프가 화면에 보이지 않던 문제 수정.

1) .market-row .market-chart { display:block } 가 [hidden] 을 덮어써서
   닫은 행의 그래프도 빈 칸으로 남아 있었다 -> [hidden] 규칙 추가
2) 기록이 1개뿐이라 그래프가 점선 한 줄이었다 -> 시작할 때 지난 시세 12개를 채운다
3) 그래프를 열면 그 행이 화면 안으로 스크롤되게 한다
4) 행을 눌러 열 수 있다는 표시(▾/▴) 추가
"""
import sys

src, dst = sys.argv[1], sys.argv[2]
html = open(src, encoding='utf-8').read()


def apply(old, new, label):
    global html
    assert old in html, 'anchor missing: ' + label
    html = html.replace(old, new, 1)


# 1) hidden 무시 버그
if '.market-row .market-chart[hidden]' not in html:
    apply(
        """.market-row .market-chart {
  display: block;
  width: 100%;
}
""",
        """.market-row .market-chart {
  display: block;
  width: 100%;
}

.market-row .market-chart[hidden] {
  display: none;
}
""",
        'chart hidden css',
    )

# 2) 행 클릭 표시
if '.market-top::after' not in html:
    apply(
        """/* ---------- 시세 그래프 ---------- */
.market-top { cursor: pointer; }
""",
        """/* ---------- 시세 그래프 ---------- */
.market-top { cursor: pointer; }

.market-top::after {
  content: '▾';
  flex: 0 0 auto;
  font-size: 0.7rem;
  line-height: 1;
  color: rgba(244, 244, 244, 0.45);
}

.market-top.is-open::after {
  content: '▴';
  color: rgba(244, 244, 244, 0.85);
}
""",
        'chart toggle chevron',
    )

# 3) 시작 시 지난 시세 채우기
if 'function seedHistory' not in html:
    apply(
        """  const MARKET_HISTORY_MAX = 48; /* 최근 48회(5분 간격) 기록 */

  const freshHistory = () => Object.fromEntries(
    PLANETS.map((planet) => [planet.id, [MARKET_BASE[planet.id]]])
  );
""",
        """  const MARKET_HISTORY_MAX = 48; /* 최근 48회(5분 간격) 기록 */
  const MARKET_HISTORY_SEED = 12; /* 시작할 때 미리 채워 두는 지난 시세 */

  /* 기준가에서 거꾸로 걸어가며 지난 시세를 만든다 (처음부터 그래프가 보이도록) */
  function seedHistory(base) {
    const points = [base];
    let price = base;

    while (points.length < MARKET_HISTORY_SEED) {
      const drift = (price - base) * 0.12;
      const noise = price * (Math.random() - 0.5) * MARKET_GAP * 2;
      price = Math.round(price + drift + noise);
      price = Math.max(
        Math.round(base * MARKET_FLOOR),
        Math.min(Math.round(base * MARKET_CEIL), price)
      );
      if (!Number.isFinite(price) || price < 10) price = base;
      points.unshift(price);
    }

    return points;
  }

  const freshHistory = () => Object.fromEntries(
    PLANETS.map((planet) => [planet.id, seedHistory(MARKET_BASE[planet.id])])
  );
""",
        'seedHistory helper',
    )

# 4) 예전 저장본(기록 1개)도 채워 준다
if 'clean.length > 1' not in html:
    apply(
        """        state.history[planet.id] = clean.length > 0 ? clean : [state.market[planet.id].price];""",
        """        state.history[planet.id] = clean.length > 1
          ? clean
          : seedHistory(state.market[planet.id].price);""",
        'loadState history seed',
    )

# 5) 그래프를 열면 화면 안으로
if "row.chart.scrollIntoView" not in html:
    apply(
        """      row.top.classList.toggle('is-open', open);
      if (open) drawChart(key);""",
        """      row.top.classList.toggle('is-open', open);
      if (open) {
        drawChart(key);
        if (typeof row.chart.scrollIntoView === 'function') {
          row.chart.scrollIntoView({ block: 'center' });
        }
      }""",
        'toggleChart scrollIntoView',
    )

open(dst, 'w', encoding='utf-8').write(html)
print('patched ->', dst, len(html.encode('utf-8')), 'bytes')
