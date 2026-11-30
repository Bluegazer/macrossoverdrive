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
      font-family: 'Conthrax', 'Orbitron', sans-serif;
    }
    #touchControlsOverlay.hidden { display: none !important; }
    #touchRotateNotice {
      position: fixed; inset: 0; background: rgba(2, 6, 23, 0.92); color: #38bdf8;
      display: none; flex-direction: column; align-items: center; justify-content: center;
      text-align: center; z-index: 9999; padding: 24px; pointer-events: auto;
      font-size: 13px; letter-spacing: 1.5px;
    }
    @media (orientation: portrait) {
      #touchRotateNotice.active { display: flex; }
    }
    @media (max-height: 520px) {
      #startScreen .start-box {
        transform: scale(0.72); transform-origin: center center;
        padding: 14px 20px !important; margin: 0 auto !important;
      }
      #optionsScreen .options-panel, #multiplayerScreen .options-panel {
        max-height: 92vh !important; overflow-y: auto !important; padding: 12px 16px !important;
      }
    }
    .tc-zone-left {
      position: absolute;
      left: 22px;
      bottom: 118px;
      width: 132px;
      height: 132px;
      border-radius: 50%;
      background: rgba(6, 12, 24, 0.42);
      border: 1.8px solid rgba(56, 189, 248, 0.55);
      box-shadow: 0 0 14px rgba(56, 189, 248, 0.22);
      pointer-events: auto;
    }
    .tc-stick-knob {
      position: absolute;
      left: 50%;
      top: 50%;
      width: 52px;
      height: 52px;
      margin-left: -26px;
      margin-top: -26px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(56, 189, 248, 0.78) 0%, rgba(14, 165, 233, 0.35) 100%);
      border: 1.5px solid #bae6fd;
      pointer-events: none;
    }
    .tc-btn {
      position: absolute;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(6, 12, 24, 0.56);
      border: 1.5px solid rgba(56, 189, 248, 0.65);
      color: #e0f2fe;
      border-radius: 10px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.8px;
      pointer-events: auto;
      box-shadow: 0 0 10px rgba(2, 6, 23, 0.65);
      transition: transform 0.05s, background 0.08s;
    }
    .tc-btn:active, .tc-btn.is-pressed {
      transform: scale(0.93);
      background: rgba(56, 189, 248, 0.38);
      border-color: #ffffff;
    }
    .tc-btn.is-mode-active {
      background: rgba(34, 197, 94, 0.34);
      border-color: #4ade80;
      color: #dcfce7;
    }
    #tcBtnGun {
      right: 175px; bottom: 66px; width: 68px; height: 68px;
      border-radius: 50%; border-color: #facc15; color: #fef08a; font-size: 11px;
    }
    #tcBtnMsl {
      right: 254px; bottom: 84px; width: 60px; height: 60px;
      border-radius: 50%; border-color: #ef4444; color: #fecaca; font-size: 11px;
    }
    #tcBtnTurbo {
      right: 178px; bottom: 146px; width: 62px; height: 36px;
      border-color: #f97316; color: #fed7aa;
    }
    #tcBtnMslType {
      right: 254px; bottom: 154px; width: 58px; height: 32px; font-size: 9px;
    }
    #tcBtnThrUp {
      left: 168px; bottom: 194px; width: 48px; height: 44px; font-size: 13px;
    }
    #tcBtnThrDown {
      left: 168px; bottom: 138px; width: 48px; height: 44px; font-size: 13px;
    }
    #tcModeBar {
      position: absolute; left: 16px; top: 72px; display: flex; gap: 6px; pointer-events: auto;
    }
    #tcModeBar .tc-btn { position: relative; width: 42px; height: 32px; font-size: 11px; }
    #tcSysBar {
      position: absolute; left: 162px; top: 72px; display: flex; gap: 6px; pointer-events: auto;
    }
    #tcSysBar .tc-btn { position: relative; padding: 0 9px; height: 32px; font-size: 9px; }
  `;
  document.head.appendChild(style);

  const rotateNotice = document.createElement('div');
  rotateNotice.id = 'touchRotateNotice';
  rotateNotice.innerHTML = '<div style="font-size:26px;margin-bottom:10px;">📱↻</div><div>GIRA EL DISPOSITIVO A HORIZONTAL<br><span style="font-size:10px;color:#94a3b8;">LANDSCAPE MODE REQUIRED</span></div>';
  document.body.appendChild(rotateNotice);

  const overlay = document.createElement('div');
  overlay.id = 'touchControlsOverlay';
  overlay.className = 'hidden';
  overlay.innerHTML = `
    <div id="tcModeBar">
      <button type="button" class="tc-btn" id="tcModeF">F</button>
      <button type="button" class="tc-btn" id="tcModeG">G</button>
      <button type="button" class="tc-btn" id="tcModeB">B</button>
    </div>
    <div id="tcSysBar">
      <button type="button" class="tc-btn" id="tcBtnChaff">CHAFF</button>
      <button type="button" class="tc-btn" id="tcBtnRev">REV</button>
      <button type="button" class="tc-btn" id="tcBtnMelee">MELEE</button>
      <button type="button" class="tc-btn" id="tcBtnStop">STOP</button>
      <button type="button" class="tc-btn" id="tcBtnPause">II</button>
    </div>
    <div class="tc-zone-left" id="tcStickZone">
      <div class="tc-stick-knob" id="tcStickKnob"></div>
    </div>
    <button type="button" class="tc-btn" id="tcBtnThrUp">▲</button>
    <button type="button" class="tc-btn" id="tcBtnThrDown">▼</button>
    <button type="button" class="tc-btn" id="tcBtnTurbo">TURBO</button>
    <button type="button" class="tc-btn" id="tcBtnMslType">POD</button>
    <button type="button" class="tc-btn" id="tcBtnMsl">MSL</button>
    <button type="button" class="tc-btn" id="tcBtnGun">GUN</button>
  `;
  document.body.appendChild(overlay);
  const stickZone = document.getElementById('tcStickZone');
  const stickKnob = document.getElementById('tcStickKnob');
  let activeStickPointer = null;
  let stickNormX = 0;
  let stickNormY = 0;

  const heldState = {
    gun: false, msl: false, turbo: false,
    thrUp: false, thrDown: false, rev: false, stop: false
  };

  function applyStickKeys(nx, ny) {
    if (typeof keys === 'undefined') return;
    const mode = (typeof currentMode !== 'undefined') ? currentMode : 'FIGHTER';
    const dead = 0.22;

    keys.ArrowLeft = false;
    keys.ArrowRight = false;
    keys.ArrowUp = heldState.thrUp && mode !== 'FIGHTER';
    keys.ArrowDown = heldState.thrDown && mode !== 'FIGHTER';
    keys.KeyA = false;
    keys.KeyD = false;
    keys.KeyW = heldState.thrUp && mode === 'FIGHTER';
    keys.KeyS = heldState.thrDown && mode === 'FIGHTER';

    if (mode === 'FIGHTER') {
      if (nx < -dead) {
        keys.ArrowLeft = true;
        if (nx < -0.68) keys.KeyA = true;
      } else if (nx > dead) {
        keys.ArrowRight = true;
        if (nx > 0.68) keys.KeyD = true;
      }
      if (ny < -dead) keys.ArrowDown = true;
      else if (ny > dead) keys.ArrowUp = true;
    } else {
      if (nx < -dead) keys.KeyA = true;
      else if (nx > dead) keys.KeyD = true;
      if (ny < -dead) keys.KeyW = true;
      else if (ny > dead) keys.KeyS = true;
    }
  }
  function updateStickFromEvent(e) {
    const rect = stickZone.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = rect.width * 0.42;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    stickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    stickNormX = dx / maxR;
    stickNormY = dy / maxR;
    applyStickKeys(stickNormX, stickNormY);
  }

  function resetStick() {
    activeStickPointer = null;
    stickNormX = 0;
    stickNormY = 0;
    stickKnob.style.transform = 'translate(0px, 0px)';
    applyStickKeys(0, 0);
  }

  stickZone.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    activeStickPointer = e.pointerId;
    stickZone.setPointerCapture(e.pointerId);
    updateStickFromEvent(e);
  });
  stickZone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== activeStickPointer) return;
    e.preventDefault();
    updateStickFromEvent(e);
  });
  const endStick = (e) => {
    if (e.pointerId !== activeStickPointer) return;
    resetStick();
  };
  stickZone.addEventListener('pointerup', endStick);
  stickZone.addEventListener('pointercancel', endStick);
  function bindHoldButton(el, onDown, onUp) {
    if (!el) return;
    let pid = null;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      pid = e.pointerId;
      el.setPointerCapture(e.pointerId);
      el.classList.add('is-pressed');
      onDown();
    });
    const release = (e) => {
      if (pid !== null && e.pointerId !== pid) return;
      pid = null;
      el.classList.remove('is-pressed');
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
      if (mode === 'BATTROID' && typeof triggerBattroidImpulse === 'function' && typeof keys !== 'undefined') triggerBattroidImpulse(keys);
      else if (typeof startAcceleration === 'function') startAcceleration();
    },
    () => { heldState.turbo = false; if (typeof stopAcceleration === 'function') stopAcceleration(); }
  );

  bindHoldButton(
    document.getElementById('tcBtnThrUp'),
    () => { heldState.thrUp = true; applyStickKeys(stickNormX, stickNormY); },
    () => { heldState.thrUp = false; applyStickKeys(stickNormX, stickNormY); }
  );

  bindHoldButton(
    document.getElementById('tcBtnThrDown'),
    () => { heldState.thrDown = true; applyStickKeys(stickNormX, stickNormY); },
    () => { heldState.thrDown = false; applyStickKeys(stickNormX, stickNormY); }
  );

  bindHoldButton(
    document.getElementById('tcBtnRev'),
    () => { heldState.rev = true; if (typeof startReverseGerwalk === 'function') startReverseGerwalk(); },
    () => { heldState.rev = false; if (typeof stopReverseGerwalk === 'function') stopReverseGerwalk(); }
  );

  bindHoldButton(
    document.getElementById('tcBtnStop'),
    () => {
      heldState.stop = true;
      if (typeof keyboardHeldActions !== 'undefined') keyboardHeldActions.add('brake');
      if (typeof keys !== 'undefined') keys.KeyX = true;
      if (typeof triggerFullStop === 'function') triggerFullStop();
    },
    () => {
      heldState.stop = false;
      if (typeof keyboardHeldActions !== 'undefined') keyboardHeldActions.delete('brake');
      if (typeof keys !== 'undefined') keys.KeyX = false;
    }
  );

  const bindTap = (id, fn) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault(); el.classList.add('is-pressed'); fn();
      setTimeout(() => el.classList.remove('is-pressed'), 120);
    });
  };
  bindTap('tcModeF', () => { if (typeof transformTo === 'function') transformTo('FIGHTER'); });
  bindTap('tcModeG', () => { if (typeof transformTo === 'function') transformTo('GERWALK'); });
  bindTap('tcModeB', () => { if (typeof transformTo === 'function') transformTo('BATTROID'); });
  bindTap('tcBtnMslType', () => { if (typeof cycleMissileType === 'function') cycleMissileType(); });
  bindTap('tcBtnChaff', () => { if (typeof deployChaff === 'function' && typeof scene !== 'undefined' && typeof playerContainer !== 'undefined') deployChaff(scene, playerContainer); });
  bindTap('tcBtnMelee', () => { if (typeof triggerGunpodMelee === 'function') triggerGunpodMelee(); });
  bindTap('tcBtnPause', () => { if (typeof togglePause === 'function') togglePause(); });
  const btnF = document.getElementById('tcModeF');
  const btnG = document.getElementById('tcModeG');
  const btnB = document.getElementById('tcModeB');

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
      const m = (typeof currentMode !== 'undefined') ? currentMode : 'FIGHTER';
      if (btnF) btnF.classList.toggle('is-mode-active', m === 'FIGHTER');
      if (btnG) btnG.classList.toggle('is-mode-active', m === 'GERWALK');
      if (btnB) btnB.classList.toggle('is-mode-active', m === 'BATTROID');
    } else if (activeStickPointer !== null) {
      resetStick();
    }
  }

  setInterval(syncTouchOverlayVisibility, 120);
})();
