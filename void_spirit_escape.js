/**
 * Void Spirit Escape
 * Script by 花曇り hanagumori
 */
/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/*!***********************************!*\
  !*** ./src/void_spirit_escape.ts ***!
  \***********************************/

/**
 * Void Spirit Escape — Melonity V2
 * Hold keybind to flee to the allied fountain using mobility and defensive tools.
 * Script by 花曇り hanagumori
 */
let VoidSpiritEscape = {};
var voidSpiritEscape;
(function (voidSpiritEscape) {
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
    const PATH = ['Heroes', 'Intelligence', 'Void Spirit', 'Escape'];
    const HERO = 'npc_dota_hero_void_spirit';
    const UPDATE_KEY = 'vs.escape.update';
    const MOVE_KEY = 'vs.escape.move';
    const UPDATE_INTERVAL = 0.05;
    const MOVE_INTERVAL = 0.20;
    const BUSY_PAD = 0.05;
    const CAST_SETTLE = 0.18;
    const STEP_SETTLE = 0.32;
    const STEP_LAND_TIMEOUT = 0.55;
    const STEP_LAND_RADIUS = 175;
    const CD_READY_EPS = 0.05;
    const ARRIVED_RADIUS = 650;
    const ENEMY_DANGER_RADIUS = 900;
    const ABILITY_PULSE = 'void_spirit_resonant_pulse';
    const ABILITY_STEP = 'void_spirit_astral_step';
    const ABILITY_DISSIMILATE = 'void_spirit_dissimilate';
    const ABILITY_REMNANT = 'void_spirit_aether_remnant';
    const MOD_DISSIMILATE = 'modifier_void_spirit_dissimilate_phase';
    const MOD_PULSE_BARRIER = 'modifier_void_spirit_resonant_pulse_physical_buff';
    const BLINK_ITEMS = [
        'item_blink',
        'item_arcane_blink',
        'item_overwhelming_blink',
        'item_swift_blink',
    ];
    let Phase;
    (function (Phase) {
        Phase[Phase["Step1"] = 0] = "Step1";
        Phase[Phase["Pulse1"] = 1] = "Pulse1";
        Phase[Phase["Step2"] = 2] = "Step2";
        Phase[Phase["Pulse2"] = 3] = "Pulse2";
        Phase[Phase["Dissimilate"] = 4] = "Dissimilate";
        Phase[Phase["DissimilateExit"] = 5] = "DissimilateExit";
        Phase[Phase["Items"] = 6] = "Items";
    })(Phase || (Phase = {}));
    const ESCAPE_ITEMS = [
        { id: 'glimmer', icon: 'panorama/images/items/glimmer_cape_png.vtex_c' },
        { id: 'ghost', icon: 'panorama/images/items/ghost_png.vtex_c' },
        { id: 'shadow_blade', icon: 'panorama/images/items/invis_sword_png.vtex_c' },
        { id: 'silver_edge', icon: 'panorama/images/items/silver_edge_png.vtex_c' },
        { id: 'bkb', icon: 'panorama/images/items/black_king_bar_png.vtex_c' },
        { id: 'blink', icon: 'panorama/images/items/blink_png.vtex_c' },
        { id: 'force', icon: 'panorama/images/items/force_staff_png.vtex_c' },
        { id: 'hurricane', icon: 'panorama/images/items/hurricane_pike_png.vtex_c' },
        { id: 'lotus', icon: 'panorama/images/items/lotus_orb_png.vtex_c' },
        { id: 'manta', icon: 'panorama/images/items/manta_png.vtex_c' },
        { id: 'eul', icon: 'panorama/images/items/cyclone_png.vtex_c' },
        { id: 'wind_waker', icon: 'panorama/images/items/wind_waker_png.vtex_c' },
    ];
    const ITEM_INDEX = {};
    for (let i = 0; i < ESCAPE_ITEMS.length; i++) {
        ITEM_INDEX[ESCAPE_ITEMS[i].id] = i;
    }
    const FOUNTAIN_FALLBACK = {
        radiant: new Vector(-7200, -6660, 256),
        dire: new Vector(7130, 6550, 256),
    };
    const ModState = (Enum['modifierState']
        ?? Enum['ModifierState']);
    applyNameLocales(Menu.AddLabel(PATH, 'Escape').MergeWithNext(), { en: 'Escape', ru: 'Escape', cn: '逃生', es: 'Escape' });
    Menu.SetImage(PATH, 'panorama/images/spellicons/void_spirit_astral_step_png.vtex_c');
    Menu.SetPathLocale(PATH, 'ru', ['Герои', 'Интеллект', 'Void Spirit', 'Escape']);
    Menu.SetPathLocale(PATH, 'cn', ['英雄', '智力', 'Void Spirit', 'Escape']);
    Menu.SetPathLocale(PATH, 'es', ['Héroes', 'Inteligencia', 'Void Spirit', 'Escape']);
    let enabled = applyTipLocales(applyNameLocales(Menu.AddToggle(PATH, 'Enable', true)
        .SetGeneral(true)
        .MergeWithNext()
        .OnChange(s => {
        enabled = s.newValue;
        setOptsDisabled(!enabled);
        if (!enabled)
            endEscapeHold();
    }), { en: 'Enable', ru: 'Включить', cn: '启用', es: 'Activar' }), {
        en: 'Hold Escape to flee toward the allied fountain.',
        ru: 'Удерживай Escape, чтобы бежать к союзному фонтану.',
        cn: '按住 Escape 向己方喷泉撤退。',
        es: 'Mantén Escape para huir a la fuente aliada.',
    }).GetValue();
    const escapeKeyOpt = applyTipLocales(applyNameLocales(Menu.AddKeyBind(PATH, 'Escape', Enum.ButtonCode.KEY_NONE).MergeWithNext(), { en: 'Escape', ru: 'Escape', cn: '逃生键', es: 'Escape' }), {
        en: 'Hold: Step → Pulse → Step → Pulse → Dissimilate → items.',
        ru: 'Удерживай: Step → Pulse → Step → Pulse → Dissimilate → предметы.',
        cn: '按住：Step→Pulse→Step→Pulse→Dissimilate→物品。',
        es: 'Mantén: Step → Pulse → Step → Pulse → Dissimilate → objetos.',
    });
    const itemsOpt = applyTipLocales(applyNameLocales(Menu.AddMultiSelect(PATH, 'Items', ESCAPE_ITEMS.map(d => d.icon), ESCAPE_ITEMS.map(() => true), ESCAPE_ITEMS.length).OnChange(s => { itemsOn = s.newValue; }), { en: 'Items', ru: 'Предметы', cn: '物品', es: 'Objetos' }), {
        en: 'Which escape items may be used after the ability combo.',
        ru: 'Какие предметы использовать после комбо способностей.',
        cn: '技能连招后允许使用的物品。',
        es: 'Objetos permitidos tras el combo de skills.',
    });
    let itemsOn = itemsOpt.GetValue();
    function setOptsDisabled(off) {
        escapeKeyOpt.SetDisabled(off);
        itemsOpt.SetDisabled(off);
    }
    setOptsDisabled(!enabled);
    let myHero = null;
    let localPlayer = null;
    const runtime = {
        busyUntil: -1e9,
        dissimilateUntil: -1e9,
        lastAbility: null,
        wasHeld: false,
        phase: Phase.Step1,
        stepCastFrom: null,
        stepLanding: null,
        stepCastAt: -1e9,
    };
    function clearStepLand() {
        runtime.stepCastFrom = null;
        runtime.stepLanding = null;
        runtime.stepCastAt = -1e9;
    }
    function resetRuntime() {
        runtime.busyUntil = -1e9;
        runtime.dissimilateUntil = -1e9;
        runtime.lastAbility = null;
        runtime.wasHeld = false;
        runtime.phase = Phase.Step1;
        clearStepLand();
    }
    function refreshLocal() {
        myHero = EntitySystem.GetLocalHero();
        localPlayer = EntitySystem.GetLocalPlayer();
    }
    function ensurePlayer() {
        if (!localPlayer)
            localPlayer = EntitySystem.GetLocalPlayer();
        return localPlayer;
    }
    function itemEnabled(id) {
        const idx = ITEM_INDEX[id];
        if (idx === undefined)
            return false;
        return !!(itemsOn[idx] ?? true);
    }
    function canCast(ability, mana) {
        if (!ability)
            return false;
        if (!(ability.CanCast() || ability.IsCastable(mana)))
            return false;
        try {
            if (ability.GetAbilityCurrentCharges() > 0)
                return true;
        }
        catch { /* items / non-charge */ }
        return ability.GetCooldown() <= CD_READY_EPS;
    }
    function markBusy(ability, now) {
        runtime.lastAbility = ability;
        runtime.busyUntil = now + Math.max((ability.GetCastPoint() || 0) + BUSY_PAD, CAST_SETTLE);
    }
    function isBusy(me, now) {
        if (now < runtime.busyUntil || me.IsChannellingAbility())
            return true;
        const ab = runtime.lastAbility;
        if (!ab)
            return false;
        try {
            return ab.IsInAbilityPhase();
        }
        catch {
            return false;
        }
    }
    function stopHero(me) {
        const p = ensurePlayer();
        if (p) {
            try {
                p.PrepareUnitOrdersStructed({
                    orderType: Enum.UnitOrder.DOTA_UNIT_ORDER_STOP,
                    entity: me,
                    orderIssuer: Enum.PlayerOrderIssuer.DOTA_ORDER_ISSUER_PASSED_UNIT_ONLY,
                    queue: false,
                    showEffects: false,
                    queuePriority: Enum.QueuePriority.High,
                });
            }
            catch { /* ignore */ }
            return;
        }
        try {
            me.MoveTo(me.GetAbsOrigin(), false, false);
        }
        catch { /* ignore */ }
    }
    function endEscapeHold() {
        const me = myHero;
        if (me && me.IsExist() && me.IsAlive() && me.GetUnitName() === HERO) {
            stopHero(me);
        }
        resetRuntime();
    }
    function isHardCc(me) {
        return me.IsStunned()
            || me.HasState(ModState.MODIFIER_STATE_ROOTED)
            || me.HasState(ModState.MODIFIER_STATE_HEXED);
    }
    function shouldPreserveInvis(me) {
        return me.HasState(ModState.MODIFIER_STATE_INVISIBLE) && !me.IsVisibleByEnemy();
    }
    function inDissimilatePhase(me) {
        return me.HasModifier(MOD_DISSIMILATE);
    }
    function resolveFountain(me) {
        try {
            const fromApi = me.GetFountainPosition();
            if (fromApi && (Math.abs(fromApi.x) > 1 || Math.abs(fromApi.y) > 1))
                return fromApi;
        }
        catch { /* ignore */ }
        return me.GetTeamNum() === 2 ? FOUNTAIN_FALLBACK.radiant : FOUNTAIN_FALLBACK.dire;
    }
    /** Project from → toward by distance. clamp=true stops at target. */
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
    function awayFrom(from, awayFromPos, distance) {
        const dx = from.x - awayFromPos.x;
        const dy = from.y - awayFromPos.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len <= 1)
            return new Vector(from.x, from.y, from.z);
        const scale = distance / len;
        return new Vector(from.x + dx * scale, from.y + dy * scale, from.z);
    }
    function maxPointRange(me, ab, specialKeys, fallback, applyCastRangeBonus) {
        let best = 0;
        for (let i = 0; i < specialKeys.length; i++) {
            const v = ab.GetLevelSpecialValueFor(specialKeys[i]);
            if (v > best)
                best = v;
            try {
                const f = ab.GetLevelSpecialValueForFloat(specialKeys[i]);
                if (f > best)
                    best = f;
            }
            catch { /* ignore */ }
        }
        const cr = ab.GetCastRange() || 0;
        if (cr > best)
            best = cr;
        if (best <= 0)
            best = fallback;
        if (applyCastRangeBonus)
            best += me.GetCastRangeBonus() || 0;
        return best;
    }
    function enemiesNearby(me, radius) {
        const list = me.GetHeroesInRadius(radius, Enum.TeamType.TEAM_ENEMY);
        const out = [];
        for (const h of list) {
            if (!h || !h.IsExist() || !h.IsAlive() || h.IsIllusion() || h.IsDormant())
                continue;
            out.push(h);
        }
        return out;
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
                showEffects: false,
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
    function castNoTarget(h, ab, now) {
        order(h, Enum.UnitOrder.DOTA_UNIT_ORDER_CAST_NO_TARGET, ab, {});
        markBusy(ab, now);
        return true;
    }
    function castSelf(h, ab, now) {
        order(h, Enum.UnitOrder.DOTA_UNIT_ORDER_CAST_TARGET, ab, {
            target: h,
            position: h.GetAbsOrigin(),
        });
        markBusy(ab, now);
        return true;
    }
    function castPos(h, ab, pos, now) {
        order(h, Enum.UnitOrder.DOTA_UNIT_ORDER_CAST_POSITION, ab, { position: pos });
        markBusy(ab, now);
        return true;
    }
    function issueMove(me, pos) {
        if (!Engine.OnceAtByKey(MOVE_INTERVAL, MOVE_KEY))
            return;
        try {
            me.MoveTo(pos, false, false);
        }
        catch { /* ignore */ }
    }
    function firstReadyItem(me, names, mana) {
        for (let i = 0; i < names.length; i++) {
            const item = me.GetItem(names[i], true);
            if (canCast(item, mana))
                return item;
        }
        return null;
    }
    function isAstralStepLanded(me, now) {
        if (!runtime.stepLanding || runtime.stepCastAt < 0)
            return true;
        const pos = me.GetAbsOrigin();
        if (pos.Distance2D(runtime.stepLanding) <= STEP_LAND_RADIUS)
            return true;
        if (runtime.stepCastFrom && pos.Distance2D(runtime.stepCastFrom) >= STEP_LAND_RADIUS)
            return true;
        return now - runtime.stepCastAt >= STEP_LAND_TIMEOUT;
    }
    function tryAstralStep(me, mana, fountainPos, now, silenced, rooted) {
        if (silenced || rooted)
            return false;
        const step = me.GetAbility(ABILITY_STEP);
        if (!canCast(step, mana))
            return false;
        if ((step.GetAbilityCurrentCharges() || 0) <= 0)
            return false;
        const origin = me.GetAbsOrigin();
        const maxTravel = maxPointRange(me, step, ['max_travel_distance'], 1100, false);
        const minTravel = step.GetLevelSpecialValueFor('min_travel_distance') || 200;
        if (origin.Distance2D(fountainPos) < minTravel)
            return false;
        const dest = projectToward(origin, fountainPos, maxTravel, false);
        castPos(me, step, dest, now);
        runtime.stepCastFrom = new Vector(origin.x, origin.y, origin.z);
        runtime.stepLanding = dest;
        runtime.stepCastAt = now;
        runtime.busyUntil = Math.max(runtime.busyUntil, now + STEP_SETTLE);
        return true;
    }
    function tryPulse(me, mana, now, silenced) {
        if (silenced)
            return false;
        // Do not dump Pulse charges while the barrier buff is still up.
        if (me.HasModifier(MOD_PULSE_BARRIER))
            return false;
        const pulse = me.GetAbility(ABILITY_PULSE);
        if (!canCast(pulse, mana))
            return false;
        return castNoTarget(me, pulse, now);
    }
    function tryDissimilateCast(me, mana, now, silenced, rooted) {
        if (silenced || rooted)
            return false;
        const ability = me.GetAbility(ABILITY_DISSIMILATE);
        if (!canCast(ability, mana))
            return false;
        const phaseDuration = ability.GetLevelSpecialValueFor('phase_duration') || 1.1;
        castNoTarget(me, ability, now);
        runtime.dissimilateUntil = now + phaseDuration + 0.05;
        return true;
    }
    function tryItemNoTarget(me, menuId, itemName, mana, now) {
        if (!itemEnabled(menuId))
            return false;
        const item = me.GetItem(itemName, true);
        if (!canCast(item, mana))
            return false;
        return castNoTarget(me, item, now);
    }
    function tryItemSelf(me, menuId, itemName, mana, now) {
        if (!itemEnabled(menuId))
            return false;
        const item = me.GetItem(itemName, true);
        if (!canCast(item, mana))
            return false;
        return castSelf(me, item, now);
    }
    function tryBlink(me, mana, mePos, fountainPos, now, rooted) {
        if (rooted || !itemEnabled('blink'))
            return false;
        const blink = firstReadyItem(me, BLINK_ITEMS, mana);
        if (!blink)
            return false;
        const range = maxPointRange(me, blink, ['blink_range'], 1200, false);
        return castPos(me, blink, projectToward(mePos, fountainPos, range, true), now);
    }
    function tryForce(me, mana, now, rooted) {
        if (rooted)
            return false;
        if (tryItemSelf(me, 'hurricane', 'item_hurricane_pike', mana, now))
            return true;
        return tryItemSelf(me, 'force', 'item_force_staff', mana, now);
    }
    function castAetherRemnant(me, ability, mePos, fountainPos, enemies, now) {
        const watch = ability.GetLevelSpecialValueFor('remnant_watch_distance') || 450;
        const placeDist = maxPointRange(me, ability, [], 850, true);
        let placePos;
        let facePos;
        const enemy = enemies[0];
        if (enemy && enemy.IsExist()) {
            const enemyPos = enemy.GetAbsOrigin();
            const dx = enemyPos.x - mePos.x;
            const dy = enemyPos.y - mePos.y;
            const len = Math.sqrt(dx * dx + dy * dy) || 1;
            const sx = dx / len;
            const sy = dy / len;
            placePos = new Vector(mePos.x + sx * placeDist, mePos.y + sy * placeDist, mePos.z);
            facePos = new Vector(placePos.x + sx * watch, placePos.y + sy * watch, placePos.z);
        }
        else {
            placePos = awayFrom(mePos, fountainPos, placeDist);
            facePos = awayFrom(placePos, fountainPos, watch);
        }
        const p = ensurePlayer();
        if (p) {
            p.PrepareUnitOrdersStructed({
                orderType: Enum.UnitOrder.DOTA_UNIT_ORDER_VECTOR_TARGET_POSITION,
                position: facePos,
                ability,
                entity: me,
                orderIssuer: Enum.PlayerOrderIssuer.DOTA_ORDER_ISSUER_PASSED_UNIT_ONLY,
                queue: false,
                showEffects: false,
                queuePriority: Enum.QueuePriority.High,
            });
            p.PrepareUnitOrdersStructed({
                orderType: Enum.UnitOrder.DOTA_UNIT_ORDER_CAST_POSITION,
                position: placePos,
                ability,
                entity: me,
                orderIssuer: Enum.PlayerOrderIssuer.DOTA_ORDER_ISSUER_PASSED_UNIT_ONLY,
                queue: true,
                showEffects: false,
                queuePriority: Enum.QueuePriority.High,
            });
        }
        else {
            try {
                ability.CastPosition(placePos, false);
            }
            catch { /* ignore */ }
        }
        markBusy(ability, now);
        return true;
    }
    /** soft → BKB → Blink → Force → Lotus → Manta → Eul → Remnant */
    function tryNextItem(me, mePos, fountainPos, now) {
        const mana = me.GetMana();
        const silenced = me.IsSilenced();
        const rooted = me.HasState(ModState.MODIFIER_STATE_ROOTED);
        const visibleToEnemies = me.IsVisibleByEnemy();
        const enemies = enemiesNearby(me, ENEMY_DANGER_RADIUS);
        const dangerNearby = enemies.length > 0;
        const hardCc = isHardCc(me);
        const softOk = visibleToEnemies && !me.HasState(ModState.MODIFIER_STATE_INVISIBLE);
        const steps = [
            () => softOk && tryItemSelf(me, 'glimmer', 'item_glimmer_cape', mana, now),
            () => softOk && tryItemNoTarget(me, 'ghost', 'item_ghost', mana, now),
            () => softOk && tryItemNoTarget(me, 'silver_edge', 'item_silver_edge', mana, now),
            () => softOk && tryItemNoTarget(me, 'shadow_blade', 'item_invis_sword', mana, now),
            () => (dangerNearby || hardCc) && tryItemNoTarget(me, 'bkb', 'item_black_king_bar', mana, now),
            () => tryBlink(me, mana, mePos, fountainPos, now, rooted),
            () => tryForce(me, mana, now, rooted),
            () => dangerNearby && tryItemSelf(me, 'lotus', 'item_lotus_orb', mana, now),
            () => (silenced || hardCc || dangerNearby) && tryItemNoTarget(me, 'manta', 'item_manta', mana, now),
            () => {
                if (!hardCc)
                    return false;
                if (!rooted) {
                    const forceReady = itemEnabled('force') && canCast(me.GetItem('item_force_staff', true), mana);
                    const hurricaneReady = itemEnabled('hurricane') && canCast(me.GetItem('item_hurricane_pike', true), mana);
                    const blinkReady = itemEnabled('blink') && !!firstReadyItem(me, BLINK_ITEMS, mana);
                    if (forceReady || hurricaneReady || blinkReady)
                        return false;
                }
                return tryItemSelf(me, 'wind_waker', 'item_wind_waker', mana, now)
                    || tryItemSelf(me, 'eul', 'item_cyclone', mana, now);
            },
            () => {
                if (silenced || rooted || enemies.length === 0)
                    return false;
                const remnant = me.GetAbility(ABILITY_REMNANT);
                if (!canCast(remnant, mana))
                    return false;
                return castAetherRemnant(me, remnant, mePos, fountainPos, enemies, now);
            },
        ];
        for (let i = 0; i < steps.length; i++) {
            if (steps[i]())
                return true;
        }
        return false;
    }
    function runAbilitySequence(me, mePos, fountainPos, now) {
        const mana = me.GetMana();
        const silenced = me.IsSilenced();
        const rooted = me.HasState(ModState.MODIFIER_STATE_ROOTED);
        for (let guard = 0; guard < 8; guard++) {
            switch (runtime.phase) {
                case Phase.Step1: {
                    clearStepLand();
                    if (tryAstralStep(me, mana, fountainPos, now, silenced, rooted)) {
                        runtime.phase = Phase.Pulse1;
                        return 'cast';
                    }
                    runtime.phase = Phase.Pulse1;
                    continue;
                }
                case Phase.Pulse1: {
                    if (tryPulse(me, mana, now, silenced)) {
                        runtime.phase = Phase.Step2;
                        return 'cast';
                    }
                    runtime.phase = Phase.Step2;
                    continue;
                }
                case Phase.Step2: {
                    const step = me.GetAbility(ABILITY_STEP);
                    const hasCharge = !!step && (step.GetAbilityCurrentCharges() || 0) > 0;
                    if (!hasCharge || silenced || rooted) {
                        clearStepLand();
                        runtime.phase = Phase.Pulse2;
                        continue;
                    }
                    if (!isAstralStepLanded(me, now))
                        return 'wait';
                    if (tryAstralStep(me, mana, fountainPos, now, silenced, rooted)) {
                        runtime.phase = Phase.Pulse2;
                        return 'cast';
                    }
                    clearStepLand();
                    runtime.phase = Phase.Pulse2;
                    continue;
                }
                case Phase.Pulse2: {
                    if (tryPulse(me, mana, now, silenced)) {
                        runtime.phase = Phase.Dissimilate;
                        return 'cast';
                    }
                    runtime.phase = Phase.Dissimilate;
                    continue;
                }
                case Phase.Dissimilate: {
                    if (tryDissimilateCast(me, mana, now, silenced, rooted)) {
                        runtime.phase = Phase.DissimilateExit;
                        return 'cast';
                    }
                    runtime.phase = Phase.Items;
                    continue;
                }
                case Phase.DissimilateExit: {
                    if (inDissimilatePhase(me) || now < runtime.dissimilateUntil) {
                        issueMove(me, fountainPos);
                        return 'move';
                    }
                    runtime.phase = Phase.Items;
                    continue;
                }
                case Phase.Items: {
                    if (shouldPreserveInvis(me))
                        return 'move';
                    if (tryNextItem(me, mePos, fountainPos, now))
                        return 'cast';
                    runtime.phase = Phase.Step1;
                    return 'move';
                }
                default:
                    runtime.phase = Phase.Step1;
                    return 'move';
            }
        }
        return 'move';
    }
    function updateEscape(me) {
        const now = GameRules.GetGameTime();
        const fountainPos = resolveFountain(me);
        const mePos = me.GetAbsOrigin();
        if (runtime.phase === Phase.DissimilateExit && (inDissimilatePhase(me) || now < runtime.dissimilateUntil)) {
            issueMove(me, fountainPos);
            return;
        }
        if (mePos.Distance2D(fountainPos) <= ARRIVED_RADIUS) {
            issueMove(me, fountainPos);
            return;
        }
        if (isBusy(me, now))
            return;
        const result = runAbilitySequence(me, mePos, fountainPos, now);
        if (result === 'cast' || result === 'wait')
            return;
        issueMove(me, fountainPos);
    }
    VoidSpiritEscape.OnGameStart = VoidSpiritEscape.OnScriptLoad = () => {
        refreshLocal();
    };
    VoidSpiritEscape.OnGameEnd = () => {
        myHero = null;
        localPlayer = null;
        resetRuntime();
    };
    VoidSpiritEscape.OnUpdate = () => {
        if (!Engine.IsInGame() || !enabled)
            return;
        if (!escapeKeyOpt.IsKeyDown(false)) {
            if (runtime.wasHeld)
                endEscapeHold();
            return;
        }
        runtime.wasHeld = true;
        if (Input.IsInputCaptured())
            return;
        if (!Engine.OnceAtByKey(UPDATE_INTERVAL, UPDATE_KEY))
            return;
        let me = myHero;
        if (!me || !me.IsExist()) {
            refreshLocal();
            me = myHero;
        }
        if (!me || !me.IsExist() || !me.IsAlive())
            return;
        if (me.GetUnitName() !== HERO)
            return;
        updateEscape(me);
    };
    RegisterScript(VoidSpiritEscape, 'Void Spirit Escape');
})(voidSpiritEscape || (voidSpiritEscape = {}));

/******/ })()
;