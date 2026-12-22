(function () {
  const SVG = 'http://www.w3.org/2000/svg';
  const SHELF = 42, SURFACE = 112, FLOOR = 218, LEFT = 22, RIGHT = 338;
  const GRAVITY = 420, DRAG = 5, STEP = 1 / 120;

  // How much of each shape is underwater when it is dipped to h of its height.
  function box(h) { return h; }
  function ball(h) { return h * h * (3 - 2 * h); }
  function log(h) {
    const angle = 2 * Math.acos(1 - 2 * h);
    return (angle - Math.sin(angle)) / (2 * Math.PI);
  }

  // Density is relative to water. Width and height match the artwork. The coin
  // twirls down slowly and ends up lying flat, only `flat` high.
  const OBJECTS = {
    cork: {x: 52, width: 38, height: 22, density: .24, dipped: log, drag: .8, result: 'Cork floats, mostly above the water.'},
    apple: {x: 116, width: 34, height: 32, density: .8, dipped: ball, result: 'The apple floats with its top showing.'},
    ice: {x: 180, width: 32, height: 32, density: .92, dipped: box, result: 'Ice floats, but mostly underwater.'},
    rock: {x: 244, width: 42, height: 28, density: 2.6, dipped: box, result: 'The rock sinks.'},
    coin: {x: 308, width: 26, height: 26, density: 8.5, dipped: box, drag: 45, flat: 6, result: 'The coin sinks.'}
  };

  function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }

  function boot(root) {
    if (!root || root.dataset.pluginBooted === 'true') return;
    root.dataset.pluginBooted = 'true';

    const scene = root.querySelector('.float-scene');
    const names = root.querySelector('.float-names');
    const result = root.querySelector('.float-result');
    const coinFace = root.querySelector('.float-coin');
    if (!scene || !names || !result || !coinFace) return;

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let last = 0, spare = 0, pending = 0, drag = null;

    // place is 'shelf', 'returning', 'held' or 'tank'.
    const items = Array.from(root.querySelectorAll('[data-object]')).map(function (node) {
      const kind = OBJECTS[node.dataset.object];
      const item = {
        id: node.dataset.object, node: node, kind: kind, place: 'shelf',
        homeY: SHELF - kind.height / 2, x: kind.x, y: SHELF - kind.height / 2, speed: 0, turn: 0, resting: true
      };
      const pill = document.createElementNS(SVG, 'rect');
      pill.setAttribute('x', kind.x - 21);
      pill.setAttribute('y', SHELF + 5.5);
      pill.setAttribute('width', 42);
      pill.setAttribute('height', 14);
      pill.setAttribute('rx', 7);
      pill.setAttribute('fill', 'white');
      const text = document.createElementNS(SVG, 'text');
      text.setAttribute('x', kind.x);
      text.setAttribute('y', SHELF + 16.5);
      text.textContent = node.getAttribute('aria-label');
      names.append(pill, text);
      node.addEventListener('pointerdown', function (event) { grab(event, item); });
      node.addEventListener('keydown', function (event) {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        if (!drag && !event.repeat) toggle(item);
      });
      return item;
    });

    function setPlace(item, place) {
      item.place = place;
      item.speed = 0;
      item.turn = 0;
      item.resting = place === 'shelf';
      item.node.setAttribute('aria-pressed', String(place === 'tank'));
    }

    function keepInside(item) {
      item.x = clamp(item.x, LEFT + item.kind.width / 2 + 1, RIGHT - item.kind.width / 2 - 1);
    }

    function drop(item) {
      setPlace(item, 'tank');
      item.news = true;
      keepInside(item);
      item.y = Math.min(item.y, FLOOR - item.kind.height / 2);
      if (still) for (let i = 0; i < 6000 && !item.resting; i++) step();
      run();
    }

    function putBack(item) {
      setPlace(item, 'returning');
      if (still) { item.x = item.kind.x; item.y = item.homeY; setPlace(item, 'shelf'); }
      run();
    }

    function toggle(item) {
      if (item.place === 'tank') { putBack(item); return; }
      item.x = item.kind.x;
      item.y = SURFACE - 22;
      drop(item);
    }

    // Weight pulls down, and the water pushes back on the part that is under.
    function sink(item) {
      const kind = item.kind, half = kind.height / 2;
      const under = kind.dipped(clamp((item.y + half - SURFACE) / kind.height, 0, 1));
      const mass = kind.density + under / 2;
      // A thing's own drag applies only while it is right under, so a cork let go
      // deeper comes up faster and leaps higher, but still settles soon.
      const drag = under === 1 && kind.drag ? kind.drag : DRAG;
      const pull = GRAVITY * (kind.density - under) / mass;
      item.speed += (pull - drag * under * item.speed / mass) * STEP;
      item.y += item.speed * STEP;
      item.turn += 9 * STEP;
      const floor = FLOOR - (kind.flat || kind.height) / 2;
      let onFloor = false;
      if (item.y >= floor) { item.y = floor; item.speed = 0; onFloor = true; }
      return onFloor || (Math.abs(item.speed) < .4 && Math.abs(pull) < 2);
    }

    // Slide apart anything that would overlap, so objects never stack.
    function separate(item) {
      let push = 0;
      items.forEach(function (other) {
        if (other === item || other.place !== 'tank') return;
        const gap = (item.kind.width + other.kind.width) / 2 + 3;
        const apart = item.x - other.x;
        const level = Math.abs(item.y - other.y) < (item.kind.height + other.kind.height) / 2;
        if (level && Math.abs(apart) < gap - .1) push += apart > 0 || (apart === 0 && items.indexOf(item) > items.indexOf(other)) ? 1 : -1;
      });
      if (!push) return false;
      const before = item.x;
      item.x += Math.sign(push) * 60 * STEP;
      keepInside(item);
      return item.x !== before;
    }

    function step() {
      items.forEach(function (item) {
        if (item.place === 'returning') {
          const ease = 1 - Math.exp(-12 * STEP);
          item.x += (item.kind.x - item.x) * ease;
          item.y += (item.homeY - item.y) * ease;
          if (Math.hypot(item.kind.x - item.x, item.homeY - item.y) < .3) {
            item.x = item.kind.x; item.y = item.homeY; setPlace(item, 'shelf');
          }
        } else if (item.place === 'tank') {
          const moved = separate(item);
          const settled = sink(item) && !moved;
          // Say it once per drop, as it reaches the water.
          if (item.news && item.y + item.kind.height / 2 > SURFACE) { say(item.kind.result); item.news = false; }
          item.resting = settled;
        }
      });
    }

    function say(text) { if (result.textContent !== text) result.textContent = text; }

    function draw() {
      items.forEach(function (item) {
        item.node.setAttribute('transform', 'translate(' + item.x.toFixed(2) + ' ' + item.y.toFixed(2) + ')');
        if (!item.kind.flat) return;
        // Turning edge over edge, but never poking through the floor.
        const facing = item.place === 'tank' ? Math.min(Math.abs(Math.cos(item.turn)), (FLOOR - item.y) * 2 / item.kind.height) : 1;
        coinFace.setAttribute('transform', 'scale(1 ' + Math.max(item.kind.flat / item.kind.height, facing).toFixed(3) + ')');
      });
    }

    function frame(time) {
      pending = 0;
      if (!root.isConnected) return;
      spare += last ? Math.min((time - last) / 1000, .1) : 0;
      last = time;
      while (spare >= STEP) { step(); spare -= STEP; }
      draw();
      if (items.some(function (item) { return !item.resting && item.place !== 'held'; })) run();
      else { last = 0; spare = 0; }
    }

    function run() { if (!pending) pending = requestAnimationFrame(frame); }

    function scenePoint(event) {
      return new DOMPoint(event.clientX, event.clientY).matrixTransform(scene.getScreenCTM().inverse());
    }

    function grab(event, item) {
      if (drag || !event.isPrimary || event.button !== 0) return;
      const point = scenePoint(event);
      drag = {
        item: item, pointer: event.pointerId, from: item.place, moved: false,
        startX: event.clientX, startY: event.clientY, offsetX: item.x - point.x, offsetY: item.y - point.y
      };
      item.node.setPointerCapture(event.pointerId);
    }

    scene.addEventListener('pointermove', function (event) {
      if (!drag || event.pointerId !== drag.pointer) return;
      const item = drag.item;
      if (!drag.moved) {
        if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 5) return;
        drag.moved = true;
        setPlace(item, 'held');
        // Bring it to the front by moving the others behind it. Moving the held
        // node itself makes the browser end the drag.
        items.forEach(function (other) { if (other !== item) item.node.before(other.node); });
      }
      const point = scenePoint(event);
      item.x = point.x + drag.offsetX;
      item.y = clamp(point.y + drag.offsetY, item.kind.height / 2, FLOOR - item.kind.height / 2);
      keepInside(item);
      draw();
    });

    function release(event) {
      if (!drag || event.pointerId !== drag.pointer) return;
      const held = drag;
      drag = null;
      if (!held.moved) {
        if (event.type === 'pointerup') toggle(held.item);
        return;
      }
      if (event.type === 'pointerup' && held.item.y > SHELF + 6) drop(held.item);
      else putBack(held.item);
    }
    scene.addEventListener('pointerup', release);
    scene.addEventListener('pointercancel', release);
    scene.addEventListener('lostpointercapture', release);

    items.forEach(function (item) { item.node.setAttribute('aria-pressed', 'false'); });
    draw();
  }

  boot(document.getElementById('plugin_float-sink'));
})();
