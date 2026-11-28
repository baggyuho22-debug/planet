#!/usr/bin/env python3
"""test1.html 에 '행성 획득 테마 이펙트'를 추가한다 (여러 번 실행해도 안전)."""
import sys

CSS = """/* ---------- 행성 획득 이펙트 (행성 테마별) ---------- */
.burst {
  position: absolute;
  inset: -42%;
  z-index: 4;
  pointer-events: none;
}

.burst-flash {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 86%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: radial-gradient(circle, var(--c1) 0%, transparent 62%);
  transform: translate(-50%, -50%) scale(.35);
  opacity: 0;
  animation: burst-flash 720ms ease-out forwards;
}

.burst-ring {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 66%;
  aspect-ratio: 1;
  margin: -33% 0 0 -33%;
  border: 2px solid var(--c2);
  border-radius: 50%;
  opacity: 0;
  animation: burst-ring 960ms ease-out var(--d, 0ms) forwards;
}

.burst-bit {
  position: absolute;
  left: 50%;
  top: 50%;
  width: var(--s, 6px);
  height: var(--s, 6px);
  margin: calc(var(--s, 6px) / -2) 0 0 calc(var(--s, 6px) / -2);
  background: var(--c, #fff);
  border-radius: 50%;
  box-shadow: 0 0 10px var(--c, #fff);
  opacity: 0;
  animation: burst-fly var(--dur, 900ms) cubic-bezier(.16, .72, .3, 1) var(--d, 0ms) forwards;
}

.burst-bit.is-shard {
  border-radius: 2px;
  box-shadow: 0 0 8px var(--c, #fff);
}

.burst-bit.is-mist {
  border-radius: 50%;
  filter: blur(3px);
  box-shadow: none;
}

.burst-bit.is-streak {
  width: calc(var(--s, 6px) * 2.6);
  height: 2px;
  border-radius: 2px;
}

@keyframes burst-flash {
  0%   { opacity: 0; transform: translate(-50%, -50%) scale(.35); }
  28%  { opacity: .9; }
  100% { opacity: 0; transform: translate(-50%, -50%) scale(1.25); }
}

@keyframes burst-ring {
  0%   { opacity: 0; transform: scale(.2); }
  22%  { opacity: .85; }
  100% { opacity: 0; transform: scale(1.6); }
}

@keyframes burst-fly {
  0%   { opacity: 0; transform: translate(0, 0) scale(.5) rotate(0deg); }
  16%  { opacity: 1; }
  100% { opacity: 0; transform: translate(var(--tx, 0), var(--ty, 0)) scale(.15) rotate(var(--rot, 0deg)); }
}

"""

JS = """  /* ---------- 행성 획득 이펙트 ---------- */
  const BURST_THEMES = {
    mercury: { c1: 'rgba(206, 199, 188, .8)', c2: '#cfc7ba',
      bits: ['#cfc7ba', '#8d877d', '#efeae1'], shape: 'shard', count: 26, spread: 1.15, speed: 720 },
    venus: { c1: 'rgba(255, 214, 138, .85)', c2: '#ffd88a',
      bits: ['#ffd88a', '#ffb26b', '#f7f0d2'], shape: 'mist', count: 22, spread: 1, speed: 980 },
    earth: { c1: 'rgba(120, 196, 255, .85)', c2: '#8fd4ff',
      bits: ['#8fd4ff', '#7fe0a8', '#f2f7ff'], shape: 'spark', count: 30, spread: 1, speed: 820 },
    mars: { c1: 'rgba(255, 138, 92, .9)', c2: '#ff8a5c',
      bits: ['#ff8a5c', '#ff5f3d', '#ffd1a1'], shape: 'spark', count: 28, spread: .95, speed: 780 },
    jupiter: { c1: 'rgba(240, 208, 164, .85)', c2: '#f0d0a4',
      bits: ['#f0d0a4', '#c99a6b', '#fff3dd'], shape: 'streak', count: 22, spread: 1.25, speed: 900 },
    saturn: { c1: 'rgba(255, 231, 178, .9)', c2: '#ffe7b2',
      bits: ['#ffe7b2', '#e6c88f', '#fffaf0'], shape: 'ring', count: 24, spread: 1.2, speed: 1000 },
    uranus: { c1: 'rgba(150, 240, 235, .85)', c2: '#96f0eb',
      bits: ['#96f0eb', '#bfe9ff', '#e8fffd'], shape: 'shard', count: 24, spread: 1.05, speed: 860 },
    neptune: { c1: 'rgba(132, 158, 255, .9)', c2: '#849eff',
      bits: ['#849eff', '#6f8dff', '#b9c6ff'], shape: 'mist', count: 26, spread: 1.1, speed: 950 }
  };

  /* 행성을 얻는 순간, 그 행성 테마 색으로 잠깐 터졌다 사라진다 */
  function planetBurst(id) {
    const theme = BURST_THEMES[id] || BURST_THEMES.earth;
    const host = document.querySelector('.planet-stage');
    if (!host) return;

    const layer = document.createElement('div');
    layer.className = 'burst';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.setProperty('--c1', theme.c1);
    layer.style.setProperty('--c2', theme.c2);

    const flash = document.createElement('div');
    flash.className = 'burst-flash';
    layer.appendChild(flash);

    if (theme.shape === 'ring') {
      for (let index = 0; index < 2; index += 1) {
        const ring = document.createElement('div');
        ring.className = 'burst-ring';
        ring.style.setProperty('--d', (index * 150) + 'ms');
        layer.appendChild(ring);
      }
    }

    for (let index = 0; index < theme.count; index += 1) {
      const angle = (Math.PI * 2 * index) / theme.count + Math.random() * 0.55;
      const distance = (50 + Math.random() * 76) * theme.spread;
      const drift = theme.shape === 'mist' ? 26 : 0;
      const bit = document.createElement('span');

      bit.className = 'burst-bit';
      if (theme.shape === 'shard' || theme.shape === 'ring') bit.classList.add('is-shard');
      if (theme.shape === 'mist') bit.classList.add('is-mist');
      if (theme.shape === 'streak') bit.classList.add('is-streak');

      bit.style.setProperty('--tx', (Math.cos(angle) * distance).toFixed(1) + 'px');
      bit.style.setProperty('--ty', (Math.sin(angle) * distance - drift).toFixed(1) + 'px');
      bit.style.setProperty('--rot', Math.round(Math.random() * 220 - 110) + 'deg');
      bit.style.setProperty('--s', (3 + Math.random() * 6).toFixed(1) + 'px');
      bit.style.setProperty('--c', theme.bits[index % theme.bits.length]);
      bit.style.setProperty('--dur', Math.round(theme.speed + Math.random() * 320) + 'ms');
      bit.style.setProperty('--d', Math.round(Math.random() * 110) + 'ms');
      layer.appendChild(bit);
    }

    host.appendChild(layer);
    setTimeout(() => layer.remove(), 1800);
  }

"""

HOOK_FROM = "    showToast(won.name + ' 획득!');"
HOOK_TO = "    showToast(won.name + ' 획득!');\n    planetBurst(won.id);"

MARK = '  /* ---------- 시작 ---------- */'
STYLE_END = '</style>'


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else 'test1.html'
    html = open(path, encoding='utf-8').read()

    if 'planetBurst' in html:
        print('already patched')
        return

    assert html.count(STYLE_END) == 1, 'style block count: %d' % html.count(STYLE_END)
    assert html.count(MARK) == 1, 'init marker count: %d' % html.count(MARK)
    assert html.count(HOOK_FROM) == 1, 'hook anchor count: %d' % html.count(HOOK_FROM)

    html = html.replace(STYLE_END, CSS + STYLE_END)
    html = html.replace(MARK, JS + MARK)
    html = html.replace(HOOK_FROM, HOOK_TO)

    open(path, 'w', encoding='utf-8').write(html)
    print('patched bytes:', len(html.encode('utf-8')))


if __name__ == '__main__':
    main()
