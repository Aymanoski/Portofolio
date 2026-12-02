/**
 * A line-for-line port of the 2023 Java engine (game.engine.*): Battle, Lane,
 * the four Titan classes, the four Weapons and their registries, with the
 * exact CSV stats. Each turn also returns an event log so the renderer can
 * animate what the engine decided.
 */

export const TITANS = {
  1: { name: "Pure Titan", hp: 100, dmg: 15, height: 15, speed: 10, res: 10, danger: 1 },
  2: { name: "Abnormal Titan", hp: 100, dmg: 20, height: 10, speed: 15, res: 15, danger: 2 },
  3: { name: "Armored Titan", hp: 200, dmg: 85, height: 15, speed: 10, res: 30, danger: 3 },
  4: { name: "Colossal Titan", hp: 1000, dmg: 100, height: 60, speed: 5, res: 60, danger: 4 },
} as const;
export type TitanCode = keyof typeof TITANS;

export const WEAPONS = {
  1: { cls: "PiercingCannon", name: "Anti Titan Shell", price: 25, dmg: 10 },
  2: { cls: "SniperCannon", name: "Long Range Spear", price: 25, dmg: 35 },
  3: { cls: "VolleySpreadCannon", name: "Wall Spread Cannon", price: 100, dmg: 5, min: 20, max: 50 },
  4: { cls: "WallTrap", name: "Proximity Trap", price: 75, dmg: 100 },
} as const;
export type WeaponCode = keyof typeof WEAPONS;

const PHASES: Record<Phase, TitanCode[]> = {
  EARLY: [1, 1, 1, 2, 1, 3, 4],
  INTENSE: [2, 2, 2, 1, 3, 3, 4],
  GRUMBLING: [4, 4, 4, 4, 4, 4, 4],
};
export type Phase = "EARLY" | "INTENSE" | "GRUMBLING";
const WALL_BASE_HEALTH = 10000;

export type Titan = { id: number; code: TitanCode; hp: number; dist: number; speed: number; lane: number };
export type Weapon = { id: number; code: WeaponCode; lane: number };
export type Lane = { index: number; wall: number; danger: number; titans: Titan[]; weapons: Weapon[]; lost: boolean };

export type Ev =
  | { k: "move"; id: number; from: number; to: number }
  | { k: "shot"; weapon: Weapon; hits: { id: number; dmg: number; killed: boolean }[] }
  | { k: "wall"; lane: number; id: number; dmg: number; times: number }
  | { k: "spawn"; titan: Titan }
  | { k: "buy"; weapon: Weapon }
  | { k: "lost"; lane: number }
  | { k: "phase"; phase: Phase };

let uid = 1;

export class Battle {
  turn: number;
  resources: number;
  phase: Phase = "EARLY";
  perTurn = 1;
  score: number;
  lanes: Lane[] = []; // originalLanes
  approaching: Titan[] = [];
  spawnDistance: number;

  constructor(turn: number, score: number, spawnDistance: number, lanes: number, resPerLane: number) {
    this.spawnDistance = spawnDistance;
    this.turn = turn;
    this.score = score;
    this.resources = resPerLane * lanes;
    for (let i = 0; i < lanes; i++) this.lanes.push({ index: i, wall: WALL_BASE_HEALTH, danger: 0, titans: [], weapons: [], lost: false });
  }

  /** The PriorityQueue<Lane>: live lanes, least danger first (stable). */
  private liveLanes() {
    return this.lanes.filter((l) => !l.lost).sort((a, b) => a.danger - b.danger);
  }
  /** Lane.titans is a PriorityQueue<Titan> ordered by distance to the wall. */
  private byDistance(l: Lane) {
    return [...l.titans].sort((a, b) => a.dist - b.dist);
  }

  private refill() {
    for (const code of PHASES[this.phase]) {
      const t = TITANS[code];
      this.approaching.push({ id: uid++, code, hp: t.hp, dist: this.spawnDistance, speed: t.speed, lane: -1 });
    }
  }

  /** Attackee.takeDamage, with ArmoredTitan's override (damage / 4). */
  private damage(t: Titan, dmg: number) {
    const real = t.code === 3 ? Math.floor(dmg / 4) : dmg;
    t.hp = Math.max(0, t.hp - real);
    return { real, res: t.hp <= 0 ? TITANS[t.code].res : 0 };
  }

  private weaponTurn(w: Weapon, l: Lane, log: Ev[]) {
    const spec = WEAPONS[w.code];
    const q = this.byDistance(l);
    const hits: { id: number; dmg: number; killed: boolean }[] = [];
    let gained = 0;
    const hit = (t: Titan) => {
      const { real, res } = this.damage(t, spec.dmg);
      gained += res;
      hits.push({ id: t.id, dmg: real, killed: t.hp <= 0 });
    };
    if (w.code === 1) q.slice(0, 5).forEach(hit); // PiercingCannon: the 5 nearest
    else if (w.code === 2) q[0] && hit(q[0]); // SniperCannon: the nearest
    else if (w.code === 3) {
      // VolleySpreadCannon: everything up to maxRange, damaging only past minRange
      for (const t of q) {
        if (t.dist > WEAPONS[3].max) break;
        if (t.dist >= WEAPONS[3].min) hit(t);
      }
    } else if (w.code === 4) q[0] && q[0].dist <= 0 && hit(q[0]); // WallTrap: only once it reached the wall
    l.titans = l.titans.filter((t) => t.hp > 0);
    if (hits.length) log.push({ k: "shot", weapon: w, hits });
    return gained;
  }

  private performTurn(log: Ev[]) {
    const live = this.liveLanes();
    // moveTitans (ColossalTitan speeds up by 1 every move)
    for (const l of live)
      for (const t of l.titans)
        if (t.dist > 0) {
          const from = t.dist;
          t.dist = Math.max(0, t.dist - t.speed);
          if (t.code === 4) t.speed += 1;
          log.push({ k: "move", id: t.id, from, to: t.dist });
        }
    // performWeaponsAttacks
    let gained = 0;
    for (const l of live) for (const w of l.weapons) gained += this.weaponTurn(w, l, log);
    this.resources += gained;
    this.score += gained;
    // performTitansAttacks (AbnormalTitan strikes twice unless the first blow breaks the wall)
    for (const l of live) {
      for (const t of this.byDistance(l)) {
        if (t.dist > 0) continue;
        const dmg = TITANS[t.code].dmg;
        let times = 1;
        l.wall = Math.max(0, l.wall - dmg);
        if (t.code === 2 && l.wall > 0) {
          l.wall = Math.max(0, l.wall - dmg);
          times = 2;
        }
        log.push({ k: "wall", lane: l.index, id: t.id, dmg, times });
      }
      if (l.wall <= 0 && !l.lost) {
        l.lost = true;
        log.push({ k: "lost", lane: l.index });
      }
    }
    // addTurnTitansToLane: all of this turn's titans go to the least dangerous lane
    const target = this.liveLanes()[0];
    if (target)
      for (let i = 0; i < this.perTurn; i++) {
        if (!this.approaching.length) this.refill();
        const t = this.approaching.shift()!;
        t.lane = target.index;
        target.titans.push(t);
        log.push({ k: "spawn", titan: t });
      }
    // updateLanesDangerLevels
    for (const l of this.lanes) l.danger = l.titans.reduce((a, t) => a + TITANS[t.code].danger, 0);
    // finalizeTurns
    this.turn++;
    const before = this.phase;
    if (this.turn === 15) this.phase = "INTENSE";
    else if (this.turn === 30) this.phase = "GRUMBLING";
    else if (this.turn > 30 && this.turn % 5 === 0) this.perTurn *= 2;
    if (this.phase !== before) log.push({ k: "phase", phase: this.phase });
  }

  /** Battle.purchaseWeapon: buying costs resources and also plays a turn. */
  purchaseWeapon(code: WeaponCode, lane: number): Ev[] {
    const l = this.lanes[lane];
    if (l.lost) throw new Error("InvalidLaneException: Weapon purchase failed");
    if (this.resources < WEAPONS[code].price) throw new Error(`InsufficientResourcesException: ${this.resources}`);
    const w: Weapon = { id: uid++, code, lane };
    l.weapons.push(w);
    this.resources -= WEAPONS[code].price;
    const log: Ev[] = [{ k: "buy", weapon: w }];
    this.performTurn(log);
    return log;
  }

  passTurn(): Ev[] {
    const log: Ev[] = [];
    this.performTurn(log);
    return log;
  }

  isGameOver() {
    return this.lanes.every((l) => l.lost);
  }
}

/**
 * The preview plays itself. This commander stands in for the player at the
 * JavaFX shop buttons: one purchase (or a pass) per turn, aimed at the lane
 * the engine rates most dangerous.
 */
export function commanderTurn(b: Battle): Ev[] {
  const live = b.lanes.filter((l) => !l.lost);
  const hot = [...live].sort((a, c) => c.danger - a.danger || a.weapons.length - c.weapons.length)[0];
  if (!hot) return b.passTurn();
  const has = (l: Lane, c: WeaponCode) => l.weapons.filter((w) => w.code === c).length;
  const atWall = hot.titans.some((t) => t.dist <= 0);
  let pick: WeaponCode | null = null;
  if (atWall && b.resources >= 75 && has(hot, 4) < 2) pick = 4;
  else if (b.resources >= 100 && has(hot, 3) < 1 && hot.danger >= 3) pick = 3;
  else if (b.resources >= 25 && hot.danger > 0) pick = has(hot, 2) <= has(hot, 1) ? 2 : 1;
  return pick ? b.purchaseWeapon(pick, hot.index) : b.passTurn();
}

/** The Easy setup from Controller.switchtoME: new Battle(1, 0, 53, 3, 250). */
export const easyBattle = () => new Battle(1, 0, 53, 3, 250);
