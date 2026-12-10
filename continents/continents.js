(function () {
  const DATA_URL = document.currentScript && document.currentScript.src
    ? new URL('countries-110m.json', document.currentScript.src).toString()
    : 'continents/countries-110m.json';

  const MAX_SIZE = 180; // globe width before zooming
  const START = { lng: 10, lat: 20 };
  const MAX_ZOOM_LEVEL = 2;
  const ZOOM_STEP = 1.5;
  const SPIN_SPEED = 5; // degrees per second
  const DRAG_SLOP = 5; // pixels before a press counts as a drag
  const RAD = Math.PI / 180;
  const OCEAN = '#0585BA';
  const OUTLINE = '#333333';
  const HINT = 'Tap a continent to open its page link.';

  const CONTINENTS = [
    { name: 'Africa', href: '/a/africa', color: '#DE7712' },
    { name: 'Asia', href: '/a/asia', color: '#BC2C78' },
    { name: 'Europe', href: '/e/europe', color: '#6A3488' },
    { name: 'North America', href: '/n/north-america', color: '#4CC4BC' },
    { name: 'South America', href: '/s/south-america', color: '#36964A' },
    { name: 'Oceania', href: '/o/oceania', color: '#EDBE2B' },
    { name: 'Antarctica', href: '/a/antarctica', color: 'whitesmoke' }
  ];

  // Country names as the map data spells them. Russia and French Guiana are
  // handled in buildPlaces, and anything not listed here is in Africa.
  const MEMBERS = {
    'Asia': [
      'Afghanistan', 'Armenia', 'Azerbaijan', 'Bangladesh', 'Bhutan', 'Brunei',
      'Cambodia', 'China', 'Georgia', 'India', 'Indonesia', 'Iran', 'Iraq',
      'Israel', 'Japan', 'Jordan', 'Kazakhstan', 'Kuwait', 'Kyrgyzstan', 'Laos',
      'Lebanon', 'Malaysia', 'Mongolia', 'Myanmar', 'Nepal', 'North Korea', 'Oman',
      'Pakistan', 'Palestine', 'Philippines', 'Qatar', 'Saudi Arabia',
      'South Korea', 'Sri Lanka', 'Syria', 'Taiwan', 'Tajikistan', 'Thailand',
      'Timor-Leste', 'Turkey', 'Turkmenistan', 'United Arab Emirates', 'Uzbekistan',
      'Vietnam', 'Yemen'
    ],
    'Europe': [
      'Albania', 'Austria', 'Belarus', 'Belgium', 'Bosnia and Herz.', 'Bulgaria',
      'Croatia', 'Cyprus', 'Czechia', 'Denmark', 'Estonia', 'Finland', 'France',
      'Germany', 'Greece', 'Hungary', 'Iceland', 'Ireland', 'Italy', 'Kosovo',
      'Latvia', 'Lithuania', 'Luxembourg', 'Macedonia', 'Moldova', 'Montenegro',
      'N. Cyprus', 'Netherlands', 'Norway', 'Poland', 'Portugal', 'Romania',
      'Serbia', 'Slovakia', 'Slovenia', 'Spain', 'Sweden', 'Switzerland', 'Ukraine',
      'United Kingdom'
    ],
    'North America': [
      'Bahamas', 'Belize', 'Canada', 'Costa Rica', 'Cuba', 'Dominican Rep.',
      'El Salvador', 'Greenland', 'Guatemala', 'Haiti', 'Honduras', 'Jamaica',
      'Mexico', 'Nicaragua', 'Panama', 'Puerto Rico', 'Trinidad and Tobago',
      'United States of America'
    ],
    'South America': [
      'Argentina', 'Bolivia', 'Brazil', 'Chile', 'Colombia', 'Ecuador',
      'Falkland Is.', 'Guyana', 'Paraguay', 'Peru', 'Suriname', 'Uruguay',
      'Venezuela'
    ],
    'Oceania': [
      'Australia', 'Fiji', 'New Caledonia', 'New Zealand', 'Papua New Guinea',
      'Solomon Is.', 'Vanuatu'
    ],
    'Antarctica': [
      'Antarctica', 'Fr. S. Antarctic Lands'
    ]
  };

  const URALS = 60; // longitude where Russia is divided between Europe and Asia

  function toVector(point) {
    const c = Math.cos(point[1] * RAD);
    return [c * Math.cos(point[0] * RAD), c * Math.sin(point[0] * RAD), Math.sin(point[1] * RAD)];
  }

  // Decodes TopoJSON into [{ name, polygons }], each polygon a list of lng/lat rings
  function readShapes(topology) {
    const scale = topology.transform.scale;
    const translate = topology.transform.translate;
    const arcs = topology.arcs.map(function (arc) {
      let x = 0;
      let y = 0;
      return arc.map(function (step) {
        x += step[0];
        y += step[1];
        return [x * scale[0] + translate[0], y * scale[1] + translate[1]];
      });
    });

    function readRing(indexes) {
      const points = [];
      indexes.forEach(function (index) {
        const arc = index < 0 ? arcs[~index].slice().reverse() : arcs[index];
        // Neighbouring arcs share an end point
        points.push.apply(points, points.length ? arc.slice(1) : arc);
      });
      return points;
    }

    return topology.objects.countries.geometries.map(function (geometry) {
      const polygons = geometry.type === 'Polygon' ? [geometry.arcs] : geometry.arcs;
      return {
        name: geometry.properties.name,
        polygons: polygons.map(function (polygon) {
          return polygon.map(readRing);
        })
      };
    });
  }

  // The map data draws French Guiana as part of France
  function isFrenchGuiana(shapeName, polygon) {
    return shapeName === 'France' && polygon[0][0][0] < -50;
  }

  // Keeps the part of a ring on one side of a line of longitude
  function clipRing(ring, edge, keepWest) {
    const result = [];
    ring.forEach(function (point, i) {
      const next = ring[(i + 1) % ring.length];
      const inside = (point[0] < edge) === keepWest;
      const nextInside = (next[0] < edge) === keepWest;
      if (inside) {
        result.push(point);
      }
      if (inside !== nextInside) {
        const t = (edge - point[0]) / (next[0] - point[0]);
        result.push([edge, point[1] + (next[1] - point[1]) * t]);
      }
    });
    return result;
  }

  function buildPlaces(shapes) {
    const byName = {};
    const places = CONTINENTS.map(function (item) {
      const place = { name: item.name, href: item.href, color: item.color, rings: [] };
      byName[item.name] = place;
      return place;
    });

    function add(continent, ring) {
      if (ring.length > 2) {
        byName[continent].rings.push(ring.map(toVector));
      }
    }

    function addRussia(polygon) {
      // Carry on past 180 degrees, so the far east stays on the east side
      const ring = polygon[0].map(function (point) {
        return [point[0] < 0 ? point[0] + 360 : point[0], point[1]];
      });
      const isMainland = ring.length > 200;
      if (isMainland) {
        add('Europe', clipRing(ring, URALS, true));
        add('Asia', clipRing(ring, URALS, false));
        polygon.slice(1).forEach(function (hole) {
          add(hole[0][0] < URALS ? 'Europe' : 'Asia', hole);
        });
      } else {
        add(ring[0][0] < URALS + 10 ? 'Europe' : 'Asia', ring);
      }
    }

    shapes.forEach(function (shape) {
      const home = Object.keys(MEMBERS).find(function (continent) {
        return MEMBERS[continent].indexOf(shape.name) !== -1;
      }) || 'Africa';

      shape.polygons.forEach(function (polygon) {
        if (shape.name === 'Russia') {
          addRussia(polygon);
          return;
        }
        const continent = isFrenchGuiana(shape.name, polygon) ? 'South America' : home;
        polygon.forEach(function (ring) {
          add(continent, ring);
        });
      });
    });
    return places;
  }

  function boot(root) {
    if (!root || root.dataset.pluginBooted === 'true') {
      return;
    }

    root.dataset.pluginBooted = 'true';

    const canvas = root.querySelector('#continents-canvas');
    const wrap = root.querySelector('.continents-globe-wrap');
    const hint = root.querySelector('.continents-hint');
    const tooltip = root.querySelector('#continents-tooltip');
    const tooltipTitle = root.querySelector('.continents-tooltip-title');
    const tooltipLink = root.querySelector('.continents-tooltip-link');
    const zoomOutBtn = root.querySelector('#continents-zoom-out');
    const zoomInBtn = root.querySelector('#continents-zoom-in');
    const resetBtn = root.querySelector('#continents-reset');

    if (!canvas || !wrap || !hint || !tooltip || !tooltipTitle || !tooltipLink) {
      return;
    }

    if (!zoomOutBtn || !zoomInBtn || !resetBtn) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    let places = [];
    let size = MAX_SIZE;
    let radius = size / 2 - 2;
    let dpr = 1;
    let lng = START.lng;
    let lat = START.lat;
    let zoomLevel = 0;
    let zoom = 1;
    let active = null; // the place its label is showing for
    let hovered = null;
    let anchor = { x: 0, y: 0 };
    let drag = null;
    let mouse = null; // where the mouse is resting on the globe
    let keyboardMode = false;
    let needsDraw = true;
    let lastTime = null;

    // Beside the chosen spot, so the label does not cover the place itself
    function placeTooltip() {
      if (window.matchMedia('(max-width: 640px)').matches) {
        tooltip.style.left = '';
        tooltip.style.top = '';
        return;
      }

      const gap = 16;
      const x = canvas.offsetLeft + anchor.x;
      const fitsRight = x + gap + tooltip.offsetWidth <= wrap.clientWidth;
      const left = fitsRight ? x + gap : x - gap - tooltip.offsetWidth;
      const top = canvas.offsetTop + anchor.y - tooltip.offsetHeight / 2;
      tooltip.style.left = Math.max(0, left) + 'px';
      tooltip.style.top = Math.max(0, Math.min(wrap.clientHeight - tooltip.offsetHeight, top)) + 'px';
    }

    function setActive(place, x, y) {
      active = place;
      needsDraw = true;
      if (!place) {
        tooltip.hidden = true;
        return;
      }

      anchor = { x: x, y: y };
      tooltipTitle.textContent = place.name;
      // Places without a dictionary page just show their name
      tooltipLink.parentElement.hidden = !place.href;
      if (place.href) {
        tooltipLink.href = place.href;
        tooltipLink.setAttribute('aria-label', 'Learn more about ' + place.name);
      } else {
        tooltipLink.removeAttribute('href');
      }
      tooltip.hidden = false;
      placeTooltip();
    }

    function setHovered(place) {
      if (place !== hovered) {
        hovered = place;
        needsDraw = true;
      }
      canvas.style.cursor = place ? 'pointer' : '';
    }

    function project(v, view) {
      const forward = v[0] * view.cosLng + v[1] * view.sinLng;
      return {
        x: v[1] * view.cosLng - v[0] * view.sinLng,
        y: view.cosLat * v[2] - view.sinLat * forward,
        depth: view.sinLat * v[2] + view.cosLat * forward
      };
    }

    function buildPath(place, view) {
      const path = new Path2D();
      let visible = false;

      place.rings.forEach(function (ring) {
        const points = [];
        let ringVisible = false;

        ring.forEach(function (v) {
          const p = project(v, view);
          let stretch = radius;
          if (p.depth >= 0) {
            ringVisible = true;
          } else {
            // Beyond the horizon: slide the point out to the edge of the globe
            stretch = radius / (Math.hypot(p.x, p.y) || 1);
          }
          points.push(size / 2 + p.x * stretch, size / 2 - p.y * stretch);
        });

        if (!ringVisible) {
          return;
        }
        visible = true;
        path.moveTo(points[0], points[1]);
        for (let i = 2; i < points.length; i += 2) {
          path.lineTo(points[i], points[i + 1]);
        }
        path.closePath();
      });

      return visible ? path : null;
    }

    function draw() {
      const view = {
        cosLng: Math.cos(lng * RAD),
        sinLng: Math.sin(lng * RAD),
        cosLat: Math.cos(lat * RAD),
        sinLat: Math.sin(lat * RAD)
      };

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      ctx.save();
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, radius, 0, Math.PI * 2);
      ctx.fillStyle = OCEAN;
      ctx.fill();
      ctx.clip();
      ctx.lineJoin = 'round';

      places.forEach(function (place) {
        place.path = buildPath(place, view);
        if (place.path) {
          ctx.fillStyle = place.color;
          ctx.strokeStyle = place.color;
          ctx.lineWidth = 0.8;
          // Strokes hide the seams between countries
          ctx.fill(place.path, 'evenodd');
          ctx.stroke(place.path);
        }
      });

      [hovered, active].forEach(function (place) {
        if (place && place.path) {
          // Outline first, then refill, so inner borders stay hidden
          ctx.strokeStyle = OUTLINE;
          ctx.lineWidth = 4;
          ctx.stroke(place.path);
          ctx.fillStyle = place.color;
          ctx.fill(place.path, 'evenodd');
          ctx.strokeStyle = place.color;
          ctx.lineWidth = 0.8;
          ctx.stroke(place.path);
        }
      });

      if (keyboardMode) {
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, 6, 0, Math.PI * 2);
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
      needsDraw = false;
    }

    function placeAt(x, y) {
      if (Math.hypot(x - size / 2, y - size / 2) > radius) {
        return null;
      }
      // Last drawn is on top
      for (let i = places.length - 1; i >= 0; i -= 1) {
        if (places[i].path && ctx.isPointInPath(places[i].path, x * dpr, y * dpr, 'evenodd')) {
          return places[i];
        }
      }
      return null;
    }

    // Looks just around the pointer too, so small places can be picked
    function pick(x, y, reach) {
      if (needsDraw) {
        draw();
      }
      let found = placeAt(x, y);
      for (let r = 2; !found && r <= reach; r += 2) {
        for (let a = 0; !found && a < 8; a += 1) {
          found = placeAt(x + Math.cos(a * Math.PI / 4) * r, y + Math.sin(a * Math.PI / 4) * r);
        }
      }
      return found;
    }

    function pointerPosition(event) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (event.clientX - rect.left) * size / rect.width,
        y: (event.clientY - rect.top) * size / rect.height
      };
    }

    function pickAtPointer(event) {
      const point = pointerPosition(event);
      return pick(point.x, point.y, event.pointerType === 'mouse' ? 4 : 8);
    }

    function turn(byLng, byLat) {
      lng = ((lng + byLng + 540) % 360 + 360) % 360 - 180;
      lat = Math.max(-90, Math.min(90, lat + byLat));
      needsDraw = true;
    }

    function setZoom(level) {
      zoomLevel = Math.max(0, Math.min(MAX_ZOOM_LEVEL, level));
      zoom = Math.pow(ZOOM_STEP, zoomLevel);
      zoomOutBtn.disabled = zoomLevel === 0;
      zoomInBtn.disabled = zoomLevel === MAX_ZOOM_LEVEL;
      zoomOutBtn.classList.toggle('grey', zoomOutBtn.disabled);
      zoomInBtn.classList.toggle('grey', zoomInBtn.disabled);
      resize();
    }

    function resize() {
      const available = wrap.clientWidth || MAX_SIZE;
      const globeSize = Math.min(available, MAX_SIZE * zoom);
      radius = globeSize / 2 - 2;
      // The canvas grows with the globe, up to the width of the page
      size = Math.ceil(globeSize);
      canvas.style.width = size + 'px';
      canvas.style.height = size + 'px';
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
      draw();
      if (active) {
        placeTooltip();
      }
    }

    function loop(now) {
      const dt = lastTime === null ? 0 : Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
      lastTime = now;
      if (!drag && !reducedMotion.matches) {
        // Slower when zoomed in, so places drift past at the same gentle pace
        // West to east, like the real one
        turn(-SPIN_SPEED / zoom * dt, 0);
      }
      if (needsDraw) {
        draw();
        if (mouse && !drag) {
          // The globe moves under a resting mouse
          setHovered(pick(mouse.x, mouse.y, 4));
        }
      }
      requestAnimationFrame(loop);
    }

    function addListeners() {
      canvas.addEventListener('pointerdown', function (event) {
        if (drag || event.button !== 0) {
          return;
        }
        keyboardMode = false;
        needsDraw = true;
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
        canvas.setPointerCapture(event.pointerId);
      });

      canvas.addEventListener('pointermove', function (event) {
        if (drag && event.pointerId === drag.id) {
          const dx = event.clientX - drag.x;
          const dy = event.clientY - drag.y;
          if (!drag.moved && Math.hypot(dx, dy) < DRAG_SLOP) {
            return;
          }
          if (!drag.moved) {
            drag.moved = true;
            setActive(null);
            setHovered(null);
            canvas.style.cursor = 'grabbing';
          }
          const degrees = 1 / (radius * RAD);
          turn(-dx * degrees, dy * degrees);
          drag.x = event.clientX;
          drag.y = event.clientY;
        } else if (!drag && event.pointerType === 'mouse') {
          mouse = pointerPosition(event);
          keyboardMode = false;
          setHovered(pickAtPointer(event));
        }
      });

      canvas.addEventListener('pointerup', function (event) {
        if (!drag || event.pointerId !== drag.id) {
          return;
        }
        const moved = drag.moved;
        drag = null;
        canvas.style.cursor = '';
        if (moved) {
          return;
        }

        const point = pointerPosition(event);
        setActive(pickAtPointer(event), point.x, point.y);
      });

      canvas.addEventListener('pointercancel', function (event) {
        if (drag && event.pointerId === drag.id) {
          drag = null;
          canvas.style.cursor = '';
        }
      });

      canvas.addEventListener('pointerleave', function (event) {
        if (event.pointerType === 'mouse') {
          mouse = null;
          setHovered(null);
        }
      });

      root.addEventListener('click', function (event) {
        if (event.target !== canvas && !tooltip.contains(event.target)) {
          setActive(null);
        }
      });

      document.addEventListener('click', function (event) {
        if (!root.contains(event.target)) {
          setActive(null);
        }
      });

      canvas.addEventListener('keydown', function (event) {
        if (event.ctrlKey || event.altKey || event.metaKey) {
          return;
        }

        const step = 10 / zoom;
        const key = event.key;
        if (key === 'Enter' || key === ' ') {
          event.preventDefault();
          if (event.repeat) {
            return;
          }
          if (keyboardMode && active) {
            if (active.href) {
              tooltipLink.click();
            }
            return;
          }
        } else if (key === 'ArrowLeft') {
          turn(-step, 0);
        } else if (key === 'ArrowRight') {
          turn(step, 0);
        } else if (key === 'ArrowUp') {
          turn(0, step);
        } else if (key === 'ArrowDown') {
          turn(0, -step);
        } else if (key === '+' || key === '=') {
          setZoom(zoomLevel + 1);
        } else if (key === '-') {
          setZoom(zoomLevel - 1);
        } else {
          return;
        }
        event.preventDefault();
        keyboardMode = true;
        needsDraw = true;
        setActive(pick(size / 2, size / 2, 4), size / 2, size / 2);
      });

      canvas.addEventListener('blur', function () {
        if (keyboardMode) {
          // The label stays open so its link can be tabbed to
          keyboardMode = false;
          needsDraw = true;
        }
      });

      zoomInBtn.addEventListener('click', function () {
        setZoom(zoomLevel + 1);
      });
      zoomOutBtn.addEventListener('click', function () {
        setZoom(zoomLevel - 1);
      });
      resetBtn.addEventListener('click', function () {
        lng = START.lng;
        lat = START.lat;
        setZoom(0);
      });
    }

    setZoom(0);
    new ResizeObserver(resize).observe(wrap);

    fetch(DATA_URL)
      .then(function (response) {
        if (!response.ok) {
          throw new Error('Map load failed');
        }
        return response.json();
      })
      .then(function (topology) {
        places = buildPlaces(readShapes(topology));
        addListeners();
        hint.textContent = HINT;
        needsDraw = true;
        requestAnimationFrame(loop);
      })
      .catch(function () {
        hint.textContent = 'The map could not be loaded';
        hint.classList.add('magentatext');
      });
  }

  boot(document.getElementById('plugin_continents'));
})();
