(function () {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const DEFAULT_WIDTH = 800;
  const DEFAULT_HEIGHT = 220;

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

  function createSvgElement(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    const keys = Object.keys(attrs);
    for (let i = 0; i < keys.length; i += 1) {
      el.setAttribute(keys[i], String(attrs[keys[i]]));
    }
    return el;
  }

  function greyShade(value) {
    const v = clamp(Math.round(value), 40, 235);
    return 'rgb(' + v + ', ' + v + ', ' + v + ')';
  }

  function createFishElement(bodyGrey, tailGrey, opacity) {
    const group = createSvgElement('g', {
      opacity: opacity.toFixed(2)
    });

    const tail = createSvgElement('path', {
      d: 'M -7 0 L -14 -4.2 L -12.2 0 L -14 4.2 Z',
      fill: tailGrey
    });

    const body = createSvgElement('path', {
      d: 'M 10 0 C 6 -4.4, -3 -4.4, -8 0 C -3 4.4, 6 4.4, 10 0 Z',
      fill: bodyGrey
    });

    group.appendChild(tail);
    group.appendChild(body);

    return { group: group, tail: tail };
  }

  function buildSchool(stage, settings) {
    const count = clamp(Number(settings.count) || 130, 12, 220);
    const baseSpeed = clamp(Number(settings.speed) || 1.65, 0.5, 5);
    const baseGrey = clamp(Number(settings.base_grey) || 168, 80, 210);
    const greyJitter = clamp(Number(settings.grey_jitter) || 52, 0, 90);

    const rect = stage.getBoundingClientRect();
    let width = rect.width > 20 ? rect.width : DEFAULT_WIDTH;
    let height = rect.height > 20 ? rect.height : DEFAULT_HEIGHT;
    stage.setAttribute('viewBox', '0 0 ' + Math.round(width) + ' ' + Math.round(height));

    const fishList = [];
    const cx = width * 0.5;
    const cy = height * 0.5;
    const rx = Math.min(Math.max(70, width * 0.24), 165);
    const ry = Math.max(36, height * 0.31);

    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const ringFactor = 0.58 + Math.random() * 0.58;
      const x = cx + Math.cos(angle) * rx * ringFactor;
      const y = cy + Math.sin(angle) * ry * ringFactor;

      const tangentAngle = angle + Math.PI * 0.5;
      const speed = baseSpeed * (0.82 + Math.random() * 0.36);
      const vx = Math.cos(tangentAngle) * speed;
      const vy = Math.sin(tangentAngle) * speed;

      const depth = Math.random();
      const greyOffset = (depth * 2 - 1) * greyJitter;
      const bodyValue = baseGrey + greyOffset;
      const tailValue = bodyValue - 22;
      const opacity = 0.68 + depth * 0.28;
      const scale = 0.44 + depth * 0.24;

      const nodes = createFishElement(greyShade(bodyValue), greyShade(tailValue), opacity);
      stage.appendChild(nodes.group);

      fishList.push({
        x: x,
        y: y,
        vx: vx,
        vy: vy,
        scale: scale,
        ringFactor: ringFactor,
        phase: Math.random() * Math.PI * 2,
        group: nodes.group,
        tail: nodes.tail
      });
    }

    return {
      fishList: fishList,
      baseSpeed: baseSpeed,
      getSize: function () {
        return { width: width, height: height };
      },
      updateSize: function () {
        const nextRect = stage.getBoundingClientRect();
        if (nextRect.width > 20 && nextRect.height > 20) {
          width = nextRect.width;
          height = nextRect.height;
          stage.setAttribute('viewBox', '0 0 ' + Math.round(width) + ' ' + Math.round(height));
        }
      }
    };
  }

  function renderFish(fish) {
    const angleDeg = (Math.atan2(fish.vy, fish.vx) * 180) / Math.PI;
    const wagDeg = Math.sin(fish.phase) * 16;

    fish.group.setAttribute(
      'transform',
      'translate(' +
        fish.x.toFixed(1) +
        ' ' +
        fish.y.toFixed(1) +
        ') rotate(' +
        angleDeg.toFixed(1) +
        ') scale(' +
        fish.scale.toFixed(2) +
        ')'
    );
    fish.tail.setAttribute('transform', 'rotate(' + wagDeg.toFixed(1) + ' -7 0)');
  }

  function stepSchool(school, pointer, dt) {
    const fishList = school.fishList;
    const size = school.getSize();
    const width = size.width;
    const height = size.height;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const rx = Math.min(Math.max(70, width * 0.24), 165);
    const ry = Math.max(36, height * 0.31);

    const maxSpeed = pointer.active ? school.baseSpeed * 1.65 : school.baseSpeed * 1.18;
    const minSpeed = school.baseSpeed * 0.65;
    const neighborRadius = 32;
    const separationRadius = 13;

    for (let i = 0; i < fishList.length; i += 1) {
      const fish = fishList[i];
      let sepX = 0;
      let sepY = 0;
      let alignX = 0;
      let alignY = 0;
      let cohX = 0;
      let cohY = 0;
      let neighborCount = 0;

      for (let j = 0; j < fishList.length; j += 1) {
        if (i === j) {
          continue;
        }
        const other = fishList[j];
        const dx = other.x - fish.x;
        const dy = other.y - fish.y;
        const distSq = dx * dx + dy * dy;

        if (distSq > 0 && distSq < neighborRadius * neighborRadius) {
          const dist = Math.sqrt(distSq);
          neighborCount += 1;
          alignX += other.vx;
          alignY += other.vy;
          cohX += other.x;
          cohY += other.y;

          if (dist < separationRadius) {
            const push = (separationRadius - dist) / separationRadius;
            sepX -= (dx / dist) * push;
            sepY -= (dy / dist) * push;
          }
        }
      }

      let ax = sepX * 0.16;
      let ay = sepY * 0.16;

      if (neighborCount > 0) {
        ax += (alignX / neighborCount - fish.vx) * 0.04;
        ay += (alignY / neighborCount - fish.vy) * 0.04;
        ax += ((cohX / neighborCount - fish.x) * 0.0025);
        ay += ((cohY / neighborCount - fish.y) * 0.0025);
      }

      if (pointer.active) {
        const toPointerX = pointer.x - fish.x;
        const toPointerY = pointer.y - fish.y;
        const pDist = Math.hypot(toPointerX, toPointerY) || 1;
        const chaseStrength = pDist > 26 ? 0.12 : 0.03;
        ax += (toPointerX / pDist) * chaseStrength;
        ay += (toPointerY / pDist) * chaseStrength;
      } else {
        // Default: swim round and round in a compact, multi-layered bait-ball loop.
        const targetRx = rx * fish.ringFactor;
        const targetRy = ry * fish.ringFactor;
        const relX = (fish.x - cx) / targetRx;
        const relY = (fish.y - cy) / targetRy;
        const ellipseDist = Math.hypot(relX, relY) || 1;

        const targetX = cx + (relX / ellipseDist) * targetRx;
        const targetY = cy + (relY / ellipseDist) * targetRy;
        ax += (targetX - fish.x) * 0.0045;
        ay += (targetY - fish.y) * 0.0045;

        const tangX = -relY / ellipseDist;
        const tangY = relX / ellipseDist;
        ax += tangX * 0.075;
        ay += tangY * 0.075;
      }

      // Soft boundary steering so fish stay inside the stage.
      const margin = 22;
      if (fish.x < margin) {
        ax += (margin - fish.x) * 0.012;
      } else if (fish.x > width - margin) {
        ax -= (fish.x - (width - margin)) * 0.012;
      }

      if (fish.y < margin) {
        ay += (margin - fish.y) * 0.012;
      } else if (fish.y > height - margin) {
        ay -= (fish.y - (height - margin)) * 0.012;
      }

      fish.vx += ax * dt;
      fish.vy += ay * dt;

      const speed = Math.hypot(fish.vx, fish.vy) || 0.001;
      const clampedSpeed = clamp(speed, minSpeed, maxSpeed);
      fish.vx = (fish.vx / speed) * clampedSpeed;
      fish.vy = (fish.vy / speed) * clampedSpeed;

      fish.x += fish.vx * dt;
      fish.y += fish.vy * dt;
      fish.phase += (0.14 + clampedSpeed * 0.07) * dt;

      renderFish(fish);
    }
  }

  function boot(root) {
    if (!root || root.dataset.pluginBooted === 'true') {
      return;
    }

    root.dataset.pluginBooted = 'true';

    const stage = root.querySelector('.fish-school-stage');
    if (!stage) {
      return;
    }

    const settings = parseSettings(root);
    const school = buildSchool(stage, settings);

    for (let i = 0; i < school.fishList.length; i += 1) {
      renderFish(school.fishList[i]);
    }

    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      return;
    }

    const pointer = {
      active: false,
      x: 0,
      y: 0
    };

    function updatePointer(event) {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) {
        return;
      }
      const size = school.getSize();
      pointer.x = ((event.clientX - rect.left) / rect.width) * size.width;
      pointer.y = ((event.clientY - rect.top) / rect.height) * size.height;
      pointer.active = true;
    }

    stage.addEventListener('pointerdown', updatePointer);
    stage.addEventListener('pointermove', updatePointer);
    stage.addEventListener('pointerleave', function () {
      pointer.active = false;
    });
    stage.addEventListener('pointercancel', function () {
      pointer.active = false;
    });
    stage.addEventListener('pointerup', function (event) {
      if (event.pointerType === 'touch') {
        pointer.active = false;
      }
    });

    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(function () {
        school.updateSize();
      });
      observer.observe(stage);
    } else {
      window.addEventListener('resize', school.updateSize);
    }

    let lastTime = performance.now();

    function frame(now) {
      const dt = Math.min((now - lastTime) / 16.667, 2.5);
      lastTime = now;

      stepSchool(school, pointer, dt);
      window.requestAnimationFrame(frame);
    }

    window.requestAnimationFrame(frame);
  }

  boot(document.getElementById('plugin_fish_school'));
})();
