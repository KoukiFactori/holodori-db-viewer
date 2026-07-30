import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const i18n: Record<string, string> = {}

const files = await readdir('holodori-db-eng-diff');

interface TranslationRecord {
    id: string;
    data: {
        id: string;
        text: string;
    }
}

// Load translation files
for (const file of files.filter(name => name.startsWith('Lang'))) {
    const path = join('holodori-db-eng-diff', file);

    const data = await readFile(
        new URL(path, import.meta.url),
        { 'encoding': 'utf-8' }
    )

    const tr: TranslationRecord[] = JSON.parse(data);
    for (const record of tr) {
        i18n[record.data.id] = record.data.text;
    }
}

interface LiveActiveSkill {
    id: string;
    data: {
        id: string;
    }
}

const liveActiveSkills: LiveActiveSkill[] = await readFile(
    new URL(join('holodori-db-eng-diff', 'LiveActiveSkill.json'), import.meta.url),
    { 'encoding': 'utf-8' }
).then(data => JSON.parse(data))

interface LiveActiveSkillEffect {
    group_id: string;
    number: string;
    data: {
        groupId: string;
        number: string;
        type: string;
        value: string;
        descriptionLangId: string;
    }
}

const liveActiveSkillEffects: LiveActiveSkillEffect[] = await readFile(
    new URL(join('holodori-db-eng-diff', 'LiveActiveSkillEffect.json'), import.meta.url),
    { 'encoding': 'utf-8' }
).then(data => JSON.parse(data))


interface LiveActiveSkillLevel {
    live_active_skill_id: string;
    level: number;
    data: {
        liveActiveSkillId: string;
        level: number;
        liveActiveSkillEffectGroupId: string;
        coolTimeMillisecond: number;
        activationProbabilityPermilMultiply: number;
        effectDurationMillisecond: number;
        descriptionLangId: string;
    }
}

const liveActiveSkillLevels: LiveActiveSkillLevel[] = await readFile(
    new URL(join('holodori-db-eng-diff', 'LiveActiveSkillLevel.json'), import.meta.url),
    { 'encoding': 'utf-8' }
).then(data => JSON.parse(data))

interface ActiveSkillLevel {
    level: number;
    description: string;
    probability: number;
    cooldown: number;
    duration: number;
}

interface ActiveSkill {
    id: string;
    levels: ActiveSkillLevel[]
}

// Merge Active Skills into a simplified structure
const activeSkills: ActiveSkill[] = liveActiveSkills
    .map(skill => {
        const levels: ActiveSkillLevel[] = liveActiveSkillLevels
            .filter(level => level.live_active_skill_id == skill.id)
            .map(level => {
                return {
                    level: level.data.level,
                    description: i18n[level.data.descriptionLangId]!,
                    probability: level.data.activationProbabilityPermilMultiply / 10,
                    cooldown: level.data.coolTimeMillisecond / 1000,
                    duration: level.data.effectDurationMillisecond / 1000,
                }
            });

        return {
            id: skill.id,
            levels: levels,
        }
    })

interface Character {
    id: string;
    data: {
        nameLangId: string;
        shortNameLangId: string;
        nameEng: string;
        shortNameEng: string;
    }
}

const characters: Character[] = await readFile(
    new URL(join('holodori-db-eng-diff', 'Character.json'), import.meta.url),
    { 'encoding': 'utf-8' }
).then(data => JSON.parse(data))

interface Card {
    id: string;
    data: {
        characterId: string;
        nameLangId: string;
        rarity: string;

        performancePermilMultiply: number;
        techniquePermilMultiply: number;
        sensePermilMultiply: number;


        livePassiveSkillId: string;
        liveActiveSkillId: string;
        liveSpecialSkillId: string;
    }
}

const cards: Card[] = await readFile(
    new URL(join('holodori-db-eng-diff', 'Card.json'), import.meta.url),
    { 'encoding': 'utf-8' }
).then(data => JSON.parse(data))

for (const card of cards) {
    const character = characters.find(char => char.id == card.data.characterId);
    console.log(`${i18n[character!.data.nameLangId]} - ${i18n[card.data.nameLangId]}`)

    const activeSkill = activeSkills.find(skill => skill.id == card.data.liveActiveSkillId)!;
    console.log('Active skill:')
    for (const level of activeSkill.levels) {
        console.log(`   [Level ${level.level}]
        Description: ${level.description}
        Probility: ${level.probability}%
        Cooldown: ${level.cooldown}s
        Duration: ${level.duration}s`)
    }

    console.log('---')
}

