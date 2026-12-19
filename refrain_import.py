#!/usr/bin/env python3
"""Generate ForwardFeed/UNC trainer data from Refrain trainers.party and an ordered JSON manifest.

Usage:
    python refrain_import.py PATH_TO_TRAINERS.PARTY PATH_TO_UNC_DIR

The ordered manifest lives at:
    UNC/src/refrain/data/refrain_trainer_order.json

The script preserves this manifest and regenerates trainersets.js, a TSV audit and warnings.
"""
from __future__ import annotations
import argparse
import csv
import json
import re
from pathlib import Path

STATS = {"HP":"hp", "Atk":"at", "Def":"df", "SpA":"sa", "SpD":"sd", "Spe":"sp"}
LABEL = re.compile(r"^===\s*(TRAINER_[A-Z0-9_]+)\s*===\s*$", re.MULTILINE)


def strip_c_comments(text: str) -> str:
                                                                                  
    return re.sub(r"/\*.*?\*/", "", text, flags=re.S)


def title_enum(value: str, prefix: str) -> str:
    v = value.strip()
    if v.upper().startswith(prefix):
        words = v[len(prefix):].replace('_', ' ').split()
        return ' '.join(w.title() for w in words)
    return v


def stats_line(text: str, default: int) -> dict[str, int]:
    result = {s:default for s in STATS.values()}
    for part in text.split('/'):
        m = re.match(r"^\s*(\d+)\s*(HP|Atk|Def|SpA|SpD|Spe)\s*$", part, re.I)
        if not m:
            raise ValueError(f"Unrecognized IV/EV token: {part!r}")
        key = next(k for k in STATS if k.lower()==m.group(2).lower())
        result[STATS[key]] = int(m.group(1))
    return result


def parse_mon(section: str, trainer_id: str, warnings: list[str]) -> dict:
    lines = [x.strip() for x in section.splitlines() if x.strip()]
    if not lines:
        raise ValueError(f"Empty Pokémon in {trainer_id}")
                                                                            
    species_part, sep, item_part = lines[0].partition(' @ ')
    gender_match = re.search(r' \(([MFN])\)$', species_part)
    gender = gender_match.group(1) if gender_match else None
    if gender_match:
        species_part = species_part[:gender_match.start()]
    nick_match = re.fullmatch(r'(.+?) \(([^()]+)\)', species_part)
    species = nick_match.group(2) if nick_match else species_part
    species = title_enum(species, 'SPECIES_')
                                                                                      
    species_aliases = {'Lycanroc-Midday':'Lycanroc', 'Lycanroc-Day':'Lycanroc'}
    if species in species_aliases:
        warnings.append(f"{trainer_id}: {species} mapped to UNC form {species_aliases[species]} (verify sprite/abilities)")
        species = species_aliases[species]
    mon = {
        'species':species,
        'level':100,
        'nature':'Hardy',
        'ivs':{k:31 for k in STATS.values()},
        'evs':{k:0 for k in STATS.values()},
        'moves':[],
    }
    if gender:
        mon['gender']=gender
    if sep:
        mon['item']=title_enum(item_part,'ITEM_')
    if nick_match:
        mon['nickname']=nick_match.group(1)
    for line in lines[1:]:
        if line.startswith('- '):
            move=title_enum(line[2:],'MOVE_')
                                                                                     
            move_aliases = {'U-Turn':'U-turn', 'U-turn':'U-turn', 'Will O Wisp':'Will-O-Wisp',
                            'Will-O-Wisp':'Will-O-Wisp', 'Soft Boiled':'Soft-Boiled',
                            'Self Destruct':'Self-Destruct', 'Double Edge':'Double-Edge',
                            'Ancientpower':'Ancient Power', 'Thunder Shock':'Thunder Shock'}
            mon['moves'].append(move_aliases.get(move,move))
        elif ':' in line:
            key,value=line.split(':',1); key,value=key.strip().lower(),value.strip()
            if key=='level':mon['level']=int(value)
            elif key=='ability':mon['ability']=title_enum(value,'ABILITY_')
            elif key=='nature':mon['nature']=title_enum(value,'NATURE_')
            elif key=='ivs':mon['ivs']=stats_line(value,31)
            elif key=='evs':mon['evs']=stats_line(value,0)
            elif key=='shiny':mon['shiny']=value.lower() in ('yes','true')
            elif key=='tera type':mon['teraType']=title_enum(value,'TYPE_')
            elif key=='happiness':mon['happiness']=int(value)
            elif key in ('ball','dynamax level','gigantamax'):
                                                                                    
                mon.setdefault('sourceNotes',{})[key]=value
            else:
                warnings.append(f"{trainer_id}/{species}: Unhandled Pokémon field {key}: {value}")
        else:
            warnings.append(f"{trainer_id}/{species}: Unrecognized line: {line}")
                                                                           
                                                                         
                                                                              
    if 'Hidden Power' in mon['moves']:
        hp_types = ('Fighting', 'Flying', 'Poison', 'Ground', 'Rock', 'Bug',
                    'Ghost', 'Steel', 'Fire', 'Water', 'Grass', 'Electric',
                    'Psychic', 'Ice', 'Dragon', 'Dark')
        hp_order = ('hp', 'at', 'df', 'sp', 'sa', 'sd')
        hp_bits = sum((mon['ivs'][stat] & 1) << bit for bit, stat in enumerate(hp_order))
        hp_type = hp_types[(hp_bits * 15) // 63]
        mon['moves'] = [('Hidden Power ' + hp_type) if move == 'Hidden Power'
                        else move for move in mon['moves']]
    if not mon['moves']:
        warnings.append(f"{trainer_id}/{species}: No explicit moves: requires level-up learnset lookup")
    if len(mon['moves'])>4:
        warnings.append(f"{trainer_id}/{species}: {len(mon['moves'])} moves; UNC supports at most 4")
    return mon


def parse_party(text: str) -> dict[str, dict]:
    text=strip_c_comments(text)
    labels=list(LABEL.finditer(text))
    result={}
    for i,match in enumerate(labels):
        trainer_id=match.group(1)
        body=text[match.end():labels[i+1].start() if i+1<len(labels) else len(text)].strip()
        sections=re.split(r"\n\s*\n",body)
        header={}
        for line in sections[0].splitlines():
            if ':' in line:
                k,v=line.split(':',1)
                header[k.strip().lower()]=v.strip()
        pokemon_sections=[s for s in sections[1:] if s.strip()]
        result[trainer_id]={'header':header,'sections':pokemon_sections}
    return result


def make_trainer_name(trainer_id: str, h: dict, display_name: str | None) -> str:
    if display_name:return display_name
    cl=h.get('class','Pkmn Trainer').strip()
    name=h.get('name','').strip()
    if not name:raise ValueError(f'{trainer_id}: blank Name: field')
                                                                                       
    if cl.lower().endswith(name.lower()):return cl
    return f"{cl} {name.title()}"


def generate(party_path:Path,unc_root:Path,order_path:Path | None=None):
    party=parse_party(party_path.read_text(encoding='utf-8-sig'))
    target=unc_root/'src'/'refrain'/'data'
    target.mkdir(parents=True,exist_ok=True)
    manifest_path=order_path or target/'refrain_trainer_order.json'
    manifest=json.loads(manifest_path.read_text(encoding='utf-8'))
    entries=[{'trn':'Player','mons':[]}]
    warnings=[]
    audit=[]
    all_referenced=[]
    for event_num,e in enumerate(manifest['encounters'],1):
        rows=[]; team=[]; source_names=[]; src_ids=[]
        for row_num,row in enumerate(e['rows'],1):
            ids=row['trainerIds']
            assert 1<=len(ids)<=2, (event_num,row)
            first_index=len(team);slots=[];lead_indices=[]
            for k,tid in enumerate(ids):
                if tid not in party:raise ValueError(f"Missing trainer ID: {tid} at encounter #{event_num}")
                if k:slots.append(None)
                dat=party[tid];h=dat['header'];parts=dat['sections']
                explicit=row.get('displayNames',{})
                name=make_trainer_name(tid,h,explicit.get(tid))
                source_names.append(name)
                src_ids.append(tid)
                if not parts:raise ValueError(f"{tid}: No Pokemon found")
                lead_indices.append(len(team))
                for mon_section in parts:
                    mon=parse_mon(mon_section,tid,warnings)
                    slots.append(len(team));team.append(mon)
                audit.append({'encounter':event_num,'row':row_num,'battle_format':row['format'],
                              'trainer_id':tid,'name':name,'pokemon':len(parts),'levels':','.join(str(m['level']) for m in team[lead_indices[-1]:])})
                all_referenced.append(tid)
            if row['format']=='split-double' and len(ids)!=2:
                raise ValueError(f"Encounter {event_num}: split-double requires exactly two trainerIds")
            if row['format']!='split-double' and len(ids)!=1:
                raise ValueError(f"Encounter {event_num}: {row['format']} requires exactly one trainerId")
            if row['format']=='true-double' and len(parts)<2:
                warnings.append(f"{ids[0]}: marked true double but only one Pokémon")
            if row['format']=='true-double' and not party[ids[0]]['header'].get('double battle','').lower() == 'yes':
                warnings.append(f"{ids[0]}: manifest marks true double while source Double Battle is not Yes")
            rows.append({'label':' + '.join(make_trainer_name(tid,party[tid]['header'],row.get('displayNames',{}).get(tid)) for tid in ids),
                         'format':row['format'],
                         'sourceTrainerIds':ids,
                         'slots':slots,
                         'leads':lead_indices if row['format']=='split-double' else ([first_index,first_index+1] if row['format']=='true-double' and len(team)>first_index+1 else [first_index]),
                         'field':row.get('field',{}),
                         'note':row.get('note','')})
        title=e.get('name') or ((' + '.join(source_names) if len(src_ids)>1 else source_names[0]) if len(rows)==1 else ' → '.join(source_names))
        entries.append({'trn':title,'mons':team,'refrainRows':rows,
                        'refrainType':'gauntlet' if len(rows)>1 else rows[0]['format'],
                        'sourceTrainerIds':src_ids})
    if len(set(all_referenced))!=len(all_referenced):
        raise ValueError('Duplicate trainer ID(s) in manifest: '+str([x for x in set(all_referenced) if all_referenced.count(x)>1]))
    dataset='// Generated from Refrain trainers.party. Do not edit by hand.\n'+'var TRAINER_DEX = '+json.dumps(entries,indent=2,ensure_ascii=False)+';\n'
    (target/'trainersets.js').write_text(dataset,encoding='utf-8')
    (target/'trainer_import_warnings.txt').write_text('\n'.join(warnings)+('\n' if warnings else 'No parser warnings.\n'),encoding='utf-8')
    with (target/'trainer_import_audit.tsv').open('w',encoding='utf-8',newline='') as f:
        w=csv.DictWriter(f,fieldnames=['encounter','row','battle_format','trainer_id','name','pokemon','levels'],delimiter='\t')
        w.writeheader();w.writerows(audit)
    print(f"Imported {len(entries)-1} encounters, {len(rows)} rows in last, {len(all_referenced)} trainer parties, {sum(len(x['mons']) for x in entries)} Pokémon.")
    print(f"Files saved in: {target}")
    print(f"Warnings: {len(warnings)}")
    if warnings:
        print('First warnings:',*warnings[:15],sep='\n  ')
    return entries,warnings


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('party',type=Path,help='Path to trainers.party')
    ap.add_argument('unc',type=Path,help='Root of cloned UNC repository')
    ap.add_argument('--order',type=Path,help='Optional custom manifest location')
    args=ap.parse_args()
    generate(args.party,args.unc,args.order)
if __name__=='__main__':main()
