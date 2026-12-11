(() => {
  const get = (s) => document.querySelector(s),
    dlg = get('#region'),
    chip = get('#weather-place'),
    feedback = get('#feedback'),
    query = get('#city-name');
  const presets = [
    ['대한민국', '서울', 37.5665, 126.978],
    ['대한민국', '부산', 35.18, 129.076],
    ['대한민국', '인천', 37.456, 126.705],
    ['대한민국', '대구', 35.871, 128.602],
    ['대한민국', '대전', 36.35, 127.385],
    ['대한민국', '광주', 35.16, 126.85],
    ['대한민국', '제주', 33.5, 126.53],
    ['일본', '도쿄', 35.68, 139.69],
    ['미국', '뉴욕', 40.713, -74.006],
    ['영국', '런던', 51.507, -0.128],
    ['프랑스', '파리', 48.8566, 2.3522],
    ['호주', '시드니', -33.87, 151.21],
  ].map(([country, city, lat, lon]) => ({ country, city, lat, lon }));
  const seoul = presets[0],
    key = 'pdh.weather.region.v1';
  const valid = (r) =>
    r &&
    typeof r.country === 'string' &&
    r.country &&
    typeof r.city === 'string' &&
    r.city &&
    Number.isFinite(r.lat) &&
    Math.abs(r.lat) <= 90 &&
    Number.isFinite(r.lon) &&
    Math.abs(r.lon) <= 180;
  const read = () => {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {}
  };
  const save = (value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  };
  const label = (r) => r.country + ' · ' + r.city;
  const same = (a, b) => Math.abs(a.lat - b.lat) < 0.01 && Math.abs(a.lon - b.lon) < 0.01;
  const saved = read();
  let active = valid(saved) ? saved : seoul,
    mode = 'manual',
    locating = false,
    choice = 0,
    lookup = 0,
    search = 0,
    updated = 0;
  const regions =
    typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames('ko', { type: 'region' }) : null;
  function country(code, fallback) {
    return /^[A-Z]{2}$/.test(code) && regions ? regions.of(code) : fallback;
  }
  const symbols = {
    맑음: '<path fill="#e08c21" d="M9 0h2v3H9zM9 17h2v3H9zM0 9h3v2H0zM17 9h3v2h-3zM2 2h3v3H2zM15 2h3v3h-3zM2 15h3v3H2zM15 15h3v3h-3zM7 4h6v2h2v2h1v5h-2v2h-2v1H7v-2H5v-2H4V8h1V6h2z"/><path fill="#ffd331" d="M7 6h6v2h1v4h-2v2H8v-1H6V8h1z"/>',
    '조회 중': '<path fill="#476179" d="M2 8h4v4H2zM8 8h4v4H8zM14 8h4v4h-4z"/>',
    '날씨 확인 불가':
      '<path fill="#486076" d="M5 2h10v2h2v6h-3v2h-3v2H8v-4h3V8h2V5H7v2H3V4h2zM8 16h3v3H8z"/>',
  };
  const cloud =
    '<path fill="#435e7b" d="M1 7h3V4h3V2h7v2h2v2h3v7H1z"/><path fill="#f5fbff" d="M3 8h3V6h2V4h5v2h2v2h2v3H3z"/><path fill="#9cc9db" d="M3 9h7V7h3v2h4v2H3z"/>';
  symbols['흐림'] = cloud;
  symbols['구름 조금'] = symbols['맑음'] + cloud;
  symbols['비'] = cloud + '<path fill="#237fbd" d="M4 14h2v4H4zM9 15h2v4H9zM14 14h2v4h-2z"/>';
  symbols['폭우'] =
    cloud +
    '<path fill="#995223" d="M9 7h6l-3 5h4L7 20l2-6H5z"/><path fill="#ffcf46" d="M10 8h3l-3 5h3l-4 4 1-4H7z"/>';
  symbols['눈'] =
    cloud + '<path fill="#3981a9" d="M3 15h4v2H3zm1-1h2v4H4zm5 2h2v2H9zm4-1h4v2h-4zm1-1h2v4h-2z"/>';
  symbols['안개'] = cloud + '<path fill="#597688" d="M0 14h16v2H0zm4 3h16v2H4z"/>';
  const moon =
    '<path fill="#45567b" d="M8 1h5v2h-2v6h3v2h5v3h-2v3h-3v2H6v-2H3v-3H1V7h2V4h3V2h2z"/><path fill="#ffcb54" d="M7 4h2v6h2v2h2v1h3v2h-3v2H7v-2H5v-2H3V8h2V6h2z"/><path fill="#d18b30" d="M15 2h2v2h2v1h-2v2h-2V5h-2V4h2z"/>';
  function display(condition, temperature, day = 1, extras = []) {
    get('#weather-icon').innerHTML =
      !day && condition === '맑음'
        ? moon
        : !day && condition === '구름 조금'
          ? moon + cloud
          : symbols[condition];
    get('#place').textContent = label(active);
    const description =
      label(active) +
      ' · ' +
      [condition, ...extras].join(' · ') +
      (Number.isFinite(temperature) ? ' ' + Math.round(temperature) + '°C' : '');
    get('#summary').textContent = description;
    chip.title = description + ' · 지역 변경';
    chip.setAttribute('aria-label', chip.title);
  }
  async function request(url, params) {
    const controller = new AbortController(),
      timeout = setTimeout(() => controller.abort(), 8500);
    try {
      const response = await fetch(url + '?' + new URLSearchParams(params), {
        signal: controller.signal,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      });
      if (!response.ok) throw Error('HTTP ' + response.status);
      return await response.json();
    } finally {
      clearTimeout(timeout);
    }
  }
  function effect(code) {
    if (code === 0) return ['맑음', -1];
    if (code === 1 || code === 2) return ['구름 조금', -1];
    if (code === 3) return ['흐림', 0];
    if ([45, 48].includes(code)) return ['안개', 3];
    if ([71, 73, 75, 77, 85, 86].includes(code)) return ['눈', 2];
    if ([65, 67, 82, 95, 96, 97, 99].includes(code)) return ['폭우', 1];
    if ([51, 53, 55, 56, 57, 61, 63, 66, 80, 81].includes(code)) return ['비', 1];
    throw Error('unknown condition');
  }
  function paint(type, storm = false, windy = false, hot = false) {
    chip.dataset.effect = type;
    chip.dataset.storm = String(storm);
    chip.dataset.windy = String(windy);
    chip.dataset.hot = String(hot);
    chip.dispatchEvent(new Event('weatherchange'));
  }
  async function weather() {
    // Ignore a late response when a visitor picks a different city.
    const serial = ++lookup;
    updated = Date.now();
    display('조회 중');
    try {
      const { current } = await request('https://api.open-meteo.com/v1/forecast', {
        latitude: active.lat,
        longitude: active.lon,
        current: 'weather_code,temperature_2m,is_day,wind_speed_10m,apparent_temperature',
        wind_speed_unit: 'ms',
      });
      if (serial !== lookup) return;
      const [name, id] = effect(current.weather_code);
      const windy = current.wind_speed_10m >= 10;
      const hot =
        current.is_day === 1 && current.weather_code <= 1 && current.apparent_temperature >= 33;
      const extras = [];
      if (windy) extras.push('강풍');
      if (hot) extras.push('무더위');
      display(name, current.temperature_2m, current.is_day, extras);
      paint(id, name === '폭우', windy, hot);
    } catch {
      if (serial === lookup) {
        display('날씨 확인 불가');
        paint(-1);
      }
    }
  }
  function rows(list) {
    const box = get('#cities');
    box.replaceChildren();
    for (const r of list) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label(r);
      button.setAttribute('aria-pressed', mode === 'manual' && same(r, active));
      if (r.admin && r.admin !== r.city) {
        const info = document.createElement('small');
        info.textContent = r.admin;
        button.append(info);
      }
      button.onclick = () => {
        choose(r, 'manual');
        dlg.close();
      };
      box.append(button);
    }
    box.scrollTop = 0;
  }
  function resetList() {
    search++;
    query.value = '';
    rows(mode === 'manual' ? [active, ...presets.filter((p) => !same(p, active))] : presets);
  }
  function setMode(next) {
    mode = next;
    get('#manual').setAttribute('aria-pressed', mode === 'manual');
    get('#locate').setAttribute('aria-pressed', mode === 'auto');
  }
  function choose(region, next, notice = '') {
    choice++;
    locating = false;
    setMode(next);
    active = region;
    save(next === 'manual' ? active : { auto: true });
    feedback.textContent = notice;
    resetList();
    weather();
  }
  function locate() {
    const id = ++choice;
    search++;
    locating = true;
    setMode('auto');
    feedback.textContent = '현재 위치를 확인하고 있습니다.';
    const fail = () => {
      if (id === choice)
        choose(
          seoul,
          'manual',
          '위치를 확인할 수 없어 대한민국 · 서울을 선택했습니다. 원하는 도시로 변경할 수 있습니다.',
        );
    };
    if (!navigator.geolocation) return fail();
    try {
      navigator.geolocation.getCurrentPosition(
        async ({ coords }) => {
          if (id !== choice) return;
          try {
            // Round before either request. The saved preference contains no device coordinates.
            const lat = Number(coords.latitude.toFixed(2)),
              lon = Number(coords.longitude.toFixed(2));
            const loc = await request('https://api.bigdatacloud.net/data/reverse-geocode-client', {
              latitude: lat,
              longitude: lon,
              localityLanguage: 'ko',
            });
            if (id !== choice) return;
            const region = {
              country: country(loc.countryCode, loc.countryName),
              city: loc.city || loc.locality || loc.principalSubdivision,
              lat,
              lon,
            };
            if (!valid(region)) return fail();
            if (region.country === '대한민국') region.city = region.city.replace(/특별시$|광역시$/, '');
            choose(region, 'auto');
            if (dlg.open) dlg.close();
          } catch {
            fail();
          }
        },
        fail,
        { timeout: 7500, maximumAge: 900000, enableHighAccuracy: false },
      );
    } catch {
      fail();
    }
  }
  chip.onclick = () => {
    if (!locating) feedback.textContent = '';
    resetList();
    dlg.showModal();
  };
  get('#locate').onclick = locate;
  get('#manual').onclick = () => {
    if (mode === 'auto') choose(seoul, 'manual');
    else {
      feedback.textContent = '';
      resetList();
    }
    query.focus();
  };
  dlg.addEventListener('close', () => {
    search++;
    if (locating) {
      locating = false;
      choice++;
      setMode(read()?.auto ? 'auto' : 'manual');
      feedback.textContent = '';
    }
  });
  query.oninput = () => {
    if (locating) {
      choice++;
      locating = false;
      setMode(read()?.auto ? 'auto' : 'manual');
    }
    search++;
    feedback.textContent = '';
    if (!query.value.trim()) resetList();
  };
  get('#city-search').onsubmit = async (event) => {
    event.preventDefault();
    const name = query.value.trim();
    if (!name) {
      resetList();
      return;
    }
    if (locating) {
      choice++;
      locating = false;
      setMode(read()?.auto ? 'auto' : 'manual');
    }
    const id = ++search;
    const local = presets.filter((p) => p.city.includes(name));
    rows(local);
    feedback.textContent = '도시를 검색하고 있습니다.';
    try {
      const { results = [] } = await request('https://geocoding-api.open-meteo.com/v1/search', {
        name,
        language: 'ko',
        count: 20,
      });
      if (id !== search) return;
      const cities = [...local];
      for (const r of results) {
        if (!r.feature_code?.startsWith('PPL') && !r.feature_code?.startsWith('ADM')) continue;
        const city = {
          country: country(r.country_code, r.country),
          city: r.name,
          admin: r.admin1,
          lat: r.latitude,
          lon: r.longitude,
        };
        if (
          valid(city) &&
          !cities.some((v) => same(v, city) || (label(v) === label(city) && v.admin === city.admin))
        )
          cities.push(city);
      }
      rows(cities);
      feedback.textContent = cities.length
        ? ''
        : '일치하는 도시가 없습니다. 다른 이름으로 검색해 주세요.';
    } catch {
      if (id === search) {
        rows(local.length ? local : presets);
        feedback.textContent = '검색에 연결할 수 없어 저장된 도시를 표시합니다.';
      }
    }
  };
  resetList();
  weather();
  if (saved?.auto && navigator.permissions?.query)
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((p) => {
        if (!choice && !dlg.open && p.state === 'granted') locate();
        else if (!choice && p.state === 'denied') save(seoul);
      })
      .catch(() => {});
  function refresh() {
    if (!document.hidden && Date.now() - updated >= 1800000) weather();
  }
  document.addEventListener('visibilitychange', refresh);
  setInterval(refresh, 60000);
})();
