/**
 * Juggernaut Ward Control
 * Script by 花曇り hanagumori
 */
/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/*!****************************************!*\
  !*** ./src/juggernaut_ward_control.ts ***!
  \****************************************/

/**
 * Juggernaut Ward Control — Melonity V2
 * Script by 花曇り hanagumori
 */
let JuggernautWardControl = {};
var juggernautWardControl;
(function (juggernautWardControl) {
    const MENU_LOCS = ['en', 'ru', 'cn', 'es'];
    const asLoc = (l) => l;
    function applyNameLocales(opt, map) {
        for (const loc of MENU_LOCS) {
            if (map[loc])
                opt.SetNameLocale(asLoc(loc), map[loc]);
        }
        return opt;
    }
    function applyTipLocales(opt, map) {
        for (const loc of MENU_LOCS) {
            if (map[loc])
                opt.SetTip2(map[loc], asLoc(loc));
        }
        return opt;
    }
    const PATH = ['Heroes', 'Agility', 'Juggernaut', 'Ward Control'];
    const HERO = 'npc_dota_hero_juggernaut';
    const WARD_UNIT = 'npc_dota_juggernaut_healing_ward';
    const ABILITY_WARD = 'juggernaut_healing_ward';
    const UPDATE_KEY = 'jugg.ward_control.update';
    const MOVE_KEY_HEAL = 'jugg.ward_control.move.heal';
    const MOVE_KEY_FLEE = 'jugg.ward_control.move.flee';
    const UPDATE_INTERVAL = 0.06;
    const MOVE_INTERVAL_HEAL = 0.38;
    const MOVE_INTERVAL_FLEE = 0.16;
    const HEAL_RADIUS_FALLBACK = 400;
    const FOLLOW_DIST = 220;
    const FOLLOW_DIST_MIN = 150;
    const SEARCH_RADIUS = 1600;
    const THREAT_SCAN = 2000;
    const ARRIVE_EPS = 55;
    const HOLD_EPS_HEAL = 155;
    const HOLD_EPS_FLEE = 60;
    const REISSUE_HEAL = 170;
    const REISSUE_FLEE = 75;
    const FLEE_STEP = 480;
    const SAFE_HOLD = 0.4;
    const MANUAL_PAUSE = 2.0;
    const SELF_SCORE_BONUS = 0.18;
    const WARD_HULL = 32;
    const HIT_PAD = 90;
    const REACT_TIME = 0.8;
    const RETURN_EXTRA = 120;
    const WARD_MS_FALLBACK = 325;
    const SAMPLE_DISTS = [160, 220, 280, 340];
    const SAMPLE_ANGLES = 12;
    const PATH_STEP = 300;
    const STUCK_TIME = 0.55;
    const WALK_SEARCH_RINGS = [0, 64, 128, 192, 256];
    const WALK_SEARCH_ANGLES = 8;
    const ModState = (Enum['modifierState']
        ?? Enum['ModifierState']
        ?? { MODIFIER_STATE_OUT_OF_GAME: 33 });
    let lastScanStats = {
        heroes: 0, enemies: 0, inRange: 0, added: 0,
        skipDead: 0, skipTeam: 0, skipIllusion: 0, skipDormant: 0, skipFar: 0, skipState: 0,
    };
    const runtime = {
        mode: 'heal',
        wardIndex: null,
        dest: null,
        goal: null,
        safeSince: -1e9,
        manualUntil: -1e9,
        lastOrderAt: -1e9,
        stuckSince: -1e9,
        lastProgressDist: Infinity,
    };
    let myHero = null;
    let localPlayer = null;
    let internalOrderDepth = 0;
    let drawWard = null;
    let debugSnap = null;
    let ratio = 1;
    let font = null;
    let fontSmall = null;
    applyNameLocales(Menu.AddLabel(PATH, 'Ward Control').MergeWithNext(), { en: 'Ward Control', ru: 'Ward Control', cn: '守卫控制', es: 'Ward Control' });
    Menu.SetImage(PATH, 'panorama/images/spellicons/juggernaut_healing_ward_png.vtex_c');
    Menu.SetPathLocale(PATH, 'ru', ['Герои', 'Ловкость', 'Juggernaut', 'Ward Control']);
    Menu.SetPathLocale(PATH, 'cn', ['英雄', '敏捷', 'Juggernaut', 'Ward Control']);
    Menu.SetPathLocale(PATH, 'es', ['Héroes', 'Agilidad', 'Juggernaut', 'Ward Control']);
    function setDepsDisabled(off) {
        healAlliesOpt.SetDisabled(off);
        allyHpOpt.SetDisabled(off);
        creepsOpt.SetDisabled(off);
        drawOpt.SetDisabled(off);
    }
    let enabled = applyTipLocales(applyNameLocales(Menu.AddToggle(PATH, 'Enable', true)
        .SetGeneral(true)
        .MergeWithNext()
        .OnChange(s => {
        enabled = s.newValue;
        setDepsDisabled(!enabled);
        if (!enabled)
            resetRuntime();
    }), { en: 'Enable', ru: 'Включить', cn: '启用', es: 'Activar' }), {
        en: 'Controls an existing Healing Ward: heals you/allies, flees by each enemy attack range, uses GridNav pathing, soft MoveTo so hero control stays free. Manual ward orders pause auto ~2s.',
        ru: 'Ведёт уже призванный Healing Ward: лечит вас/союзников, уходит по attack range каждого врага, путь через GridNav, мягкий MoveTo без перехвата героя. Ручной приказ варду — пауза ~2с.',
        cn: '控制已召唤的治疗守卫：治疗自己/友军，按敌人攻击距离撤离，GridNav寻路，软MoveTo不抢英雄操作。手动下令暂停约2秒。',
        es: 'Controla el Healing Ward existente: cura, huye según attack range, pathing GridNav, MoveTo suave sin quitar el héroe. Orden manual: pausa ~2s.',
    }).GetValue();
    const healAlliesOpt = applyTipLocales(applyNameLocales(Menu.AddToggle(PATH, 'Heal allies', true)
        .MergeWithNext()
        .OnChange(s => { healAllies = s.newValue; }), { en: 'Heal allies', ru: 'Лечить союзников', cn: '治疗友军', es: 'Curar aliados' }), {
        en: 'Also cover nearby allied heroes inside the aura. Off = prioritize only you. Ward stays ~220 behind the heal target, never on the model.',
        ru: 'Также покрывать союзных героев в ауре. Выкл = только вы. Вард держится ~220 сзади цели лечения, не в модельке.',
        cn: '同时覆盖光环内友方英雄。关闭则只优先自己。守卫保持在目标后方约220，不贴模型。',
        es: 'También cubre aliados en el aura. Off = solo tú. El ward se queda ~220 detrás del objetivo, no en el modelo.',
    });
    let healAllies = healAlliesOpt.GetValue();
    const allyHpOpt = applyTipLocales(applyNameLocales(Menu.AddSlider(PATH, 'Ally HP %', 1, 100, 92, 1)
        .MergeWithNext()
        .OnChange(s => { allyHpPct = s.newValue; }), { en: 'Ally HP %', ru: 'HP союзника %', cn: '友军生命%', es: 'HP aliado %' }), {
        en: 'Allies at/below this HP% get heal priority. You always count. Lower = only seriously wounded allies.',
        ru: 'Союзники на/ниже этого HP% в приоритете. Вы всегда учитываетесь. Ниже = только сильно раненые.',
        cn: '生命≤该百分比的友军优先。自己始终计入。越低=只照顾重伤友军。',
        es: 'Aliados en/bajo este HP% tienen prioridad. Tú siempre cuentas. Más bajo = solo muy heridos.',
    });
    let allyHpPct = allyHpOpt.GetValue();
    const creepsOpt = applyTipLocales(applyNameLocales(Menu.AddToggle(PATH, 'Fear creeps', true)
        .MergeWithNext()
        .OnChange(s => { fearCreeps = s.newValue; }), { en: 'Fear creeps', ru: 'Бояться крипов', cn: '躲避小兵', es: 'Temer creeps' }), {
        en: 'Treat lane creeps (and similar) as threats — they one-shot the ward. Off = only enemy heroes.',
        ru: 'Считать крипов угрозой — вард падает от 1 удара. Выкл = только вражеские герои.',
        cn: '把小兵也当作威胁（守卫一击即碎）。关闭=只怕敌方英雄。',
        es: 'Trata creeps como amenaza (el ward muere de un golpe). Off = solo héroes.',
    });
    let fearCreeps = creepsOpt.GetValue();
    const drawOpt = applyTipLocales(applyNameLocales(Menu.AddToggle(PATH, 'Debug', false)
        .OnChange(s => { drawEnabled = s.newValue; if (!drawEnabled)
        debugSnap = null; }), { en: 'Debug', ru: 'Дебаг', cn: '调试', es: 'Debug' }), {
        en: 'Red ring = hit range (AR+hull+pad). Yellow = early flee keep-out. Panel + F10 log: mode, threats, AR/hit/dist/margin.',
        ru: 'Красное кольцо = hit (AR+hull+pad). Жёлтое = ранний keep. Панель + F10: mode, угрозы, AR/hit/dist/margin.',
        cn: '红环=命中距离(AR+hull+pad)。黄环=提前撤离。面板+F10：mode、威胁、AR/hit/dist/margin。',
        es: 'Rojo = hit (AR+hull+pad). Amarillo = keep temprano. Panel + F10: mode, amenazas, AR/hit/dist/margin.',
    });
    let drawEnabled = drawOpt.GetValue();
    setDepsDisabled(!enabled);
    function resetRuntime() {
        runtime.mode = 'heal';
        runtime.wardIndex = null;
        runtime.dest = null;
        runtime.goal = null;
        runtime.safeSince = -1e9;
        runtime.manualUntil = -1e9;
        runtime.lastOrderAt = -1e9;
        runtime.stuckSince = -1e9;
        runtime.lastProgressDist = Infinity;
        drawWard = null;
        debugSnap = null;
    }
    function ensureHero() {
        if (!myHero || !myHero.IsExist())
            myHero = EntitySystem.GetLocalHero();
        return myHero;
    }
    function ensurePlayer() {
        if (!localPlayer || !localPlayer.IsValid())
            localPlayer = EntitySystem.GetLocalPlayer();
        return localPlayer;
    }
    function nowGame() {
        return GameRules.GetGameTime();
    }
    function dist2(a, b) {
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        return Math.sqrt(dx * dx + dy * dy);
    }
    function projectToward(from, toward, distance, clamp) {
        const dx = toward.x - from.x;
        const dy = toward.y - from.y;
        const travel = Math.sqrt(dx * dx + dy * dy);
        if (travel <= 1)
            return new Vector(from.x, from.y, from.z);
        if (clamp && distance >= travel)
            return new Vector(toward.x, toward.y, from.z);
        const scale = distance / travel;
        return new Vector(from.x + dx * scale, from.y + dy * scale, from.z);
    }
    function awayFrom(from, threat, distance) {
        const dx = from.x - threat.x;
        const dy = from.y - threat.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len <= 1)
            return new Vector(from.x + distance, from.y, from.z);
        const scale = distance / len;
        return new Vector(from.x + dx * scale, from.y + dy * scale, from.z);
    }
    function isWalkable(pos) {
        try {
            return GridNav.IsTraversable(pos, false);
        }
        catch {
            return true;
        }
    }
    function findNearbyWalkable(want, from) {
        if (isWalkable(want))
            return want;
        let best = null;
        let bestScore = Infinity;
        for (let r = 1; r < WALK_SEARCH_RINGS.length; r++) {
            const rad = WALK_SEARCH_RINGS[r];
            for (let a = 0; a < WALK_SEARCH_ANGLES; a++) {
                const ang = (Math.PI * 2 * a) / WALK_SEARCH_ANGLES;
                const p = new Vector(want.x + Math.cos(ang) * rad, want.y + Math.sin(ang) * rad, want.z);
                if (!isWalkable(p))
                    continue;
                const score = dist2(want, p) * 2 + dist2(from, p) * 0.35;
                if (score < bestScore) {
                    bestScore = score;
                    best = p;
                }
            }
            if (best)
                return best;
        }
        return null;
    }
    function pickPathWaypoint(from, path, finalWant) {
        let best = finalWant;
        let bestScore = Infinity;
        for (let i = 0; i < path.length; i++) {
            const p = path[i];
            const d = dist2(from, p);
            if (d < 70)
                continue;
            const score = Math.abs(d - PATH_STEP);
            if (score < bestScore) {
                bestScore = score;
                best = p;
            }
            if (d >= PATH_STEP && d <= PATH_STEP + 180)
                return p;
        }
        if (path.length > 0) {
            const last = path[path.length - 1];
            if (dist2(from, last) > 70)
                return last;
        }
        return best;
    }
    function resolveWalkDest(from, want) {
        const grounded = findNearbyWalkable(want, from) ?? want;
        try {
            const info = GridNav.FindPath(from, grounded, false, true);
            if (info && info.hasPath && info.path && info.path.length > 0) {
                return pickPathWaypoint(from, info.path, grounded);
            }
        }
        catch { /* ignore */ }
        return grounded;
    }
    function hpPct(unit) {
        const max = unit.GetMaxHealth() || 1;
        return (unit.GetHealth() / max) * 100;
    }
    function healRadius(me) {
        const ab = me.GetAbility(ABILITY_WARD);
        if (!ab)
            return HEAL_RADIUS_FALLBACK;
        try {
            const aoe = ab.GetAOERadius();
            if (aoe > 0)
                return aoe;
        }
        catch { /* ignore */ }
        try {
            const r = ab.GetLevelSpecialValueFor('healing_ward_aura_radius');
            if (r > 0)
                return r;
        }
        catch { /* ignore */ }
        try {
            const r2 = ab.GetLevelSpecialValueFor('radius');
            if (r2 > 0)
                return r2;
        }
        catch { /* ignore */ }
        return HEAL_RADIUS_FALLBACK;
    }
    function isOurWard(unit, me, player) {
        if (!unit.IsExist() || !unit.IsAlive())
            return false;
        if (unit.GetUnitName() !== WARD_UNIT)
            return false;
        if (!unit.IsSameTeam(me))
            return false;
        try {
            if (unit.IsControllableByPlayer(player))
                return true;
        }
        catch { /* ignore */ }
        try {
            const owner = unit.GetOwnerRecursive() ?? unit.GetOwner();
            if (owner && owner.IsExist() && owner.GetIndex() === me.GetIndex())
                return true;
        }
        catch { /* ignore */ }
        return false;
    }
    function findWard(me, player) {
        if (runtime.wardIndex != null) {
            const cached = EntitySystem.GetByIndex(runtime.wardIndex);
            if (cached && isOurWard(cached, me, player))
                return cached;
        }
        const list = EntitySystem.GetNPCsList();
        for (let i = 0; i < list.length; i++) {
            const u = list[i];
            if (!isOurWard(u, me, player))
                continue;
            runtime.wardIndex = u.GetIndex();
            return u;
        }
        runtime.wardIndex = null;
        return null;
    }
    function canThreaten(unit) {
        if (!unit.IsExist() || !unit.IsAlive())
            return false;
        try {
            if (unit.HasState(ModState.MODIFIER_STATE_OUT_OF_GAME))
                return false;
        }
        catch { /* ignore */ }
        return true;
    }
    function unitHull(unit) {
        try {
            return unit.GetHullRadius() || 24;
        }
        catch {
            return 24;
        }
    }
    function unitMoveSpeed(unit) {
        try {
            const ms = unit.GetMoveSpeed();
            if (ms > 1)
                return ms;
        }
        catch { /* ignore */ }
        return 300;
    }
    function wardMoveSpeed(ward) {
        try {
            const ms = ward.GetMoveSpeed();
            if (ms > 1)
                return ms;
        }
        catch { /* ignore */ }
        return WARD_MS_FALLBACK;
    }
    function hitReach(unit, arOverride, hullOverride) {
        const ar = arOverride ?? (unit.GetAttackRangeWithBonus() || unit.GetAttackRange() || 150);
        const hull = hullOverride ?? unitHull(unit);
        return ar + hull + WARD_HULL + HIT_PAD;
    }
    function keepOutFromHit(hit, enemyMs, wardMs) {
        const closeMs = Math.max(enemyMs * 0.35, enemyMs - wardMs * 0.65);
        return hit + closeMs * REACT_TIME;
    }
    function shortUnitName(unit) {
        return (unit.GetUnitName() || '?')
            .replace(/^npc_dota_hero_/, '')
            .replace(/^npc_dota_/, '')
            .slice(0, 14);
    }
    function pushThreat(out, seen, unit, fromPos, wardMs) {
        const idx = unit.GetIndex();
        if (seen.has(idx))
            return false;
        seen.add(idx);
        const pos = unit.GetAbsOrigin();
        const arBase = unit.GetAttackRange() || 0;
        const ar = unit.GetAttackRangeWithBonus() || arBase || 150;
        const hull = unitHull(unit);
        const hit = hitReach(unit, ar, hull);
        const ms = unitMoveSpeed(unit);
        let ranged = false;
        try {
            ranged = unit.IsRanged();
        }
        catch {
            ranged = ar > 200;
        }
        out.push({
            unit, pos, hit,
            keep: keepOutFromHit(hit, ms, wardMs),
            dist: dist2(fromPos, pos),
            ms, ar: arBase, arBonus: ar, hull, ranged,
            name: shortUnitName(unit),
            isHero: unit.IsHero(),
        });
        return true;
    }
    function collectThreats(ward, me) {
        const out = [];
        const seen = new Set();
        const wPos = ward.GetAbsOrigin();
        const wardMs = wardMoveSpeed(ward);
        const stats = {
            heroes: 0, enemies: 0, inRange: 0, added: 0,
            skipDead: 0, skipTeam: 0, skipIllusion: 0, skipDormant: 0, skipFar: 0, skipState: 0,
        };
        const heroes = EntitySystem.GetHeroesList();
        stats.heroes = heroes.length;
        for (let i = 0; i < heroes.length; i++) {
            const h = heroes[i];
            if (!h || !h.IsExist() || !h.IsAlive()) {
                stats.skipDead++;
                continue;
            }
            if (h.IsSameTeam(me)) {
                stats.skipTeam++;
                continue;
            }
            stats.enemies++;
            if (h.IsIllusion()) {
                stats.skipIllusion++;
                continue;
            }
            if (h.IsDormant()) {
                stats.skipDormant++;
                continue;
            }
            if (!canThreaten(h)) {
                stats.skipState++;
                continue;
            }
            if (dist2(wPos, h.GetAbsOrigin()) > THREAT_SCAN) {
                stats.skipFar++;
                continue;
            }
            stats.inRange++;
            if (pushThreat(out, seen, h, wPos, wardMs))
                stats.added++;
        }
        if (fearCreeps) {
            const units = me.GetUnitsInRadius(THREAT_SCAN, Enum.TeamType.TEAM_ENEMY);
            let creepAdded = 0;
            for (let i = 0; i < units.length; i++) {
                const u = units[i];
                if (!u || !u.IsExist() || !u.IsAlive() || u.IsHero() || !u.IsCreep())
                    continue;
                if (u.IsDormant() || !canThreaten(u))
                    continue;
                if (dist2(wPos, u.GetAbsOrigin()) > THREAT_SCAN)
                    continue;
                if (pushThreat(out, seen, u, wPos, wardMs))
                    creepAdded++;
            }
            if (creepAdded === 0) {
                const npcs = EntitySystem.GetNPCsList();
                for (let i = 0; i < npcs.length; i++) {
                    const u = npcs[i];
                    if (!u || !u.IsExist() || !u.IsAlive() || u.IsHero() || !u.IsCreep())
                        continue;
                    if (u.IsSameTeam(me) || u.IsDormant() || !canThreaten(u))
                        continue;
                    if (dist2(wPos, u.GetAbsOrigin()) > Math.min(THREAT_SCAN, 900))
                        continue;
                    pushThreat(out, seen, u, wPos, wardMs);
                }
            }
        }
        for (let i = 0; i < out.length; i++) {
            out[i].pos = out[i].unit.GetAbsOrigin();
            out[i].dist = dist2(wPos, out[i].pos);
        }
        lastScanStats = stats;
        return out;
    }
    function formatScanStats(s) {
        return `h=${s.heroes} enem=${s.enemies} near=${s.inRange} add=${s.added} dead=${s.skipDead} team=${s.skipTeam} illu=${s.skipIllusion} dorm=${s.skipDormant} far=${s.skipFar} state=${s.skipState}`;
    }
    function marginAt(pos, threats) {
        if (threats.length === 0)
            return 9999;
        let worst = Infinity;
        for (let i = 0; i < threats.length; i++) {
            const m = dist2(pos, threats[i].pos) - threats[i].hit;
            if (m < worst)
                worst = m;
        }
        return worst;
    }
    function keepMarginAt(pos, threats) {
        if (threats.length === 0)
            return 9999;
        let worst = Infinity;
        for (let i = 0; i < threats.length; i++) {
            const m = dist2(pos, threats[i].pos) - threats[i].keep;
            if (m < worst)
                worst = m;
        }
        return worst;
    }
    function isPressured(wardPos, threats) {
        return keepMarginAt(wardPos, threats) <= 0;
    }
    function isComfortablySafe(wardPos, threats) {
        for (let i = 0; i < threats.length; i++) {
            if (dist2(wardPos, threats[i].pos) <= threats[i].keep + RETURN_EXTRA)
                return false;
        }
        return true;
    }
    function pickHealTarget(me) {
        const pick = { hero: me, score: -Infinity };
        const consider = (h, isSelf) => {
            if (!h.IsExist() || !h.IsAlive())
                return;
            const pct = hpPct(h);
            if (!isSelf && pct > allyHpPct)
                return;
            const score = (100 - pct) / 100 + (isSelf ? SELF_SCORE_BONUS : 0);
            if (score > pick.score) {
                pick.score = score;
                pick.hero = h;
            }
        };
        consider(me, true);
        if (healAllies) {
            const allies = me.GetHeroesInRadius(SEARCH_RADIUS, Enum.TeamType.TEAM_FRIEND);
            for (let i = 0; i < allies.length; i++) {
                const a = allies[i];
                if (!a || a.GetIndex() === me.GetIndex() || a.IsIllusion() || a.IsDormant())
                    continue;
                consider(a, false);
            }
        }
        return pick.hero;
    }
    function behindDir(target) {
        try {
            const fwd = target.GetRotation().GetForward();
            const fl = Math.sqrt(fwd.x * fwd.x + fwd.y * fwd.y) || 1;
            return { x: -fwd.x / fl, y: -fwd.y / fl };
        }
        catch {
            return { x: 0, y: -1 };
        }
    }
    function awayDirFromThreats(origin, threats) {
        if (threats.length === 0)
            return null;
        let rx = 0;
        let ry = 0;
        for (let i = 0; i < threats.length; i++) {
            const t = threats[i];
            const dx = origin.x - t.pos.x;
            const dy = origin.y - t.pos.y;
            const len = Math.sqrt(dx * dx + dy * dy) || 1;
            const weight = (1 + t.hit / 400) / Math.max(80, dist2(origin, t.pos));
            rx += (dx / len) * weight;
            ry += (dy / len) * weight;
        }
        const rLen = Math.sqrt(rx * rx + ry * ry);
        if (rLen < 0.01)
            return null;
        return { x: rx / rLen, y: ry / rLen };
    }
    function computeFleeDest(ward, me, threats) {
        const wPos = ward.GetAbsOrigin();
        let tx = 0;
        let ty = 0;
        let best = null;
        for (let i = 0; i < threats.length; i++) {
            const t = threats[i];
            const inside = Math.max(1, t.keep + 40 - t.dist);
            const dx = wPos.x - t.pos.x;
            const dy = wPos.y - t.pos.y;
            const len = Math.sqrt(dx * dx + dy * dy) || 1;
            tx += (dx / len) * inside;
            ty += (dy / len) * inside;
            if (!best || t.dist - t.hit < best.dist - best.hit)
                best = t;
        }
        let dest;
        const tLen = Math.sqrt(tx * tx + ty * ty);
        const step = best ? Math.max(FLEE_STEP, best.keep - best.dist + 200) : FLEE_STEP;
        if (tLen > 0.01) {
            dest = new Vector(wPos.x + (tx / tLen) * step, wPos.y + (ty / tLen) * step, wPos.z);
        }
        else if (best) {
            dest = awayFrom(wPos, best.pos, step);
        }
        else {
            dest = awayFrom(wPos, me.GetAbsOrigin(), step);
        }
        try {
            const fountain = me.GetFountainPosition();
            if (fountain && (Math.abs(fountain.x) > 1 || Math.abs(fountain.y) > 1)) {
                const bias = projectToward(dest, fountain, 100, false);
                dest = new Vector(dest.x * 0.75 + bias.x * 0.25, dest.y * 0.75 + bias.y * 0.25, wPos.z);
            }
        }
        catch { /* ignore */ }
        return findNearbyWalkable(dest, wPos) ?? dest;
    }
    function computeHealPlan(me, ward, threats, radius) {
        const target = pickHealTarget(me);
        const origin = target.GetAbsOrigin();
        const wPos = ward.GetAbsOrigin();
        const z = wPos.z;
        const maxHeal = Math.min(radius * 0.85, 360);
        const candidates = [];
        const back = behindDir(target);
        candidates.push(new Vector(origin.x + back.x * FOLLOW_DIST, origin.y + back.y * FOLLOW_DIST, z));
        const away = awayDirFromThreats(origin, threats);
        if (away) {
            for (let i = 0; i < SAMPLE_DISTS.length; i++) {
                const d = Math.min(SAMPLE_DISTS[i], maxHeal);
                candidates.push(new Vector(origin.x + away.x * d, origin.y + away.y * d, z));
            }
        }
        for (let a = 0; a < SAMPLE_ANGLES; a++) {
            const ang = (Math.PI * 2 * a) / SAMPLE_ANGLES;
            const cx = Math.cos(ang);
            const cy = Math.sin(ang);
            for (let i = 0; i < SAMPLE_DISTS.length; i++) {
                const d = Math.min(SAMPLE_DISTS[i], maxHeal);
                candidates.push(new Vector(origin.x + cx * d, origin.y + cy * d, z));
            }
        }
        let bestSafe = null;
        let bestSafeScore = -Infinity;
        let bestAny = candidates[0];
        let bestAnyMargin = -Infinity;
        let bestAnyScore = -Infinity;
        for (let i = 0; i < candidates.length; i++) {
            const raw = candidates[i];
            const toTargetRaw = dist2(raw, origin);
            if (toTargetRaw > maxHeal || toTargetRaw < FOLLOW_DIST_MIN * 0.6)
                continue;
            const c = findNearbyWalkable(raw, wPos);
            if (!c || !isWalkable(c))
                continue;
            const toTarget = dist2(c, origin);
            if (toTarget > maxHeal + 40 || toTarget < FOLLOW_DIST_MIN * 0.45)
                continue;
            const hitMargin = marginAt(c, threats);
            const keepM = keepMarginAt(c, threats);
            const score = hitMargin * 3 + keepM + (toTarget > FOLLOW_DIST_MIN ? 20 : 0) + 80;
            if (score > bestAnyScore || (score === bestAnyScore && hitMargin > bestAnyMargin)) {
                bestAnyScore = score;
                bestAnyMargin = hitMargin;
                bestAny = c;
            }
            if (hitMargin >= 0 && keepM >= 0 && score > bestSafeScore) {
                bestSafeScore = score;
                bestSafe = c;
            }
        }
        if (bestSafe)
            return { dest: bestSafe, safe: true, margin: marginAt(bestSafe, threats) };
        return { dest: bestAny, safe: bestAnyMargin >= 0, margin: bestAnyMargin };
    }
    function issueMove(ward, goal, urgentMove, force = false) {
        const now = nowGame();
        const wPos = ward.GetAbsOrigin();
        const hold = urgentMove ? HOLD_EPS_FLEE : HOLD_EPS_HEAL;
        const reissue = urgentMove ? REISSUE_FLEE : REISSUE_HEAL;
        const interval = urgentMove ? MOVE_INTERVAL_FLEE : MOVE_INTERVAL_HEAL;
        const moveKey = urgentMove ? MOVE_KEY_FLEE : MOVE_KEY_HEAL;
        const dest = resolveWalkDest(wPos, goal);
        if (dist2(wPos, dest) <= hold) {
            runtime.goal = goal;
            runtime.dest = dest;
            runtime.stuckSince = -1e9;
            return;
        }
        if (!force && runtime.dest) {
            const destShift = dist2(runtime.dest, dest);
            const towardOld = dist2(wPos, runtime.dest);
            if (destShift < reissue) {
                if (now - runtime.lastOrderAt < interval * 2.5)
                    return;
                try {
                    if (ward.IsMoving() && towardOld > hold)
                        return;
                }
                catch { /* ignore */ }
            }
            else if (!urgentMove && destShift < reissue * 1.6 && now - runtime.lastOrderAt < interval) {
                return;
            }
        }
        if (!force && !Engine.OnceAtByKey(interval, moveKey))
            return;
        internalOrderDepth++;
        try {
            ward.MoveTo(dest, false, false);
            runtime.goal = goal;
            runtime.dest = dest;
            runtime.lastOrderAt = now;
            runtime.lastProgressDist = dist2(wPos, dest);
            runtime.stuckSince = -1e9;
        }
        catch {
            const p = ensurePlayer();
            if (p) {
                try {
                    p.PrepareUnitOrdersStructed({
                        orderType: Enum.UnitOrder.DOTA_UNIT_ORDER_MOVE_TO_POSITION,
                        position: dest,
                        entity: ward,
                        orderIssuer: Enum.PlayerOrderIssuer.DOTA_ORDER_ISSUER_PASSED_UNIT_ONLY,
                        queue: false,
                        showEffects: false,
                        queuePriority: Enum.QueuePriority.Normal,
                    });
                    runtime.goal = goal;
                    runtime.dest = dest;
                    runtime.lastOrderAt = now;
                    runtime.lastProgressDist = dist2(wPos, dest);
                    runtime.stuckSince = -1e9;
                }
                catch { /* ignore */ }
            }
        }
        finally {
            internalOrderDepth--;
        }
    }
    function updateStuck(ward, now) {
        const dest = runtime.dest;
        if (!dest) {
            runtime.stuckSince = -1e9;
            return false;
        }
        const wPos = ward.GetAbsOrigin();
        const dist = dist2(wPos, dest);
        const hold = runtime.mode === 'flee' ? HOLD_EPS_FLEE : HOLD_EPS_HEAL;
        if (dist <= hold) {
            runtime.stuckSince = -1e9;
            runtime.lastProgressDist = dist;
            return false;
        }
        let moving = false;
        try {
            moving = ward.IsMoving();
        }
        catch {
            moving = false;
        }
        const progressed = dist < runtime.lastProgressDist - 25;
        if (progressed)
            runtime.lastProgressDist = dist;
        if (moving || progressed) {
            runtime.stuckSince = -1e9;
            return false;
        }
        if (runtime.stuckSince < 0)
            runtime.stuckSince = now;
        return now - runtime.stuckSince >= STUCK_TIME;
    }
    function unstickDest(wPos, dest, threats, now) {
        const pivot = runtime.goal ?? dest;
        let bestAlt = null;
        let bestScore = -Infinity;
        for (let r = 1; r < WALK_SEARCH_RINGS.length; r++) {
            const rad = Math.max(96, WALK_SEARCH_RINGS[r]);
            for (let a = 0; a < WALK_SEARCH_ANGLES; a++) {
                const ang = (Math.PI * 2 * a) / WALK_SEARCH_ANGLES + now * 0.7;
                const p = new Vector(wPos.x + Math.cos(ang) * rad, wPos.y + Math.sin(ang) * rad, wPos.z);
                if (!isWalkable(p))
                    continue;
                const score = -dist2(p, pivot) + marginAt(p, threats) * 0.5 + rad * 0.05;
                if (score > bestScore) {
                    bestScore = score;
                    bestAlt = p;
                }
            }
            if (bestAlt)
                break;
        }
        return bestAlt ?? findNearbyWalkable(pivot, wPos) ?? dest;
    }
    function tick() {
        if (!enabled)
            return;
        const me = ensureHero();
        const player = ensurePlayer();
        if (!me || !player || !me.IsExist() || !me.IsAlive()) {
            resetRuntime();
            return;
        }
        if (me.GetUnitName() !== HERO) {
            resetRuntime();
            return;
        }
        if (!Engine.OnceAtByKey(UPDATE_INTERVAL, UPDATE_KEY))
            return;
        const ward = findWard(me, player);
        if (!ward) {
            runtime.mode = 'heal';
            runtime.dest = null;
            runtime.goal = null;
            runtime.stuckSince = -1e9;
            drawWard = null;
            debugSnap = null;
            return;
        }
        drawWard = ward;
        const now = nowGame();
        if (now < runtime.manualUntil)
            return;
        const radius = healRadius(me);
        const threats = collectThreats(ward, me);
        const wPos = ward.GetAbsOrigin();
        const pressured = isPressured(wPos, threats);
        const plan = computeHealPlan(me, ward, threats, radius);
        const mustFlee = pressured || !plan.safe;
        const safe = isComfortablySafe(wPos, threats) && plan.safe;
        if (mustFlee) {
            runtime.mode = 'flee';
            runtime.safeSince = -1e9;
        }
        else if (runtime.mode === 'flee') {
            if (safe) {
                if (runtime.safeSince < 0)
                    runtime.safeSince = now;
                if (now - runtime.safeSince >= SAFE_HOLD)
                    runtime.mode = 'return';
            }
            else {
                runtime.safeSince = -1e9;
            }
        }
        else if (runtime.mode === 'return') {
            if (dist2(wPos, plan.dest) <= ARRIVE_EPS * 1.6)
                runtime.mode = 'heal';
        }
        else {
            runtime.mode = 'heal';
        }
        let dest = runtime.mode === 'flee' ? computeFleeDest(ward, me, threats) : plan.dest;
        const stuck = updateStuck(ward, now);
        if (stuck) {
            dest = unstickDest(wPos, dest, threats, now);
            runtime.stuckSince = -1e9;
        }
        if (drawEnabled) {
            const dbgThreats = [];
            for (let i = 0; i < threats.length; i++) {
                const t = threats[i];
                dbgThreats.push({
                    pos: t.pos, hit: t.hit, keep: t.keep, dist: t.dist,
                    ar: t.ar, arBonus: t.arBonus, hull: t.hull, ms: t.ms,
                    ranged: t.ranged, name: t.name, isHero: t.isHero,
                    margin: t.dist - t.hit, keepMargin: t.dist - t.keep,
                });
            }
            dbgThreats.sort((a, b) => a.margin - b.margin);
            debugSnap = {
                mode: runtime.mode,
                mustFlee,
                pressured,
                planSafe: plan.safe,
                planMargin: plan.margin,
                wardDistToDest: dist2(wPos, dest),
                wardMs: wardMoveSpeed(ward),
                healRadius: radius,
                threatCount: threats.length,
                threats: dbgThreats,
                dest,
                wardPos: wPos,
                scan: formatScanStats(lastScanStats),
            };
            if (Engine.OnceAtByKey(1.25, 'jugg.ward_control.dbglog')) {
                const top = dbgThreats.slice(0, 5).map(t => `${t.name}[${t.ranged ? 'R' : 'M'}] AR=${t.ar}/${t.arBonus} hit=${t.hit | 0} keep=${t.keep | 0} dist=${t.dist | 0} m=${t.margin | 0}`).join(' | ');
                console.log(`[WardControl] mode=${runtime.mode} flee=${mustFlee} threats=${threats.length} scan{${formatScanStats(lastScanStats)}} :: ${top || 'none'}`);
            }
        }
        else {
            debugSnap = null;
        }
        const settle = runtime.mode === 'flee' ? HOLD_EPS_FLEE : HOLD_EPS_HEAL;
        if (stuck || dist2(wPos, dest) > settle) {
            issueMove(ward, dest, runtime.mode === 'flee' || mustFlee || stuck, stuck);
        }
    }
    function ensureFonts() {
        if (!font)
            font = Renderer.LoadFont('Tahoma', Math.floor(13 * ratio), Enum.FontWeight.BOLD);
        if (!fontSmall)
            fontSmall = Renderer.LoadFont('Tahoma', Math.floor(12 * ratio), Enum.FontWeight.MEDIUM);
    }
    function drawWorldCircle(center, radius, segments, thickness) {
        if (radius <= 1)
            return;
        const step = (Math.PI * 2) / segments;
        let prevX = center.x + radius;
        let prevY = center.y;
        for (let i = 1; i <= segments; i++) {
            const a = i * step;
            const x = center.x + Math.cos(a) * radius;
            const y = center.y + Math.sin(a) * radius;
            Renderer.DrawWorldLine(new Vector(prevX, prevY, center.z), new Vector(x, y, center.z), thickness);
            prevX = x;
            prevY = y;
        }
    }
    JuggernautWardControl.OnGameStart = JuggernautWardControl.OnScriptLoad = () => {
        myHero = EntitySystem.GetLocalHero();
        localPlayer = EntitySystem.GetLocalPlayer();
        resetRuntime();
    };
    JuggernautWardControl.OnGameEnd = JuggernautWardControl.OnScriptUnload = () => {
        resetRuntime();
        myHero = null;
        localPlayer = null;
    };
    JuggernautWardControl.OnScreenSizeChange = (_w, h) => {
        ratio = h / 1080;
        font = Renderer.LoadFont('Tahoma', Math.floor(13 * ratio), Enum.FontWeight.BOLD);
        fontSmall = Renderer.LoadFont('Tahoma', Math.floor(12 * ratio), Enum.FontWeight.MEDIUM);
    };
    JuggernautWardControl.OnUpdate = () => { tick(); };
    JuggernautWardControl.OnPrepareUnitOrders = (order) => {
        if (internalOrderDepth > 0 || !enabled)
            return;
        const me = myHero;
        if (!me || !me.IsExist() || me.GetUnitName() !== HERO)
            return;
        const npc = order.npc;
        if (!npc || !npc.IsExist() || npc.GetUnitName() !== WARD_UNIT)
            return;
        const player = ensurePlayer();
        if (!player || !isOurWard(npc, me, player))
            return;
        const o = order.order;
        if (o === Enum.UnitOrder.DOTA_UNIT_ORDER_MOVE_TO_POSITION
            || o === Enum.UnitOrder.DOTA_UNIT_ORDER_MOVE_TO_TARGET
            || o === Enum.UnitOrder.DOTA_UNIT_ORDER_ATTACK_TARGET
            || o === Enum.UnitOrder.DOTA_UNIT_ORDER_ATTACK_MOVE
            || o === Enum.UnitOrder.DOTA_UNIT_ORDER_HOLD_POSITION
            || o === Enum.UnitOrder.DOTA_UNIT_ORDER_STOP) {
            runtime.manualUntil = nowGame() + MANUAL_PAUSE;
        }
    };
    JuggernautWardControl.OnDraw = () => {
        if (!enabled || !drawEnabled)
            return;
        const snap = debugSnap;
        const ward = drawWard;
        if (!ward || !ward.IsExist() || !snap)
            return;
        ensureFonts();
        if (snap.dest && snap.wardPos) {
            Renderer.SetDrawColor(snap.mode === 'flee' ? Color.RED : Color.GREEN);
            Renderer.DrawWorldLine(snap.wardPos, snap.dest, 2);
            const [dx, dy, on] = Renderer.WorldToScreen(snap.dest);
            if (on)
                Renderer.DrawFilledRect(dx - 5, dy - 5, 10, 10);
        }
        const maxDraw = Math.min(snap.threats.length, 8);
        for (let i = 0; i < maxDraw; i++) {
            const t = snap.threats[i];
            Renderer.SetDrawColor(Color.RED.Clone().SetA(200));
            drawWorldCircle(t.pos, t.hit, 28, 2);
            Renderer.SetDrawColor(Color.YELLOW.Clone().SetA(160));
            drawWorldCircle(t.pos, t.keep, 28, 1.5);
            const [hx, hy, hon] = Renderer.WorldToScreen(t.pos);
            if (hon && fontSmall) {
                Renderer.SetDrawColor(t.margin < 0 ? Color.RED : Color.WHITE);
                Renderer.DrawText(fontSmall, hx - 40, hy - 36, `${t.name} ${t.ranged ? 'RANGED' : 'MELEE'}`);
                Renderer.DrawText(fontSmall, hx - 40, hy - 22, `AR ${t.ar}->${t.arBonus | 0} hit ${t.hit | 0} keep ${t.keep | 0}`);
                Renderer.DrawText(fontSmall, hx - 40, hy - 8, `dist ${t.dist | 0} m ${t.margin | 0} km ${t.keepMargin | 0}`);
            }
            if (snap.wardPos) {
                Renderer.SetDrawColor(t.margin < 0 ? Color.RED : Color.CYAN);
                Renderer.DrawWorldLine(snap.wardPos, t.pos, 1);
            }
        }
        const [wx, wy, won] = ward.WorldToScreen();
        if (!won || !font || !fontSmall)
            return;
        const lines = [
            `mode=${snap.mode} flee=${snap.mustFlee ? 1 : 0} pressured=${snap.pressured ? 1 : 0}`,
            `planSafe=${snap.planSafe ? 1 : 0} planM=${snap.planMargin | 0} dDest=${snap.wardDistToDest | 0}`,
            `wardMS=${snap.wardMs | 0} healR=${snap.healRadius | 0} threats=${snap.threatCount}`,
            `scan ${snap.scan}`,
            `pad=${HIT_PAD} react=${REACT_TIME}s wardHull=${WARD_HULL}`,
        ];
        for (let i = 0; i < Math.min(snap.threats.length, 5); i++) {
            const t = snap.threats[i];
            lines.push(`#${i + 1} ${t.name} ${t.ranged ? 'R' : 'M'} AR=${t.arBonus | 0} hit=${t.hit | 0} d=${t.dist | 0} m=${t.margin | 0}`);
        }
        Renderer.SetDrawColor(new Color(0, 0, 0, 160));
        Renderer.DrawFilledRect(wx + 12, wy - 18 - lines.length * 14, 340, lines.length * 14 + 8);
        Renderer.SetDrawColor(Color.WHITE);
        for (let i = 0; i < lines.length; i++) {
            Renderer.DrawText(i === 0 ? font : fontSmall, wx + 16, wy - 14 - (lines.length - 1 - i) * 14, lines[i]);
        }
    };
    RegisterScript(JuggernautWardControl, 'Juggernaut Ward Control');
})(juggernautWardControl || (juggernautWardControl = {}));

/******/ })()
;