(function () {
  const DATA_URL = document.currentScript && document.currentScript.src
    ? new URL('countries-110m.json', document.currentScript.src).toString()
    : 'countries/countries-110m.json';

  const MAX_SIZE = 400; // globe width before zooming
  const START = { lng: 10, lat: 20 };
  const MAX_ZOOM_LEVEL = 5;
  const ZOOM_STEP = 1.5;
  const ZOOM_EASE = 8; // higher is quicker
  const SPIN_SPEED = 5; // degrees per second
  const DRAG_SLOP = 5; // pixels before a press counts as a drag
  const RAD = Math.PI / 180;
  const OCEAN = '#0585BA';
  const OUTLINE = '#333333';
  const HINT = 'Tap a country to open its page link.';

  const COUNTRIES = [
    { name: 'Afghanistan', href: '/a/afghanistan', color: '#BF589B' },
    { name: 'Albania', href: '/a/albania', color: '#461083' },
    { name: 'Algeria', href: '/a/algeria', color: '#C4530D' },
    { name: 'Angola', href: '/a/angola', color: '#FD9465' },
    { name: 'Antarctica', href: '/a/antarctica', color: 'whitesmoke' },
    { name: 'Argentina', href: '/a/argentina', color: '#66C554' },
    { name: 'Armenia', href: '/a/armenia', color: '#D66FB1' },
    { name: 'Australia', href: '/a/australia', color: '#EDBE2B' },
    { name: 'Austria', href: '/a/austria', color: '#64117A' },
    { name: 'Azerbaijan', href: '/a/azerbaijan', color: '#7F0061' },
    { name: 'Bahamas', href: '/b/bahamas', color: '#90E4D1' },
    { name: 'Bangladesh', href: '/b/bangladesh', color: '#FA5496' },
    { name: 'Belarus', href: '/b/belarus', color: '#A372B4' },
    { name: 'Belgium', href: '/b/belgium', color: '#653CAB' },
    { name: 'Belize', href: '/b/belize', color: '#3FBDA6' },
    { name: 'Benin', href: '/b/benin', color: '#BE5926' },
    { name: 'Bhutan', href: '/b/bhutan', color: '#DB70B6' },
    { name: 'Bolivia', href: '/b/bolivia', color: '#429E62' },
    { map: 'Bosnia and Herz.', name: 'Bosnia and Herzegovina', href: '/b/bosnia-herzegovina', color: '#4F205D' },
    { name: 'Botswana', href: '/b/botswana', color: '#F36F2D' },
    { name: 'Brazil', href: '/b/brazil', color: '#01682A' },
    { name: 'Brunei', href: '/b/brunei', color: '#7D0F5C' },
    { name: 'Bulgaria', href: '/b/bulgaria', color: '#55006D' },
    { name: 'Burkina Faso', href: '/b/burkina-faso', color: '#FD7936' },
    { name: 'Burundi', href: '/b/burundi', color: '#FF9664' },
    { name: 'Cambodia', href: '/c/cambodia', color: '#7B185E' },
    { name: 'Cameroon', href: '/c/cameroon', color: '#FE7C3D' },
    { name: 'Canada', href: '/c/canada', color: '#90E4D2' },
    { map: 'Central African Rep.', name: 'Central African Republic', href: '/c/central-african-republic', color: '#C55311' },
    { name: 'Chad', href: '/c/chad/country', color: '#F9A631' },
    { name: 'Chile', href: '/c/chile', color: '#276605' },
    { name: 'China', href: '/c/china', color: '#870045' },
    { name: 'Colombia', href: '/c/colombia', color: '#34955B' },
    { name: 'Costa Rica', href: '/c/costa-rica', color: '#41CACD' },
    { name: 'Côte d\'Ivoire', href: '/c/cote-d-ivoire', color: '#CF8514' },
    { name: 'Croatia', href: '/c/croatia', color: '#A572B6' },
    { name: 'Cuba', href: '/c/cuba', color: '#4DA496' },
    { name: 'Cyprus', href: '/c/cyprus', color: '#441181' },
    { name: 'Czechia', href: '/c/czech', color: '#7D56C7' },
    { name: 'Denmark', href: '/d/denmark', color: '#50208F' },
    { name: 'Djibouti', href: '/d/djibouti', color: '#C5520B' },
    { map: 'Dominican Rep.', name: 'Dominican Republic', href: '/d/dominican-republic', color: '#8DE4D2' },
    { map: 'Dem. Rep. Congo', name: 'DR Congo', href: '/c/congo/kinshasa', color: '#BD6D00' },
    { name: 'Ecuador', href: '/e/ecuador', color: '#236700' },
    { name: 'Egypt', href: '/e/egypt', color: '#B76100' },
    { name: 'El Salvador', href: '/e/el-salvador', color: '#0DADB0' },
    { map: 'Eq. Guinea', name: 'Equatorial Guinea', href: '/e/equatorial-guinea', color: '#C75107' },
    { name: 'Eritrea', href: '/e/eritrea', color: '#C07600' },
    { name: 'Estonia', href: '/e/estonia', color: '#8159CA' },
    { map: 'eSwatini', name: 'Eswatini', href: '/e/eswatini', color: '#C65100' },
    { name: 'Ethiopia', href: '/e/ethiopia', color: '#FF9763' },
    { map: 'Falkland Is.', name: 'Falkland Islands', href: '', color: '#22661A' },
    { name: 'Fiji', href: '/f/fiji', color: '#E2AC45' },
    { name: 'Finland', href: '/f/finland', color: '#A272B5' },
    { name: 'France', href: '/f/france', color: '#451082' },
    { name: 'French Guiana', href: '', color: '#65C450' },
    { map: 'Fr. S. Antarctic Lands', name: 'French Southern Territories', href: '', color: 'whitesmoke' },
    { name: 'Gabon', href: '/g/gabon', color: '#FEA202' },
    { name: 'Gambia', href: '/g/gambia', color: '#C85000' },
    { name: 'Georgia', href: '/g/georgia/country', color: '#DA337B' },
    { name: 'Germany', href: '/g/germany', color: '#855495' },
    { name: 'Ghana', href: '/g/ghana', color: '#D95804' },
    { name: 'Greece', href: '/g/greece', color: '#604991' },
    { name: 'Greenland', href: '/g/greenland', color: '#00A89F' },
    { name: 'Guatemala', href: '/g/guatemala', color: '#6FC9CB' },
    { name: 'Guinea', href: '/g/guinea', color: '#B85F07' },
    { name: 'Guinea-Bissau', href: '/g/guinea-bissau', color: '#FCA521' },
    { name: 'Guyana', href: '/g/guyana', color: '#188700' },
    { name: 'Haiti', href: '/h/haiti', color: '#34C0C3' },
    { name: 'Honduras', href: '/h/honduras', color: '#71E9D2' },
    { name: 'Hungary', href: '/h/hungary', color: '#6A42B0' },
    { name: 'Iceland', href: '/i/iceland', color: '#54006F' },
    { name: 'India', href: '/i/india', color: '#9E0077' },
    { name: 'Indonesia', href: '/i/indonesia', color: '#B95396' },
    { name: 'Iran', href: '/i/iran', color: '#B1015D' },
    { name: 'Iraq', href: '/i/iraq', color: '#B04D8F' },
    { name: 'Ireland', href: '/i/ireland', color: '#813398' },
    { name: 'Israel', href: '/i/israel', color: '#CF2473' },
    { name: 'Italy', href: '/i/italy', color: '#B161C8' },
    { name: 'Jamaica', href: '/j/jamaica', color: '#90E4D2' },
    { name: 'Japan', href: '/j/japan', color: '#AD005A' },
    { name: 'Jordan', href: '/j/jordan', color: '#90006C' },
    { name: 'Kazakhstan', href: '/k/kazakhstan', color: '#BA248F' },
    { name: 'Kenya', href: '/k/kenya', color: '#C85000' },
    { name: 'Kosovo', href: '/k/kosovo', color: '#813398' },
    { name: 'Kuwait', href: '/k/kuwait', color: '#7F0061' },
    { name: 'Kyrgyzstan', href: '/k/kyrgyzstan', color: '#DC6FB3' },
    { name: 'Laos', href: '/l/laos', color: '#E76C99' },
    { name: 'Latvia', href: '/l/latvia', color: '#56006D' },
    { name: 'Lebanon', href: '/l/lebanon', color: '#9D2F5C' },
    { name: 'Lesotho', href: '/l/lesotho', color: '#C37B00' },
    { name: 'Liberia', href: '/l/liberia', color: '#FFA200' },
    { name: 'Libya', href: '/l/libya', color: '#D98F22' },
    { name: 'Lithuania', href: '/l/lithuania', color: '#825192' },
    { name: 'Luxembourg', href: '/l/luxembourg/country', color: '#643672' },
    { name: 'Madagascar', href: '/m/madagascar', color: '#CF8615' },
    { name: 'Malawi', href: '/m/malawi', color: '#C94F00' },
    { name: 'Malaysia', href: '/m/malaysia', color: '#F9559B' },
    { name: 'Mali', href: '/m/mali', color: '#FF9862' },
    { name: 'Mauritania', href: '/m/mauritania', color: '#C47C00' },
    { name: 'Mexico', href: '/m/mexico', color: '#87E1E3' },
    { name: 'Moldova', href: '/m/moldova', color: '#9548AC' },
    { name: 'Mongolia', href: '/m/mongolia', color: '#E56D97' },
    { name: 'Montenegro', href: '/m/montenegro', color: '#8C599D' },
    { name: 'Morocco', href: '/m/morocco', color: '#F5712E' },
    { name: 'Mozambique', href: '/m/mozambique', color: '#FD9363' },
    { name: 'Myanmar', href: '/m/myanmar', color: '#C7349D' },
    { name: 'Namibia', href: '/n/namibia', color: '#BC5A28' },
    { name: 'Nepal', href: '/n/nepal', color: '#BF4D78' },
    { name: 'Netherlands', href: '/n/netherlands', color: '#B062CA' },
    { name: 'New Caledonia', href: '', color: '#E6C008' },
    { name: 'New Zealand', href: '/n/new-zealand', color: '#FFC24D' },
    { name: 'Nicaragua', href: '/n/nicaragua', color: '#50A493' },
    { name: 'Niger', href: '/n/niger', color: '#C17205' },
    { name: 'Nigeria', href: '/n/nigeria', color: '#D48B1E' },
    { name: 'North Korea', href: '/k/korea/north', color: '#C9206F' },
    { map: 'Macedonia', name: 'North Macedonia', href: '/m/macedonia', color: '#815ACA' },
    { map: 'N. Cyprus', name: 'Northern Cyprus', href: '', color: '#8662D1' },
    { name: 'Norway', href: '/n/norway', color: '#4B1F5D' },
    { name: 'Oman', href: '/o/oman', color: '#BD4C76' },
    { name: 'Pakistan', href: '/p/pakistan', color: '#F9549B' },
    { name: 'Palestine', href: '/p/palestine', color: '#DB71B0' },
    { name: 'Panama', href: '/p/panama', color: '#8DE4D3' },
    { name: 'Papua New Guinea', href: '/p/papua-new-guinea', color: '#FDDD3D' },
    { name: 'Paraguay', href: '/p/paraguay', color: '#158400' },
    { name: 'Peru', href: '/p/peru', color: '#66C555' },
    { name: 'Philippines', href: '/p/philippines', color: '#B60062' },
    { name: 'Poland', href: '/p/poland', color: '#4C1D5C' },
    { name: 'Portugal', href: '/p/portugal', color: '#9470DD' },
    { name: 'Puerto Rico', href: '', color: '#50A493' },
    { name: 'Qatar', href: '/q/qatar', color: '#AF2088' },
    { map: 'Congo', name: 'Republic of the Congo', href: '/c/congo/brazzaville', color: '#D38918' },
    { name: 'Romania', href: '/r/romania', color: '#946EE1' },
    { name: 'Russia', href: '/r/russia', color: '#5E35A3' },
    { name: 'Rwanda', href: '/r/rwanda', color: '#D48B23' },
    { name: 'Saudi Arabia', href: '/s/saudi-arabia', color: '#E24EB1' },
    { name: 'Senegal', href: '/s/senegal', color: '#FC7835' },
    { name: 'Serbia', href: '/s/serbia', color: '#562B99' },
    { name: 'Sierra Leone', href: '/s/sierra-leone', color: '#E7661E' },
    { name: 'Slovakia', href: '/s/slovakia', color: '#6B3C7B' },
    { name: 'Slovenia', href: '/s/slovenia', color: '#420E7F' },
    { map: 'Solomon Is.', name: 'Solomon Islands', href: '/s/solomon-islands', color: '#DBA842' },
    { name: 'Somalia', href: '/s/somalia', color: '#DD901E' },
    { name: 'Somaliland', href: '', color: '#ED6A24' },
    { name: 'South Africa', href: '/s/south-africa', color: '#FDA416' },
    { name: 'South Korea', href: '/k/korea/south', color: '#DB71B0' },
    { map: 'S. Sudan', name: 'South Sudan', href: '/s/south-sudan', color: '#D88D1F' },
    { name: 'Spain', href: '/s/spain', color: '#744584' },
    { name: 'Sri Lanka', href: '/s/sri-lanka', color: '#E56C97' },
    { name: 'Sudan', href: '/s/sudan', color: '#F5722F' },
    { name: 'Suriname', href: '/s/suriname', color: '#40A065' },
    { name: 'Sweden', href: '/s/sweden', color: '#693A78' },
    { name: 'Switzerland', href: '/s/switzerland', color: '#4A1D5D' },
    { name: 'Syria', href: '/s/syria', color: '#F75897' },
    { name: 'Taiwan', href: '/t/taiwan', color: '#DA71B6' },
    { name: 'Tajikistan', href: '/t/tajikistan', color: '#A83864' },
    { name: 'Tanzania', href: '/t/tanzania', color: '#EE6C1E' },
    { name: 'Thailand', href: '/t/thailand', color: '#B1035D' },
    { name: 'Timor-Leste', href: '/t/timor-leste', color: '#820D48' },
    { name: 'Togo', href: '/t/togo', color: '#FDA309' },
    { name: 'Trinidad and Tobago', href: '/t/trinidad', color: '#00ABAA' },
    { name: 'Tunisia', href: '/t/tunisia', color: '#FF9F58' },
    { name: 'Turkey', href: '/t/turkey/country', color: '#841247' },
    { name: 'Turkmenistan', href: '/t/turkmenistan', color: '#F75295' },
    { name: 'Uganda', href: '/u/uganda', color: '#FEA316' },
    { name: 'Ukraine', href: '/u/ukraine', color: '#430D81' },
    { name: 'United Arab Emirates', href: '/u/united-arab-emirates', color: '#7A165E' },
    { name: 'United Kingdom', href: '/u/united-kingdom', color: '#9179C2' },
    { name: 'United States of America', href: '/u/united-states-of-america', color: '#2FBDC0' },
    { name: 'Uruguay', href: '/u/uruguay', color: '#399D62' },
    { name: 'Uzbekistan', href: '/u/uzbekistan', color: '#830164' },
    { name: 'Vanuatu', href: '/v/vanuatu', color: '#F8CA4E' },
    { name: 'Venezuela', href: '/v/venezuela', color: '#6EC450' },
    { name: 'Vietnam', href: '/v/vietnam', color: '#B94873' },
    { map: 'W. Sahara', name: 'Western Sahara', href: '', color: '#FCA41D' },
    { name: 'Yemen', href: '/y/yemen', color: '#7E0A60' },
    { name: 'Zambia', href: '/z/zambia', color: '#FFA30C' },
    { name: 'Zimbabwe', href: '/z/zimbabwe', color: '#C87F09' }
  ];

  // Too small for the map data, so these are drawn as dots
  const DOTS = [
    { name: 'Andorra', lng: 1.5, lat: 42.5, href: '/a/andorra', color: '#815BCD' },
    { name: 'Antigua and Barbuda', lng: -61.8, lat: 17.1, href: '/a/antigua-barbuda', color: '#57D7DB' },
    { name: 'Bahrain', lng: 50.5, lat: 26, href: '/b/bahrain', color: '#E36D97' },
    { name: 'Barbados', lng: -59.5, lat: 13.2, href: '/b/barbados', color: '#2FBCBD' },
    { name: 'Cabo Verde', lng: -23.6, lat: 15.1, href: '/c/cape-verde', color: '#BD6606' },
    { name: 'Comoros', lng: 43.3, lat: -11.7, href: '/c/comoros', color: '#BE5925' },
    { name: 'Dominica', lng: -61.4, lat: 15.4, href: '/d/dominica', color: '#8DE4D2' },
    { name: 'Grenada', lng: -61.7, lat: 12.1, href: '/g/grenada', color: '#62E5E9' },
    { name: 'Kiribati', lng: 173, lat: 1.4, href: '/k/kiribati', color: '#EDC547' },
    { name: 'Liechtenstein', lng: 9.5, lat: 47.2, href: '/l/liechtenstein', color: '#936EE0' },
    { name: 'Macau', lng: 113.5, lat: 22.2, href: '/m/macau', color: '#ED5BBB' },
    { name: 'Maldives', lng: 73.5, lat: 4.2, href: '/m/maldives', color: '#F25A97' },
    { name: 'Malta', lng: 14.4, lat: 35.9, href: '/m/malta', color: '#41137B' },
    { name: 'Marshall Islands', lng: 171.2, lat: 7.1, href: '/m/marshall-islands', color: '#F5CD46' },
    { name: 'Mauritius', lng: 57.6, lat: -20.3, href: '/m/mauritius', color: '#F9994C' },
    { name: 'Micronesia', lng: 158.2, lat: 6.9, href: '/m/micronesia', color: '#E8C124' },
    { name: 'Monaco', lng: 7.4, lat: 43.7, href: '/m/monaco/country', color: '#6036A4' },
    { name: 'Nauru', lng: 166.9, lat: -0.5, href: '/n/nauru', color: '#E6B815' },
    { name: 'Palau', lng: 134.5, lat: 7.5, href: '/p/palau', color: '#CFB11B' },
    { name: 'Saint Kitts and Nevis', lng: -62.7, lat: 17.3, href: '/s/saint-kitts', color: '#2DBBBE' },
    { name: 'Saint Lucia', lng: -61, lat: 13.9, href: '/s/saint-lucia', color: '#50A492' },
    { name: 'Saint Vincent and the Grenadines', lng: -61.2, lat: 13.2, href: '/s/saint-vincent', color: '#75C9B7' },
    { name: 'Samoa', lng: -172.1, lat: -13.8, href: '/s/samoa', color: '#EABC52' },
    { name: 'San Marino', lng: 12.4, lat: 43.9, href: '/s/san-marino/country', color: '#6B3C7A' },
    { name: 'Seychelles', lng: 55.5, lat: -4.7, href: '/s/seychelles', color: '#C36614' },
    { name: 'Singapore', lng: 103.8, lat: 1.35, href: '/s/singapore/country', color: '#7A175D' },
    { name: 'Tonga', lng: -175.2, lat: -21.2, href: '/t/tonga', color: '#EFC455' },
    { name: 'Tuvalu', lng: 179.2, lat: -8.5, href: '/t/tuvalu', color: '#F7CA56' },
    { name: 'Vatican City', lng: 12.45, lat: 41.9, href: '/v/vatican', color: '#7C54C5' }
  ];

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

  function buildPlaces(shapes) {
    const byMapName = {};
    const places = COUNTRIES.map(function (item) {
      const place = { name: item.name, href: item.href, color: item.color, rings: [] };
      byMapName[item.map || item.name] = place;
      return place;
    });

    shapes.forEach(function (shape) {
      shape.polygons.forEach(function (polygon) {
        const place = byMapName[isFrenchGuiana(shape.name, polygon) ? 'French Guiana' : shape.name];
        if (place) {
          polygon.forEach(function (ring) {
            place.rings.push(ring.map(toVector));
          });
        }
      });
    });

    return places.concat(DOTS.map(function (item) {
      return { name: item.name, href: item.href, color: item.color, dot: toVector([item.lng, item.lat]) };
    }));
  }

  function boot(root) {
    if (!root || root.dataset.pluginBooted === 'true') {
      return;
    }

    root.dataset.pluginBooted = 'true';

    const canvas = root.querySelector('#countries-canvas');
    const wrap = root.querySelector('.countries-globe-wrap');
    const hint = root.querySelector('.countries-hint');
    const tooltip = root.querySelector('#countries-tooltip');
    const tooltipTitle = root.querySelector('.countries-tooltip-title');
    const tooltipLink = root.querySelector('.countries-tooltip-link');
    const zoomOutBtn = root.querySelector('#countries-zoom-out');
    const zoomInBtn = root.querySelector('#countries-zoom-in');
    const resetBtn = root.querySelector('#countries-reset');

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
    let zoom = 1; // eases towards the chosen zoom level
    let flat = 0; // 0 is a round globe, 1 is peeled flat to fill the square
    let edge = radius; // distance from the middle to the horizon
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
      const x = v[1] * view.cosLng - v[0] * view.sinLng;
      const y = view.cosLat * v[2] - view.sinLat * forward;
      const depth = view.sinLat * v[2] + view.cosLat * forward;
      // Beyond the horizon: slide the point out to the edge of the globe.
      // Otherwise blend from a globe to a flat (Lambert equal-area) map.
      const stretch = depth < 0
        ? edge / (Math.hypot(x, y) || 1)
        : radius * (1 + flat * (Math.sqrt(2 / (1 + depth)) - 1));
      return { x: size / 2 + x * stretch, y: size / 2 - y * stretch, depth: depth };
    }

    function buildPath(place, view) {
      const path = new Path2D();
      let visible = false;

      place.rings.forEach(function (ring) {
        const points = [];
        let ringVisible = false;

        ring.forEach(function (v) {
          const p = project(v, view);
          if (p.depth >= 0) {
            ringVisible = true;
          }
          points.push(p.x, p.y);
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

    function buildDot(place, view) {
      const p = project(place.dot, view);
      if (p.depth <= 0) {
        return null;
      }
      const path = new Path2D();
      path.arc(
        p.x,
        p.y,
        Math.min(1, size / MAX_SIZE) * 2.5 * Math.sqrt(zoom),
        0,
        Math.PI * 2
      );
      return path;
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
      ctx.arc(size / 2, size / 2, edge, 0, Math.PI * 2);
      ctx.fillStyle = OCEAN;
      ctx.fill();
      ctx.clip();
      ctx.lineJoin = 'round';

      places.forEach(function (place) {
        place.path = place.dot ? buildDot(place, view) : buildPath(place, view);
        if (place.path) {
          ctx.fillStyle = place.color;
          ctx.strokeStyle = 'white';
          ctx.lineWidth = 0.7;
          ctx.fill(place.path, 'evenodd');
          ctx.stroke(place.path);
        }
      });

      [hovered, active].forEach(function (place) {
        if (place && place.path) {
          // Outline only, as filling would cover any dots inside
          ctx.strokeStyle = OUTLINE;
          ctx.lineWidth = 2;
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
      if (Math.hypot(x - size / 2, y - size / 2) > edge) {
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
      zoomOutBtn.disabled = zoomLevel === 0;
      zoomInBtn.disabled = zoomLevel === MAX_ZOOM_LEVEL;
      zoomOutBtn.classList.toggle('grey', zoomOutBtn.disabled);
      zoomInBtn.classList.toggle('grey', zoomInBtn.disabled);
    }

    function easeZoom(dt) {
      const available = wrap.clientWidth || MAX_SIZE;
      const toZoom = Math.pow(ZOOM_STEP, zoomLevel);
      // Peel flat once the globe is too big to show as a whole circle
      const toFlat = Math.min(MAX_SIZE, available) * toZoom > available ? 1 : 0;
      if (zoom === toZoom && flat === toFlat) {
        return;
      }

      const step = reducedMotion.matches ? 1 : 1 - Math.exp(-ZOOM_EASE * dt);
      zoom += (toZoom - zoom) * step;
      flat += (toFlat - flat) * step;
      if (Math.abs(toZoom - zoom) < 0.005 && Math.abs(toFlat - flat) < 0.005) {
        zoom = toZoom;
        flat = toFlat;
      }
      resize();
    }

    function resize() {
      const available = wrap.clientWidth || MAX_SIZE;
      const globeSize = Math.min(MAX_SIZE, available) * zoom;
      radius = globeSize / 2 - 2;
      edge = radius * (1 + flat * (Math.SQRT2 - 1));
      // The canvas grows with the globe, which spills past the edges once it is too wide
      size = Math.min(available, Math.ceil(globeSize));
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
      easeZoom(dt);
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
    resize();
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

  boot(document.getElementById('plugin_countries'));
})();
