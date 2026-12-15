// Pokémon Refrain - Custom Base Stats

(function () {
    const customStats = {
        "Azumarill": {
            hp: 100,
            at: 65,
            df: 80,
            sa: 50,
            sd: 80,
            sp: 50
        },

        "Raichu-Alola": {
            hp: 60,
            at: 70,
            df: 50,
            sa: 110,
            sd: 85,
            sp: 110
        }
    };

    for (const [name, stats] of Object.entries(customStats)) {
        const id = name.toLowerCase().replace(/[^a-z0-9]/g, "");

        if (!calc.SPECIES[9][name] || !SPECIES_BY_ID[9][id]) {
            console.error("Refrain: Species not found:", name);
            continue;
        }

        // Update the calculator's UI data.
        calc.SPECIES[9][name].bs = { ...stats };

        // Update the actual damage calculation engine.
        SPECIES_BY_ID[9][id].baseStats = {
            hp: stats.hp,
            atk: stats.at,
            def: stats.df,
            spa: stats.sa,
            spd: stats.sd,
            spe: stats.sp
        };
    }
})();