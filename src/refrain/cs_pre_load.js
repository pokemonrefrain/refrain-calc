
                                            

                         
calc.SPECIES[9]["Brionne"].types = ["Water", "Fairy"];
SPECIES_BY_ID[9]["brionne"].types = ["Water", "Fairy"];

                          
calc.SPECIES[9]["Floragato"].types = ["Grass", "Dark"];
SPECIES_BY_ID[9]["floragato"].types = ["Grass", "Dark"];

                          
calc.SPECIES[9]["Braixen"].types = ["Fire", "Psychic"];
SPECIES_BY_ID[9]["braixen"].types = ["Fire", "Psychic"];

                          
calc.SPECIES[9]["Quaxwell"].types = ["Water", "Fighting"];
SPECIES_BY_ID[9]["quaxwell"].types = ["Water", "Fighting"];

                                               

                                                          
calc.SPECIES[9]["Raichu-Alola"].bs.at = 70;
calc.SPECIES[9]["Raichu-Alola"].bs.sa = 110;

SPECIES_BY_ID[9]["raichualola"].baseStats.atk = 70;
SPECIES_BY_ID[9]["raichualola"].baseStats.spa = 110;

                             
calc.SPECIES[9]["Azumarill"].bs.at = 65;

SPECIES_BY_ID[9]["azumarill"].baseStats.atk = 65;

                                                               
                                              
                                                               
(function () {
    const name = "Scrafty-Mega";
    const id = "scraftymega";

    const rawSpecies = calc.SPECIES[9];
    const liveSpecies = SPECIES_BY_ID[9];

    const baseStats = {
        hp: 65,
        at: 130,
        df: 135,
        sa: 55,
        sd: 135,
        sp: 68
    };

                                
    rawSpecies[name] = {
        ...rawSpecies["Scrafty"],
        baseSpecies: "Scrafty",
        bs: { ...baseStats },
        types: ["Dark", "Fighting"],
        abilities: { 0: "Intimidate" },
        weightkg: 31
    };

    delete rawSpecies[name].otherFormes;

                                           
    liveSpecies[id] = {
        ...liveSpecies["scrafty"],
        name: name,
        id: id,
        baseSpecies: "Scrafty",
        baseStats: {
            hp: baseStats.hp,
            atk: baseStats.at,
            def: baseStats.df,
            spa: baseStats.sa,
            spd: baseStats.sd,
            spe: baseStats.sp
        },
        types: ["Dark", "Fighting"],
        abilities: { 0: "Intimidate" },
        weightkg: 31
    };

    delete liveSpecies[id].otherFormes;

                                                  
    rawSpecies["Scrafty"].otherFormes = [
        ...new Set([
            ...(rawSpecies["Scrafty"].otherFormes || []),
            name
        ])
    ];

    liveSpecies["scrafty"].otherFormes = [
        ...new Set([
            ...(liveSpecies["scrafty"].otherFormes || []),
            name
        ])
    ];

    console.log("Refrain: Mega Scrafty registered.");
})();

(function () {
    const name = "Scraftinite";
    if (!calc.ITEMS[9].includes(name)) calc.ITEMS[9].push(name);
    calc.MEGA_STONES[name] = "Scrafty";
    ITEMS_BY_ID[9].scraftinite = {
        kind: "Item", id: "scraftinite", name: name, megaEvolves: "Scrafty"
    };
})();
