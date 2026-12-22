(function () {
  const SVG = 'http://www.w3.org/2000/svg';
  // Jar interior, and the height of all the water as liquid (SVG units).
  const LEFT = 21.5, RIGHT = 138.5, TOP = 16, FLOOR = 138.5, DEPTH = 75;
  // Extra height of ice over water. Really about .09, exaggerated to be seen.
  const SWELL = .15;
  // Heat is measured in liquid degrees. Melting and boiling each soak up
  // LATENT without changing the temperature. Shorter than real life.
  const LATENT = 40, ICE_HEAT = .5, STEAM_HEAT = .5, RATE = .15;
  const BOILED = 100 + LATENT * 2;
  const STEAM_DOTS = 60;
  // Thermometer tube, from -50 to 150 degrees C.
  const MERCURY_TOP = 14, MERCURY_BOTTOM = 126;
  function mercuryY(temp) { return MERCURY_BOTTOM - (temp + 50) / 200 * (MERCURY_BOTTOM - MERCURY_TOP); }

  // Temperature and the share of the water that is ice or steam, from heat.
  function measure(heat) {
    if (heat < 0) return {temp: heat / ICE_HEAT, ice: 1, steam: 0};
    if (heat < LATENT) return {temp: 0, ice: 1 - heat / LATENT, steam: 0};
    if (heat < LATENT + 100) return {temp: heat - LATENT, ice: 0, steam: 0};
    if (heat < BOILED) return {temp: 100, ice: 0, steam: (heat - LATENT - 100) / LATENT};
    return {temp: 100 + (heat - BOILED) / STEAM_HEAT, ice: 0, steam: 1};
  }

  function stateName(now, around) {
    if (now.ice === 1) return 'Ice (solid)';
    if (now.ice > 0) return around > 0 ? 'Melting' : around < 0 ? 'Freezing' : 'Ice and water';
    if (now.steam === 1) return 'Steam (gas)';
    if (now.steam > 0) return around > 100 ? 'Boiling' : around < 100 ? 'Condensing' : 'Water and steam';
    return 'Water (liquid)';
  }

  function boot(root) {
    if (!root || root.dataset.pluginBooted === 'true') return;
    root.dataset.pluginBooted = 'true';

    const water = root.querySelector('.states-water');
    const ice = root.querySelector('.states-ice');
    const shell = root.querySelector('.states-shell');
    const steamGroup = root.querySelector('.states-steam');
    const dropGroup = root.querySelector('.states-drops');
    const mercury = root.querySelector('.states-mercury');
    const ticks = root.querySelector('.states-ticks');
    const volumeMarks = root.querySelector('.states-volume');
    const boilMark = root.querySelector('.states-boil');
    const freezeMark = root.querySelector('.states-freeze');
    const unitButton = root.querySelector('button');
    const bubbleGroup = root.querySelector('.states-bubbles');
    const name = root.querySelector('.states-name');
    const waterTemp = root.querySelector('.states-water-temp');
    const slider = root.querySelector('input');
    const output = root.querySelector('output');
    if (!water || !ice || !shell || !steamGroup || !bubbleGroup || !name || !waterTemp || !slider || !output ||
      !dropGroup || !mercury || !ticks || !volumeMarks || !boilMark || !freezeMark || !unitButton) return;

    let heat = -10 * ICE_HEAT;
    let around = Number(slider.value);
    let last = 0, pending = 0, fahrenheit = false, freezing = false;
    const steam = [], bubbles = [], drops = [];
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function degrees(temp) {
      return Math.round(fahrenheit ? temp * 1.8 + 32 : temp) + (fahrenheit ? ' °F' : ' °C');
    }

    function showUnit() {
      unitButton.textContent = fahrenheit ? 'Show °C' : 'Show °F';
      boilMark.textContent = degrees(100);
      freezeMark.textContent = degrees(0);
    }

    // Steam meeting cold glass: a drop grows, then runs down into the water.
    function addDrop(surface) {
      const wall = Math.random();
      const x = wall < .35 ? LEFT + 2 : wall < .7 ? RIGHT - 2 : randomX();
      const y = wall < .7 ? TOP + 4 + Math.random() * Math.max(0, surface - TOP - 20) : TOP + 2;
      addDot(drops, dropGroup, x, y, .5);
      drops[drops.length - 1].size = .5;
    }

    function addDot(list, group, x, y, r) {
      const node = document.createElementNS(SVG, 'circle');
      node.setAttribute('r', r);
      group.append(node);
      const angle = Math.random() * Math.PI * 2;
      list.push({node: node, x: x, y: y, vx: Math.cos(angle) * 35, vy: Math.sin(angle) * 35});
    }

    function place(dot) {
      dot.node.setAttribute('cx', dot.x.toFixed(1));
      dot.node.setAttribute('cy', dot.y.toFixed(1));
    }

    function randomX() { return LEFT + 5 + Math.random() * (RIGHT - LEFT - 10); }

    function draw(now, dt) {
      const surface = FLOOR - DEPTH * (1 - now.steam);
      water.setAttribute('y', surface);
      water.setAttribute('height', FLOOR - surface);

      // Ice floats with its extra height showing, so melting leaves the level alone.
      const size = Math.sqrt(now.ice), width = (RIGHT - LEFT) * size;
      ice.setAttribute('x', (LEFT + RIGHT - width) / 2);
      ice.setAttribute('width', width);
      ice.setAttribute('y', surface - DEPTH * size * SWELL);
      ice.setAttribute('height', DEPTH * size * (1 + SWELL));
      ice.setAttribute('rx', width * (1 - size) * .35);

      // Water freezes in from the top and sides, around a shrinking pocket.
      // Keep whichever form it has until it is all ice or all water.
      if (now.ice === 0) freezing = true;
      if (now.ice === 1) freezing = false;
      ice.style.display = now.ice === 0 || freezing ? 'none' : '';
      shell.style.display = now.ice > 0 && freezing ? '' : 'none';
      if (now.ice > 0 && freezing) {
        const pocket = Math.sqrt(1 - now.ice), inset = (RIGHT - LEFT) * (1 - pocket) / 2;
        const low = FLOOR - DEPTH * (1 - pocket) * .3, high = low - DEPTH * pocket;
        // The pocket starts square like the jar and rounds off as it shrinks.
        const r = DEPTH * pocket * Math.min(.45, (1 - pocket) * 1.8), left = LEFT + inset, right = RIGHT - inset;
        const arc = 'a' + r + ' ' + r + ' 0 0 1 ';
        shell.setAttribute('d', 'M' + LEFT + ' ' + (surface - DEPTH * SWELL * now.ice) + 'H' + RIGHT + 'V' + FLOOR + 'H' + LEFT + 'Z' +
          'M' + (left + r) + ' ' + high + 'H' + (right - r) + arc + r + ' ' + r + 'V' + (low - r) + arc + -r + ' ' + r +
          'H' + (left + r) + arc + -r + ' ' + -r + 'V' + (high + r) + arc + r + ' ' + -r + 'Z');
      }

      const wanted = Math.round(now.steam * STEAM_DOTS);
      while (steam.length < wanted) {
        const y = still || !dt ? TOP + 4 + Math.random() * (surface - TOP - 8) : surface - 4;
        addDot(steam, steamGroup, randomX(), y, 2.5);
      }
      while (steam.length > wanted) steam.pop().node.remove();
      steam.forEach(function (dot) {
        if (!still) {
          dot.x += dot.vx * dt;
          dot.y += dot.vy * dt;
          if (dot.x < LEFT + 3 || dot.x > RIGHT - 3) dot.vx = Math.abs(dot.vx) * (dot.x < LEFT + 3 ? 1 : -1);
          if (dot.y < TOP + 3 || dot.y > surface - 3) dot.vy = Math.abs(dot.vy) * (dot.y < TOP + 3 ? 1 : -1);
        }
        dot.y = Math.min(dot.y, surface - 3);
        place(dot);
      });

      const boiling = !still && around > 100 && now.temp === 100 && now.steam < 1;
      if (boiling && Math.random() < dt * 14) addDot(bubbles, bubbleGroup, randomX(), FLOOR - 4, 2 + Math.random() * 2.5);
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const bubble = bubbles[i];
        bubble.y -= 60 * dt;
        if (bubble.y < surface + 4) { bubble.node.remove(); bubbles.splice(i, 1); }
        else place(bubble);
      }

      const condensing = !still && dt && around < 100 && now.steam > 0 && now.temp === 100;
      if (condensing && surface > TOP + 12 && Math.random() < dt * 16) addDrop(surface);
      for (let i = drops.length - 1; i >= 0; i--) {
        const drop = drops[i];
        if (drop.size < 3.2) {
          drop.size += dt * 3;
          drop.node.setAttribute('r', drop.size.toFixed(2));
        } else drop.y += 45 * dt;
        if (drop.y > surface - 2) { drop.node.remove(); drops.splice(i, 1); }
        else place(drop);
      }

      mercury.setAttribute('y', mercuryY(now.temp));
      mercury.setAttribute('height', 130 - mercuryY(now.temp));

      const label = stateName(now, around);
      if (name.textContent !== label) name.textContent = label;
      waterTemp.textContent = degrees(now.temp);
      output.textContent = degrees(around);
    }

    function frame(time) {
      pending = 0;
      if (!root.isConnected) return;
      const dt = last ? Math.min((time - last) / 1000, .1) : 0;
      last = time;
      heat += (around - measure(heat).temp) * RATE * dt;
      const now = measure(heat);
      draw(now, dt);
      const settled = Math.abs(around - now.temp) < .3 && !bubbles.length && !drops.length && (still || !steam.length);
      if (settled) last = 0;
      else pending = requestAnimationFrame(frame);
    }

    function run() { if (!pending) pending = requestAnimationFrame(frame); }

    slider.addEventListener('input', function () { around = Number(slider.value); run(); });
    unitButton.addEventListener('click', function () { fahrenheit = !fahrenheit; showUnit(); run(); });
    ticks.setAttribute('d', 'M175 ' + mercuryY(100) + 'h6M175 ' + mercuryY(0) + 'h6');
    // Volume marks, each a tenth of the liquid water, with every fifth longer.
    let marks = '';
    for (let i = 1; i <= 15; i++) marks += 'M' + LEFT + ' ' + (FLOOR - DEPTH * i / 10) + 'h' + (i % 5 ? 6 : 12);
    volumeMarks.setAttribute('d', marks);
    boilMark.setAttribute('y', mercuryY(100) + 3.5);
    freezeMark.setAttribute('y', mercuryY(0) + 3.5);
    showUnit();
    run();
  }

  boot(document.getElementById('plugin_states-of-matter'));
})();
