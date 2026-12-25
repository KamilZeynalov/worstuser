import { german, arabic, azerbaijani, spanish } from './words.js';

const DESK = { width: 1280, height: 800 };
const PHONE = { width: 390, height: 780 };

/**
 * A persona is a visitor plus one honest condition.
 *   text      vocabulary to rewrite the copy with
 *   zoom      grow all text
 *   numbers   inflate figures
 *   comparedWith  screen for the "before" side, if it differs
 *   angry     { kind: 'quote' } for findings this visitor has an opinion on
 *   api       'empty' | 'offline': what JSON requests return
 *   images    false: no picture ever arrives
 *   vision    'achromatopsia': see the page without colour
 *   slow      milliseconds that pictures, fonts and data arrive late
 *   dark      ask for the dark version of the page
 *   keyboard  walk the page with Tab
 *   mutate    your own function, runs in the page (see docs in README)
 */
export const personas = [
  { id: 'klaus', name: 'Klaus-Maximilian', trait: 'German words, and a 44-letter name', viewport: DESK, text: german,
    happy: 'My whole name fits. I have waited years for this.', angry: { clipped: 'Where is the rest of my name?', spill: 'That is a perfectly normal word.' } },
  { id: 'fatima', name: 'Fatima', trait: 'reads right to left, on a phone', viewport: PHONE, text: arabic,
    happy: 'Everything is on the correct side.', angry: { overlap: 'This page was glued to the left.', clipped: 'You kept half of my name.' } },
  { id: 'aliaga', name: 'Əliağa', trait: 'needs ə, ğ and ı, on a phone', viewport: PHONE, text: azerbaijani,
    happy: 'You even drew my ə.', angry: { clipped: 'My name ends too early.' } },
  { id: 'rose', name: 'Nana Rose', trait: 'sets her text to 200%', viewport: DESK, zoom: true,
    happy: 'I read it without my glasses, dear.', angry: { clipped: 'I can read it now, but half of it is gone, dear.', spill: 'It is falling out of the box, dear.' } },
  { id: 'pete', name: 'Pocket Pete', trait: 'has a 320 px phone and loves it', viewport: { width: 320, height: 640 }, comparedWith: PHONE,
    happy: 'Fits in my pocket and on my screen.', angry: { sideways: 'I should not have to scroll sideways.' } },
  { id: 'nora', name: 'Nora', trait: 'signed up ten seconds ago, has no data', viewport: DESK, api: 'empty',
    happy: 'Nothing here yet, and you told me what to do.' },
  { id: 'dan', name: 'Dial-up Dan', trait: 'his images never arrive', viewport: DESK, images: false,
    happy: 'No pictures, no problem.' },
  { id: 'max', name: 'Moneybags Max', trait: 'every number has seven digits', viewport: PHONE, numbers: true,
    happy: 'All my zeros are accounted for.', angry: { clipped: 'Some of my money is missing.', spill: 'You ran out of room for my money.', overlap: 'You ran out of room for my money.', sideways: 'You ran out of room for my money.' } },
  { id: 'sam', name: 'Subway Sam', trait: 'loses signal while the data loads', viewport: PHONE, api: 'offline',
    happy: 'You told me it failed. That is all I ask.', angry: { crash: 'Is it still loading? Hello?' } },
  { id: 'kim', name: 'Keyboard Kim', trait: 'does not own a mouse', viewport: DESK, keyboard: true,
    happy: 'I always knew where I was.' },
  { id: 'iris', name: 'Iris', trait: 'sees no colours, only light and dark', viewport: DESK, vision: 'achromatopsia',
    happy: 'I found every link. I could not tell you their colour.' },
  { id: 'sofia', name: 'Slow Sofia', trait: 'gets pictures and data 1.2 seconds late', viewport: PHONE, slow: 1200,
    happy: 'It filled in around me and nothing jumped.' },
  { id: 'noah', name: 'Night Owl Noah', trait: 'reads everything in dark mode at 2 a.m.', viewport: DESK, dark: true,
    happy: 'Easy on the eyes. All of it.' },
  { id: 'tomas', name: 'Tourist Tomás', trait: 'lets his browser translate the page', viewport: PHONE, text: spanish,
    happy: 'I understood it and it survived.', angry: { crash: 'I translated the page and it died.', clipped: 'The translation does not fit.', spill: 'The translation does not fit.', overlap: 'The translation does not fit.' } },
];
