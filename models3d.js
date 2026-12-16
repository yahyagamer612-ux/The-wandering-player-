import * as THREE from "https://unpkg.com/three@0.160.0/build/three.module.js";
import { GLTFLoader } from "https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js";

const loader = new GLTFLoader();

export function loadOrBuildCar(spec, colorHex, onLoaded) {
  if (spec.glbUrl) {
    loader.load(
      spec.glbUrl,
      (gltf) => {
        const root = new THREE.Group();
        const model = gltf.scene;
        model.scale.set(1.8, 1.8, 1.8);
        model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        root.add(model);
        root.userData = { wheels: [], paintMat: null };
        onLoaded(root);
      },
      undefined,
      () => onLoaded(buildFallbackCar(spec.fallbackType, colorHex))
    );
    return null;
  }
  return buildFallbackCar(spec.fallbackType, colorHex);
}

export function buildFallbackCar(bodyType, colorHex) {
  const group = new THREE.Group();
  const paintMat = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.58, roughness: 0.24 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.12 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 });

  const isSUV = bodyType === "suv";
  const isSport = bodyType === "sport" || bodyType === "hyper";

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.15, isSport ? 0.58 : 0.72, 4.5), paintMat);
  chassis.position.y = 0.68;
  chassis.castShadow = true;
  group.add(chassis);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.24, 1.35), paintMat);
  hood.position.set(0, isSport ? 0.94 : 1.02, 1.48);
  hood.rotation.x = 0.08;
  group.add(hood);

  const cabinH = isSUV ? 0.76 : isSport ? 0.56 : 0.66;
  const cabinL = isSUV ? 2.65 : 2.15;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.82, cabinH, cabinL), paintMat);
  cabin.position.set(0, isSport ? 1.18 : 1.32, isSUV ? -0.35 : -0.18);
  cabin.castShadow = true;
  group.add(cabin);

  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.68, cabinH * 1.12), glassMat);
  windshield.position.set(0, cabin.position.y + 0.02, cabin.position.z + cabinL / 2 + 0.08);
  windshield.rotation.x = -0.38;
  group.add(windshield);

  const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  [-0.76, 0.76].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.1), headLightMat);
    hl.position.set(lx, 0.74, 2.26);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.1), tailLightMat);
    tl.position.set(lx, 0.76, -2.26);
    group.add(hl, tl);
  });

  const wheels = [];
  const tireGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.32, 20);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.34, 14);
  rimGeo.rotateZ(Math.PI / 2);

  [[-1.1, 0.44, 1.38], [1.1, 0.44, 1.38], [-1.1, 0.44, -1.42], [1.1, 0.44, -1.42]].forEach(([x, y, z]) => {
    const wh = new THREE.Group();
    wh.add(new THREE.Mesh(tireGeo, darkMat), new THREE.Mesh(rimGeo, chromeMat));
    wh.position.set(x, y, z);
    group.add(wh);
    wheels.push(wh);
  });

  group.userData = { paintMat, wheels };
  return group;
}

export function buildCharacterModel(jacketHex, pantsHex) {
  const group = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.6 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: jacketHex, roughness: 0.55 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.7 });

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), skinMat);
  head.position.y = 1.78;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.68, 14), jacketMat);
  torso.position.y = 1.24;
  torso.castShadow = true;

  const legGeo = new THREE.CylinderGeometry(0.09, 0.08, 0.78, 12);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.12, 0.45, 0);
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.12, 0.45, 0);

  const armGeo = new THREE.CylinderGeometry(0.07, 0.06, 0.62, 10);
  const leftArm = new THREE.Mesh(armGeo, jacketMat);
  leftArm.position.set(-0.32, 1.24, 0);
  const rightArm = new THREE.Mesh(armGeo, jacketMat);
  rightArm.position.set(0.32, 1.24, 0);

  const weaponGroup = new THREE.Group();
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.65, 10),
    new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.8, roughness: 0.2 })
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0, 0.28);
  weaponGroup.add(barrel);
  weaponGroup.position.set(0.34, 1.12, 0.25);

  group.add(head, torso, leftLeg, rightLeg, leftArm, rightArm, weaponGroup);
  group.userData = { jacketMat, pantsMat, leftLeg, rightLeg, leftArm, weaponGroup };
  return group;
}
