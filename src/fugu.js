// Enterable Fugu Asian Fusion interior module (411 W. Gilman St., Madison).
// Implements the standard indoor visit contract consumed by src/indoors.js.
import * as T from 'three';
import {angle, counters, exits, floor, fuguArea, origin, spawn, staff} from './fugu-plan.js';
import {createFuguTextures} from './fugu-textures.js';
import {buildFuguRoom} from './fugu-room.js';

export async function createFugu({scene, renderer, compact = false, light}) {
  const root = new T.Group();
  root.name = 'Fugu Asian Fusion';

  const anisotropy = compact || light?.software
    ? 1
    : Math.min(4, renderer?.capabilities?.getMaxAnisotropy?.() || 1);

  const textures = createFuguTextures(anisotropy);
  const built = buildFuguRoom(textures, compact);

  built.group.position.set(origin.x, floor, origin.z);
  built.group.rotation.y = -angle;
  root.add(built.group);
  scene.add(root);

  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let active = true;

  return {
    floor,
    seats: built.seats,
    counters: counters.map(c => ({ ...c })),
    staff: staff.map(s => ({ ...s })),
    spawn: { ...spawn },
    exits: exits.map(e => ({ ...e })),
    visibleAt: () => active,
    areaAt: fuguArea,
    floorAt: () => floor,
    blocked: (x, z, r = 0.34) => !active || built.stage.blocked(x, z, r),
    tick(time) {
      if (!active || reduced?.matches) return;
      // Gentle lantern sway
      for (const l of built.animated.lanterns) {
        l.group.rotation.z = Math.sin(time * 0.7 + l.phase) * 0.018;
        l.group.rotation.x = Math.cos(time * 0.55 + l.phase) * 0.012;
      }
      // Swimming pufferfish & koi inside the rear Fugu aquarium
      for (const f of built.animated.fish) {
        const dx = Math.sin(time * f.speed + f.phase) * 0.42;
        const dir = Math.cos(time * f.speed + f.phase);
        f.group.position.x = f.baseX + dx;
        f.group.position.y = f.baseY + Math.sin(time * 1.4 + f.phase) * 0.05;
        f.group.rotation.y = dir >= 0 ? 0 : Math.PI;
      }
      // Rising steam wisps above the open kitchen pass-through
      for (const s of built.animated.steam) {
        const cycle = (time * 0.45 + s.phase) % 1;
        s.mesh.position.y = s.baseY + cycle * 0.42;
        const scale = 0.7 + cycle * 0.9;
        s.mesh.scale.set(scale, scale * 1.2, scale);
      }
    },
    dispose() {
      if (!active) return;
      active = false;
      root.removeFromParent();
      built.dispose();
      textures.dispose();
      root.clear();
    }
  };
}
