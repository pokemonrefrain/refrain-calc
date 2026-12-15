/*
 * POKEMON: REFRAIN - Gen 9 move base-power/type overrides
 * Refrain move balance overrides.
 *
 * Existing moves: change ONLY base power (bp/basePower) and/or type.
 * Four late-generation moves absent in upstream UNC are registered with
 * the configured category, because a new move needs that basic metadata.
 * No changes to accuracy, PP, critical-hit rates, effects, or targeting.
 *
 * INSTALL: include AFTER ./cs_pre_load.js and BEFORE ../js/ui_globals.js:
 *   <script type="text/javascript" src="./refrain_move_patch.js"></script>
 *
 * VERIFY (Firefox console):
 *   REFRAIN_MOVE_PATCH_INFO
 *   calc.MOVES[9]["Grassy Glide"].bp
 *   calc.Generations.get(9).moves.get("grassyglide").basePower
 */
(function () {
    "use strict";

    var GEN = 9;
    var OVERRIDES = {
        "Double Slap": {
                "bp": 20
        },
        "Comet Punch": {
                "bp": 25
        },
        "Mega Punch": {
                "bp": 85
        },
        "Razor Wind": {
                "bp": 100
        },
        "Slam": {
                "bp": 90
        },
        "Fury Attack": {
                "bp": 25
        },
        "Submission": {
                "bp": 96
        },
        "Absorb": {
                "bp": 40
        },
        "Mega Drain": {
                "bp": 60
        },
        "Fire Spin": {
                "bp": 50
        },
        "Clamp": {
                "bp": 50
        },
        "Spike Cannon": {
                "bp": 25
        },
        "Barrage": {
                "bp": 25
        },
        "Fury Swipes": {
                "bp": 20
        },
        "Bonemerang": {
                "bp": 60
        },
        "Super Fang": {
                "type": "Dark"
        },
        "Triple Kick": {
                "bp": 20
        },
        "Octazooka": {
                "bp": 90
        },
        "Bone Rush": {
                "bp": 30
        },
        "Return": {
                "bp": 102
        },
        "Frustration": {
                "bp": 102
        },
        "Whirlpool": {
                "bp": 50
        },
        "Arm Thrust": {
                "bp": 25
        },
        "Sand Tomb": {
                "bp": 50
        },
        "Covet": {
                "type": "Fairy"
        },
        "Thunder Fang": {
                "bp": 75
        },
        "Ice Fang": {
                "bp": 75
        },
        "Fire Fang": {
                "bp": 75
        },
        "Rock Climb": {
                "type": "Rock"
        },
        "Double Hit": {
                "bp": 40
        },
        "Inferno": {
                "bp": 120
        },
        "Night Daze": {
                "bp": 90
        },
        "Gear Grind": {
                "bp": 60
        },
        "Glaciate": {
                "bp": 80
        },
        "Bouncy Bubble": {
                "bp": 80
        },
        "Buzzy Buzz": {
                "bp": 80
        },
        "Sizzly Slide": {
                "bp": 80
        },
        "Glitzy Glow": {
                "bp": 80
        },
        "Baddy Bad": {
                "bp": 80
        },
        "Sappy Seed": {
                "bp": 80
        },
        "Freezy Frost": {
                "bp": 80
        },
        "Sparkly Swirl": {
                "bp": 80
        },
        "Veevee Volley": {
                "bp": 80
        },
        "Snap Trap": {
                "bp": 80,
                "type": "Grass"
        },
        "Misty Explosion": {
                "bp": 250
        },
        "Grassy Glide": {
                "bp": 70
        },
        "Psyshield Bash": {
                "bp": 90
        },
        "Mountain Gale": {
                "bp": 120
        },
        "Triple Dive": {
                "bp": 35
        },
        "Torch Song": {
                "bp": 90
        },
        "Blood Moon": {
                "bp": 140,
                "type": "Normal",
                "category": "Special"
        },
        "Matcha Gotcha": {
                "bp": 80,
                "type": "Grass",
                "category": "Special"
        },
        "Syrup Bomb": {
                "bp": 60,
                "type": "Grass",
                "category": "Special"
        },
        "Supercell Slam": {
                "bp": 110,
                "type": "Electric",
                "category": "Physical"
        }
};
    var missing = [];
    var applied = 0;
    var added = [];

    if (typeof calc === "undefined" || !calc.MOVES || !calc.MOVES[GEN]) {
        console.error("Refrain move patch: calc.MOVES[9] is unavailable. Check script order.");
        return;
    }

    // UNC keeps two separate move databases:
    //   calc.MOVES[9]      - displayed/UI move data (bp/type)
    //   MOVES_BY_ID[9]    - engine move data (basePower/type)
    // Changing only the first will NOT reliably change calculated damage.
    // MOVES_BY_ID comes from ../calc/data/moves.js loaded before this file.
    if (typeof MOVES_BY_ID === "undefined" || !MOVES_BY_ID[GEN]) {
        console.error("Refrain move patch: engine MOVES_BY_ID[9] unavailable. Check script order.");
        return;
    }

    var uiMoves = calc.MOVES[GEN];
    var engineMoves = MOVES_BY_ID[GEN];
    var toMoveId = function (name) {
        return name.toLowerCase().replace(/[^a-z0-9]+/g, "");
    };

    Object.keys(OVERRIDES).forEach(function (name) {
        var patch = OVERRIDES[name];
        var id = toMoveId(name);
        var ui = uiMoves[name];
        var engine = engineMoves[id];

        if (!ui && !engine) {
            if (!patch.category || patch.bp === undefined || !patch.type) {
                missing.push(name);
                return;
            }
            // Minimal support for moves missing from the upstream UNC release.
            // No extra move-specific effects are invented here.
            ui = uiMoves[name] = {
                bp: patch.bp,
                type: patch.type,
                category: patch.category
            };
            engine = engineMoves[id] = {
                kind: "Move",
                id: id,
                name: name,
                basePower: patch.bp,
                type: patch.type,
                category: patch.category,
                flags: {}
            };
            added.push(name);
        } else if (!ui || !engine) {
            // Refuse to silently fix just the display or just the engine.
            missing.push(name + " (incomplete UI/engine record)");
            return;
        }

        if (patch.bp !== undefined) {
            ui.bp = patch.bp;
            engine.basePower = patch.bp;
        }
        if (patch.type !== undefined) {
            ui.type = patch.type;
            engine.type = patch.type;
        }
        applied++;
    });

    window.REFRAIN_MOVE_PATCH_INFO = {
        version: "1.0",
        generation: GEN,
        overrides: Object.keys(OVERRIDES).length,
        applied: applied,
        addedMissingMoves: added,
        failed: missing
    };

    console.info("Refrain move patch loaded:", window.REFRAIN_MOVE_PATCH_INFO);
    if (missing.length) {
        console.warn("Refrain move patch could not apply these moves:", missing);
    }
})();
