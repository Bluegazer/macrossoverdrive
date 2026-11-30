(() => {
  const isTouchDevice = ('ontouchstart' in window)
    || (navigator.maxTouchPoints > 0)
    || /android|iphone|ipad|ipod/i.test(navigator.userAgent || '');

  if (!isTouchDevice) return;

  const style = document.createElement('style');
  style.textContent = `
    #touchControlsOverlay {
      position: fixed; inset: 0; pointer-events: none; z-index: 35;
      user-select: none; -webkit-user-select: none; touch-action: none;
    }
    #touchControlsOverlay.hidden { display: none !important; }
    #touchRotateNotice {
      position: fixed; inset: 0; background: rgba(2, 6, 23, 0.92); color: #38bdf8;
      display: none; flex-direction: column; align-items: center; justify-content: center;
      text-align: center; z-index: 9999; padding: 24px; pointer-events: auto;
      font-family: 'Conthrax', 'Orbitron', sans-serif; font-size: 13px; letter-spacing: 1.5px;
    }
    @media (orientation: portrait) { #touchRotateNotice.active { display: flex; } }
    @media (max-height: 520px) {
      #startScreen .start-box {
        transform: scale(0.72); transform-origin: center center;
        padding: 14px 20px !important; margin: 0 auto !important;
      }
      #optionsScreen .options-panel, #multiplayerScreen .options-panel {
        max-height: 92vh !important; overflow-y: auto !important; padding: 12px 16px !important;
      }
    }
    #tcFloatArea {
      position: absolute; left: 15px; top: 168px; width: 44%; bottom: 136px; pointer-events: auto;
    }
    #tcStickRing {
      position: fixed; width: 96px; height: 96px; margin-left: -48px; margin-top: -48px;
      border-radius: 50%; border: 1.5px solid rgba(56, 189, 248, 0.55);
      background: rgba(6, 12, 24, 0.25); pointer-events: none; opacity: 0; transition: opacity 0.12s;
    }
    #tcStickRing.visible { opacity: 1; }
    #tcStickKnob {
      position: absolute; left: 50%; top: 50%; width: 36px; height: 36px;
      margin-left: -18px; margin-top: -18px; border-radius: 50%;
      background: radial-gradient(circle, rgba(56, 189, 248, 0.72) 0%, rgba(14, 165, 233, 0.25) 100%);
      border: 1.2px solid #bae6fd;
    }
    #tcThrottleRail {
      position: absolute; left: 15px; bottom: 113px; width: 305px; height: 18px;
      border-radius: 9px; background: rgba(6, 12, 24, 0.34);
      border: 1px solid rgba(56, 189, 248, 0.42); pointer-events: auto; opacity: 0.48;
      box-sizing: border-box;
    }
    #tcThrottleRail.is-pressed { opacity: 0.92; border-color: #38bdf8; }
    #tcThrottleThumb {
      position: absolute; top: 2px; bottom: 2px; left: 50%; width: 28px; margin-left: -14px;
      border-radius: 7px; background: rgba(56, 189, 248, 0.62); border: 1px solid #e0f2fe;
      pointer-events: none;
    }
    .tc-icon-btn {
      position: relative; display: flex; align-items: center; justify-content: center;
      border-radius: 50%; aspect-ratio: 1 / 1; flex-shrink: 0; box-sizing: border-box;
      background: rgba(6, 12, 24, 0.36);
      border: 1.3px solid rgba(56, 189, 248, 0.52); color: #e0f2fe;
      pointer-events: auto; opacity: 0.45; padding: 0;
      transition: transform 0.06s, opacity 0.1s, background 0.1s;
    }
    .tc-icon-btn svg { width: 56%; height: 56%; pointer-events: none; }
    .tc-icon-btn:active, .tc-icon-btn.is-pressed {
      transform: scale(0.91); opacity: 0.95;
      background: rgba(56, 189, 248, 0.34); border-color: #ffffff;
    }
    #tcRightCol {
      position: absolute; right: 171px; bottom: 58px;
      display: flex; flex-direction: column; align-items: center; gap: 7px;
      pointer-events: auto;
    }
    #tcRightCol.sim-layout {
      flex-direction: row; bottom: 58px; right: 171px; gap: 8px;
    }
    #tcRightCol .tc-icon-btn { width: 32px; height: 32px; }
    #tcRightCol #tcBtnGun {
      width: 38px; height: 38px;
      border-color: rgba(250, 204, 21, 0.78); color: #fef08a;
    }
    #tcBtnMsl { border-color: rgba(248, 113, 113, 0.75); color: #fecaca; }
    #tcBtnTurbo { border-color: rgba(251, 146, 60, 0.75); color: #fed7aa; }
    #tcBtnMode { border-color: rgba(74, 222, 128, 0.75); color: #bbf7d0; }
    #tcTopLeftBar {
      position: absolute; left: 15px; top: 132px;
      display: flex; gap: 8px; pointer-events: auto;
      transition: top 0.15s ease;
    }
    #tcTopLeftBar .tc-icon-btn { width: 30px; height: 30px; }
  `;
  document.head.appendChild(style);

  const SVG_ICONS = {
    gun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="7"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
    msl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 4l6 6-9 9-4 1 1-4 9-9z"/><path d="M15 3l6 6"/><path d="M5 19l-2 2"/></svg>',
    pod: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.5" fill="currentColor"/><circle cx="15" cy="10" r="1.5" fill="currentColor"/><circle cx="9" cy="14" r="1.5" fill="currentColor"/><circle cx="15" cy="14" r="1.5" fill="currentColor"/></svg>',
    turbo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 4 14 11 14 10 22 20 10 13 10 13 2"/></svg>',
    chaff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l7 3v6c0 5-3.5 8-7 9-3.5-1-7-4-7-9V6l7-3z"/></svg>',
    rev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 19 2 12 11 5 11 19"/><polygon points="22 19 13 12 22 5 22 19"/></svg>',
    melee: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.5 3.5L20.5 9.5L9 21H3V15L14.5 3.5Z"/><line x1="12" y1="6" x2="18" y2="12"/></svg>',
    track: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 22 12 12 22 2 12 12 2"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
    FIGHTER: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><polygon points="12 2 15 10 22 15 15 16 14 21 12 19 10 21 9 16 2 15 9 10 12 2"/></svg>',
    GERWALK: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M4 9h14l3 3-4 2H6L4 9z"/><path d="M9 14l-2 6h3M14 14l2 6h3"/></svg>',
    BATTROID: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M7 8h10l1 6H6l1-6z"/><path d="M8 14l-1 7M16 14l1 7M5 9l-2 5M19 9l2 5"/></svg>'
  };

  const rotateNotice = document.createElement('div');
  rotateNotice.id = 'touchRotateNotice';
  rotateNotice.innerHTML = '<div style="font-size:26px;margin-bottom:10px;">📱↻</div><div>GIRA EL DISPOSITIVO A HORIZONTAL</div>';
  document.body.appendChild(rotateNotice);

  const overlay = document.createElement('div');
  overlay.id = 'touchControlsOverlay';
  overlay.className = 'hidden';
  overlay.innerHTML = `
    <div id="tcTopLeftBar">
      <button type="button" class="tc-icon-btn" id="tcBtnCtx">${SVG_ICONS.chaff}</button>
      <button type="button" class="tc-icon-btn" id="tcBtnRev">${SVG_ICONS.rev}</button>
      <button type="button" class="tc-icon-btn" id="tcBtnPod">${SVG_ICONS.pod}</button>
      <button type="button" class="tc-icon-btn" id="tcBtnTrack" style="display:none">${SVG_ICONS.track}</button>
      <button type="button" class="tc-icon-btn" id="tcBtnPause">${SVG_ICONS.pause}</button>
    </div>
    <div id="tcThrottleRail"><div id="tcThrottleThumb"></div></div>
    <div id="tcFloatArea"></div>
    <div id="tcStickRing"><div id="tcStickKnob"></div></div>
    <div id="tcRightCol">
      <button type="button" class="tc-icon-btn" id="tcBtnTurbo">${SVG_ICONS.turbo}</button>
      <button type="button" class="tc-icon-btn" id="tcBtnGun">${SVG_ICONS.gun}</button>
      <button type="button" class="tc-icon-btn" id="tcBtnMsl">${SVG_ICONS.msl}</button>
      <button type="button" class="tc-icon-btn" id="tcBtnMode">${SVG_ICONS.FIGHTER}</button>
    </div>
  `;
  document.body.appendChild(overlay);
  const floatArea = document.getElementById('tcFloatArea');
  const stickRing = document.getElementById('tcStickRing');
  const stickKnob = document.getElementById('tcStickKnob');
  const thrRail = document.getElementById('tcThrottleRail');
  const thrThumb = document.getElementById('tcThrottleThumb');

  let activeStickPointer = null;
  let stickOriginX = 0;
  let stickOriginY = 0;
  let stickNormX = 0;
  let stickNormY = 0;
  let thrNormX = 0;

  const heldState = { gun: false, msl: false, turbo: false, rev: false };

  function applyAxisKeys() {
    if (typeof keys === 'undefined') return;
    const mode = (typeof currentMode !== 'undefined') ? currentMode : 'FIGHTER';
    const dead = 0.22;
    const thrDead = 0.22;

    keys.ArrowLeft = false;
    keys.ArrowRight = false;
    keys.ArrowUp = (mode !== 'FIGHTER') && (thrNormX > thrDead);
    keys.ArrowDown = (mode !== 'FIGHTER') && (thrNormX < -thrDead);
    keys.KeyA = false;
    keys.KeyD = false;
    keys.KeyW = (mode === 'FIGHTER') && (thrNormX > thrDead);
    keys.KeyS = (mode === 'FIGHTER') && (thrNormX < -thrDead);

    if (mode === 'FIGHTER') {
      if (stickNormX < -dead) {
        keys.ArrowLeft = true;
        if (stickNormX < -0.68) keys.KeyA = true;
      } else if (stickNormX > dead) {
        keys.ArrowRight = true;
        if (stickNormX > 0.68) keys.KeyD = true;
      }
      if (stickNormY < -dead) keys.ArrowDown = true;
      else if (stickNormY > dead) keys.ArrowUp = true;
    } else {
      if (stickNormX < -dead) keys.KeyA = true;
      else if (stickNormX > dead) keys.KeyD = true;
      if (stickNormY < -dead) keys.KeyW = true;
      else if (stickNormY > dead) keys.KeyS = true;
    }
  }
  function updateFloatStick(e) {
    const maxR = 40;
    let dx = e.clientX - stickOriginX;
    let dy = e.clientY - stickOriginY;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    stickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    stickNormX = dx / maxR;
    stickNormY = dy / maxR;
    applyAxisKeys();
  }

  function resetStick() {
    activeStickPointer = null;
    stickNormX = 0;
    stickNormY = 0;
    stickRing.classList.remove('visible');
    stickKnob.style.transform = 'translate(0px, 0px)';
    applyAxisKeys();
  }

  floatArea.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    activeStickPointer = e.pointerId;
    stickOriginX = e.clientX;
    stickOriginY = e.clientY;
    stickRing.style.left = `${stickOriginX}px`;
    stickRing.style.top = `${stickOriginY}px`;
    stickRing.classList.add('visible');
    floatArea.setPointerCapture(e.pointerId);
    updateFloatStick(e);
  });
  floatArea.addEventListener('pointermove', (e) => {
    if (e.pointerId === activeStickPointer) { e.preventDefault(); updateFloatStick(e); }
  });
  const endStick = (e) => { if (e.pointerId === activeStickPointer) resetStick(); };
  floatArea.addEventListener('pointerup', endStick);
  floatArea.addEventListener('pointercancel', endStick);

  let thrPointer = null;
  function updateThrottleRail(e) {
    const rect = thrRail.getBoundingClientRect();
    const rel = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    thrNormX = (rel - 0.5) * 2;
    thrThumb.style.left = `${rel * 100}%`;
    applyAxisKeys();
  }
  thrRail.addEventListener('pointerdown', (e) => {
    e.preventDefault(); thrPointer = e.pointerId;
    thrRail.setPointerCapture(e.pointerId); thrRail.classList.add('is-pressed');
    updateThrottleRail(e);
  });
  thrRail.addEventListener('pointermove', (e) => {
    if (e.pointerId === thrPointer) { e.preventDefault(); updateThrottleRail(e); }
  });
  const endThr = (e) => {
    if (e.pointerId !== thrPointer) return;
    thrPointer = null; thrNormX = 0; thrThumb.style.left = '50%';
    thrRail.classList.remove('is-pressed'); applyAxisKeys();
  };
  thrRail.addEventListener('pointerup', endThr);
  thrRail.addEventListener('pointercancel', endThr);
  function bindHoldButton(el, onDown, onUp) {
    if (!el) return;
    let pid = null;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault(); pid = e.pointerId;
      el.setPointerCapture(e.pointerId); el.classList.add('is-pressed');
      onDown();
    });
    const release = (e) => {
      if (pid !== null && e.pointerId !== pid) return;
      pid = null; el.classList.remove('is-pressed');
      onUp();
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
  }

  bindHoldButton(
    document.getElementById('tcBtnGun'),
    () => {
      heldState.gun = true;
      if (typeof keyboardHeldActions !== 'undefined') keyboardHeldActions.add('gunpod');
      if (typeof keys !== 'undefined') keys.ShiftLeft = true;
    },
    () => {
      heldState.gun = false;
      if (typeof keyboardHeldActions !== 'undefined') keyboardHeldActions.delete('gunpod');
      if (typeof keys !== 'undefined') keys.ShiftLeft = false;
    }
  );

  bindHoldButton(
    document.getElementById('tcBtnMsl'),
    () => {
      heldState.msl = true;
      if (typeof keyboardHeldActions !== 'undefined') keyboardHeldActions.add('missiles');
      if (typeof keys !== 'undefined') keys.Space = true;
    },
    () => {
      heldState.msl = false;
      if (typeof keyboardHeldActions !== 'undefined') keyboardHeldActions.delete('missiles');
      if (typeof keys !== 'undefined') keys.Space = false;
    }
  );
  bindHoldButton(
    document.getElementById('tcBtnTurbo'),
    () => {
      heldState.turbo = true;
      const mode = (typeof currentMode !== 'undefined') ? currentMode : 'FIGHTER';
      if (mode === 'BATTROID' && typeof triggerBattroidImpulse === 'function' && typeof keys !== 'undefined') {
        triggerBattroidImpulse(keys);
      } else if (typeof startAcceleration === 'function') {
        startAcceleration();
      }
    },
    () => { heldState.turbo = false; if (typeof stopAcceleration === 'function') stopAcceleration(); }
  );

  bindHoldButton(
    document.getElementById('tcBtnRev'),
    () => { heldState.rev = true; if (typeof startReverseGerwalk === 'function') startReverseGerwalk(); },
    () => { heldState.rev = false; if (typeof stopReverseGerwalk === 'function') stopReverseGerwalk(); }
  );

  const bindTap = (id, fn) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault(); el.classList.add('is-pressed'); fn();
      setTimeout(() => el.classList.remove('is-pressed'), 120);
    });
  };

  bindTap('tcBtnMode', () => {
    if (typeof transformTo !== 'function') return;
    const m = (typeof currentMode !== 'undefined') ? currentMode : 'FIGHTER';
    const next = m === 'FIGHTER' ? 'GERWALK' : (m === 'GERWALK' ? 'BATTROID' : 'FIGHTER');
    transformTo(next);
  });

  bindTap('tcBtnCtx', () => {
    const m = (typeof currentMode !== 'undefined') ? currentMode : 'FIGHTER';
    if (m === 'FIGHTER') {
      if (typeof deployChaff === 'function' && typeof scene !== 'undefined' && typeof playerContainer !== 'undefined') {
        deployChaff(scene, playerContainer);
      }
    } else if (m === 'BATTROID' && typeof triggerGunpodMelee === 'function') {
      triggerGunpodMelee();
    }
  });

  bindTap('tcBtnPod', () => { if (typeof cycleMissileType === 'function') cycleMissileType(); });
  bindTap('tcBtnTrack', () => { if (typeof cycleBattroidTracking === 'function') cycleBattroidTracking(); });
  bindTap('tcBtnPause', () => { if (typeof togglePause === 'function') togglePause(); });
  const btnMode = document.getElementById('tcBtnMode');
  const btnCtx = document.getElementById('tcBtnCtx');
  const btnTrack = document.getElementById('tcBtnTrack');
  const topLeftBar = document.getElementById('tcTopLeftBar');
  const rightCol = document.getElementById('tcRightCol');
  let lastIconMode = '';

  function hasActiveGamepad() {
    if (!navigator.getGamepads) return false;
    const pads = navigator.getGamepads();
    for (let i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i].connected) return true;
    }
    return false;
  }

  function syncTouchOverlayVisibility() {
    const started = (typeof isGameStarted !== 'undefined') && isGameStarted;
    const paused = (typeof isPaused !== 'undefined') && isPaused;
    const optionsOpen = Boolean(window.gameControls?.isOptionsOpen?.());
    const over = (typeof isGameOver !== 'undefined') && isGameOver;
    const dying = (typeof isPlayerDying !== 'undefined') && isPlayerDying;
    const padConnected = hasActiveGamepad();

    const shouldShow = started && !paused && !optionsOpen && !over && !dying && !padConnected;
    overlay.classList.toggle('hidden', !shouldShow);
    rotateNotice.classList.toggle('active', started && !paused && !optionsOpen);

    if (shouldShow) {
      const isArcade = (typeof hudStyleMode !== 'undefined' && hudStyleMode === 'ARCADE');
      if (topLeftBar) topLeftBar.style.top = isArcade ? '15px' : '132px';
      if (rightCol) rightCol.classList.toggle('sim-layout', !isArcade);

      const m = (typeof currentMode !== 'undefined') ? currentMode : 'FIGHTER';
      if (m !== lastIconMode) {
        if (btnMode && SVG_ICONS[m]) btnMode.innerHTML = SVG_ICONS[m];
        if (btnCtx) {
          btnCtx.style.display = (m === 'GERWALK') ? 'none' : 'flex';
          btnCtx.innerHTML = (m === 'FIGHTER') ? SVG_ICONS.chaff : SVG_ICONS.melee;
        }
        if (btnTrack) btnTrack.style.display = (m === 'BATTROID') ? 'flex' : 'none';
        lastIconMode = m;
      }
    } else if (activeStickPointer !== null) {
      resetStick();
    }
  }

  setInterval(syncTouchOverlayVisibility, 120);
})();
