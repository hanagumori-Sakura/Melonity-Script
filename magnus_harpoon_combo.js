/**
 * Magnus Harpoon Combo
 * Script by 花曇り hanagumori
 */
/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/*!*************************************!*\
  !*** ./src/magnus_harpoon_combo.ts ***!
  \*************************************/

let MagnusHarpoonCombo = {};
var magnusHarpoonCombo;
(function (magnusHarpoonCombo) {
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
                opt.SetTip(map[loc], asLoc(loc));
        }
        return opt;
    }
    const PATH = ['Heroes', 'Strength', 'Magnus', 'Harpoon Combo'];
    const HERO = 'npc_dota_hero_magnataur';
    const HARPOON = 'item_harpoon';
    const RP = 'magnataur_reverse_polarity';
    const FORCE_ICON = 'panorama/images/items/force_staff_png.vtex_c';
    const RESOLVE_KEY = 'magnus.harp.resolve';
    const MOTION_KEY = 'magnus.harp.motion';
    const BLINK_ITEMS = [
        'item_blink',
        'item_overwhelming_blink',
        'item_swift_blink',
        'item_arcane_blink',
    ];
    const FORCE_ITEMS = ['item_force_staff', 'item_hurricane_pike'];
    const POP_ITEMS = [
        'item_cyclone', 'item_wind_waker', 'item_dagon', 'item_orchid',
        'item_bloodthorn', 'item_ethereal_blade', 'item_shivas_guard',
        'item_nullifier', 'item_diffusal_blade',
    ];
    const BLINK_SETTLE = {
        item_blink: 0.18,
        item_overwhelming_blink: 0.20,
        item_swift_blink: 0.12,
        item_arcane_blink: 0.18,
    };
    const DEFAULT_RP_R = 430;
    const DEFAULT_HARP_R = 700;
    const MIN_BLINK = 150;
    const BLINK_MARGIN = 25;
    const SCAN_BUF = 250;
    const TWO_SEP_CAP = 220;
    const BLINK_RP_WAIT = 0.55;
    const COMBO_TIMEOUT = 1.35;
    const REPEAT_CD = 0.30;
    const APPROACH_BUF = 25;
    const APPROACH_MOVE_DT = 0.12;
    const HARP_OUTER = 120;
    const FORCE_PUSH = 600;
    const FORCE_FACE_DEG = 14;
    const FORCE_FACE_TTF = 0.05;
    const FORCE_STABLE = 0.04;
    const FORCE_MARGIN = 40;
    const FORCE_COMMIT = 0.18;
    const HARP_RETRY = 0.22;
    const PREDICT_LEAD = 0.28;
    const PULL_MIN = 0.25;
    const PULL_MAX = 0.55;
    const PULL_FACTOR = 0.40;
    const PULL_MAX_DIST = 450;
    const MAG_PULL = 0.10;
    const CLUSTER_MERGE = 0.12;
    const ANCHOR_BLEND = 0.35;
    const MAX_PRED_SPEED = 520;
    const MIN_MOTION = 35;
    const RESOLVE_DT = 0.18;
    const LINK_DT = 0.12;
    const BLINK_SCAN_STEP = 40;
    const BLINK_ANGLES = [0, 0.087, -0.087, 0.175, -0.175, 0.26, -0.26];
    // Runtime Melonity: Enum.modifierState; .d.ts: Enum.ModifierState
    const ModState = (Enum['modifierState']
        ?? Enum['ModifierState']);
    const COL_RP = new Color(255, 92, 92, 160);
    const COL_ROUTE = new Color(120, 190, 255, 210);
    const COL_BLINK = new Color(255, 196, 72, 220);
    const COL_PILL = new Color(18, 22, 32, 188);
    const COL_TEXT = new Color(235, 240, 255, 235);
    const COL_HARP = new Color(120, 190, 255, 220);
    let Phase;
    (function (Phase) {
        Phase[Phase["Idle"] = 0] = "Idle";
        Phase[Phase["Force"] = 1] = "Force";
        Phase[Phase["Harpoon"] = 2] = "Harpoon";
        Phase[Phase["Blink"] = 3] = "Blink";
        Phase[Phase["WaitBlink"] = 4] = "WaitBlink";
        Phase[Phase["Done"] = 5] = "Done";
    })(Phase || (Phase = {}));
    applyNameLocales(Menu.AddLabel(PATH, 'Harpoon Combo').MergeWithNext(), { en: 'Harpoon Combo', ru: 'Комбо Harpoon', cn: '钩矛连招', es: 'Combo Harpoon' });
    Menu.SetImage(PATH, FORCE_ICON);
    Menu.SetPathLocale(PATH, 'ru', ['Герои', 'Сила', 'Magnus', 'Комбо Harpoon']);
    Menu.SetPathLocale(PATH, 'cn', ['英雄', '力量', 'Magnus', '钩矛连招']);
    let enabled = applyTipLocales(applyNameLocales(Menu.AddToggle(PATH, 'Enable', false)
        .SetGeneral(true)
        .MergeWithNext()
        .OnChange(s => {
        enabled = s.newValue;
        setOptsDisabled(!enabled);
        if (!enabled)
            reset();
    }), { en: 'Enable', ru: 'Включить', cn: '启用', es: 'Activar' }), {
        en: 'Magnus Harpoon + Blink + RP combo.',
        ru: 'Комбо Magnus: Harpoon + Blink + RP.',
        cn: 'Magnus 钩矛+闪烁+反转极性。',
        es: 'Combo Magnus: Harpoon + Blink + RP.',
    }).GetValue();
    const comboKeyOpt = applyTipLocales(applyNameLocales(Menu.AddKeyBind(PATH, 'Combo Key', Enum.ButtonCode.KEY_NONE).MergeWithNext(), { en: 'Combo Key', ru: 'Бинд комбо', cn: '连招按键', es: 'Tecla combo' }), {
        en: 'Hold: approach -> harpoon -> blink behind -> RP.',
        ru: 'Удерживай: подход -> harpoon -> блинк -> RP.',
        cn: '按住：接近->钩矛->闪后->RP。',
        es: 'Mantén: acercar -> harpoon -> blink -> RP.',
    });
    const minSepOpt = applyTipLocales(applyNameLocales(Menu.AddSlider(PATH, 'Min target separation', 200, 1200, 400, 1).MergeWithNext(), { en: 'Min target separation', ru: 'Мин. расстояние целей', cn: '最小目标间距', es: 'Separación mín.' }), {
        en: 'Min distance between harpoon target and blink anchor.',
        ru: 'Мин. дистанция между целью harpoon и якорем блинка.',
        cn: '钩矛目标与闪烁锚点最小距离。',
        es: 'Distancia mín. entre harpoon y ancla.',
    });
    let minSep = minSepOpt.OnChange(s => { minSep = s.newValue; }).GetValue();
    const minRpOpt = applyTipLocales(applyNameLocales(Menu.AddSlider(PATH, 'Min RP hits', 1, 5, 2, 1).MergeWithNext(), { en: 'Min RP hits', ru: 'Мин. попаданий RP', cn: '最小RP命中', es: 'Mín. hits RP' }), {
        en: 'Minimum RP hits for a valid plan.',
        ru: 'Минимум попаданий RP для валидного плана.',
        cn: '有效连招最少 RP 命中。',
        es: 'Mínimo de hits RP para el plan.',
    });
    let minRpHits = minRpOpt.OnChange(s => { minRpHits = s.newValue; }).GetValue();
    const behindOpt = applyTipLocales(applyNameLocales(Menu.AddSlider(PATH, 'Behind distance', 80, 400, 160, 1).MergeWithNext(), { en: 'Behind distance', ru: 'Дистанция за толпой', cn: '敌后距离', es: 'Distancia detrás' }), {
        en: 'How far past the cluster center to land (tight, not max blink).',
        ru: 'Насколько за центр толпы приземляться (плотно, не на макс. блинк).',
        cn: '落在敌群中心后方的距离（贴脸，非最大闪烁）。',
        es: 'Qué tan detrás del cluster aterrizar (cerca, no max blink).',
    });
    let behindDist = behindOpt.OnChange(s => { behindDist = s.newValue; }).GetValue();
    const useForceOpt = applyTipLocales(applyNameLocales(Menu.AddToggle(PATH, 'Use Force Staff', false).SetImage(FORCE_ICON).MergeWithNext(), { en: 'Use Force Staff', ru: 'Использовать Force Staff', cn: '使用原力法杖', es: 'Usar Force Staff' }), {
        en: 'Self-Force on approach to enter Harpoon range.',
        ru: 'Force на себя на подходе до дальности Harpoon.',
        cn: '接近时对自己 Force 进入钩矛射程。',
        es: 'Force sobre sí para entrar en rango Harpoon.',
    });
    let useForce = useForceOpt.OnChange(s => { useForce = s.newValue; }).GetValue();
    const overlayOpt = applyTipLocales(applyNameLocales(Menu.AddToggle(PATH, 'Draw overlay', true).MergeWithNext(), { en: 'Draw overlay', ru: 'Оверлей', cn: '显示 overlay', es: 'Overlay' }), {
        en: 'Show blink mark / RP ring while holding key.',
        ru: 'Метка блинка и кольцо RP при удержании.',
        cn: '按住时显示闪烁点与 RP 圈。',
        es: 'Marca de blink y anillo RP al mantener.',
    });
    let drawOverlay = overlayOpt.OnChange(s => { drawOverlay = s.newValue; }).GetValue();
    const debugOpt = applyTipLocales(applyNameLocales(Menu.AddToggle(PATH, 'Debug logs', false), { en: 'Debug logs', ru: 'Debug логи', cn: '调试日志', es: 'Logs debug' }), {
        en: 'Log combo steps to F10.',
        ru: 'Писать шаги комбо в F10.',
        cn: '将连招步骤写入 F10。',
        es: 'Log de pasos en F10.',
    });
    let debugOn = debugOpt.OnChange(s => { debugOn = s.newValue; }).GetValue();
    function setOptsDisabled(off) {
        comboKeyOpt.SetDisabled(off);
        minSepOpt.SetDisabled(off);
        minRpOpt.SetDisabled(off);
        behindOpt.SetDisabled(off);
        useForceOpt.SetDisabled(off);
        overlayOpt.SetDisabled(off);
        debugOpt.SetDisabled(off);
    }
    setOptsDisabled(!enabled);
    let myHero = null;
    let localPlayer = null;
    let ratio = 1;
    let font = Renderer.LoadFont('Tahoma', 13, Enum.FontWeight.BOLD);
    let phase = Phase.Idle;
    let phaseTime = 0;
    let finishAt = 0;
    let locked = null;
    let lockedHarp = null;
    let keyWasDown = false;
    let overlayPlan = null;
    let overlayRpR = DEFAULT_RP_R;
    let pendingBlinkName = null;
    let lastApproach = -100;
    let lastLinkCast = -100;
    let forceUsed = false;
    let forceFaceOkSince = null;
    let forceItem = null;
    let harpoonStarted = false;
    let harpIssued = false;
    let harpIssueAt = 0;
    let harpRetries = 0;
    let blinkIssued = false;
    let motion = new Map();
    let enemyBuf = [];
    let tmpVec = new Vector();
    function now() { return GameRules.GetGameTime(); }
    function dbg(m) {
        if (debugOn)
            console.log(`[MagnusHarpoon] ${m}`);
    }
    function clearComboFlags() {
        pendingBlinkName = null;
        forceUsed = false;
        forceFaceOkSince = null;
        forceItem = null;
        harpoonStarted = false;
        harpIssued = false;
        harpIssueAt = 0;
        harpRetries = 0;
        blinkIssued = false;
    }
    function reset() {
        phase = Phase.Idle;
        phaseTime = 0;
        locked = null;
        lockedHarp = null;
        keyWasDown = false;
        overlayPlan = null;
        lastApproach = -100;
        clearComboFlags();
        motion.clear();
        enemyBuf.length = 0;
    }
    function ensurePlayer() {
        if (!localPlayer)
            localPlayer = EntitySystem.GetLocalPlayer();
        return localPlayer;
    }
    function isReady(ab, mana) {
        return !!ab && (ab.CanCast() || ab.IsCastable(mana));
    }
    function order(h, orderType, ability, opts) {
        const p = ensurePlayer();
        const queue = !!opts.queue;
        if (p) {
            p.PrepareUnitOrdersStructed({
                orderType,
                target: opts.target,
                position: opts.position,
                ability,
                entity: h,
                orderIssuer: Enum.PlayerOrderIssuer.DOTA_ORDER_ISSUER_PASSED_UNIT_ONLY,
                queue,
                showEffects: true,
                queuePriority: Enum.QueuePriority.High,
            });
            return;
        }
        try {
            if (opts.target)
                ability.CastTarget(opts.target, queue);
            else if (opts.position)
                ability.CastPosition(opts.position, queue);
            else
                ability.CastNoTarget(queue);
        }
        catch { /* ignore */ }
    }
    function castTarget(h, ab, target, queue = false) {
        order(h, Enum.UnitOrder.DOTA_UNIT_ORDER_CAST_TARGET, ab, { target, queue });
    }
    function castPos(h, ab, pos, queue = false) {
        order(h, Enum.UnitOrder.DOTA_UNIT_ORDER_CAST_POSITION, ab, { position: pos, queue });
    }
    function castNoTarget(h, ab, queue = false) {
        order(h, Enum.UnitOrder.DOTA_UNIT_ORDER_CAST_NO_TARGET, ab, { queue });
    }
    function isHero(u) {
        return !!u && u.IsHero() && u.IsAlive() && !u.IsDormant() && !u.IsIllusion();
    }
    function magicImmune(u) {
        return u.HasState(ModState.MODIFIER_STATE_MAGIC_IMMUNE)
            || u.HasModifier('modifier_black_king_bar_immune')
            || u.HasModifier('modifier_life_stealer_rage')
            || u.HasModifier('modifier_juggernaut_blade_fury');
    }
    function harpBlocked(u) {
        return u.IsLinkensProtected()
            || u.HasModifier('modifier_item_lotus_orb_active')
            || u.HasModifier('modifier_item_lotus_orb_channel')
            || u.HasModifier('modifier_antimage_spell_shield');
    }
    function canHarpTarget(u) {
        if (!u || !u.IsAlive() || u.IsDormant() || u.IsIllusion() || !u.IsHero())
            return false;
        if (harpBlocked(u))
            return u.IsLinkensProtected();
        return true;
    }
    function canAct(me) {
        return !me.IsStunned() && !me.HasState(ModState.MODIFIER_STATE_ROOTED);
    }
    function canCastSpells(me) {
        return canAct(me) && !me.IsSilenced();
    }
    function getBlink(me) {
        for (let i = 0; i < BLINK_ITEMS.length; i++) {
            const name = BLINK_ITEMS[i];
            const item = me.GetItem(name, true);
            if (item)
                return { item, name };
        }
        return null;
    }
    function castRange(me, ab, fb) {
        const raw = ab ? ab.GetCastRange() : 0;
        return (raw > 50 ? raw : fb) + (me.GetCastRangeBonus() || 0);
    }
    function blinkRangeOf(me, blink) {
        return castRange(me, blink, 1200);
    }
    function rpRadius(rp) {
        const r = rp.GetLevelSpecialValueFor('pull_radius');
        return r > 0 ? r : DEFAULT_RP_R;
    }
    function harpRange(me, harp) {
        return castRange(me, harp, DEFAULT_HARP_R);
    }
    function forceReach(me, harp) {
        const r = harpRange(me, harp);
        if (!useForce)
            return r;
        for (let i = 0; i < FORCE_ITEMS.length; i++) {
            if (me.GetItem(FORCE_ITEMS[i], true))
                return r + FORCE_PUSH - FORCE_MARGIN;
        }
        return r;
    }
    function lerp(a, b, t) {
        return new Vector(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
    }
    function softSep(n, sep) {
        if (n <= 2)
            return Math.min(sep, TWO_SEP_CAP);
        if (n === 3)
            return Math.min(sep, Math.max(TWO_SEP_CAP, (sep * 0.7) | 0));
        return sep;
    }
    function updateMotion(list, t) {
        if (!Engine.OnceAtByKey(0.1, MOTION_KEY))
            return;
        for (let i = 0; i < list.length; i++) {
            const u = list[i];
            const id = u.GetIndex();
            const p = u.GetAbsOrigin();
            const e = motion.get(id);
            if (e && t > e.t) {
                const dt = t - e.t;
                if (dt > 0 && dt <= 0.75) {
                    let vx = (p.x - e.x) / dt;
                    let vy = (p.y - e.y) / dt;
                    const sp = Math.sqrt(vx * vx + vy * vy);
                    if (sp > MAX_PRED_SPEED) {
                        const s = MAX_PRED_SPEED / sp;
                        vx *= s;
                        vy *= s;
                    }
                    e.vx = vx;
                    e.vy = vy;
                }
                else {
                    e.vx = undefined;
                    e.vy = undefined;
                }
                e.x = p.x;
                e.y = p.y;
                e.z = p.z;
                e.t = t;
            }
            else {
                motion.set(id, { x: p.x, y: p.y, z: p.z, t });
            }
        }
    }
    function pred(u, lead) {
        const base = u.GetAbsOrigin();
        if (lead <= 0)
            return base;
        const m = motion.get(u.GetIndex());
        if (!m || m.vx === undefined || m.vy === undefined)
            return base;
        const sp = Math.sqrt(m.vx * m.vx + m.vy * m.vy);
        if (sp < MIN_MOTION)
            return base;
        return new Vector(base.x + m.vx * lead, base.y + m.vy * lead, base.z);
    }
    function collectEnemies(me, radius, t, prefer) {
        enemyBuf.length = 0;
        const origin = me.GetAbsOrigin();
        const r2 = Math.max(radius, 400) * Math.max(radius, 400);
        const myTeam = me.GetTeamNum();
        const heroes = EntitySystem.GetHeroesList();
        for (let i = 0; i < heroes.length; i++) {
            const e = heroes[i];
            if (!e || e === me || !e.IsAlive() || e.IsDormant())
                continue;
            if (!e.IsHero() || e.IsIllusion())
                continue;
            if (e.GetTeamNum() === myTeam)
                continue;
            if (e.GetAbsOrigin().Distance2DSqr(origin) > r2)
                continue;
            enemyBuf.push(e);
        }
        if (prefer && prefer.IsAlive() && prefer.GetTeamNum() !== myTeam && !prefer.IsIllusion()) {
            let has = false;
            for (let i = 0; i < enemyBuf.length; i++) {
                if (enemyBuf[i] === prefer) {
                    has = true;
                    break;
                }
            }
            if (!has)
                enemyBuf.push(prefer);
        }
        updateMotion(enemyBuf, t);
        return enemyBuf;
    }
    function pullRatio(my, harp) {
        const d = harp.sub(my).Length2D();
        if (d <= 0)
            return PULL_MIN;
        const pull = Math.min(d * PULL_FACTOR, PULL_MAX_DIST);
        return Math.max(PULL_MIN, Math.min(PULL_MAX, pull / d));
    }
    function predictCluster(me, harpT, enemies) {
        const my = me.GetAbsOrigin();
        const hp = harpT.GetAbsOrigin();
        const pulled = lerp(hp, my, pullRatio(my, hp));
        const out = [];
        for (let i = 0; i < enemies.length; i++) {
            const e = enemies[i];
            const p = pred(e, PREDICT_LEAD);
            out.push({ unit: e, pos: e === harpT ? pulled : lerp(p, pulled, CLUSTER_MERGE) });
        }
        return out;
    }
    function predOf(list, u, fb) {
        for (let i = 0; i < list.length; i++)
            if (list[i].unit === u)
                return list[i].pos;
        return fb;
    }
    function focusOf(list, fb) {
        if (!list.length)
            return fb;
        let x = 0, y = 0, z = 0;
        for (let i = 0; i < list.length; i++) {
            x += list[i].pos.x;
            y += list[i].pos.y;
            z += list[i].pos.z;
        }
        const n = list.length;
        return new Vector(x / n, y / n, z / n);
    }
    function hitsAt(origin, list, r) {
        let n = 0;
        for (let i = 0; i < list.length; i++) {
            const e = list[i];
            if (magicImmune(e.unit))
                continue;
            if (e.pos.sub(origin).Length2D() <= r)
                n++;
        }
        return n;
    }
    /** Max RP hits, then closest to ideal behind distance (not max blink range). */
    function blinkLand(from, focus, list, r, blinkRange) {
        let dx = focus.x - from.x;
        let dy = focus.y - from.y;
        const clusterDist = Math.sqrt(dx * dx + dy * dy) || 1;
        dx /= clusterDist;
        dy /= clusterDist;
        const maxD = Math.max(MIN_BLINK, blinkRange - BLINK_MARGIN);
        const idealBehind = Math.min(behindDist, Math.max(80, (r * 0.55) | 0));
        let idealD = Math.max(MIN_BLINK, clusterDist + idealBehind);
        if (idealD > maxD)
            idealD = maxD;
        let minD = Math.max(MIN_BLINK, clusterDist + Math.min(80, idealBehind));
        if (minD > maxD)
            minD = maxD;
        const deepD = Math.min(maxD, idealD + Math.min(160, (r * 0.35) | 0));
        let bestPos = new Vector(from.x + dx * idealD, from.y + dy * idealD, from.z);
        let bestHits = -1;
        let bestScore = 1e12;
        const consider = (d, a, rx, ry) => {
            tmpVec.x = from.x + rx * d;
            tmpVec.y = from.y + ry * d;
            tmpVec.z = from.z;
            if (!GridNav.IsTraversable(tmpVec, false))
                return;
            const hits = hitsAt(tmpVec, list, r);
            const score = Math.abs(d - idealD) + Math.abs(a) * 40;
            if (hits > bestHits || (hits === bestHits && score < bestScore)) {
                bestHits = hits;
                bestScore = score;
                bestPos = new Vector(tmpVec.x, tmpVec.y, tmpVec.z);
            }
        };
        for (let ai = 0; ai < BLINK_ANGLES.length; ai++) {
            const a = BLINK_ANGLES[ai];
            const c = Math.cos(a), s = Math.sin(a);
            let rx = dx * c - dy * s;
            let ry = dx * s + dy * c;
            const len = Math.sqrt(rx * rx + ry * ry) || 1;
            rx /= len;
            ry /= len;
            for (let d = minD; d <= deepD; d += BLINK_SCAN_STEP)
                consider(d, a, rx, ry);
        }
        if (bestHits < 0) {
            for (let d = minD; d <= maxD; d += BLINK_SCAN_STEP)
                consider(d, 0, dx, dy);
        }
        if (bestHits < 0) {
            bestPos = new Vector(from.x + dx * idealD, from.y + dy * idealD, from.z);
            bestHits = hitsAt(bestPos, list, r);
        }
        return { pos: bestPos, hits: bestHits, dist: bestPos.sub(from).Length2D() };
    }
    function buildPlan(me, harpT, enemies, blinkRange, radius) {
        const my = me.GetAbsOrigin();
        const hp = harpT.GetAbsOrigin();
        const predicted = predictCluster(me, harpT, enemies);
        const cluster = focusOf(predicted, hp);
        const pulledH = predOf(predicted, harpT, hp);
        const origin = lerp(my, hp, MAG_PULL);
        const needSep = softSep(enemies.length, minSep);
        const hitsNeed = Math.min(minRpHits, Math.max(1, enemies.length));
        let best = null;
        for (let i = 0; i < enemies.length; i++) {
            const e = enemies[i];
            if (e === harpT)
                continue;
            const ap = predOf(predicted, e, pred(e, PREDICT_LEAD));
            const sep = ap.sub(pulledH).Length2D();
            if (sep < needSep)
                continue;
            const land = blinkLand(origin, lerp(cluster, ap, ANCHOR_BLEND), predicted, radius, blinkRange);
            if (land.dist < MIN_BLINK || land.hits < hitsNeed || land.dist > blinkRange)
                continue;
            const cand = {
                harpoonTarget: harpT,
                blinkTarget: e,
                blinkPos: land.pos,
                hitCount: land.hits,
                sepDist: sep,
            };
            if (!best || cand.hitCount > best.hitCount || (cand.hitCount === best.hitCount && cand.sepDist > best.sepDist)) {
                best = cand;
            }
        }
        if (!best) {
            const land = blinkLand(origin, cluster, predicted, radius, blinkRange);
            if (land.dist >= MIN_BLINK && land.hits >= hitsNeed && land.dist <= blinkRange) {
                best = {
                    harpoonTarget: harpT,
                    blinkTarget: null,
                    blinkPos: land.pos,
                    hitCount: land.hits,
                    sepDist: 0,
                };
            }
        }
        return best;
    }
    function refreshBlinkPos(me, plan, blinkRange, radius, t) {
        const harpT = plan.harpoonTarget;
        if (!harpT || !harpT.IsAlive())
            return plan.blinkPos;
        const enemies = collectEnemies(me, blinkRange + radius + SCAN_BUF, t, harpT);
        if (enemies.length === 0)
            enemies.push(harpT);
        const predicted = predictCluster(me, harpT, enemies);
        const cluster = focusOf(predicted, harpT.GetAbsOrigin());
        let focus = cluster;
        if (plan.blinkTarget && plan.blinkTarget.IsAlive()) {
            focus = lerp(cluster, predOf(predicted, plan.blinkTarget, plan.blinkTarget.GetAbsOrigin()), ANCHOR_BLEND);
        }
        return blinkLand(me.GetAbsOrigin(), focus, predicted, radius, blinkRange).pos;
    }
    function lockCursorTarget() {
        const t = Input.GetNearestHeroToCursor(Enum.TeamType.TEAM_ENEMY);
        return canHarpTarget(t) ? t : null;
    }
    function resolveHarp() {
        if (!lockedHarp)
            lockedHarp = lockCursorTarget();
        if (!lockedHarp)
            return null;
        if (!lockedHarp.IsAlive() || lockedHarp.IsDormant() || lockedHarp.IsIllusion())
            return null;
        if (harpBlocked(lockedHarp) && !lockedHarp.IsLinkensProtected())
            return null;
        return lockedHarp;
    }
    function inOuterHarpBand(me, harp, target) {
        const r = harpRange(me, harp);
        const d = me.GetDistance2DToEntity(target);
        return d <= r && d >= r - HARP_OUTER;
    }
    function moveToHarpRing(me, harp, target, t) {
        if (t - lastApproach < APPROACH_MOVE_DT)
            return;
        lastApproach = t;
        const want = Math.max(280, harpRange(me, harp) - APPROACH_BUF);
        const my = me.GetAbsOrigin();
        const tp = target.GetAbsOrigin();
        let dx = my.x - tp.x, dy = my.y - tp.y;
        let dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 8) {
            const f = me.GetRotation().GetForward();
            dx = -f.x;
            dy = -f.y;
            dist = Math.sqrt(dx * dx + dy * dy) || 1;
        }
        dx /= dist;
        dy /= dist;
        me.MoveTo(new Vector(tp.x + dx * want, tp.y + dy * want, my.z), false, false);
    }
    function facingOk(me, target) {
        if (me.GetTimeToFace(target) > FORCE_FACE_TTF)
            return false;
        const my = me.GetAbsOrigin();
        const tp = target.GetAbsOrigin();
        let tx = tp.x - my.x, ty = tp.y - my.y;
        const tl = Math.sqrt(tx * tx + ty * ty);
        if (tl < 1)
            return true;
        tx /= tl;
        ty /= tl;
        const f = me.GetRotation().GetForward();
        let fx = f.x, fy = f.y;
        const fl = Math.sqrt(fx * fx + fy * fy) || 1;
        fx /= fl;
        fy /= fl;
        const dot = Math.max(-1, Math.min(1, fx * tx + fy * ty));
        return Math.acos(dot) * 180 / Math.PI <= FORCE_FACE_DEG;
    }
    function forceCommitted(t) {
        if (!forceItem)
            return t - phaseTime >= FORCE_COMMIT;
        if (forceItem.IsInAbilityPhase())
            return false;
        if (forceItem.GetCooldown() > 0.05)
            return true;
        try {
            if (forceItem.SecondsSinceLastUse() < 0.30)
                return true;
        }
        catch { /* ignore */ }
        return t - phaseTime >= FORCE_COMMIT;
    }
    function issueHarpoon(me, harp, target, t) {
        castTarget(me, harp, target, false);
        harpIssued = true;
        harpIssueAt = t;
        harpoonStarted = false;
        harpRetries = 0;
        blinkIssued = false;
        phase = Phase.Harpoon;
        phaseTime = t;
        dbg('harpoon');
    }
    function issueBlinkNow(me, blink, blinkName, rp, mana, t, queue, advance) {
        if (blinkIssued || !locked?.harpoonTarget?.IsAlive())
            return false;
        if (blink.GetCooldown() > 0.05)
            return false;
        locked.blinkPos = refreshBlinkPos(me, locked, blinkRangeOf(me, blink), rpRadius(rp), t);
        castPos(me, blink, locked.blinkPos, queue);
        if (canCastSpells(me) && isReady(rp, mana))
            castNoTarget(me, rp, true);
        blinkIssued = true;
        pendingBlinkName = blinkName;
        if (advance) {
            phase = Phase.Blink;
            phaseTime = t;
        }
        dbg(`blink${queue ? ' q' : ''} (${locked.blinkPos.x | 0}, ${locked.blinkPos.y | 0})`);
        return true;
    }
    function goBlink(me, blink, blinkName, rp, mana, t, queue) {
        if (!blinkIssued)
            issueBlinkNow(me, blink, blinkName, rp, mana, t, queue, true);
        else {
            phase = Phase.Blink;
            phaseTime = t;
        }
    }
    function tryForce(me, harp, target, mana, t, plan) {
        if (!useForce || forceUsed || !canAct(me))
            return false;
        const r = harpRange(me, harp);
        const dist = me.GetDistance2DToEntity(target);
        if (dist <= r)
            return false;
        let force = null;
        let forceName = '';
        for (let i = 0; i < FORCE_ITEMS.length; i++) {
            const n = FORCE_ITEMS[i];
            const it = me.GetItem(n, true);
            if (it && isReady(it, mana)) {
                force = it;
                forceName = n;
                break;
            }
        }
        if (!force)
            return false;
        const reach = r + FORCE_PUSH - FORCE_MARGIN;
        if (dist > reach || dist - FORCE_PUSH < r - HARP_OUTER - 30) {
            forceFaceOkSince = null;
            return false;
        }
        if (!facingOk(me, target)) {
            forceFaceOkSince = null;
            if (t - lastApproach >= APPROACH_MOVE_DT) {
                lastApproach = t;
                me.MoveTo(target.GetAbsOrigin(), false, false);
            }
            return true;
        }
        if (forceFaceOkSince === null) {
            forceFaceOkSince = t;
            return true;
        }
        if (t - forceFaceOkSince < FORCE_STABLE)
            return true;
        castTarget(me, force, me, false);
        forceUsed = true;
        forceItem = force;
        forceFaceOkSince = null;
        if (plan) {
            plan.harpoonTarget = target;
            locked = plan;
        }
        phase = Phase.Force;
        phaseTime = t;
        dbg(`force ${forceName}`);
        return true;
    }
    function tryApproach(me, harp, target, mana, t, plan) {
        if (tryForce(me, harp, target, mana, t, plan))
            return true;
        if (inOuterHarpBand(me, harp, target))
            return false;
        moveToHarpRing(me, harp, target, t);
        return true;
    }
    function tryPop(me, target, mana, t) {
        if (!target.IsLinkensProtected())
            return false;
        if (t - lastLinkCast < LINK_DT)
            return true;
        const dist = me.GetDistance2DToEntity(target);
        for (let i = 0; i < POP_ITEMS.length; i++) {
            const name = POP_ITEMS[i];
            const it = me.GetItem(name, true);
            if (!it || !isReady(it, mana))
                continue;
            let range = castRange(me, it, 600);
            if (name === 'item_cyclone' || name === 'item_wind_waker')
                range = Math.max(range, 550);
            if (name === 'item_dagon')
                range = Math.max(range, 700);
            if (dist > range)
                continue;
            castTarget(me, it, target);
            lastLinkCast = t;
            dbg(`pop ${name}`);
            return true;
        }
        return false;
    }
    function resolvePlan(me, harp, blink, rp, t) {
        const harpT = resolveHarp();
        if (!harpT)
            return null;
        const dist = me.GetDistance2DToEntity(harpT);
        const reach = forceReach(me, harp);
        if (dist > reach)
            return null;
        const bRange = blinkRangeOf(me, blink);
        const radius = rpRadius(rp);
        const enemies = collectEnemies(me, Math.max(harpRange(me, harp) + bRange + radius + SCAN_BUF, 1800), t, harpT);
        if (enemies.length < 1)
            return null;
        const plan = buildPlan(me, harpT, enemies, bRange, radius);
        if (!plan)
            return null;
        plan.harpoonTarget = harpT;
        return plan;
    }
    function finish(t) {
        phase = Phase.Done;
        finishAt = t;
        dbg('combo done');
    }
    function startRepeat() {
        phase = Phase.Idle;
        phaseTime = 0;
        locked = null;
        clearComboFlags();
    }
    MagnusHarpoonCombo.OnScriptLoad = MagnusHarpoonCombo.OnGameStart = () => {
        myHero = EntitySystem.GetLocalHero();
        localPlayer = EntitySystem.GetLocalPlayer();
    };
    MagnusHarpoonCombo.OnGameEnd = MagnusHarpoonCombo.OnScriptUnload = () => {
        myHero = null;
        localPlayer = null;
        reset();
        finishAt = 0;
        overlayRpR = DEFAULT_RP_R;
    };
    MagnusHarpoonCombo.OnScreenSizeChange = (_w, h) => {
        ratio = h / 1080;
        font = Renderer.LoadFont('Tahoma', Math.floor(13 * ratio), Enum.FontWeight.BOLD);
    };
    MagnusHarpoonCombo.OnUpdate = () => {
        if (!enabled || !Engine.IsInGame())
            return;
        const keyDown = comboKeyOpt.IsKeyDown(false);
        if (!keyDown) {
            if (phase !== Phase.Idle || lockedHarp || keyWasDown)
                reset();
            return;
        }
        if (Input.IsInputCaptured())
            return;
        if (!keyWasDown) {
            lockedHarp = lockCursorTarget();
            keyWasDown = true;
            dbg(lockedHarp ? `lock ${lockedHarp.GetUnitName()}` : 'lock miss');
        }
        const me = myHero ?? EntitySystem.GetLocalHero();
        myHero = me;
        if (!me || !me.IsAlive() || me.GetUnitName() !== HERO)
            return;
        const t = now();
        if (phase === Phase.Done) {
            if (t - finishAt >= REPEAT_CD)
                startRepeat();
            else
                return;
        }
        const mana = me.GetMana();
        const harp = me.GetItem(HARPOON, true);
        const blinkInfo = getBlink(me);
        const rp = me.GetAbility(RP);
        if (!harp || !blinkInfo || !rp) {
            overlayPlan = null;
            return;
        }
        const blink = blinkInfo.item;
        overlayRpR = rpRadius(rp);
        if (phase === Phase.Idle) {
            if (Engine.OnceAtByKey(RESOLVE_DT, RESOLVE_KEY) || !overlayPlan) {
                const plan = resolvePlan(me, harp, blink, rp, t);
                overlayPlan = plan;
                if (plan) {
                    plan.harpoonTarget = lockedHarp || plan.harpoonTarget;
                    locked = plan;
                }
            }
        }
        else {
            overlayPlan = locked;
        }
        if (!canAct(me))
            return;
        if (phase === Phase.Idle) {
            const plan = locked || overlayPlan;
            const target = lockedHarp || plan?.harpoonTarget || resolveHarp();
            if (!target || !target.IsAlive())
                return;
            if (!plan) {
                tryApproach(me, harp, target, mana, t, null);
                return;
            }
            plan.harpoonTarget = target;
            if (!isReady(harp, mana) || !isReady(blink, mana) || !isReady(rp, mana))
                return;
            if (tryPop(me, target, mana, t))
                return;
            if (target.IsLinkensProtected())
                return;
            if (!inOuterHarpBand(me, harp, target)) {
                tryApproach(me, harp, target, mana, t, plan);
                return;
            }
            locked = plan;
            issueHarpoon(me, harp, target, t);
            return;
        }
        if (phase === Phase.Force) {
            const target = locked?.harpoonTarget || lockedHarp;
            if (!target || !target.IsAlive()) {
                finish(t);
                return;
            }
            if (!isReady(harp, mana)) {
                if (t - phaseTime < 0.50)
                    return;
                finish(t);
                return;
            }
            const r = harpRange(me, harp);
            const d = me.GetDistance2DToEntity(target);
            if (d <= r) {
                issueHarpoon(me, harp, target, t);
                return;
            }
            if (!forceCommitted(t) && t - phaseTime < 0.35)
                return;
            if (t - phaseTime < 0.70)
                return;
            if (d <= r + 60) {
                issueHarpoon(me, harp, target, t);
                return;
            }
            finish(t);
            return;
        }
        if (phase === Phase.Harpoon) {
            const target = locked?.harpoonTarget || lockedHarp;
            if (harp.IsInAbilityPhase()) {
                harpoonStarted = true;
                issueBlinkNow(me, blink, blinkInfo.name, rp, mana, t, true, false);
                return;
            }
            if (harpoonStarted || harp.GetCooldown() > 0.05) {
                goBlink(me, blink, blinkInfo.name, rp, mana, t, false);
                return;
            }
            if (!harpIssued) {
                if (target && target.IsAlive() && isReady(harp, mana))
                    issueHarpoon(me, harp, target, t);
                return;
            }
            if (t - harpIssueAt < HARP_RETRY)
                return;
            if (harpRetries < 1 && target && target.IsAlive() && isReady(harp, mana)) {
                castTarget(me, harp, target, false);
                harpRetries = 1;
                harpIssueAt = t;
                return;
            }
            goBlink(me, blink, blinkInfo.name, rp, mana, t, false);
            return;
        }
        if (phase === Phase.Blink) {
            if (blink.IsInAbilityPhase() && t - phaseTime < 0.35)
                return;
            const settle = BLINK_SETTLE[pendingBlinkName || ''] ?? 0.16;
            if (t - phaseTime < settle)
                return;
            phase = Phase.WaitBlink;
            phaseTime = t;
            return;
        }
        if (phase === Phase.WaitBlink) {
            if (rp.IsInAbilityPhase())
                return;
            if (rp.GetCooldown() > 0.05) {
                finish(t);
                return;
            }
            if (canCastSpells(me) && isReady(rp, mana)) {
                castNoTarget(me, rp, false);
                dbg('rp');
                finish(t);
                return;
            }
            if (t - phaseTime > BLINK_RP_WAIT)
                finish(t);
            return;
        }
        if (phase > Phase.Idle && t - phaseTime > COMBO_TIMEOUT)
            finish(t);
    };
    MagnusHarpoonCombo.OnDraw = () => {
        if (!enabled || !drawOverlay || !Engine.IsInGame())
            return;
        if (!comboKeyOpt.IsKeyDown(false))
            return;
        const me = myHero;
        if (!me || !me.IsAlive() || me.GetUnitName() !== HERO)
            return;
        const plan = overlayPlan;
        if (!plan)
            return;
        const blinkPos = plan.blinkPos;
        Renderer.SetDrawColor(COL_ROUTE);
        Renderer.DrawWorldLine(me.GetAbsOrigin(), blinkPos, 2);
        const [bx, by, bOn] = Renderer.WorldToScreen(blinkPos, true);
        if (bOn) {
            Renderer.SetDrawColor(COL_BLINK);
            Renderer.DrawOutlineCircle(bx, by, 7, 2, 12);
            Renderer.DrawFilledCircle(bx, by, 3, 8);
            const label = `RP ${plan.hitCount}`;
            const [tw, th] = Renderer.GetTextSize(font, label);
            const px = bx + 14 * ratio;
            const py = by - th * 0.5 - 6 * ratio;
            Renderer.SetDrawColor(COL_PILL);
            Renderer.DrawFilledRect(px, py, tw + 16 * ratio, th + 8 * ratio, 5);
            Renderer.SetDrawColor(COL_TEXT);
            Renderer.DrawText(font, px + 8 * ratio, py + 3 * ratio, label);
        }
        Renderer.SetDrawColor(COL_RP);
        const segs = 12;
        let pvx = 0, pvy = 0, pok = false;
        for (let i = 0; i <= segs; i++) {
            const a = (i / segs) * Math.PI * 2;
            tmpVec.x = blinkPos.x + Math.cos(a) * overlayRpR;
            tmpVec.y = blinkPos.y + Math.sin(a) * overlayRpR;
            tmpVec.z = blinkPos.z;
            const [sx, sy, on] = Renderer.WorldToScreen(tmpVec, true);
            if (on && pok)
                Renderer.DrawLine(pvx, pvy, sx, sy, 1.5);
            pvx = sx;
            pvy = sy;
            pok = on;
        }
        if (isHero(plan.harpoonTarget)) {
            const [hx, hy, hOn] = plan.harpoonTarget.WorldToScreen(true);
            if (hOn) {
                Renderer.SetDrawColor(COL_HARP);
                Renderer.DrawOutlineCircle(hx, hy, 4, 2, 10);
            }
        }
    };
    RegisterScript(MagnusHarpoonCombo, 'Magnus Harpoon Combo');
})(magnusHarpoonCombo || (magnusHarpoonCombo = {}));

/******/ })()
;