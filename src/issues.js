// Plain-language wording for every kind of finding, and a starting point for the fix.
const px = (n) => `${n} px`;
export const KINDS = {
  clipped: {
    title: 'Text is cut off',
    say: (i) => i.detail.screen ? `Runs ${px(i.detail.by)} past the edge of the screen, and the page does not scroll there` : `${px(i.detail.by)} of text is hidden by its container`,
    fix: 'Replace the fixed width/height with min-width/min-height, or let the text wrap (overflow-wrap: anywhere; min-width: 0 on flex and grid children). If cutting is intended, use text-overflow: ellipsis and keep the full text reachable.',
  },
  spill: {
    title: 'Text spills out of its box',
    say: (i) => `Sticks out ${px(i.detail.by)} ${i.detail.axis === 'x' ? 'sideways' : 'above or below'}`,
    fix: 'Let the box grow with its content: padding with min-height instead of height, max-width: 100%, no white-space: nowrap on text of unknown length.',
  },
  overlap: {
    title: 'Two texts sit on top of each other',
    say: () => 'Neither one can be read',
    fix: 'Stop positioning these with absolute offsets or fixed heights. Put them in one flex or grid container with a gap and allow it to wrap.',
  },
  sideways: {
    title: 'The page scrolls sideways',
    say: (i) => `${px(i.detail.by)} wider than the screen because of this element`,
    fix: 'Find the fixed width or min-width on this element. Use max-width: 100%, minmax(0, 1fr), flex-wrap: wrap, or give wide tables their own overflow-x: auto wrapper.',
  },
  unreadable: {
    title: 'Text disappears without its picture',
    say: (i) => `Contrast falls to ${i.detail.ratio}:1 when the background image is missing`,
    fix: 'Set a background-color close to the image behind it, so the text keeps its contrast before (or without) the picture.',
  },
  'image-unnamed': {
    title: 'A missing picture says nothing',
    say: () => 'No alt text, so there is no clue what was here',
    fix: 'Add alt text that says what the picture shows, or alt="" if it is only decoration.',
  },
  'image-collapse': {
    title: 'The layout jumps when a picture is missing',
    say: (i) => `Shrinks from ${px(i.detail.from)} to ${px(i.detail.to)} tall`,
    fix: 'Reserve the space: width and height attributes on the img, or aspect-ratio in CSS.',
  },
  font: {
    title: 'Letters borrowed from another font',
    say: (i) => `${i.detail.font} is missing some letters, so the browser mixed in ${i.detail.fallback}`,
    fix: 'Load the latin-ext subset (or the script you need) of this font, or pick a font that covers it.',
  },
  'no-empty-state': {
    title: 'The list is empty and nobody says so',
    say: () => 'The data came back with zero items and no message appeared in its place',
    fix: 'Render an empty state: say what will appear here and offer the first action.',
  },
  'silent-failure': {
    title: 'Loading failed silently',
    say: () => 'The requests failed and the page never mentioned it',
    fix: 'Catch the failed request, say in plain words what did not load, and offer a retry.',
  },
  'endless-loading': {
    title: 'Still loading, forever',
    say: () => 'The loading indicator never goes away after the request fails or returns nothing',
    fix: 'Clear the loading state in finally, not only on success.',
  },
  crash: {
    title: 'The page threw an error',
    say: (i) => i.detail.message,
    fix: 'Handle the missing or empty data before using it.',
  },
  blank: {
    title: 'The page went blank',
    say: () => 'Almost all content disappeared',
    fix: 'Add an error boundary and render the parts that do not depend on this data.',
  },
  'no-focus': {
    title: 'No visible focus',
    say: () => 'Pressing Tab lands here and nothing on screen changes',
    fix: 'Never remove outline without a replacement. Add :focus-visible { outline: 2px solid; outline-offset: 2px }.',
  },
  'mouse-only': {
    title: 'Only works with a mouse',
    say: () => 'Looks clickable, but the keyboard cannot reach it',
    fix: 'Use a real <button> or <a href>.',
  },
  'color-only': {
    title: 'A link you can only see in colour',
    say: (i) => `Same brightness as the text around it (${i.detail.ratio}:1) and nothing else marks it as a link`,
    fix: 'Underline links inside running text, or give them another mark that is not colour.',
  },
  jump: {
    title: 'The page jumps while it loads',
    say: (i) => `Moves ${px(i.detail.by)} after it was already on screen, because something above it arrived late`,
    fix: 'Reserve the space before the content arrives: width and height on images, a min-height or a skeleton of the real size for data.',
  },
  'low-contrast': {
    title: 'Unreadable in dark mode',
    say: (i) => `Contrast is ${i.detail.ratio}:1 here, it should be at least 4.5:1`,
    fix: 'The dark theme changed the background but not this colour (or the other way round). Set both from the same theme tokens.',
  },
  custom: { title: 'Custom check', say: (i) => i.detail.message || '', fix: '' },
};
export const describe = (i) => ({ ...i, title: KINDS[i.kind].title, says: KINDS[i.kind].say(i), fix: KINDS[i.kind].fix });

/** What a visitor says about the worst thing they found, unless the persona has a line of its own. */
export const COMPLAINTS = {
  clipped: 'You cut me off in the middle of a sent',
  spill: 'Your button is wearing the wrong size.',
  overlap: 'Two people are talking at the same time here.',
  sideways: 'Why does the whole page slide around?',
  unreadable: 'I am told there is a headline here.',
  'image-unnamed': 'I am looking at an empty box.',
  'image-collapse': 'Everything jumped when the picture gave up.',
  font: 'Your font has never met my alphabet.',
  'no-empty-state': 'Is it broken, or is it just empty?',
  'silent-failure': 'Did something happen? Nobody told me.',
  'endless-loading': 'Is it still loading? Hello?',
  crash: 'Something broke, and I was the only one who noticed.',
  blank: 'Where did everything go?',
  'no-focus': 'I pressed Tab and got lost.',
  'mouse-only': 'I can see the button. I cannot press it.',
  'color-only': 'There are links here? Where?',
  jump: 'I was about to tap that. It moved.',
  'low-contrast': 'It is dark mode, but is it meant to be THIS dark?',
  custom: 'This is not what I came for.',
};

/** Worst first. */
export const ORDER = ['blank', 'crash', 'clipped', 'spill', 'overlap', 'unreadable', 'silent-failure', 'no-empty-state', 'endless-loading', 'sideways', 'jump', 'low-contrast', 'color-only', 'no-focus', 'mouse-only', 'image-collapse', 'image-unnamed', 'font', 'custom'];
