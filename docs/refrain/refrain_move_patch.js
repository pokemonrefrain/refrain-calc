  
                                                          
                                  
  
                                                                     
                                                                        
                                                                         
                                                                         
  
                                                                          
                                                                           
  
                            
                            
                                     
                                                               
   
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
        "Psychic Noise": {
                "bp": 75,
                "type": "Psychic",
                "category": "Special",
                "isSound": true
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
                flags: patch.isSound ? {sound: 1} : {}
            };
            if (patch.isSound) ui.isSound = true;
            added.push(name);
        } else if (!ui || !engine) {
                                                                          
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

    if (!uiMoves["Vice Grip"] && uiMoves["Vise Grip"]) {
        uiMoves["Vice Grip"] = {...uiMoves["Vise Grip"]};
        engineMoves.vicegrip = {...engineMoves.visegrip, id: "vicegrip", name: "Vice Grip"};
    }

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
