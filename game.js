import * as THREE from "https://unpkg.com/three@0.160.0/build/three.module.js";
import {
  SERVER_URL, GRAPHICS_LEVELS, CARS_CATALOG, CHARS_CATALOG,
  WEAPONS_CATALOG, MOROCCO_CITIES, CAR_COLORS
} from "./config.js";
import { loadOrBuildCar, buildFallbackCar, buildCharacterModel } from "./models3d.js";
import { buildCityScene } from "./world.js";
import { generateNPCReply } from "./npc_ai.js";
import { initOnlineSystem } from "./online.js";

const state = {
  inLobby: true,
  lobbyTab: "cars",
  coins: Number(localStorage.getItem("mg4_coins") || 200),
  ownedCars: JSON.parse(localStorage.getItem("mg4_owned_cars") || '["sedan"]'),
  equippedCar: localStorage.getItem("mg4_car") || "sedan",
  carTuningLevel: Number(localStorage.getItem("mg4_car_tune") || 0),
  ownedChars: JSON.parse(localStorage.getItem("mg4_owned_chars") || '["traveler"]'),
  equippedChar: localStorage.getItem("mg4_char") || "traveler",
  ownedWeapons: JSON.parse(localStorage.getItem("mg4_owned_weps") || '["none"]'),
  equippedWeapon: localStorage.getItem("mg4_wep") || "none",
  carColorIdx: Number(localStorage.getItem("mg4_color") || 0),
  gfxId: localStorage.getItem("mg4_gfx") || "normal",
  cityId: localStorage.getItem("mg4_city") || "ain_el_aouda",
  job: localStorage.getItem("mg4_job") || "عمل حر",
  inCar: true,
  speed: 0,
  angle: 0,
  px: 0,
  pz: 0,
  walkCycle: 0,
  cargoTarget: null,
  activeNPC: null
};

function saveState() {
  localStorage.setItem("mg4_coins", state.coins);
  localStorage.setItem("mg4_owned_cars", JSON.stringify(state.ownedCars));
  localStorage.setItem("mg4_car", state.equippedCar);
  localStorage.setItem("mg4_car_tune", state.carTuningLevel);
  localStorage.setItem("mg4_owned_chars", JSON.stringify(state.ownedChars));
  localStorage.setItem("mg4_char", state.equippedChar);
  localStorage.setItem("mg4_owned_weps", JSON.stringify(state.ownedWeapons));
  localStorage.setItem("mg4_wep", state.equippedWeapon);
  localStorage.setItem("mg4_color", state.carColorIdx);
  localStorage.setItem("mg4_gfx", state.gfxId);
  localStorage.setItem("mg4_city", state.cityId);
  localStorage.setItem("mg4_job", state.job);
}

const getCarSpec = () => CARS_CATALOG.find((c) => c.id === state.equippedCar) || CARS_CATALOG[0];
const getCharSpec = () => CHARS_CATALOG.find((c) => c.id === state.equippedChar) || CHARS_CATALOG[0];
const getWeaponSpec = () => WEAPONS_CATALOG.find((w) => w.id === state.equippedWeapon) || WEAPONS_CATALOG[0];
const getGfxSpec = () => GRAPHICS_LEVELS.find((g) => g.id === state.gfxId) || GRAPHICS_LEVELS[3];
const getCitySpec = () => MOROCCO_CITIES.find((c) => c.id === state.cityId) || MOROCCO_CITIES[0];

const canvas = document.getElementById("game-canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.4, 700);
scene.add(new THREE.HemisphereLight(0xf0f9ff, 0x475569, 0.95));

const sunLight = new THREE.DirectionalLight(0xfff7ed, 1.85);
sunLight.position.set(75, 130, 60);
scene.add(sunLight);

const worldGroup = new THREE.Group();
const npcGroup = new THREE.Group();
scene.add(worldGroup, npcGroup);

let carGroup = buildFallbackCar(getCarSpec().fallbackType, CAR_COLORS[state.carColorIdx]);
scene.add(carGroup);

const playerGroup = buildCharacterModel(getCharSpec().jacket, getCharSpec().pants);
scene.add(playerGroup);

const missionMarker = new THREE.Mesh(
  new THREE.RingGeometry(2.4, 3.6, 32),
  new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
);
missionMarker.rotation.x = -Math.PI / 2;
missionMarker.visible = false;
scene.add(missionMarker);

let npcsData = [];
let shotLine = null;
const remotePlayers = {};

function attachCarMesh(newMesh) {
  const pos = carGroup.position.clone();
  const rot = carGroup.rotation.y;
  scene.remove(carGroup);
  carGroup = newMesh;
  carGroup.position.copy(pos);
  carGroup.rotation.y = rot;
  scene.add(carGroup);
}

function applyEquippedVisuals() {
  const car = getCarSpec();
  const ch = getCharSpec();
  const wp = getWeaponSpec();
  const chosenColor = state.carColorIdx === 0 ? car.color : CAR_COLORS[state.carColorIdx];

  const immediateCar = loadOrBuildCar(car, chosenColor, (loadedMesh) => attachCarMesh(loadedMesh));
  if (immediateCar) attachCarMesh(immediateCar);

  playerGroup.userData.jacketMat.color.setHex(ch.jacket);
  playerGroup.userData.pantsMat.color.setHex(ch.pants);
  const charScale = 0.96 + (CHARS_CATALOG.indexOf(ch) * 0.05);
  playerGroup.scale.set(charScale, charScale, charScale);

  playerGroup.userData.weaponGroup.visible = wp.id !== "none";
  playerGroup.userData.weaponGroup.scale.set(1, 1, wp.id === "sniper" ? 1.55 : wp.id === "rifle" ? 1.2 : 0.75);

  document.getElementById("hud-weapon").textContent = `🔫 ${wp.name}`;
  document.getElementById("lobby-summary").textContent = `سيارة: ${car.name} | شخصية: ${ch.name} | سلاح: ${wp.name}`;
}

function applyGraphics(gfxId) {
  state.gfxId = gfxId;
  const gfx = getGfxSpec();
  renderer.setPixelRatio(gfx.pixelRatio);
  renderer.shadowMap.enabled = gfx.shadows;
  sunLight.castShadow = gfx.shadows;
  sunLight.shadow.mapSize.width = gfx.shadowSize;
  sunLight.shadow.mapSize.height = gfx.shadowSize;
  sunLight.intensity = gfx.sunIntensity;
  npcsData = buildCityScene({ scene, worldGroup, npcGroup, city: getCitySpec(), gfx, inLobby: state.inLobby });
  saveState();
  updateHUD();
  renderGraphicsModal();
}

function updateHUD() {
  document.getElementById("hud-city").textContent = getCitySpec().name;
  document.getElementById("hud-coins").textContent = state.coins;
  document.getElementById("hud-mode").textContent = state.inCar ? "🚗 راكب" : "🚶 ماشي";
  document.getElementById("hud-gfx").textContent = getGfxSpec().name;
  document.getElementById("current-job-label").textContent = state.job;
  document.getElementById("tuning-cost-label").textContent = `التكلفة: ${(state.carTuningLevel + 1) * 60} Coin`;
  document.getElementById("lobby-coins").textContent = state.coins;
}

function setBanner(msg) {
  document.getElementById("mission-banner").textContent = msg;
}

function openModal(id) {
  if (id === "graphics-modal") renderGraphicsModal();
  if (id === "cities-modal") renderCitiesModal();
  updateHUD();
  document.getElementById(id).classList.add("open");
}

function closeModal(id) {
  document.getElementById(id).classList.remove("open");
}

function renderGraphicsModal() {
  const box = document.getElementById("graphics-list");
  box.innerHTML = "";
  GRAPHICS_LEVELS.forEach((g) => {
    const btn = document.createElement("button");
    btn.className = "opt-btn" + (g.id === state.gfxId ? " selected" : "");
    btn.innerHTML = `${g.name}<small>${g.desc}</small>`;
    btn.onclick = () => applyGraphics(g.id);
    box.appendChild(btn);
  });
}

function renderCitiesModal() {
  const box = document.getElementById("cities-list");
  box.innerHTML = "";
  MOROCCO_CITIES.forEach((c) => {
    const btn = document.createElement("button");
    btn.className = "opt-btn" + (c.id === state.cityId ? " selected" : "");
    btn.innerHTML = `📍 ${c.name}<small>المغرب</small>`;
    btn.onclick = () => {
      state.cityId = c.id;
      state.px = 0; state.pz = 0; state.speed = 0;
      saveState();
      applyGraphics(state.gfxId);
      closeModal("cities-modal");
      setBanner(`وصلت إلى ${c.name}`);
    };
    box.appendChild(btn);
  });
}

function renderLobbyPanel() {
  document.getElementById("lobby-coins").textContent = state.coins;
  const panel = document.getElementById("lobby-panel");
  panel.innerHTML = "";
  const grid = document.createElement("div");
  grid.className = "shop-grid";

  const map = {
    cars:    { list: CARS_CATALOG,    owned: state.ownedCars,    eq: state.equippedCar,    type: "car" },
    chars:   { list: CHARS_CATALOG,   owned: state.ownedChars,   eq: state.equippedChar,   type: "char" },
    weapons: { list: WEAPONS_CATALOG, owned: state.ownedWeapons, eq: state.equippedWeapon, type: "weapon" }
  }[state.lobbyTab];

  map.list.forEach((item) => {
    const isOwned = map.owned.includes(item.id);
    const isEq = map.eq === item.id;
    const card = document.createElement("div");
    card.className = "item-card" + (isEq ? " equipped" : "");
    const info = map.type === "car" ? `السرعة: ${item.maxSpeed} | التسارع: ${item.accel}`
      : map.type === "char" ? `الرشاقة: ${item.walkSpeed}`
      : item.id === "none" ? "بدون سلاح" : `الضرر: ${item.damage} | المدى: ${item.range}m`;

    const btn = document.createElement("button");
    btn.className = "item-btn " + (isEq ? "" : isOwned ? "equip" : "gold");
    if (isEq) { btn.textContent = "✓ مجهز"; btn.disabled = true; }
    else if (isOwned) { btn.textContent = "تجهيز"; btn.onclick = () => equipItem(map.type, item.id); }
    else { btn.textContent = `شراء (${item.price} Coin)`; btn.onclick = () => buyItem(map.type, item); }

    card.innerHTML = `<strong>${item.name}</strong><span>${info}</span>`;
    card.appendChild(btn);
    grid.appendChild(card);
  });
  panel.appendChild(grid);
}

function buyItem(type, item) {
  if (state.coins < item.price) { alert("رصيد Coins غير كافٍ!"); return; }
  state.coins -= item.price;
  if (type === "car") { state.ownedCars.push(item.id); state.equippedCar = item.id; }
  if (type === "char") { state.ownedChars.push(item.id); state.equippedChar = item.id; }
  if (type === "weapon") { state.ownedWeapons.push(item.id); state.equippedWeapon = item.id; }
  saveState();
  applyEquippedVisuals();
  renderLobbyPanel();
  updateHUD();
}

function equipItem(type, id) {
  if (type === "car") state.equippedCar = id;
  if (type === "char") state.equippedChar = id;
  if (type === "weapon") state.equippedWeapon = id;
  saveState();
  applyEquippedVisuals();
  renderLobbyPanel();
  updateHUD();
}

const onlineClient = initOnlineSystem({
  serverUrl: SERVER_URL,
  getState: () => ({
    inLobby: state.inLobby,
    cityId: state.cityId,
    x: state.inCar ? state.px : playerGroup.position.x,
    z: state.inCar ? state.pz : playerGroup.position.z,
    angle: state.inCar ? state.angle : playerGroup.rotation.y,
    color: CAR_COLORS[state.carColorIdx],
    inCar: state.inCar,
    coins: state.coins
  }),
  onRemoteSync: (p) => {
    if (!p || state.inLobby) return;
    if (p.cityId !== state.cityId) {
      if (remotePlayers[p.id]) remotePlayers[p.id].visible = false;
      return;
    }
    if (!remotePlayers[p.id]) {
      const rc = buildFallbackCar("sedan", p.color || 0x3b82f6);
      scene.add(rc);
      remotePlayers[p.id] = rc;
    }
    remotePlayers[p.id].visible = true;
    remotePlayers[p.id].position.set(p.x, 0.16, p.z);
    remotePlayers[p.id].rotation.y = p.angle;
  },
  onRemoteRemove: (id) => {
    if (remotePlayers[id]) { scene.remove(remotePlayers[id]); delete remotePlayers[id]; }
  },
  onChatMessage: (msgObj) => {
    if (msgObj.cityId !== state.cityId) return;
    const log = document.getElementById("world-chat-log");
    log.innerHTML += `<div class="msg-npc"><strong>لاعب #${msgObj.senderId}:</strong> ${String(msgObj.text).replace(/</g, "&lt;")}</div>`;
    log.scrollTop = log.scrollHeight;
  },
  onConnectionChange: (connected) => {
    const dot = document.getElementById("online-dot");
    if (dot) dot.classList.toggle("connected", connected);
  }
});

window.gameAPI = {
  switchLobbyTab: (tab) => {
    state.lobbyTab = tab;
    ["cars", "chars", "weapons"].forEach((t) => document.getElementById("tab-" + t).classList.toggle("active", t === tab));
    renderLobbyPanel();
  },
  openModal,
  closeModal,
  cycleCarColor: () => {
    state.carColorIdx = (state.carColorIdx + 1) % CAR_COLORS.length;
    if (carGroup.userData.paintMat) carGroup.userData.paintMat.color.setHex(CAR_COLORS[state.carColorIdx]);
    saveState();
    setBanner("🎨 تم تغيير طلاء السيارة!");
  },
  enterOpenWorld: () => {
    state.inLobby = false;
    state.inCar = true;
    state.px = 0; state.pz = 0; state.speed = 0;
    playerGroup.visible = false;
    document.getElementById("lobby-screen").classList.add("hidden");
    document.getElementById("hud-layer").classList.add("active");
    applyGraphics(state.gfxId);
    applyEquippedVisuals();
  },
  returnToLobby: () => {
    state.inLobby = true;
    state.speed = 0;
    playerGroup.visible = true;
    document.getElementById("hud-layer").classList.remove("active");
    document.getElementById("lobby-screen").classList.remove("hidden");
    applyGraphics(state.gfxId);
    applyEquippedVisuals();
    renderLobbyPanel();
  },
  toggleEnterExitCar: () => {
    state.inCar = !state.inCar;
    state.speed = 0;
    if (!state.inCar) {
      playerGroup.visible = true;
      playerGroup.position.set(state.px + 2.3, 0.16, state.pz);
    } else {
      playerGroup.visible = false;
      state.px = playerGroup.position.x;
      state.pz = playerGroup.position.z;
    }
    updateHUD();
  },
  talkToNearestNPC: () => {
    if (!npcsData.length) return;
    const ax = state.inCar ? state.px : playerGroup.position.x;
    const az = state.inCar ? state.pz : playerGroup.position.z;
    let nearest = npcsData[0];
    let best = Infinity;
    npcsData.forEach((n) => {
      const d = Math.hypot(ax - n.x, az - n.z);
      if (d < best) { best = d; nearest = n; }
    });
    state.activeNPC = nearest;
    document.getElementById("npc-modal-title").textContent = `💬 ${nearest.name}`;
    document.getElementById("npc-chat-log").innerHTML =
      `<div class="msg-npc"><strong>${nearest.name}:</strong> مرحباً بك في ${getCitySpec().name}! هل ترغب في وظيفة (${nearest.role})؟</div>`;
    openModal("npc-modal");
  },
  sendNPCQuickPrompt: (txt) => {
    if (!state.activeNPC) return;
    const log = document.getElementById("npc-chat-log");
    log.innerHTML += `<div class="msg-player"><strong>أنت:</strong> ${txt}</div>`;
    const reply = generateNPCReply({
      npc: state.activeNPC,
      text: txt,
      cityName: getCitySpec().name,
      currentJob: state.job,
      onHire: (role) => { state.job = role; saveState(); updateHUD(); }
    });
    log.innerHTML += `<div class="msg-npc"><strong>${state.activeNPC.name}:</strong> ${reply}</div>`;
    log.scrollTop = log.scrollHeight;
  },
  sendNPCInput: () => {
    const inp = document.getElementById("npc-input");
    if (!inp.value.trim()) return;
    window.gameAPI.sendNPCQuickPrompt(inp.value.trim());
    inp.value = "";
  },
  sendWorldChat: () => {
    const inp = document.getElementById("world-chat-input");
    const txt = inp.value.trim();
    if (!txt) return;
    if (onlineClient) onlineClient.sendChat(txt);
    const log = document.getElementById("world-chat-log");
    log.innerHTML += `<div class="msg-player"><strong>أنت:</strong> ${txt.replace(/</g, "&lt;")}</div>`;
    log.scrollTop = log.scrollHeight;
    inp.value = "";
  },
  fireWeapon: () => {
    const wp = getWeaponSpec();
    if (wp.id === "none") { setBanner("⚠️ اختر سلاحاً من اللوبي أولاً!"); return; }
    if (state.inCar) window.gameAPI.toggleEnterExitCar();
    const start = new THREE.Vector3(playerGroup.position.x, 1.25, playerGroup.position.z);
    const end = new THREE.Vector3(start.x + Math.sin(playerGroup.rotation.y) * wp.range, 1.25, start.z + Math.cos(playerGroup.rotation.y) * wp.range);
    if (shotLine) scene.remove(shotLine);
    shotLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([start, end]), new THREE.LineBasicMaterial({ color: 0xfacc15 }));
    scene.add(shotLine);
    setTimeout(() => { if (shotLine) { scene.remove(shotLine); shotLine = null; } }, 110);
    state.coins += 10;
    saveState();
    updateHUD();
    setBanner(`💥 أطلقت بـ ${wp.name} (+10 Coin)`);
  },
  workCurrentJob: () => {
    const earn = state.job === "عمل حر" ? 35 : 55;
    state.coins += earn;
    saveState();
    updateHUD();
    closeModal("garage-modal");
    setBanner(`💼 أنهيت وردية (${state.job}) وربحت +${earn} Coin!`);
  },
  upgradeCarTuning: () => {
    const cost = (state.carTuningLevel + 1) * 60;
    if (state.coins < cost) { setBanner("❌ رصيد Coins غير كافٍ!"); return; }
    state.coins -= cost;
    state.carTuningLevel += 1;
    saveState();
    updateHUD();
    setBanner(`⚡ تم تطوير تيربو السيارة للمستوى ${state.carTuningLevel}!`);
  },
  startCargoMission: () => {
    const tx = (Math.random() - 0.5) * 240;
    const tz = (Math.random() - 0.5) * 240;
    state.cargoTarget = { x: tx, z: tz };
    missionMarker.position.set(tx, 0.22, tz);
    missionMarker.visible = true;
    setBanner("📦 توجه إلى الدائرة الصفراء لتسليم الطلب وكسب +90 Coin!");
  }
};

const keys = { up: false, down: false, left: false, right: false };
window.addEventListener("keydown", (e) => {
  if (["INPUT"].includes(document.activeElement.tagName)) return;
  if (["ArrowUp", "KeyW"].includes(e.code)) keys.up = true;
  if (["ArrowDown", "KeyS"].includes(e.code)) keys.down = true;
  if (["ArrowLeft", "KeyA"].includes(e.code)) keys.left = true;
  if (["ArrowRight", "KeyD"].includes(e.code)) keys.right = true;
  if (e.code === "KeyF" && !state.inLobby) window.gameAPI.toggleEnterExitCar();
});
window.addEventListener("keyup", (e) => {
  if (["ArrowUp", "KeyW"].includes(e.code)) keys.up = false;
  if (["ArrowDown", "KeyS"].includes(e.code)) keys.down = false;
  if (["ArrowLeft", "KeyA"].includes(e.code)) keys.left = false;
  if (["ArrowRight", "KeyD"].includes(e.code)) keys.right = false;
});

function bindTouchBtn(id, prop) {
  const el = document.getElementById(id);
  const on = (ev) => { ev.preventDefault(); keys[prop] = true; el.classList.add("pressed"); };
  const off = (ev) => { ev.preventDefault(); keys[prop] = false; el.classList.remove("pressed"); };
  el.addEventListener("pointerdown", on);
  el.addEventListener("pointerup", off);
  el.addEventListener("pointerleave", off);
  el.addEventListener("pointercancel", off);
}
bindTouchBtn("btn-gas", "up");
bindTouchBtn("btn-brake", "down");
bindTouchBtn("btn-left", "left");
bindTouchBtn("btn-right", "right");

let lobbyOrbitAngle = 0.65;
let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  if (state.inLobby) {
    lobbyOrbitAngle += 0.4 * dt;
    carGroup.position.set(-2.3, 0, 0);
    carGroup.rotation.y = 0.42;
    playerGroup.visible = true;
    playerGroup.position.set(2.3, 0, 0);
    playerGroup.rotation.y = -0.35;
    camera.position.set(Math.sin(lobbyOrbitAngle) * 8.2, 3.8, Math.cos(lobbyOrbitAngle) * 8.2);
    camera.lookAt(0, 1.15, 0);
    renderer.render(scene, camera);
    return;
  }

  const carSpec = getCarSpec();
  const charSpec = getCharSpec();
  const maxSpeed = carSpec.maxSpeed + state.carTuningLevel * 6;

  if (state.inCar) {
    if (keys.up) state.speed = Math.min(state.speed + carSpec.accel * dt, maxSpeed);
    else if (keys.down) state.speed = Math.max(state.speed - carSpec.accel * dt, -16);
    else state.speed *= Math.pow(0.25, dt);

    if (Math.abs(state.speed) > 0.35) {
      const dir = state.speed >= 0 ? 1 : -1;
      if (keys.left) state.angle += 2.35 * dt * dir;
      if (keys.right) state.angle -= 2.35 * dt * dir;
    }

    state.px = Math.max(-270, Math.min(270, state.px + Math.sin(state.angle) * state.speed * dt));
    state.pz = Math.max(-270, Math.min(270, state.pz + Math.cos(state.angle) * state.speed * dt));

    carGroup.position.set(state.px, 0.16, state.pz);
    carGroup.rotation.y = state.angle;
    if (carGroup.userData.wheels) {
      carGroup.userData.wheels.forEach((w) => { w.rotation.x += state.speed * dt * 1.4; });
    }
  } else {
    carGroup.position.set(state.px, 0.16, state.pz);
    carGroup.rotation.y = state.angle;

    let wx = playerGroup.position.x;
    let wz = playerGroup.position.z;
    let moving = false;
    if (keys.left) playerGroup.rotation.y += 2.7 * dt;
    if (keys.right) playerGroup.rotation.y -= 2.7 * dt;
    if (keys.up) { wx += Math.sin(playerGroup.rotation.y) * charSpec.walkSpeed * dt; wz += Math.cos(playerGroup.rotation.y) * charSpec.walkSpeed * dt; moving = true; }
    if (keys.down) { wx -= Math.sin(playerGroup.rotation.y) * charSpec.walkSpeed * dt; wz -= Math.cos(playerGroup.rotation.y) * charSpec.walkSpeed * dt; moving = true; }

    if (moving) {
      state.walkCycle += dt * 11;
      const swing = Math.sin(state.walkCycle) * 0.55;
      playerGroup.userData.leftLeg.rotation.x = swing;
      playerGroup.userData.rightLeg.rotation.x = -swing;
      playerGroup.userData.leftArm.rotation.x = -swing * 0.7;
    } else {
      playerGroup.userData.leftLeg.rotation.x = 0;
      playerGroup.userData.rightLeg.rotation.x = 0;
      playerGroup.userData.leftArm.rotation.x = 0;
    }
    playerGroup.position.set(Math.max(-270, Math.min(270, wx)), 0.16, Math.max(-270, Math.min(270, wz)));
  }

  if (state.cargoTarget) {
    const ax = state.inCar ? state.px : playerGroup.position.x;
    const az = state.inCar ? state.pz : playerGroup.position.z;
    if (Math.hypot(ax - state.cargoTarget.x, az - state.cargoTarget.z) < 6.5) {
      state.cargoTarget = null;
      missionMarker.visible = false;
      state.coins += 90;
      saveState();
      updateHUD();
      setBanner("🎉 تم تسليم الطلب بنجاح! ربحت +90 Coin!");
    }
  }

  const fx = state.inCar ? state.px : playerGroup.position.x;
  const fz = state.inCar ? state.pz : playerGroup.position.z;
  const fr = state.inCar ? state.angle : playerGroup.rotation.y;
  const camDist = state.inCar ? 10.5 : 6.8;
  const camH = state.inCar ? 4.8 : 3.6;
  camera.position.lerp(new THREE.Vector3(fx - Math.sin(fr) * camDist, camH, fz - Math.cos(fr) * camDist), 1 - Math.pow(0.001, dt));
  camera.lookAt(fx, 1.4, fz);

  renderer.render(scene, camera);
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

renderLobbyPanel();
applyGraphics(state.gfxId);
applyEquippedVisuals();
requestAnimationFrame(animate);
