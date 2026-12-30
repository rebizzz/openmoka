(() => {
  const $ = (id) => document.getElementById(id);
  const post = (type) => {
    try {
      window.webkit.messageHandlers.walk.postMessage({ type });
    } catch {}
  };
  const f1 = (v) => v.toFixed(1);
  const easeInOutCubic = (u) =>
    u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

  let scale = 1;
  let anchor = null;

  function renderArm(shoulder, target, ext, bap = 0) {
    const start = anchor || shoulder;
    const tip = {
      x: start.x + (target.x - start.x) * ext,
      y: start.y + (target.y - start.y) * ext - Math.sin(Math.PI * Math.min(1, ext)) * 30 * scale + bap * 6 * scale,
    };
    const dx = tip.x - shoulder.x;
    const dy = tip.y - shoulder.y;
    const len = Math.hypot(dx, dy) || 1;
    const arc = Math.min(25 * scale, len * 0.05);
    const ctrl = {
      x: shoulder.x + dx / 2 + (dy / len) * arc * Math.sign(dx || 1),
      y: shoulder.y + dy / 2 - (Math.abs(dx) / len) * arc,
    };
    const path = `M${f1(shoulder.x)} ${f1(shoulder.y)} Q${f1(ctrl.x)} ${f1(ctrl.y)} ${f1(tip.x)} ${f1(tip.y)}`;
    const width = 15 * scale;
    $('limb').setAttribute('d', path);
    $('limb').setAttribute('stroke-width', f1(width));
    $('limbHi').setAttribute('d', path);
    $('limbHi').setAttribute('stroke-width', '0');
    $('limbHi').setAttribute('transform', `translate(${f1(-width * 0.25)} ${f1(-width * 0.25)})`);

    const deg = (Math.atan2(tip.y - ctrl.y, tip.x - ctrl.x) * 180) / Math.PI - 90;
    const g = Math.max(0, Math.min(1.1, ext));
    const s = scale * (1 + 0.15 * g) * (1 + bap * 0.08);
    $('paw').setAttribute('transform', `translate(${f1(tip.x)} ${f1(tip.y)}) rotate(${deg.toFixed(1)}) scale(${s.toFixed(3)})`);
  }

  function runTimeline(steps) {
    let idx = 0;
    let start = performance.now();
    const tick = (now) => {
      let u = (now - start) / 1000 / steps[idx].d;
      while (u >= 1) {
        steps[idx].f(1);
        if (steps[idx].end) steps[idx].end();
        start += steps[idx].d * 1000;
        if (++idx >= steps.length) return;
        u = (now - start) / 1000 / steps[idx].d;
      }
      steps[idx].f(Math.max(0, u));
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  window.WALK = {
    go({ from, target, kit, gentle, win, fast }) {
      const speed = typeof fast === 'number' ? fast : fast ? 0.4 : 1;
      if (kit && kit.vars) document.documentElement.setAttribute('style', kit.vars);
      let shoulder = { ...from };
      if (kit && kit.rect && win) {
        scale = kit.rect.w / 316;
        const cx = win.x + kit.rect.x + 156 * scale;
        const sx = target.x < cx ? 141 : 179;
        shoulder = { x: win.x + kit.rect.x + (sx - 2) * scale, y: win.y + kit.rect.y + 158 * scale };
        const pw = kit.paws && kit.paws[sx === 141 ? 'L' : 'R'];
        anchor = pw ? { x: win.x + kit.rect.x + (pw.x - 2) * scale, y: win.y + kit.rect.y + pw.y * scale } : null;
      } else {
        scale = 1;
        anchor = null;
      }
      const hold = (gentle ? 1.4 : 0.25) * speed;
      let hitSent = false;
      renderArm(shoulder, target, 0);
      $('arm').setAttribute('opacity', '1');
      post('left');

      runTimeline([
        { d: 0.62 * speed, f: (u) => renderArm(shoulder, target, easeInOutCubic(u)) },
        {
          d: 0.12 * Math.min(1, speed * 1.75),
          f: (u) => renderArm(shoulder, target, 1, Math.sin(Math.PI * u)),
          end: () => {
            if (!hitSent) {
              hitSent = true;
              post('hit');
            }
          },
        },
        { d: hold, f: () => renderArm(shoulder, target, 1) },
        {
          d: 0.5 * speed,
          f: (u) => renderArm(shoulder, target, 1 - easeInOutCubic(u)),
          end: () => {
            $('arm').setAttribute('opacity', '0');
            post('back');
          },
        },
        { d: fast ? (0.1 * speed) / 0.4 : 1.0, f: () => {}, end: () => post('done') },
      ]);
    },
    cancel() {
      $('arm').setAttribute('opacity', '0');
      post('done');
    },
  };
})();
