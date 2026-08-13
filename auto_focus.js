/**
 * Auto Focus
 * Script by 花曇り hanagumori
 */
/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/*!***************************!*\
  !*** ./src/auto_focus.ts ***!
  \***************************/

let AutoFocus = {};
var autoFocus;
(function (autoFocus) {
    const PATH = ['Heroes', 'Common Settings', 'Additional functions', 'AutoFocus'];
    const UPDATE_INTERVAL = 0.20;
    const UNIT_ORDER_GAP = 2.25;
    const HERO_ORDER_GAP = 3.00;
    const ABILITY_ORDER_GAP = 0.50;
    const HERO_OVERRIDE_PAUSE = 3.5;
    const DEFAULT_RADIUS = 1200;
    const MAX_FOCUS_TARGETS = 6;
    const MAX_ORDERS_PER_TICK = 3;
    // Runtime Melonity: Enum.modifierState; .d.ts: Enum.ModifierState
    const ModState = (Enum['modifierState']
        ?? Enum['ModifierState']
        ?? {
            MODIFIER_STATE_DISARMED: 1,
            MODIFIER_STATE_ATTACK_IMMUNE: 2,
            MODIFIER_STATE_NIGHTMARED: 11,
        });
    const TARGET_DEFS = [
        {
            id: 'tombstone',
            priority: 100,
            icon: 'panorama/images/spellicons/undying_tombstone_png.vtex_c',
            defaultOn: true,
            nameHas: 'tombstone',
            classHas: 'Undying_Tombstone',
        },
        {
            id: 'infest',
            priority: 95,
            icon: 'panorama/images/spellicons/life_stealer_infest_png.vtex_c',
            defaultOn: true,
            modifier: 'modifier_life_stealer_infest_creep',
        },
        {
            id: 'phoenix',
            priority: 90,
            icon: 'panorama/images/spellicons/phoenix_supernova_png.vtex_c',
            defaultOn: true,
            exact: 'npc_dota_phoenix_sun',
            classHas: 'Phoenix_Sun',
        },
        {
            id: 'nether_ward',
            priority: 88,
            icon: 'panorama/images/spellicons/pugna_nether_ward_png.vtex_c',
            defaultOn: true,
            exact: 'npc_dota_pugna_nether_ward',
            nameHas: 'nether_ward',
        },
        {
            id: 'healing_ward',
            priority: 85,
            icon: 'panorama/images/spellicons/juggernaut_healing_ward_png.vtex_c',
            defaultOn: true,
            exact: 'npc_dota_juggernaut_healing_ward',
        },
        {
            id: 'serpent',
            priority: 70,
            icon: 'panorama/images/spellicons/shadow_shaman_mass_serpent_ward_png.vtex_c',
            defaultOn: true,
            nameHas: 'shadow_shaman_ward',
        },
        {
            id: 'plague',
            priority: 40,
            icon: 'panorama/images/spellicons/venomancer_plague_ward_png.vtex_c',
            defaultOn: false,
            nameHas: 'venomancer_plague_ward',
        },
    ];
    function applyNameLocales(opt, map) {
        for (const [locale, text] of Object.entries(map)) {
            if (text)
                opt.SetNameLocale(locale, text);
        }
        return opt;
    }
    function applyTipLocales(opt, map) {
        for (const [locale, text] of Object.entries(map)) {
            if (text)
                opt.SetTip(text, locale);
        }
        return opt;
    }
    let me = null;
    let player = null;
    let heroOverrideUntil = -Infinity;
    let heroTargetIndex = null;
    const issuedAt = new Map();
    const castIssuedAt = new Map();
    const unitTargetIndex = new Map();
    let ignoreManualCheckUntil = -Infinity;
    let ordersThisTick = 0;
    function ResetRuntime() {
        heroOverrideUntil = -Infinity;
        heroTargetIndex = null;
        issuedAt.clear();
        castIssuedAt.clear();
        unitTargetIndex.clear();
        ignoreManualCheckUntil = -Infinity;
        ordersThisTick = 0;
    }
    function MarkScriptOrder() {
        ignoreManualCheckUntil = GameRules.GetGameTime() + 0.25;
    }
    let enabled = applyTipLocales(applyNameLocales(Menu.AddToggle(PATH, 'AutoFocus', true)
        .SetGeneral(true)
        .MergeWithNext()
        .OnChange(s => {
        enabled = s.newValue;
        if (!enabled)
            ResetRuntime();
    }), { en: 'AutoFocus', ru: 'AutoFocus', cn: 'AutoFocus' }), {
        en: 'Auto-attack high-value enemy summons. Hero is soft; controllable units clear the rest.',
        ru: 'Автоатака важных саммонов. Герой атакует мягко; юниты добивают остальное.',
        cn: '自动攻击高价值敌方召唤物。英雄较克制；可控单位清理其余目标。',
    }).GetValue();
    Menu.SetImage(PATH, 'panorama/images/spellicons/undying_tombstone_png.vtex_c');
    let useHero = applyTipLocales(applyNameLocales(Menu.AddToggle(PATH, 'Hero Attack', true)
        .MergeWithNext()
        .OnChange(s => {
        useHero = s.newValue;
        if (!useHero)
            heroTargetIndex = null;
    }), { en: 'Hero Attack', ru: 'Атака героем', cn: '英雄攻击' }), {
        en: 'Hero focuses one target; yields while you move and after manual orders.',
        ru: 'Герой бьёт одну цель; уступает при движении и ручных приказах.',
        cn: '英雄专注单一目标；移动或手动下令时让出控制。',
    }).GetValue();
    let useUnits = applyTipLocales(applyNameLocales(Menu.AddToggle(PATH, 'Controllable Units', true)
        .MergeWithNext()
        .OnChange(s => { useUnits = s.newValue; }), { en: 'Controllable Units', ru: 'Подконтрольные юниты', cn: '可控单位' }), {
        en: 'Controllable non-heroes spread across targets; cast on Infest hosts.',
        ru: 'Подконтрольные не-герои разносятся по целям; по Infest ещё кастуют.',
        cn: '可控非英雄分摊目标；对感染宿主额外施法。',
    }).GetValue();
    let searchRadius = applyTipLocales(applyNameLocales(Menu.AddSlider(PATH, 'Search Radius', 400, 2500, DEFAULT_RADIUS, 50)
        .MergeWithNext()
        .OnChange(s => { searchRadius = s.newValue; }), { en: 'Search Radius', ru: 'Радиус поиска', cn: '搜索半径' }), {
        en: 'Search range from your hero.',
        ru: 'Радиус поиска от героя.',
        cn: '从英雄起的搜索范围。',
    }).GetValue();
    const targetsOpt = applyTipLocales(applyNameLocales(Menu.AddMultiSelect(PATH, 'Targets', TARGET_DEFS.map(d => d.icon), TARGET_DEFS.map(d => d.defaultOn), TARGET_DEFS.length).OnChange(s => { targetsOn = s.newValue; }), { en: 'Targets', ru: 'Цели', cn: '目标' }), {
        en: 'Which summon types to focus.',
        ru: 'Какие типы саммонов фокусить.',
        cn: '要优先攻击的召唤物类型。',
    });
    let targetsOn = targetsOpt.GetValue();
    function RefreshLocal() {
        me = EntitySystem.GetLocalHero();
        player = EntitySystem.GetLocalPlayer();
    }
    function IsTargetEnabled(defIndex) {
        const def = TARGET_DEFS[defIndex];
        return !!(targetsOn[defIndex] ?? def.defaultOn);
    }
    function HasAnyTargetEnabled() {
        for (let i = 0; i < TARGET_DEFS.length; i++) {
            if (IsTargetEnabled(i))
                return true;
        }
        return false;
    }
    function HasPlain(haystack, needle) {
        return !!needle && haystack.indexOf(needle) !== -1;
    }
    function ClassifyNpc(npc) {
        const name = npc.GetUnitName() || '';
        const className = npc.GetClassName() || '';
        for (let i = 0; i < TARGET_DEFS.length; i++) {
            const def = TARGET_DEFS[i];
            if (def.modifier && npc.GetModifier(def.modifier))
                return def;
            if ((def.exact && name === def.exact)
                || HasPlain(name, def.nameHas)
                || HasPlain(className, def.classHas)) {
                return def;
            }
        }
        return null;
    }
    function IsAttackableTarget(npc) {
        return npc.IsAlive()
            && !npc.IsWaitingToSpawn()
            && !npc.IsDormant()
            && !npc.HasState(ModState.MODIFIER_STATE_ATTACK_IMMUNE);
    }
    function CanAttackerIssue(npc) {
        return npc.IsAlive()
            && !npc.HasState(ModState.MODIFIER_STATE_DISARMED)
            && !npc.IsStunned()
            && !npc.HasState(ModState.MODIFIER_STATE_NIGHTMARED);
    }
    function CanCasterIssue(npc) {
        return npc.IsAlive()
            && !npc.IsStunned()
            && !npc.IsSilenced()
            && !npc.HasState(ModState.MODIFIER_STATE_NIGHTMARED);
    }
    function HasBehaviorFlag(behavior, flag) {
        return (behavior & flag) !== 0n;
    }
    function IsOffensiveUnitSpell(ability) {
        const fail = { ok: false, isUnit: false, isPoint: false };
        if (ability.GetLevel() < 1 || ability.IsHidden())
            return fail;
        if (ability.IsPassive() || ability.IsAttributes())
            return fail;
        const behavior = ability.GetBehavior();
        if (HasBehaviorFlag(behavior, Enum.AbilityBehavior.DOTA_ABILITY_BEHAVIOR_PASSIVE)
            || HasBehaviorFlag(behavior, Enum.AbilityBehavior.DOTA_ABILITY_BEHAVIOR_TOGGLE)
            || HasBehaviorFlag(behavior, Enum.AbilityBehavior.DOTA_ABILITY_BEHAVIOR_CHANNELLED)
            || HasBehaviorFlag(behavior, Enum.AbilityBehavior.DOTA_ABILITY_BEHAVIOR_VECTOR_TARGETING)) {
            return fail;
        }
        const isUnit = HasBehaviorFlag(behavior, Enum.AbilityBehavior.DOTA_ABILITY_BEHAVIOR_UNIT_TARGET);
        const isPoint = HasBehaviorFlag(behavior, Enum.AbilityBehavior.DOTA_ABILITY_BEHAVIOR_POINT);
        if (!isUnit && !isPoint)
            return fail;
        if (ability.GetTargetTeam() === Enum.TargetTeam.DOTA_UNIT_TARGET_TEAM_FRIENDLY)
            return fail;
        return { ok: true, isUnit, isPoint };
    }
    function CollectTargets(localHero, origin, radius) {
        const radiusSqr = radius * radius;
        const units = EntitySystem.GetNPCsList();
        const targets = [];
        const myTeam = localHero.GetTeamNum();
        for (let i = 0; i < units.length; i++) {
            const npc = units[i];
            if (npc.GetTeamNum() === myTeam)
                continue;
            if (!IsAttackableTarget(npc))
                continue;
            const pos = npc.GetAbsOrigin();
            const distSqr = pos.Distance2DSqr(origin);
            if (distSqr > radiusSqr)
                continue;
            const def = ClassifyNpc(npc);
            if (!def)
                continue;
            const defIndex = TARGET_DEFS.indexOf(def);
            if (defIndex < 0 || !IsTargetEnabled(defIndex))
                continue;
            targets.push({
                npc,
                def,
                priority: def.priority,
                pos,
                index: npc.GetIndex(),
                distSqr,
            });
        }
        targets.sort((a, b) => {
            if (a.priority !== b.priority)
                return b.priority - a.priority;
            return a.distSqr - b.distSqr;
        });
        return targets;
    }
    function FindTargetByIndex(targets, entityIndex) {
        if (entityIndex === null)
            return -1;
        for (let i = 0; i < targets.length; i++) {
            if (targets[i].index === entityIndex)
                return i;
        }
        return -1;
    }
    function TryCastOnInfestHost(caster, target, now) {
        if (!CanCasterIssue(caster))
            return false;
        const casterIndex = caster.GetIndex();
        const lastCast = castIssuedAt.get(casterIndex);
        if (lastCast !== undefined && now - lastCast < ABILITY_ORDER_GAP)
            return false;
        const mana = caster.GetMana();
        const castBonus = caster.GetCastRangeBonus();
        const abilities = caster.GetAbilities();
        for (let i = 0; i < abilities.length; i++) {
            const ability = abilities[i];
            const check = IsOffensiveUnitSpell(ability);
            if (!check.ok)
                continue;
            if (!ability.CanCast() && !ability.IsCastable(mana))
                continue;
            if (!ability.CanBeExecuted() || ability.IsInAbilityPhase())
                continue;
            let castRange = ability.GetCastRange() + castBonus;
            if (castRange < 0)
                castRange = 0;
            if (!caster.IsEntityInRange(target, castRange + 80))
                continue;
            MarkScriptOrder();
            if (check.isUnit)
                ability.CastTarget(target, false);
            else
                ability.CastPosition(target.GetAbsOrigin(), false);
            castIssuedAt.set(casterIndex, now);
            return true;
        }
        return false;
    }
    function CollectUnitAttackers(localHero, localPlayer, origin, radius) {
        const radiusSqr = radius * radius;
        const units = EntitySystem.GetNPCsList();
        const attackers = [];
        for (let i = 0; i < units.length; i++) {
            const npc = units[i];
            if (npc === localHero)
                continue;
            if (!npc.IsControllableByPlayer(localPlayer))
                continue;
            if (!CanAttackerIssue(npc))
                continue;
            if (npc.IsCourier() || npc.IsHero())
                continue;
            if (npc.GetAbsOrigin().Distance2DSqr(origin) > radiusSqr)
                continue;
            attackers.push(npc);
        }
        return attackers;
    }
    function PickTargetForUnit(attacker, targets, assignedCounts) {
        const stickySlot = FindTargetByIndex(targets, unitTargetIndex.get(attacker.GetIndex()) ?? null);
        if (stickySlot >= 0)
            return stickySlot;
        const attackerPos = attacker.GetAbsOrigin();
        let minAssigned = Number.POSITIVE_INFINITY;
        for (let i = 0; i < targets.length; i++) {
            const count = assignedCounts[i] || 0;
            if (count < minAssigned)
                minAssigned = count;
        }
        let bestIndex = -1;
        let bestPriority = Number.NEGATIVE_INFINITY;
        let bestDist = Number.POSITIVE_INFINITY;
        for (let i = 0; i < targets.length; i++) {
            if ((assignedCounts[i] || 0) !== minAssigned)
                continue;
            const entry = targets[i];
            const distSqr = attackerPos.Distance2DSqr(entry.pos);
            if (entry.priority > bestPriority || (entry.priority === bestPriority && distSqr < bestDist)) {
                bestPriority = entry.priority;
                bestDist = distSqr;
                bestIndex = i;
            }
        }
        return bestIndex;
    }
    function IssueAttack(localPlayer, attacker, target, now, gap) {
        if (ordersThisTick >= MAX_ORDERS_PER_TICK)
            return false;
        const index = attacker.GetIndex();
        const lastIssued = issuedAt.get(index);
        if (lastIssued !== undefined && now - lastIssued < gap)
            return false;
        MarkScriptOrder();
        localPlayer.PrepareUnitOrdersStructed({
            orderType: Enum.UnitOrder.DOTA_UNIT_ORDER_ATTACK_TARGET,
            target,
            position: target.GetAbsOrigin(),
            entity: attacker,
            orderIssuer: Enum.PlayerOrderIssuer.DOTA_ORDER_ISSUER_PASSED_UNIT_ONLY,
            queue: false,
            showEffects: false,
            queuePriority: Enum.QueuePriority.Normal,
        });
        issuedAt.set(index, now);
        ordersThisTick++;
        return true;
    }
    function HeroBusy(localHero) {
        return localHero.IsMoving() || localHero.IsRunning() || localHero.IsChannellingAbility();
    }
    function UnitOrderGap(targetCount) {
        if (targetCount >= 8)
            return UNIT_ORDER_GAP + 1.25;
        if (targetCount >= 4)
            return UNIT_ORDER_GAP + 0.60;
        return UNIT_ORDER_GAP;
    }
    function UpdateHeroFocus(localPlayer, localHero, targets, now) {
        if (!useHero || now < heroOverrideUntil || !CanAttackerIssue(localHero)) {
            if (!useHero)
                heroTargetIndex = null;
            return;
        }
        if (HeroBusy(localHero) || localHero.IsAttacking())
            return;
        let slot = FindTargetByIndex(targets, heroTargetIndex);
        if (slot < 0) {
            slot = 0;
            heroTargetIndex = targets[0].index;
        }
        IssueAttack(localPlayer, localHero, targets[slot].npc, now, HERO_ORDER_GAP);
    }
    function UpdateUnitFocus(localPlayer, localHero, targets, origin, radius, now) {
        if (!useUnits)
            return;
        const focusTargets = targets.length > MAX_FOCUS_TARGETS
            ? targets.slice(0, MAX_FOCUS_TARGETS)
            : targets;
        const attackers = CollectUnitAttackers(localHero, localPlayer, origin, radius);
        const assignedCounts = [];
        const gap = UnitOrderGap(focusTargets.length);
        for (let i = 0; i < attackers.length; i++) {
            if (ordersThisTick >= MAX_ORDERS_PER_TICK)
                break;
            const attacker = attackers[i];
            const targetIndex = PickTargetForUnit(attacker, focusTargets, assignedCounts);
            if (targetIndex < 0)
                continue;
            const entry = focusTargets[targetIndex];
            const attackerIndex = attacker.GetIndex();
            const sameTarget = unitTargetIndex.get(attackerIndex) === entry.index;
            assignedCounts[targetIndex] = (assignedCounts[targetIndex] || 0) + 1;
            unitTargetIndex.set(attackerIndex, entry.index);
            if (entry.def.id === 'infest')
                TryCastOnInfestHost(attacker, entry.npc, now);
            if (sameTarget && (attacker.IsAttacking() || attacker.IsMoving()))
                continue;
            IssueAttack(localPlayer, attacker, entry.npc, now, gap);
        }
    }
    function UpdateFeature(localHero, localPlayer, now) {
        if (!useHero && !useUnits)
            return;
        if (!HasAnyTargetEnabled())
            return;
        ordersThisTick = 0;
        const targets = CollectTargets(localHero, localHero.GetAbsOrigin(), searchRadius);
        if (targets.length === 0) {
            heroTargetIndex = null;
            return;
        }
        const origin = localHero.GetAbsOrigin();
        UpdateHeroFocus(localPlayer, localHero, targets, now);
        UpdateUnitFocus(localPlayer, localHero, targets, origin, searchRadius, now);
    }
    function IsManualHeroOrder(order) {
        const o = order.order;
        if (o === Enum.UnitOrder.DOTA_UNIT_ORDER_MOVE_TO_POSITION
            || o === Enum.UnitOrder.DOTA_UNIT_ORDER_MOVE_TO_TARGET
            || o === Enum.UnitOrder.DOTA_UNIT_ORDER_ATTACK_MOVE
            || o === Enum.UnitOrder.DOTA_UNIT_ORDER_STOP
            || o === Enum.UnitOrder.DOTA_UNIT_ORDER_HOLD_POSITION
            || o === Enum.UnitOrder.DOTA_UNIT_ORDER_CONTINUE
            || o === Enum.UnitOrder.DOTA_UNIT_ORDER_CAST_POSITION
            || o === Enum.UnitOrder.DOTA_UNIT_ORDER_CAST_TARGET
            || o === Enum.UnitOrder.DOTA_UNIT_ORDER_CAST_TARGET_TREE
            || o === Enum.UnitOrder.DOTA_UNIT_ORDER_CAST_NO_TARGET
            || o === Enum.UnitOrder.DOTA_UNIT_ORDER_CAST_TOGGLE) {
            return true;
        }
        return o === Enum.UnitOrder.DOTA_UNIT_ORDER_ATTACK_TARGET
            && !!order.target
            && !ClassifyNpc(order.target);
    }
    AutoFocus.OnGameStart = AutoFocus.OnScriptLoad = () => {
        RefreshLocal();
    };
    AutoFocus.OnGameEnd = () => {
        me = null;
        player = null;
        ResetRuntime();
    };
    AutoFocus.OnPrepareUnitOrders = (order) => {
        if (GameRules.GetGameTime() < ignoreManualCheckUntil)
            return;
        if (!me)
            return;
        if (order.npc !== me && order.npcIndex !== me.GetIndex())
            return;
        if (!IsManualHeroOrder(order))
            return;
        heroOverrideUntil = GameRules.GetGameTime() + HERO_OVERRIDE_PAUSE;
        heroTargetIndex = null;
    };
    AutoFocus.OnUpdate = () => {
        if (!enabled || !Engine.IsInGame() || Input.IsInputCaptured())
            return;
        if (!Engine.OnceAtByKey(UPDATE_INTERVAL, 'autoFocus.tick'))
            return;
        if (!me || !me.IsAlive()) {
            RefreshLocal();
            if (!me || !me.IsAlive())
                return;
        }
        if (!player) {
            player = EntitySystem.GetLocalPlayer();
            if (!player)
                return;
        }
        UpdateFeature(me, player, GameRules.GetGameTime());
    };
    RegisterScript(AutoFocus, 'AutoFocus');
})(autoFocus || (autoFocus = {}));

/******/ })()
;