(function () {
  const GREEN = getComputedStyle(document.documentElement).getPropertyValue('--green').trim(); // canvas can't use var()
  const SIZE = 196;
  const CX = SIZE / 2;
  const CY = SIZE / 2;
  const DISH_RADIUS = 92;
  const INNER_LIMIT = DISH_RADIUS - 7;
  const MAX_CELLS = 400;
  const MAX_DISCS = 6;
  const MUTATION_CHANCE = 0.035;

  const STRAIN_COLORS = [
    GREEN, // green
    '#0585BA', // blue
    '#D97A00', // orange
    '#64317B'  // purple
  ];

  const RESISTANT_COLOR = '#B7287E'; // magenta
  const INK = '#333333';
  const RIM_OUTER = '#999999';
  const RIM_INNER = 'gainsboro';

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function createCell(x, y, color, resistant) {
    return {
      x: x,
      y: y,
      angle: rand(0, Math.PI * 2),
      color: resistant ? RESISTANT_COLOR : color,
      resistant: Boolean(resistant),
      growth: rand(0.25, 0.75),
      divideRate: rand(0.34, 0.5),
      health: 1,
      wigglePhase: rand(0, Math.PI * 2)
    };
  }

  function createDisc(x, y) {
    return {
      x: x,
      y: y,
      radius: 40,
      age: 0,
      maxAge: 18
    };
  }

  function drawDish(ctx) {
    // Outer petri dish rim
    ctx.strokeStyle = RIM_OUTER;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(CX, CY, DISH_RADIUS, 0, Math.PI * 2);
    ctx.stroke();

    // Inner glass bevel line
    ctx.strokeStyle = RIM_INNER;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(CX, CY, DISH_RADIUS - 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawDisc(ctx, disc) {
    const fade = disc.age > disc.maxAge - 3 ? Math.max(0, (disc.maxAge - disc.age) / 3) : 1;
    const pop = Math.min(1, disc.age / 0.25);

    ctx.save();
    ctx.globalAlpha = fade;

    // Pale blue zone of inhibition (clipped to dish)
    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, DISH_RADIUS - 3, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = 'rgba(5, 133, 186, 0.14)';
    ctx.beginPath();
    ctx.arc(disc.x, disc.y, disc.radius * pop, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#0585BA';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(disc.x, disc.y, disc.radius * pop, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Filter-paper antibiotic disc
    ctx.fillStyle = 'white';
    ctx.strokeStyle = '#0585BA';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(disc.x, disc.y, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Small cross mark on disc
    ctx.beginPath();
    ctx.moveTo(disc.x - 2.5, disc.y);
    ctx.lineTo(disc.x + 2.5, disc.y);
    ctx.moveTo(disc.x, disc.y - 2.5);
    ctx.lineTo(disc.x, disc.y + 2.5);
    ctx.stroke();

    ctx.restore();
  }

  function drawCell(ctx, cell) {
    const halfLen = 2.2 + cell.growth * 2.2;
    const rad = 2.4;
    const scale = Math.max(0.2, cell.health);

    ctx.save();
    ctx.globalAlpha = Math.max(0.15, cell.health);
    ctx.translate(cell.x, cell.y);
    ctx.rotate(cell.angle + Math.sin(cell.wigglePhase) * 0.12);
    ctx.scale(scale, scale);

    // Capsule / rod shape
    ctx.beginPath();
    ctx.arc(-halfLen, 0, rad, Math.PI / 2, (Math.PI * 3) / 2);
    ctx.lineTo(halfLen, -rad);
    ctx.arc(halfLen, 0, rad, -Math.PI / 2, Math.PI / 2);
    ctx.closePath();

    ctx.fillStyle = cell.color;
    ctx.fill();

    if (cell.resistant) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    ctx.restore();
  }

  function boot(root) {
    if (!root || root.dataset.pluginBooted === 'true') {
      return;
    }

    root.dataset.pluginBooted = 'true';

    const canvas = root.querySelector('#bacteria-canvas');
    const statsEl = root.querySelector('#bacteria-stats');
    const resistantEl = root.querySelector('#bacteria-resistant');
    const hintEl = root.querySelector('#bacteria-hint');
    const addStrainBtn = root.querySelector('#bacteria-add-strain');
    const resetBtn = root.querySelector('#bacteria-reset');

    if (!canvas || !statsEl || !resistantEl || !hintEl || !addStrainBtn || !resetBtn) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(SIZE * dpr);
    canvas.height = Math.round(SIZE * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let cells = [];
    let discs = [];
    let pops = [];
    let strainIndex = 0;
    let lastTime = performance.now();
    let hudTimer = 0;

    function clampToDish(obj) {
      const dx = obj.x - CX;
      const dy = obj.y - CY;
      const dist = Math.hypot(dx, dy);
      if (dist > INNER_LIMIT) {
        const scale = INNER_LIMIT / dist;
        obj.x = CX + dx * scale;
        obj.y = CY + dy * scale;
      }
    }

    function seedCluster(x, y, color, count) {
      for (let i = 0; i < count; i += 1) {
        if (cells.length >= MAX_CELLS) {
          break;
        }
        const cell = createCell(x + rand(-8, 8), y + rand(-8, 8), color, false);
        clampToDish(cell);
        cells.push(cell);
      }
    }

    function updateHud() {
      let resistantCount = 0;
      for (let i = 0; i < cells.length; i += 1) {
        if (cells[i].resistant) {
          resistantCount += 1;
        }
      }

      const isFull = cells.length >= MAX_CELLS;
      statsEl.textContent = isFull ? 'Dish full' : 'Cells: ' + cells.length;
      resistantEl.textContent = resistantCount > 0 ? 'Resistant: ' + resistantCount : '';

      addStrainBtn.disabled = isFull;
      if (isFull) {
        addStrainBtn.classList.add('grey');
      } else {
        addStrainBtn.classList.remove('grey');
      }

      if (cells.length === 0) {
        hintEl.textContent = 'Dish cleared! Click "Add strain" or Reset';
      } else {
        hintEl.textContent = 'Click the dish to drop antibiotic';
      }
    }

    function addRandomStrain() {
      if (cells.length >= MAX_CELLS) {
        return;
      }

      const color = STRAIN_COLORS[strainIndex % STRAIN_COLORS.length];
      strainIndex += 1;

      // Try a few random spots inside the dish, preferring one outside antibiotic zones
      let spotX = CX;
      let spotY = CY;
      for (let attempt = 0; attempt < 15; attempt += 1) {
        const angle = rand(0, Math.PI * 2);
        const radius = Math.sqrt(Math.random()) * (INNER_LIMIT - 12);
        const x = CX + Math.cos(angle) * radius;
        const y = CY + Math.sin(angle) * radius;
        spotX = x;
        spotY = y;

        const inDisc = discs.some(function (disc) {
          const dx = x - disc.x;
          const dy = y - disc.y;
          return dx * dx + dy * dy <= disc.radius * disc.radius;
        });

        if (!inDisc) {
          break;
        }
      }

      seedCluster(spotX, spotY, color, 6);
      updateHud();
    }

    function resetDish() {
      cells = [];
      discs = [];
      pops = [];
      strainIndex = 2;
      seedCluster(CX - 34, CY - 12, STRAIN_COLORS[0], 7);
      seedCluster(CX + 34, CY + 14, STRAIN_COLORS[1], 7);
      updateHud();
    }

    function step(dt) {
      // Update antibiotic discs
      for (let i = discs.length - 1; i >= 0; i -= 1) {
        discs[i].age += dt;
        if (discs[i].age >= discs[i].maxAge) {
          discs.splice(i, 1);
        }
      }

      // Update lysis pop effects
      for (let i = pops.length - 1; i >= 0; i -= 1) {
        pops[i].t += dt;
        if (pops[i].t >= pops[i].duration) {
          pops.splice(i, 1);
        }
      }

      // Pairwise gentle repulsion + local crowding count
      const neighbors = new Array(cells.length).fill(0);
      const minSep = 8.2;
      const crowdDistSq = 15 * 15;

      for (let i = 0; i < cells.length; i += 1) {
        const a = cells[i];
        for (let j = i + 1; j < cells.length; j += 1) {
          const b = cells[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const distSq = dx * dx + dy * dy;

          if (distSq < crowdDistSq) {
            neighbors[i] += 1;
            neighbors[j] += 1;
          }

          if (distSq < minSep * minSep && distSq > 0.001) {
            const dist = Math.sqrt(distSq);
            const push = (minSep - dist) * 0.42;
            const nx = dx / dist;
            const ny = dy / dist;
            a.x -= nx * push;
            a.y -= ny * push;
            b.x += nx * push;
            b.y += ny * push;
          }
        }
      }

      const newborns = [];

      for (let i = cells.length - 1; i >= 0; i -= 1) {
        const c = cells[i];
        c.wigglePhase += dt * 7;

        // Subtle Brownian jiggle
        c.x += rand(-6, 6) * dt;
        c.y += rand(-6, 6) * dt;
        clampToDish(c);

        // Check antibiotic exposure
        let exposed = false;
        for (let d = 0; d < discs.length; d += 1) {
          const disc = discs[d];
          const dx = c.x - disc.x;
          const dy = c.y - disc.y;
          if (dx * dx + dy * dy <= disc.radius * disc.radius) {
            exposed = true;
            break;
          }
        }

        if (exposed && !c.resistant) {
          c.health -= dt * 1.4;
          if (c.health <= 0) {
            pops.push({ x: c.x, y: c.y, color: c.color, t: 0, duration: 0.25 });
            cells.splice(i, 1);
            continue;
          }
        } else {
          c.health = Math.min(1, c.health + dt * 0.6);

          // Grow and divide when not overcrowded
          if (neighbors[i] < 6 && cells.length + newborns.length < MAX_CELLS) {
            const rate = exposed && c.resistant ? c.divideRate * 0.7 : c.divideRate;
            c.growth += rate * dt;
            if (c.growth >= 1) {
              c.growth = 0.15;
              const offset = 4.5;
              const nx = Math.cos(c.angle) * offset;
              const ny = Math.sin(c.angle) * offset;
              const mutated = !c.resistant && Math.random() < MUTATION_CHANCE;
              const child = createCell(c.x + nx, c.y + ny, c.color, c.resistant || mutated);
              child.angle = c.angle + rand(-0.6, 0.6);
              c.x -= nx * 0.5;
              c.y -= ny * 0.5;
              clampToDish(c);
              clampToDish(child);
              newborns.push(child);
            }
          }
        }
      }

      for (let i = 0; i < newborns.length; i += 1) {
        if (cells.length < MAX_CELLS) {
          cells.push(newborns[i]);
        }
      }

      hudTimer += dt;
      if (hudTimer >= 0.3) {
        hudTimer = 0;
        updateHud();
      }
    }

    function render() {
      ctx.clearRect(0, 0, SIZE, SIZE);
      drawDish(ctx);

      for (let i = 0; i < cells.length; i += 1) {
        drawCell(ctx, cells[i]);
      }

      for (let i = 0; i < discs.length; i += 1) {
        drawDisc(ctx, discs[i]);
      }

      for (let i = 0; i < pops.length; i += 1) {
        const p = pops[i];
        const prog = p.t / p.duration;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - prog);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2 + prog * 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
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
      const x = ((event.clientX - rect.left) / rect.width) * SIZE;
      const y = ((event.clientY - rect.top) / rect.height) * SIZE;

      // Ignore clicks outside the circular petri dish
      if (Math.hypot(x - CX, y - CY) > DISH_RADIUS - 4) {
        return;
      }

      if (discs.length >= MAX_DISCS) {
        discs.shift();
      }
      discs.push(createDisc(x, y));

      updateHud();
    });

    addStrainBtn.addEventListener('click', addRandomStrain);
    resetBtn.addEventListener('click', resetDish);

    resetDish();
    requestAnimationFrame(loop);
  }

  boot(document.getElementById('plugin_bacteria'));
})();
