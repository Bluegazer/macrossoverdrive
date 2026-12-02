(() => {
  const NAMESPACE = 'macross-overdrive';

  const style = document.createElement('style');
  style.textContent = `
    #startScreen {
      flex-direction: column !important;
      gap: 12px;
    }
    #visitCounterBox {
      padding: 10px 18px;
      width: 92%;
      max-width: 440px;
      background: rgba(6, 12, 24, 0.88);
      border: 1.5px solid rgba(56, 189, 248, 0.65);
      border-radius: 8px;
      box-shadow: 0 0 18px rgba(2, 132, 199, 0.28);
      font-family: 'Conthrax', 'Orbitron', sans-serif;
      color: #e0f2fe;
      box-sizing: border-box;
      z-index: 2;
    }
    @media (max-height: 520px) {
      #visitCounterBox {
        transform: scale(0.75);
        margin-top: -28px;
      }
    }
    .vc-header {
      font-size: 9.5px;
      letter-spacing: 1.5px;
      color: #38bdf8;
      text-align: center;
      margin-bottom: 6px;
      border-bottom: 1px solid rgba(56, 189, 248, 0.3);
      padding-bottom: 4px;
    }
    .vc-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 10.5px;
      padding: 2.5px 6px;
    }
    .vc-rank { color: #94a3b8; width: 26px; font-weight: 700; }
    .vc-rank.top1 { color: #facc15; }
    .vc-rank.top2 { color: #e2e8f0; }
    .vc-rank.top3 { color: #fb923c; }
    .vc-country { flex: 1; text-align: left; letter-spacing: 0.8px; }
    .vc-count { color: #4ade80; font-weight: 700; }
    .vc-loading { font-size: 9px; color: #64748b; text-align: center; padding: 3px 0; }
  `;
  document.head.appendChild(style);

  const startScreen = document.getElementById('startScreen');
  if (!startScreen) return;

  const box = document.createElement('div');
  box.id = 'visitCounterBox';
  box.innerHTML = `
    <div class="vc-header">GLOBAL TRAFFIC // TOP 3 REGIONS</div>
    <div id="vcList"><div class="vc-loading">SCANNING TELEMETRY...</div></div>
  `;
  startScreen.appendChild(box);
  const regionNames = (typeof Intl !== 'undefined' && Intl.DisplayNames)
    ? new Intl.DisplayNames(['en'], { type: 'region' })
    : null;

  function formatCountry(code) {
    const clean = String(code || '').toUpperCase();
    const flag = clean.length === 2
      ? String.fromCodePoint(...[...clean].map(c => 127397 + c.charCodeAt(0)))
      : '🌐';
    let name = clean;
    try { if (regionNames) name = regionNames.of(clean) || clean; } catch (_) {}
    return `${flag} ${name.toUpperCase()}`;
  }

  function guessCountryFromTimezone() {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (tz.includes('Argentina') || tz.includes('Buenos_Aires')) return 'AR';
      if (tz.includes('Mexico')) return 'MX';
      if (tz.includes('Santiago')) return 'CL';
      if (tz.includes('Madrid')) return 'ES';
      if (tz.includes('Bogota')) return 'CO';
      if (tz.includes('Lima')) return 'PE';
      if (tz.includes('Montevideo')) return 'UY';
      if (tz.includes('Caracas')) return 'VE';
      if (tz.includes('Sao_Paulo')) return 'BR';
      if (tz.includes('Tokyo')) return 'JP';
      if (tz.includes('New_York') || tz.includes('Los_Angeles') || tz.includes('Chicago')) return 'US';
    } catch (_) {}
    return 'AR';
  }

  async function detectVisitorCountry() {
    try {
      const res = await fetch('https://ipwho.is', { cache: 'no-store' });
      const data = await res.json();
      if (data && data.success && data.country_code) return String(data.country_code).toUpperCase();
    } catch (_) {}
    return guessCountryFromTimezone();
  }
  async function fetchCount(code, increment) {
    const key = `visits-${code.toLowerCase()}`;
    const action = increment ? 'hit' : 'get';
    const host = 'https://abacus.' + 'jasoncameron.dev';
    const url = `${host}/${action}/${NAMESPACE}/${key}`;
    try {
      const res = await fetch(url);
      if (!res.ok) return 0;
      const data = await res.json();
      return Number(data?.value) || 0;
    } catch (_) {
      return 0;
    }
  }

  async function updateVisitRanking() {
    const listEl = document.getElementById('vcList');
    if (!listEl) return;

    const myCode = await detectVisitorCountry();
    const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    const sessionKey = 'macross_od_visit_counted_v2';
    const alreadyCounted = sessionStorage.getItem(sessionKey) === '1';

    const coreList = ['AR', 'MX', 'CL', 'ES', 'US', 'BR', 'CO', 'PE', 'JP'];
    const codes = new Set([myCode, ...coreList].filter(Boolean));
    const results = [];

    for (const code of codes) {
      const shouldInc = Boolean(!isLocal && code === myCode && !alreadyCounted);
      const count = await fetchCount(code, shouldInc);
      if (count > 0) results.push({ code, count });
      await new Promise(r => setTimeout(r, 90));
    }

    if (!isLocal && myCode && !alreadyCounted && results.length > 0) {
      sessionStorage.setItem(sessionKey, '1');
    }

    const top3 = results.sort((a, b) => b.count - a.count).slice(0, 3);
    if (!top3.length) {
      listEl.innerHTML = '<div class="vc-loading">NO TELEMETRY DATA YET</div>';
      return;
    }

    listEl.innerHTML = top3.map((item, idx) => `
      <div class="vc-row">
        <span class="vc-rank top${idx + 1}">0${idx + 1}</span>
        <span class="vc-country">${formatCountry(item.code)}</span>
        <span class="vc-count">${item.count.toLocaleString()}</span>
      </div>
    `).join('');
  }

  updateVisitRanking();
})();
