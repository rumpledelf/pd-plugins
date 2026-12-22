(function () {
  const SVG = 'http://www.w3.org/2000/svg';
  const TOP = 24, FLOOR = 355, GRAVITY = 150, STEP = 1 / 240;

  function boot(root) {
    if (!root || root.dataset.pluginBooted === 'true') return;
    root.dataset.pluginBooted = 'true';

    const air = root.querySelector('.gravity-air');
    const result = root.querySelector('.gravity-result');
    const dropButton = root.querySelector('.gravity-drop');
    const airButton = root.querySelector('.gravity-toggle');
    // limit is the fastest each can fall through air. Without air there is none.
    const things = [
      {node: root.querySelector('.gravity-rock'), x: 65, low: FLOOR - 14, top: TOP, limit: 2000, sway: 0},
      {node: root.querySelector('.gravity-feather'), x: 150, low: FLOOR - 14, top: TOP, limit: 60, sway: 1}
    ];
    if (!air || !result || !dropButton || !airButton || things.some(function (thing) { return !thing.node; })) return;

    let hasAir = true, falling = false, last = 0, spare = 0, clock = 0;

    for (let i = 0; i < 95; i++) {
      const dot = document.createElementNS(SVG, 'circle');
      dot.setAttribute('cx', 16 + (i * 73.7) % 188);
      dot.setAttribute('cy', 9 + (i * 47.3) % 342);
      dot.setAttribute('r', 1.8);
      air.append(dot);
    }

    function reset() {
      falling = false; last = 0; spare = 0; clock = 0;
      things.forEach(function (thing) { thing.y = thing.top; thing.speed = 0; thing.landed = false; thing.swing = 0; });
      draw();
    }

    function draw() {
      things.forEach(function (thing) {
        // The feather rocks like a boat, tipping up at the end of each swing, and
        // twists back and forth. Both level out just above the floor.
        const loose = Math.min(1, (thing.low - thing.y) / 25);
        const x = thing.x + thing.swing * 22, tilt = -thing.swing * 32 * loose;
        const twist = thing.sway && hasAir ? 1 - (1 - Math.cos(clock * 4.4)) * .25 * loose : 1;
        thing.node.setAttribute('transform', 'translate(' + x.toFixed(2) + ' ' + thing.y.toFixed(2) + ') rotate(' + tilt.toFixed(1) + ') scale(' + twist.toFixed(3) + ' 1)');
      });
    }

    function step() {
      clock += STEP;
      things.forEach(function (thing) {
        if (thing.landed) return;
        // Air pushes back harder the faster something falls.
        const push = hasAir ? Math.pow(thing.speed / thing.limit, 2) : 0;
        thing.speed += GRAVITY * (1 - push) * STEP;
        thing.y += thing.speed * STEP;
        if (hasAir) thing.swing = thing.sway * Math.sin(clock * 3.2);
        if (thing.y >= thing.low) { thing.y = thing.low; thing.landed = true; }
      });
    }

    function frame(time) {
      if (!falling || !root.isConnected) return;
      spare += last ? Math.min((time - last) / 1000, .1) : 0;
      last = time;
      while (spare >= STEP) { step(); spare -= STEP; }
      draw();
      if (things.every(function (thing) { return thing.landed; })) {
        falling = false;
        if (!hasAir) result.textContent = 'They land together. With no air, both fall just as fast.';
      } else requestAnimationFrame(frame);
      if (hasAir && things[0].landed) result.textContent = 'The rock lands first. Air holds the feather back.';
    }

    dropButton.addEventListener('click', function () {
      const running = falling;
      reset();
      result.textContent = 'Falling…';
      falling = true;
      if (!running) requestAnimationFrame(frame);
    });

    airButton.addEventListener('click', function () {
      hasAir = !hasAir;
      reset();
      air.style.display = hasAir ? '' : 'none';
      airButton.textContent = hasAir ? 'Take the air out' : 'Let the air in';
      result.textContent = hasAir ? 'Which lands first?' : 'Now there is no air. Which lands first?';
    });

    reset();
  }

  boot(document.getElementById('plugin_gravity'));
})();
