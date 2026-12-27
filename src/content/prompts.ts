/** Daily prompts for the Diary and the Camera. Add your own; keep them gentle and answerable in a line. */
export const DIARY_PROMPTS = [
  'What is one small thing that went right today?',
  'What would you tell yourself a year ago?',
  'What are you quietly proud of this week?',
  'What do you want more of tomorrow?',
  'Who made today easier?',
  'What are you carrying that you could set down?',
  'What did you notice today that you usually miss?',
  'Describe the version of you who is already doing this.',
  'What is one brave thing you could do in ten minutes?',
  'What are you grateful for that has nothing to do with achievement?',
]

export const CAMERA_PROMPTS = [
  'Something that made you feel like yourself',
  'A place you want to remember',
  'The light right now',
  'Something small you did for your future',
  'Someone or something you love',
  'Where you are on the way to somewhere',
  'A thing that is ordinary today and will be precious later',
]

export const FILTERS = {
  none: { label: 'Plain', css: 'none' },
  warm: { label: 'Warm', css: 'sepia(.35) saturate(1.15) contrast(1.02) brightness(1.03)' },
  fade: { label: 'Faded', css: 'contrast(.88) brightness(1.08) saturate(.8)' },
  mono: { label: 'Mono', css: 'grayscale(1) contrast(1.05)' },
  dusk: { label: 'Dusk', css: 'sepia(.2) hue-rotate(-12deg) saturate(1.1) brightness(.95)' },
} as const
export type FilterId = keyof typeof FILTERS
