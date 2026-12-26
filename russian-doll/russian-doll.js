(function () {
  function boot(root) {
    if (!root || root.dataset.pluginBooted === 'true') return;
    root.dataset.pluginBooted = 'true';
    const CONFIG = { layers: 5, openTime: 470, extractTime: 550, hopTime: 650, lowerTime: 480, closeTime: 400, lidLift: 112, lidSide: 92, lidAngle: 11, rimClearance: 8, hopHeight: 58 };
    const NS = "http://www.w3.org/2000/svg";
    const BASELINE = 286, CENTRE_X = 290, DOLL_TOP = 172, SPLIT_Y = -76;
    // The waist is one ellipse. Everything that meets there follows its front edge.
    const WAIST_RX = 52, WAIST_RY = 5, APRON_X = 37;
    const APRON_Y = SPLIT_Y + WAIST_RY * Math.sqrt(1 - (APRON_X / WAIST_RX) ** 2);
    const waistTo = (x, y) => `A${WAIST_RX} ${WAIST_RY} 0 0 1 ${x} ${y}`;
    const scaleFor = index => 1.04 - index * .13;
    const palettes = [
      { shell: "#0585BA", flower: "orange", centre: "#B7287E" },
      { shell: "var(--green)", flower: "#64317B", centre: "orange" },
      { shell: "#B7287E", flower: "#0585BA", centre: "orange" },
      { shell: "#64317B", flower: "orange", centre: "#B7287E" },
      { shell: "orange", flower: "#B7287E", centre: "orange" }
    ];
    const stage = root.querySelector('.rd-stage'), loaderSvg = root.querySelector('svg');
    const defs = loaderSvg.querySelector('defs'), dollLayer = root.querySelector('.rd-dolls'), shadowLayer = root.querySelector('.rd-shadows'), hint = root.querySelector('.rd-hint');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const dolls = [], shadows = [], state = [];
    let runToken = 0, revealed = 1, busy = false;
      const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
      const lerp = (a, b, t) => a + (b - a) * t;
      const easeInCubic = t => t * t * t;
      const easeInOutCubic = t => t < 0.5
        ? 4 * t * t * t
        : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
      const easeOutBack = t => {
        const c1 = 1.70158;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      };

      function svgElement(name, attributes = {}) {
        const node = document.createElementNS(NS, name);
        for (const [key, value] of Object.entries(attributes)) {
          node.setAttribute(key, String(value));
        }
        return node;
      }

      function flowerMarkup(palette) {
        const petals = [0, 72, 144, 216, 288].map(angle => `<circle cy="-9" r="7.5" transform="rotate(${angle})" />`).join("");
        return `
          <path d="M0 -44V-13" fill="none" stroke="var(--green)" stroke-width="3" stroke-linecap="round" />
          <path d="M0 -15C-4 -27 -14 -32 -25 -31C-23 -20 -13 -13 0 -15ZM0 -15C4 -27 14 -32 25 -31C23 -20 13 -13 0 -15Z" fill="var(--green)" />
          <g transform="translate(0 -47)">
            <g fill="${palette.flower}">${petals}</g>
            <circle r="5.5" fill="${palette.centre}" />
          </g>`;
      }

      function createDoll(index) {
        const palette = palettes[index % palettes.length];
        const dollScale = scaleFor(index);
        const wrapper = svgElement("g", { class: "doll-wrap", "data-doll": index });
        const group = svgElement("g", { class: "doll" });
        const base = svgElement("g", { class: "base" });
        const hole = svgElement("ellipse", {
          class: "opening",
          cx: 0,
          cy: SPLIT_Y,
          rx: WAIST_RX,
          ry: WAIST_RY,
          fill: "#333333",
          opacity: 0
        });
        const cap = svgElement("g", { class: "cap" });

        const clipId = `russian-doll-reveal-${index}`;
        const clipPath = svgElement("clipPath", {
          id: clipId,
          clipPathUnits: "userSpaceOnUse"
        });
        const clipShape = svgElement("path");
        clipPath.appendChild(clipShape);
        defs.appendChild(clipPath);

        base.innerHTML = `
          <path class="doll-shell" d="M-52 -76 C-57 -51 -48 -24 -30 -8 C-14 5 14 5 30 -8 C48 -24 57 -51 52 -76 ${waistTo(-52, -76)} Z" fill="${palette.shell}" />
          <path d="M${-APRON_X} ${APRON_Y} C-38 -42 -30 -9 0 -5 C30 -9 38 -42 ${APRON_X} ${APRON_Y} ${waistTo(-APRON_X, APRON_Y)} Z" fill="white" />
          <path class="doll-shell" d="M52 -76 ${waistTo(-52, -76)}" fill="none" />
          ${flowerMarkup(palette)}
        `;

        cap.innerHTML = `
          <path class="doll-shell" d="M-52 -76 C-58 -110 -48 -153 -16 -170 C-7 -175 7 -175 16 -170 C48 -153 58 -110 52 -76 ${waistTo(-52, -76)} Z" fill="${palette.shell}" />
          <path d="M-49 -125 C-45 -148 -34 -161 -16 -170 C-7 -175 7 -175 16 -170 C34 -161 45 -148 49 -125 C40 -104 18 -95 0 -92 C-18 -95 -40 -104 -49 -125 Z" fill="${palette.flower}" />
          <ellipse cx="0" cy="-127" rx="25" ry="29" fill="white" />
          <path d="M-24.6 -132 C-22 -149 -12 -156 0 -156 C12 -156 22 -149 24.6 -132 C14 -134 4 -140 0 -147 C-4 -140 -14 -134 -24.6 -132 Z" fill="#333333" />
          <circle cx="-9" cy="-124" r="2.3" fill="#333333" />
          <circle cx="9" cy="-124" r="2.3" fill="#333333" />
          <circle cx="-15" cy="-116" r="4" fill="#B7287E" opacity=".3" />
          <circle cx="15" cy="-116" r="4" fill="#B7287E" opacity=".3" />
          <path d="M-6 -113 Q0 -107 6 -113" fill="none" stroke="#B7287E" stroke-width="1.8" stroke-linecap="round" />
          <path d="M0 -91 C-5 -99 -17 -99 -21 -91 C-17 -82 -6 -83 0 -91 C5 -99 17 -99 21 -91 C17 -82 6 -83 0 -91 Z" fill="${palette.flower}" stroke="${palette.shell}" stroke-width="1.5" />
          <circle cx="0" cy="-91" r="4.5" fill="${palette.centre}" />
        `;

        group.append(base, hole, cap);
        wrapper.appendChild(group);
        dollLayer.appendChild(wrapper);

        const shadow = svgElement("ellipse", {
          cx: 0,
          cy: 0,
          rx: 47 * dollScale,
          ry: 7 * dollScale,
          fill: "#333333",
          opacity: 0
        });
        shadowLayer.appendChild(shadow);

        dolls.push({ wrapper, group, cap, hole, clipShape, clipId });
        shadows.push(shadow);
        state.push({
          x: CENTRE_X,
          y: BASELINE,
          scale: dollScale,
          opacity: 0,
          capOpen: 0,
          tilt: 0,
          shadowOpacity: 0,
          shadowScale: 1,
          clipY: null
        });
      }

      function positions() {
        const centres = [150];
        for (let i = 1; i < CONFIG.layers; i++) {
          centres.push(centres[i - 1] + 56 * (scaleFor(i - 1) + scaleFor(i)) + 16);
        }
        return centres;
      }

      function rimY(parentIndex) {
        const parent = state[parentIndex];
        return parent.y + SPLIT_Y * parent.scale;
      }

      function insideY(parentIndex, childIndex) {
        // Put the child's crown just below the parent's rim. The clipping window
        // then makes it genuinely appear from inside rather than through the shell.
        return rimY(parentIndex) + DOLL_TOP * state[childIndex].scale + 6;
      }

      function clearY(parentIndex) {
        return rimY(parentIndex) - CONFIG.rimClearance * state[parentIndex].scale;
      }

      function setClip(index, clipY) {
        state[index].clipY = clipY;
      }

      function renderOne(index) {
        const s = state[index];
        const { wrapper, group, cap, hole, clipShape, clipId } = dolls[index];
        group.setAttribute(
          "transform",
          `translate(${s.x.toFixed(2)} ${s.y.toFixed(2)}) rotate(${s.tilt.toFixed(2)}) scale(${s.scale})`
        );
        wrapper.setAttribute("opacity", s.opacity.toFixed(3));
        wrapper.setAttribute("pointer-events", s.opacity > 0 ? "auto" : "none");

        const openAmount = clamp(s.capOpen, 0, 1.16);
        const lift = -CONFIG.lidLift * openAmount;
        const side = -CONFIG.lidSide * openAmount;
        const angle = -CONFIG.lidAngle * openAmount;
        cap.setAttribute(
          "transform",
          `translate(${side.toFixed(2)} ${lift.toFixed(2)}) rotate(${angle.toFixed(2)} 0 ${SPLIT_Y})`
        );
        hole.setAttribute("opacity", s.capOpen > 0 ? 1 : 0);

        if (s.clipY === null) {
          wrapper.removeAttribute("clip-path");
        } else {
          wrapper.setAttribute("clip-path", `url(#${clipId})`);
          const parent = state[index - 1], rx = WAIST_RX * parent.scale, ry = WAIST_RY * parent.scale - .6; // Stop just short, so the rim line shows.
          clipShape.setAttribute("d", `M-2000 -2000H2000V${s.clipY}H${parent.x + rx}A${rx} ${ry} 0 0 1 ${parent.x - rx} ${s.clipY}H-2000Z`);
        }

        const shadowWidth = 47 * s.scale * s.shadowScale;
        const shadowHeight = 7 * s.scale * (0.86 + 0.14 * s.shadowScale);
        shadows[index].setAttribute("cx", s.x.toFixed(2));
        shadows[index].setAttribute("cy", (BASELINE + 3).toFixed(2));
        shadows[index].setAttribute("rx", shadowWidth.toFixed(2));
        shadows[index].setAttribute("ry", shadowHeight.toFixed(2));
        shadows[index].setAttribute("opacity", (0.20 * s.shadowOpacity).toFixed(3));
      }

      function renderAll() {
        for (let i = 0; i < CONFIG.layers; i += 1) renderOne(i);
      }

      function resetScene(showAll = false) {
        const p = positions();
        for (let i = 0; i < CONFIG.layers; i += 1) {
          Object.assign(state[i], {
            x: showAll ? p[i] : p[Math.max(0, i - 1)],
            y: BASELINE,
            opacity: showAll || i === 0 ? 1 : 0,
            capOpen: 0,
            tilt: 0,
            shadowOpacity: showAll || i === 0 ? 1 : 0,
            shadowScale: 1,
            clipY: null
          });
        }
        renderAll();
      }

      function animate(duration, token, update) {
        return new Promise(resolve => {
          let previous = performance.now();
          let elapsed = 0;

          function frame(now) {
            if (token !== runToken || !root.isConnected) return resolve(false);

            const delta = Math.min(48, now - previous);
            previous = now;

            {
              elapsed += delta * (reduced.matches ? 6 : 1);
              const progress = clamp(elapsed / duration);
              update(progress);
              renderAll();
              if (progress >= 1) return resolve(true);
            }

            requestAnimationFrame(frame);
          }

          requestAnimationFrame(frame);
        });
      }

      const wait = (duration, token) => animate(duration, token, () => {});

      async function openCap(index, token) {
        const from = state[index].capOpen;
        return animate(CONFIG.openTime, token, progress => {
          state[index].capOpen = lerp(from, 1, easeOutBack(progress));
        });
      }

      async function closeCap(index, token) {
        const from = state[index].capOpen;
        return animate(CONFIG.closeTime, token, progress => {
          state[index].capOpen = lerp(from, 0, easeInOutCubic(progress));
        });
      }

      async function extractChild(childIndex, token) {
        const parentIndex = childIndex - 1;
        const child = state[childIndex];
        const parentX = state[parentIndex].x;
        const startY = insideY(parentIndex, childIndex);
        const targetY = clearY(parentIndex);
        const clippingY = rimY(parentIndex);

        Object.assign(child, {
          x: parentX,
          y: startY,
          opacity: 1,
          tilt: 0,
          shadowOpacity: 0,
          shadowScale: 0.78
        });
        setClip(childIndex, clippingY);
        renderOne(childIndex);

        const completed = await animate(CONFIG.extractTime, token, progress => {
          const rise = easeOutCubic(progress);
          child.y = lerp(startY, targetY, rise);
          child.tilt = Math.sin(Math.PI * progress) * 1.8;
        });

        if (completed) {
          Object.assign(child, { y: targetY, tilt: 0 });
          setClip(childIndex, null);
          renderOne(childIndex);
        }
        return completed;
      }

      async function hopToLanding(childIndex, token) {
        const p = positions();
        const parentIndex = childIndex - 1;
        const child = state[childIndex];
        const startX = state[parentIndex].x;
        const startY = clearY(parentIndex);
        const targetX = p[childIndex];
        const height = CONFIG.hopHeight * state[parentIndex].scale;

        const completed = await animate(CONFIG.hopTime, token, progress => {
          const travel = easeInOutCubic(progress);
          const arc = Math.sin(Math.PI * travel);
          const settle = progress > 0.84
            ? Math.sin(((progress - 0.84) / 0.16) * Math.PI) * 5 * child.scale
            : 0;

          child.x = lerp(startX, targetX, travel);
          child.y = lerp(startY, BASELINE, travel) - height * arc - settle;
          child.tilt = 5.2 * Math.sin(Math.PI * travel) * (1 - progress);
          child.shadowOpacity = easeInOutCubic(clamp((progress - 0.42) / 0.58));
          child.shadowScale = lerp(0.70, 1, easeInOutCubic(clamp((progress - 0.38) / 0.62)));
        });

        if (completed) {
          Object.assign(child, {
            x: targetX,
            y: BASELINE,
            opacity: 1,
            tilt: 0,
            shadowOpacity: 1,
            shadowScale: 1,
            clipY: null
          });
          renderOne(childIndex);
        }
        return completed;
      }

      async function hopToOpening(childIndex, token) {
        const parentIndex = childIndex - 1;
        const child = state[childIndex];
        const startX = child.x;
        const startY = child.y;
        const targetX = state[parentIndex].x;
        const targetY = clearY(parentIndex);
        const height = CONFIG.hopHeight * 0.92 * state[parentIndex].scale;

        const completed = await animate(CONFIG.hopTime * 0.90, token, progress => {
          const travel = easeInOutCubic(progress);
          const arc = Math.sin(Math.PI * travel);
          child.x = lerp(startX, targetX, travel);
          child.y = lerp(startY, targetY, travel) - height * arc;
          child.tilt = -4.6 * Math.sin(Math.PI * travel) * (1 - progress);
          child.shadowOpacity = 1 - easeInOutCubic(clamp(progress / 0.68));
          child.shadowScale = lerp(1, 0.70, easeInOutCubic(clamp(progress / 0.72)));
        });

        if (completed) {
          Object.assign(child, {
            x: targetX,
            y: targetY,
            tilt: 0,
            shadowOpacity: 0,
            shadowScale: 0.78
          });
          renderOne(childIndex);
        }
        return completed;
      }

      async function lowerInside(childIndex, token) {
        const parentIndex = childIndex - 1;
        const child = state[childIndex];
        const startY = clearY(parentIndex);
        const targetY = insideY(parentIndex, childIndex);
        const clippingY = rimY(parentIndex);

        setClip(childIndex, clippingY);
        renderOne(childIndex);

        const completed = await animate(CONFIG.lowerTime, token, progress => {
          const drop = easeInCubic(progress);
          child.y = lerp(startY, targetY, drop);
          child.tilt = -Math.sin(Math.PI * progress) * 1.4;
        });

        if (completed) {
          Object.assign(child, {
            y: targetY,
            opacity: 0,
            tilt: 0,
            shadowOpacity: 0,
            shadowScale: 1,
            capOpen: 0
          });
          setClip(childIndex, null);
          renderOne(childIndex);
        }
        return completed;
      }


    function ready() {
      busy = false;
      stage.setAttribute('aria-disabled', 'false');
      const done = revealed === CONFIG.layers;
      hint.textContent = done ? 'All five! Click to nest them again.' : revealed === 1 ? 'Click the doll to open it.' : 'Click the smallest doll to open it.';
      stage.setAttribute('aria-label', done ? 'Nest all five dolls again' : revealed === 1 ? 'Open the Russian doll' : 'Open the smallest Russian doll');
      dolls.forEach((doll, i) => doll.group.classList.toggle('rd-current', i === revealed - 1));
    }
    async function activate() {
      if (busy) return;
      busy = true;
      stage.setAttribute('aria-disabled', 'true');
      const token = ++runToken;
      hint.textContent = revealed === CONFIG.layers ? 'Back inside, one by one…' : 'There’s a smaller one inside…';
      if (revealed < CONFIG.layers) {
        const parent = revealed - 1;
        if (!await openCap(parent, token)) return;
        if (!await extractChild(revealed, token)) return;
        if (!await hopToLanding(revealed, token)) return;
        if (!await closeCap(parent, token)) return;
        revealed++;
      } else {
        for (let parent = CONFIG.layers - 2; parent >= 0; parent--) {
          if (!await openCap(parent, token)) return;
          if (!await hopToOpening(parent + 1, token)) return;
          if (!await lowerInside(parent + 1, token)) return;
          if (!await closeCap(parent, token)) return;
        }
        revealed = 1;
        resetScene();
      }
      ready();
    }
    for (let i = 0; i < CONFIG.layers; i++) createDoll(i);
    resetScene();
    ready();
    stage.addEventListener('click', event => {
      const doll = event.target.closest('[data-doll]');
      if (revealed === CONFIG.layers || (doll && Number(doll.dataset.doll) === revealed - 1)) activate();
    });
    stage.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activate(); }
    });
  }
  boot(document.getElementById('plugin_russian-doll'));
})();
