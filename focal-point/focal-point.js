(function () {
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

    const canvas = root.querySelector('.focal-point-canvas');
    const heightInput = root.querySelector('#focal-point-height');
    const resetButton = root.querySelector('#focal-point-reset');
    const statusEl = root.querySelector('#focal-point-status');

    if (!canvas) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const W = 600;
    const H = 196;
    const GROUND_Y = 172;
    const LEAF_CX = 335;
    const LEAF_CY = 168;
    const LEAF_RX = 76;

    const MIN_LENS_X = 95;
    const MAX_LENS_X = 495;
    const MIN_LENS_Y = 34;
    const MAX_LENS_Y = 136;
    const LENS_HALF_W = 40;
    const LENS_HALF_H = 10;
    const FOCAL_LENGTH = 84;
    const SUN_TAN = 0.2;

    const state = {
      lensX: 300,
      lensY: 48,
      dragging: false,
      dragOffsetX: 0,
      dragOffsetY: 0,
      heat: 0,
      ignited: false,
      igniteX: LEAF_CX,
      burnProgress: 0,
      scorchMarks: [],
      smoke: [],
      sparks: [],
      time: 0,
      lastStatusKey: ''
    };

    function syncCanvasResolution() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(W * dpr);
      const targetH = Math.round(H * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function lensYToSlider(y) {
      const t = 1 - (y - MIN_LENS_Y) / (MAX_LENS_Y - MIN_LENS_Y);
      return Math.round(clamp(t, 0, 1) * 100);
    }

    function sliderToLensY(val) {
      const t = clamp(Number(val) / 100, 0, 1);
      return MAX_LENS_Y - t * (MAX_LENS_Y - MIN_LENS_Y);
    }

    function updateStatus(key, text, className) {
      if (!statusEl || state.lastStatusKey === key) {
        return;
      }
      state.lastStatusKey = key;
      statusEl.textContent = text;
      statusEl.className = className || '';
    }

    function computeOptics() {
      const distToGround = GROUND_Y - state.lensY;
      const focalX = state.lensX + FOCAL_LENGTH * SUN_TAN;
      const focalY = state.lensY + FOCAL_LENGTH;

      const leftLensX = state.lensX - LENS_HALF_W;
      const rightLensX = state.lensX + LENS_HALF_W;

      const ratio = distToGround / FOCAL_LENGTH;
      const groundLeftX = leftLensX + (focalX - leftLensX) * ratio;
      const groundRightX = rightLensX + (focalX - rightLensX) * ratio;

      const spotX = (groundLeftX + groundRightX) * 0.5;
      const rawRadius = Math.abs(groundRightX - groundLeftX) * 0.5;
      const spotRadius = Math.max(2.2, rawRadius);
      const concentration = clamp(1 - (spotRadius - 2.2) / 14, 0, 1);

      const dx = (spotX - LEAF_CX) / (LEAF_RX * 0.88);
      const onLeaf = Math.abs(dx) <= 1;

      return {
        focalX: focalX,
        focalY: focalY,
        leftLensX: leftLensX,
        rightLensX: rightLensX,
        groundLeftX: groundLeftX,
        groundRightX: groundRightX,
        spotX: spotX,
        spotRadius: spotRadius,
        concentration: concentration,
        onLeaf: onLeaf
      };
    }

    function addScorch(x, amount) {
      for (let i = 0; i < state.scorchMarks.length; i += 1) {
        const mark = state.scorchMarks[i];
        if (Math.abs(mark.x - x) < 5) {
          mark.radius = Math.min(12, mark.radius + amount * 5);
          return;
        }
      }
      if (state.scorchMarks.length < 30) {
        state.scorchMarks.push({ x: x, radius: 3 });
      }
    }

    function spawnSmoke(x, y) {
      if (state.smoke.length >= 45) {
        return;
      }
      state.smoke.push({
        x: x + (Math.random() - 0.5) * 6,
        y: y - 4,
        vx: (Math.random() - 0.4) * 12,
        vy: -(18 + Math.random() * 20),
        radius: 3 + Math.random() * 2.5,
        age: 0,
        life: 1.2 + Math.random() * 0.9
      });
    }

    function spawnSpark(x, y) {
      if (state.sparks.length >= 20) {
        return;
      }
      state.sparks.push({
        x: x + (Math.random() - 0.5) * 6,
        y: y - 6,
        vx: (Math.random() - 0.5) * 28,
        vy: -(34 + Math.random() * 36),
        age: 0,
        life: 0.4 + Math.random() * 0.4
      });
    }

    function resetSimulation() {
      state.lensX = 300;
      state.lensY = 48;
      state.heat = 0;
      state.ignited = false;
      state.burnProgress = 0;
      state.scorchMarks = [];
      state.smoke = [];
      state.sparks = [];
      state.lastStatusKey = '';
      if (heightInput) {
        heightInput.value = String(lensYToSlider(state.lensY));
      }
      updateStatus('idle', 'Drag the glass or adjust height to focus the sunbeam.', '');
    }

    function drawGround() {
      ctx.strokeStyle = '#999999';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(40, GROUND_Y);
      ctx.lineTo(W - 40, GROUND_Y);
      ctx.stroke();
    }

    function drawLeaf() {
      ctx.save();

      ctx.beginPath();
      ctx.moveTo(LEAF_CX - LEAF_RX, LEAF_CY + 2);
      ctx.quadraticCurveTo(LEAF_CX, LEAF_CY - 18, LEAF_CX + LEAF_RX, LEAF_CY);
      ctx.quadraticCurveTo(LEAF_CX, LEAF_CY + 14, LEAF_CX - LEAF_RX, LEAF_CY + 2);
      ctx.closePath();

      ctx.fillStyle = '#D97A00';
      ctx.fill();

      ctx.save();
      ctx.clip();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(LEAF_CX - LEAF_RX + 4, LEAF_CY + 1);
      ctx.lineTo(LEAF_CX + LEAF_RX - 6, LEAF_CY);
      ctx.stroke();

      ctx.fillStyle = '#333333';
      for (let i = 0; i < state.scorchMarks.length; i += 1) {
        const m = state.scorchMarks[i];
        ctx.beginPath();
        ctx.ellipse(m.x, LEAF_CY + 1, m.radius, m.radius * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      if (state.ignited) {
        const spread = 8 + state.burnProgress * 22;
        ctx.beginPath();
        ctx.ellipse(state.igniteX, LEAF_CY + 1, spread, spread * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      ctx.strokeStyle = '#333333';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(LEAF_CX - LEAF_RX, LEAF_CY + 2);
      ctx.lineTo(LEAF_CX - LEAF_RX - 18, LEAF_CY + 4);
      ctx.stroke();

      ctx.restore();
    }

    function drawSunbeams(optics) {
      ctx.save();

      const topLeftX = optics.leftLensX - state.lensY * SUN_TAN;
      const topRightX = optics.rightLensX - state.lensY * SUN_TAN;

      ctx.fillStyle = 'rgba(5, 133, 186, 0.1)';
      ctx.beginPath();
      ctx.moveTo(topLeftX, 0);
      ctx.lineTo(topRightX, 0);
      ctx.lineTo(optics.rightLensX, state.lensY);
      ctx.lineTo(optics.leftLensX, state.lensY);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(5, 133, 186, 0.35)';
      ctx.lineWidth = 1;
      for (let i = -2; i <= 2; i += 1) {
        const frac = i / 2.2;
        const lx = state.lensX + frac * LENS_HALF_W;
        const tx = lx - state.lensY * SUN_TAN;
        ctx.beginPath();
        ctx.moveTo(tx, 0);
        ctx.lineTo(lx, state.lensY);
        ctx.stroke();
      }

      ctx.fillStyle = optics.concentration > 0.65
        ? 'rgba(183, 40, 126, 0.16)'
        : 'rgba(5, 133, 186, 0.14)';
      ctx.beginPath();
      ctx.moveTo(optics.leftLensX, state.lensY);
      ctx.lineTo(optics.rightLensX, state.lensY);
      ctx.lineTo(optics.groundRightX, GROUND_Y);
      ctx.lineTo(optics.groundLeftX, GROUND_Y);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = optics.concentration > 0.65
        ? 'rgba(183, 40, 126, 0.55)'
        : 'rgba(5, 133, 186, 0.45)';
      ctx.lineWidth = 1;
      for (let i = -2; i <= 2; i += 1) {
        const frac = i / 2.2;
        const lx = state.lensX + frac * LENS_HALF_W;
        const gx = lx + (optics.focalX - lx) * ((GROUND_Y - state.lensY) / FOCAL_LENGTH);
        ctx.beginPath();
        ctx.moveTo(lx, state.lensY);
        ctx.lineTo(gx, GROUND_Y);
        ctx.stroke();
      }

      ctx.fillStyle = optics.concentration > 0.65 ? '#B7287E' : '#0585BA';
      ctx.beginPath();
      ctx.ellipse(optics.spotX, GROUND_Y - 1, optics.spotRadius, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    function drawFlame() {
      if (!state.ignited) {
        return;
      }
      const x = state.igniteX;
      const y = GROUND_Y - 2;
      const flicker = Math.sin(state.time * 16) * 3;
      const sway = Math.sin(state.time * 10) * 3;
      const flameH = 24 + state.burnProgress * 16 + flicker;
      const flameW = 10 + state.burnProgress * 5;

      ctx.save();
      ctx.fillStyle = '#D93025';
      ctx.beginPath();
      ctx.moveTo(x - flameW, y);
      ctx.quadraticCurveTo(x - flameW, y - flameH * 0.5, x + sway, y - flameH);
      ctx.quadraticCurveTo(x + flameW, y - flameH * 0.5, x + flameW, y);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#D97A00';
      ctx.beginPath();
      ctx.moveTo(x - flameW * 0.65, y);
      ctx.quadraticCurveTo(x - flameW * 0.6, y - flameH * 0.4, x + sway * 0.65, y - flameH * 0.72);
      ctx.quadraticCurveTo(x + flameW * 0.6, y - flameH * 0.4, x + flameW * 0.65, y);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(x - flameW * 0.3, y);
      ctx.quadraticCurveTo(x - flameW * 0.28, y - flameH * 0.28, x + sway * 0.3, y - flameH * 0.42);
      ctx.quadraticCurveTo(x + flameW * 0.28, y - flameH * 0.28, x + flameW * 0.3, y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawParticles() {
      ctx.save();
      for (let i = 0; i < state.smoke.length; i += 1) {
        const p = state.smoke[i];
        const t = p.age / p.life;
        const a = 0.45 * (1 - t);
        const r = p.radius + t * 8;
        ctx.fillStyle = 'rgba(153, 153, 153, ' + a.toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#D93025';
      for (let i = 0; i < state.sparks.length; i += 1) {
        const s = state.sparks[i];
        ctx.beginPath();
        ctx.arc(s.x, s.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawMagnifyingGlass() {
      const lx = state.lensX;
      const ly = state.lensY;

      ctx.save();

      ctx.strokeStyle = '#333333';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lx + LENS_HALF_W + 2, ly);
      ctx.lineTo(lx + LENS_HALF_W + 48, ly + 6);
      ctx.stroke();

      ctx.fillStyle = 'rgba(245, 245, 245, 0.85)';
      ctx.beginPath();
      ctx.ellipse(lx, ly, LENS_HALF_W, LENS_HALF_H, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#333333';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(lx, ly, LENS_HALF_W, LENS_HALF_H, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }

    function step(dt) {
      state.time += dt;
      const optics = computeOptics();

      if (state.ignited) {
        state.burnProgress = Math.min(1, state.burnProgress + dt * 0.25);
        if (Math.random() < dt * 12) {
          spawnSmoke(state.igniteX, GROUND_Y - 18);
        }
        if (Math.random() < dt * 10) {
          spawnSpark(state.igniteX, GROUND_Y - 10);
        }
        updateStatus('ignited', 'Ignited! Press Reset for a fresh leaf.', 'magentatext');
      } else if (optics.onLeaf && optics.concentration > 0.62) {
        const rate = (optics.concentration - 0.58) * 0.95;
        state.heat = Math.min(1, state.heat + dt * rate);

        if (state.heat > 0.22) {
          addScorch(optics.spotX, dt * 0.45);
        }
        if (state.heat > 0.42 && Math.random() < dt * (5 + state.heat * 8)) {
          spawnSmoke(optics.spotX, GROUND_Y - 2);
        }

        if (state.heat >= 1) {
          state.ignited = true;
          state.igniteX = optics.spotX;
          addScorch(optics.spotX, 0.8);
          updateStatus('ignited', 'Ignited! Press Reset for a fresh leaf.', 'magentatext');
        } else if (state.heat > 0.5) {
          updateStatus('smoldering', 'Smoldering… hold the focal point steady!', 'magentatext');
        } else {
          updateStatus('heating', 'Focal point locked — heating the leaf…', 'bluetext');
        }
      } else {
        state.heat = Math.max(0, state.heat - dt * 0.35);
        if (!optics.onLeaf && optics.concentration > 0.65) {
          updateStatus('offleaf', 'Focused beam — move it onto the leaf.', 'bluetext');
        } else if (optics.spotRadius > 14) {
          updateStatus('defocused', 'Drag the glass or adjust height to focus the sunbeam.', '');
        } else {
          updateStatus('closer', 'Getting closer to the focal point…', 'bluetext');
        }
      }

      for (let i = state.smoke.length - 1; i >= 0; i -= 1) {
        const p = state.smoke[i];
        p.age += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.age >= p.life) {
          state.smoke.splice(i, 1);
        }
      }

      for (let i = state.sparks.length - 1; i >= 0; i -= 1) {
        const s = state.sparks[i];
        s.age += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 30 * dt;
        if (s.age >= s.life) {
          state.sparks.splice(i, 1);
        }
      }

      syncCanvasResolution();
      ctx.clearRect(0, 0, W, H);
      drawGround();
      drawLeaf();
      drawSunbeams(optics);
      drawParticles();
      drawFlame();
      drawMagnifyingGlass();
    }

    function getCanvasPoint(event) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / rect.width) * W,
        y: ((event.clientY - rect.top) / rect.height) * H
      };
    }

    canvas.addEventListener('pointerdown', function (event) {
      const pt = getCanvasPoint(event);
      state.dragging = true;
      canvas.classList.add('is-dragging');
      canvas.setPointerCapture(event.pointerId);

      const nearGlass =
        Math.abs(pt.x - state.lensX) < LENS_HALF_W + 52 &&
        Math.abs(pt.y - state.lensY) < LENS_HALF_H + 24;

      if (nearGlass) {
        state.dragOffsetX = state.lensX - pt.x;
        state.dragOffsetY = state.lensY - pt.y;
      } else {
        state.dragOffsetX = 0;
        state.dragOffsetY = 0;
        state.lensX = clamp(pt.x, MIN_LENS_X, MAX_LENS_X);
        state.lensY = clamp(pt.y, MIN_LENS_Y, MAX_LENS_Y);
        if (heightInput) {
          heightInput.value = String(lensYToSlider(state.lensY));
        }
      }
    });

    canvas.addEventListener('pointermove', function (event) {
      if (!state.dragging) {
        return;
      }
      const pt = getCanvasPoint(event);
      state.lensX = clamp(pt.x + state.dragOffsetX, MIN_LENS_X, MAX_LENS_X);
      state.lensY = clamp(pt.y + state.dragOffsetY, MIN_LENS_Y, MAX_LENS_Y);
      if (heightInput) {
        heightInput.value = String(lensYToSlider(state.lensY));
      }
    });

    function endDrag(event) {
      if (!state.dragging) {
        return;
      }
      state.dragging = false;
      canvas.classList.remove('is-dragging');
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
    }

    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    if (heightInput) {
      heightInput.value = String(lensYToSlider(state.lensY));
      heightInput.addEventListener('input', function () {
        state.lensY = sliderToLensY(heightInput.value);
      });
    }

    if (resetButton) {
      resetButton.addEventListener('click', resetSimulation);
    }

    let lastTs = performance.now();
    function loop(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      step(dt);
      window.requestAnimationFrame(loop);
    }

    window.requestAnimationFrame(loop);
  }

  boot(document.getElementById('plugin_focal-point'));
})();
