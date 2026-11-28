#!/usr/bin/env python3
"""test1.html 왼쪽 구석에 '초기화' 버튼을 추가한다 (여러 번 실행해도 안전)."""
import sys

CSS = """/* ---------- 왼쪽 구석 초기화 버튼 ---------- */
.reset-btn {
  position: absolute;
  left: clamp(16px, 4vw, 26px);
  bottom: clamp(20px, 4vh, 34px);
  padding: 8px 14px;
  font: inherit;
  font-size: 0.6rem;
  letter-spacing: 0.16em;
  text-indent: 0.16em;
  white-space: nowrap;
  color: rgba(255, 150, 150, 0.72);
  background: rgba(255, 90, 90, 0.06);
  border: 1px solid rgba(255, 120, 120, 0.28);
  border-radius: 2px;
  cursor: pointer;
  transition: color 160ms ease, background 160ms ease, border-color 160ms ease;
}

.reset-btn:hover,
.reset-btn:focus-visible {
  color: rgba(255, 198, 198, 0.95);
  background: rgba(255, 90, 90, 0.14);
  border-color: rgba(255, 140, 140, 0.55);
  outline: none;
}

.reset-btn:active {
  transform: translateY(1px);
}

"""

BTN_ANCHOR = '    <button id="back-btn" class="back-btn" type="button">처음으로</button>'
BTN_NEW = BTN_ANCHOR + '\n\n    <button id="reset-btn" class="reset-btn" type="button" aria-label="게임 초기화">초기화</button>'

JS_FUNC = """  /* 진행 상황을 모두 지우고 처음 상태로 되돌린다 */
  function resetEverything() {
    if (net.active) leaveRoom();

    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      /* 저장소를 쓸 수 없는 환경 */
    }

    state.owned = new Set(['earth']);
    state.equippedPlanet = 'earth';
    state.score = 0;
    state.meteors = 0;
    state.buffUntil = 0;
    state.equippedAsteroids = [];
    ASTEROIDS.forEach((asteroid) => {
      state.asteroidCounts[asteroid.id] = 0;
    });

    clearTimeout(toastTimer);
    toastEl.classList.remove('is-show');
    clearTimeout(cutRevealTimer);
    clearTimeout(cutCloseTimer);
    cutscene.hidden = true;

    renderAll();
    closePanels();
    startScreen.classList.remove('is-hidden');
    gameScreen.classList.remove('is-active');
    startBtn.focus();
  }

"""

DOM_ANCHOR = "  const backBtn = el('back-btn');"
DOM_NEW = DOM_ANCHOR + "\n  const resetBtn = el('reset-btn');"

BIND_ANCHOR = "  backBtn.addEventListener('click', resetGame);"
BIND_NEW = BIND_ANCHOR + "\n  resetBtn.addEventListener('click', resetEverything);"

FUNC_ANCHOR = '  function startGame() {'
STYLE_END = '</style>'


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else 'test1.html'
    html = open(path, encoding='utf-8').read()

    if 'resetEverything' in html:
        print('already patched')
        return

    assert html.count(STYLE_END) == 1, 'style block count: %d' % html.count(STYLE_END)
    assert html.count(BTN_ANCHOR) == 1, 'button anchor count: %d' % html.count(BTN_ANCHOR)
    assert html.count(DOM_ANCHOR) == 1, 'dom anchor count: %d' % html.count(DOM_ANCHOR)
    assert html.count(BIND_ANCHOR) == 1, 'bind anchor count: %d' % html.count(BIND_ANCHOR)
    assert html.count(FUNC_ANCHOR) == 1, 'func anchor count: %d' % html.count(FUNC_ANCHOR)

    html = html.replace(STYLE_END, CSS + STYLE_END)
    html = html.replace(BTN_ANCHOR, BTN_NEW)
    html = html.replace(DOM_ANCHOR, DOM_NEW)
    html = html.replace(BIND_ANCHOR, BIND_NEW)
    html = html.replace(FUNC_ANCHOR, JS_FUNC + FUNC_ANCHOR)

    open(path, 'w', encoding='utf-8').write(html)
    print('patched bytes:', len(html.encode('utf-8')))


if __name__ == '__main__':
    main()
