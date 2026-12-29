// Exterior storefront model for Fugu Asian Fusion (411 W. Gilman St., OSM 102378509).
// 1949 single-story commercial building immediately northeast of Master Hall,
// steps off State Street. Features recessed glass entry, crimson/black fascia
// signboard, scalloped burgundy awning, projecting vertical blade sign, and
// rooftop kitchen exhaust ductwork.
import {facade, face, blade, belt, glazing, recess, threshold} from './landmark-corridor-kit.js';
import {capitals, BRONZE, CUT_STONE, ENAMEL, GLASS, IRON_SASH, MILK_GLASS, STREET_BRICK} from './landmark-surfaces.js';
import {address, course, entrance, lettering} from './street-kit.js';

const brick = 0x7c463b;
const darkBrick = 0x5c342c;
const crimson = 0xa8222a;
const deepRed = 0x7d171f;
const lacquer = 0x262225;
const iron = 0x26262a;
const stone = 0xc9bca4;
const gold = 0xf2c86b;
const cream = 0xf6eedf;
const brass = 0xc29852;
const warmGlass = 0xc6b494;
const neonRed = 0xff4038;

function awning(m, l, r, y, tint) {
  const back = y + 0.54, d = 0.96;
  m.quad([l, y, d], [r, y, d], [r, back, 0.04], [l, back, 0.04], tint, ENAMEL);
  face(m, l, r, y - 0.28, y, deepRed, ENAMEL, d);
  if (m.buildingLod) return;
  for (const x of [l, r]) m.tri([x, y, 0.04], [x, y, d], [x, back, 0.04], tint, ENAMEL);
  face(m, l, r, y - 0.24, y - 0.21, gold, BRONZE, d + 0.014);
  const n = Math.ceil((r - l) / 0.28);
  for (let j = 0; j < n; j++) {
    const x = l + (r - l) * j / n, w = (r - l) / n;
    m.tri([x, y - 0.28, d], [x + w * 0.5, y - 0.34, d], [x + w, y - 0.28, d], deepRed, ENAMEL);
  }
}

function gooseneck(m, x, y, d) {
  if (m.buildingLod) return;
  const a = [x, y, d], b = [x, y + 0.1, d + 0.22], c = [x, y + 0.08, d + 0.42], e = [x, y - 0.05, d + 0.52];
  for (const [p, q] of [[a, b], [b, c], [c, e]]) m.tube(p, q, 0.017, 0.018, iron, 5, ENAMEL);
  m.cyl(x, y - 0.11, e[2], 0.14, 0.12, iron, 8, 0.045, ENAMEL, false);
  m.cyl(x, y - 0.165, e[2], 0.12, 0.01, 0xffe4ad, 8, 0.12, MILK_GLASS);
}

function lanternEmblem(m, x, y, d, r) {
  if (m.buildingLod === 2) return;
  const n = m.buildingLod ? 10 : 18;
  for (const [tint, rad, z] of [[gold, r * 1.12, d], [crimson, r, d + 0.008]]) {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      m.tri(
        [x, y, z],
        [x + Math.cos(a0) * rad, y + Math.sin(a0) * rad * 0.88, z],
        [x + Math.cos(a1) * rad, y + Math.sin(a1) * rad * 0.88, z],
        tint, ENAMEL
      );
    }
  }
  if (!m.buildingLod) {
    m.panel(x, y + r * 0.92, d + 0.012, r * 0.65, r * 0.16, gold, BRONZE);
    m.panel(x, y - r * 0.92, d + 0.012, r * 0.65, r * 0.16, gold, BRONZE);
    m.panel(x, y - r * 1.2, d + 0.012, r * 0.14, r * 0.42, gold, BRONZE);
  }
}

export function fuguExterior(m, b, w, lod) {
  m.buildingLod = lod;
  const h = b[4]; // 4.46m
  // Flat gravel roof with stone parapet coping
  m.at().flat(b[6], b[3] + h, 0x5c5855, 10);
  course(m, b[6][0], b[3] + h - 0.18, b[3] + h + 0.24, 0.16, stone, CUT_STONE);

  for (let i = 0; i < 4; i++) {
    const wall = facade(m, b, w, i);
    const { len: L, foot } = wall;

    if (i !== 1) {
      // Side & rear masonry walls (facade 3 is the rear alley wall)
      face(m, 0, L, foot, h, i === 3 ? darkBrick : brick, STREET_BRICK);
      if (i === 3 && lod < 2) {
        // Rear kitchen service door & exhaust louver
        const g = wall.level(L * 0.5);
        face(m, L * 0.5 - 0.55, L * 0.5 + 0.55, g, g + 2.15, iron, ENAMEL, 0.04);
        m.panel(L * 0.25, h - 1.1, 0.06, 0.95, 0.72, 0x7b7f82, IRON_SASH, 1, 2);
      }
      continue;
    }

    // Front storefront facing NW onto West Gilman Street (facade 1, NE -> SW, len = 7.921m)
    const doorX = L * 0.38; // 3.010m from NE corner -> world (508.034, 277.890)
    const g = wall.level(doorX);
    const near = !lod;
    const dDoor = near ? -0.34 : 0;
    const signBot = 3.02;
    const signTop = h - 0.22;
    const sill = g + 0.56;
    const head = 2.66;

    // Corner masonry piers
    const pW = 0.34;
    face(m, 0, pW, foot, h, darkBrick, STREET_BRICK);
    face(m, L - pW, L, foot, h, darkBrick, STREET_BRICK);
    blade(m, pW * 0.5, pW, foot, signTop, 0.06, lacquer, ENAMEL);
    blade(m, L - pW * 0.5, pW, foot, signTop, 0.06, lacquer, ENAMEL);

    // Upper fascia signboard backing + crimson sign panel (visible at all LODs)
    face(m, pW, L - pW, signTop, h, darkBrick, STREET_BRICK);
    belt(m, pW, L - pW, signBot, signTop, 0.14, lacquer, ENAMEL);
    face(m, pW + 0.12, L - pW - 0.12, signBot + 0.1, signTop - 0.1, crimson, ENAMEL, 0.16);
    if (lod < 2) {
      if (near) {
        for (const y of [signBot + 0.11, signTop - 0.11]) {
          m.panel(L * 0.5, y, 0.175, L - pW * 2 - 0.22, 0.036, gold, BRONZE);
        }
        for (const x of [pW + 0.13, L - pW - 0.13]) {
          m.panel(x, (signBot + signTop) * 0.5, 0.175, 0.036, signTop - signBot - 0.2, gold, BRONZE);
        }
      }
      // Bold FUGU main title + ASIAN FUSION · SICHUAN subtitle
      capitals(m, 'FUGU', L * 0.5, signBot + 0.78, 0.19, 3.3, 0.56, gold);
      lettering(m, 'ASIAN FUSION · SICHUAN', L * 0.5, signBot + 0.28, 0.19, 4.9, 0.18, cream);
      lanternEmblem(m, pW + 0.72, (signBot + signTop) * 0.5, 0.175, 0.26);
      lanternEmblem(m, L - pW - 0.72, (signBot + signTop) * 0.5, 0.175, 0.26);
      // Gooseneck sign lamps across top of fascia
      for (const fx of [0.22, 0.5, 0.78]) gooseneck(m, L * fx, signTop + 0.04, 0.14);
    }

    // Transom band between storefront head and signboard
    face(m, pW, L - pW, head, signBot, lacquer, ENAMEL);

    // Recessed entrance door (at doorX = 4.911m)
    const dL = doorX - 0.62, dR = doorX + 0.62;
    entrance(m, 'Fugu Asian Fusion', doorX, g, 0);
    face(m, dL, dR, foot, g + 0.02, stone, CUT_STONE);
    recess(m, dL, dR, g, head, -dDoor, lacquer, ENAMEL);
    face(m, dL, dR, g, head, lacquer, ENAMEL, dDoor);
    glazing(m, dL + 0.1, dR - 0.1, g + 0.2, g + 2.16, dDoor + 0.02, 1, 1, warmGlass, GLASS);
    glazing(m, dL + 0.08, dR - 0.08, g + 2.24, head - 0.06, dDoor + 0.02, 1, 1, warmGlass, GLASS);
    if (near) {
      threshold(m, wall.level, dL, dR, dDoor, 0.44, g);
      // Brushed brass vertical pull handle
      const hx = dR - 0.18;
      m.cyl(hx, g + 1.08, dDoor + 0.09, 0.017, 0.52, brass, 6, 0.017, BRONZE);
      for (const hy of [0.85, 1.31]) m.box(hx, g + hy, dDoor + 0.05, 0.03, 0.034, 0.09, brass, BRONZE);
      // Address number "411" in gold on transom + hours plaque on door
      address(m, '411', doorX, g + 2.42, dDoor + 0.04, 0.15, gold);
      m.panel(doorX - 0.04, g + 1.48, dDoor + 0.036, 0.34, 0.24, cream, ENAMEL);
      lettering(m, 'FUGU', doorX - 0.04, g + 1.54, dDoor + 0.044, 0.26, 0.065, crimson);
      lettering(m, 'OPEN', doorX - 0.04, g + 1.42, dDoor + 0.044, 0.24, 0.055, iron);
    }

    // Left narrow sidelight (pW .. dL) & right large picture window (dR .. L - pW)
    for (const [wl, wr, isMain] of [[pW, dL, false], [dR, L - pW, true]]) {
      face(m, wl, wr, foot, sill, lacquer, ENAMEL);
      glazing(m, wl, wr, sill, head, 0, isMain ? 3 : 1, 1, warmGlass, GLASS);
      belt(m, wl, wr, sill - 0.05, sill + 0.03, 0.07, brass, BRONZE);
      if (near && isMain) {
        // Dark kick-panel trim
        face(m, wl + 0.1, wr - 0.1, foot + 0.12, sill - 0.1, deepRed, ENAMEL, 0.022);
        // Glowing red OPEN neon sign in front window
        const nx = wl + (wr - wl) * 0.28;
        m.panel(nx, sill + 1.25, 0.035, 0.68, 0.32, 0x1a1516, ENAMEL);
        lettering(m, 'OPEN', nx, sill + 1.25, 0.048, 0.56, 0.18, neonRed);
        // Posted menu board in the right half of the display window
        const mx = wl + (wr - wl) * 0.74;
        m.panel(mx, sill + 0.85, 0.035, 0.62, 0.84, cream, ENAMEL);
        m.panel(mx, sill + 1.16, 0.042, 0.54, 0.14, crimson, ENAMEL);
        lettering(m, 'MENU', mx, sill + 1.16, 0.05, 0.42, 0.085, gold);
        for (let row = 0; row < 6; row++) {
          m.panel(mx, sill + 1.0 - row * 0.09, 0.042, 0.46, 0.022, iron, ENAMEL);
        }
      }
    }

    // Burgundy scalloped awning over storefront (visible at all LODs)
    awning(m, pW, L - pW, head + 0.04, crimson);

    // Projecting vertical blade sign on the NE corner facing down W. Gilman St toward State St
    {
      const bx = 0.2;
      const wallAngle = Math.atan2(m.sin, m.cos);
      m.box(bx, 3.25, 0.56, 0.16, 1.85, 0.72, crimson, ENAMEL);
      if (lod < 2) {
        m.box(bx, 4.02, 0.24, 0.06, 0.06, 0.54, iron, ENAMEL);
        m.box(bx, 2.48, 0.24, 0.06, 0.06, 0.54, iron, ENAMEL);
        for (const side of [-1, 1]) {
          const [X, , Z] = m.point(bx + side * 0.09, 0, 0.56);
          const saved = { x: m.x, y: m.y, z: m.z, cos: m.cos, sin: m.sin };
          m.at(X, b[3], Z, wallAngle - side * Math.PI / 2);
          [...'FUGU'].forEach((ch, idx) =>
            lettering(m, ch, 0, 3.84 - idx * 0.4, 0.012, 0.34, 0.32, gold)
          );
          Object.assign(m, saved);
        }
      }
    }
  }

  // Rooftop kitchen exhaust hood & HVAC units (visible from aerial / nearby taller buildings)
  if (lod < 2) {
    const p = b[6][0];
    const cx = (p[0] + p[2] + p[4] + p[6]) * 0.25;
    const cz = (p[1] + p[3] + p[5] + p[7]) * 0.25;
    const ry = b[3] + h;
    facade(m, b, w, 1);
    const roofAngle = Math.atan2(m.sin, m.cos);
    m.at(cx, ry, cz, roofAngle);
    m.box(0.8, 0.55, 5.8, 1.5, 1.1, 1.9, 0x8f9498, ENAMEL);
    m.cyl(-0.6, 0.75, 7.2, 0.42, 1.5, 0xa2a7ab, 10, 0.42, ENAMEL);
    m.box(-0.6, 1.48, 7.2, 1.05, 0.35, 1.05, 0x7e8387, ENAMEL);
    m.box(0.2, 0.42, -2.5, 1.8, 0.84, 1.4, 0x7c8084, ENAMEL);
  }
  m.at();
}
