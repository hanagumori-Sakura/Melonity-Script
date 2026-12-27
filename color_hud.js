/******/ (() => { // webpackBootstrap
/*
 * ~ Color Hud
 * ~ Live Panorama color changer for Dota 2 HUD, shop, scoreboard, icons and mouse
 * ~ author: Hanagumori
 */
const colorHudScript = {};
var color_hud;
(function (color_hud) {
    const TAG = '[Color Hud]';
    const PATH = ['General', 'ColorHud'];
    const CONVAR_MOUSE_CLICKS = 'cl_show_mouseclick_effects';
    const CONVAR_SIMPLE_BOX = 'dota_draw_simple_selection_box';
    const ZONE_HUD = 0;
    const ZONE_SHOP = 1;
    const ZONE_TAB = 2;
    const ZONE_TOPBAR = 3;
    const ZONE_EXTRA = 4;
    const ZONE_BOSS = 5;
    const ZONE_BARS = 6;
    const ZONE_FILTER = 7;
    const PRESETS = [
        null,
        { accent: 'ff597e', bg: '140b10', text: 'ffe8ef', hp: 'e8486c', mp: '8d82eb', xp: 'ff8fa8', hue: 0, sat: 100, bri: 100 },
        { accent: 'f69bb9', bg: '140e13', text: 'fff2f6', hp: '8ed1b8', mp: 'a9a4ea', xp: 'ffc4d8', hue: -8, sat: 88, bri: 106 },
        { accent: 'e04055', bg: '140a0d', text: 'ffe8ec', hp: 'e04055', mp: '7c8df0', xp: 'ff7d8e', hue: 12, sat: 115, bri: 96 },
        { accent: '5ac8fa', bg: '0a1118', text: 'e8f6ff', hp: '4ce0b3', mp: '54b8ff', xp: '79f0ff', hue: -150, sat: 105, bri: 104 },
        { accent: '7dd3b0', bg: '0d1512', text: 'ecfdf5', hp: '6cd9a0', mp: '72b7f2', xp: '9decd0', hue: 172, sat: 78, bri: 102 },
        { accent: 'b392f0', bg: '120e1a', text: 'f4eeff', hp: '7fd6b0', mp: 'a78bfa', xp: 'd0baff', hue: -75, sat: 100, bri: 102 },
        { accent: 'e8c068', bg: '11100c', text: 'fff8e6', hp: '78cc9a', mp: '6fa8e8', xp: 'f5d88a', hue: 52, sat: 95, bri: 106 },
    ];
    const LEGACY_IDS = [
        'lower_hud', 'HudChat', 'ChatLinesPanel', 'ChatControls', 'FightRecap',
        'RoshanTimer', 'TormentorTimer', 'TopBarRadiantTeam', 'TopBarDireTeam',
        'TopBarScoreAndClock', 'stats_container', 'inventory_composition_layer_container',
        'ScoreboardContainer', 'TimeOfDayBG', 'StatBranchBGBranchWell', 'QuickBuyRows',
        'StickyItemSlotContainer', 'stash_lower', 'stash_middle', 'stash_upper',
        'ItemBuild', 'GuideBrowser', 'NeutralItemPicker', 'TeamScoreboard',
        'RadiantTeamContainer', 'DireTeamContainer', 'SharedUnitControl', 'ScoreboardFooter',
        'scoreboard', 'ChatInput', 'HUDSkinPortrait', 'HUDSkinAbilityContainerBG',
        'HUDSkinInventoryBG', 'center_bg', 'shop_launcher_bg', 'ShopButton',
    ];
    const DUMP_IDS = [
        'center_bg', 'stats_container_bg', 'inventory_bg', 'shop_launcher_bg', 'stash_bg',
        'QuickBuyRows', 'StickyItemSlotContainer', 'TimeOfDayBG', 'HUDSkinTopBarBG',
        'HUDSkinAbilityContainerBG', 'HUDSkinInventoryBG', 'HUDSkinMinimap', 'HUDSkinPortrait',
        'ChatInput', 'HUDSkinXPBackground', 'lower_hud', 'HudChat', 'ChatLinesPanel',
        'shop', 'ItemCombines', 'ShopItemCombines', 'Combine', 'Combines', 'ItemBuild',
        'DOTAStatBranch', 'StatBranchOuter', 'StatBranchCenter',
    ];
    const state = {
        lastSig: null,
        lastHudHandle: null,
        nextScan: 0,
        nextApply: 0,
        nextLog: 0,
        force: false,
        wantReset: false,
        wantDump: false,
        dumpAt: null,
        clearedLegacy: false,
        installed: false,
        inGame: false,
        particles: [],
        boxActive: null,
        defaultClicksShown: null,
        mouseDown: false,
        startX: null,
        startY: null,
        runSeq: 0,
        syncingMouse: false,
        missingCtxLogged: false,
    };
    const RESET_JS = `(function(){
	var root = $.GetContextPanel();
	while (root && root.GetParent && root.GetParent()) { root = root.GetParent(); }
	if (!root) { return false; }
	function clearProp(p, k) {
		try {
			var css = k.replace(/[A-Z]/g, function(c) { return "-" + c.toLowerCase(); });
			if (p.ClearPropertyFromCode) { p.ClearPropertyFromCode(css); }
			p.style[k] = null;
		} catch (e) {}
	}
	if (root.__hc && root.__hc.reset) {
		try { root.__hc.reset(); } catch (e) {}
	}
	if (root.__hc_touched) {
		var list = root.__hc_touched;
		for (var i = 0; i < list.length; i++) {
			var item = list[i];
			if (item.p && item.p.IsValid && item.p.IsValid()) {
				clearProp(item.p, item.k);
			}
		}
	}
	var legacy = ${JSON.stringify(LEGACY_IDS)};
	var props = ["background-color", "border-color", "border-brush", "box-shadow", "wash-color", "hue-rotation", "saturation", "brightness", "text-shadow"];
	for (var j = 0; j < legacy.length; j++) {
		var p = root.FindChildTraverse(legacy[j]);
		if (p && p.IsValid && p.IsValid()) {
			for (var k = 0; k < props.length; k++) { clearProp(p, props[k]); }
		}
	}
	var forceClear = ["FightRecap", "lower_hud", "HudChat", "ChatLinesPanel"];
	for (var c = 0; c < forceClear.length; c++) {
		var fc = root.FindChildTraverse(forceClear[c]);
		if (fc && fc.IsValid && fc.IsValid()) {
			try { fc.style.backgroundColor = "#00000000"; } catch (e) {}
			try { fc.style.borderColor = "#00000000"; } catch (e) {}
		}
	}
	root.__hc = null;
	root.__hc_touched = [];
	root.__hc_map = {};
	return true;
})();`;
    const INSTALL_JS = `(function(){
	var root = $.GetContextPanel();
	while (root && root.GetParent && root.GetParent()) { root = root.GetParent(); }
	if (!root) { return false; }
	if (root.__hc && root.__hc.ver === 14) { return true; }
	function isValid(p) { return !!(p && p.IsValid && p.IsValid()); }
	function clearProp(p, k) {
		if (!isValid(p)) { return; }
		try {
			var css = k.replace(/[A-Z]/g, function(c) { return "-" + c.toLowerCase(); });
			if (p.ClearPropertyFromCode) { p.ClearPropertyFromCode(css); }
			p.style[k] = null;
		} catch (e) {}
	}
	var cache = {};
	var secs = {
		main: { gen: 0, list: [] },
		ab: { gen: 0, list: [] },
		aghs: { gen: 0, list: [] },
		shopItems: { gen: 0, list: [] },
		qb: { gen: 0, list: [] },
		comb: { gen: 0, list: [] },
		branch: { gen: 0, list: [] },
	};
	var cfg = null;
	var st = {
		abSig: "",
		aghsSig: "",
		shopOpen: false,
		shopDirty: true,
		shopGold: "",
		shopTabSig: "",
		shopItemsCache: null,
		shopSlotCache: null,
		shopOvCache: null,
		lastShopBorder: "",
		lastShopBorderSolid: "",
		qbSig: "",
		qbCache: null,
		combSig: "",
		branchSig: "",
		branchNext: 0,
		pinT: 0,
		topRadBars: null,
		topDirBars: null,
		topRadBg: null,
		topDirBg: null,
		hpLeft: null,
		hpRight: null,
		mpLeft: null,
		mpRight: null,
		courierIcons: null,
		courierBtns: null,
	};
	function get(key, fn) {
		var p = cache[key];
		if (isValid(p)) { return p; }
		p = fn();
		cache[key] = isValid(p) ? p : null;
		return cache[key];
	}
	function getRoot(id) {
		return get("r:" + id, function() { return root.FindChildTraverse(id); });
	}
	function getUnder(pKey, parent, id) {
		if (!isValid(parent)) { return null; }
		return get(pKey + ":" + id, function() { return parent.FindChildTraverse(id); });
	}
	function put(secName, p, prop, val) {
		if (!isValid(p)) { return 0; }
		var sec = secs[secName];
		var meta = null;
		try {
			meta = p.__hc_s;
			if (!meta) {
				meta = {};
				p.__hc_s = meta;
			}
		} catch (e) { meta = null; }
		var e = meta ? meta[prop] : null;
		if (e) {
			if (e.sec !== secName) {
				e.sec = secName;
				e.gen = sec.gen;
				sec.list.push(e);
			} else {
				e.gen = sec.gen;
			}
			if (e.v === val) { return 0; }
			try { p.style[prop] = val; e.v = val; return 1; } catch (err) { return 0; }
		}
		try {
			p.style[prop] = val;
			if (meta) {
				var ne = { p: p, k: prop, v: val, sec: secName, gen: sec.gen };
				meta[prop] = ne;
				sec.list.push(ne);
			}
			return 1;
		} catch (err) {
			return 0;
		}
	}
	function sweep(secName) {
		var sec = secs[secName];
		var list = sec.list;
		var gen = sec.gen;
		var w = 0;
		for (var i = 0; i < list.length; i++) {
			var e = list[i];
			if (e.sec !== secName) { continue; }
			if (!isValid(e.p)) { continue; }
			if (e.gen !== gen) {
				clearProp(e.p, e.k);
				var meta = e.p.__hc_s;
				if (meta && meta[e.k] === e) { delete meta[e.k]; }
				continue;
			}
			list[w++] = e;
		}
		list.length = w;
	}
	function clearSec(secName) {
		var sec = secs[secName];
		sec.gen++;
		sweep(secName);
	}
	function tint(secName, p, color, bri) {
		if (!isValid(p) || !color) { return; }
		put(secName, p, "saturation", "0");
		put(secName, p, "washColor", color);
		if (bri) { put(secName, p, "brightness", bri); }
	}
	function applyFilterList(secName, ids, c) {
		var hd = c.hue + "deg";
		for (var i = 0; i < ids.length; i++) {
			var fp = getRoot(ids[i]);
			if (fp) {
				put(secName, fp, "hue-rotation", hd);
				put(secName, fp, "saturation", c.sat);
				put(secName, fp, "brightness", c.bri);
			}
		}
	}
	function getHudHost() { return get("hudHost", function() { return root.FindChildTraverse("HUDElements"); }); }
	function getLower() {
		var hh = getHudHost();
		return hh ? getUnder("hh", hh, "lower_hud") : getRoot("lower_hud");
	}
	function getCenter() { return getUnder("lo", getLower(), "center_block"); }
	function getAbilities() { return getUnder("ct", getCenter(), "abilities"); }
	function getShop() { return getRoot("shop"); }
	function getSlb() { return getUnder("lo", getLower(), "shop_launcher_block"); }
	function getScoreboard() { return getRoot("scoreboard"); }
	function getTopbar() { return getRoot("topbar"); }
	function getQb() { return getRoot("QuickBuyRows"); }
	function getAghs() { return getUnder("ct", getCenter(), "AghsStatusContainer"); }
	function isShopOpen(shop) {
		if (isValid(shop) && shop.BHasClass && shop.BHasClass("ShopOpen")) { return true; }
		var stash = getRoot("stash");
		if (isValid(stash) && stash.BHasClass && stash.BHasClass("ShopOpen")) { return true; }
		var hh = getHudHost();
		if (isValid(hh) && hh.BHasClass && hh.BHasClass("ShopOpen")) { return true; }
		var hud = getRoot("Hud") || getRoot("DotaHud");
		if (isValid(hud) && hud.BHasClass && hud.BHasClass("ShopOpen")) { return true; }
		if (root.BHasClass && root.BHasClass("ShopOpen")) { return true; }
		return false;
	}
	function validArray(arr) {
		if (!arr || !arr.length) { return false; }
		for (var i = 0; i < arr.length; i++) {
			if (!isValid(arr[i])) { return false; }
		}
		return true;
	}
	function getClassCache(key, host, cls) {
		var arr = st[key];
		if (arr && validArray(arr)) { return arr; }
		if (!isValid(host) || !host.FindChildrenWithClassTraverse) { st[key] = null; return []; }
		arr = host.FindChildrenWithClassTraverse(cls);
		st[key] = arr;
		return arr;
	}
	function getNestedBars(key, topId) {
		var arr = st[key];
		if (arr && validArray(arr)) { return arr; }
		var host = getRoot(topId);
		if (!isValid(host) || !host.FindChildrenWithClassTraverse) { st[key] = null; return []; }
		var mids = host.FindChildrenWithClassTraverse("TopBarHealthBar");
		var out = [];
		for (var i = 0; i < mids.length; i++) {
			var leaves = mids[i].FindChildrenWithClassTraverse("ProgressBarLeft");
			for (var j = 0; j < leaves.length; j++) { out.push(leaves[j]); }
		}
		st[key] = out;
		return out;
	}
	function buildShopItemCache(shop) {
		var items = [];
		function walk(node, d) {
			if (!isValid(node) || d > 14) { return; }
			if (node.paneltype === "DOTAShopItem") {
				var ov = node.FindChildTraverse("CanPurchaseOverlay") || node.FindChildTraverse("Border") || node.FindChildTraverse("CanPurchase");
				items.push({ item: node, ov: isValid(ov) ? ov : null });
				return;
			}
			var cnt = node.GetChildCount ? node.GetChildCount() : 0;
			for (var k = 0; k < cnt; k++) { walk(node.GetChild(k), d + 1); }
		}
		walk(shop, 0);
		var slots = [];
		var slotClasses = ["ShopItemSlot", "ShopTab", "TabButton"];
		if (shop.FindChildrenWithClassTraverse) {
			for (var si = 0; si < slotClasses.length; si++) {
				var found = shop.FindChildrenWithClassTraverse(slotClasses[si]);
				for (var fi = 0; fi < found.length; fi++) { slots.push(found[fi]); }
			}
		}
		var ovs = shop.FindChildrenWithClassTraverse ? shop.FindChildrenWithClassTraverse("CanPurchaseOverlay") : [];
		st.shopItemsCache = items;
		st.shopSlotCache = slots;
		st.shopOvCache = ovs;
	}
	function checkShopCacheValid() {
		var items = st.shopItemsCache;
		if (!items || !items.length) { return false; }
		var mid = items.length >> 1;
		if (!isValid(items[0].item) || !isValid(items[mid].item) || !isValid(items[items.length - 1].item)) { return false; }
		var slots = st.shopSlotCache;
		if (slots && slots.length && (!isValid(slots[0]) || !isValid(slots[slots.length - 1]))) { return false; }
		var ovs = st.shopOvCache;
		if (ovs && ovs.length && (!isValid(ovs[0]) || !isValid(ovs[ovs.length - 1]))) { return false; }
		return true;
	}
	function getShopTabSig(shop) {
		var ids = ["GridMainShop", "GridBasicItems", "GridUpgrades", "GridNeutrals", "GridTeamItems", "GridCommonItems", "PinnedItems", "ItemBuild", "GuideBrowser"];
		var sig = "";
		for (var i = 0; i < ids.length; i++) {
			var p = getUnder("sh", shop, ids[i]);
			sig += (p && p.GetChildCount ? p.GetChildCount() : 0) + (p && p.visible ? "v" : "") + ":";
		}
		if (shop.BHasClass) {
			sig += (shop.BHasClass("ShowNeutralItems") ? "n" : "") + (shop.BHasClass("ShowTeamItems") ? "t" : "") + (shop.BHasClass("ShowSearchResults") ? "s" : "");
		}
		var search = getUnder("sh", shop, "SearchBox");
		sig += ":" + ((search && search.text) ? search.text : "");
		return sig;
	}
	function runShopItems(forceRebuild) {
		if (!cfg || !cfg.zShop) { clearSec("shopItems"); return; }
		var shop = getShop();
		if (!isValid(shop)) { return; }
		var tabSig = getShopTabSig(shop);
		if (forceRebuild || !checkShopCacheValid() || tabSig !== st.shopTabSig) {
			st.shopTabSig = tabSig;
			buildShopItemCache(shop);
		}
		secs.shopItems.gen++;
		var sb = cfg.shopBorder;
		var sbs = cfg.shopBorderSolid;
		var slots = st.shopSlotCache;
		for (var si = 0; si < slots.length; si++) {
			var sp = slots[si];
			if (isValid(sp)) {
				put("shopItems", sp, "borderBrush", sb);
				put("shopItems", sp, "borderColor", sb);
			}
		}
		var ovs = st.shopOvCache;
		for (var oi = 0; oi < ovs.length; oi++) {
			if (isValid(ovs[oi])) { tint("shopItems", ovs[oi], sbs, "1.45"); }
		}
		var items = st.shopItemsCache;
		for (var ii = 0; ii < items.length; ii++) {
			var row = items[ii];
			var it = row.item;
			if (!isValid(it)) { continue; }
			if (row.ov && isValid(row.ov)) { tint("shopItems", row.ov, sbs, "1.45"); }
			if (it.BHasClass && it.BHasClass("CanPurchase")) {
				put("shopItems", it, "borderBrush", sb);
				put("shopItems", it, "borderColor", sb);
			}
		}
		sweep("shopItems");
	}
	function getGoldText() {
		var sbtn = getUnder("slb", getSlb(), "ShopButton");
		var gl = sbtn ? getUnder("sb", sbtn, "GoldLabel") : null;
		return (gl && gl.text !== undefined) ? String(gl.text) : "";
	}
	function getQbSig(qb) {
		if (!isValid(qb)) { return ""; }
		var cnt = qb.GetChildCount ? qb.GetChildCount() : 0;
		var sig = String(cnt);
		for (var qi = 0; qi < cnt; qi++) {
			var r = qb.GetChild(qi);
			sig += ":" + (r && r.GetChildCount ? r.GetChildCount() : 0);
		}
		return sig;
	}
	function runQb(forceRebuild) {
		if (!cfg || !cfg.zShop) { clearSec("qb"); return; }
		var qb = getQb();
		if (!isValid(qb)) { return; }
		var sig = getQbSig(qb);
		if (forceRebuild || sig !== st.qbSig || !st.qbCache) {
			st.qbSig = sig;
			var arr = [];
			var qCnt = qb.GetChildCount();
			for (var qi = 0; qi < qCnt; qi++) {
				var qRow = qb.GetChild(qi);
				var qKids = qRow.GetChildCount ? qRow.GetChildCount() : 0;
				for (var qj = 0; qj < qKids; qj++) {
					var qp = qRow.GetChild(qj);
					var qo = qp && qp.FindChildTraverse && qp.FindChildTraverse("CanPurchaseOverlay");
					if (isValid(qo)) { arr.push(qo); }
				}
			}
			st.qbCache = arr;
		}
		secs.qb.gen++;
		var sbs = cfg.shopBorderSolid;
		for (var i = 0; i < st.qbCache.length; i++) {
			if (isValid(st.qbCache[i])) { tint("qb", st.qbCache[i], sbs, "1.45"); }
		}
		sweep("qb");
	}
	function getCombHost() {
		var shop = getShop();
		return isValid(shop) ? getUnder("sh", shop, "ItemCombines") : null;
	}
	function walkComb(node, d, fn) {
		if (!isValid(node) || d > 11) { return; }
		fn(node, d);
		var cnt = node.GetChildCount ? node.GetChildCount() : 0;
		for (var i = 0; i < cnt; i++) { walkComb(node.GetChild(i), d + 1, fn); }
	}
	function getCombSig() {
		var host = getCombHost();
		if (!isValid(host)) { return ""; }
		var sig = "";
		walkComb(host, 0, function(p) {
			sig += (p.id || "") + (p.itemname || "") + (p.GetChildCount ? p.GetChildCount() : 0) + ",";
		});
		return sig;
	}
	function runComb() {
		if (!cfg || !cfg.zShop) { clearSec("comb"); return; }
		var host = getCombHost();
		if (!isValid(host)) { return; }
		secs.comb.gen++;
		var sbs = cfg.shopBorderSolid;
		var sb = cfg.shopBorder;
		var conn = null;
		walkComb(host, 0, function(p) {
			var pt = p.paneltype || "";
			var id = p.id || "";
			if (id === "ConnectorsContainer") { conn = p; }
			if (pt === "DOTAShopItem") {
				var ov = p.FindChildTraverse("CanPurchaseOverlay") || p.FindChildTraverse("Border");
				if (ov) { tint("comb", ov, sbs, "1.45"); }
				put("comb", p, "borderBrush", sb);
				put("comb", p, "borderColor", sb);
			}
		});
		if (isValid(conn)) {
			walkComb(conn, 0, function(p, d) {
				if (d === 0) { return; }
				tint("comb", p, sbs, "1.3");
				put("comb", p, "backgroundColor", sbs);
			});
		}
		sweep("comb");
	}
	function getBranchHost() {
		var p = cache["branchHost"];
		if (isValid(p)) { return p; }
		cache["branchHost"] = null;
		var t = Date.now();
		if (t < st.branchNext) { return null; }
		st.branchNext = t + 600;
		var h = root.FindChildTraverse("DOTAStatBranch");
		if (isValid(h)) { cache["branchHost"] = h; return h; }
		return null;
	}
	function getBranchSig() {
		var host = getBranchHost();
		if (!isValid(host)) { return ""; }
		var sig = "";
		walkComb(host, 0, function(p) {
			if (!p.BHasClass) { return; }
			sig += (p.BHasClass("BranchChosen") ? "c" : "") + (p.BHasClass("BranchActive") ? "a" : "") + (p.BHasClass("LeftBranchActive") ? "l" : "") + (p.BHasClass("RightBranchActive") ? "r" : "") + (p.BHasClass("Disabled") ? "d" : "") + (p.BHasClass("active_level") ? "L" : "") + (p.BHasClass("BorderEdge") ? ((p.actuallayoutwidth || 0) > 0 ? "e" : "o") : "") + ",";
		});
		return sig + (host.BHasClass("ShowStatBranchAsTooltip") ? "T" : "");
	}
	function runBranch() {
		if (!cfg || !cfg.zHud) { clearSec("branch"); return; }
		var host = getBranchHost();
		if (!isValid(host)) { return; }
		secs.branch.gen++;
		var acc = cfg.accent;
		walkComb(host, 0, function(p) {
			if (!p.BHasClass) { return; }
			if (p.BHasClass("BranchChosen")) {
				put("branch", p, "borderBrush", acc);
				put("branch", p, "borderColor", acc);
			}
			if (p.BHasClass("LevelBG")) { tint("branch", p, acc, "1.35"); }
			if (p.BHasClass("BorderEdge")) { put("branch", p, "backgroundColor", acc); tint("branch", p, acc, "1.35"); put("branch", p, "boxShadow", "fill " + acc.substring(0, 7) + "66 0px 0px 6px 0px"); }
			if (p.id === "RecommendedUpgradeOverlay") { tint("branch", p, acc, "1.3"); }
			if (p.BHasClass("StatBonusLabel")) { var par = p.GetParent ? p.GetParent() : null; if (!(par && par.BHasClass && par.BHasClass("Disabled"))) { put("branch", p, "color", cfg.text); } }
			if (p.BHasClass("LevelPanel") && p.BHasClass("active_level")) { put("branch", p, "backgroundColor", acc); }
			if (p.BHasClass("BranchPair") && p.BHasClass("BranchActive")) { tint("branch", p, acc, "1.3"); }
		});
		sweep("branch");
	}
	function autoClosePinned() {
		var host = getBranchHost();
		if (!isValid(host)) { st.pinT = 0; return; }
		var pinned = null;
		var anc = host;
		for (var i = 0; i < 10 && anc; i++) {
			if (anc.BHasClass && anc.BHasClass("ShowStatBranch") && !anc.BHasClass("ShowStatBranchAsTooltip")) { pinned = anc; break; }
			anc = anc.GetParent ? anc.GetParent() : null;
		}
		if (!pinned) { st.pinT = 0; return; }
		var active = false;
		walkComb(host, 0, function(p) {
			if (p.BHasClass && p.BHasClass("BranchActive")) { active = true; }
		});
		var now = Date.now();
		if (active) { st.pinT = 0; return; }
		var hov = false;
		try { hov = host.BHasHoverStyle ? host.BHasHoverStyle() : false; } catch (e) { hov = false; }
		if (hov || !st.pinT) { st.pinT = now; return; }
		if (now - st.pinT > 1200) {
			try { pinned.SetHasClass("ShowStatBranch", false); } catch (e2) {}
			st.pinT = 0;
		}
	}
	function getAghsSig() {
		var aghs = getAghs();
		if (!isValid(aghs)) { return ""; }
		return (aghs.BHasClass("HasScepter") ? "1" : "0") + (aghs.BHasClass("HasShard") ? "1" : "0");
	}
	function runAghs() {
		if (!cfg || !cfg.zHud) { clearSec("aghs"); return; }
		var aghs = getAghs();
		if (!isValid(aghs)) { return; }
		secs.aghs.gen++;
		var hs = aghs.BHasClass("HasScepter");
		var hsh = aghs.BHasClass("HasShard");
		var sc = hs ? cfg.scepterOn : cfg.scepter;
		var sh = hsh ? cfg.shardOn : cfg.shard;
		tint("aghs", getUnder("ag", aghs, "AghsStatusScepter"), sc, hs ? "1.6" : "3.6");
		tint("aghs", getUnder("ag", aghs, "AghsStatusScepterScene"), sc);
		tint("aghs", getUnder("ag", aghs, "AghsStatusShard"), sh, hsh ? "1.6" : "3.6");
		tint("aghs", getUnder("ag", aghs, "AghsStatusShardScene"), sh);
		if (cfg.zFilter) {
			put("aghs", aghs, "hue-rotation", cfg.hue + "deg");
			put("aghs", aghs, "saturation", cfg.sat);
			put("aghs", aghs, "brightness", cfg.bri);
		}
		sweep("aghs");
	}
	function getAbSig() {
		var abilities = getAbilities();
		if (!isValid(abilities)) { return ""; }
		var cnt = abilities.GetChildCount();
		var sig = String(cnt);
		for (var i = 0; i < cnt; i++) {
			var ab = abilities.GetChild(i);
			sig += ab.BHasClass("could_level_up") ? "1" : "0";
			var lv = ab.FindChildTraverse("AbilityLevelContainer");
			if (lv) {
				var pcnt = lv.GetChildCount();
				for (var pi = 0; pi < pcnt; pi++) {
					var pip = lv.GetChild(pi);
					sig += pip.BHasClass("active_level") ? "a" : (pip.BHasClass("next_level") ? "n" : ".");
				}
			}
			sig += "|";
		}
		return sig;
	}
	function runAbilities() {
		if (!cfg || !cfg.zHud) { clearSec("ab"); return; }
		var abilities = getAbilities();
		if (!isValid(abilities)) { return; }
		secs.ab.gen++;
		var acc = cfg.accent;
		var hb = cfg.hudBorder;
		var abCol = cfg.abilityBorder;
		var hg = cfg.hudGlow;
		var hd = cfg.hue + "deg";
		var cnt = abilities.GetChildCount();
		var fIds = ["LevelUpTab", "LearnModeButton", "ActiveAbilityBorder", "AbilityLevelContainer"];
		for (var ai = 0; ai < cnt; ai++) {
			var ab = abilities.GetChild(ai);
			tint("ab", ab.FindChildTraverse("LevelUpButton"), acc);
			tint("ab", ab.FindChildTraverse("LevelUpIcon"), acc);
			tint("ab", ab.FindChildTraverse("LevelUpLight"), acc);
			var aab = ab.FindChildTraverse("ActiveAbilityBorder");
			put("ab", aab, "borderBrush", abCol);
			put("ab", aab, "borderColor", abCol);
			var acb = ab.FindChildTraverse("AbilityChargesBorder");
			put("ab", acb, "borderBrush", abCol);
			put("ab", acb, "boxShadow", "fill " + abCol.substring(0, 7) + "66 0px 0px 6px 0px");
			tint("ab", ab.FindChildTraverse("AbilityBevel"), abCol);
			var lv = ab.FindChildTraverse("AbilityLevelContainer");
			if (lv) {
				var clu = ab.BHasClass("could_level_up");
				var pcnt = lv.GetChildCount();
				for (var pi = 0; pi < pcnt; pi++) {
					var pip = lv.GetChild(pi);
					if (pip.BHasClass("LevelPanel") && pip.BHasClass("active_level")) {
						put("ab", pip, "backgroundColor", acc);
					}
					if (pip.BHasClass("next_level") && clu) {
						put("ab", pip, "borderBrush", hb);
						put("ab", pip, "boxShadow", hg);
					}
				}
			}
			if (cfg.zFilter) {
				for (var fj = 0; fj < fIds.length; fj++) {
					var fp = ab.FindChildTraverse(fIds[fj]);
					if (fp) {
						put("ab", fp, "hue-rotation", hd);
						put("ab", fp, "saturation", cfg.sat);
						put("ab", fp, "brightness", cfg.bri);
					}
				}
			}
		}
		sweep("ab");
	}
	function runMain() {
		var c = cfg;
		secs.main.gen++;
		var center = getCenter();
		if (c.zHud) {
			if (center) {
				tint("main", getUnder("ct", center, "InnateIcon"), c.innate, "1.45");
				tint("main", getUnder("ct", center, "StatBranchBGBranchWell"), c.accent, "1.6");
				tint("main", getUnder("ct", center, "StatBranchGraphics"), c.accent, "1.4");
				var lsf = getUnder("ct", center, "level_stats_frame");
				if (lsf) {
					tint("main", getUnder("lsf", lsf, "LevelUpButton"), c.accent);
					tint("main", getUnder("lsf", lsf, "LevelUpIcon"), c.accent);
					tint("main", getUnder("lsf", lsf, "LevelUpGlow"), c.accent);
				}
			}
			var hB = ["minimap_block", "minimap_container", "PortraitContainer", "center_bg"];
			for (var hi = 0; hi < hB.length; hi++) {
				var hp = getRoot(hB[hi]);
				put("main", hp, "borderBrush", c.hudBorder);
				put("main", hp, "borderColor", c.hudBorder);
			}
			var mm = getRoot("minimap_block");
			put("main", mm, "boxShadow", c.hudGlow);
			put("main", mm, "borderBrush", c.border);
			put("main", getRoot("center_bg"), "borderTopColor", c.border);
		}
		if (c.zShop) {
			var shop = getShop();
			if (shop) {
				var shopBgs = ["Main", "GridMainShop", "GridTeamItems", "GridCommonItems", "ShopHeader"];
				for (var sbi = 0; sbi < shopBgs.length; sbi++) {
					put("main", getUnder("sh", shop, shopBgs[sbi]), "backgroundColor", c.shopBg);
				}
				var shopBorderIds = ["Main", "ShopHeader", "GridMainShop", "GridMainShopContents", "GridBasicItems", "GridUpgrades", "GridNeutrals", "PinnedItems", "CommonItems", "QuickBuyRows", "ShopTabs", "SearchBox", "SearchContainer"];
				for (var sri = 0; sri < shopBorderIds.length; sri++) {
					var srp = getUnder("sh", shop, shopBorderIds[sri]);
					put("main", srp, "borderBrush", c.shopBorder);
					put("main", srp, "borderColor", c.shopBorder);
				}
				put("main", getUnder("sh", shop, "Main"), "boxShadow", c.shopGlow);
				var shopLines = ["Main", "PinnedItems", "ShopTabs", "ShopHeader"];
				for (var sli = 0; sli < shopLines.length; sli++) {
					var slp = getUnder("sh", shop, shopLines[sli]);
					put("main", slp, "borderTopColor", c.shopBorder);
					put("main", slp, "borderBottomColor", c.shopBorder);
					put("main", slp, "borderLeftColor", c.shopBorder);
					put("main", slp, "borderRightColor", c.shopBorder);
				}
			}
			var slb = getSlb();
			var sbtn = slb ? getUnder("slb", slb, "ShopButton") : null;
			if (sbtn) {
				put("main", sbtn, "backgroundColor", c.shopBg);
				put("main", sbtn, "backgroundImgOpacity", "0.28");
				tint("main", getUnder("sb", sbtn, "GoldIcon"), c.gold, "1.35");
				put("main", getUnder("sb", sbtn, "GoldLabel"), "color", c.gold);
			}
			if (slb) {
				var sbo = getUnder("slb", slb, "ShopButtonBuybackOverlay");
				tint("main", sbo, c.gold, "1.35");
				tint("main", getUnder("slb", slb, "shop_launcher_bg"), c.shopBg);
				put("main", sbo, "borderBrush", c.shopBorder);
				var qbo = getUnder("slb", slb, "QuickBuyRowsBuybackOverlay");
				put("main", qbo, "borderBrush", c.border);
				clearProp(qbo, "boxShadow");
			}
			var stash = getRoot("stash_bg");
			put("main", stash, "backgroundColor", c.shopBg);
			put("main", stash, "borderBrush", c.shopBorder);
			put("main", stash, "borderColor", c.shopBorder);
			put("main", getRoot("StickySlot"), "borderBrush", c.shopBorder);
			put("main", getRoot("BuybackHeader"), "color", c.gold);
			put("main", getRoot("BuybackDelta"), "washColor", c.gold);
		}
		if (c.zTab) {
			var sb = getScoreboard();
			if (sb) {
				var tabIds = ["Background", "RadiantHeader", "DireHeader"];
				for (var ti = 0; ti < tabIds.length; ti++) {
					var tp = getUnder("tab", sb, tabIds[ti]);
					put("main", tp, "backgroundColor", c.tabBg);
					put("main", tp, "borderBrush", c.tabBorder);
					put("main", tp, "borderColor", c.tabBorder);
				}
				put("main", getUnder("tab", sb, "Background"), "boxShadow", c.tabGlow);
			}
		}
		if (c.zTopbar) {
			var topText = ["GameTime", "TopBarRadiantScore", "TopBarDireScore", "TimeUntil"];
			for (var tti = 0; tti < topText.length; tti++) {
				put("main", getRoot(topText[tti]), "color", c.topText);
			}
			var tb = getTopbar();
			if (tb) {
				tint("main", getUnder("tb", tb, "DayTime"), c.tod);
				tint("main", getUnder("tb", tb, "DayGlow"), c.tod);
				tint("main", getUnder("tb", tb, "NightTime"), c.tod);
				tint("main", getUnder("tb", tb, "NightGlow"), c.tod);
			}
			var rBars = getNestedBars("topRadBars", "TopBarRadiantTeam");
			for (var rbi = 0; rbi < rBars.length; rbi++) { put("main", rBars[rbi], "backgroundColor", c.hpMid); }
			var dBars = getNestedBars("topDirBars", "TopBarDireTeam");
			for (var dbi = 0; dbi < dBars.length; dbi++) { put("main", dBars[dbi], "backgroundColor", c.hpDark); }
		}
		if (c.zExtra) {
			var slb2 = getSlb();
			if (slb2) {
				var cIcons = getClassCache("courierIcons", slb2, "CourierButtonIcon");
				for (var ci = 0; ci < cIcons.length; ci++) { tint("main", cIcons[ci], c.glyph, "1.4"); }
				var cBtns = getClassCache("courierBtns", slb2, "CourierButton");
				for (var cb = 0; cb < cBtns.length; cb++) { put("main", cBtns[cb], "borderBrush", c.border); }
			}
			var gIds = ["GlyphScanContainer", "glyph", "radar"];
			for (var gi = 0; gi < gIds.length; gi++) { tint("main", getRoot(gIds[gi]), c.glyph); }
		}
		if (c.zBoss) {
			tint("main", getRoot("RoshanTimerContainer"), c.accent, "1.4");
			tint("main", getRoot("TormentorTimerContainer"), c.accent, "1.4");
		}
		if (c.zBars) {
			var hpHost = getRoot("HealthProgress");
			var hpL = getClassCache("hpLeft", hpHost, "ProgressBarLeft");
			for (var hli = 0; hli < hpL.length; hli++) { put("main", hpL[hli], "backgroundColor", c.hpGrad); }
			var hpR = getClassCache("hpRight", hpHost, "ProgressBarRight");
			for (var hri = 0; hri < hpR.length; hri++) { put("main", hpR[hri], "backgroundColor", c.track); }
			put("main", getRoot("HealthBurner"), "washColor", c.hpMid);
			put("main", getRoot("HealthRegenLabel"), "color", c.hpRegen);
			var mpHost = getRoot("ManaProgress");
			var mpL = getClassCache("mpLeft", mpHost, "ProgressBarLeft");
			for (var mli = 0; mli < mpL.length; mli++) { put("main", mpL[mli], "backgroundColor", c.mpGrad); }
			var mpR = getClassCache("mpRight", mpHost, "ProgressBarRight");
			for (var mri = 0; mri < mpR.length; mri++) { put("main", mpR[mri], "backgroundColor", c.track); }
			put("main", getRoot("ManaBurner"), "washColor", c.mpMid);
			put("main", getRoot("ManaRegenLabel"), "color", c.mpRegen);
			var xpHost = getRoot("xp");
			if (xpHost) {
				tint("main", getUnder("xp", xpHost, "CircularXPProgress"), c.xp);
				tint("main", getUnder("xp", xpHost, "CircularXPProgressBlur"), c.xp);
				var lvl = getUnder("xp", xpHost, "LevelLabel");
				if (lvl) {
					put("main", lvl, "color", c.level);
					put("main", lvl, "textShadow", c.levelShadow);
				}
			}
			var barLabels = ["HealthLabel", "MaxHealthLabel", "ManaLabel", "MaxManaLabel", "LevelUpLabel"];
			for (var bli = 0; bli < barLabels.length; bli++) {
				put("main", getRoot(barLabels[bli]), "color", c.text);
			}
		}
		if (c.zFilter) {
			var fTargets = [];
			if (c.zHud) {
				fTargets = fTargets.concat(["HUDSkinAbilityContainerBG", "HUDSkinInventoryBG", "HUDSkinMinimap", "HUDSkinPortrait", "HUDSkinStatBranchBG", "right_flare", "left_flare", "LevelUpButton", "LearnModeButton", "StatBranchBG"]);
			}
			if (c.zTopbar) {
				fTargets = fTargets.concat(["HUDSkinTopBarBG", "TimeOfDayBG", "TimeOfDayLeftFlare", "TimeOfDayRightFlare"]);
				var rBg = getClassCache("topRadBg", getRoot("TopBarRadiantTeam"), "TopBarBackground");
				var dBg = getClassCache("topDirBg", getRoot("TopBarDireTeam"), "TopBarBackground");
				var hd = c.hue + "deg";
				for (var ri = 0; ri < rBg.length; ri++) {
					put("main", rBg[ri], "hue-rotation", hd);
					put("main", rBg[ri], "saturation", c.sat);
					put("main", rBg[ri], "brightness", c.bri);
				}
				for (var di = 0; di < dBg.length; di++) {
					put("main", dBg[di], "hue-rotation", hd);
					put("main", dBg[di], "saturation", c.sat);
					put("main", dBg[di], "brightness", c.bri);
				}
			}
			if (c.zShop) {
				fTargets = fTargets.concat(["shop_launcher_bg", "ShopButton", "stash_bg", "stash_upper", "stash_lower", "grab_all_button", "QuickBuyRowsBuybackOverlay", "ShopButtonBuybackOverlay", "StickySlot", "ShopTabs"]);
			}
			if (c.zExtra) {
				fTargets = fTargets.concat(["glyph", "radar"]);
			}
			applyFilterList("main", fTargets, c);
		}
		sweep("main");
	}
	function apply(newCfg) {
		cfg = newCfg;
		runMain();
		st.abSig = getAbSig();
		runAbilities();
		st.aghsSig = getAghsSig();
		runAghs();
		st.shopGold = getGoldText();
		runQb(false);
		st.combSig = getCombSig();
		runComb();
		st.branchSig = getBranchSig();
		runBranch();
		var shop = getShop();
		st.shopOpen = isShopOpen(shop);
		var borderChanged = (cfg.shopBorder !== st.lastShopBorder) || (cfg.shopBorderSolid !== st.lastShopBorderSolid);
		st.lastShopBorder = cfg.shopBorder;
		st.lastShopBorderSolid = cfg.shopBorderSolid;
		if (cfg.zShop && (st.shopOpen || borderChanged || !st.shopItemsCache)) {
			st.shopDirty = false;
			runShopItems(false);
		} else if (!cfg.zShop) {
			clearSec("shopItems");
			st.shopDirty = false;
		} else {
			st.shopDirty = true;
		}
		return true;
	}
	function tick() {
		if (!cfg) { return false; }
		var hh = getHudHost();
		if (!isValid(hh)) { return false; }
		if (cfg.zHud) {
			autoClosePinned();
			var bS = getBranchSig();
			if (bS !== st.branchSig) {
				st.branchSig = bS;
				runBranch();
			}
			var abS = getAbSig();
			if (abS !== st.abSig) {
				st.abSig = abS;
				runAbilities();
			}
			var agS = getAghsSig();
			if (agS !== st.aghsSig) {
				st.aghsSig = agS;
				runAghs();
			}
		}
		if (cfg.zShop) {
			var gold = getGoldText();
			var goldChanged = gold !== st.shopGold;
			if (goldChanged) {
				st.shopGold = gold;
				st.shopDirty = true;
			}
			var qb = getQb();
			var qbS = getQbSig(qb);
			if (qbS !== st.qbSig || goldChanged) {
				runQb(qbS !== st.qbSig);
			}
			var cS = getCombSig();
			if (cS !== st.combSig) {
				st.combSig = cS;
				runComb();
			}
			var shop = getShop();
			var open = isShopOpen(shop);
			if (open) {
				var tabS = getShopTabSig(shop);
				if (st.shopDirty || tabS !== st.shopTabSig || !checkShopCacheValid()) {
					st.shopDirty = false;
					runShopItems(false);
				}
				st.shopOpen = true;
			} else {
				st.shopOpen = false;
			}
		}
		return true;
	}
	function reset() {
		for (var k in secs) {
			clearSec(k);
		}
		cache = {};
		cfg = null;
	}
	root.__hc = { ver: 14, apply: apply, tick: tick, reset: reset };
	return true;
})();`;
    const TICK_JS = `(function(){var r=$.GetContextPanel();while(r&&r.GetParent&&r.GetParent()){r=r.GetParent();}return !!(r&&r.__hc&&r.__hc.ver===14&&r.__hc.tick());})();`;
    const DUMP_JS = `(function(){
	var root = $.GetContextPanel();
	while (root && root.GetParent && root.GetParent()) { root = root.GetParent(); }
	if (!root) { $.Msg("[Color Hud] DUMP: no root"); return; }
	var ids = ${JSON.stringify(DUMP_IDS)};
	var out = [];
	function info(p, path) {
		if (!p) { return; }
		var id = p.id || "";
		var pt = p.paneltype || "";
		var vis = p.visible ? "1" : "0";
		var x = Math.round(p.actuallayoutx || 0);
		var y = Math.round(p.actuallayouty || 0);
		var w = Math.round(p.actuallayoutwidth || 0);
		var h = Math.round(p.actuallayoutheight || 0);
		var cls = "";
		try {
			var cs = ["ShopOpen","CanPurchase","Owned","Available","Highlight","Active","Selected","Missing","InInventory","Hidden","Collapsed","BranchChosen","BranchActive","active_level"];
			var got = [];
			for (var i = 0; i < cs.length; i++) { if (p.BHasClass && p.BHasClass(cs[i])) { got.push(cs[i]); } }
			cls = got.join(",");
		} catch (e) {}
		out.push(path + " id=" + id + " type=" + pt + " v=" + vis + " x=" + x + " y=" + y + " " + w + "x" + h + (cls ? " [" + cls + "]" : ""));
	}
	for (var d = 0; d < ids.length; d++) {
		var p = root.FindChildTraverse(ids[d]);
		if (p) { info(p, "PANEL " + ids[d]); }
	}
	var sb = root.FindChildTraverse("DOTAStatBranch");
	if (sb) {
		function walkSb(pn, pth, dp) {
			if (!pn || dp > 9 || out.length > 180) { return; }
			info(pn, "SB " + pth);
			var n = pn.GetChildCount ? pn.GetChildCount() : 0;
			for (var j = 0; j < n; j++) {
				var c = pn.GetChild(j);
				if (c) { walkSb(c, pth + "/" + (c.id || ("#" + j)), dp + 1); }
			}
		}
		walkSb(sb, "DOTAStatBranch", 0);
	}
	var re = /combin|recipe|tree|line|connect|parent|purchas|border|build/i;
	var shop = root.FindChildTraverse("shop");
	function walkShop(p, path, dp) {
		if (!p || dp > 5 || out.length > 260) { return; }
		var id = p.id || "";
		var pt = p.paneltype || "";
		if (dp <= 1 || re.test(id) || re.test(pt) || (p.BHasClass && (p.BHasClass("CanPurchase") || p.BHasClass("ItemCombines")))) {
			info(p, path);
		}
		if (pt === "DOTAShopItem" && dp > 1) {
			var cnt0 = p.GetChildCount ? p.GetChildCount() : 0;
			for (var c0 = 0; c0 < cnt0 && out.length < 260; c0++) {
				var ch0 = p.GetChild(c0);
				if (ch0) { info(ch0, path + " > " + (ch0.id || ("#" + c0))); }
			}
			return;
		}
		var cnt = p.GetChildCount ? p.GetChildCount() : 0;
		for (var i = 0; i < cnt && out.length < 260; i++) {
			var ch = p.GetChild(i);
			if (ch && ch.visible) {
				walkShop(ch, path + "/" + (ch.id || ("#" + i)), dp + 1);
			}
		}
	}
	if (shop) {
		walkShop(shop, "shop", 0);
	} else {
		out.push("NO #shop");
	}
	var ic = root.FindChildTraverse("ItemCombines") || root.FindChildTraverse("ShopItemCombines");
	if (ic) {
		out.push("--- IC SUBTREE ---");
		function walkIc(p, path, dp) {
			if (!p || dp > 5 || out.length > 320) { return; }
			info(p, path);
			var cnt = p.GetChildCount ? p.GetChildCount() : 0;
			for (var i = 0; i < cnt && out.length < 320; i++) {
				var ch = p.GetChild(i);
				if (ch) { walkIc(ch, path + "/" + (ch.id || ("#" + i)), dp + 1); }
			}
		}
		walkIc(ic, ic.id || "IC", 0);
	}
	var hh = root.FindChildTraverse("HUDElements");
	if (hh) {
		function walkBig(p, path, dp) {
			if (!p || dp > 4 || out.length > 380) { return; }
			var cnt = p.GetChildCount ? p.GetChildCount() : 0;
			for (var i = 0; i < cnt && out.length < 380; i++) {
				var ch = p.GetChild(i);
				if (ch && ch.visible) {
					var label = path + "/" + (ch.id || ("#" + i));
					var w = ch.actuallayoutwidth || 0;
					var h = ch.actuallayoutheight || 0;
					if (w >= 550 && h >= 400 && w < 1900) {
						info(ch, "BIG " + label);
					}
					walkBig(ch, label, dp + 1);
				}
			}
		}
		walkBig(hh, "HUDElements", 0);
	}
	for (var k = 0; k < out.length; k++) { $.Msg("[Color Hud] " + out[k]); }
})();`;
    function nowSec() {
        return Date.now() / 1000;
    }
    function clamp(value, lo, hi) {
        if (value < lo)
            return lo;
        if (value > hi)
            return hi;
        return value;
    }
    function readColor(raw, fallback = [255, 255, 255, 255]) {
        if (!raw)
            return new Color(fallback[0], fallback[1], fallback[2], fallback[3]);
        if (Array.isArray(raw)) {
            return new Color(clamp(Math.round(raw[0] ?? fallback[0]), 0, 255), clamp(Math.round(raw[1] ?? fallback[1]), 0, 255), clamp(Math.round(raw[2] ?? fallback[2]), 0, 255), clamp(Math.round(raw[3] ?? fallback[3]), 0, 255));
        }
        return new Color(clamp(Math.round(raw.r ?? fallback[0]), 0, 255), clamp(Math.round(raw.g ?? fallback[1]), 0, 255), clamp(Math.round(raw.b ?? fallback[2]), 0, 255), clamp(Math.round(raw.a ?? fallback[3]), 0, 255));
    }
    function colorFromHex(hex, a = 255) {
        const r = parseInt(hex.slice(0, 2), 16);
        const g = parseInt(hex.slice(2, 4), 16);
        const b = parseInt(hex.slice(4, 6), 16);
        return new Color(Number.isNaN(r) ? 255 : r, Number.isNaN(g) ? 255 : g, Number.isNaN(b) ? 255 : b, a);
    }
    function hexByte(v) {
        return clamp(Math.floor(v), 0, 255).toString(16).padStart(2, '0');
    }
    function hexRgb(c) {
        return hexByte(c.r) + hexByte(c.g) + hexByte(c.b);
    }
    function hexAlpha(pct) {
        return hexByte(Math.floor(pct * 2.55 + 0.5));
    }
    function shadeHex(hex, factor) {
        const r = parseInt(hex.slice(0, 2), 16);
        const g = parseInt(hex.slice(2, 4), 16);
        const b = parseInt(hex.slice(4, 6), 16);
        const sr = Math.floor((Number.isNaN(r) ? 128 : r) * factor + 0.5);
        const sg = Math.floor((Number.isNaN(g) ? 128 : g) * factor + 0.5);
        const sb = Math.floor((Number.isNaN(b) ? 128 : b) * factor + 0.5);
        return hexByte(sr) + hexByte(sg) + hexByte(sb);
    }
    const ui = {
        enable: Menu.AddToggle(PATH, 'Color Hud', false)
            .SetNoTitle(true)
            .SetGeneral(true)
            .SetTip('Live Panorama recolor for HUD, shop, TAB and chat', 'en')
            .SetTip('Перекраска HUD, лавки, TAB и чата прямо в матче', 'ru')
            .MergeWithNext(),
        preset: Menu.AddComboBox(PATH, 'Preset', ['Custom', 'Noir Rose', 'Sakura Yozakura', 'Crimson Velvet', 'Midnight Cyan', 'Matcha Sage', 'Amethyst', 'Obsidian Gold'], 2)
            .SetNameLocale('ru', 'Пресет')
            .SetComboBoxLocale('ru', ['Свой', 'Noir Rose', 'Sakura Yozakura', 'Crimson Velvet', 'Midnight Cyan', 'Matcha Sage', 'Amethyst', 'Obsidian Gold'])
            .SetTip2('Ready palette or custom colors', 'en')
            .SetTip2('Готовая палитра или ручной выбор цветов', 'ru')
            .MergeWithNext(),
        wash: Menu.AddSlider(PATH, 'Skin tint strength (%)', 0, 100, 55, 1)
            .SetNameLocale('ru', 'Сила тонировки (%)')
            .SetTip2('How strongly the accent tints textured HUD art', 'en')
            .SetTip2('Насколько сильно акцент красит текстуры HUD', 'ru')
            .MergeWithNext(),
        bgAlpha: Menu.AddSlider(PATH, 'Background opacity (%)', 20, 100, 86, 1)
            .SetNameLocale('ru', 'Непрозрачность фона (%)')
            .SetTip2('Opacity of recolored shop, scoreboard and panel backgrounds', 'en')
            .SetTip2('Плотность заливки лавки, TAB и панелей', 'ru')
            .MergeWithNext(),
        copyBtn: Menu.AddButton(PATH, 'Copy preset to Custom', () => copyPresetToCustom())
            .SetNameLocale('ru', 'Скопировать пресет в Свой')
            .SetTip2('Load active preset colors into all pickers and switch to Custom', 'en')
            .SetTip2('Перенести цвета текущего пресета во все палитры и переключить на Свой', 'ru')
            .MergeWithNext(),
        reapplyBtn: Menu.AddButton(PATH, 'Reapply now', () => {
            state.installed = false;
            state.force = true;
        })
            .SetNameLocale('ru', 'Применить сейчас')
            .MergeWithNext(),
        resetBtn: Menu.AddButton(PATH, 'Reset HUD', () => {
            state.wantReset = true;
        })
            .SetNameLocale('ru', 'Сбросить HUD')
            .SetTip2('Restore original Dota 2 or installed mod colors', 'en')
            .SetTip2('Вернуть исходные цвета Dota 2 или мода', 'ru')
            .MergeWithNext(),
        dumpBtn: Menu.AddButton(PATH, 'Log panel bounds', () => {
            state.dumpAt = nowSec() + 4;
        })
            .SetNameLocale('ru', 'Лог размеров панелей')
            .SetTip2('Writes exact IDs and sizes to the Dota console after 4s', 'en')
            .SetTip2('Запишет ID и размеры панелей в консоль Dota через 4 с', 'ru')
            .MergeWithNext(),
        debug: Menu.AddToggle(PATH, 'Debug log', false)
            .SetNameLocale('ru', 'Отладка в лог')
            .SetColumn(0),
        zonesTitle: Menu.AddLabel(PATH, 'HUD Zones')
            .SetNoTitle(true)
            .SetNameLocale('ru', 'Элементы HUD')
            .SetTip('Toggle which parts of the interface get recolored', 'en')
            .SetTip('Выбери, какие элементы интерфейса перекрашивать', 'ru')
            .MergeWithNext(),
        zones: Menu.AddToggleBlock(PATH, ['Lower HUD', 'Shop & stash', 'Scoreboard (TAB)', 'Top bar & clock', 'Chat, courier, glyph', 'Roshan & Tormentor', 'HP / MP bars', 'Texture color filter'], [true, true, true, true, true, true, true, true], true)
            .SetToggleBlockLocale('ru', [
            'Нижний HUD',
            'Лавка и стеш',
            'Таблица счёта (TAB)',
            'Топбар и часы',
            'Чат, курьер, глиф',
            'Рошан и терзатель',
            'Полоски HP / MP',
            'Фильтр текстур',
        ])
            .SetToggleBlockTipsTranslated('ru', [
            'Рамка портрета, скины способностей, инвентаря и боковины',
            'Окно лавки, быстрая покупка, стики-слот и стеш',
            'Перекрашивает фон и шапки команд в TAB',
            'Верхняя панель команд, фон и таймер матча',
            'Перекрашивает чат, кнопки курьера, глиф и скан',
            'Красит таймеры Рошана и терзателя основным акцентом',
            'Перекрашивает здоровье, ману и кольцо опыта',
            'Сдвиг оттенка, насыщенности и яркости скинов HUD',
        ])
            .SetColumn(1),
        click: Menu.AddToggle(PATH, 'Ground click effect', true)
            .SetNoTitle(true)
            .SetNameLocale('ru', 'Клик по земле')
            .SetTip('Recolors the right-click movement arrow and trail', 'en')
            .SetTip('Красит стрелку и след движения по ПКМ', 'ru')
            .MergeWithNext(),
        clickColor: Menu.AddColorPicker(PATH, 'Arrow & trail color', new Color(255, 70, 190, 255))
            .SetNameLocale('ru', 'Цвет стрелки и следа')
            .MergeWithNext(),
        box: Menu.AddToggle(PATH, 'Selection box', true)
            .SetNameLocale('ru', 'Рамка выделения')
            .SetTip('Draws a custom drag-selection rectangle', 'en')
            .SetTip('Рисует собственную рамку выделения', 'ru')
            .MergeWithNext(),
        boxColor: Menu.AddColorPicker(PATH, 'Box border color', new Color(255, 255, 255, 255))
            .SetNameLocale('ru', 'Цвет рамки')
            .MergeWithNext(),
        boxWidth: Menu.AddSlider(PATH, 'Box border width (px)', 1, 8, 3, 1)
            .SetNameLocale('ru', 'Толщина рамки (px)')
            .MergeWithNext(),
        boxFill: Menu.AddColorPicker(PATH, 'Box fill color', new Color(255, 255, 255, 25))
            .SetNameLocale('ru', 'Цвет заливки')
            .SetColumn(0),
        filterTitle: Menu.AddLabel(PATH, 'Texture Color Filter')
            .SetNoTitle(true)
            .SetNameLocale('ru', 'Фильтр текстур')
            .SetTip('Shifts hue, saturation and brightness of HUD skins', 'en')
            .SetTip('Сдвиг оттенка, насыщенности и яркости скинов HUD', 'ru')
            .MergeWithNext(),
        hue: Menu.AddSlider(PATH, 'Hue rotation (deg)', -180, 180, 0, 1)
            .SetNameLocale('ru', 'Сдвиг тона (deg)')
            .MergeWithNext(),
        sat: Menu.AddSlider(PATH, 'Saturation (%)', 0, 200, 100, 1)
            .SetNameLocale('ru', 'Насыщенность (%)')
            .MergeWithNext(),
        bri: Menu.AddSlider(PATH, 'Brightness (%)', 50, 150, 100, 1)
            .SetNameLocale('ru', 'Яркость (%)')
            .SetColumn(1),
        paletteTitle: Menu.AddLabel(PATH, 'Custom Palette')
            .SetNoTitle(true)
            .SetNameLocale('ru', 'Своя палитра')
            .SetTip('Base colors for HUD, backgrounds, borders and text', 'en')
            .SetTip('Основные цвета HUD, фона, обводок и текста', 'ru')
            .MergeWithNext(),
        accent: Menu.AddColorPicker(PATH, 'Accent color', new Color(246, 155, 185, 255))
            .SetNameLocale('ru', 'Основной акцент')
            .SetTip2('Tints HUD skins, buttons, frames and XP ring', 'en')
            .SetTip2('Оттенок скинов HUD, кнопок, рамок и кольца опыта', 'ru')
            .MergeWithNext(),
        bg: Menu.AddColorPicker(PATH, 'Panel background', new Color(20, 14, 19, 255))
            .SetNameLocale('ru', 'Фон панелей')
            .MergeWithNext(),
        border: Menu.AddColorPicker(PATH, 'Border color', new Color(246, 155, 185, 255))
            .SetNameLocale('ru', 'Цвет обводок')
            .MergeWithNext(),
        text: Menu.AddColorPicker(PATH, 'Text color', new Color(255, 242, 246, 255))
            .SetNameLocale('ru', 'Цвет текста')
            .SetColumn(0),
        hudColorsTitle: Menu.AddLabel(PATH, 'Lower HUD Colors')
            .SetNoTitle(true)
            .SetNameLocale('ru', 'Цвета нижнего HUD')
            .SetTip('Borders, ability frames, innate, Scepter and Shard', 'en')
            .SetTip('Рамки, способности, врождённая, скипетр и шард', 'ru')
            .MergeWithNext(),
        hudBorder: Menu.AddColorPicker(PATH, 'HUD borders', new Color(246, 155, 185, 255))
            .SetNameLocale('ru', 'Рамки HUD и скиллов')
            .MergeWithNext(),
        abilityBorder: Menu.AddColorPicker(PATH, 'Ability borders', new Color(246, 155, 185, 255))
            .SetNameLocale('ru', 'Обводка способностей')
            .SetTip2('Colors active ability frames, charge borders and bevel glow', 'en')
            .SetTip2('Красит рамки активных способностей, зарядов и свечение фаски', 'ru')
            .MergeWithNext(),
        innate: Menu.AddColorPicker(PATH, 'Innate ability', new Color(246, 155, 185, 255))
            .SetNameLocale('ru', 'Врождённая способность')
            .MergeWithNext(),
        scepter: Menu.AddColorPicker(PATH, 'Scepter (unowned)', new Color(246, 155, 185, 255))
            .SetNameLocale('ru', 'Скипетр до покупки')
            .MergeWithNext(),
        scepterOn: Menu.AddColorPicker(PATH, 'Scepter (owned)', new Color(246, 155, 185, 255))
            .SetNameLocale('ru', 'Скипетр после покупки')
            .MergeWithNext(),
        shard: Menu.AddColorPicker(PATH, 'Shard (unowned)', new Color(246, 155, 185, 255))
            .SetNameLocale('ru', 'Шард до покупки')
            .MergeWithNext(),
        shardOn: Menu.AddColorPicker(PATH, 'Shard (owned)', new Color(246, 155, 185, 255))
            .SetNameLocale('ru', 'Шард после покупки')
            .SetColumn(1),
        shopColorsTitle: Menu.AddLabel(PATH, 'Shop & Stash Colors')
            .SetNoTitle(true)
            .SetNameLocale('ru', 'Цвета лавки и стеша')
            .SetTip('Gold, buyback, shop surfaces and borders', 'en')
            .SetTip('Золото, байбэк, фон и рамки лавки', 'ru')
            .MergeWithNext(),
        gold: Menu.AddColorPicker(PATH, 'Gold & buyback', new Color(246, 155, 185, 255))
            .SetNameLocale('ru', 'Золото и байбэк')
            .MergeWithNext(),
        shopBg: Menu.AddColorPicker(PATH, 'Shop background', new Color(20, 14, 19, 255))
            .SetNameLocale('ru', 'Фон лавки')
            .MergeWithNext(),
        shopBorder: Menu.AddColorPicker(PATH, 'Shop borders', new Color(246, 155, 185, 255))
            .SetNameLocale('ru', 'Рамки лавки')
            .SetColumn(0),
        barsColorsTitle: Menu.AddLabel(PATH, 'Scoreboard, Topbar & Bars')
            .SetNoTitle(true)
            .SetNameLocale('ru', 'TAB, топбар и полоски')
            .SetTip('Scoreboard, day/night icon, glyph, HP/MP bars and level', 'en')
            .SetTip('TAB, иконка дня/ночи, глиф, полоски HP/MP и уровень', 'ru')
            .MergeWithNext(),
        tabBg: Menu.AddColorPicker(PATH, 'TAB background', new Color(20, 14, 19, 255))
            .SetNameLocale('ru', 'Фон TAB')
            .MergeWithNext(),
        tabBorder: Menu.AddColorPicker(PATH, 'TAB borders', new Color(246, 155, 185, 255))
            .SetNameLocale('ru', 'Рамки TAB')
            .MergeWithNext(),
        tod: Menu.AddColorPicker(PATH, 'Day / Night icon', new Color(246, 155, 185, 255))
            .SetNameLocale('ru', 'Иконка День / Ночь')
            .MergeWithNext(),
        topText: Menu.AddColorPicker(PATH, 'Score & clock text', new Color(255, 242, 246, 255))
            .SetNameLocale('ru', 'Текст счёта и часов')
            .MergeWithNext(),
        glyph: Menu.AddColorPicker(PATH, 'Glyph / courier tint', new Color(246, 155, 185, 255))
            .SetNameLocale('ru', 'Цвет глифа и курьера')
            .MergeWithNext(),
        hp: Menu.AddColorPicker(PATH, 'HP bar color', new Color(142, 209, 184, 255))
            .SetNameLocale('ru', 'Цвет HP')
            .MergeWithNext(),
        mp: Menu.AddColorPicker(PATH, 'Mana bar color', new Color(169, 164, 234, 255))
            .SetNameLocale('ru', 'Цвет маны')
            .MergeWithNext(),
        xp: Menu.AddColorPicker(PATH, 'XP ring color', new Color(255, 196, 216, 255))
            .SetNameLocale('ru', 'Цвет кольца опыта')
            .MergeWithNext(),
        level: Menu.AddColorPicker(PATH, 'Hero level', new Color(255, 242, 246, 255))
            .SetNameLocale('ru', 'Уровень героя')
            .MergeWithNext(),
        hpRegen: Menu.AddColorPicker(PATH, 'HP regen text', new Color(246, 155, 185, 255))
            .SetNameLocale('ru', 'Реген HP')
            .MergeWithNext(),
        mpRegen: Menu.AddColorPicker(PATH, 'MP regen text', new Color(255, 196, 216, 255))
            .SetNameLocale('ru', 'Реген MP')
            .SetColumn(1),
    };
    const PICKER_MAP = {
        accent: ui.accent,
        bg: ui.bg,
        border: ui.border,
        text: ui.text,
        hudBorder: ui.hudBorder,
        abilityBorder: ui.abilityBorder,
        innate: ui.innate,
        scepter: ui.scepter,
        scepterOn: ui.scepterOn,
        shard: ui.shard,
        shardOn: ui.shardOn,
        gold: ui.gold,
        shopBg: ui.shopBg,
        shopBorder: ui.shopBorder,
        tabBg: ui.tabBg,
        tabBorder: ui.tabBorder,
        tod: ui.tod,
        topText: ui.topText,
        glyph: ui.glyph,
        hp: ui.hp,
        mp: ui.mp,
        xp: ui.xp,
        level: ui.level,
        hpRegen: ui.hpRegen,
        mpRegen: ui.mpRegen,
    };
    function log(text) {
        if (ui.debug.GetValue()) {
            Log.Write(`${TAG} ${text}`);
        }
    }
    function zoneEnabled(index) {
        return ui.zones.GetSlotValueByIndex(index);
    }
    function activePalette() {
        const idx = ui.preset.GetValue();
        const p = PRESETS[idx];
        if (p) {
            return {
                accent: p.accent,
                bg: p.bg,
                border: p.accent,
                text: p.text,
                hudBorder: p.accent,
                abilityBorder: p.accent,
                innate: p.accent,
                level: p.text,
                scepter: p.accent,
                scepterOn: p.accent,
                shard: p.accent,
                shardOn: p.accent,
                gold: p.accent,
                shopBg: p.bg,
                shopBorder: p.accent,
                tabBg: p.bg,
                tabBorder: p.accent,
                tod: p.accent,
                topText: p.text,
                glyph: p.accent,
                hp: p.hp,
                mp: p.mp,
                xp: p.xp,
                hpRegen: p.accent,
                mpRegen: p.xp,
                wash: ui.wash.GetValue(),
                alpha: ui.bgAlpha.GetValue(),
                hue: p.hue,
                sat: p.sat,
                bri: p.bri,
            };
        }
        return {
            accent: hexRgb(readColor(ui.accent.GetValue())),
            bg: hexRgb(readColor(ui.bg.GetValue())),
            border: hexRgb(readColor(ui.border.GetValue())),
            text: hexRgb(readColor(ui.text.GetValue())),
            hudBorder: hexRgb(readColor(ui.hudBorder.GetValue())),
            abilityBorder: hexRgb(readColor(ui.abilityBorder.GetValue())),
            innate: hexRgb(readColor(ui.innate.GetValue())),
            level: hexRgb(readColor(ui.level.GetValue())),
            scepter: hexRgb(readColor(ui.scepter.GetValue())),
            scepterOn: hexRgb(readColor(ui.scepterOn.GetValue())),
            shard: hexRgb(readColor(ui.shard.GetValue())),
            shardOn: hexRgb(readColor(ui.shardOn.GetValue())),
            gold: hexRgb(readColor(ui.gold.GetValue())),
            shopBg: hexRgb(readColor(ui.shopBg.GetValue())),
            shopBorder: hexRgb(readColor(ui.shopBorder.GetValue())),
            tabBg: hexRgb(readColor(ui.tabBg.GetValue())),
            tabBorder: hexRgb(readColor(ui.tabBorder.GetValue())),
            tod: hexRgb(readColor(ui.tod.GetValue())),
            topText: hexRgb(readColor(ui.topText.GetValue())),
            glyph: hexRgb(readColor(ui.glyph.GetValue())),
            hp: hexRgb(readColor(ui.hp.GetValue())),
            mp: hexRgb(readColor(ui.mp.GetValue())),
            xp: hexRgb(readColor(ui.xp.GetValue())),
            hpRegen: hexRgb(readColor(ui.hpRegen.GetValue())),
            mpRegen: hexRgb(readColor(ui.mpRegen.GetValue())),
            wash: ui.wash.GetValue(),
            alpha: ui.bgAlpha.GetValue(),
            hue: ui.hue.GetValue(),
            sat: ui.sat.GetValue(),
            bri: ui.bri.GetValue(),
        };
    }
    function setPickerColor(picker, color) {
        const cur = readColor(picker.GetValue());
        if (Math.round(cur.r) !== Math.round(color.r) ||
            Math.round(cur.g) !== Math.round(color.g) ||
            Math.round(cur.b) !== Math.round(color.b) ||
            Math.round(cur.a) !== Math.round(color.a)) {
            picker.SetValue(color);
        }
    }
    function syncMouseColors() {
        if (state.syncingMouse)
            return;
        state.syncingMouse = true;
        const pal = activePalette();
        const accent = colorFromHex(pal.accent);
        const border = colorFromHex(pal.border);
        setPickerColor(ui.clickColor, accent);
        setPickerColor(ui.boxColor, border);
        setPickerColor(ui.boxFill, new Color(accent.r, accent.g, accent.b, 25));
        state.syncingMouse = false;
    }
    function copyPresetToCustom() {
        if (ui.preset.GetValue() === 0)
            return;
        const pal = activePalette();
        const keys = Object.keys(PICKER_MAP);
        for (let i = 0; i < keys.length; i++) {
            const key = keys[i];
            PICKER_MAP[key].SetValue(colorFromHex(pal[key]));
        }
        ui.hue.SetValue(pal.hue);
        ui.sat.SetValue(pal.sat);
        ui.bri.SetValue(pal.bri);
        ui.preset.SetValue(0);
        syncMouseColors();
        state.force = true;
    }
    function refreshDisabled() {
        const on = ui.enable.GetValue();
        const preset = ui.preset.GetValue();
        const custom = preset === 0;
        const zHud = zoneEnabled(ZONE_HUD);
        const zShop = zoneEnabled(ZONE_SHOP);
        const zTab = zoneEnabled(ZONE_TAB);
        const zTop = zoneEnabled(ZONE_TOPBAR);
        const zExtra = zoneEnabled(ZONE_EXTRA);
        const zBars = zoneEnabled(ZONE_BARS);
        const zFilter = zoneEnabled(ZONE_FILTER);
        const showBarsCard = custom && (zTab || zTop || zExtra || zBars);
        const clickOn = ui.click.GetValue();
        const boxOn = ui.box.GetValue();
        syncMouseColors();
        ui.preset.SetDisabled(!on);
        ui.wash.SetDisabled(!on);
        ui.bgAlpha.SetDisabled(!on);
        ui.copyBtn.SetHidden(custom);
        ui.copyBtn.SetDisabled(!on || custom);
        ui.reapplyBtn.SetDisabled(!on);
        ui.resetBtn.SetDisabled(!on);
        ui.dumpBtn.SetDisabled(!on);
        ui.debug.SetDisabled(!on);
        ui.zonesTitle.SetDisabled(!on);
        ui.zones.SetDisabled(!on);
        ui.click.SetDisabled(!on);
        ui.clickColor.SetHidden(!clickOn);
        ui.clickColor.SetDisabled(!on || !clickOn);
        ui.box.SetDisabled(!on);
        ui.boxColor.SetHidden(!boxOn);
        ui.boxColor.SetDisabled(!on || !boxOn);
        ui.boxWidth.SetHidden(!boxOn);
        ui.boxWidth.SetDisabled(!on || !boxOn);
        ui.boxFill.SetHidden(!boxOn);
        ui.boxFill.SetDisabled(!on || !boxOn);
        ui.filterTitle.SetHidden(!zFilter);
        ui.filterTitle.SetDisabled(!on || !zFilter);
        ui.hue.SetHidden(!zFilter);
        ui.hue.SetDisabled(!on || !zFilter);
        ui.sat.SetHidden(!zFilter);
        ui.sat.SetDisabled(!on || !zFilter);
        ui.bri.SetHidden(!zFilter);
        ui.bri.SetDisabled(!on || !zFilter);
        ui.paletteTitle.SetHidden(!custom);
        ui.paletteTitle.SetDisabled(!on || !custom);
        ui.accent.SetHidden(!custom);
        ui.accent.SetDisabled(!on || !custom);
        ui.bg.SetHidden(!custom);
        ui.bg.SetDisabled(!on || !custom);
        ui.border.SetHidden(!custom);
        ui.border.SetDisabled(!on || !custom);
        ui.text.SetHidden(!custom);
        ui.text.SetDisabled(!on || !custom);
        ui.hudColorsTitle.SetHidden(!custom || !zHud);
        ui.hudColorsTitle.SetDisabled(!on || !zHud || !custom);
        ui.hudBorder.SetHidden(!custom || !zHud);
        ui.hudBorder.SetDisabled(!on || !zHud || !custom);
        ui.abilityBorder.SetHidden(!custom || !zHud);
        ui.abilityBorder.SetDisabled(!on || !zHud || !custom);
        ui.innate.SetHidden(!custom || !zHud);
        ui.innate.SetDisabled(!on || !zHud || !custom);
        ui.scepter.SetHidden(!custom || !zHud);
        ui.scepter.SetDisabled(!on || !zHud || !custom);
        ui.scepterOn.SetHidden(!custom || !zHud);
        ui.scepterOn.SetDisabled(!on || !zHud || !custom);
        ui.shard.SetHidden(!custom || !zHud);
        ui.shard.SetDisabled(!on || !zHud || !custom);
        ui.shardOn.SetHidden(!custom || !zHud);
        ui.shardOn.SetDisabled(!on || !zHud || !custom);
        ui.shopColorsTitle.SetHidden(!custom || !zShop);
        ui.shopColorsTitle.SetDisabled(!on || !zShop || !custom);
        ui.gold.SetHidden(!custom || !zShop);
        ui.gold.SetDisabled(!on || !zShop || !custom);
        ui.shopBg.SetHidden(!custom || !zShop);
        ui.shopBg.SetDisabled(!on || !zShop || !custom);
        ui.shopBorder.SetHidden(!custom || !zShop);
        ui.shopBorder.SetDisabled(!on || !zShop || !custom);
        ui.barsColorsTitle.SetHidden(!showBarsCard);
        ui.barsColorsTitle.SetDisabled(!on || !showBarsCard);
        ui.tabBg.SetHidden(!custom || !zTab);
        ui.tabBg.SetDisabled(!on || !zTab || !custom);
        ui.tabBorder.SetHidden(!custom || !zTab);
        ui.tabBorder.SetDisabled(!on || !zTab || !custom);
        ui.tod.SetHidden(!custom || !zTop);
        ui.tod.SetDisabled(!on || !zTop || !custom);
        ui.topText.SetHidden(!custom || !zTop);
        ui.topText.SetDisabled(!on || !zTop || !custom);
        ui.glyph.SetHidden(!custom || !zExtra);
        ui.glyph.SetDisabled(!on || !zExtra || !custom);
        ui.hp.SetHidden(!custom || !zBars);
        ui.hp.SetDisabled(!on || !zBars || !custom);
        ui.mp.SetHidden(!custom || !zBars);
        ui.mp.SetDisabled(!on || !zBars || !custom);
        ui.xp.SetHidden(!custom || !zBars);
        ui.xp.SetDisabled(!on || !zBars || !custom);
        ui.level.SetHidden(!custom || !zBars);
        ui.level.SetDisabled(!on || !zBars || !custom);
        ui.hpRegen.SetHidden(!custom || !zBars);
        ui.hpRegen.SetDisabled(!on || !zBars || !custom);
        ui.mpRegen.SetHidden(!custom || !zBars);
        ui.mpRegen.SetDisabled(!on || !zBars || !custom);
        if (!on) {
            state.wantReset = true;
        }
        else {
            state.force = true;
        }
    }
    function hudContext() {
        const panel = Panorama.FindByName('HUDElements') ||
            Panorama.FindByName('Hud') ||
            Panorama.FindByName('DotaHud') ||
            Panorama.GetDotaHudRoot();
        if (panel && panel.IsValid())
            return panel;
        return null;
    }
    function runJs(js, label) {
        const ctx = hudContext();
        if (!ctx) {
            if (!state.missingCtxLogged) {
                state.missingCtxLogged = true;
                log(`HUD panel not found for ${label}`);
            }
            return false;
        }
        state.missingCtxLogged = false;
        if (state.lastHudHandle !== ctx.handle) {
            state.lastHudHandle = ctx.handle;
            state.installed = false;
        }
        ctx.RunScript(js, `ColorHud_${label}_${++state.runSeq}`);
        return true;
    }
    function buildApplyCall(pal) {
        const borderA = hexAlpha(Math.min(90, Math.max(18, pal.wash)));
        const bgA = hexAlpha(pal.alpha);
        const bgDeepA = hexAlpha(Math.min(100, pal.alpha + 8));
        const hpHi = `#${shadeHex(pal.hp, 1.12)}`;
        const hpMid = `#${pal.hp}`;
        const hpDark = `#${shadeHex(pal.hp, 0.48)}`;
        const hpGrad = `gradient(linear, 0% 0%, 0% 100%, from(${hpDark}), color-stop(0.2, ${hpHi}), color-stop(0.5, ${hpMid}), to(${hpDark}))`;
        const mpHi = `#${shadeHex(pal.mp, 1.12)}`;
        const mpMid = `#${pal.mp}`;
        const mpDark = `#${shadeHex(pal.mp, 0.48)}`;
        const mpGrad = `gradient(linear, 0% 0%, 0% 100%, from(${mpDark}), color-stop(0.2, ${mpHi}), color-stop(0.5, ${mpMid}), to(${mpDark}))`;
        const cfg = {
            accent: `#${pal.accent}ff`,
            border: `#${pal.border}${borderA}`,
            glyph: `#${pal.glyph}ff`,
            shopBg: `#${pal.shopBg}${bgA}`,
            tabBg: `#${pal.tabBg}${bgDeepA}`,
            hudBorder: `#${pal.hudBorder}${borderA}`,
            shopBorder: `#${pal.shopBorder}${borderA}`,
            shopBorderSolid: `#${pal.shopBorder}ff`,
            tabBorder: `#${pal.tabBorder}${borderA}`,
            shopGlow: `fill #${pal.shopBorder}55 0px 0px 6px 0px`,
            tabGlow: `fill #${pal.tabBorder}66 0px 0px 8px 0px`,
            hudGlow: `fill #${pal.hudBorder}66 0px 0px 6px 0px`,
            abilityBorder: `#${pal.abilityBorder}ff`,
            innate: `#${pal.innate}ff`,
            level: `#${pal.level}ff`,
            levelShadow: `0px 0px 3px 1.5 #${pal.level}55`,
            scepter: `#${pal.scepter}ff`,
            scepterOn: `#${pal.scepterOn}ff`,
            shard: `#${pal.shard}ff`,
            shardOn: `#${pal.shardOn}ff`,
            text: `#${pal.text}ff`,
            topText: `#${pal.topText}ff`,
            gold: `#${pal.gold}ff`,
            tod: `#${pal.tod}ff`,
            hpRegen: `#${pal.hpRegen}ff`,
            mpRegen: `#${pal.mpRegen}ff`,
            hpMid,
            hpDark,
            hpGrad,
            mpMid,
            mpGrad,
            xp: `#${pal.xp}ff`,
            track: `#${pal.bg}ee`,
            zHud: zoneEnabled(ZONE_HUD),
            zShop: zoneEnabled(ZONE_SHOP),
            zTab: zoneEnabled(ZONE_TAB),
            zTopbar: zoneEnabled(ZONE_TOPBAR),
            zExtra: zoneEnabled(ZONE_EXTRA),
            zBoss: zoneEnabled(ZONE_BOSS),
            zBars: zoneEnabled(ZONE_BARS),
            zFilter: zoneEnabled(ZONE_FILTER),
            hue: pal.hue,
            sat: (pal.sat / 100).toFixed(2),
            bri: (pal.bri / 100).toFixed(2),
            debug: ui.debug.GetValue(),
        };
        return `(function(){try{var r=$.GetContextPanel();while(r&&r.GetParent&&r.GetParent()){r=r.GetParent();}if(!r){return false;}if(!r.__hc||r.__hc.ver!==14){${INSTALL_JS}}if(!r.__hc||!r.__hc.apply){return false;}var cfg=${JSON.stringify(cfg)};r.__hc.apply(cfg);if(cfg.debug){$.Msg("[Color Hud] apply "+cfg.accent+" bg="+cfg.shopBg);}return true;}catch(e){$.Msg("[Color Hud] apply error: "+e);return false;}})();`;
    }
    function makeSig(pal) {
        return [
            ui.preset.GetValue(), pal.accent, pal.bg, pal.border, pal.text,
            pal.hudBorder, pal.gold, pal.shopBg, pal.shopBorder,
            pal.abilityBorder, pal.innate, pal.level,
            pal.scepter, pal.scepterOn, pal.shard, pal.shardOn,
            pal.tabBg, pal.tabBorder, pal.tod, pal.topText, pal.glyph,
            pal.hp, pal.mp, pal.xp, pal.hpRegen, pal.mpRegen,
            pal.wash, pal.alpha,
            zoneEnabled(ZONE_HUD) ? 1 : 0,
            zoneEnabled(ZONE_SHOP) ? 1 : 0,
            zoneEnabled(ZONE_TAB) ? 1 : 0,
            zoneEnabled(ZONE_TOPBAR) ? 1 : 0,
            zoneEnabled(ZONE_EXTRA) ? 1 : 0,
            zoneEnabled(ZONE_BOSS) ? 1 : 0,
            zoneEnabled(ZONE_BARS) ? 1 : 0,
            zoneEnabled(ZONE_FILTER) ? 1 : 0,
            pal.hue, pal.sat, pal.bri,
        ].join('|');
    }
    function dumpBounds() {
        const ctx = hudContext();
        if (!ctx) {
            Log.Write(`${TAG} DUMP: no HUD root`);
            return;
        }
        const [x, y] = ctx.GetPosition();
        const [w, h] = ctx.GetSize();
        Log.Write(`${TAG} ROOT id=${ctx.GetID()} x=${Math.round(x)} y=${Math.round(y)} w=${Math.round(w)} h=${Math.round(h)}`);
        ctx.RunScript(DUMP_JS, `ColorHud_Dump_${++state.runSeq}`);
    }
    function mouseClickActive() {
        return ui.enable.GetValue() && ui.click.GetValue();
    }
    function mouseBoxActive() {
        return ui.enable.GetValue() && ui.box.GetValue();
    }
    function setDefaultClicksShown(shown) {
        if (state.defaultClicksShown === shown)
            return;
        const val = shown ? 1 : 0;
        if (Number(ConVar.GetValue(CONVAR_MOUSE_CLICKS)) !== val) {
            ConVar.SetValue(CONVAR_MOUSE_CLICKS, val);
        }
        state.defaultClicksShown = shown;
    }
    function setBoxActive(active) {
        if (state.boxActive === active)
            return;
        ConVar.SetValue(CONVAR_SIMPLE_BOX, active ? 1 : 0);
        state.boxActive = active;
        state.mouseDown = false;
        state.startX = null;
        state.startY = null;
    }
    function destroyAllParticles() {
        for (let i = 0; i < state.particles.length; i++) {
            state.particles[i].particle.Destroy(true);
        }
        state.particles.length = 0;
    }
    function canStartSelection() {
        if (Menu.IsVisible())
            return false;
        return !Input.IsInputCaptured();
    }
    function drawSelection(x, y) {
        if (state.startX === null || state.startY === null)
            return;
        if (Math.abs(x - state.startX) + Math.abs(y - state.startY) < 6)
            return;
        const color = readColor(ui.boxColor.GetValue());
        const fill = readColor(ui.boxFill.GetValue(), [255, 255, 255, 25]);
        const width = ui.boxWidth.GetValue();
        const offset = Math.floor(width / 2);
        const left = Math.min(state.startX, x) - offset;
        const right = Math.max(state.startX, x) + offset;
        const top = Math.min(state.startY, y) - offset;
        const bottom = Math.max(state.startY, y) + offset;
        const innerTop = top + width;
        const innerBottom = bottom - width;
        const innerLeft = left + width;
        const innerRight = right - width;
        const totalW = right - left;
        Renderer.SetDrawColor(color.r, color.g, color.b, color.a);
        Renderer.DrawFilledRect(left, top, totalW, width, 0);
        const bottomY = Math.max(innerTop, innerBottom);
        Renderer.DrawFilledRect(left, bottomY, totalW, bottom - bottomY, 0);
        if (innerTop >= innerBottom)
            return;
        const sideH = innerBottom - innerTop;
        Renderer.DrawFilledRect(left, innerTop, width, sideH, 0);
        const rightX = Math.max(innerLeft, innerRight);
        Renderer.DrawFilledRect(rightX, innerTop, right - rightX, sideH, 0);
        if (innerLeft < innerRight) {
            Renderer.SetDrawColor(fill.r, fill.g, fill.b, fill.a);
            Renderer.DrawFilledRect(innerLeft, innerTop, innerRight - innerLeft, sideH, 0);
        }
    }
    function resetMatchState(runReset) {
        if (runReset && state.inGame) {
            runJs(RESET_JS, 'Reset');
        }
        setBoxActive(false);
        destroyAllParticles();
        setDefaultClicksShown(true);
        state.inGame = false;
        state.lastSig = null;
        state.lastHudHandle = null;
        state.force = false;
        state.wantReset = false;
        state.wantDump = false;
        state.dumpAt = null;
        state.clearedLegacy = false;
        state.installed = false;
        state.nextApply = 0;
        state.nextScan = 0;
        state.nextLog = 0;
        state.missingCtxLogged = false;
    }
    ui.enable.OnChange(refreshDisabled, true);
    ui.preset.OnChange(refreshDisabled);
    ui.accent.OnChange(refreshDisabled);
    ui.border.OnChange(refreshDisabled);
    ui.zones.OnChange(refreshDisabled);
    ui.click.OnChange(refreshDisabled);
    ui.box.OnChange(refreshDisabled);
    colorHudScript.OnScriptLoad = () => {
        syncMouseColors();
        if (ui.enable.GetValue()) {
            state.force = true;
        }
    };
    colorHudScript.OnScriptUnload = () => {
        resetMatchState(true);
    };
    colorHudScript.OnGameEnd = () => {
        resetMatchState(true);
    };
    colorHudScript.OnLocalHeroDestroy = () => {
        resetMatchState(true);
    };
    colorHudScript.OnPrepareUnitOrders = (order) => {
        if (!mouseClickActive())
            return true;
        if (order.order !== Enum.UnitOrder.DOTA_UNIT_ORDER_MOVE_TO_POSITION)
            return true;
        if (!order.position)
            return true;
        if (!Input.IsKeyDown(Enum.ButtonCode.MOUSE_RIGHT, true))
            return true;
        const color = readColor(ui.clickColor.GetValue());
        const hero = EntitySystem.GetLocalHero();
        const particle = Particle.Create('particles/ui_mouseactions/clicked_basemove.vpcf', Enum.ParticleAttachment.PATTACH_CUSTOMORIGIN, hero);
        particle.SetControl(0, order.position);
        particle.SetControl(1, new Vector(color.r, color.g, color.b));
        state.particles.push({ particle, expiresAt: nowSec() + 1 });
        return true;
    };
    colorHudScript.OnDraw = () => {
        setBoxActive(mouseBoxActive() && Engine.IsInGame());
        if (!state.boxActive)
            return;
        const pressed = Input.IsKeyDown(Enum.ButtonCode.MOUSE_LEFT, true);
        if (pressed !== state.mouseDown) {
            state.mouseDown = pressed;
            state.startX = null;
            state.startY = null;
            if (pressed && canStartSelection()) {
                const [cx, cy] = Input.GetCursorPos();
                state.startX = cx;
                state.startY = cy;
            }
            return;
        }
        if (state.startX !== null) {
            const [cx, cy] = Input.GetCursorPos();
            drawSelection(cx, cy);
        }
    };
    colorHudScript.OnUpdate = () => {
        const inGame = Engine.IsInGame();
        setDefaultClicksShown(!mouseClickActive() || !inGame);
        if (state.particles.length > 0) {
            const now = nowSec();
            let write = 0;
            for (let i = 0; i < state.particles.length; i++) {
                const item = state.particles[i];
                if (now >= item.expiresAt) {
                    item.particle.Destroy(true);
                    continue;
                }
                state.particles[write++] = item;
            }
            state.particles.length = write;
        }
        if (!inGame) {
            if (state.inGame) {
                state.inGame = false;
                state.lastSig = null;
                state.lastHudHandle = null;
                state.installed = false;
                state.clearedLegacy = false;
                setBoxActive(false);
            }
            state.wantReset = false;
            state.wantDump = false;
            state.dumpAt = null;
            return;
        }
        state.inGame = true;
        if (!state.clearedLegacy) {
            if (!runJs(RESET_JS, 'ResetLegacy'))
                return;
            state.clearedLegacy = true;
            state.installed = false;
            return;
        }
        const now = nowSec();
        if (state.dumpAt !== null && now >= state.dumpAt) {
            state.dumpAt = null;
            state.wantDump = true;
        }
        if (state.wantDump) {
            state.wantDump = false;
            dumpBounds();
        }
        if (state.wantReset) {
            state.wantReset = false;
            state.lastSig = null;
            state.installed = false;
            if (runJs(RESET_JS, 'Reset')) {
                log('HUD reset done');
            }
            return;
        }
        if (!ui.enable.GetValue())
            return;
        const pal = activePalette();
        const sig = makeSig(pal);
        const changed = sig !== state.lastSig;
        const ctx = hudContext();
        if (!ctx)
            return;
        if (state.lastHudHandle !== ctx.handle) {
            state.lastHudHandle = ctx.handle;
            state.installed = false;
        }
        if (!state.force && !changed && state.installed) {
            if (now < state.nextScan)
                return;
            state.nextScan = now + 0.15;
            ctx.RunScript(TICK_JS);
            return;
        }
        if (!state.force && changed && now < state.nextApply)
            return;
        state.force = false;
        state.nextApply = now + 0.06;
        state.nextScan = now + 0.15;
        ctx.RunScript(buildApplyCall(pal), `ColorHud_Apply_${++state.runSeq}`);
        state.installed = true;
        state.lastSig = sig;
        if (changed && now >= state.nextLog) {
            state.nextLog = now + 0.65;
            log(`applied preset=${ui.preset.GetValue()} accent=#${pal.accent} bg=#${pal.bg}`);
        }
    };
    RegisterScript(colorHudScript, 'ColorHud');
})(color_hud || (color_hud = {}));

/******/ })()
;