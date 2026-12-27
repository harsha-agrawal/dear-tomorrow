/**
 * Receipts from the Future: template content.
 * Contributors: add items, destinations or footers here. No code changes needed.
 * Keep lines short (they print on a narrow strip) and kind.
 */
export interface ReceiptTheme {
  id: string
  label: string
  store: string
  destinations: string[]
  items: string[]
}

export const RECEIPT_THEMES: ReceiptTheme[] = [
  {
    id: 'career',
    label: 'Work I love',
    store: 'THE FUTURE WORKSHOP',
    destinations: ['A desk by a window', 'The studio you built', 'A team that trusts you'],
    items: ['First real client', 'Monday you look forward to', 'Idea that finally shipped', 'Quiet confidence', 'Raise you asked for', 'Mentor who believed in you', 'Project you are proud of', 'Saying no to the wrong thing'],
  },
  {
    id: 'money',
    label: 'Financial independence',
    store: 'SOMEDAY SAVINGS & CO.',
    destinations: ['A paid-off year', 'A cushion that lets you breathe', 'Choices instead of obligations'],
    items: ['Emergency fund, complete', 'Bill paid without a wince', 'First investment', 'Weekend with no price check', 'Debt closed', 'Gift you could afford to give', 'Budget that feels like freedom', 'Slow, boring, steady growth'],
  },
  {
    id: 'love',
    label: 'Relationships',
    store: 'THE HOME-FOR-PEOPLE MARKET',
    destinations: ['A table with room for everyone', 'A long call that ends in laughter', 'Being known'],
    items: ['Honest conversation', 'Friend who stayed', 'Dinner that ran late', 'Apology, accepted', 'Hug without hurry', 'Someone who asks how you really are', 'Boundary, kept kindly', 'Old friend, back in touch'],
  },
  {
    id: 'health',
    label: 'Health',
    store: 'GOOD MORNING PHARMACY OF ENERGY',
    destinations: ['A body that feels like yours', 'A morning with no rush', 'Strength you can feel'],
    items: ['Full night of sleep', 'Walk at golden hour', 'Meal you cooked yourself', 'Stairs without thinking', 'Water, more of it', 'Rest day, no guilt', 'Stretch in the sun', 'Calm resting heartbeat'],
  },
  {
    id: 'creative',
    label: 'Creativity',
    store: 'THE LATE-NIGHT STUDIO SUPPLY',
    destinations: ['A finished thing', 'A shelf with your own work on it', 'A room full of paper'],
    items: ['Sketchbook, filled', 'Song you can play start to finish', 'First audience', 'Draft you stopped fearing', 'Messy first try', 'Idea at 2 a.m.', 'Something you made for no reason', 'Applause you did not expect'],
  },
  {
    id: 'travel',
    label: 'Travel',
    store: 'THE SOMEDAY TRAVEL DEPOT',
    destinations: ['Somewhere the sea is loud', 'A town you cannot pronounce yet', 'A window seat, early train'],
    items: ['Window seat, early train', 'Passport stamp, first of many', 'Street food, correct order', 'Sunrise you stayed up for', 'Wrong turn, best day', 'Postcard you actually sent', 'Language you tried anyway', 'Souvenir that is just a memory'],
  },
  {
    id: 'learning',
    label: 'Learning',
    store: 'CURIOSITY BOOKSHOP & SUPPLY',
    destinations: ['A reading chair', 'A class you were nervous to join', 'A notebook full of questions'],
    items: ['Book finished', 'Concept that finally clicked', 'Question asked out loud', 'Certificate, framed or not', 'New skill, wobbly but real', 'Teacher you remember', 'Project built from scratch', 'Tab you actually read'],
  },
  {
    id: 'peace',
    label: 'Peace',
    store: 'THE QUIET HOUR EXCHANGE',
    destinations: ['A slow Sunday', 'A mind with fewer tabs open', 'A kettle and a blanket'],
    items: ['Deep breath, unhurried', 'Phone left in another room', 'Tea, still warm', 'Worry set down', 'Evening with no plan', 'Window open, rain outside', 'Silence that feels full', 'Forgiving yourself'],
  },
  {
    id: 'adventure',
    label: 'Adventure',
    store: 'WILD HEART OUTFITTERS',
    destinations: ['The top of something', 'A trail with no signal', 'A yes you almost said no to'],
    items: ['Summit, or just the view', 'Cold swim, no regrets', 'Night under open sky', 'Thing you were scared of', 'Map, slightly wrong', 'Sunburn, worth it', 'Stranger turned friend', 'Boots, finally broken in'],
  },
]

export const RECEIPT_FOOTERS = ['THANK YOU FOR BECOMING', 'NO REFUNDS. NO REGRETS.', 'PAID IN FULL BY COURAGE', 'KEEP THIS. IT COUNTS.', 'SEE YOU THERE']

export const QTY = ['x1', 'x1', 'x1', 'x2', 'x3', '1 pc']
