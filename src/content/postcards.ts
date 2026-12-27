/**
 * Postcards from Someday: template content.
 * Contributors: add places (with a scene id from src/lib/scenes.ts) or message templates here.
 * Placeholders: {name}, {place}. Keep messages under ~220 characters.
 */
export type SceneId = 'sea' | 'mountain' | 'city' | 'forest' | 'desert' | 'field' | 'lake' | 'night'

export interface Place {
  name: string
  region: string
  scene: SceneId
}

export const PLACES: Record<string, Place[]> = {
  career: [
    { name: 'The Studio on Elm Street', region: 'Someday', scene: 'city' },
    { name: 'The Corner Desk', region: 'Someday', scene: 'field' },
    { name: 'The Launch Party', region: 'Someday', scene: 'night' },
  ],
  money: [
    { name: 'The Quiet Bank Holiday', region: 'Someday', scene: 'lake' },
    { name: 'A Paid-Off Porch', region: 'Someday', scene: 'field' },
    { name: 'The Slow Lane', region: 'Someday', scene: 'desert' },
  ],
  love: [
    { name: 'The Long Table', region: 'Someday', scene: 'field' },
    { name: 'Lantern Street', region: 'Someday', scene: 'night' },
    { name: 'The Seaside Picnic', region: 'Someday', scene: 'sea' },
  ],
  health: [
    { name: 'The Morning Trail', region: 'Someday', scene: 'forest' },
    { name: 'Still Water', region: 'Someday', scene: 'lake' },
    { name: 'The Hill You Climbed', region: 'Someday', scene: 'mountain' },
  ],
  creative: [
    { name: 'The Paper-Strewn Studio', region: 'Someday', scene: 'city' },
    { name: 'The Midnight Sketchbook', region: 'Someday', scene: 'night' },
    { name: 'The Open Mic', region: 'Someday', scene: 'desert' },
  ],
  travel: [
    { name: 'A Harbour Town', region: 'Somewhere warm', scene: 'sea' },
    { name: 'The Mountain Pass', region: 'Somewhere high', scene: 'mountain' },
    { name: 'The Old City', region: 'Somewhere far', scene: 'city' },
    { name: 'Dune Country', region: 'Somewhere wide', scene: 'desert' },
  ],
  learning: [
    { name: 'The Reading Chair', region: 'Someday', scene: 'lake' },
    { name: 'The Lecture You Loved', region: 'Someday', scene: 'city' },
    { name: 'A Notebook Forest', region: 'Someday', scene: 'forest' },
  ],
  peace: [
    { name: 'The Quiet Lake', region: 'Someday', scene: 'lake' },
    { name: 'A Slow Sunday', region: 'Someday', scene: 'field' },
    { name: 'Rain on the Roof', region: 'Someday', scene: 'forest' },
  ],
  adventure: [
    { name: 'The Summit', region: 'Someday', scene: 'mountain' },
    { name: 'Open Water', region: 'Someday', scene: 'sea' },
    { name: 'No Signal Valley', region: 'Someday', scene: 'desert' },
  ],
}

export const MESSAGES = [
  'Dear {name}, I made it to {place}. It turns out the thing you were afraid of was mostly the walk to the door. Keep going.',
  '{name}, you would not believe how calm it is here. I wanted you to know that the waiting was worth it.',
  'Greetings from {place}. I think of you often, standing at the beginning, not sure. You were braver than you felt.',
  'Dear {name}, today I stopped to look at the light for no reason. You taught me that. Thank you.',
  '{name}, nothing here is perfect. It is better: it is ours. Come as you are.',
  'I am writing from {place}. Wish you were here. Actually, you are, in all the small ways you started.',
]

export const BY_INTEREST: Record<string, string[]> = {
  career: ['Work feels like play on good days, and honest on the rest.', 'The first yes mattered more than any of the nos.'],
  money: ['Enough turned out to be a feeling before it was a number.', 'The cushion lets me say no, and that changed everything.'],
  love: ['The right people were closer than the far-away dream.', 'We eat late and stay later.'],
  health: ['My body and I are on the same side now.', 'Mornings are mine again.'],
  creative: ['I finished it. It wasn’t perfect. People loved it anyway.', 'The page stopped being scary.'],
  travel: ['I got lost on purpose and found my favourite street.', 'Everything smells different here. I wrote it all down.'],
  learning: ['I understood it on a Tuesday, in the bath, of all places.', 'There is no finish line, only better questions.'],
  peace: ['I do less and notice more.', 'Quiet is not empty. It is full of everything I skipped.'],
  adventure: ['I was terrified and went anyway. That’s the whole secret.', 'Dirt under my nails and not a single regret.'],
}

export const SIGNOFFS = ['Always yours, Tomorrow', 'With love from Someday', 'See you soon, Future you', 'Yours, in advance', 'Waiting for you, T.']
