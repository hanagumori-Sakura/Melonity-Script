/**
 * Auto Unsleep
 * Script by 花曇り hanagumori
 */
/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/*!*****************************!*\
  !*** ./src/auto_unsleep.ts ***!
  \*****************************/

let AutoUnsleep = {};
var autoUnsleep;
(function (autoUnsleep) {
    const PATH = ['Heroes', 'Common Settings', 'Additional functions', 'AutoUnsleep'];
    const UPDATE_INTERVAL = 0.08;
    const ORDER_GAP = 0.40;
    const DEFAULT_RADIUS = 1600;
    const MOD_BANE_NIGHTMARE = 'modifier_bane_nightmare';
    const IN_RANGE_BIAS = 1e12;
    // Runtime Melonity: Enum.modifierState; .d.ts: Enum.ModifierState
    const ModState = (Enum['modifierState']
        ?? Enum['ModifierState']
        ?? {
            MODIFIER_STATE_DISARMED: 1,
            MODIFIER_STATE_NIGHTMARED: 11,
        });
    function applyNameLocales(opt, map) {
        for (const [locale, text] of Object.entries(map)) {
            if (text)
                opt.SetNameLocale(locale, text);
        }
        return opt;
    }
    function applyToggleBlockLocales(opt, map) {
        for (const [locale, names] of Object.entries(map)) {
            if (names)
                opt.SetToggleBlockLocale(locale, names);
        }
        return opt;
    }
    let enabled = applyNameLocales(Menu.AddToggle(PATH, 'AutoUnsleep', true)
        .MergeWithNext()
        .OnChange(s => {
        enabled = s.newValue;
        if (!enabled)
            ResetRuntime();
    }), { en: 'AutoUnsleep', ru: 'AutoUnsleep' }).GetValue();
    let wantSelf = true;
    let wantAllies = true;
    let wantEnemies = true;
    applyToggleBlockLocales(Menu.AddToggleBlock(PATH, ['Self', 'Allies', 'Enemies (Bane save)'], [true, true, true], true)
        .MergeWithNext()
        .OnChange(s => {
        wantSelf = !!s.newValue[0];
        wantAllies = !!s.newValue[1];
        wantEnemies = !!s.newValue[2];
    }, true), {
        en: ['Self', 'Allies', 'Enemies (Bane save)'],
        ru: ['Себя', 'Союзников', 'Врагов (сейв от Bane)'],
    });
    let searchRadius = applyNameLocales(Menu.AddSlider(PATH, 'Search Radius', 600, 3000, DEFAULT_RADIUS, 50)
        .OnChange(s => { searchRadius = s.newValue; }), { en: 'Search Radius', ru: 'Радиус поиска' }).GetValue();
    let me = null;
    let player = null;
    const wakeIssuedAt = new Map();
    function ResetRuntime() {
        wakeIssuedAt.clear();
    }
    function RefreshLocal() {
        me = EntitySystem.GetLocalHero();
        player = EntitySystem.GetLocalPlayer();
    }
    function AbilityCaster(ability) {
        if (!ability)
            return null;
        const owner = ability.GetOwner();
        return owner && owner.IsNPC() ? owner : null;
    }
    function ModCaster(mod) {
        return AbilityCaster(mod.GetAbility());
    }
    function IsNightmared(npc) {
        return npc.HasState(ModState.MODIFIER_STATE_NIGHTMARED);
    }
    function IsEnemyBaneNightmare(npc, localHero) {
        const mod = npc.GetModifier(MOD_BANE_NIGHTMARE);
        if (!mod)
            return false;
        const caster = ModCaster(mod);
        if (caster && caster.IsAlive()) {
            return !caster.IsSameTeam(localHero);
        }
        return mod.GetTeam() !== localHero.GetTeamNum();
    }
    function IsValidAttacker(npc, target, localHero, localPlayer) {
        if (npc === localHero || npc === target)
            return false;
        if (!npc.IsControllableByPlayer(localPlayer))
            return false;
        if (!npc.IsAlive())
            return false;
        if (npc.IsCourier())
            return false;
        if (npc.IsHero() && !npc.IsIllusion())
            return false;
        if (IsNightmared(npc))
            return false;
        if (npc.HasState(ModState.MODIFIER_STATE_DISARMED))
            return false;
        return true;
    }
    function AttackerScore(npc, target) {
        const distSqr = npc.GetAbsOrigin().Distance2DSqr(target.GetAbsOrigin());
        const range = npc.GetAttackRangeWithBonus()
            + npc.GetHullRadius()
            + target.GetHullRadius();
        if (distSqr <= range * range) {
            return distSqr - IN_RANGE_BIAS;
        }
        return distSqr;
    }
    function PickAttacker(target, localHero, localPlayer, radius) {
        const origin = localHero.GetAbsOrigin();
        const radiusSqr = radius * radius;
        const units = EntitySystem.GetNPCsList();
        let best = null;
        let bestScore = Number.POSITIVE_INFINITY;
        for (let i = 0; i < units.length; i++) {
            const npc = units[i];
            if (!IsValidAttacker(npc, target, localHero, localPlayer))
                continue;
            if (npc.GetAbsOrigin().Distance2DSqr(origin) > radiusSqr)
                continue;
            const score = AttackerScore(npc, target);
            if (score < bestScore) {
                bestScore = score;
                best = npc;
            }
        }
        return best;
    }
    function PickTarget(localHero, radius, selfOn, alliesOn, enemiesOn) {
        if (selfOn && IsNightmared(localHero)) {
            return localHero;
        }
        if (!alliesOn && !enemiesOn) {
            return null;
        }
        const heroes = EntitySystem.GetHeroesList();
        let best = null;
        let bestDist = Number.POSITIVE_INFINITY;
        for (let i = 0; i < heroes.length; i++) {
            const hero = heroes[i];
            if (hero === localHero)
                continue;
            if (!hero.IsAlive())
                continue;
            if (hero.IsIllusion())
                continue;
            if (!IsNightmared(hero))
                continue;
            const dist = localHero.GetDistance2DToEntity(hero);
            if (dist > radius)
                continue;
            let ok = false;
            if (hero.IsSameTeam(localHero)) {
                ok = alliesOn;
            }
            else if (enemiesOn) {
                ok = IsEnemyBaneNightmare(hero, localHero);
            }
            if (ok && dist < bestDist) {
                bestDist = dist;
                best = hero;
            }
        }
        return best;
    }
    function UpdateFeature(localHero, localPlayer, now) {
        if (!wantSelf && !wantAllies && !wantEnemies)
            return;
        if (!IsNightmared(localHero)) {
            wakeIssuedAt.delete(localHero.GetIndex());
        }
        const radius = searchRadius;
        const target = PickTarget(localHero, radius, wantSelf, wantAllies, wantEnemies);
        if (!target)
            return;
        const targetIndex = target.GetIndex();
        const lastIssued = wakeIssuedAt.get(targetIndex);
        if (lastIssued !== undefined && now - lastIssued < ORDER_GAP) {
            return;
        }
        const attacker = PickAttacker(target, localHero, localPlayer, radius);
        if (!attacker)
            return;
        localPlayer.AttackTarget(attacker, target, false);
        wakeIssuedAt.set(targetIndex, now);
    }
    AutoUnsleep.OnGameStart = AutoUnsleep.OnScriptLoad = () => {
        RefreshLocal();
    };
    AutoUnsleep.OnGameEnd = () => {
        me = null;
        player = null;
        ResetRuntime();
    };
    AutoUnsleep.OnUpdate = () => {
        if (!enabled)
            return;
        if (!Engine.IsInGame())
            return;
        if (Input.IsInputCaptured())
            return;
        if (!Engine.OnceAtByKey(UPDATE_INTERVAL, 'autoUnsleep.tick'))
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
    RegisterScript(AutoUnsleep, 'AutoUnsleep');
})(autoUnsleep || (autoUnsleep = {}));

/******/ })()
;