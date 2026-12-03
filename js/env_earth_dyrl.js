const DYRL_ORBIT_ASSETS = {
  earthTexture: './textures/earth.webp',
  meltranShips: [
    { url: './models/MeltranLargeBattleShip.glb', scale: 25, role: 'BATTLESHIP' },
    { url: './models/MeltranGunboat.glb', scale: 29.2, role: 'GUNBOAT' }
  ],
    zentranShips: [
    { url: './models/ThuverlSalan.glb', scale: 12.1, role: 'BATTLESHIP' },
    { url: './models/QuiltraQueleual.glb', scale: 14.8, role: 'LANDING_SHIP' },
    { url: './models/NupetietVergnitzs.glb', scale: 14.9, role: 'FLAGSHIP' },
    { url: './models/QueadolMagdomilla.glb', scale: 10.2, role: 'COMMAND_CRUISER' }
  ],
  playerVf1s: null,
  meltranArmor: null,
  zentranArmor: null
};

let earthOrbitPlanetGroup = null;
let earthCloudMesh = null;
let dyrlMeltranInstMesh = null;
let dyrlZentranInstMesh = null;
const dyrlCapitalShips = [];
const dyrlLaserBeams = [];
let dyrlLaserTimer = 0;

const EARTH_CENTER = new THREE.Vector3(0, -2900, -8200);
const EARTH_RADIUS = 3200;
const EARTH_SUN_DIR = new THREE.Vector3(520, 210, 140).normalize();

function buildEarthOrbitPlanet(targetGroup) {
  earthOrbitPlanetGroup = new THREE.Group();
  earthOrbitPlanetGroup.position.copy(EARTH_CENTER);
  earthOrbitPlanetGroup.rotation.z = 0.22;
  earthOrbitPlanetGroup.rotation.x = 0.14;
  targetGroup.add(earthOrbitPlanetGroup);

  const texLoader = new THREE.TextureLoader();
  const earthTex = texLoader.load(DYRL_ORBIT_ASSETS.earthTexture);
  earthTex.colorSpace = THREE.SRGBColorSpace;
  earthTex.anisotropy = 4;

  const earthGeo = new THREE.SphereGeometry(EARTH_RADIUS, 48, 32);
  const earthMat = new THREE.MeshStandardMaterial({
    map: earthTex, roughness: 0.78, metalness: 0.05, fog: false
  });
  earthOrbitPlanetGroup.add(new THREE.Mesh(earthGeo, earthMat));
}

function createMeltranPlaceholderGeometry() {
  const geo = new THREE.ConeGeometry(1.0, 6.2, 6);
  geo.rotateX(Math.PI / 2);
  geo.scale(1.35, 0.42, 1.0);
  return geo;
}

function createZentranPlaceholderGeometry() {
  const geo = new THREE.CapsuleGeometry(0.85, 4.6, 4, 8);
  geo.rotateX(Math.PI / 2);
  geo.scale(1.15, 0.72, 1.0);
  return geo;
}

function createPlaceholderCapitalShip(faction) {
  const isMeltran = faction === 'MELTRAN';
  const group = new THREE.Group();
  const geo = isMeltran ? createMeltranPlaceholderGeometry() : createZentranPlaceholderGeometry();
  const mat = new THREE.MeshStandardMaterial({
    color: isMeltran ? 0x94a3b8 : 0x475569,
    roughness: 0.55, metalness: 0.35
  });
  
  const hull = new THREE.Mesh(geo, mat);
  hull.scale.set(56, 56, 56);
  group.add(hull);

  const prefix = isMeltran ? 'Mel-Laser ' : 'Zent-Laser ';
  for (let i = 1; i <= 6; i++) {
    const empty = new THREE.Object3D();
    empty.name = prefix + i;
    empty.position.set((i % 2 === 0 ? 1 : -1) * 28, 8, (i - 3.5) * 44);
    group.add(empty);
  }
  
  return group;
}

const dyrlBgMeltranShips = [];
const dyrlBgZentranShips = [];

function dedupeShipMaterials(rootScene) {
  const isIntegratedGpu = (typeof hwProfile === 'undefined' || hwProfile.tier !== 'HIGH');
  const matPool = new Map();
  const normalizeMat = (m) => {
    if (!m) return m;
    const texKey = m.map ? ('tex:' + (m.map.uuid || (m.map.image && m.map.image.src) || m.map.id))
                         : ('col:' + (m.color ? m.color.getHexString() : 'ffffff'));
    if (matPool.has(texKey)) return matPool.get(texKey);
    let finalMat = m;
    if (isIntegratedGpu && m.isMeshStandardMaterial) {
      finalMat = new THREE.MeshLambertMaterial({
        map: m.map || null,
        color: m.color ? m.color.clone() : new THREE.Color(0xffffff),
        emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0x000000),
        emissiveMap: m.emissiveMap || null,
        side: m.side
      });
    }
    finalMat.transparent = false;
    finalMat.alphaTest = 0.5;
    finalMat.opacity = 1.0;
    finalMat.depthWrite = true;
    finalMat.needsUpdate = true;
    matPool.set(texKey, finalMat);
    return finalMat;
  };
  rootScene.traverse((child) => {
    if (!child.isMesh || !child.material) return;
    if (Array.isArray(child.material)) {
      child.material = child.material.map(normalizeMat);
    } else {
      child.material = normalizeMat(child.material);
    }
  });
}

function buildMassiveOrbitFleets(targetGroup) {
  const isIntegratedGpu = (typeof hwProfile === 'undefined' || hwProfile.tier !== 'HIGH');
  const countPerSide = isIntegratedGpu ? 50 : 150;
  const dummy = new THREE.Object3D();
  dyrlBgMeltranShips.length = 0;
  dyrlBgZentranShips.length = 0;

  const melGeo = createMeltranPlaceholderGeometry();
  const melMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.6, metalness: 0.3 });
  dyrlMeltranInstMesh = new THREE.InstancedMesh(melGeo, melMat, countPerSide);
  dyrlMeltranInstMesh.frustumCulled = false;

  const zentGeo = createZentranPlaceholderGeometry();
  const zentMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65, metalness: 0.25 });
  dyrlZentranInstMesh = new THREE.InstancedMesh(zentGeo, zentMat, countPerSide);
  dyrlZentranInstMesh.frustumCulled = false;

    const placedHulls = [];
  const isClearOfAll = (pos, radius) => {
    if (pos.distanceTo(EARTH_CENTER) < EARTH_RADIUS + radius + 550) return false;
    for (let j = 0; j < placedHulls.length; j++) {
      const other = placedHulls[j];
      const minGap = radius + other.r + 380;
      if (pos.distanceToSquared(other.pos) < minGap * minGap) return false;
    }
    return true;
  };

  const pickShipScale = () => {
    const r = Math.random();
    if (r < 0.72) return 22 + Math.random() * 10;
    if (r < 0.94) return 36 + Math.random() * 12;
    return 52 + Math.random() * 16;
  };

  for (let i = 0; i < countPerSide; i++) {
    const ms = pickShipScale();
    const mRad = ms * 4.5;
    let mPos = new THREE.Vector3();
    for (let tries = 0; tries < 50; tries++) {
      mPos.set(-1650 - Math.random() * 6800, 450 + (Math.random() - 0.35) * 3200, -3400 - Math.random() * 6800);
      if (isClearOfAll(mPos, mRad)) break;
    }
    placedHulls.push({ pos: mPos.clone(), r: mRad });
    const mRoll = (Math.random() - 0.5) * 0.42;
    const mPitch = (Math.random() - 0.5) * 0.22;
    dyrlBgMeltranShips.push({ faction: 'MELTRAN', pos: mPos.clone(), target: null, relScale: ms / 38, roll: mRoll, pitch: mPitch });
    dummy.position.copy(mPos);
    dummy.lookAt(1400, mPos.y * 0.85, mPos.z);
    dummy.rotateZ(mRoll);
    dummy.rotateX(mPitch);
    dummy.scale.set(ms, ms, ms);
    dummy.updateMatrix();
    dyrlMeltranInstMesh.setMatrixAt(i, dummy.matrix);

    const zs = pickShipScale();
    const zRad = zs * 4.5;
    let zPos = new THREE.Vector3();
    for (let tries = 0; tries < 50; tries++) {
      zPos.set(1650 + Math.random() * 6800, 450 + (Math.random() - 0.35) * 3200, -3400 - Math.random() * 6800);
      if (isClearOfAll(zPos, zRad)) break;
    }
    placedHulls.push({ pos: zPos.clone(), r: zRad });
    const zRoll = (Math.random() - 0.5) * 0.42;
    const zPitch = (Math.random() - 0.5) * 0.22;
    dyrlBgZentranShips.push({ faction: 'ZENTRAN', pos: zPos.clone(), target: null, relScale: zs / 38, roll: zRoll, pitch: zPitch });
    dummy.position.copy(zPos);
    dummy.lookAt(-1400, zPos.y * 0.85, zPos.z);
    dummy.rotateZ(zRoll);
    dummy.rotateX(zPitch);
    dummy.scale.set(zs, zs, zs);
    dummy.updateMatrix();
    dyrlZentranInstMesh.setMatrixAt(i, dummy.matrix);
  }  

  dyrlBgMeltranShips.forEach(s => {
    s.target = dyrlBgZentranShips.reduce((best, c) => s.pos.distanceToSquared(c.pos) < s.pos.distanceToSquared(best.pos) ? c : best, dyrlBgZentranShips[0]).pos;
  });
  dyrlBgZentranShips.forEach(s => {
    s.target = dyrlBgMeltranShips.reduce((best, c) => s.pos.distanceToSquared(c.pos) < s.pos.distanceToSquared(best.pos) ? c : best, dyrlBgMeltranShips[0]).pos;
  });

    dyrlMeltranInstMesh.instanceMatrix.needsUpdate = true;
  dyrlZentranInstMesh.instanceMatrix.needsUpdate = true;
  targetGroup.add(dyrlMeltranInstMesh, dyrlZentranInstMesh);

  if (typeof THREE.GLTFLoader === 'function' && DYRL_ORBIT_ASSETS.meltranShips.length > 0) {
    const bgLoader = new THREE.GLTFLoader();
    const splitPoint = Math.floor(dyrlBgMeltranShips.length * 0.22);
    DYRL_ORBIT_ASSETS.meltranShips.forEach((entry, mIdx) => {
      const url = typeof entry === 'string' ? entry : entry.url;
      const baseScale = (entry && entry.scale) ? entry.scale : 25;
      bgLoader.load(url, (gltf) => {
        if (mIdx === 0 && dyrlMeltranInstMesh && dyrlMeltranInstMesh.parent) {
          dyrlMeltranInstMesh.parent.remove(dyrlMeltranInstMesh);
        }
        const startIdx = (mIdx === 0) ? 0 : splitPoint;
        const endIdx = (mIdx === 0) ? splitPoint : dyrlBgMeltranShips.length;
        const sliceShips = dyrlBgMeltranShips.slice(startIdx, endIdx);
        if (!sliceShips.length) return;
                if (gltf.animations && gltf.animations[0]) {
          const tmpMixer = new THREE.AnimationMixer(gltf.scene);
          const tmpAct = tmpMixer.clipAction(gltf.animations[0]);
          tmpAct.play();
          tmpMixer.setTime(0);
        }
        dedupeShipMaterials(gltf.scene);
        gltf.scene.updateMatrixWorld(true);
        const combinedMat4 = new THREE.Matrix4();


        gltf.scene.traverse((child) => {
          if (!child.isMesh || !child.geometry) return;
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          const groups = (child.geometry.groups && child.geometry.groups.length > 0)
            ? child.geometry.groups
            : [{ start: 0, count: Infinity, materialIndex: 0 }];

          groups.forEach((grp) => {
            const mat = mats[grp.materialIndex || 0];
            if (!mat) return;
            const subGeo = child.geometry.clone();
            subGeo.clearGroups();
            if (grp.count !== Infinity) subGeo.setDrawRange(grp.start, grp.count);
            const inst = new THREE.InstancedMesh(subGeo, mat, sliceShips.length);
            inst.frustumCulled = false;
            sliceShips.forEach((s, idx) => {
              const sc = baseScale * (s.relScale || 1.0);
              dummy.position.copy(s.pos);
              dummy.lookAt(1400, s.pos.y * 0.85, s.pos.z);
              dummy.rotateZ(s.roll || 0);
              dummy.rotateX(s.pitch || 0);
              dummy.scale.set(sc, sc, sc);
              dummy.updateMatrix();
              combinedMat4.multiplyMatrices(dummy.matrix, child.matrixWorld);
              inst.setMatrixAt(idx, combinedMat4);
            });
            inst.instanceMatrix.needsUpdate = true;
            targetGroup.add(inst);
          });
        });
      });
    });
  }

  if (typeof THREE.GLTFLoader === 'function' && DYRL_ORBIT_ASSETS.zentranShips.length > 0) {
    const zBgLoader = new THREE.GLTFLoader();
    const zTotalModels = DYRL_ORBIT_ASSETS.zentranShips.length;
    const zChunkSize = Math.floor(dyrlBgZentranShips.length / zTotalModels);

    DYRL_ORBIT_ASSETS.zentranShips.forEach((entry, zIdx) => {
      const url = typeof entry === 'string' ? entry : entry.url;
      const baseScale = (entry && entry.scale) ? entry.scale : 12.1;
      zBgLoader.load(url, (gltf) => {
        if (zIdx === 0 && dyrlZentranInstMesh && dyrlZentranInstMesh.parent) {
          dyrlZentranInstMesh.parent.remove(dyrlZentranInstMesh);
        }
        const startIdx = zIdx * zChunkSize;
        const endIdx = (zIdx === zTotalModels - 1) ? dyrlBgZentranShips.length : (startIdx + zChunkSize);
        const sliceShips = dyrlBgZentranShips.slice(startIdx, endIdx);
        if (!sliceShips.length) return;

        if (gltf.animations && gltf.animations[0]) {
          const tmpMixer = new THREE.AnimationMixer(gltf.scene);
          tmpMixer.clipAction(gltf.animations[0]).play();
          tmpMixer.setTime(0);
        }
        dedupeShipMaterials(gltf.scene);
        gltf.scene.updateMatrixWorld(true);
        const combinedMat4 = new THREE.Matrix4();

                gltf.scene.traverse((child) => {
          if (!child.isMesh || !child.geometry) return;
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          const groups = (child.geometry.groups && child.geometry.groups.length > 0)
            ? child.geometry.groups
            : [{ start: 0, count: Infinity, materialIndex: 0 }];

          groups.forEach((grp) => {
            const mat = mats[grp.materialIndex || 0];
            if (!mat) return;
            const subGeo = child.geometry.clone();
            subGeo.clearGroups();
            if (grp.count !== Infinity) subGeo.setDrawRange(grp.start, grp.count);
            const inst = new THREE.InstancedMesh(subGeo, mat, sliceShips.length);
            inst.frustumCulled = false;
            sliceShips.forEach((s, idx) => {
              const sc = baseScale * (s.relScale || 1.0);
              dummy.position.copy(s.pos);
              dummy.lookAt(-1400, s.pos.y * 0.85, s.pos.z);
              dummy.rotateZ(s.roll || 0);
              dummy.rotateX(s.pitch || 0);
              dummy.scale.set(sc, sc, sc);
              dummy.updateMatrix();
              combinedMat4.multiplyMatrices(dummy.matrix, child.matrixWorld);
              inst.setMatrixAt(idx, combinedMat4);
            });
            inst.instanceMatrix.needsUpdate = true;
            targetGroup.add(inst);
          });
        });
      });
    });
  }
}


let dyrlActiveGunboatsCount = 0;

function registerCapitalShipMuzzles(shipObj, faction, mixer, clip, role) {
  const prefix = faction === 'MELTRAN' ? 'Mel-Laser' : 'Zent-Laser';
  const muzzles = [];
  const muzzleWorldPositions = [];
  let mainCannonNode = null;
  shipObj.updateMatrixWorld(true);
  shipObj.traverse((node) => {
    if (!node.name) return;
    if (node.name.indexOf(prefix) === 0) {
      muzzles.push(node);
      const wp = new THREE.Vector3();
      node.getWorldPosition(wp);
      muzzleWorldPositions.push(wp);
    }
    if (node.name === 'Mel-Cannon' || node.name === 'Mel-Canon') mainCannonNode = node;
  });


  let action = null;
  if (mixer && clip) {
    action = mixer.clipAction(clip);
    action.setLoop(THREE.LoopOnce);
    action.clampWhenFinished = true;
  }

  if (typeof window._dyrlSkippedGunboatIdx !== 'number') {
    window._dyrlSkippedGunboatIdx = Math.floor(Math.random() * 4);
  }
  const isGunboatWithCannon = (role === 'GUNBOAT' && Boolean(mainCannonNode));
  const isSelectedGunboat = isGunboatWithCannon && (dyrlActiveGunboatsCount !== window._dyrlSkippedGunboatIdx);
  if (isGunboatWithCannon) dyrlActiveGunboatsCount++;


    dyrlCapitalShips.push({
    faction,
    mesh: shipObj,
    muzzles,
    muzzleWorldPositions,
    mainCannon: mainCannonNode,
    mixer,
    action,
    isCannonGunboat: isSelectedGunboat,
    cannonState: 'IDLE',
    cannonTimer: 3.0 + Math.random() * 8.0,
    chargeOrb: null,
    arcTimer: 0,
    animCooldown: 2.0 + Math.random() * 4.5
  });
}
function buildCapitalFleetEngagement(targetGroup) {
  dyrlCapitalShips.length = 0;
  dyrlActiveGunboatsCount = 0;
  const loader = (typeof THREE.GLTFLoader === 'function') ? new THREE.GLTFLoader() : null;

  for (let i = 0; i < 8; i++) {
    const classScale = (i === 2 || i === 6) ? 1.25 : ((i % 2 === 0) ? 0.85 : 1.0);
    const melPos = new THREE.Vector3(-1550 - (i % 3) * 850, 520 + ((i % 4) - 1.5) * 580, -3500 - i * 760);
    const zentPos = new THREE.Vector3(1550 + (i % 3) * 850, 520 + ((i % 4) - 1.5) * 580, -3500 - i * 760);


    const mountShip = (faction, pos, lookTarget, modelList) => {
      const entry = (modelList && modelList.length > 0) ? modelList[i % modelList.length] : null;
      const url = entry ? (typeof entry === 'string' ? entry : entry.url) : null;
      const baseScale = (entry && typeof entry === 'object' && entry.scale) ? entry.scale : 1.0;
      const role = (entry && typeof entry === 'object' && entry.role) ? entry.role : 'STANDARD';

    if (url && loader) {
        loader.load(url, (gltf) => {
          dedupeShipMaterials(gltf.scene);
          const model = gltf.scene;
          model.position.copy(pos);
          model.lookAt(lookTarget);
          model.scale.setScalar(baseScale * classScale);
          targetGroup.add(model);
          const clip = gltf.animations && gltf.animations[0];
          const mixer = clip ? new THREE.AnimationMixer(model) : null;
          registerCapitalShipMuzzles(model, faction, mixer, clip, role);
        });
      } else {
        const ship = createPlaceholderCapitalShip(faction);
        ship.position.copy(pos);
        ship.lookAt(lookTarget);
        ship.scale.setScalar(classScale);
        targetGroup.add(ship);
        registerCapitalShipMuzzles(ship, faction, null, null, 'STANDARD');
      }
    };

    mountShip('MELTRAN', melPos, zentPos, DYRL_ORBIT_ASSETS.meltranShips);
    mountShip('ZENTRAN', zentPos, melPos, DYRL_ORBIT_ASSETS.zentranShips);
  }
}


const dyrlLaserCoreGeo = new THREE.CylinderGeometry(1.1, 1.1, 1, 5);
dyrlLaserCoreGeo.rotateX(Math.PI / 2);
const dyrlLaserGlowGeo = new THREE.CylinderGeometry(2.8, 2.8, 1, 6);
dyrlLaserGlowGeo.rotateX(Math.PI / 2);

const dyrlCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false });
const dyrlMeltranLaserMat = new THREE.MeshBasicMaterial({
  color: 0x39ff14, transparent: true, opacity: 0.58, depthWrite: false, fog: false, toneMapped: false
});
const dyrlZentranLaserMat = new THREE.MeshBasicMaterial({
  color: 0x00f5ff, transparent: true, opacity: 0.58, depthWrite: false, fog: false, toneMapped: false
});
const dyrlChargeArcMat = new THREE.MeshBasicMaterial({
  color: 0xff5500, transparent: true, opacity: 0.85, depthWrite: false, fog: false, toneMapped: false
});

const dyrlBeamPool = [];
let dyrlBeamCursor = 0;

function getPooledDyrlBeam(targetGroup, pStart, pEnd, mat, thickness) {
  const dist = pStart.distanceTo(pEnd);
  if (dist < 0.2 || !targetGroup) return null;
  if (dyrlBeamPool.length === 0) {
    for (let k = 0; k < 96; k++) {
      const m = new THREE.Mesh(dyrlLaserGlowGeo, dyrlMeltranLaserMat);
      m.visible = false;
      m.frustumCulled = false;
      targetGroup.add(m);
      dyrlBeamPool.push({ mesh: m, hitPos: new THREE.Vector3(), life: 0, exploded: true });
    }
  }
  const slot = dyrlBeamPool[dyrlBeamCursor];
  dyrlBeamCursor = (dyrlBeamCursor + 1) % dyrlBeamPool.length;
  const w = thickness || 1.0;
  slot.mesh.material = mat;
  slot.mesh.position.copy(pStart).lerp(pEnd, 0.5);
  slot.mesh.lookAt(pEnd);
  slot.mesh.scale.set(w, w, dist);
  slot.mesh.visible = true;
  return slot;
}

function spawnDyrlBentLaser(targetGroup, origin, target, faction) {
  const mat = (faction === 'MELTRAN') ? dyrlMeltranLaserMat : dyrlZentranLaserMat;
  const useBend = Math.random() < 0.16;

  if (useBend) {
    const dir = target.clone().sub(origin).normalize();
    const ortho = new THREE.Vector3((Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5)).normalize();
    const bendDir = dir.clone().addScaledVector(ortho, 1.0).normalize();
    const bendDist = 18 + Math.random() * 24;
    const elbow = origin.clone().addScaledVector(bendDir, bendDist);

    const s1 = getPooledDyrlBeam(targetGroup, origin, elbow, mat, 1.0);
    if (s1) { s1.life = 0.24; s1.exploded = true; }
    const s2 = getPooledDyrlBeam(targetGroup, elbow, target, mat, 1.0);
    if (s2) { s2.hitPos.copy(target); s2.life = 0.24; s2.exploded = false; }
  } else {
    const s = getPooledDyrlBeam(targetGroup, origin, target, mat, 1.0);
    if (s) { s.hitPos.copy(target); s.life = 0.24; s.exploded = false; }
  }
}


let dyrlStarfieldPoints = null;

function buildDyrlDeepStarfield(targetGroup) {
  const starCount = 4500;
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);
  const palette = [0xffffff, 0xe0f2fe, 0xfef08a, 0xbae6fd];
  const tmpCol = new THREE.Color();

  for (let i = 0; i < starCount; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    const r = 16500 + Math.random() * 4500;
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);

    tmpCol.setHex(palette[i % palette.length]);
    const bright = 0.55 + Math.random() * 0.45;
    colors[i * 3] = tmpCol.r * bright;
    colors[i * 3 + 1] = tmpCol.g * bright;
    colors[i * 3 + 2] = tmpCol.b * bright;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: 28, sizeAttenuation: true, vertexColors: true, fog: false, toneMapped: false
  });
  dyrlStarfieldPoints = new THREE.Points(geo, mat);
  dyrlStarfieldPoints.frustumCulled = false;
  targetGroup.add(dyrlStarfieldPoints);
}

function buildEarthOrbitDyrlEnvironment(scene, targetGroup) {
  scene.background = new THREE.Color(0x01030a);
  scene.fog = new THREE.FogExp2(0x030816, 0.000018);
  if (typeof camera !== 'undefined' && camera) {
    camera.far = 24000;
    camera.updateProjectionMatrix();
  }

  if (typeof dirLight !== 'undefined' && dirLight) {
    dirLight.position.copy(EARTH_SUN_DIR).multiplyScalar(650);
    dirLight.color.setHex(0xfffbeb);
    dirLight.intensity = 1.85;
  }
  if (typeof ambientLight !== 'undefined' && ambientLight) {
    ambientLight.color.setHex(0x1e3a5f);
    ambientLight.intensity = 0.28;
  }
  if (typeof hemiLight !== 'undefined' && hemiLight) {
    hemiLight.color.setHex(0x38bdf8);
    hemiLight.groundColor.setHex(0x020617);
    hemiLight.intensity = 0.32;
  }

  buildDyrlDeepStarfield(targetGroup);
  if (typeof buildSaturn3DSunCorona === 'function') buildSaturn3DSunCorona(targetGroup);

  buildEarthOrbitPlanet(targetGroup);
  buildMassiveOrbitFleets(targetGroup);
  buildCapitalFleetEngagement(targetGroup);
}
const _tmpMuzzlePos = new THREE.Vector3();
let dyrlMidAirExpTimer = 0;

function updateEarthOrbitDyrlEnvironment(delta) {
  if (earthOrbitPlanetGroup && earthOrbitPlanetGroup.children.length > 0) {
    earthOrbitPlanetGroup.children[0].rotation.y += 0.006 * delta;
  }

    if (typeof saturnSunMesh !== 'undefined' && saturnSunMesh && typeof camera !== 'undefined' && camera) {
    saturnSunMesh.position.copy(camera.position).addScaledVector(EARTH_SUN_DIR, 2000);
    saturnSunMesh.quaternion.copy(camera.quaternion);
  }
  if (dyrlStarfieldPoints && typeof camera !== 'undefined' && camera) {
    dyrlStarfieldPoints.position.copy(camera.position);
  }


const spawnGunboatElectricArc = (ship, progress) => {
    if (!ship.mainCannon || !ship.mesh.parent) return;
    const shipScale = ship.mesh.scale.x || 29.2;

    const frontZ = 2.15 + progress * 2.50; // Avanza desde Mel-Cannon hasta la punta de los rieles
    const zPos = 2.05 + Math.random() * Math.max(0.25, frontZ - 2.05);
    const halfSpan = 0.42 + ((zPos - 2.0) / 2.65) * 0.28;
    const yBase = 0.34 + (Math.random() - 0.5) * 0.14;

    const zRight = zPos + (Math.random() - 0.5) * 0.55; // Permite cruces en V/diagonal como en la película
    const pLeft = new THREE.Vector3(-halfSpan, yBase, zPos).applyMatrix4(ship.mesh.matrixWorld);
    const pRight = new THREE.Vector3(halfSpan, yBase, zRight).applyMatrix4(ship.mesh.matrixWorld);

    const jitter = (0.04 + progress * 0.14) * shipScale;
    const j1 = new THREE.Vector3((Math.random() - 0.5) * 0.3 * jitter, (Math.random() - 0.5) * jitter, (Math.random() - 0.5) * jitter);
    const j2 = new THREE.Vector3((Math.random() - 0.5) * 0.3 * jitter, (Math.random() - 0.5) * jitter, (Math.random() - 0.5) * jitter);

    const pMid1 = pLeft.clone().lerp(pRight, 0.35).add(j1);
    const pMid2 = pLeft.clone().lerp(pRight, 0.70).add(j2);

    const thickness = 0.14;
    const s1 = getPooledDyrlBeam(ship.mesh.parent, pLeft, pMid1, dyrlChargeArcMat, thickness);
    if (s1) { s1.life = 0.09; s1.exploded = true; }
    const s2 = getPooledDyrlBeam(ship.mesh.parent, pMid1, pMid2, dyrlChargeArcMat, thickness);
    if (s2) { s2.life = 0.09; s2.exploded = true; }
    const s3 = getPooledDyrlBeam(ship.mesh.parent, pMid2, pRight, dyrlChargeArcMat, thickness);
    if (s3) { s3.life = 0.09; s3.exploded = true; }
  };
 
  
  for (let i = 0; i < dyrlCapitalShips.length; i++) {
    const ship = dyrlCapitalShips[i];
    if (ship.mixer) ship.mixer.update(delta);

    if (ship.isCannonGunboat && ship.action) {
      if (ship.cannonState === 'IDLE') {
        ship.cannonTimer -= delta;
        if (ship.cannonTimer <= 0) {
          ship.cannonState = 'OPENING';
          ship.action.paused = false;
          ship.action.timeScale = 1;
          ship.action.reset().play();
          ship.cannonTimer = ship.action.getClip().duration || 2.0;
        }
      } else if (ship.cannonState === 'OPENING') {
        ship.cannonTimer -= delta;
        if (ship.cannonTimer <= 0) {
          ship.cannonState = 'CHARGING';
          ship.cannonTimer = 30.0;
          ship.arcTimer = 0;
                  if (!ship.chargeOrb && ship.mainCannon) {
            const orbGeo = new THREE.SphereGeometry(0.06, 12, 12);
            const orbMat = new THREE.MeshBasicMaterial({ color: 0xff5500, fog: false, toneMapped: false });
            ship.chargeOrb = new THREE.Mesh(orbGeo, orbMat);
            ship.mainCannon.add(ship.chargeOrb);
          }
          if (ship.chargeOrb) ship.chargeOrb.visible = true;
        }
      } else if (ship.cannonState === 'CHARGING') {
        ship.cannonTimer -= delta;
        const progress = Math.max(0, Math.min(1, 1 - (ship.cannonTimer / 30.0)));
        if (ship.chargeOrb) {
          const pulse = (0.25 + progress * 1.15) * (0.85 + Math.sin(performance.now() * 0.03) * 0.2);
          ship.chargeOrb.scale.setScalar(pulse);
        }
        ship.arcTimer -= delta;
        const arcInterval = Math.max(0.035, 0.16 - progress * 0.12);
        if (ship.arcTimer <= 0) {
          ship.arcTimer = arcInterval;
          const strands = 2 + Math.floor(progress * 4);
          for (let k = 0; k < strands; k++) spawnGunboatElectricArc(ship, progress);
        }
  
                if (ship.cannonTimer <= 0) {
          if (ship.chargeOrb) ship.chargeOrb.visible = false;
          if (ship.mainCannon && ship.mesh.parent) {
            ship.mesh.updateMatrixWorld(true);
            const pFire = new THREE.Vector3();
            ship.mainCannon.getWorldPosition(pFire);
            const straightEnd = new THREE.Vector3(0, 0.42, 165).applyMatrix4(ship.mesh.matrixWorld);
            const megaBeam = getPooledDyrlBeam(ship.mesh.parent, pFire, straightEnd, dyrlMeltranLaserMat, 4.2);
            if (megaBeam) { megaBeam.hitPos.copy(straightEnd); megaBeam.life = 0.65; megaBeam.exploded = false; }
          }

          ship.cannonState = 'CLOSING';
          ship.action.paused = false;
          ship.action.timeScale = -1;
          ship.action.play();
          ship.cannonTimer = ship.action.getClip().duration || 2.0;
        }
      } else if (ship.cannonState === 'CLOSING') {
        ship.cannonTimer -= delta;
        if (ship.cannonTimer <= 0) {
          ship.cannonState = 'IDLE';
          ship.cannonTimer = 10.0 + Math.random() * 12.0;
        }
      }
        } else if (ship.action && !ship.mainCannon) {
      ship.animCooldown -= delta;
      if (ship.animCooldown <= 0) {
        ship.action.reset().play();
        ship.animCooldown = 4.0 + Math.random() * 5.0;
      }
    }
  }

  const isIntegratedGpu = (typeof hwProfile === 'undefined' || hwProfile.tier !== 'HIGH');
  dyrlLaserTimer += delta;
  if (dyrlLaserTimer >= (isIntegratedGpu ? 0.085 : 0.055) && dyrlCapitalShips.length >= 2) {
    dyrlLaserTimer = 0;
    const shooter = dyrlCapitalShips[Math.floor(Math.random() * dyrlCapitalShips.length)];
    let victim = null;
    let bestDistSq = Infinity;
    for (let k = 0; k < dyrlCapitalShips.length; k++) {
      const cand = dyrlCapitalShips[k];
      if (cand.faction === shooter.faction) continue;
      const dSq = shooter.mesh.position.distanceToSquared(cand.mesh.position);
      if (dSq < bestDistSq) { bestDistSq = dSq; victim = cand; }
    }
    const mList = shooter.muzzleWorldPositions;
    if (mList && mList.length > 0 && victim && shooter.mesh.parent) {
      const shots = isIntegratedGpu ? 1 : 2;
      for (let s = 0; s < shots; s++) {
        const mPos = mList[Math.floor(Math.random() * mList.length)];
        const hitPt = victim.mesh.position.clone().add(
          new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 18)
        );
        spawnDyrlBentLaser(shooter.mesh.parent, mPos, hitPt, shooter.faction);
      }

      const bgPool = (Math.random() < 0.5) ? dyrlBgMeltranShips : dyrlBgZentranShips;
      if (bgPool.length > 0) {
        const bgShip = bgPool[Math.floor(Math.random() * bgPool.length)];
        if (bgShip && bgShip.target) {
          const hitBg = bgShip.target.clone().add(
            new THREE.Vector3((Math.random() - 0.5) * 24, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 24)
          );
          spawnDyrlBentLaser(shooter.mesh.parent, bgShip.pos, hitBg, bgShip.faction);
        }
      }
    }
  }

  dyrlMidAirExpTimer += delta;
  if (dyrlMidAirExpTimer >= (isIntegratedGpu ? 0.22 : 0.11) && typeof spawnExplosion === 'function' && typeof scene !== 'undefined' && typeof camera !== 'undefined') {
    dyrlMidAirExpTimer = 0;
    const midPos = new THREE.Vector3(
      (Math.random() - 0.5) * 2600,
      520 + (Math.random() - 0.35) * 2200,
      -3500 - Math.random() * 5800
    );
    spawnExplosion(scene, camera, midPos, 8.5 + Math.random() * 5.5);
  }
  
    for (let i = 0; i < dyrlBeamPool.length; i++) {
    const b = dyrlBeamPool[i];
    if (!b.mesh.visible) continue;
    b.life -= delta;
    if (!b.exploded && b.life <= 0.12) {
      b.exploded = true;
      if (typeof spawnExplosion === 'function' && typeof scene !== 'undefined' && typeof camera !== 'undefined') {
        spawnExplosion(scene, camera, b.hitPos, 7.5 + Math.random() * 5.0);
      }
    }
    if (b.life <= 0) {
      b.mesh.visible = false;
    }
  }
}


