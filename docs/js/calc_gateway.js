                                                                                                   
   

class CalcGateway{
    constructor(){
        this.speFinal = [null,null,null]
        this.damageResults = new Array(4)
        this.timeoutCalc = false;
        this.isGateClosed = false;
        this.display = new CalcResults($('.move-result-group').eq(0), $('.main-result-group').eq(0))
        this.display2 = new CalcResults($('.move-result-group').eq(1), $('.main-result-group').eq(1))
        this.setup()
       
    }
    setup() {
        $(document).on("change keyup drop", ".calc-trigger", () => this.calcTrigger());
        $(document).on("click", ".ic, #double-one, #double-two", () => this.calcTrigger());
    }

    calcTrigger() {
        if (this.isGateClosed || this.timeoutCalc) return;
        this.timeoutCalc = true;
        queueMicrotask(() => {
            this.timeoutCalc = false;
            this.launchCalculation();
        });
    }

    showModifiedSpeeds(p1, p2, field) {
        const left = p1.clone();
        const right = p2.clone();
        this.checkStatBoost(left, right);
        const move = new calc.Move(gen, "(No Move)");
        const leftResult = calc.calculate(gen, left, right, move, field);
        const rightResult = calc.calculate(gen, right, left, move, field.clone().swap());
        P1.stats.spFinal = leftResult.attacker.stats.spe;
        P2.stats.spFinal = rightResult.attacker.stats.spe;
    }

    pokemonForSelection(panel, selection) {
        if (panel.select === selection) return panel.createPokemon();

        const original = panel.select;
        const previousStatus = panel.lastManualStatus;
        const fields = Array.from(panel.panel[0].querySelectorAll("input, select"));
        const values = fields.map(el => ({
            value: el.value, checked: el.checked, disabled: el.disabled,
            hidden: el.hidden, style: el.getAttribute("style"), dataSet: el.getAttribute("data-set")
        }));
        const displayFields = Array.from(panel.panel[0].querySelectorAll(
            ".total, .max-hp, .berry-hp, .select2-chosen"
        ));
        const displayValues = displayFields.map(el => el.textContent);
        const hpField = panel.stats.field_maxHP[0];
        const previousMax = hpField.getAttribute("data-prev");
        const hpBar = panel.stats.field_hpBar[0];
        const hpClass = hpBar.className;
        const hpStyle = hpBar.getAttribute("style");
        const saveButton = document.getElementById("save-change");
        const saveHidden = saveButton.hidden;
        const controls = Array.from(document.querySelectorAll(
            "fieldset.field-info input[type='checkbox'], fieldset.field-info input[type='radio']"
        ));
        const checked = controls.map(el => el.checked);

        try {
            panel.select = selection;
            controls.forEach((el, i) => { el.checked = checked[i]; });
            return panel.createPokemon();
        } finally {
            panel.select = original;
            fields.forEach((el, i) => {
                el.value = values[i].value;
                if ("checked" in el) el.checked = values[i].checked;
                el.disabled = values[i].disabled;
                el.hidden = values[i].hidden;
                for (const [attribute, value] of [["style", values[i].style], ["data-set", values[i].dataSet]]) {
                    if (value === null) el.removeAttribute(attribute);
                    else el.setAttribute(attribute, value);
                }
            });
            displayFields.forEach((el, i) => { el.textContent = displayValues[i]; });
            panel.lastManualStatus = previousStatus;
            if (previousMax === null) hpField.removeAttribute("data-prev");
            else hpField.setAttribute("data-prev", previousMax);
            hpBar.className = hpClass;
            if (hpStyle === null) hpBar.removeAttribute("style");
            else hpBar.setAttribute("style", hpStyle);
            saveButton.hidden = saveHidden;
            controls.forEach((el, i) => { el.checked = checked[i]; });
        }
    }

    prepareDouble(topActive, topInactive, bot) {
        const p1 = P1.createPokemon();
        const p2 = this.pokemonForSelection(P2, topActive || topInactive);
        const p3 = this.pokemonForSelection(P2, bot);
        const result = this.performCalculations(p1, p2, p3);
        this.display.display(result[0]);
        this.display2.display(result[1]);
    }

    prepareSingle() {
        const p1 = P1.createPokemon();
        const p2 = P2.createPokemon();
        const result = this.performCalculations(p1, p2);
        this.display.display(result[0]);
    }

    launchCalculation() {
        if (this.isGateClosed || !P1 || !P2 ||
            !pokedex[P1.pokemonName] || !pokedex[P2.pokemonName]) return;

        this.isGateClosed = true;
        try {
            this.showModifiedSpeeds(P1.createPokemon(), P2.createPokemon(), createField());

            if ($("#doubles-format").prop("checked")) {
                const row1 = P2.box.monRow1;
                const row2 = P2.box.monRow2;
                const active = P2.select;

                if (row1 && row2) {
                    if (row1 === active || (row2 !== active && P2.box.rowActiveMon === 1)) {
                        this.prepareDouble(active, null, row2);
                    } else {
                        this.prepareDouble(null, row1, active);
                    }
                } else {
                    this.prepareSingle();
                }
            } else {
                this.prepareSingle();
            }
            P1.colorCoding();
        } finally {
            this.isGateClosed = false;
        }
    }

    performCalculations(p1, p2, p3, double) {
        var damageResults = new Array(2)
        double = double ? 2 : 0;
        var p1field = createField();
        var p2field = p1field.clone().swap();
        var p1Save = p1.clone()                                     
        damageResults = this.calculateAllMoves(gen, p1, p1field, p2, p2field, double, p3);
        p1 = damageResults[0][0].attacker;
        p2 = damageResults[1][0].attacker;
        p1.maxDamages = [];
        p2.maxDamages = [];
        var fastestSide = p1.stats.spe > p2.stats.spe ? 0 : p1.stats.spe === p2.stats.spe ? "tie" : 1;
        var highLowRoll = [[0, 0, 0],[0, 0, 0]]                                              
        var highestPrio = [[0, -7],[0, -7]];                            
        var result, maxDamage;
        var zProtectAlerted = false;
        for (var i = 0; i < 4; i++) {
                 
            result = damageResults[0][i];
            
            maxDamage = result.range()[1] * p1.moves[i].hits;
            if (!zProtectAlerted && maxDamage > 0 && (p1.item || "").indexOf(" Z") === -1 && p1field.defenderSide.isProtected && p1.moves[i].isZ) {
                alert('Although only possible while hacking, Z-Moves fully damage through protect without a Z-Crystal');
                zProtectAlerted = true;
            }
            var lowRoll = result.damage[0] || result.damage
            var highRoll = result.damage[15] || result.damage
            if (highLowRoll[0][2] < highRoll) {
                highLowRoll[0]=[i, lowRoll, highRoll]
            }
            if (highestPrio[0][1] < (result.move.priority || -7)){
                highestPrio[0] = [i, result.move.priority]
            }

                 
            result = damageResults[1][i];
            maxDamage = result.range()[1] * p2.moves[i].hits;
            if (!zProtectAlerted && maxDamage > 0 && (p2.item || "").indexOf(" Z") === -1 && p2field.defenderSide.isProtected && p2.moves[i].isZ) {
                alert('Although only possible while hacking, Z-Moves fully damage through protect without a Z-Crystal');
                zProtectAlerted = true;
            }
            
            var lowRoll = result.damage[0] || result.damage
            var highRoll = result.damage[15] || result.damage
            if (highLowRoll[1][2] < highRoll) {
                highLowRoll[1] = [i, lowRoll, highRoll]
            }
            if (highestPrio[1][1] < (result.move.priority || -7)) {
                highestPrio[1] = [i, result.move.priority]
            }
        }

        if (!double && p3){
            return [    
                {
                    fastestSide: fastestSide,
                    result: damageResults,
                    highLowRoll: highLowRoll,
                    highestPrio: highestPrio,
                }, 
                this.performCalculations(p1Save, p3, p2, true)[0]
            ];
        }
        return [{
            fastestSide: fastestSide,
            result: damageResults,
            highLowRoll: highLowRoll,
            highestPrio: highestPrio,
        }]
    }
    checkStatBoost(p1, p2) {
        if ($('#StatBoostL').prop("checked")) {
            for (var stat in p1.boosts) {
                if (stat === 'hp') continue;
                p1.boosts[stat] = Math.min(6, p1.boosts[stat] + 1);
            }
        }
        if ($('#StatBoostR').prop("checked")) {
            for (var stat in p2.boosts) {
                if (stat === 'hp') continue;
                p2.boosts[stat] = Math.min(6, p2.boosts[stat] + 1);
            }
        }
    }   
    calculateAllMoves(gen, p1, p1field, p2, p2field, double, pP3) {
        var warning
        if (double) {
            warning = document.getElementById('warning2')
        } else {
            warning = document.getElementById('warning')
        }
        this.checkStatBoost(p1, p2);
        var results = [[], []];
        for (var i = 0; i < 4; i++) {
            results[0][i] = calc.calculate(gen, p1, p2, p1.moves[i], p1field, pP3);
            results[1][i] = calc.calculate(gen, p2, p1, p2.moves[i], p2field);
        }
        return results;
    }
    activeAbilityStatsBoost(source){
                        
                                
        
        var stat2boost
        if (source.hasActiveAbility('Let\'s Roll')) {
            stat2boost = "df"
        }
        var wonderRoomActive = $('#wonderroom').prop('checked')
        if (source.hasActiveAbility('Majestic Moth')) {
            stat2boost = this.getHighestStat(source, wonderRoomActive)
        }
        if (source.hasActiveAbility('Sea Guardian') && $('#rain').prop('checked')) {
            stat2boost = this.getHighestStat(source, wonderRoomActive)
        }
        if (source.hasActiveAbility('Sun Worship') && $('#sun').prop('checked')) {
            stat2boost = this.getHighestStat(source, wonderRoomActive)
        }
        console.log(source)
    }
    getHighestStat(source, wonderRoomActive) {
        let def = source.stats.def;
        let spd = source.stats.spd;
                                                   
        if (wonderRoomActive) [def, spd] = [spd, def];
        let highestStats = 'atk';
        let highest = source.stats.atk;
        for (const stat of LEGACY_STATS[gen]) {
        if (stat === 'hp') continue;
        if (source.stats[stat] > highest) {
            highestStats = stat;
            highest = source.stats[stat];
        }
        }
        switch (highestStats){
            case "atk": return 'at'
            case "def": return 'df'
            case "spa": return 'sp'
            case "spd": return 'sd'
            case "spe": return 'sp'
        }
    }
}