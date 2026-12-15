import messages from './tag-messages.js';
import tagGroupMessages from './dash-tag-group-messages.js';
export default [
    {isGroup: true, intlLabel: tagGroupMessages.platform},
    {tag: 'jump', intlLabel: 'Jump'}, // Brand name, no translation needed.
    {tag: 'scratch', intlLabel: 'Scratch'}, // Because is a brand name, it's unnecessary for to be translatable.
    {tag: 'dash', intlLabel: messages.dash},
    {tag: 'tw', intlLabel: 'TurboWarp'}, // Because is a brand name, it's unnecessary for to be translatable.
    {tag: 'other', intlLabel: messages.other}
];
