(function () {
  const GREEN = getComputedStyle(document.documentElement).getPropertyValue('--green').trim(); // canvas can't use var()
  function parseSettings(root) {
    try {
      return JSON.parse(root.dataset.pluginSettings || '{}');
    } catch (error) {
      return {};
    }
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function boot(root) {
    if (!root || root.dataset.pluginBooted === 'true') {
      return;
    }

    root.dataset.pluginBooted = 'true';
    parseSettings(root);

    const stage = root.querySelector('.focus-stage');
    const dial = root.querySelector('#focus-dial');
    const statusEl = root.querySelector('#focus-status');
    const hudCanvas = root.querySelector('.focus-hud');

    if (!stage || !dial) {
      return;
    }

    const BLEED = 20;
    const W = 600;
    const H = 196;
    const CW = W + BLEED * 2;
    const CH = H + BLEED * 2;

    const PLANES = [
      { key: 'blocks', label: 'Blocks', distance: '0.5 m', depth: 8, maxBlur: 10 },
      { key: 'cat', label: 'Cat', distance: '3 m', depth: 28, maxBlur: 9 },
      { key: 'shrubs', label: 'Shrubs', distance: '9 m', depth: 50, maxBlur: 8.5 },
      { key: 'trees', label: 'Trees', distance: '25 m', depth: 72, maxBlur: 8 },
      { key: 'hills', label: 'Hills', distance: '∞', depth: 94, maxBlur: 7.5 }
    ];

    const layerEls = {};
    PLANES.forEach(function (plane) {
      const el = root.querySelector('.focus-layer[data-layer="' + plane.key + '"]');
      if (el) {
        layerEls[plane.key] = el;
      }
    });

    function getLayerCtx(key) {
      const el = layerEls[key];
      if (!el) {
        return null;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      el.width = Math.round(CW * dpr);
      el.height = Math.round(CH * dpr);
      const ctx = el.getContext('2d');
      if (!ctx) {
        return null;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, CW, CH);
      ctx.translate(BLEED, BLEED);
      return ctx;
    }

    function drawCloud(ctx, x, y, scale) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.fillStyle = '#f5f5f5';
      ctx.strokeStyle = '#dcdcdc';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, 12, Math.PI * 0.5, Math.PI * 1.5);
      ctx.arc(14, -5, 14, Math.PI, Math.PI * 2);
      ctx.arc(30, 0, 11, Math.PI * 1.5, Math.PI * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    function drawHillsLayer() {
      const ctx = getLayerCtx('hills');
      if (!ctx) {
        return;
      }

      drawCloud(ctx, 84, 24, 0.85);
      drawCloud(ctx, 290, 20, 0.72);
      drawCloud(ctx, 455, 28, 0.8);

      ctx.fillStyle = '#dcdcdc';
      ctx.beginPath();
      ctx.moveTo(0, 142);
      ctx.quadraticCurveTo(95, 48, 215, 86);
      ctx.quadraticCurveTo(340, 122, 475, 48);
      ctx.quadraticCurveTo(548, 16, W, 64);
      ctx.lineTo(W, 150);
      ctx.lineTo(0, 150);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#999999';
      ctx.beginPath();
      ctx.moveTo(0, 150);
      ctx.quadraticCurveTo(145, 78, 295, 110);
      ctx.quadraticCurveTo(455, 138, W, 88);
      ctx.lineTo(W, 152);
      ctx.lineTo(0, 152);
      ctx.closePath();
      ctx.fill();
    }

    function drawTreesLayer() {
      const ctx = getLayerCtx('trees');
      if (!ctx) {
        return;
      }

      function pine(x, baseY, h) {
        ctx.fillStyle = '#6D4C41';
        ctx.fillRect(x - 3, baseY - 16, 6, 16);
        ctx.fillStyle = '#2E7D32';
        for (let i = 0; i < 3; i += 1) {
          const ty = baseY - 14 - i * (h * 0.24);
          const halfW = (h * 0.29) * (1 - i * 0.22);
          const tierH = h * 0.36;
          ctx.beginPath();
          ctx.moveTo(x, ty - tierH);
          ctx.lineTo(x - halfW, ty);
          ctx.lineTo(x + halfW, ty);
          ctx.closePath();
          ctx.fill();
        }
      }

      function leafyTree(x, baseY, scale) {
        ctx.save();
        ctx.translate(x, baseY);
        ctx.scale(scale, scale);

        ctx.fillStyle = '#6D4C41';
        ctx.fillRect(-4, -52, 8, 52);
        ctx.strokeStyle = '#6D4C41';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -34);
        ctx.lineTo(-14, -46);
        ctx.moveTo(0, -38);
        ctx.lineTo(14, -48);
        ctx.stroke();

        ctx.fillStyle = GREEN;
        ctx.beginPath();
        ctx.arc(0, -64, 22, 0, Math.PI * 2);
        ctx.arc(-18, -54, 16, 0, Math.PI * 2);
        ctx.arc(18, -52, 17, 0, Math.PI * 2);
        ctx.arc(-8, -74, 15, 0, Math.PI * 2);
        ctx.arc(10, -72, 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      pine(40, 148, 80);
      leafyTree(110, 148, 0.92);
      pine(192, 148, 66);
      leafyTree(274, 148, 0.8);
      pine(356, 148, 64);
      leafyTree(488, 148, 0.98);
      pine(562, 148, 86);
    }

    function drawShrubsLayer() {
      const ctx = getLayerCtx('shrubs');
      if (!ctx) {
        return;
      }

      ctx.fillStyle = '#C5E1A5';
      ctx.fillRect(-BLEED, 150, CW, H + BLEED - 150);

      ctx.fillStyle = '#6D4C41';
      ctx.fillRect(0, 134, W, 3);
      ctx.fillRect(0, 144, W, 3);
      for (let fx = 6; fx < W; fx += 20) {
        ctx.fillStyle = '#A1887F';
        ctx.strokeStyle = '#6D4C41';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(fx, 124);
        ctx.lineTo(fx + 3.5, 118);
        ctx.lineTo(fx + 7, 124);
        ctx.lineTo(fx + 7, 150);
        ctx.lineTo(fx, 150);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.strokeStyle = '#999999';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 150);
      ctx.lineTo(W, 150);
      ctx.stroke();

      function shrub(x, y, r, blossomColor) {
        ctx.fillStyle = GREEN;
        ctx.beginPath();
        ctx.arc(x, y, r, Math.PI, 0);
        ctx.arc(x - r * 0.72, y, r * 0.72, Math.PI, 0);
        ctx.arc(x + r * 0.72, y, r * 0.68, Math.PI, 0);
        ctx.closePath();
        ctx.fill();

        if (blossomColor) {
          ctx.fillStyle = blossomColor;
          const pts = [
            [-0.5, -0.35], [-0.15, -0.65], [0.22, -0.52],
            [0.54, -0.25], [0.05, -0.22]
          ];
          for (let i = 0; i < pts.length; i += 1) {
            ctx.beginPath();
            ctx.arc(x + pts[i][0] * r, y + pts[i][1] * r, 2.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      shrub(56, 150, 26, '#D97A00');
      shrub(222, 150, 28, '#B7287E');
      shrub(324, 150, 21, '#ffffff');
      shrub(534, 150, 28, '#B7287E');
    }

    function drawCatLayer() {
      const ctx = getLayerCtx('cat');
      if (!ctx) {
        return;
      }

      const cx = 420;
      const baseY = 178;

      ctx.save();

      ctx.strokeStyle = '#D97A00';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + 15, baseY - 12);
      ctx.bezierCurveTo(cx + 44, baseY - 14, cx + 48, baseY - 38, cx + 34, baseY - 42);
      ctx.stroke();

      ctx.strokeStyle = '#333333';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + 33, baseY - 16);
      ctx.lineTo(cx + 38, baseY - 21);
      ctx.moveTo(cx + 40, baseY - 27);
      ctx.lineTo(cx + 43, baseY - 33);
      ctx.stroke();

      ctx.fillStyle = '#D97A00';
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 23, 19, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f5f5f5';
      ctx.beginPath();
      ctx.ellipse(cx - 2, baseY - 18, 9, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#D97A00';
      ctx.beginPath();
      ctx.arc(cx - 2, baseY - 52, 15, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cx - 15, baseY - 59);
      ctx.lineTo(cx - 17, baseY - 76);
      ctx.lineTo(cx - 4, baseY - 65);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cx + 11, baseY - 59);
      ctx.lineTo(cx + 13, baseY - 76);
      ctx.lineTo(cx, baseY - 65);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f5f5f5';
      ctx.beginPath();
      ctx.moveTo(cx - 13, baseY - 61);
      ctx.lineTo(cx - 14, baseY - 71);
      ctx.lineTo(cx - 7, baseY - 65);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cx + 9, baseY - 61);
      ctx.lineTo(cx + 10, baseY - 71);
      ctx.lineTo(cx + 3, baseY - 65);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#333333';
      ctx.beginPath();
      ctx.arc(cx - 7.5, baseY - 53, 2.5, 0, Math.PI * 2);
      ctx.arc(cx + 3.5, baseY - 53, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - 8.3, baseY - 53.8, 0.9, 0, Math.PI * 2);
      ctx.arc(cx + 2.7, baseY - 53.8, 0.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#B7287E';
      ctx.beginPath();
      ctx.moveTo(cx - 4.2, baseY - 47.5);
      ctx.lineTo(cx + 0.2, baseY - 47.5);
      ctx.lineTo(cx - 2, baseY - 45);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#333333';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx - 2, baseY - 45);
      ctx.quadraticCurveTo(cx - 4.5, baseY - 42.5, cx - 6.5, baseY - 44);
      ctx.moveTo(cx - 2, baseY - 45);
      ctx.quadraticCurveTo(cx + 0.5, baseY - 42.5, cx + 2.5, baseY - 44);
      ctx.stroke();

      ctx.strokeStyle = '#333333';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(cx - 10, baseY - 47);
      ctx.lineTo(cx - 22, baseY - 49);
      ctx.moveTo(cx - 10, baseY - 45);
      ctx.lineTo(cx - 21, baseY - 44);
      ctx.moveTo(cx + 6, baseY - 47);
      ctx.lineTo(cx + 18, baseY - 49);
      ctx.moveTo(cx + 6, baseY - 45);
      ctx.lineTo(cx + 17, baseY - 44);
      ctx.stroke();

      ctx.fillStyle = '#f5f5f5';
      ctx.beginPath();
      ctx.ellipse(cx - 8, baseY - 2, 6.5, 4, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 5, baseY - 2, 6.5, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    function drawBlock(ctx, x, y, size, color, letter) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, size, size);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 4, y + 4, size - 8, size - 8);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold ' + Math.round(size * 0.54) + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letter, x + size * 0.5, y + size * 0.54);
    }

    function drawBlocksLayer() {
      const ctx = getLayerCtx('blocks');
      if (!ctx) {
        return;
      }

      ctx.save();

      ctx.fillStyle = '#BCAAA4';
      ctx.strokeStyle = '#8D6E63';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 166);
      ctx.lineTo(258, 166);
      ctx.lineTo(278, H + BLEED);
      ctx.lineTo(0, H + BLEED);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#A1887F';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 182);
      ctx.lineTo(266, 182);
      ctx.stroke();

      drawBlock(ctx, 88, 128, 38, '#B7287E', 'A');
      drawBlock(ctx, 130, 128, 38, '#0585BA', 'B');
      drawBlock(ctx, 109, 90, 38, '#64317B', 'C');

      ctx.restore();
    }

    function drawHud(focusValue) {
      if (!hudCanvas) {
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const tw = Math.round(W * dpr);
      const th = Math.round(H * dpr);
      if (hudCanvas.width !== tw || hudCanvas.height !== th) {
        hudCanvas.width = tw;
        hudCanvas.height = th;
      }
      const ctx = hudCanvas.getContext('2d');
      if (!ctx) {
        return;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      ctx.strokeStyle = '#999999';
      ctx.lineWidth = 1.5;
      const m = 8;
      const b = 12;
      ctx.beginPath();
      ctx.moveTo(m, m + b);
      ctx.lineTo(m, m);
      ctx.lineTo(m + b, m);

      ctx.moveTo(W - m - b, m);
      ctx.lineTo(W - m, m);
      ctx.lineTo(W - m, m + b);

      ctx.moveTo(m, H - m - b);
      ctx.lineTo(m, H - m);
      ctx.lineTo(m + b, H - m);

      ctx.moveTo(W - m - b, H - m);
      ctx.lineTo(W - m, H - m);
      ctx.lineTo(W - m, H - m - b);
      ctx.stroke();

      const barX = W - 126;
      const barY = H - 14;
      const barW = 104;
      ctx.strokeStyle = '#999999';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(barX, barY);
      ctx.lineTo(barX + barW, barY);
      ctx.stroke();

      for (let i = 0; i < PLANES.length; i += 1) {
        const tx = barX + (PLANES[i].depth / 100) * barW;
        ctx.beginPath();
        ctx.moveTo(tx, barY - 3);
        ctx.lineTo(tx, barY + 3);
        ctx.stroke();
      }

      const markerX = barX + (clamp(focusValue, 0, 100) / 100) * barW;
      ctx.fillStyle = '#333333';
      ctx.beginPath();
      ctx.arc(markerX, barY, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    function applyFocus(focusValue) {
      let nearest = PLANES[0];
      let nearestDist = Infinity;

      for (let i = 0; i < PLANES.length; i += 1) {
        const plane = PLANES[i];
        const el = layerEls[plane.key];
        const diff = Math.abs(focusValue - plane.depth);

        if (diff < nearestDist) {
          nearestDist = diff;
          nearest = plane;
        }

        if (el) {
          const deadzone = 2.5;
          const effective = Math.max(0, diff - deadzone);
          const blurPx = Math.min(plane.maxBlur, effective * 0.16);
          el.style.filter = blurPx < 0.15 ? 'none' : 'blur(' + blurPx.toFixed(2) + 'px)';
        }
      }

      drawHud(focusValue);

      if (statusEl) {
        if (nearestDist <= 8) {
          statusEl.textContent = 'In focus: ' + nearest.label + ' (' + nearest.distance + ')';
          statusEl.className = 'bluetext';
        } else {
          let below = PLANES[0];
          let above = PLANES[PLANES.length - 1];
          for (let i = 0; i < PLANES.length; i += 1) {
            if (PLANES[i].depth <= focusValue) {
              below = PLANES[i];
            }
            if (PLANES[i].depth >= focusValue) {
              above = PLANES[i];
              break;
            }
          }
          statusEl.textContent = 'Between ' + below.label + ' and ' + above.label;
          statusEl.className = '';
        }
      }
    }

    let currentFocus = Number(dial.value) || 8;
    let targetFocus = currentFocus;
    let animId = null;

    function animateToTarget() {
      const delta = targetFocus - currentFocus;
      if (Math.abs(delta) < 0.25) {
        currentFocus = targetFocus;
        dial.value = String(Math.round(currentFocus));
        applyFocus(currentFocus);
        animId = null;
        return;
      }
      currentFocus += delta * 0.2;
      dial.value = String(Math.round(currentFocus));
      applyFocus(currentFocus);
      animId = window.requestAnimationFrame(animateToTarget);
    }

    function rackFocusTo(depth) {
      targetFocus = clamp(depth, 0, 100);
      if (animId === null) {
        animId = window.requestAnimationFrame(animateToTarget);
      }
    }

    function pickDepthAtPoint(x, y) {
      if (x < 265 && y > 60) {
        return PLANES[0].depth;
      }
      if (x >= 365 && x <= 475 && y >= 95) {
        return PLANES[1].depth;
      }
      if (y >= 118) {
        return PLANES[2].depth;
      }
      if (y >= 62 && (x < 155 || (x > 230 && x < 310) || x > 450)) {
        return PLANES[3].depth;
      }
      return PLANES[4].depth;
    }

    dial.addEventListener('input', function () {
      if (animId !== null) {
        window.cancelAnimationFrame(animId);
        animId = null;
      }
      currentFocus = Number(dial.value);
      targetFocus = currentFocus;
      applyFocus(currentFocus);
    });

    stage.addEventListener('click', function (event) {
      const rect = stage.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * W;
      const y = ((event.clientY - rect.top) / rect.height) * H;
      rackFocusTo(pickDepthAtPoint(x, y));
    });

    stage.addEventListener('wheel', function (event) {
      event.preventDefault();
      if (animId !== null) {
        window.cancelAnimationFrame(animId);
        animId = null;
      }
      const step = event.deltaY > 0 ? 4 : -4;
      currentFocus = clamp(currentFocus + step, 0, 100);
      targetFocus = currentFocus;
      dial.value = String(Math.round(currentFocus));
      applyFocus(currentFocus);
    }, { passive: false });

    drawHillsLayer();
    drawTreesLayer();
    drawShrubsLayer();
    drawCatLayer();
    drawBlocksLayer();
    applyFocus(currentFocus);
  }

  boot(document.getElementById('plugin_focus'));
})();
