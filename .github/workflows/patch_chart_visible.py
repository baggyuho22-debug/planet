#!/usr/bin/env python3
"""시세 그래프를 '누르면 그 줄만 부드럽게 펼쳐지는' 방식으로 변경.

- 닫힌 행에는 그래프 자리(공백)가 아예 남지 않는다 (max-height: 0)
- 행을 누르면 그 행의 그래프 영역만 height 전환으로 펼쳐진다
- 펼친 뒤에는 그래프가 화면 가운데로 스크롤된다
"""
import sys

src, dst = sys.argv[1], sys.argv[2]
html = open(src, encoding='utf-8').read()


def apply(old, new, label):
    global html
    assert old in html, 'anchor missing: ' + label
    html = html.replace(old, new, 1)


# 1) 행 사이 gap 을 없애고, 펼칠 때만 여백을 준다
if 'gap: 0;\n}\n\n.market-top {' not in html:
    apply(
        """.market-row {
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
}
""",
        """.market-row {
  flex-direction: column;
  align-items: stretch;
  gap: 0;
}
""",
        'row gap reset',
    )

if 'margin-top: 8px;\n  gap: 6px;' not in html:
    apply(
        """.market-trade {
  display: flex;
  align-items: center;
  gap: 6px;
}
""",
        """.market-trade {
  display: flex;
  align-items: center;
  margin-top: 8px;
  gap: 6px;
}
""",
        'trade margin',
    )

# 2) hidden 토글 -> 높이 전환
if 'max-height: 220px' not in html:
    apply(
        """.market-row .market-chart {
  display: block;
  width: 100%;
}

.market-row .market-chart[hidden] {
  display: none;
}
""",
        """.market-row .market-chart {
  display: block;
  width: 100%;
  max-height: 0;
  padding: 0 2px;
  overflow: hidden;
  opacity: 0;
  transition: max-height 260ms ease, opacity 160ms ease,
    margin-top 260ms ease, padding 260ms ease;
}

.market-row .market-chart.is-open {
  max-height: 220px;
  margin-top: 8px;
  padding: 8px 2px 2px;
  opacity: 1;
}
""",
        'chart height transition css',
    )

# 3) 마크업: hidden 속성 제거
if '<div class="market-chart" hidden>' in html:
    apply(
        """'<div class="market-chart" hidden>' +""",
        """'<div class="market-chart" aria-hidden="true">' +""",
        'chart markup',
    )

# 4) 토글 로직
if "row.chart.classList.toggle('is-open', open)" not in html:
    apply(
        """    marketRows.forEach((row, key) => {
      const open = key === openChartId;
      row.chart.hidden = !open;
      row.top.classList.toggle('is-open', open);
      if (open) {
        drawChart(key);
        if (typeof row.chart.scrollIntoView === 'function') {
          row.chart.scrollIntoView({ block: 'center' });
        }
      }
    });""",
        """    marketRows.forEach((row, key) => {
      const open = key === openChartId;
      row.chart.classList.toggle('is-open', open);
      row.chart.setAttribute('aria-hidden', open ? 'false' : 'true');
      row.top.classList.toggle('is-open', open);
      if (open) drawChart(key);
    });

    /* 펼침이 끝난 뒤에 그래프가 화면 안에 오도록 */
    const opened = openChartId ? marketRows.get(openChartId) : null;
    if (opened) {
      setTimeout(() => {
        if (!opened.chart.classList.contains('is-open')) return;
        if (typeof opened.chart.scrollIntoView !== 'function') return;
        opened.chart.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }, 300);
    }""",
        'toggleChart animation',
    )

open(dst, 'w', encoding='utf-8').write(html)
print('patched ->', dst, len(html.encode('utf-8')), 'bytes')
