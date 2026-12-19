import * as THREE from 'three';

function mat(
  color: number | string,
  roughness = 0.65,
  metalness = 0.05,
  emissive?: number | string,
  emissiveIntensity = 0
) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...(emissive !== undefined ? { emissive, emissiveIntensity } : {}),
  });
}

function shadow(mesh: THREE.Mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

/** Composite L-shaped luxury sectional sofa + pillows */
export function buildSofa(fabricColor = 0xd8d3ca, accentColor = 0x262c36): THREE.Group {
  const g = new THREE.Group();
  const baseMat = mat(0x1f242c, 0.45, 0.35);
  const fabric = mat(fabricColor, 0.88, 0.02);
  const darkFabric = mat(accentColor, 0.82, 0.04);

  // Main horizontal base
  g.add(shadow(new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 1.05), baseMat)).translateY(0.11));
  // Legs
  for (const [lx, lz] of [[-1.7, -0.4], [1.7, -0.4], [-1.7, 0.4], [1.7, 0.4]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.1, 8), mat(0xd4af37, 0.3, 0.9));
    leg.position.set(lx, 0.05, lz);
    g.add(leg);
  }
  // Seat cushions
  for (let i = -1; i <= 1; i++) {
    const c = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.24, 0.96), fabric));
    c.position.set(i * 1.24, 0.3, 0.04);
    g.add(c);
  }
  // Backrest
  const back = shadow(new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.56, 0.22), darkFabric));
  back.position.set(0, 0.56, -0.41);
  g.add(back);
  // Armrests
  for (const sx of [-1.82, 1.82]) {
    const arm = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 1.02), darkFabric));
    arm.position.set(sx, 0.42, 0);
    g.add(arm);
  }
  // Chaise wing
  const chaiseBase = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 1.25), baseMat));
  chaiseBase.position.set(-1.31, 0.11, 1.08);
  g.add(chaiseBase);
  const chaiseSeat = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.24, 1.2), fabric));
  chaiseSeat.position.set(-1.31, 0.3, 1.08);
  g.add(chaiseSeat);
  // Throw pillows
  const pMat = mat(0x2d5364, 0.9, 0.02);
  for (const [px, rot] of [[-1.4, 0.2], [1.45, -0.25], [0.1, 0.1]]) {
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.12), pMat);
    pillow.position.set(px, 0.56, -0.22);
    pillow.rotation.set(-0.22, rot, 0);
    g.add(pillow);
  }
  return g;
}

/** Sculptural brass coffee table */
export function buildCoffeeTable(): THREE.Group {
  const g = new THREE.Group();
  const base = shadow(
    new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.36, 20), mat(0xb89643, 0.32, 0.85))
  );
  base.position.y = 0.18;
  g.add(base);
  const top = shadow(
    new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.84, 0.05, 24), mat(0xece9e2, 0.18, 0.05))
  );
  top.position.y = 0.385;
  g.add(top);
  // Ceramic bowl accent
  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.09, 0.09, 14),
    mat(0x2b3340, 0.55, 0.2)
  );
  bowl.position.set(0.12, 0.45, -0.08);
  g.add(bowl);
  return g;
}

/** Luxury platform bed with walnut headboard, crisp linens, nightstands, and lamps */
export function buildBed(width = 2.2, isMaster = false): {
  group: THREE.Group;
  lampMat: THREE.MeshStandardMaterial;
} {
  const g = new THREE.Group();
  const walnut = mat(0x4b301f, 0.55, 0.05);
  const frame = shadow(new THREE.Mesh(new THREE.BoxGeometry(width + 0.24, 0.24, 2.35), walnut));
  frame.position.set(0, 0.14, 0.1);
  g.add(frame);

  // Mattress & duvet
  const mattress = shadow(
    new THREE.Mesh(new THREE.BoxGeometry(width, 0.32, 2.15), mat(0xf4f2ed, 0.88, 0.02))
  );
  mattress.position.set(0, 0.4, 0.08);
  g.add(mattress);
  const throwBlanket = shadow(
    new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.08, 0.82), mat(isMaster ? 0x2f3b4c : 0x5c6470, 0.9, 0.02))
  );
  throwBlanket.position.set(0, 0.55, 0.65);
  g.add(throwBlanket);

  // Pillows
  const pillowMat = mat(0xffffff, 0.92, 0);
  for (const px of [-width * 0.24, width * 0.24]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.42), pillowMat);
    p.position.set(px, 0.62, -0.72);
    p.rotation.x = 0.25;
    g.add(p);
  }

  // Headboard wall panel
  const headboard = shadow(
    new THREE.Mesh(new THREE.BoxGeometry(width + (isMaster ? 1.5 : 0.7), isMaster ? 2.1 : 1.25, 0.16), walnut)
  );
  headboard.position.set(0, isMaster ? 1.05 : 0.625, -1.08);
  g.add(headboard);

  // Nightstands + lamps
  const lampMat = mat(0xffdfa8, 0.3, 0.05, 0xffd28a, 1.2);
  for (const side of [-1, 1]) {
    const sx = side * (width * 0.5 + 0.46);
    const ns = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.48, 0.46), walnut));
    ns.position.set(sx, 0.24, -0.82);
    g.add(ns);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.32, 10), mat(0xd4af37, 0.28, 0.9));
    stem.position.set(sx, 0.64, -0.82);
    g.add(stem);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.22, 12), lampMat);
    shade.position.set(sx, 0.86, -0.82);
    g.add(shade);
  }

  return { group: g, lampMat };
}

/** Dining table + 6 sculptural chairs */
export function buildDiningSet(): THREE.Group {
  const g = new THREE.Group();
  const top = shadow(
    new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 1.25), mat(0xebe7df, 0.22, 0.06))
  );
  top.position.y = 0.76;
  g.add(top);
  for (const lx of [-1.15, 1.15]) {
    const pedestal = shadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.74, 14), mat(0x4a3121, 0.5, 0.12))
    );
    pedestal.position.set(lx, 0.37, 0);
    g.add(pedestal);
  }
  const chairFabric = mat(0x3a4352, 0.82, 0.05);
  const legMat = mat(0x1f242d, 0.35, 0.7);
  for (const side of [-1, 1]) {
    for (const cx of [-1.05, 0, 1.05]) {
      const ch = new THREE.Group();
      const seat = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.46), chairFabric));
      seat.position.y = 0.46;
      ch.add(seat);
      const back = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.07), chairFabric));
      back.position.set(0, 0.68, side * 0.2);
      ch.add(back);
      for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.44, 6), legMat);
        leg.position.set(x, 0.22, z);
        ch.add(leg);
      }
      ch.position.set(cx, 0, side * 0.92);
      g.add(ch);
    }
  }
  return g;
}

/** Modular kitchen island, back counter, animated fridge, cabinets, and cooktop */
export function buildKitchen(): {
  group: THREE.Group;
  fridgeDoorLeft: THREE.Object3D;
  fridgeDoorRight: THREE.Object3D;
  cabinetDoors: THREE.Object3D[];
  burnerMat: THREE.MeshStandardMaterial;
} {
  const g = new THREE.Group();
  const walnut = mat(0x472f20, 0.55, 0.08);
  const quartz = mat(0xeeece7, 0.16, 0.05);
  const metal = mat(0x28303b, 0.28, 0.85);

  // Island
  const islandBase = shadow(new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.88, 1.1), walnut));
  islandBase.position.set(0, 0.44, 0.8);
  g.add(islandBase);
  const islandTop = shadow(new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 1.3), quartz));
  islandTop.position.set(0, 0.92, 0.8);
  g.add(islandTop);

  // Counter stools
  for (const sx of [-1.0, 0, 1.0]) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.16, 0.64, 10), metal);
    stem.position.set(sx, 0.32, 1.75);
    g.add(stem);
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.07, 14), mat(0x2f3744, 0.78, 0.05));
    seat.position.set(sx, 0.66, 1.75);
    g.add(seat);
  }

  // Rear counter
  const backBase = shadow(new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.88, 0.72), walnut));
  backBase.position.set(-0.6, 0.44, -2.5);
  g.add(backBase);
  const backTop = shadow(new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.07, 0.76), quartz));
  backTop.position.set(-0.6, 0.915, -2.5);
  g.add(backTop);

  // Induction cooktop
  const cooktop = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.02, 0.52), mat(0x0b0f17, 0.12, 0.6));
  cooktop.position.set(-0.8, 0.96, -2.5);
  g.add(cooktop);
  const burnerMat = mat(0xff4a1a, 0.3, 0.1, 0xff3300, 0);
  for (const [bx, bz] of [[-1.02, -2.6], [-0.58, -2.6], [-1.02, -2.4], [-0.58, -2.4]]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.095, 18), burnerMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(bx, 0.975, bz);
    g.add(ring);
  }

  // Upper cabinets with hinged doors
  const cabinetDoors: THREE.Object3D[] = [];
  for (let i = 0; i < 4; i++) {
    const bx = -2.4 + i * 1.15;
    const box = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.78, 0.42), mat(0x3a2518, 0.6, 0.05)));
    box.position.set(bx, 2.15, -2.65);
    g.add(box);
    const pivot = new THREE.Group();
    pivot.position.set(bx - 0.52, 2.15, -2.43);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.74, 0.04), walnut);
    door.position.set(0.52, 0, 0);
    pivot.add(door);
    g.add(pivot);
    cabinetDoors.push(pivot);
  }

  // Smart double-door refrigerator
  const fridgeBody = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.1, 0.8), metal));
  fridgeBody.position.set(2.9, 1.05, -2.48);
  g.add(fridgeBody);
  const innerLight = new THREE.Mesh(
    new THREE.BoxGeometry(1.02, 1.88, 0.06),
    mat(0xdff4ff, 0.3, 0, 0x93e4ff, 0.8)
  );
  innerLight.position.set(2.9, 1.05, -2.14);
  g.add(innerLight);

  const fridgeDoorLeft = new THREE.Group();
  fridgeDoorLeft.position.set(2.33, 1.05, -2.08);
  const fdl = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.56, 2.02, 0.06), mat(0x1f2631, 0.2, 0.82)));
  fdl.position.set(0.28, 0, 0);
  fridgeDoorLeft.add(fdl);
  g.add(fridgeDoorLeft);

  const fridgeDoorRight = new THREE.Group();
  fridgeDoorRight.position.set(3.47, 1.05, -2.08);
  const fdr = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.56, 2.02, 0.06), mat(0x1f2631, 0.2, 0.82)));
  fdr.position.set(-0.28, 0, 0);
  fridgeDoorRight.add(fdr);
  g.add(fridgeDoorRight);

  return { group: g, fridgeDoorLeft, fridgeDoorRight, cabinetDoors, burnerMat };
}

/** Bathroom vanity + tap + glass shower enclosure + water particles */
export function buildBathroom(withShowerParticles = true): {
  group: THREE.Group;
  tapStream: THREE.Mesh;
  showerStream: THREE.Points;
} {
  const g = new THREE.Group();
  const cabinet = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.6, 0.56), mat(0x4a3121, 0.5, 0.05)));
  cabinet.position.set(-0.8, 0.58, -1.5);
  g.add(cabinet);
  const counter = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.07, 0.62), mat(0xf0eee9, 0.16, 0.05)));
  counter.position.set(-0.8, 0.91, -1.5);
  g.add(counter);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.1, 18), mat(0xffffff, 0.12, 0.08));
  basin.position.set(-0.8, 0.96, -1.5);
  g.add(basin);
  const mirror = new THREE.Mesh(
    new THREE.BoxGeometry(1.28, 0.95, 0.04),
    mat(0xd7e8f5, 0.08, 0.9, 0x8be4ff, 0.28)
  );
  mirror.position.set(-0.8, 1.72, -1.78);
  g.add(mirror);
  // Tap spout + water stream
  const spout = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.16), mat(0xd4af37, 0.2, 0.95));
  spout.position.set(-0.8, 1.07, -1.66);
  g.add(spout);
  const tapStream = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.016, 0.18, 8),
    new THREE.MeshStandardMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.72, roughness: 0.1 })
  );
  tapStream.position.set(-0.8, 0.98, -1.58);
  tapStream.visible = false;
  g.add(tapStream);

  // Glass shower enclosure
  const showerGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 2.35, 1.3),
    new THREE.MeshStandardMaterial({ color: 0xa5d8f3, transparent: true, opacity: 0.28, roughness: 0.08, depthWrite: false })
  );
  showerGlass.position.set(0.65, 1.18, -1.2);
  g.add(showerGlass);
  const rainHead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.32), mat(0xd0d7e0, 0.22, 0.92));
  rainHead.position.set(1.2, 2.45, -1.35);
  g.add(rainHead);

  // Non-explicit particle rain droplets for shower simulation
  const count = withShowerParticles ? 90 : 10;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = 1.2 + (Math.random() - 0.5) * 0.28;
    positions[i * 3 + 1] = 0.2 + Math.random() * 2.2;
    positions[i * 3 + 2] = -1.35 + (Math.random() - 0.5) * 0.28;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const showerStream = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ color: 0x99f6ff, size: 0.045, transparent: true, opacity: 0.7 })
  );
  showerStream.visible = false;
  g.add(showerStream);

  return { group: g, tapStream, showerStream };
}

/** Animated ceiling fan */
export function buildCeilingFan(): { group: THREE.Group; blades: THREE.Group } {
  const group = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 10), mat(0x28303b, 0.3, 0.85));
  rod.position.y = -0.21;
  group.add(rod);
  const blades = new THREE.Group();
  blades.position.y = -0.44;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.09, 14), mat(0x1f252e, 0.25, 0.85));
  blades.add(hub);
  const bladeMat = mat(0x523624, 0.48, 0.12);
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.025, 0.16), bladeMat);
    const angle = (i * Math.PI) / 2;
    b.position.set(Math.cos(angle) * 0.54, 0, Math.sin(angle) * 0.54);
    b.rotation.y = -angle;
    blades.add(b);
  }
  group.add(blades);
  return { group, blades };
}

/** Wall-mounted Smart TV / Home Theatre screen */
export function buildTv(width = 2.1, height = 1.18): {
  group: THREE.Group;
  screenMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const bezel = shadow(new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, height + 0.08, 0.05), mat(0x0b0e14, 0.25, 0.8)));
  group.add(bezel);
  const screenMat = mat(0x0b1220, 0.12, 0.4, 0x0ea5e9, 0.85);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(width, height), screenMat);
  screen.position.z = 0.028;
  group.add(screen);
  return { group, screenMat };
}

/** Sleek composite luxury EV for the garage */
export function buildLuxuryCar(bodyHex = 0x1e293b): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = mat(bodyHex, 0.22, 0.78);
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0a1322, roughness: 0.08, metalness: 0.9 });
  const tireMat = mat(0x14171c, 0.88, 0.08);
  const rimMat = mat(0xcbd5e1, 0.22, 0.95);

  // Lower chassis
  const lower = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.54, 4.55), bodyMat));
  lower.position.y = 0.56;
  g.add(lower);
  // Sculpted hood taper
  const hood = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.22, 1.35), bodyMat));
  hood.position.set(0, 0.85, 1.3);
  hood.rotation.x = 0.08;
  g.add(hood);
  // Cabin canopy
  const cabin = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.52, 2.25), glassMat));
  cabin.position.set(0, 1.06, -0.2);
  g.add(cabin);
  const roof = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 1.65), bodyMat));
  roof.position.set(0, 1.34, -0.25);
  g.add(roof);
  // Headlight bar & taillight bar
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.06, 0.04), mat(0xe0f2fe, 0.1, 0, 0x99f6ff, 1.6));
  head.position.set(0, 0.68, 2.28);
  g.add(head);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.06, 0.04), mat(0xff3344, 0.2, 0, 0xff2233, 1.4));
  tail.position.set(0, 0.72, -2.28);
  g.add(tail);
  // 4 wheels
  for (const [wx, wz] of [[-0.96, 1.35], [0.96, 1.35], [-0.96, -1.35], [0.96, -1.35]]) {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 18), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, 0.36, wz);
    g.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.26, 12), rimMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(wx, 0.36, wz);
    g.add(rim);
  }
  return g;
}

/** Composite architectural garden tree (olive/tropical multi-cluster) */
export function buildTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = mat(0x523b28, 0.88, 0.02);
  const trunk = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, 2.6, 8), trunkMat));
  trunk.position.y = 1.3;
  g.add(trunk);

  const greens = [0x2a4d2d, 0x355f37, 0x3d6b3e];
  const clusters: [number, number, number, number][] = [
    [0, 3.05, 0, 1.05],
    [0.62, 2.65, 0.32, 0.72],
    [-0.58, 2.72, -0.25, 0.76],
    [0.12, 3.55, -0.22, 0.68],
  ];
  clusters.forEach(([x, y, z, r], i) => {
    const leaf = shadow(new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat(greens[i % 3], 0.86, 0.02)));
    leaf.position.set(x, y, z);
    leaf.scale.set(1.1, 0.78, 1.1);
    g.add(leaf);
  });
  g.scale.setScalar(scale);
  return g;
}

/** Billiards / Recreation Table */
export function buildBilliardsTable(): THREE.Group {
  const g = new THREE.Group();
  const frame = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 1.55), mat(0x3a2417, 0.45, 0.1)));
  frame.position.y = 0.82;
  g.add(frame);
  const felt = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.04, 1.24), mat(0x0f5c6e, 0.9, 0.02));
  felt.position.y = 0.93;
  g.add(felt);
  for (const [lx, lz] of [[-1.08, -0.52], [1.08, -0.52], [-1.08, 0.52], [1.08, 0.52]]) {
    const leg = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.74, 0.16), mat(0x1e242c, 0.35, 0.4)));
    leg.position.set(lx, 0.37, lz);
    g.add(leg);
  }
  return g;
}

/** Articulated Third-Person Player Avatar */
export function buildPlayerAvatar(): {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
} {
  const group = new THREE.Group();
  const suit = mat(0x182235, 0.65, 0.15);
  const shirt = mat(0xe2e8f0, 0.8, 0.05);
  const skin = mat(0xd8b499, 0.72, 0.04);
  const shoe = mat(0x0f172a, 0.4, 0.3);

  const torso = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.24), suit));
  torso.position.y = 1.18;
  group.add(torso);
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.26), shirt);
  collar.position.y = 1.38;
  group.add(collar);
  const head = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), skin));
  head.position.y = 1.66;
  group.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), mat(0x1a1715, 0.8, 0.05));
  hair.position.set(0, 1.67, -0.02);
  group.add(hair);

  const leftLeg = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.78, 0.17), suit));
  leftLeg.position.set(-0.13, 0.46, 0);
  const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.24), shoe);
  lShoe.position.set(0, -0.4, 0.03);
  leftLeg.add(lShoe);
  group.add(leftLeg);

  const rightLeg = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.78, 0.17), suit));
  rightLeg.position.set(0.13, 0.46, 0);
  const rShoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.24), shoe);
  rShoe.position.set(0, -0.4, 0.03);
  rightLeg.add(rShoe);
  group.add(rightLeg);

  const leftArm = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.58, 0.13), suit));
  leftArm.position.set(-0.31, 1.18, 0);
  group.add(leftArm);

  const rightArm = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.58, 0.13), suit));
  rightArm.position.set(0.31, 1.18, 0);
  group.add(rightArm);

  return { group, leftLeg, rightLeg, leftArm, rightArm };
}
