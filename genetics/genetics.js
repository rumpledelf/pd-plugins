(function () {
  const DEFAULT_WIDTH = 640;
  const DEFAULT_HEIGHT = 180;
  const START_POP = 8;
  const MAX_POP = 12;
  const WIN_MIN_POP = 6;
  const COLOR_RANK = { B: 0, P: 1, O: 2 };

  const PALETTE = {
    blue: '#0585BA',
    purple: '#64317B',
    orange: '#D97A00',
    heart: '#B7287E',
    ink: '#333333',
    egg: 'whitesmoke',
    eggStroke: '#999999'
  };

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function randomItem(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function sortColor(pair) {
    return COLOR_RANK[pair[0]] <= COLOR_RANK[pair[1]] ? [pair[0], pair[1]] : [pair[1], pair[0]];
  }

  function sortPair(pair, dom) {
    return pair[0] === dom ? [pair[0], pair[1]] : [pair[1], pair[0]];
  }

  function makeGenotype(c, s, h, e) {
    return {
      c: sortColor(c),
      s: sortPair(s, 'S'),
      h: sortPair(h, 'H'),
      e: sortPair(e, 'E')
    };
  }

  function randomGenotype() {
    const colorAlleles = ['B', 'P', 'O'];
    return makeGenotype(
      [randomItem(colorAlleles), randomItem(colorAlleles)],
      [Math.random() < 0.5 ? 'S' : 's', Math.random() < 0.5 ? 'S' : 's'],
      [Math.random() < 0.5 ? 'H' : 'h', Math.random() < 0.5 ? 'H' : 'h'],
      [Math.random() < 0.5 ? 'E' : 'e', Math.random() < 0.5 ? 'E' : 'e']
    );
  }

  function breedGenotype(g1, g2) {
    return makeGenotype(
      [randomItem(g1.c), randomItem(g2.c)],
      [randomItem(g1.s), randomItem(g2.s)],
      [randomItem(g1.h), randomItem(g2.h)],
      [randomItem(g1.e), randomItem(g2.e)]
    );
  }

  function getPhenotype(g) {
    let color = 'orange';
    if (g.c[0] === 'B' || g.c[1] === 'B') {
      color = 'blue';
    } else if (g.c[0] === 'P' || g.c[1] === 'P') {
      color = 'purple';
    }

    return {
      color: color,
      striped: g.s[0] === 's' && g.s[1] === 's',
      horned: g.h[0] === 'h' && g.h[1] === 'h',
      googly: g.e[0] === 'e' && g.e[1] === 'e'
    };
  }

  function phenotypeKey(p) {
    return p.color + '|' + (p.striped ? '1' : '0') + '|' + (p.horned ? '1' : '0') + '|' + (p.googly ? '1' : '0');
  }

  function describePhenotype(p) {
    const parts = [p.color];
    if (p.striped) {
      parts.push('striped');
    }
    if (p.horned) {
      parts.push('horned');
    }
    if (p.googly) {
      parts.push('googly-eyed');
    }
    return parts.join(' ');
  }

  function formatGenotype(g) {
    return g.c.join('') + ' ' + g.s.join('') + ' ' + g.h.join('') + ' ' + g.e.join('');
  }

  function createBug(genotype, x, y, isBaby) {
    const phenotype = getPhenotype(genotype);
    return {
      id: Math.random().toString(36).slice(2),
      genotype: genotype,
      phenotype: phenotype,
      key: phenotypeKey(phenotype),
      x: x,
      y: y,
      angle: rand(0, Math.PI * 2),
      speed: rand(22, 34),
      turnTimer: rand(0.6, 2.2),
      pauseTimer: 0,
      legPhase: rand(0, Math.PI * 2),
      age: isBaby ? 0 : rand(6, 18),
      maxAge: rand(42, 62),
      matureAge: 5.5,
      mateCooldown: isBaby ? 6 : rand(2, 5.5),
      matingTimer: 0,
      matePartner: null,
      spawnPop: 0.35
    };
  }

  function createEgg(genotype, x, y) {
    return {
      genotype: genotype,
      x: x,
      y: y,
      timer: rand(2.2, 3.2),
      wobble: rand(0, Math.PI * 2)
    };
  }

  function drawBeetle(ctx, bug, showGenes, arenaWidth, arenaHeight) {
    const p = bug.phenotype;
    const growth = bug.age < bug.matureAge ? 0.58 + 0.42 * (bug.age / bug.matureAge) : 1;
    const popScale = bug.spawnPop > 0 ? 1 + Math.sin((bug.spawnPop / 0.35) * Math.PI) * 0.25 : 1;
    const scale = growth * popScale;
    const fade = bug.age > bug.maxAge - 2 ? Math.max(0, (bug.maxAge - bug.age) / 2) : 1;

    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(bug.x, bug.y);
    ctx.rotate(bug.angle);
    ctx.scale(scale, scale);

    const wiggle = Math.sin(bug.legPhase) * 2.5;
    const fill = PALETTE[p.color];

    // 6 scuttling legs (facing +X)
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.lineCap = 'square';

    const legX = [-6, 0, 6];
    for (let i = 0; i < 3; i += 1) {
      const swing = (i % 2 === 0 ? 1 : -1) * wiggle;
      // Left leg
      ctx.beginPath();
      ctx.moveTo(legX[i], -6);
      ctx.lineTo(legX[i] + swing, -14);
      ctx.stroke();
      // Right leg
      ctx.beginPath();
      ctx.moveTo(legX[i], 6);
      ctx.lineTo(legX[i] - swing, 14);
      ctx.stroke();
    }

    // Antennae or giant stag horns
    if (p.horned) {
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(15, -3);
      ctx.quadraticCurveTo(24, -10, 26, -3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(15, 3);
      ctx.quadraticCurveTo(24, 10, 26, 3);
      ctx.stroke();
    } else {
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(15, -2.5);
      ctx.lineTo(20, -6);
      ctx.moveTo(15, 2.5);
      ctx.lineTo(20, 6);
      ctx.stroke();
    }

    // Head
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.arc(13, 0, 5.2, 0, Math.PI * 2);
    ctx.fill();

    // Shell / Elytra
    ctx.fillStyle = fill;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-2, 0, 12.5, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stripes (recessive ss) clipped inside shell
    if (p.striped) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(-2, 0, 11.6, 8.6, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = 'white';
      ctx.fillRect(-10, -10, 3.2, 20);
      ctx.fillRect(-3, -10, 3.2, 20);
      ctx.fillRect(4, -10, 3.2, 20);
      ctx.restore();
    }

    // Shell outline + center wing seam
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-2, 0, 12.5, 9.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(10, 0);
    ctx.stroke();

    // Eyes (normal vs giant googly eyes)
    if (p.googly) {
      const pupilOffset = Math.sin(bug.legPhase * 0.5) * 0.8;
      // Left eye
      ctx.fillStyle = 'white';
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(14.5, -5.2, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PALETTE.ink;
      ctx.beginPath();
      ctx.arc(15.6 + pupilOffset, -5.2, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Right eye
      ctx.fillStyle = 'white';
      ctx.beginPath();
      ctx.arc(14.5, 5.2, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PALETTE.ink;
      ctx.beginPath();
      ctx.arc(15.6 + pupilOffset, 5.2, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'white';
      ctx.beginPath();
      ctx.arc(14.5, -2.5, 1.2, 0, Math.PI * 2);
      ctx.arc(14.5, 2.5, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Optional compact genotype label underneath
    if (showGenes) {
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.ink;
      const label = formatGenotype(bug.genotype);
      const inset = ctx.measureText(label).width / 2 + 2;
      ctx.fillText(
        label,
        Math.max(inset, Math.min(arenaWidth - inset, bug.x)),
        Math.min(arenaHeight - 3, bug.y + 21)
      );
      ctx.restore();
    }
  }

  function drawEgg(ctx, egg) {
    const wiggle = Math.sin(egg.wobble) * 0.25;
    ctx.save();
    ctx.translate(egg.x, egg.y);
    ctx.rotate(wiggle);
    ctx.fillStyle = PALETTE.egg;
    ctx.strokeStyle = PALETTE.eggStroke;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawHeart(ctx, x, y, progress) {
    const pop = progress < 0.2 ? 0.5 + (progress / 0.2) * 0.7 : 1.2 - ((progress - 0.2) / 0.8) * 0.2;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - progress * progress);
    ctx.translate(x, y - progress * 22);
    ctx.scale(pop, pop);
    ctx.fillStyle = PALETTE.heart;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.bezierCurveTo(-15, 0, -14, -12, -6, -12);
    ctx.bezierCurveTo(-2, -12, 0, -8, 0, -6);
    ctx.bezierCurveTo(0, -8, 2, -12, 6, -12);
    ctx.bezierCurveTo(14, -12, 15, 0, 0, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function boot(root) {
    if (!root || root.dataset.pluginBooted === 'true') {
      return;
    }

    root.dataset.pluginBooted = 'true';

    const canvas = root.querySelector('#genetics-canvas');
    const matchEl = root.querySelector('#genetics-match');
    const statusEl = root.querySelector('#genetics-status');
    const selectionEl = root.querySelector('#genetics-selection');
    const addBtn = root.querySelector('#genetics-add');
    const resetBtn = root.querySelector('#genetics-reset');
    const showGenesCheckbox = root.querySelector('#genetics-show-genes');

    if (!canvas || !matchEl || !statusEl || !addBtn || !resetBtn || !showGenesCheckbox) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    let arenaWidth = DEFAULT_WIDTH;
    let arenaHeight = DEFAULT_HEIGHT;
    let bugs = [];
    let eggs = [];
    let effects = [];
    let showGenes = false;
    let selectedBug = null;
    let selectionIndex = 0;
    let lastTime = performance.now();
    let statusTimer = 0;

    function resizeCanvas() {
      const oldWidth = arenaWidth;
      const oldHeight = arenaHeight;
      arenaWidth = Math.max(260, Math.min(DEFAULT_WIDTH, canvas.clientWidth || DEFAULT_WIDTH));
      arenaHeight = Math.min(DEFAULT_HEIGHT, canvas.clientHeight || DEFAULT_HEIGHT);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(arenaWidth * dpr);
      canvas.height = Math.round(arenaHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Keep the colony spread out when the arena changes size
      bugs.concat(eggs).forEach(function (item) {
        item.x = Math.max(14, Math.min(arenaWidth - 14, item.x * arenaWidth / oldWidth));
        item.y = Math.max(14, Math.min(arenaHeight - 14, item.y * arenaHeight / oldHeight));
      });
      render();
    }

    function totalPop() {
      return bugs.length + eggs.length;
    }

    // Only touch the DOM on change, so the live region is not re-announced
    function setText(el, text) {
      if (el && el.textContent !== text) {
        el.textContent = text;
      }
    }

    function setStatus(text, className) {
      setText(statusEl, text);
      if (statusEl.className !== className) {
        statusEl.className = className;
      }
    }

    function updateHud() {
      const count = bugs.length;
      const canAdd = totalPop() < MAX_POP;
      addBtn.disabled = !canAdd;
      if (canAdd) {
        addBtn.classList.remove('grey');
      } else {
        addBtn.classList.add('grey');
      }

      if (count === 0) {
        matchEl.hidden = false;
        setText(matchEl, 'Bugs: 0');
        if (eggs.length > 0) {
          setStatus('Waiting for eggs to hatch', 'bluetext');
        } else {
          setStatus('All gone! Click "Add"', 'magentatext');
        }
        return;
      }

      const counts = {};
      let bestCount = 0;
      let bestPhenotype = null;

      for (let i = 0; i < count; i += 1) {
        const key = bugs[i].key;
        counts[key] = (counts[key] || 0) + 1;
        if (counts[key] > bestCount) {
          bestCount = counts[key];
          bestPhenotype = bugs[i].phenotype;
        }
      }

      const hasWon = bestCount === count && count >= WIN_MIN_POP;
      setText(matchEl, 'Same: ' + bestCount + '/' + count);
      matchEl.hidden = hasWon;

      if (hasWon) {
        setStatus('Matching colony! All ' + count + ' are ' + describePhenotype(bestPhenotype), 'greentext');
      } else if (count < 2 && eggs.length === 0) {
        setStatus('Too few to breed. Add more!', 'orangetext');
      } else if (bestCount === count && count < WIN_MIN_POP) {
        setStatus('Matching! Let them grow to ' + WIN_MIN_POP + ' bugs', 'bluetext');
      } else {
        setStatus('Remove beetles until all match', '');
      }
    }

    function spawnStarterColony() {
      bugs = [];
      eggs = [];
      effects = [];

      // Ensure a lively mix of visible traits and hidden recessives at start
      const starters = [
        makeGenotype(['B', 'O'], ['S', 's'], ['H', 'h'], ['E', 'e']),
        makeGenotype(['P', 'O'], ['s', 's'], ['H', 'h'], ['E', 'e']),
        makeGenotype(['O', 'O'], ['S', 's'], ['h', 'h'], ['E', 'e']),
        makeGenotype(['B', 'P'], ['S', 's'], ['H', 'h'], ['e', 'e'])
      ];

      for (let i = 0; i < START_POP; i += 1) {
        const g = i < starters.length ? starters[i] : randomGenotype();
        bugs.push(createBug(g, rand(36, arenaWidth - 36), rand(35, arenaHeight - 35), false));
      }

      updateHud();
    }

    function addRandomBug() {
      if (totalPop() >= MAX_POP) {
        return;
      }
      bugs.push(createBug(randomGenotype(), rand(36, arenaWidth - 36), rand(35, arenaHeight - 35), false));
      updateHud();
    }

    function removeBug(index) {
      const removed = bugs.splice(index, 1)[0];
      if (removed.matePartner) {
        removed.matePartner.matePartner = null;
        removed.matePartner.matingTimer = 0;
      }
      effects.push({
        type: 'puff',
        x: removed.x,
        y: removed.y,
        t: 0,
        duration: 0.3
      });
      updateHud();
      return removed;
    }

    function moveSelection(direction) {
      if (bugs.length === 0) {
        return;
      }

      const current = bugs.indexOf(selectedBug);
      let next = direction > 0 ? selectionIndex : selectionIndex - 1;
      if (current !== -1) {
        next = current + direction;
      }
      selectionIndex = (next + bugs.length) % bugs.length;
      selectedBug = bugs[selectionIndex];
      setText(selectionEl, describePhenotype(selectedBug.phenotype) + ' beetle, ' + (selectionIndex + 1) + ' of ' + bugs.length);
    }

    function removeSelected() {
      const index = bugs.indexOf(selectedBug);
      if (index === -1) {
        // Nothing chosen, or the chosen beetle died: pick one instead
        moveSelection(1);
        return;
      }

      const removed = removeBug(index);
      selectedBug = null;
      selectionIndex = index;
      setText(selectionEl, 'Removed ' + describePhenotype(removed.phenotype) + ' beetle');
    }

    function step(dt) {
      const margin = 24;

      // Update eggs
      for (let i = eggs.length - 1; i >= 0; i -= 1) {
        const egg = eggs[i];
        egg.timer -= dt;
        egg.wobble += dt * 10;
        if (egg.timer <= 0) {
          eggs.splice(i, 1);
          bugs.push(createBug(egg.genotype, egg.x, egg.y, true));
        }
      }

      // Update effects (hearts & remove puffs)
      for (let i = effects.length - 1; i >= 0; i -= 1) {
        effects[i].t += dt;
        if (effects[i].t >= effects[i].duration) {
          effects.splice(i, 1);
        }
      }

      // Update bugs
      for (let i = bugs.length - 1; i >= 0; i -= 1) {
        const b = bugs[i];
        b.age += dt;
        if (b.spawnPop > 0) {
          b.spawnPop = Math.max(0, b.spawnPop - dt);
        }
        if (b.mateCooldown > 0) {
          b.mateCooldown -= dt;
        }

        if (b.age >= b.maxAge) {
          if (b.matePartner) {
            b.matePartner.matePartner = null;
            b.matePartner.matingTimer = 0;
          }
          bugs.splice(i, 1);
          continue;
        }

        if (b.matingTimer > 0) {
          b.matingTimer -= dt;
          b.legPhase += dt * 18;
          if (b.matingTimer <= 0 && b.matePartner) {
            const partner = b.matePartner;
            b.matePartner = null;
            partner.matePartner = null;
            partner.matingTimer = 0;

            if (totalPop() < MAX_POP) {
              const clutchSize = totalPop() <= MAX_POP - 2 && bugs.length < 8 ? 2 : 1;
              const mx = (b.x + partner.x) / 2;
              const my = (b.y + partner.y) / 2;
              for (let k = 0; k < clutchSize; k += 1) {
                eggs.push(createEgg(
                  breedGenotype(b.genotype, partner.genotype),
                  Math.max(margin, Math.min(arenaWidth - margin, mx + rand(-10, 10))),
                  Math.max(margin, Math.min(arenaHeight - margin, my + rand(-10, 10)))
                ));
              }
            }
          }
          continue;
        }

        if (b.pauseTimer > 0) {
          b.pauseTimer -= dt;
          continue;
        }

        b.turnTimer -= dt;
        if (b.turnTimer <= 0) {
          if (Math.random() < 0.2) {
            b.pauseTimer = rand(0.3, 0.8);
          }
          b.angle += rand(-1.3, 1.3);
          b.turnTimer = rand(0.7, 2.2);
        }

        // Gentle steering back inside bounds
        if (b.x < margin) {
          b.angle = rand(-0.6, 0.6);
        } else if (b.x > arenaWidth - margin) {
          b.angle = Math.PI + rand(-0.6, 0.6);
        }
        if (b.y < margin) {
          b.angle = Math.PI / 2 + rand(-0.6, 0.6);
        } else if (b.y > arenaHeight - margin) {
          b.angle = -Math.PI / 2 + rand(-0.6, 0.6);
        }

        const speedFactor = b.age < b.matureAge ? 0.85 : 1;
        b.x += Math.cos(b.angle) * b.speed * speedFactor * dt;
        b.y += Math.sin(b.angle) * b.speed * speedFactor * dt;
        b.x = Math.max(14, Math.min(arenaWidth - 14, b.x));
        b.y = Math.max(14, Math.min(arenaHeight - 14, b.y));
        b.legPhase += dt * 16;
      }

      // Check for autonomous breeding encounters
      if (totalPop() < MAX_POP) {
        const lowPopBoost = bugs.length < 6 ? 5 : 8.5;
        for (let i = 0; i < bugs.length; i += 1) {
          const a = bugs[i];
          if (a.age < a.matureAge || a.mateCooldown > 0 || a.matingTimer > 0) {
            continue;
          }
          for (let j = i + 1; j < bugs.length; j += 1) {
            const b = bugs[j];
            if (b.age < b.matureAge || b.mateCooldown > 0 || b.matingTimer > 0) {
              continue;
            }
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            if (dx * dx + dy * dy < 28 * 28) {
              a.matingTimer = 0.85;
              b.matingTimer = 0.85;
              a.matePartner = b;
              b.matePartner = a;
              a.mateCooldown = rand(lowPopBoost, lowPopBoost + 4);
              b.mateCooldown = rand(lowPopBoost, lowPopBoost + 4);
              a.angle = Math.atan2(dy, dx);
              b.angle = Math.atan2(-dy, -dx);
              effects.push({
                type: 'heart',
                x: (a.x + b.x) / 2,
                y: (a.y + b.y) / 2 - 12,
                t: 0,
                duration: 1.15
              });
              break;
            }
          }
        }
      }

      statusTimer += dt;
      if (statusTimer >= 0.35) {
        statusTimer = 0;
        updateHud();
      }
    }

    function render() {
      ctx.clearRect(0, 0, arenaWidth, arenaHeight);

      for (let i = 0; i < eggs.length; i += 1) {
        drawEgg(ctx, eggs[i]);
      }

      for (let i = 0; i < bugs.length; i += 1) {
        drawBeetle(ctx, bugs[i], showGenes, arenaWidth, arenaHeight);
      }

      if (document.activeElement === canvas && bugs.indexOf(selectedBug) !== -1) {
        ctx.save();
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(selectedBug.x, selectedBug.y, 25, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (let i = 0; i < effects.length; i += 1) {
        const fx = effects[i];
        const progress = fx.t / fx.duration;
        if (fx.type === 'heart') {
          drawHeart(ctx, fx.x, fx.y, progress);
        } else if (fx.type === 'puff') {
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - progress);
          ctx.strokeStyle = PALETTE.ink;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, 6 + progress * 14, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    function loop(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      step(dt);
      render();
      requestAnimationFrame(loop);
    }

    canvas.addEventListener('click', function (event) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = arenaWidth / rect.width;
      const scaleY = arenaHeight / rect.height;
      const mx = (event.clientX - rect.left) * scaleX;
      const my = (event.clientY - rect.top) * scaleY;

      let closestIndex = -1;
      let closestDistSq = 28 * 28;

      for (let i = 0; i < bugs.length; i += 1) {
        const dx = bugs[i].x - mx;
        const dy = bugs[i].y - my;
        const distSq = dx * dx + dy * dy;
        if (distSq < closestDistSq) {
          closestDistSq = distSq;
          closestIndex = i;
        }
      }

      if (closestIndex !== -1) {
        selectedBug = null;
        removeBug(closestIndex);
      }
    });

    canvas.addEventListener('keydown', function (event) {
      if (event.ctrlKey || event.altKey || event.metaKey) {
        return;
      }

      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        moveSelection(1);
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        moveSelection(-1);
      } else if (event.key === 'Enter' || event.key === ' ') {
        if (!event.repeat) {
          removeSelected();
        }
      } else {
        return;
      }
      event.preventDefault();
    });

    addBtn.addEventListener('click', addRandomBug);
    resetBtn.addEventListener('click', spawnStarterColony);
    showGenesCheckbox.addEventListener('change', function () {
      showGenes = showGenesCheckbox.checked;
    });

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
    spawnStarterColony();
    // Catches the stylesheet loading late and container-only size changes
    new ResizeObserver(resizeCanvas).observe(canvas);
    requestAnimationFrame(loop);
  }

  boot(document.getElementById('plugin_genetics'));
})();
