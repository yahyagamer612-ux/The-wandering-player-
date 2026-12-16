import * as THREE from "https://unpkg.com/three@0.160.0/build/three.module.js";
import { buildCharacterModel } from "./models3d.js";

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function createPalmTree(x, z) {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.32, 6.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })
  );
  trunk.position.y = 3.1;
  tree.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 });
  for (let i = 0; i < 6; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.85, 3.0, 5), leafMat);
    leaf.position.y = 6.1;
    leaf.rotation.z = 1.05;
    leaf.rotation.y = (i * Math.PI * 2) / 6;
    tree.add(leaf);
  }
  tree.position.set(x, 0, z);
  return tree;
}

function createBuilding(w, h, d, wallHex, accentHex, flatMode) {
  const bGroup = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.72 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.6 });
  const windowMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.2 });

  const mainBlock = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  mainBlock.position.y = h / 2;
  mainBlock.castShadow = !flatMode;
  mainBlock.receiveShadow = true;
  bGroup.add(mainBlock);

  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.45, d + 0.4), accentMat);
  roofTrim.position.y = h + 0.2;
  bGroup.add(roofTrim);

  if (!flatMode) {
    const floors = Math.max(1, Math.floor(h / 4));
    for (let f = 1; f <= floors; f++) {
      const wy = f * 3.4 - 1.2;
      if (wy > h - 1.2) break;
      [-w * 0.24, w * 0.24].forEach((wx) => {
        const winFront = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.5), windowMat);
        winFront.position.set(wx, wy, d / 2 + 0.03);
        const winBack = winFront.clone();
        winBack.position.z = -d / 2 - 0.03;
        winBack.rotation.y = Math.PI;
        bGroup.add(winFront, winBack);
      });
    }
  }
  return bGroup;
}

export function buildCityScene({ scene, worldGroup, npcGroup, city, gfx, inLobby }) {
  while (worldGroup.children.length > 0) worldGroup.remove(worldGroup.children[0]);
  while (npcGroup.children.length > 0) npcGroup.remove(npcGroup.children[0]);
  const npcsData = [];

  if (inLobby) {
    scene.background = new THREE.Color(0x0b1120);
    scene.fog = new THREE.FogExp2(0x0b1120, 0.02);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(28, 48),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.35, roughness: 0.45 })
    );
    floor.rotation.x = -Math.PI / 2;
    worldGroup.add(floor);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(6.2, 6.6, 48),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    worldGroup.add(ring);
    return npcsData;
  }

  scene.background = new THREE.Color(0x7dd3fc);
  scene.fog = new THREE.FogExp2(0xbae6fd, 1 / gfx.fogFar);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(700, 700),
    new THREE.MeshStandardMaterial({ color: 0xd6cbb5, roughness: 0.92 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = gfx.shadows;
  worldGroup.add(ground);

  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.85 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.8 });
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  for (let i = -240; i <= 240; i += 60) {
    const swX = new THREE.Mesh(new THREE.BoxGeometry(620, 0.14, 14), sidewalkMat);
    swX.position.set(0, 0.07, i);
    const rdX = new THREE.Mesh(new THREE.PlaneGeometry(620, 10.5), asphaltMat);
    rdX.rotation.x = -Math.PI / 2;
    rdX.position.set(0, 0.15, i);
    worldGroup.add(swX, rdX);

    const swZ = new THREE.Mesh(new THREE.BoxGeometry(14, 0.14, 620), sidewalkMat);
    swZ.position.set(i, 0.07, 0);
    const rdZ = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 620), asphaltMat);
    rdZ.rotation.x = -Math.PI / 2;
    rdZ.position.set(i, 0.155, 0);
    worldGroup.add(swZ, rdZ);

    for (let d = -260; d <= 260; d += 18) {
      const dashX = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.25), lineMat);
      dashX.rotation.x = -Math.PI / 2;
      dashX.position.set(d, 0.165, i);
      const dashZ = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 6), lineMat);
      dashZ.rotation.x = -Math.PI / 2;
      dashZ.position.set(i, 0.165, d);
      worldGroup.add(dashX, dashZ);
    }

    if (Math.abs(i) <= 180) {
      worldGroup.add(createPalmTree(i + 9, 9.5));
      worldGroup.add(createPalmTree(i - 9, -9.5));
    }
  }

  const rand = seededRandom(Math.abs(Math.round((city.lat + Math.abs(city.lon)) * 1000)));
  const flatMode = gfx.id === "smooth";
  for (let gx = -210; gx <= 210; gx += 60) {
    for (let gz = -210; gz <= 210; gz += 60) {
      for (let sub = 0; sub < 2; sub++) {
        const bx = gx + (rand() - 0.5) * 20;
        const bz = gz + (rand() - 0.5) * 20;
        if (Math.hypot(bx, bz) < 18) continue;
        const w = 9 + rand() * 7;
        const d = 9 + rand() * 7;
        const h = 6 + rand() * (city.id === "casablanca" ? 22 : 12);
        const b = createBuilding(w, h, d, city.wallColor, city.accentColor, flatMode);
        b.position.set(bx, 0, bz);
        worldGroup.add(b);
      }
    }
  }

  const npcConfigs = [
    { name: "أمين (مدير التوصيل)", role: "سائق توصيل", x: 13, z: 11, jacket: 0xf59e0b },
    { name: "سلمى (صاحبة متجر)",   role: "موظف متجر",  x: -16, z: 14, jacket: 0xec4899 },
    { name: "طارق (رئيس الحراسة)", role: "حارس أمن",   x: 20, z: -22, jacket: 0x10b981 }
  ];

  npcConfigs.forEach((cfg) => {
    const npcChar = buildCharacterModel(cfg.jacket, 0x0f172a);
    npcChar.userData.weaponGroup.visible = false;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.25, 24),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.18;
    npcChar.add(ring);
    npcChar.position.set(cfg.x, 0, cfg.z);
    npcGroup.add(npcChar);
    npcsData.push({ ...cfg, mesh: npcChar });
  });

  return npcsData;
}
