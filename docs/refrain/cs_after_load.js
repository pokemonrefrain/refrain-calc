
/*
 * Pokemon Refrain - Gauntlet Row Display
 *
 * Display each battle in a gauntlet on its own row.
 * This script does not modify weather, terrain, or battle format.
 */

(function () {
    "use strict";

    window.REFRAIN_GAUNTLET_VERSION = "1.0";

    // 1. Add the styling for separate trainer rows.
    const style = document.createElement("style");

    style.textContent = `
        .box-poke.refrain-original-hidden {
            display: none !important;
        }

        .refrain-gauntlet {
            display: block !important;
            width: 100%;
            margin: 8px 0;
        }

        .refrain-gauntlet-battle {
            display: block !important;
            width: 100%;
            padding: 8px 4px;
            border-top: 1px solid #666;
            box-sizing: border-box;
        }

        .refrain-gauntlet-heading {
            display: block;
            font-weight: bold;
            font-size: 12px;
            margin-bottom: 5px;
        }

        .refrain-gauntlet-icons {
            display: flex;
            flex-direction: row;
            flex-wrap: wrap;
            align-items: center;
            gap: 5px;
        }

        .refrain-gauntlet-icons img {
            display: block;
            width: 40px;
            height: 40px;
            object-fit: contain;
            cursor: pointer;
            box-sizing: border-box;
            border: 2px solid transparent;
            border-radius: 4px;
        }

        .refrain-gauntlet-icons img.refrain-active {
            border-color: #e4bf6a;
        }

        /* Empty slot separating two trainers in a split double */
.refrain-gauntlet-gap {
    display: inline-block;
    width: 20px;
    height: 40px;
    flex: 0 0 20px;
    border: none;
    background: transparent;
    box-sizing: border-box;
}

   `;

    document.head.appendChild(style);

    // 2. Draw all battles in a gauntlet.
    function drawGauntlet(box) {

        const area = box.panel[0];
        const trainer = box.props.trainer;

        // Remove the previous trainer's custom layout.
        const previous = area.querySelector(".refrain-gauntlet");

        if (previous) {
            previous.remove();
        }

        // Restore UNC's normal display by default.
        box.field_row1.removeClass("refrain-original-hidden");
        box.field_row2.removeClass("refrain-original-hidden");

// Use custom rendering for gauntlets AND split doubles.
if (!trainer || !Array.isArray(trainer.refrainRows)) {
    return;
}

const isGauntlet = trainer.refrainRows.length > 1;

const isDoubleBattle = trainer.refrainRows.some(
    row =>
        row.format === "split-double" ||
        row.format === "true-double"
);

if (!isGauntlet && !isDoubleBattle) {
    return;
}

        const container = document.createElement("div");
        container.className = "refrain-gauntlet";

        // Each refrainRows entry represents one battle.
        trainer.refrainRows.forEach((row, rowIndex) => {

            const section = document.createElement("section");
            section.className = "refrain-gauntlet-battle";

            // Trainer name above each row.
            const heading = document.createElement("div");
            heading.className = "refrain-gauntlet-heading";
            heading.textContent =
                "Battle " + (rowIndex + 1) + ": " + row.label;

            section.appendChild(heading);

            // Horizontal list of Pokemon.
            const icons = document.createElement("div");
            icons.className = "refrain-gauntlet-icons";

row.slots.forEach(monIndex => {

    // Split doubles use null to mark the boundary
    // between two independent trainer parties.
    if (monIndex === null) {
        const gap = document.createElement("span");

        gap.className = "refrain-gauntlet-gap";
        gap.title = "Separate trainer parties";
        gap.setAttribute("aria-hidden", "true");

        icons.appendChild(gap);
        return;
    }

    const mon = trainer.mons[monIndex];
    if (!mon) return;

                const image = document.createElement("img");
                image.src = getSrcImgPokemon(mon.species);
                image.alt = mon.species;
                image.title = mon.species + " - Lv. " + mon.level;
                image.dataset.monIndex = monIndex;

                // Clicking the icon selects that Pokemon.
                image.addEventListener("click", function () {

                    icons.closest(".refrain-gauntlet")
                        .querySelectorAll(".refrain-active")
                        .forEach(el => el.classList.remove("refrain-active"));

                    image.classList.add("refrain-active");

                    const selection =
                        mon.species + ";" + trainer.trn + ";" + monIndex;

                    box.iconMonClicked(monIndex, selection);
                });

                icons.appendChild(image);
            });

            section.appendChild(icons);
            container.appendChild(section);
        });

        // Insert the new layout underneath UNC's original box.
        const dropzone = area.querySelector(".dropzone");

        if (!dropzone) {
            console.error("Refrain: Opposing team box not found.");
            return;
        }

        dropzone.insertAdjacentElement("afterend", container);

        // Hide the original sprites, but keep them in the DOM.
        // UNC still uses them internally for damage calculations.
        box.field_row1.addClass("refrain-original-hidden");
        box.field_row2.addClass("refrain-original-hidden");
    }

    // 3. Run our drawing function whenever the trainer changes.
    const originalChangeTrainer = TrainerBox.prototype.changeTrainer;

    TrainerBox.prototype.changeTrainer = function () {
        originalChangeTrainer.call(this);
        drawGauntlet(this);
    };

    console.info("Refrain gauntlet display v1.0 loaded");
})();


/*
 * Pokemon Refrain - Trainer Field Navigation
 *
 * Reset field conditions when navigating between trainers.
 * Apply the battle format, terrain, and weather specified
 * in the imported trainer-order data.
 */

(function () {
    "use strict";

    const originalSelectTrainer = TrainerBox.prototype.selectTrainer;
    const originalIconMonClicked = TrainerBox.prototype.iconMonClicked;

    function applyEncounterField(box, rowIndex) {
        const trainer = box.props.trainer;
        const row = trainer && trainer.refrainRows &&
                    trainer.refrainRows[rowIndex];

        const fieldPanel = document.querySelector("fieldset.field-info");

        if (!row || !fieldPanel) return;

        // Reset ALL center-panel field controls.
        // This includes weather, terrain, screens, hazards,
        // Leech Seed, Ruin abilities, Gravity, and both sides.
        fieldPanel.querySelectorAll(
            'input[type="checkbox"], input[type="radio"]'
        ).forEach(input => {
            input.checked = false;
        });

        // Restore zero Spikes on both sides.
        ["spikesL0", "spikesR0", "gscClear"].forEach(id => {
            const input = document.getElementById(id);
            if (input) input.checked = true;
        });

        // Automatically select Singles or Doubles.
        const isDouble =
            row.format === "true-double" ||
            row.format === "split-double";

        const formatButton = document.getElementById(
            isDouble ? "doubles-format" : "singles-format"
        );

        if (formatButton) formatButton.click();

        // Apply terrain from the trainer-order document.
        const terrain = row.field && row.field.terrain;

        if (terrain) {
            const terrainButton = Array.from(
                fieldPanel.querySelectorAll('input[name="terrain"]')
            ).find(input => input.value === terrain);

            if (terrainButton) terrainButton.click();
        }

        // Apply weather from the trainer-order document.
        // UNC has duplicate weather IDs for older generations,
        // so explicitly select the Generation 9 controls.
        const weather = (row.field && row.field.weather) || "";

        const weatherButton = Array.from(
            fieldPanel.querySelectorAll('input[name="weather"]')
        ).find(input =>
            input.value === weather &&
            input.closest(".gen-specific.g9")
        );

        if (weatherButton) {
            weatherButton.click();
        } else {
            console.warn(
                "Refrain: unsupported weather",
                weather,
                trainer.trn
            );
        }
    }

    // Called by Next / Previous Trainer and initial trainer loading.
    TrainerBox.prototype.selectTrainer = function (id) {
        const validId = Math.min(
            Math.max(Number(id), 1),
            setdex.length - 1
        );

        originalSelectTrainer.call(this, validId);

        this.refrainActiveRowIndex = 0;
        applyEncounterField(this, 0);
    };

    // Gauntlets can contain both singles and doubles.
    // Reapply the appropriate conditions when changing rows.
    TrainerBox.prototype.iconMonClicked = function (monIndex, selection) {
        const trainer = this.props.trainer;

        const rowIndex =
            trainer && Array.isArray(trainer.refrainRows)
                ? trainer.refrainRows.findIndex(
                    row => row.slots.includes(Number(monIndex))
                )
                : -1;

        originalIconMonClicked.call(this, monIndex, selection);

        if (
            rowIndex !== -1 &&
            rowIndex !== this.refrainActiveRowIndex
        ) {
            this.refrainActiveRowIndex = rowIndex;
            applyEncounterField(this, rowIndex);
        }
    };

    window.REFRAIN_FIELD_NAV_VERSION = "1.0";

    console.info("Refrain trainer field reset 1.0 loaded");
})();


/*
 * Refrain Opponent Slots
 *
 * Left-click:  AI Slot 1 (upper results)
 * Right-click: AI Slot 2 (lower results)
 */

(function () {
    "use strict";

    const oldChangeTrainer = TrainerBox.prototype.changeTrainer;

    // Highlight which Pokemon occupies each AI slot.
    const style = document.createElement("style");

    style.textContent = `
        .refrain-gauntlet-icons img.refrain-slot-one {
            outline: 2px solid #e4bf6a;
            outline-offset: -2px;
        }

        .refrain-gauntlet-icons img.refrain-slot-two {
            outline: 2px solid #74b9ff;
            outline-offset: -2px;
        }
    `;

    document.head.appendChild(style);

    function getBattleInfo(box, rowIndex) {
        const trainer = box.props.trainer;
        const row = trainer && trainer.refrainRows &&
                    trainer.refrainRows[rowIndex];

        if (!row) return null;

        const ids = row.slots.filter(id =>
            Number.isInteger(id) && box.idToNode[id]
        );

        if (!ids.length) return null;

        return {
            trainer: trainer,
            rowIndex: rowIndex,
            ids: ids,
            isDouble:
                row.format === "true-double" ||
                row.format === "split-double"
        };
    }

    function syncSlots(box) {
        const current = box.refrainOpponentSlots;
        if (!current) return;

        // Keep UNC's original sprite elements in the DOM.
        // Put every Pokemon in row 1 initially.
        box.idToNode.forEach(img => {
            if (img) box.field_row1.append(img);
        });

        const slotOne = box.idToNode[current.one];

        const slotTwo = current.two === null
            ? null
            : box.idToNode[current.two];

        // UNC calculates using the first sprite in each row.
        if (slotOne) box.field_row1.prepend(slotOne);

        if (current.isDouble && slotTwo) {
            box.field_row2.append(slotTwo);
        }

        // Mark selected slots on the visible trainer sprites.
        const visible = box.panel[0].querySelector(
            ".refrain-gauntlet"
        );

        if (!visible) return;

        visible.querySelectorAll(
            ".refrain-gauntlet-icons img"
        ).forEach(img => {
            const id = Number(img.dataset.monIndex);

            img.classList.remove(
                "refrain-active",
                "refrain-slot-one",
                "refrain-slot-two"
            );

            if (id === current.one) {
                img.classList.add("refrain-slot-one");
                img.title = img.alt + " - AI Slot 1";
            }

            if (current.isDouble && id === current.two) {
                img.classList.add("refrain-slot-two");
                img.title = img.alt + " - AI Slot 2";
            }
        });
    }

    function selectOpponent(box, rowIndex, monIndex, slot) {
        const info = getBattleInfo(box, rowIndex);

        if (!info || !info.ids.includes(monIndex)) return;

        let current = box.refrainOpponentSlots;

        // When changing gauntlet battles, start with that
        // battle's first two Pokemon.
        if (!current ||
            current.trainer !== info.trainer ||
            current.rowIndex !== rowIndex) {

            current = {
                trainer: info.trainer,
                rowIndex: rowIndex,
                one: info.ids[0],
                two: info.isDouble && info.ids.length > 1
                    ? info.ids[1]
                    : null,
                isDouble: info.isDouble
            };
        }

        if (slot === 2 &&
            current.isDouble &&
            info.ids.length > 1) {

            // RIGHT CLICK: assign AI Slot 2.
            if (monIndex === current.one) {
                current.one = current.two !== null
                    ? current.two
                    : info.ids.find(id => id !== monIndex);
            }

            current.two = monIndex;

        } else {

            // LEFT CLICK: assign AI Slot 1.
            if (monIndex === current.two) {
                current.two = current.one;
            }

            current.one = monIndex;
        }

        // Never assign one Pokemon to both AI slots.
        if (!current.isDouble) current.two = null;

        if (current.one === current.two) {
            current.two = info.ids.find(
                id => id !== current.one
            ) ?? null;
        }

        box.refrainOpponentSlots = current;

        // Keep the normal right-side Pokemon editor on Slot 1.
        // Our existing gauntlet handler also updates field
        // conditions when this changes the current battle.
        const firstImage = box.idToNode[current.one];

        if (firstImage &&
            box.props.select !== firstImage.dataset.id) {

            box.iconMonClicked(
                current.one,
                firstImage.dataset.id
            );
        }

        // Reorder backing sprites after the panel updates.
        syncSlots(box);

        if (typeof calcGateway !== "undefined") {
            calcGateway.calcTrigger();
        }
    }

    // Initialize both slots on each newly loaded trainer.
    TrainerBox.prototype.changeTrainer = function () {
        oldChangeTrainer.apply(this, arguments);

        this.refrainOpponentSlots = null;

        if (!this.panel[0].querySelector(".refrain-gauntlet")) {
            return;
        }

        const info = getBattleInfo(this, 0);
        if (!info) return;

        this.refrainOpponentSlots = {
            trainer: info.trainer,
            rowIndex: 0,
            one: info.ids[0],
            two: info.isDouble && info.ids.length > 1
                ? info.ids[1]
                : null,
            isDouble: info.isDouble
        };

        syncSlots(this);
    };

    // Intercept the existing sprite-click handler so we can
    // assign a specific slot instead of merely selecting a mon.
    function handleSprite(event, slot) {
        const sprite = event.target.closest &&
            event.target.closest(".refrain-gauntlet-icons img");

        if (!sprite) return;

        if (event.type === "click" && event.button !== 0) {
            return;
        }

        event.preventDefault();
        event.stopImmediatePropagation();

        const battle = sprite.closest(
            ".refrain-gauntlet-battle"
        );

        const container = sprite.closest(
            ".refrain-gauntlet"
        );

        if (!battle || !container || !window.P2 || !P2.box) {
            return;
        }

        const rowIndex = Array.prototype.indexOf.call(
            container.children,
            battle
        );

        const monIndex = Number(sprite.dataset.monIndex);

        selectOpponent(
            P2.box,
            rowIndex,
            monIndex,
            slot
        );
    }

    document.addEventListener(
        "click",
        event => handleSprite(event, 1),
        true
    );

    document.addEventListener(
        "contextmenu",
        event => handleSprite(event, 2),
        true
    );

    // UNC moves all backing sprites into the first row
    // whenever the battle format changes. Restore the
    // custom assignments immediately afterward.
    $("#singles-format, #doubles-format").on(
        "click.refrainSlots",
        function () {
            if (window.P2 && P2.box) {
                syncSlots(P2.box);
            }
        }
    );

    window.REFRAIN_OPPONENT_SLOTS_VERSION = "1.0";

    console.info("Refrain opponent slot controls loaded");
})();

/*
 * Pokemon Refrain - Player slots and Team/Box controls (v2)
 *
 * - Team is storage, not the active-calculation slot list.
 * - Next/Previous returns all Team sprites to Box and clears both selections.
 * - Singles: left click = yellow calculation slot; right click = Team/Box toggle.
 * - Doubles: left click = yellow slot 1; right click = blue slot 2.
 * - Keep the existing paired Doubles damage calculation override.
 */
(function () {
    "use strict";

    const style = document.createElement("style");
    style.textContent = `
        .player-type-box .box-poke img.refrain-player-slot-one {
            outline: 2px solid #e4bf6a;
            outline-offset: -2px;
        }
        .player-type-box .box-poke img.refrain-player-slot-two {
            outline: 2px solid #74b9ff;
            outline-offset: -2px;
        }
        .player-type-box .box-poke.row1 {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 4px;
            min-height: 40px;
        }
        /* The actual Team storage area is row1; row2 is unused. */
        .player-type-box .box-poke.row2 {
            display: none !important;
        }
    `;
    document.head.appendChild(style);

    function isDoubleBattle() {
        return $("#doubles-format").prop("checked") === true;
    }

    function getPlayerSlots(box) {
        // An EXPLICIT {one:null,two:null} represents a cleared selection.
        // It must NOT reinitialize from P1.select after Next/Previous.
        if (!box.refrainPlayerSlots) {
            const active = box.idToNode.findIndex(
                img => img && img.dataset.id === P1.select
            );
            box.refrainPlayerSlots = {
                one: active >= 0 ? active : null,
                two: null
            };
        }

        const slots = box.refrainPlayerSlots;
        if (slots.one !== null && !box.idToNode[slots.one]) {
            slots.one = null;
        }
        if (slots.two !== null && !box.idToNode[slots.two]) {
            slots.two = null;
        }
        if (slots.one !== null && slots.one === slots.two) {
            slots.two = null;
        }
        return slots;
    }

    function consolidateTeam(box) {
        // Older versions kept the second active player in a hidden row.
        // Bring those sprites back into the unrestricted Team container.
        box.field_row2.children("img[data-id]").appendTo(box.field_row1);
    }

    function updatePlayerDisplay(box) {
        consolidateTeam(box);
        const slots = getPlayerSlots(box);

        box.idToNode.forEach(img => {
            if (!img) return;
            img.classList.remove(
                "refrain-player-slot-one", "refrain-player-slot-two"
            );
        });

        const first = slots.one === null ? null : box.idToNode[slots.one];
        const second = slots.two === null ? null : box.idToNode[slots.two];

        if (first) {
            first.classList.add("refrain-player-slot-one");
            first.title = "Player Slot 1 - Left Click";
        }
        // No blue highlight at all in Singles.
        if (isDoubleBattle() && second) {
            second.classList.add("refrain-player-slot-two");
            second.title = "Player Slot 2 - Right Click";
        }
    }

    function toggleTeamBox(box, image) {
        consolidateTeam(box);
        const team = box.field_row1[0];
        const teamDropzone = team && team.closest(".dropzone");
        const mainBox = box.mainBox[0];
        if (!teamDropzone || !mainBox) return;

        // Right-click anywhere in Team -> Box; right-click any Box -> Team.
        if (teamDropzone.contains(image)) {
            mainBox.appendChild(image);
        } else {
            team.appendChild(image);
        }
        // Storage changes never change the calculation slot assignments.
        updatePlayerDisplay(box);
    }

    function selectPlayerSlot(monIndex, slotNumber) {
        const box = P1.box;
        const image = box.idToNode[monIndex];
        if (!image) return;

        if (!isDoubleBattle() && slotNumber === 2) {
            toggleTeamBox(box, image);
            return;
        }
        if (slotNumber === 2 && box.idToNode.filter(Boolean).length < 2) {
            return;
        }

        const slots = getPlayerSlots(box);
        if (slotNumber === 1) {
            // If this was Slot 2, swap instead of selecting the same mon twice.
            if (monIndex === slots.two) slots.two = slots.one;
            slots.one = monIndex;
        } else {
            if (monIndex === slots.one) {
                const replacement = slots.two !== null
                    ? slots.two
                    : box.idToNode.findIndex((img, i) => img && i !== monIndex);
                slots.one = replacement >= 0 ? replacement : null;
            }
            slots.two = monIndex;
        }

        updatePlayerDisplay(box);
        if (slotNumber === 1) {
            // Only Slot 1 drives the single player editor.
            if (P1.select !== image.dataset.id) {
                box.iconMonClicked(monIndex, image.dataset.id);
            } else {
                calcGateway.calcTrigger();
            }
        } else {
            calcGateway.calcTrigger();
        }
    }

    function resetPlayerOnTrainerNavigation() {
        if (typeof P1 === "undefined" || !P1 || !P1.box) return;
        const box = P1.box;
        consolidateTeam(box);

        const team = box.field_row1[0];
        const teamDropzone = team && team.closest(".dropzone");
        const mainBox = box.mainBox[0];
        if (teamDropzone && mainBox) {
            // Include any sprite accidentally dropped directly into the
            // Team dropzone rather than into the underlying .row1 element.
            Array.from(teamDropzone.querySelectorAll("img[data-id]"))
                .forEach(img => mainBox.appendChild(img));
        }

        box.refrainPlayerSlots = {one: null, two: null};
        box.idToNode.forEach(img => {
            if (!img) return;
            img.classList.remove(
                "refrain-player-slot-one", "refrain-player-slot-two"
            );
        });
    }

    // Capture phase is intentional: run BEFORE UNC's Next/Previous handlers.
    // This also works when the previous trainer ID has already been mutated.
    document.addEventListener("click", function (event) {
        if (event.target.closest("#next-trainer, #previous-trainer")) {
            resetPlayerOnTrainerNavigation();
            return;
        }

        const image = event.target.closest(
            ".player-type-box .box-poke img[data-id]"
        );
        if (!image || event.button !== 0 ||
            typeof P1 === "undefined" || !P1 || !P1.box) return;

        const index = P1.box.idToNode.indexOf(image);
        if (index < 0) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        selectPlayerSlot(index, 1);
    }, true);

    document.addEventListener("contextmenu", function (event) {
        const image = event.target.closest(
            ".player-type-box .box-poke img[data-id]"
        );
        if (!image || typeof P1 === "undefined" || !P1 || !P1.box) {
            return;
        }
        const index = P1.box.idToNode.indexOf(image);
        if (index < 0) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        selectPlayerSlot(index, 2);
    }, true);

    // If an older drag handler inserts an image directly into Team's
    // dropzone, normalize it into the single Team storage row.
    document.addEventListener("drop", function (event) {
        if (typeof P1 === "undefined" || !P1 || !P1.box) return;
        const box = P1.box;
        const team = box.field_row1[0];
        const zone = team && team.closest(".dropzone");
        if (!zone || !zone.contains(event.target)) return;
        zone.querySelectorAll(":scope > img[data-id]").forEach(img => {
            team.appendChild(img);
        });
    });

    // Center-format changes, including automatic gauntlet row changes,
    // should never show a blue player highlight in Singles.
    $("#singles-format, #doubles-format").on(
        "click.refrainPlayerSlots",
        function () {
            if (typeof P1 === "undefined" || !P1 || !P1.box) return;
            const slots = P1.box.refrainPlayerSlots;
            if (!isDoubleBattle() && slots) slots.two = null;
            updatePlayerDisplay(P1.box);
        }
    );

    /* Keep the previously implemented paired doubles calculations. */
    const originalPrepareDouble = CalcGateway.prototype.prepareDouble;

    CalcGateway.prototype.prepareDouble = function (...args) {
        const player = P1.box.refrainPlayerSlots;
        const opponent = P2.box.refrainOpponentSlots;

        if (!player || !opponent ||
            player.one === null || player.two === null ||
            opponent.one === null || opponent.two === null ||
            !$("#doubles-format").prop("checked") ||
            !$("#double-two").prop("checked")) {
            return originalPrepareDouble.apply(this, args);
        }

        const playerNodes = [
            P1.box.idToNode[player.one], P1.box.idToNode[player.two]
        ];
        const opponentNodes = [
            P2.box.idToNode[opponent.one], P2.box.idToNode[opponent.two]
        ];
        if ([...playerNodes, ...opponentNodes].some(node => !node)) {
            return originalPrepareDouble.apply(this, args);
        }

        const previousPlayer = P1.select;
        const previousOpponent = P2.select;
        const controls = Array.from(document.querySelectorAll(
            "fieldset.field-info input[type='checkbox'], " +
            "fieldset.field-info input[type='radio']"
        ));
        const checked = controls.map(input => input.checked);

        function restoreField() {
            controls.forEach((input, i) => { input.checked = checked[i]; });
        }

        try {
            function makePokemon(panel, image) {
                panel.select = image.dataset.id;
                restoreField();
                return panel.createPokemon();
            }

            const player1 = makePokemon(P1, playerNodes[0]);
            const player2 = makePokemon(P1, playerNodes[1]);
            const ai1 = makePokemon(P2, opponentNodes[0]);
            const ai2 = makePokemon(P2, opponentNodes[1]);
            restoreField();

            this.display.display(this.performCalculations(player1, ai1, ai2)[0]);
            this.display2.display(this.performCalculations(player2, ai2, ai1)[0]);
        } finally {
            P1.select = previousPlayer;
            P2.select = previousOpponent;
            restoreField();
        }
    };

    window.REFRAIN_PLAYER_SLOTS_VERSION = "2.0";
    console.info("Refrain player slot/team navigation controls v2.0 loaded");
})();

/* BEGIN REFRAIN INVENTORY SINGLE-PASTE V1.3 */
/*
 * Refrain inventory single-paste integration v1.3
 * Injected at the END of src/refrain/cs_after_load.js; never overwrite existing
 * doubles / gauntlet / trainer handlers.
 *
 * One paste into UNC's EXISTING Pokemon import-zone and click its EXISTING
 * Import button. The Lua exporter appends ===REFRAIN_ITEMS_V1=== metadata.
 * This handler strips the metadata BEFORE UNC's existing addSets() sees it.
 */
(function () {
    "use strict";

    if (window.REFRAIN_INVENTORY_SYNC_VERSION) return;
    window.REFRAIN_INVENTORY_SYNC_VERSION = "1.3";

    const START = "===REFRAIN_ITEMS_V1===";
    const END = "===END_REFRAIN_ITEMS===";
    const STORE = (typeof GameName !== "undefined" ? String(GameName) : "refrain") + "_inventory_v1";
    const FALLBACK_ICON = "../img/none.png";

    function normalizedName(s) {
        return String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    }

    function validateRecord(record) {
        if (!record || typeof record !== "object") return false;
        if (!["Berries", "Held Items", "Items", "Party"].includes(record.source)) return false;
        if (typeof record.name !== "string" || record.name.length < 1 || record.name.length > 80 || /[|\r\n<>]/.test(record.name)) return false;
        return Number.isInteger(record.quantity) && record.quantity >= 1 && record.quantity <= 65535;
    }

    function parseCombinedExport(raw) {
        const lines = String(raw || "").replace(/\r\n?/g, "\n").split("\n");
        const start = lines.findIndex(line => line.trim() === START);
        const end = lines.findIndex(line => line.trim() === END);
        if (start < 0 && end < 0) {
            // Plain Showdown imports continue to work without any changes.
            return null;
        }
        if (start < 0 || end <= start || lines.findIndex((s, i) => i > start && s.trim() === START) !== -1 ||
            lines.some((line, i) => i > end && line.trim() !== "")) {
            throw new Error("The Refrain inventory section is incomplete or duplicated. Copy the entire mGBA export again.");
        }
        const records = [];
        for (const line of lines.slice(start + 1, end)) {
            if (!line.trim()) continue;
            const pieces = line.trim().split("|");
            if (pieces.length !== 4 || pieces[0] !== "I") {
                throw new Error("Invalid Refrain inventory line: " + line.slice(0, 100));
            }
            const record = { source: pieces[1], name: pieces[2], quantity: Number(pieces[3]) };
            if (!validateRecord(record) || !/^[1-9][0-9]*$/.test(pieces[3])) {
                throw new Error("Invalid inventory entry: " + line.slice(0, 100));
            }
            records.push(record);
        }
        if (records.length > 1000) throw new Error("Too many inventory entries; refusing a damaged export.");
        const pokemon = lines.slice(0, start).join("\n").trimEnd();
        if (!pokemon) throw new Error("Inventory metadata was found, but the Pokémon export is empty.");
        return {pokemon, records};
    }

    let currentInventory = null;
    try {
        const saved = JSON.parse(localStorage.getItem(STORE));
        if (saved && saved.version === 1 && Array.isArray(saved.records) &&
            saved.records.length <= 1000 && saved.records.every(validateRecord)) {
            currentInventory = saved.records;
        }
    } catch (err) {
        console.warn("Refrain: saved inventory ignored:", err);
    }

    function iconCatalog() {
        const result = new Map();
        if (typeof BATTLE_ITEMS_MAPS === "undefined") return result;
        for (const values of Object.values(BATTLE_ITEMS_MAPS)) {
            if (values instanceof Map) {
                for (const [name, path] of values) {
                    result.set(normalizedName(name), path);
                }
            } else if (Array.isArray(values)) {
                for (const pair of values) {
                    if (Array.isArray(pair) && pair.length >= 2) {
                        result.set(normalizedName(pair[0]), pair[1]);
                    }
                }
            }
        }
        return result;
    }

    function displayName(name, select) {
        if (!select || !select.options) return null;
        const target = normalizedName(name);
        // Prefer the actual option value, not the text/icon's source name.
        for (const option of select.options) {
            if (normalizedName(option.value) === target || normalizedName(option.textContent) === target) {
                return {value: option.value, text: option.textContent};
            }
        }
        return null;
    }

    function inventoryGroups(records) {
        const merged = new Map();
        for (const item of records) {
            const key = normalizedName(item.name);
            if (!key) continue;
            if (!merged.has(key)) merged.set(key, {name: item.name, quantity: 0, sources: {}});
            const target = merged.get(key);
            target.quantity += item.quantity;
            target.sources[item.source] = (target.sources[item.source] || 0) + item.quantity;
        }
        const groups = {"Held Items": [], "Berries": [], "Party Equipped": []};
        for (const item of merged.values()) {
            const hasBerry = item.sources.Berries > 0;
            const hasHeld = item.sources["Held Items"] > 0 || item.sources.Items > 0;
            const group = hasBerry ? "Berries" : hasHeld ? "Held Items" : "Party Equipped";
            groups[group].push(item);
        }
        for (const items of Object.values(groups)) {
            items.sort((a,b) => a.name.localeCompare(b.name));
        }
        return groups;
    }

    function installStyle() {
        if (document.getElementById("refrain-inventory-css")) return;
        const style = document.createElement("style");
        style.id = "refrain-inventory-css";
        style.textContent = `
          #item-box-body .refrain-inventory-grid { display:flex; flex-wrap:wrap; gap:7px; padding:5px 2px 10px; }
          #item-box-body .refrain-inventory-entry { display:flex; align-items:center; flex-direction:column; position:relative; min-width:43px; max-width:70px; }
          #item-box-body .refrain-inventory-entry img { width:37px; height:37px; object-fit:contain; cursor:pointer; }
          #item-box-body .refrain-inventory-entry img:focus { outline:2px solid #e4bf6a; }
          #item-box-body .refrain-inventory-entry .refrain-inventory-count { font-size:11px; font-weight:bold; line-height:14px; }
          #item-box-body .refrain-inventory-entry.refrain-item-unsupported { opacity:.46; }
          #item-box-body .refrain-inventory-entry.refrain-item-unsupported img { cursor:not-allowed; }
          #item-box-body .refrain-inventory-notice { padding:5px; font-size:12px; opacity:.85; }
        `;
        document.head.appendChild(style);
    }

    function renderInventory() {
        const root = document.getElementById("item-box-body");
        if (!root) return;
        installStyle();
        root.textContent = "";
        const select = document.getElementById("itemL1");
        const icons = iconCatalog();
        const groups = inventoryGroups(currentInventory || []);
        let shown = 0, unsupported = 0;
        for (const [label, items] of Object.entries(groups)) {
            if (!items.length) continue;
            const legend = document.createElement("legend");
            legend.textContent = label;
            root.appendChild(legend);
            const grid = document.createElement("div");
            grid.className = "refrain-inventory-grid";
            for (const entry of items) {
                const option = displayName(entry.name, select);
                const holder = document.createElement("span");
                holder.className = "refrain-inventory-entry";
                const details = Object.entries(entry.sources).map(([source,count]) => `${source}: ${count}`).join(", ");
                holder.title = entry.name + " — " + details;
                const img = document.createElement("img");
                img.className = "ic";
                img.alt = entry.name;
                img.dataset.id = option ? option.value : "";
                const imagePath = icons.get(normalizedName(entry.name));
                img.src = imagePath ? "https://raw.githubusercontent.com/msikma/pokesprite/master/items/" + imagePath + ".png" : FALLBACK_ICON;
                img.onerror = function () { this.onerror = null; this.src = FALLBACK_ICON; };
                if (option) {
                    img.tabIndex = 0;
                    const equip = () => {
                        // This is a calculator choice only; never decrement snapshot counts.
                        if (typeof $ === "function") $(select).val(option.value).trigger("change");
                        else { select.value = option.value; select.dispatchEvent(new Event("change", {bubbles:true})); }
                        if (typeof saveTrigger === "function") saveTrigger({originalEvent:{isTrusted:true}});
                    };
                    img.addEventListener("click", equip);
                    img.addEventListener("keydown", e => {
                        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); equip(); }
                    });
                } else {
                    unsupported++;
                    holder.classList.add("refrain-item-unsupported");
                    holder.title += " — not available in the calculator item dropdown";
                }
                const qty = document.createElement("span");
                qty.className = "refrain-inventory-count";
                qty.textContent = "×" + entry.quantity;
                holder.appendChild(img);
                holder.appendChild(qty);
                grid.appendChild(holder);
                shown++;
            }
            root.appendChild(grid);
        }
        if (!shown) {
            const empty = document.createElement("div");
            empty.className = "refrain-inventory-notice";
            empty.textContent = "No items found in the exported Held Items/Berries pockets or equipped on the active party.";
            root.appendChild(empty);
        } else if (unsupported) {
            const notice = document.createElement("div");
            notice.className = "refrain-inventory-notice";
            notice.textContent = unsupported + " item(s) cannot be assigned because they are absent from UNC's item dropdown.";
            root.appendChild(notice);
        }
    }

    // Don't affect the original UNC bag until the user imports a combined
    // Refrain export. Keep its function signature/public name unchanged.
    const oldPopulate = (typeof populateItemBox === "function") ? populateItemBox : null;
    if (!oldPopulate) {
        console.error("Refrain inventory: populateItemBox() not found; verify UNC script order.");
    } else {
        window.populateItemBox = function () {
            if (currentInventory === null) return oldPopulate.apply(this, arguments);
            return renderInventory();
        };
    }

    function apply(records) {
        if (!records.every(validateRecord) || records.length > 1000) throw new Error("Invalid inventory data");
        // A complete new export is authoritative. Do not merge stale items.
        const next = {version: 1, records: records};
        localStorage.setItem(STORE, JSON.stringify(next));
        currentInventory = records;
        if (typeof populateItemBox === "function") populateItemBox();
        console.info("Refrain inventory updated:", records.length, "source/item entries");
    }

    document.addEventListener("click", function (event) {
        const button = event.target && event.target.closest ? event.target.closest("#import") : null;
        if (!button) return;
        const textarea = document.getElementById("import-zone");
        if (!textarea) return;
        let parsed;
        try {
            parsed = parseCombinedExport(textarea.value);
        } catch (err) {
            event.preventDefault();
            event.stopImmediatePropagation();
            console.error("Refrain inventory import stopped:", err);
            alert("Refrain inventory import: " + err.message);
            return;
        }
        if (parsed === null) return;
        // Capture phase runs BEFORE the existing jQuery click handler, so
        // addSets() receives ONLY its normal Pokemon Showdown format.
        try {
            apply(parsed.records);
            textarea.value = parsed.pokemon;
        } catch (err) {
            event.preventDefault();
            event.stopImmediatePropagation();
            console.error("Refrain inventory import stopped:", err);
            alert("Refrain inventory import: " + err.message);
        }
    }, true);

    // Public diagnostic, optional; players never need to type commands.
    window.RefrainInventorySync = {
        parse: parseCombinedExport,
        count: () => currentInventory === null ? null : currentInventory.length,
        /* REFRAIN V1.5 INVENTORY API */
        clear: () => {
            // Persist an EMPTY snapshot, not a missing snapshot: the original
            // UNC bag catalog must not reappear after reloading the calculator.
            const empty = [];
            localStorage.setItem(STORE, JSON.stringify({version: 1, records: empty}));
            currentInventory = empty;
            if (typeof populateItemBox === "function") populateItemBox();
        },
        refresh: () => typeof populateItemBox === "function" && populateItemBox(),
    };
    console.info("Refrain inventory single-paste sync v1.3 loaded");
})();
/* END REFRAIN INVENTORY SINGLE-PASTE V1.3 */

/* BEGIN REFRAIN IMPORT CLEAR V1.4 */
/* Refrain: clear the existing Import/Export textarea after Import.
 * Loaded from cs_after_load.js; uses the bubbling phase so UNC's existing
 * Import handler runs first and v1.3 inventory parsing runs in capture first.
 * No effect on the separate item bag, trainer navigation, or doubles state.
 */
(function () {
    "use strict";
    if (window.REFRAIN_IMPORT_CLEAR_VERSION) return;
    window.REFRAIN_IMPORT_CLEAR_VERSION = "1.0";

    document.addEventListener("click", function (event) {
        const target = event.target;
        const button = target && typeof target.closest === "function"
            ? target.closest("#import")
            : null;
        if (!button || event.defaultPrevented) return;

        // The default UNC importer has already read the textarea at this point.
        const textarea = document.getElementById("import-zone");
        if (textarea) textarea.value = "";
    }, false);
})();
/* END REFRAIN IMPORT CLEAR V1.4 */
