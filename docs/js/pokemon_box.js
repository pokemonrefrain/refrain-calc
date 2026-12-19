class BasicBox{
    constructor(panel, props){
        this.panel = panel
        this.props = props
        this.field_row1 = panel.find(".row1")
        this.field_row2= panel.find(".row2")
        this.mainBox = panel.find(".main")
        this.idToNode = []
    }
    get monRow1(){return this.field_row1.children().eq(0).attr("data-id")}
    get monRow2(){return this.field_row2.children().eq(0).attr("data-id")}
    get rowActiveMon(){
        return this.panel.find('[data-id="'+ this.props.select +'"]').parent().hasClass("row1") ? 1 : 2 
    }
    fullRebox(){
        this.idToNode = []
        const pokeList = this.props.trainer.mons
        this.field_row1.text("")
        this.field_row2.text("")

        if (pokeList.constructor.name !== "Array") {
            this.addBoxed(pokeList)
            return
        }
        
        for (const index in pokeList){
            var poke = pokeList[index]
            this.addBoxed(poke, index)
        }
    }
    addBoxed(poke2box, id, optBox) {
        if (!poke2box) return
        if (!optBox) optBox = this.mainBox;
        var newPoke = document.createElement("img");
        newPoke.src = getSrcImgPokemon(poke2box.species);
        newPoke.dataset.title = poke2box.species + " : " + this.props.trainerName;
        newPoke.dataset.id = poke2box.species + ";" + this.props.trainerName + ";" + id;
        newPoke.addEventListener("dragstart", dragstart_handler);
        newPoke.addEventListener("click", ()=>{this.iconMonClicked(id, newPoke.dataset.id)});
        optBox.append(newPoke);
        this.idToNode.push(newPoke)
        return newPoke
    }
    iconMonClicked(pokeID, selection){
        if (this.props.pokeID != pokeID){
            this.props.select = selection
        }
    }
    changeTrainer() {
        this.fullRebox()
    }
    reboxToMain() {
        for (const img of this.idToNode){
            this.mainBox.append(img)
        }
    }
}
               
class PlayerBox extends BasicBox{
    constructor(panel, props){
        super(panel, props)
        this.field_trash = panel.find('.trashzone')
        this.btn_remove = panel.find('#trash-pok')
        this.btn_clearAll = panel.find('#clearSets')
        this.btn_show_cc = panel.find('.show-cc')
        this.btn_hide_cc = panel.find('.hide-cc')
        this.btn_explanation = panel.find('.info-cc')
        this.field_explanation = panel.find('.info-cc-field')
        this.isColorCodingOn = false;
        this.setup()
        
    }
    setup(){
        $('#rebox').click(()=>{this.reboxToMain()});
        $('#trash-pok').click(()=>{this.trashPokemon()});
        $('#clearSets').click(()=>{this.clearAll()});
        $('#save-change').click(()=>{this.saveTrainerPokemon()});
        this.btn_show_cc.click(()=>{
            this.btn_hide_cc.show()
            this.btn_explanation.show()
            this.btn_show_cc.hide()
            this.isColorCodingOn = true
            this.props.colorCoding()
        })
        this.btn_hide_cc.click(()=>{
            this.btn_show_cc.show()
            this.btn_hide_cc.hide()
            this.btn_explanation.hide()
            this.field_explanation.hide()
            this.isColorCodingOn = false
            for (const pokeImg of this.idToNode){
                pokeImg.className = "";
            }
        })
        this.btn_explanation.click(()=>{
            this.field_explanation.toggle("hidden")
        })
    }
    trashPokemon() {
        const maybeMultiple = this.field_trash.children();
        if (maybeMultiple.length == 0) {
            return;                    
        }
        const numberPKM = maybeMultiple.length > 1 ? maybeMultiple.length + " Pokemon(s)" : "this Pokemon";
        if (!confirm("do you really want to remove " + numberPKM + "?")) {
            return;
        }
        const indexes = Array.from(
            maybeMultiple,
            img => this.idToNode.indexOf(img)
        )
            .filter(i => i >= 0)
            .sort((a, b) => b - a);

        for (const index of indexes) {
            this.idToNode[index].remove();
            this.idToNode.splice(index, 1);
            this.props.trainer.mons.splice(index, 1);
        }

        this.field_trash.text("");

                                                
        this.idToNode.forEach((img, i) => {
            img.dataset.id =
                this.props.trainer.mons[i].species + ";Player;" + i;

            img.classList.remove(
                "refrain-player-slot-one",
                "refrain-player-slot-two"
            );
        });

        this.refrainPlayerSlots = {one: null, two: null};

        localStorage.setItem(
            GameName + "playerdex",
            JSON.stringify(this.props.trainer.mons)
        );

                                                          
        const selection = this.idToNode.length
            ? this.idToNode[0].dataset.id
            : getPlayerOptions()[0].id;

        if (this.props.select === selection)
            this.props.setPanel();
        else
            this.props.select = selection;

        if (this.idToNode.length)
            this.idToNode[0].click();
    }
    clearAll() {
        if (!confirm("Clear all imported player Pokemon? This cannot be undone.")) return;

        const wasBoxSelection = this.props.isBoxSelection;
        const species = this.props.pokemonName;

        setdex[0].mons.length = 0;
        localStorage.removeItem(GameName + "playerdex");

        this.idToNode.forEach(img => { if (img) img.remove(); });
        this.panel.find("img[data-id]").remove();
        this.idToNode = [];
        this.refrainPlayerSlots = {one: null, two: null};

        $("#save-change").prop("hidden", true);

        if (wasBoxSelection) {
            this.props.select = pokedex[species] ? species : getPlayerOptions()[0].id;
        } else {
            calcGateway.calcTrigger();
        }
    }
    saveTrainerPokemon() {
        if (!this.props.isBoxSelection) return;

        var pokeName = this.props.pokemonName;
        var trainerName = this.props.trainerName|| null
        var pokeID = this.props.pokeID || 0;
        var poke = addSets(ExportPokemon(this.props));
        if (!trainerName) dispatchPlayerMon(poke);
        this.props.trainer.mons[pokeID] = poke[0];
        localStorage.setItem(GameName + "playerdex", JSON.stringify(window.setdex[0].mons));
    
        $("#save-change").prop("hidden", true);
        if (!trainerName) return;
        var boxedImg = this.idToNode[pokeID];
        boxedImg.src = getSrcImgPokemon(pokeName);
        boxedImg.dataset.id = pokeName + ";" + trainerName + ";" + pokeID;
    }
}

              
class TrainerBox extends BasicBox{
    constructor(panel, props){
        super(panel, props)
        this.field_prev = panel.find('#previous-trainer')
        this.field_next = panel.find('#next-trainer')
        this.field_reset = panel.find('#reset-trainer')
        this.field_rematch = panel.find('#rematches')
        this.field_alternative = panel.find('#alternatives')
        this.field_selected;
                             

        this.setup()
    }
    setup() {
        this.field_prev.click(()=>{
            this.selectTrainer(Math.max(+this.props.trainerID - 1,1))
        })
        this.field_next.click(()=>{
            this.selectTrainer(Math.min(+this.props.trainerID + 1,setdex.length))
        })  
        this.field_reset.click(()=>{
            if (confirm("This will delete all your pokemons and make you going back to the first trainer, this cannot be undone")) {
                setdex[0].mons = [];
                localStorage.removeItem(GameName + "playerdex")
                const boxes = this.panel.find(".box-poke")
                for (var i = 0; i < boxes.length; i++) {
                    boxes[i].innerText = "";
                }
                P2.trainerID = -1;                                                
                this.selectTrainer(1);
            }
        })
    }
                        
    get selected(){return this.field_selected}
    set selected(node){
        if(this.field_selected) this.field_selected.removeClass("selectedButton")
        this.field_selected = node
        this.field_selected.addClass("selectedButton")
    }
                 
    changeTrainer() {
        this.fullRebox()
        this.rematchAlternativeShow()
    }
    selectTrainer(id) {
        this.props.trainerID = id
                                                  
        if (this.props.trainer && this.props.trainer.swp) {
            this.props.trainer.mons = this.props.trainer.swp;
            delete this.props.trainer.swp;
            delete this.props.trainer.flagid;
        }
        
        if ($('#field-reset-on').prop("checked")) clearField();
        if (+localStorage.getItem("p-notes") && this.props.trainerID != 0) savePNotes(this.props.select);
        this.props.select = id
        if (+localStorage.getItem("p-notes") && this.props.trainerID != 0) restorePNotes(this.props.select);
        critsResets(this.props.panel);
        localStorage.setItem(GameName + "trainer", id);
    }
    iconMonClicked(pokeID, selection){
        if (this.props.pokeID != pokeID){
            if (+localStorage.getItem("p-notes") && this.props.trainerID != 0) savePNotes(this.props.select);
            this.props.select = selection
            if (+localStorage.getItem("p-notes") && this.props.trainerID != 0) restorePNotes(this.props.select);
        }
    }
                                           
    trainerTeamChange(flag, ev){
        this.selected = $(ev.target)
        var id = ev.target.dataset.id
        if (!flag) return
        const trn = this.props.trainer
        switch(flag){
            case "alt":
                                                     
                if (trn.swp){
                    trn.mons = trn.swp;
                    delete trn.swp;
                    delete trn.flagid
                }
                                                                                         
                if (!trn.trnswp){
                    trn.trnswp = {
                        trn : trn.trn,
                        mons : trn.mons,
                        rem : trn.rem,
                    }
                }
                                                                                   
                                                                                                                     
                                                                                                                                           
                                                                  
                if (id == -1){
                    trn.trn = trn.trnswp.trn
                    trn.mons = trn.trnswp.mons
                    trn.rem = trn.trnswp.rem
                    delete trn.trnswp
                    delete trn.flagid
                } else {
                    var alt = trn.alt[id];
                    trn.trn = alt.trn;
                    trn.mons = alt.mons;
                    trn.rem = alt.rem;
                    trn.flagid = flag + ";" + id;
                }
                break;
            case "rem":
                if (!trn.swp){
                    trn.swp = trn.mons;
                }
                trn.mons = trn[flag][id];
                trn.flagid = flag + ";" + id
                break;
            case "insane":
                if (!trn.swp){
                    trn.swp = trn.mons;
                }
                trn.mons = trn[flag];
                trn.flagid = flag + ";" + id
                break;
            case "mons":
                if (trn.swp){
                    trn.mons = trn.swp;
                    delete trn.swp;
                    delete trn.flagid;
                }
                break;
            default:
                return
        }
	    this.fullRebox()
        this.props.select = this.monRow1
    }
    generateButton(text, flag, id){
        const newBtn = document.createElement("button");
        newBtn.innerText = text;
        if (!isNaN(id)) newBtn.dataset.id = id
        newBtn.onclick = (ev)=>{this.trainerTeamChange(flag, ev)};
        return newBtn
    }
    rematchAlternativeShow(){
        const trainer = this.props.trainer
        if (!trainer) return
                 
        if (trainer.rem){
            this.field_rematch.show()
            this.field_rematch.text("Rematches :")
            const baseBtn = this.generateButton("Base", "mons")
            this.field_rematch.append(baseBtn)
            this.selected = $(baseBtn); 
            var rems = trainer.rem
            for(var i = 0; i < rems.length; i++){
                this.field_rematch.append(this.generateButton(i + 1, "rem", i))
            }
        } else{
            this.field_rematch.hide()
        }
                                
        if (!trainer.insane && !trainer.alt){
            this.field_alternative.hide()
            return
        }
        this.field_alternative.show()
        this.field_alternative.text("Alternatives :")
        if(trainer.insane){
            const baseBtn = this.generateButton("Base", "mons")
            this.field_alternative.append(baseBtn)
            this.selected = $(baseBtn); 
            this.field_alternative.append(this.generateButton("Elite", "insane"))
        }
        
        if (trainer.alt){
            this.field_alternative.append(this.generateButton(this.props.trainerName, "alt", -1))
            for(var i = 0; i < trainer.alt.length; i++){
                this.field_alternative.append(this.generateButton(this.props.trainer.alt[i].trn, "alt", i))
            }
        }
    }
}