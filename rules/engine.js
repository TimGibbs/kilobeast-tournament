// Kilobeast battle and raising rules. No DOM in here: it runs the same in the game, the tournament runner and Node.
// This is the only copy. The game and the runner receive it through scripts/release.ts.
// Raise this whenever a change could alter how a bout plays out. Creature files carry it, so a
// tournament can refuse to mix creatures and results from different rules.
const RULES = '0.7.0';
const FILES_FROM = ['0.3.0', '0.4.0', '0.5.0', '0.6.0', RULES]; // rules versions whose creature files can still enter a tournament
/* ---------- small helpers ---------- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rngFrom(seed) {
    let a = seed >>> 0;
    return () => {
        a = a + 0x6D2B79F5 | 0;
        let t = Math.imul(a ^ a >>> 15, 1 | a);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}
const pick = (arr, r) => arr[Math.floor(r() * arr.length)];
/* ---------- stats ---------- */
const STATS = ['life', 'force', 'logic', 'aim', 'speed', 'guard'];
const STAT_INFO = {
    life: ['Life', 'Health in a bout'],
    force: ['Force', 'Damage of physical techniques'],
    logic: ['Logic', 'Damage of signal techniques'],
    aim: ['Aim', 'Chance to land a hit'],
    speed: ['Speed', 'Dodging, footwork and reactions'],
    guard: ['Guard', 'Shrugs off damage'],
};
const RANKS = ['E', 'D', 'C', 'B', 'A', 'S'];
// How much say the keeper has in a cup bout at each rank.
const CONTROL = ['full', 'full', 'calls', 'none', 'none', 'none'];
const CONTROL_TEXT = {
    full: 'You drive every move.',
    calls: 'It fights for itself. You get three calls from the side.',
    none: 'Hands off. It fights on what you taught it.',
};
/* ---------- families: what kind of file it came out of ---------- */
// tech rows: [name, band 0-3, quick|big, F|L, tag, other bands it works at too]
const FAMILIES = {
    dogear: { name: 'Dogear', size: 1, from: 'documents and text', blurb: 'A folded-paper fox. Remembers everything it was ever told.',
        base: [88, 72, 104, 96, 98, 72], temper: { band: 1, aggro: .5, patience: .5, guard: .1, big: .2 }, charge: 7.6,
        techs: [['Paper Cut', 0, 'q', 'F', ''], ['Hardback Slam', 0, 'b', 'F', 'knock'], ['Margin Note', 1, 'q', 'L', ''], ['Page Turner', 1, 'b', 'F', '', [0]],
            ['Footnote', 2, 'q', 'L', ''], ['Red Pen', 2, 'b', 'L', ''], ['Paper Plane', 3, 'q', 'F', '', [1, 2]], ['Final Draft', 3, 'b', 'L', 'pierce']],
        steps: { 2: -20, 4: -22 }, crits: { 0: 26, 5: 24, 6: 10 }, saps: { 2: 3, 4: 8 }, chain: [2, 4, 7] },
    pixmoth: { name: 'Pixmoth', size: 1, from: 'pictures', blurb: 'A moth with mosaic wings. Vain, quick, easily startled.',
        base: [76, 64, 110, 92, 116, 64], temper: { band: 3, aggro: .4, patience: .3, guard: -.2, big: .3 }, charge: 8.0,
        techs: [['Dust Puff', 0, 'q', 'L', ''], ['Wing Buffet', 0, 'b', 'F', 'knock', [1]], ['Dither', 1, 'q', 'L', ''], ['Colour Bleed', 1, 'b', 'L', ''],
            ['Hot Pixel', 2, 'q', 'L', ''], ['Overexpose', 2, 'b', 'L', 'pierce'], ['Glint', 3, 'q', 'L', '', [2]], ['Full Bloom', 3, 'b', 'L', '']],
        steps: { 0: -20, 4: -22 }, crits: { 4: 28, 6: 12 }, saps: { 0: 9, 5: 10 }, chain: [4, 6, 7] },
    subwoof: { name: 'Subwoof', size: 2, from: 'music and sound', blurb: 'A barrel-chested hound with a speaker for a heart.',
        base: [106, 108, 70, 78, 82, 88], temper: { band: 0, aggro: .9, patience: -.3, guard: -.2, big: .3 }, charge: 7.2,
        techs: [['Snare Snap', 0, 'q', 'F', ''], ['Drop the Bass', 0, 'b', 'F', 'knock'], ['Kick Drum', 1, 'q', 'F', ''], ['Feedback Howl', 1, 'b', 'L', ''],
            ['Yap Loop', 2, 'q', 'L', '', [1]], ['Low End', 2, 'b', 'F', '', [1]], ['Echo', 3, 'q', 'L', ''], ['Encore', 3, 'b', 'F', 'pierce']],
        steps: { 2: 20 }, crits: { 0: 12, 7: 12 }, saps: { 3: 22, 4: 7 }, chain: [2, 0, 1] },
    reeltail: { name: 'Reeltail', size: 2, from: 'video', blurb: 'A lizard with a film-strip tail. Lives for the big finish.',
        base: [94, 100, 84, 84, 94, 78], temper: { band: 1, aggro: .3, patience: .4, guard: -.1, big: .8 }, charge: 7.4,
        techs: [['Jump Cut', 0, 'q', 'F', ''], ['Slow Motion', 0, 'b', 'F', ''], ['Tail Reel', 1, 'q', 'F', '', [0]], ['Third Act', 1, 'b', 'F', ''],
            ['Lens Flare', 2, 'q', 'L', ''], ['Smash Zoom', 2, 'b', 'F', 'knock', [1]], ['Trailer', 3, 'q', 'L', ''], ['Plot Twist', 3, 'b', 'L', 'pierce']],
        steps: { 5: 36, 6: 25 }, crits: { 0: 22, 3: 28, 7: 14 }, saps: { 1: 10, 4: 8 }, chain: [6, 5, 1] },
    brackrab: { name: 'Brackrab', size: 2, from: 'source code and web pages', blurb: 'A crab with curly-brace claws. Everything must be closed properly.',
        base: [84, 96, 92, 104, 72, 92], temper: { band: 1, aggro: .5, patience: .3, guard: .4, big: 0 }, charge: 7.5,
        techs: [['Pinch', 0, 'q', 'F', ''], ['Close Brace', 0, 'b', 'F', ''], ['Semicolon', 1, 'q', 'F', ''], ['Nested Snip', 1, 'b', 'F', 'pierce', [0]],
            ['Comment Out', 2, 'q', 'L', ''], ['Hard Refactor', 2, 'b', 'L', ''], ['Ping', 3, 'q', 'L', '', [2]], ['Stack Overflow', 3, 'b', 'L', 'knock']],
        steps: { 5: -22 }, crits: { 0: 12, 1: 26 }, saps: { 4: 10, 7: 12 }, chain: [4, 5, 7] },
    zipodillo: { name: 'Zipodillo', size: 3, from: 'zips and archives', blurb: 'An armadillo zipped up tight. Bigger on the inside.',
        base: [112, 94, 66, 76, 66, 116], temper: { band: 0, aggro: .2, patience: .3, guard: .9, big: .1 }, charge: 6.9,
        techs: [['Zip Nip', 0, 'q', 'F', ''], ['Unpack', 0, 'b', 'F', 'knock'], ['Tab Flick', 1, 'q', 'F', ''], ['Rolling Load', 1, 'b', 'F', '', [2]],
            ['Loose Change', 2, 'q', 'F', '', [1]], ['Cannonball', 2, 'b', 'F', 'pierce'], ['Spare Parts', 3, 'q', 'F', ''], ['Zip Bomb', 3, 'b', 'L', '']],
        steps: { 1: -20, 3: 32 }, crits: { 2: 20, 5: 10 }, saps: { 7: 26 }, chain: [3, 1, 5] },
    tabulisk: { name: 'Tabulisk', size: 3, from: 'spreadsheets and data', blurb: 'A golem of stacked cells. Slow, exact, never forgets a score.',
        base: [100, 80, 106, 98, 62, 100], temper: { band: 2, aggro: .2, patience: .8, guard: .4, big: .4 }, charge: 7.0,
        techs: [['Round Up', 0, 'q', 'F', ''], ['Merge Cells', 0, 'b', 'F', 'knock'], ['Sort Swipe', 1, 'q', 'F', '', [0]], ['Hard Sum', 1, 'b', 'L', ''],
            ['Filter', 2, 'q', 'L', ''], ['Pivot', 2, 'b', 'L', ''], ['Lookup', 3, 'q', 'L', ''], ['Circular Reference', 3, 'b', 'L', '', [2]]],
        steps: { 2: -20 }, crits: { 5: 22, 6: 24 }, saps: { 4: 9, 7: 20 }, chain: [2, 4, 5] },
    daemote: { name: 'Daemote', size: 1, from: 'programs and anything unrecognised', blurb: 'A background imp. Nobody remembers installing it.',
        base: [78, 90, 100, 82, 108, 74], temper: { band: 2, aggro: .8, patience: -.2, guard: -.1, big: .1 }, charge: 8.1,
        techs: [['Fork', 0, 'q', 'F', ''], ['Kill Signal', 0, 'b', 'F', ''], ['Hot Swap', 1, 'q', 'L', ''], ['Overclock Jab', 1, 'b', 'F', '', [0]],
            ['Spam', 2, 'q', 'L', '', [1, 3]], ['Segfault', 2, 'b', 'L', 'pierce'], ['Poll', 3, 'q', 'L', ''], ['Blue Screen', 3, 'b', 'L', '']],
        steps: { 5: -22, 6: 25 }, crits: { 1: 32, 3: 12 }, saps: { 4: 3, 6: 8 }, chain: [6, 5, 7] },
    // Hidden: no ordinary file, stray or rival is ever one. It only hatches from another creature's saved file.
    kilokoo: { name: 'Kilokoo', hidden: true, size: 1, from: "other creatures' files", blurb: "A cuckoo that moved into somebody else's file. It acts as if it was always there.",
        base: [74, 92, 98, 86, 104, 66], temper: { band: 1, aggro: .6, patience: .1, guard: -.1, big: .4 }, charge: 7.6,
        techs: [['Peck', 0, 'q', 'F', ''], ['Nest Shove', 0, 'b', 'F', 'knock'], ['Copycat', 1, 'q', 'L', ''], ['Overwrite', 1, 'b', 'L', 'pierce'],
            ['False Call', 2, 'q', 'L', ''], ['Empty Nest', 2, 'b', 'L', '', [1]], ['On the Hour', 3, 'q', 'F', '', [2]], ['Last Save', 3, 'b', 'L', '']],
        steps: { 4: 40 }, crits: { 0: 24 }, saps: { 2: 10, 3: 6, 7: 18 }, chain: [4, 1, 5] },
    // Earned: these live in ordinary files too, but every keeper has to unlock them, and no rival has one.
    polygoat: { name: 'Polygoat', earned: true, size: 2, needs: 'frame', from: '3D models', blurb: 'A mountain goat made of very few triangles. It will climb anything you can render.',
        base: [102, 106, 70, 78, 98, 86], temper: { band: 0, aggro: .6, patience: .1, guard: .1, big: .5 }, charge: 7.3,
        techs: [['Vertex Poke', 0, 'q', 'F', ''], ['Boolean Butt', 0, 'b', 'F', 'knock'], ['Edge Loop', 1, 'q', 'F', ''], ['Extrude', 1, 'b', 'F', 'pierce', [2]],
            ['Normal Map', 2, 'q', 'L', ''], ['Subdivide', 2, 'b', 'F', ''], ['Stray Triangle', 3, 'q', 'F', '', [2]], ['Render Farm', 3, 'b', 'L', '']],
        steps: { 2: -20, 3: 20, 5: -22 }, crits: { 0: 22, 6: 14 }, saps: { 4: 7 }, chain: [2, 5, 7] },
    fontelope: { name: 'Fontelope', earned: true, size: 2, from: 'fonts', blurb: 'An antelope with a letter for each antler. Poised, well spaced and hard to rush.',
        base: [78, 72, 102, 112, 106, 66], temper: { band: 2, aggro: .5, patience: .4, guard: 0, big: .3 }, charge: 7.7,
        techs: [['Serif Flick', 0, 'q', 'F', ''], ['Strikethrough', 0, 'b', 'F', 'pierce'], ['Kerning', 1, 'q', 'L', ''], ['Bold Type', 1, 'b', 'L', 'knock', [2]],
            ['Italic Lean', 2, 'q', 'L', '', [1, 3]], ['Drop Cap', 2, 'b', 'L', ''], ['Fine Print', 3, 'q', 'L', ''], ['All Caps', 3, 'b', 'L', '']],
        steps: { 0: -20, 5: -22 }, crits: { 0: 24, 1: 12, 5: 26 }, saps: { 6: 9 }, chain: [4, 5, 7] },
    hyperlynx: { name: 'Hyperlynx', earned: true, size: 2, from: 'shortcuts and links', blurb: 'A lynx with a chain for a tail. It is always somewhere else by the time you look.',
        base: [84, 98, 82, 104, 114, 66], temper: { band: 1, aggro: .7, patience: -.2, guard: -.2, big: .2 }, charge: 7.9,
        techs: [['Click Through', 0, 'q', 'F', ''], ['Pounce', 0, 'b', 'F', '', [1]], ['Redirect', 1, 'q', 'F', 'knock'], ['Deep Link', 1, 'b', 'F', 'pierce'],
            ['Breadcrumb', 2, 'q', 'L', '', [1, 3]], ['Short Cut', 2, 'b', 'F', ''], ['Backlink', 3, 'q', 'L', ''], ['Dead Link', 3, 'b', 'L', '']],
        steps: { 1: 20, 4: 22, 5: 36 }, crits: { 0: 20, 1: 12, 5: 30 }, saps: { 6: 7, 7: 10 }, chain: [4, 1] },
    loadstool: { name: 'Loadstool', earned: true, size: 1, from: 'unfinished downloads', blurb: 'A mushroom that has been at 99% for as long as anyone can remember.',
        base: [108, 66, 104, 78, 64, 100], temper: { band: 2, aggro: .4, patience: .6, guard: .5, big: .2 }, charge: 7.2,
        techs: [['Spore Puff', 0, 'q', 'L', ''], ['Cap Slam', 0, 'b', 'F', 'knock'], ['Buffering', 1, 'q', 'L', ''], ['Ninety-Nine Percent', 1, 'b', 'L', ''],
            ['Retry', 2, 'q', 'L', '', [1]], ['Time Out', 2, 'b', 'L', '', [3]], ['Slow Drip', 3, 'q', 'L', ''], ['Mirror Site', 3, 'b', 'L', 'pierce']],
        steps: { 0: -20, 5: -22 }, crits: { 3: 34 }, saps: { 0: 7, 2: 4, 5: 24, 6: 4 }, chain: [4, 5, 7] },
    inboxer: { name: 'Inboxer', earned: true, size: 2, needs: 'ring', from: 'emails, contacts and calendars', blurb: 'A boxer that never left its box. It has several thousand unread grudges.',
        base: [92, 108, 66, 98, 102, 82], temper: { band: 0, aggro: .9, patience: -.1, guard: .2, big: .1 }, charge: 7.8,
        techs: [['Reply', 0, 'q', 'F', ''], ['Reply All', 0, 'b', 'F', 'knock'], ['Quick Forward', 1, 'q', 'F', ''], ['Hard Bounce', 1, 'b', 'F', ''],
            ['Attachment', 2, 'q', 'F', '', [1]], ['Chain Letter', 2, 'b', 'L', ''], ['Cold Email', 3, 'q', 'L', ''], ['Priority Mail', 3, 'b', 'F', 'pierce', [2]]],
        steps: { 2: 20 }, crits: { 2: 22, 3: 12 }, saps: { 5: 20, 6: 8 }, chain: [2, 0, 1] },
    cachalot: { name: 'Cachalot', earned: true, size: 4, needs: 'pool', from: 'backups and temporary files', blurb: 'A whale that swallowed everything you meant to delete. It is in no hurry to give it back.',
        base: [122, 88, 104, 80, 58, 102], temper: { band: 2, aggro: .3, patience: .6, guard: .3, big: .6 }, charge: 6.8,
        techs: [['Splash Screen', 0, 'q', 'F', 'knock'], ['Belly Flop', 0, 'b', 'F', ''], ['Sonar Sweep', 1, 'q', 'L', ''], ['Flush', 1, 'b', 'L', 'knock'],
            ['Spout', 2, 'q', 'L', '', [1]], ['Deep Dive', 2, 'b', 'F', 'pierce'], ['Bubble Buffer', 3, 'q', 'L', ''], ['Cache Flood', 3, 'b', 'L', '', [2]]],
        steps: { 5: 44 }, crits: { 5: 12 }, saps: { 2: 8, 3: 14, 7: 10 }, chain: [4, 5, 1] },
};
// FAM_KEYS are the first eight types. Their number and order help decide every file's subtype and every rival, so leave
// the list alone: a new type is marked earned instead. FILE_FAMS are all the types that ordinary files hold.
// ANY_FAM adds the hidden one, for checking and merging.
const ANY_FAM = Object.keys(FAMILIES), FILE_FAMS = ANY_FAM.filter(k => !FAMILIES[k].hidden), FAM_KEYS = FILE_FAMS.filter(k => !FAMILIES[k].earned);
// The types that come out for a new keeper. progress.ts says how to earn the rest.
const STARTERS = ['dogear', 'pixmoth', 'subwoof', 'daemote'];
const TAG_TEXT = { knock: 'knocks back', pierce: 'ignores cover', '': '' };
/* ---------- subtypes: another creature, or a theme ----------
   A beast has a type (its family) and a subtype. When they match it is a pure beast.
   Grades run 1 (E) to 5 (A) per stat, in STATS order, and always add up to 18. */
const GROWTH = { dogear: [3, 2, 4, 3, 4, 2], pixmoth: [2, 1, 5, 3, 5, 2], subwoof: [4, 5, 2, 2, 2, 3], reeltail: [3, 4, 3, 3, 3, 2],
    brackrab: [2, 4, 3, 5, 1, 3], zipodillo: [5, 3, 1, 2, 2, 5], tabulisk: [3, 2, 4, 4, 1, 4], daemote: [2, 3, 4, 2, 5, 2], kilokoo: [1, 4, 4, 3, 4, 2], polygoat: [4, 5, 1, 2, 4, 2], fontelope: [2, 1, 4, 5, 4, 2], hyperlynx: [1, 4, 2, 5, 5, 1], loadstool: [4, 1, 5, 2, 1, 5], inboxer: [2, 5, 1, 4, 4, 2], cachalot: [5, 2, 4, 3, 1, 3] };
const SIGNATURE = { dogear: [4, 6, 5], pixmoth: [6, 0, 5], subwoof: [2, 1, 5], reeltail: [0, 4, 7], brackrab: [0, 2, 3], zipodillo: [2, 5, 7], tabulisk: [6, 1, 4], daemote: [2, 4, 5], kilokoo: [2, 1, 3], polygoat: [1, 3, 6], fontelope: [0, 5, 6], hyperlynx: [0, 3, 6], loadstool: [0, 3, 4], inboxer: [2, 1, 7], cachalot: [0, 4, 5] };
const THEMES = {
    scifi: { name: 'Sci-fi', blurb: 'Runs on something that has not been invented yet.', grow: [2, 1, 5, 5, 3, 2], temper: { band: 3, aggro: .5, patience: .4, guard: 0, big: .3 },
        techs: [['Ray Blip', 3, 'q', 'L', ''], ['Tractor Beam', 2, 'b', 'L', '', [3]], ['Warp Punch', 0, 'b', 'F', 'pierce']],
        steps: { 1: 46 }, crits: { 0: 22, 2: 12 }, saps: { 1: 22 }, chain: [1, 2] },
    spooky: { name: 'Spooky', blurb: 'Gets better reviews after midnight.', grow: [2, 2, 5, 2, 5, 2], temper: { band: 1, aggro: .5, patience: .2, guard: .1, big: .2 },
        techs: [['Boo', 0, 'q', 'L', '', [1]], ['Cold Spot', 1, 'b', 'L', ''], ['Long Haunt', 3, 'b', 'L', 'pierce']],
        steps: { 1: -40 }, crits: { 2: 12 }, saps: { 0: 8, 1: 12 }, chain: [0, 1, 2] },
    knight: { name: 'Knight', blurb: 'Has sworn an oath and will tell you about it.', grow: [4, 4, 1, 3, 1, 5], temper: { band: 0, aggro: .4, patience: .2, guard: .7, big: .2 },
        techs: [['Shield Bash', 0, 'q', 'F', 'knock'], ['Lance Charge', 2, 'b', 'F', 'pierce', [1]], ['Trebuchet', 3, 'b', 'F', '']],
        steps: { 1: 30 }, crits: { 1: 16 }, saps: { 0: 3 }, chain: [0, 1] },
    frost: { name: 'Frost', blurb: 'Kept in cold storage a little too long.', grow: [3, 1, 4, 3, 2, 5], temper: { band: 2, aggro: .2, patience: .7, guard: .6, big: .3 },
        techs: [['Icicle', 2, 'q', 'F', '', [1]], ['Cold Snap', 1, 'q', 'L', ''], ['Deep Freeze', 2, 'b', 'L', 'knock']],
        steps: { 1: -20 }, crits: { 0: 26 }, saps: { 1: 9, 2: 12 }, chain: [1, 2] },
    volcanic: { name: 'Volcanic', blurb: 'Runs hot. Do not put it on your lap.', grow: [4, 5, 3, 1, 3, 2], temper: { band: 0, aggro: .7, patience: 0, guard: -.2, big: .8 },
        techs: [['Ember Spit', 2, 'q', 'L', '', [1]], ['Flare Up', 0, 'b', 'F', ''], ['Eruption', 1, 'b', 'F', 'knock']],
        steps: { 0: 22 }, crits: { 0: 10, 1: 28 }, saps: {}, chain: [0, 2] },
    pirate: { name: 'Pirate', blurb: 'Nobody can prove where it was downloaded from.', grow: [3, 4, 2, 4, 4, 1], temper: { band: 1, aggro: .8, patience: -.3, guard: -.2, big: .2 },
        techs: [['Cutlass Swipe', 1, 'q', 'F', ''], ['Grapple', 2, 'q', 'F', ''], ['Broadside', 3, 'b', 'F', 'knock', [2]]],
        steps: { 1: 22 }, crits: { 0: 24, 2: 10 }, saps: { 1: 10 }, chain: [1, 0] },
    // Earned: no file or rival has these. The first of each is made by adding an item to a merge.
    clockwork: { name: 'Clockwork', earned: true, blurb: 'Accurate twice a day, and most of the time in between.', grow: [3, 3, 3, 5, 1, 3], temper: { band: 1, aggro: .4, patience: .6, guard: .2, big: .3 },
        techs: [['Cog Toss', 2, 'q', 'F', '', [3]], ['Spring Punch', 0, 'b', 'F', 'knock'], ['Strike Twelve', 1, 'b', 'F', '']],
        steps: { 0: 22, 1: -20 }, crits: { 0: 24, 2: 14 }, saps: {}, chain: [0, 2] },
    overgrown: { name: 'Overgrown', earned: true, blurb: 'Nobody pruned it, and now it has opinions.', grow: [5, 2, 4, 2, 1, 4], temper: { band: 1, aggro: .3, patience: .5, guard: .5, big: .1 },
        techs: [['Bramble Whip', 1, 'q', 'F', '', [2]], ['Pollen Cloud', 2, 'q', 'L', ''], ['Root Access', 2, 'b', 'L', 'pierce']],
        steps: { 0: -20 }, crits: {}, saps: { 0: 9, 1: 5, 2: 12 }, chain: [0, 1, 2] },
    arcade: { name: 'Arcade', earned: true, blurb: 'Has been on its last life since 1983.', grow: [1, 4, 3, 4, 5, 1], temper: { band: 2, aggro: .9, patience: -.4, guard: -.2, big: .2 },
        techs: [['Button Mash', 0, 'q', 'F', ''], ['Combo Breaker', 1, 'b', 'F', 'knock', [0]], ['High Score', 3, 'b', 'L', '']],
        steps: { 1: -36 }, crits: { 0: 12, 2: 30 }, saps: { 1: 10 }, chain: [0, 1, 2] },
    candy: { name: 'Candy', earned: true, blurb: 'Sweet, bright and impossible to calm down.', grow: [4, 2, 3, 2, 5, 2], temper: { band: 1, aggro: .6, patience: -.5, guard: 0, big: .2 },
        techs: [['Sherbet Fizz', 1, 'q', 'L', ''], ['Gobstopper', 3, 'q', 'F', '', [2]], ['Jawbreaker', 0, 'b', 'F', '']],
        steps: { 0: 20 }, crits: { 2: 26 }, saps: { 0: 8 }, chain: [0, 2] },
    gilded: { name: 'Gilded', earned: true, blurb: 'Worth its weight in itself.', grow: [2, 5, 2, 3, 1, 5], temper: { band: 0, aggro: .3, patience: .4, guard: .4, big: .6 },
        techs: [['Coin Flip', 3, 'q', 'F', '', [2]], ['Gold Rush', 1, 'b', 'F', 'knock'], ['Heavy Crown', 0, 'b', 'F', 'pierce']],
        steps: { 1: 36 }, crits: { 0: 34, 2: 12 }, saps: { 1: 10 }, chain: [1, 2] },
    gooey: { name: 'Gooey', earned: true, blurb: 'Leaves a little of itself wherever it goes.', grow: [5, 1, 5, 1, 4, 2], temper: { band: 2, aggro: .4, patience: .3, guard: .2, big: 0 },
        techs: [['Glob', 2, 'q', 'L', ''], ['Elastic Snap', 1, 'q', 'F', 'knock', [2]], ['Engulf', 0, 'b', 'L', '']],
        steps: { 0: 40 }, crits: {}, saps: { 0: 10, 1: 3, 2: 24 }, chain: [0, 2] },
    halloween: { name: 'Halloween', earned: true, blurb: 'Dressed up once and never changed back.', grow: [3, 3, 4, 2, 4, 2], temper: { band: 1, aggro: .6, patience: 0, guard: -.1, big: .4 },
        techs: [['Trick or Treat', 1, 'q', 'L', ''], ['Jump Scare', 0, 'b', 'L', 'knock'], ['Pumpkin Bowl', 3, 'b', 'F', '', [2]]],
        steps: { 0: 20 }, crits: { 1: 20 }, saps: { 0: 9 }, chain: [0, 1] },
};
const COSTUMES = { dogear: 'ghost', pixmoth: 'vampire', subwoof: 'stitched', reeltail: 'skeleton', brackrab: 'pumpkin', zipodillo: 'pumpkin', tabulisk: 'mummy', daemote: 'vampire', kilokoo: 'witch', polygoat: 'stitched', fontelope: 'skeleton', hyperlynx: 'witch', loadstool: 'pumpkin', inboxer: 'mummy', cachalot: 'ghost' };
const COSTUME_TEXT = { ghost: 'a ghost in a bedsheet', witch: 'a witch', pumpkin: "a jack-o'-lantern", vampire: 'a vampire', mummy: 'a mummy', skeleton: 'a skeleton', stitched: 'something a scientist stitched together' };
// Like FAM_KEYS, THEME_KEYS and SUB_KEYS help decide what every file and rival is, so earned themes stay out of them.
const ANY_THEME = Object.keys(THEMES), THEME_KEYS = ANY_THEME.filter(k => !THEMES[k].earned), SUB_KEYS = [...FAM_KEYS, ...THEME_KEYS], ANY_SUB = [...ANY_FAM, ...ANY_THEME];
const subOf = (b) => b.sub || b.fam, isPure = (b) => subOf(b) === b.fam; // beasts saved before subtypes existed count as pure
const eitherOf = (k) => (THEMES[k] || FAMILIES[k]);
const subName = (k) => eitherOf(k).name, an = (n) => (/^[aeiou]/i.test(n) ? 'an ' : 'a ') + n;
const kindName = (b) => isPure(b) ? 'Pure ' + FAMILIES[b.fam].name : FAMILIES[b.fam].name + ' / ' + subName(subOf(b));
const subTechs = (b) => { const s = subOf(b); return isPure(b) ? [] : THEMES[s] ? THEMES[s].techs : SIGNATURE[s].map(i => FAMILIES[s].techs[i]); };
const setOf = (b, i) => { const s = subOf(b); return i < 8 ? [FAMILIES[b.fam], i, FAMILIES[b.fam].techs.map((_, n) => n)] : THEMES[s] ? [THEMES[s], i - 8, [8, 9, 10]] : [FAMILIES[s], SIGNATURE[s][i - 8], FAMILIES[s].techs.map((_, n) => { const at = SIGNATURE[s].indexOf(n); return at < 0 ? at : at + 8; })]; };
const techCount = (b) => 8 + subTechs(b).length;
const grade = (b, k) => { const i = STATS.indexOf(k), s = subOf(b); return (GROWTH[b.fam][i] * 2 + (THEMES[s] ? THEMES[s].grow : GROWTH[s])[i]) / 3; };
const gradeLetter = (b, k) => 'EDCBA'[Math.round(grade(b, k)) - 1];
const growthMul = (b, k) => .52 + .16 * grade(b, k); // E .68 ... C 1 ... A 1.32
// Moves 0-7 belong to the type, 8-10 come from the subtype.
const stepOf = (b, i) => { const [set, at] = setOf(b, i); return set.steps[at] || 0; };
// The move this one grows out of, if there is one. A subtype lends only some of a type's moves, so it skips any this creature could never have.
function before(b, i) {
    const [{ chain }, at, places] = setOf(b, i), earlier = chain.slice(0, Math.max(0, chain.indexOf(at))).map(n => places[n]).filter(n => n >= 0);
    return earlier.at(-1) ?? null;
}
// Power and chance to hit before stats, from a distance. Both are best up close. Sapping charge or knocking back costs some power.
const CRIT = 6, CRIT_MUL = 1.5; // the usual chance of a critical hit, in a hundred, and what one does to the damage
const strength = ({ slot, tag, sap }, band) => ({ pow: (slot === 'q' ? 16 : 47) * [1.14, 1, .95, .9][band] * (tag === 'knock' ? .9 : 1) * (1 - sap / (slot === 'q' ? 80 : 200)), hit: (slot === 'q' ? 74 : 60) - band * 2 });
// `at` is the distance it is used from. Without it, the first one in its row, which is where it belongs.
function techOf(b, i, at) {
    const [name, home, slot, kind, tag, also = []] = i < 8 ? FAMILIES[b.fam].techs[i] : subTechs(b)[i - 8], q = slot === 'q', band = at ?? home, [set, place] = setOf(b, i), sap = set.saps[place] || 0;
    return { i, fromSub: i > 7, name, band, bands: [home, ...also].sort(), slot, kind, tag,
        cost: (q ? 14 : 36) + (tag === 'pierce' ? 4 : 0),
        ...strength({ slot, tag, sap }, band), crit: set.crits[place] ?? CRIT, sap, step: stepOf(b, i),
        need: [140, 215, 0, 120, 100, 250, 165, 300, 125, 190, 270][i], needStat: kind === 'F' ? 'force' : 'logic' };
}
/* ---------- loadouts ----------
   Each creature has two. It starts a bout with the chosen one and can switch during it. A loadout has eight spots: a quick and a big move for each distance.
   A move that works at several distances can be in several spots.
   Any spot can be empty, and then the creature has no such hit there. It keeps at least one move. */
const spotOf = (t, band = t.band) => band * 2 + (t.slot === 'b' ? 1 : 0), spotsOf = (t) => t.bands.map(d => spotOf(t, d));
const LOADOUTS = 2, SPOTS = 8;
// The moves it knows for a spot. Those that belong there come before those that only reach it.
const movesFor = (b, spot) => { const all = b.techs.map(i => techOf(b, i)).filter(t => spotsOf(t).includes(spot)), home = (t) => spotOf(t) === spot; return [...all.filter(home), ...all.filter(t => !home(t))].map(t => t.i); };
// Until its keeper changes something, every spot is filled. Where there is a choice, the second loadout has the other move.
const firstFill = (b, which) => Array.from({ length: SPOTS }, (_, s) => {
    const all = movesFor(b, s), old = b.use?.[s], first = old !== undefined && all.includes(old) ? old : all[0];
    return (which ? all.find(i => i !== first) : undefined) ?? first ?? null;
});
const loadoutsOf = (b) => b.loadouts || Array.from({ length: LOADOUTS }, (_, k) => firstFill(b, k));
// The moves in a loadout, by distance. Without a number, the one it starts a bout with.
function loadout(b, which = b.chosen || 0) {
    const out = loadoutsOf(b)[which].map((i, s) => i === null ? null : techOf(b, i, s >> 1));
    return [0, 1, 2, 3].map(d => [out[d * 2], out[d * 2 + 1]]);
}
// Puts a move it knows in a spot, or empties the spot with null. Says whether it could.
function setMove(b, which, spot, i) {
    const all = loadoutsOf(b), next = all[which].map((v, s) => s === spot ? i : v);
    if ((i !== null && !movesFor(b, spot).includes(i)) || next.every(v => v === null))
        return false;
    b.loadouts = all.map((l, k) => k === which ? next : l);
    return true;
}
// A new move goes into both loadouts at every spot where it is the first. Other spots stay as the keeper left them. Says whether it went in.
function learnMove(b, i) {
    const open = spotsOf(techOf(b, i)).filter(s => !movesFor(b, s).length), all = loadoutsOf(b);
    b.techs = [...new Set([...b.techs, i])].sort((x, y) => x - y);
    b.loadouts = all.map(l => l.map((v, s) => open.includes(s) ? i : v));
    return open.length > 0;
}
/* ---------- strains: what the bytes themselves look like ---------- */
const STRAINS = {
    crisp: { name: 'Crisp', why: 'the bytes are tidy and ordinary', mod: [1, 1, 1, 1.08, 1, 1], span: 0 },
    dense: { name: 'Dense', why: 'the bytes are packed almost solid', mod: [1, 1.12, 1, 1, .88, 1.1], span: 0 },
    sparse: { name: 'Sparse', why: 'the bytes are full of repeats and gaps', mod: [.9, 1, 1.05, 1, 1.15, .95], span: 0 },
    legacy: { name: 'Legacy', why: 'nobody has touched the file in over five years', mod: [1.05, .95, 1.1, 1, .92, 1], span: 14 },
    tiny: { name: 'Tiny', why: 'the file is under 4 KB', mod: [.85, .92, 1, 1.12, 1.2, .92], span: 4 },
    vast: { name: 'Vast', why: 'the file is over 50 MB', mod: [1.2, 1.12, .95, .92, .8, 1.05], span: -4 },
    null: { name: 'Null', why: 'the file is completely empty', mod: [.8, .8, 1.25, 1, 1.25, .8], span: 0, rare: true },
    corrupt: { name: 'Corrupt', why: 'something in the bytes is not quite right', mod: [.95, 1.18, 1.18, .85, 1.08, .85], span: -8, rare: true },
};
const NATURES = {
    bold: ['Bold', 'likes to be up close', { aggro: .35, band: -1 }],
    wary: ['Wary', 'likes room and cover', { guard: .4, band: 1 }],
    patient: ['Patient', 'happy to wait', { patience: .5 }],
    greedy: ['Greedy', 'always wants the big hit', { big: .6 }],
    restless: ['Restless', 'cannot sit still', { patience: -.6, aggro: .25 }],
};
/* ---------- instincts: the part you train ----------
   24 situations (foe calm/dangerous x 4 distances x 3 charge levels), 6 choices each.
   Each choice has a weight. Weights become odds, and composure decides how sharply. */
const ACTIONS = ['advance', 'retreat', 'wait', 'cover', 'quick', 'big'];
const ACTION_TEXT = { advance: 'Move in', retreat: 'Back off', wait: 'Build charge', cover: 'Cover up', quick: 'Quick hit', big: 'Big hit' };
const BANDS = ['Touching', 'Close', 'Mid', 'Far'];
const CHARGES = ['Low', 'Half', 'Full'];
const NA = 6, CELLS = 24;
const cellOf = (danger, band, lvl) => (danger ? 12 : 0) + band * 3 + lvl;
const cellParts = (c) => ({ danger: c >= 12, band: Math.floor((c % 12) / 3), lvl: c % 3 });
const chargeLvl = (c) => c < 30 ? 0 : c < 62 ? 1 : 2;
function innate(t, r, noise) {
    const w = [];
    for (let c = 0; c < CELLS; c++) {
        const { danger, band, lvl } = cellParts(c);
        const v = [
            band > t.band ? 1.1 : -.7,
            band < t.band ? .9 : -.9,
            t.patience * 1.3 + [.7, 0, -.8][lvl],
            t.guard * 1.4 + (danger ? .5 : -1.2),
            t.aggro + (band === t.band ? .6 : 0),
            t.big + (lvl === 2 ? .5 : -.2) + (band === t.band ? .4 : 0),
        ];
        for (const x of v)
            w.push(+(x + (r() - .5) * 2 * noise).toFixed(3));
    }
    return w;
}
const temperature = (composure) => 1.75 - 1.45 * clamp(composure, 0, 100) / 100;
function odds(w, cell, T, mask) {
    const o = [], b = cell * NA;
    let m = -1e9, s = 0;
    for (let a = 0; a < NA; a++)
        if (!mask || mask[a])
            m = Math.max(m, w[b + a]);
    for (let a = 0; a < NA; a++) {
        const p = mask && !mask[a] ? 0 : Math.exp((w[b + a] - m) / T);
        o.push(p);
        s += p;
    }
    return o.map(p => p / s);
}
// Nudge one situation towards (or away from) a choice, with some spill into similar situations.
function teach(w, cell, action, strength) {
    const { danger, band, lvl } = cellParts(cell);
    const go = (c, s) => {
        const p = odds(w, c, 1), b = c * NA;
        for (let a = 0; a < NA; a++)
            w[b + a] = +clamp(w[b + a] + s * ((a === action ? 1 : 0) - p[a]), -4.5, 4.5).toFixed(3);
    };
    go(cell, strength);
    if (lvl > 0)
        go(cellOf(danger, band, lvl - 1), strength * .25);
    if (lvl < 2)
        go(cellOf(danger, band, lvl + 1), strength * .25);
    if (action !== 3)
        go(cellOf(!danger, band, lvl), strength * .3);
}
const LESSONS = [
    { id: 'space', name: 'Keep your distance', text: 'Backs off when the foe gets close.', cells: c => c.band < 2, a: 1 },
    { id: 'close', name: 'Get in there', text: 'Closes the gap instead of hanging back.', cells: c => c.band > 1, a: 0 },
    { id: 'save', name: 'Save it up', text: 'Builds charge when it is running low and the foe is calm.', cells: c => c.lvl === 0 && !c.danger, a: 2 },
    { id: 'swing', name: 'Make it count', text: 'Goes for the big hit once charge is full.', cells: c => c.lvl === 2, a: 5 },
    { id: 'cover', name: 'Cover up', text: 'Braces when the foe is charged or winding up.', cells: c => c.danger && c.band < 4, a: 3 },
    { id: 'chip', name: 'Chip away', text: 'Throws quick hits when the foe is calm.', cells: c => !c.danger && c.lvl > 0, a: 4 },
];
function applyLesson(b, id, mul = 1) {
    const L = LESSONS.find(l => l.id === id);
    for (let c = 0; c < CELLS; c++)
        if (L.cells(cellParts(c)))
            teach(b.w, c, L.a, .85 * mul);
}
/* ---------- making beasts ---------- */
// The file endings each type lives in. The wiki lists these too.
const ENDINGS = {
    pixmoth: 'png jpg jpeg gif webp bmp svg heic tif tiff psd ico raw avif ai',
    subwoof: 'mp3 wav flac ogg m4a aac mid midi aiff opus wma',
    reeltail: 'mp4 mov mkv avi webm m4v wmv mpg mpeg',
    zipodillo: 'zip rar 7z gz tar iso dmg bz2 xz jar cab pkg',
    brackrab: 'js ts jsx tsx py java c cpp h cs go rs rb php html htm css sh sql swift kt lua vue yml yaml toml',
    tabulisk: 'csv tsv xls xlsx xlsm ods json xml db sqlite parquet log dat sav',
    dogear: 'txt md pdf doc docx rtf odt epub pages ppt pptx key tex',
    daemote: 'exe dll bin so app msi apk rom',
    polygoat: 'stl obj glb gltf fbx blend 3mf step dae ply',
    fontelope: 'ttf otf woff woff2 ttc eot',
    hyperlynx: 'url webloc lnk desktop torrent',
    loadstool: 'part partial crdownload download opdownload',
    inboxer: 'eml msg mbox pst ics vcf',
    cachalot: 'bak tmp cache old swp',
};
// Some files really are one thing inside another, and that is often the subtype.
const INSIDE = [
    ['docx xlsx pptx odt ods epub jar apk', 'zipodillo', ext => `a .${ext} file is really a zip inside`],
    ['svg', 'brackrab', () => 'an .svg is a picture written as code'],
    ['gif', 'reeltail', () => 'a .gif is a picture that thinks it is a video'],
    ['html htm md', 'dogear', () => 'it is code that is mostly words'],
    ['json xml', 'brackrab', () => 'its data is held together with brackets'],
];
function familyFor(ext, mime = '', magic) {
    for (const k of FILE_FAMS)
        if (ENDINGS[k]?.split(' ').includes(ext))
            return k;
    if (/^image\//.test(mime))
        return 'pixmoth';
    if (/^audio\//.test(mime))
        return 'subwoof';
    if (/^video\//.test(mime))
        return 'reeltail';
    if (/^text\//.test(mime))
        return 'dogear';
    if (/^model\//.test(mime))
        return 'polygoat';
    if (/^font\//.test(mime))
        return 'fontelope';
    if (magic && magic[0] === 0x50 && magic[1] === 0x4B)
        return 'zipodillo';
    return 'daemote';
}
// A saved creature's file starts with KILO, a format number and a 1. Its name does not matter.
const isCreatureFile = (b) => b.length > 6 && b[0] === 75 && b[1] === 73 && b[2] === 76 && b[3] === 79 && b[5] === 1;
function readBytes({ name, size, mime, modified, bytes, now, host }) {
    const ext = (/\.([a-z0-9]+)$/i.exec(name) || [, ''])[1].toLowerCase();
    let h = 2166136261 ^ size;
    const n = new Array(256).fill(0);
    for (const b of bytes) {
        h = Math.imul(h ^ b, 16777619);
        n[b]++;
    }
    h ^= h >>> 15;
    h = Math.imul(h, 2246822519);
    h ^= h >>> 13;
    h >>>= 0;
    if (isCreatureFile(bytes))
        return host ? { fam: 'kilokoo', sub: host.fam, subWhy: `it moved into a ${FAMILIES[host.fam].name}'s file`, strain: host.strain, strainWhy: 'it copied that from whoever lived there first', seed: h }
            : { fam: 'kilokoo', sub: SUB_KEYS[h % SUB_KEYS.length], subWhy: '', strain: 'corrupt', seed: h };
    let ent = 0;
    for (const c of n)
        if (c) {
            const p = c / bytes.length;
            ent -= p * Math.log2(p);
        }
    const old = modified && now && now - modified > 5 * 365.25 * 864e5;
    const strain = size === 0 ? 'null' : h % 29 === 0 ? 'corrupt' : old ? 'legacy' : size < 4096 ? 'tiny' : size > 50 * 1048576 ? 'vast'
        : ent > 7.6 ? 'dense' : ent < 4.4 ? 'sparse' : 'crisp';
    const fam = familyFor(ext, mime || '', bytes), g = Math.imul(h ^ 0x5bd1e995, 2654435761) >>> 0;
    // what is inside the file, or else the bytes, decide the subtype
    const found = INSIDE.find(([endings]) => endings.split(' ').includes(ext)), inside = found ? [found[1], found[2](ext)] : null;
    const roll = g % 100;
    let sub, subWhy = '';
    if (inside && inside[0] !== fam && roll < 50)
        [sub, subWhy] = inside;
    else if (roll % 50 < 9)
        sub = fam;
    else {
        const pool = roll % 2 ? THEME_KEYS : FAM_KEYS.filter(k => k !== fam);
        sub = pool[(g >>> 8) % pool.length];
    }
    return { fam, sub, subWhy, strain, seed: h };
}
const baseOf = (k) => THEMES[k] ? THEMES[k].grow.map(g => 55 + g * 11) : FAMILIES[k].base;
function newBeast({ fam, sub = fam, strain, seed, name, file }) {
    const r = rngFrom(seed), F = FAMILIES[fam], X = STRAINS[strain], nk = pick(Object.keys(NATURES), r), t = { ...F.temper }, s2 = baseOf(sub), t2 = eitherOf(sub).temper;
    for (const k of Object.keys(t))
        t[k] = t[k] * .7 + t2[k] * .3;
    t.band = Math.round(t.band);
    const N = NATURES[nk][2];
    for (const k of Object.keys(N))
        t[k] += N[k];
    t.band = clamp(t.band, 0, 3);
    const raw = F.base.map((v, i) => (v * .68 + s2[i] * .32) * X.mod[i] * (.93 + r() * .14));
    const s = raw.reduce((a, b) => a + b);
    const stats = {};
    STATS.forEach((k, i) => stats[k] = Math.round(raw[i] * 510 / s)); // every hatch gets the same total
    const span = 116 + X.span + Math.floor(r() * 9);
    return { id: seed.toString(36) + Math.floor(Math.random() * 1e6).toString(36), name: name || F.name, file: file || '', fam, sub, strain, seed, nature: nk, gen: 1, rank: 0,
        stats, fatigue: 0, stress: 0, bond: 35, composure: sub === fam ? 22 : 15, // pure beasts know their own mind
        age: 0, left: span, span,
        w: innate(t, r, .75), techs: [2, r() < .5 ? 4 : 0, 3].sort((a, b) => a - b).filter((v, i, a) => a.indexOf(v) === i),
        likes: pick(['scraps', 'mix', 'feast'], r), wins: 0, losses: 0, draws: 0, cups: 0, parents: null, taught: 0 };
}
// Subtypes a pairing can produce, given the lead's type.
const mergeSubs = (a, b) => [...new Set([b.fam, subOf(b), subOf(a), a.fam])];
// An item can turn the child into another type, or allow a subtype that neither parent has.
function merge(a, b, name, sub, { fam = a.fam, allow = [] } = {}) {
    if (!sub || ![...mergeSubs(a, b), fam, ...allow].includes(sub))
        sub = b.fam;
    const seed = (a.seed ^ Math.imul(b.seed, 31) ^ a.age * 7919) >>> 0;
    const c = newBeast({ fam, sub, strain: b.strain, seed, name, file: a.name + ' + ' + b.name });
    for (const k of STATS)
        c.stats[k] = Math.round(clamp(c.stats[k] + (a.stats[k] * .6 + b.stats[k] * .4 - 85) * .34, 20, 420));
    c.gen = Math.max(a.gen, b.gen) + 1;
    c.w = c.w.map((v, i) => +(v * .25 + a.w[i] * .5 + b.w[i] * .25).toFixed(3));
    c.composure = Math.round(c.composure + (a.composure + b.composure) * .12);
    c.bond = 45;
    const extra = fam === a.fam ? a.techs.filter(t => t < 8 && !c.techs.includes(t)).slice(0, 2) : [], known = new Set([a, b].flatMap(p => p.techs.map(i => techOf(p, i).name)));
    for (let i = 8; i < techCount(c); i++)
        if (known.has(techOf(c, i).name)) {
            extra.push(i);
            break;
        } // and one subtype move, if a parent knew it
    c.techs = [...c.techs, ...extra].sort((x, y) => x - y);
    c.parents = [a.name, b.name];
    return c;
}
const DRILLS = [
    { id: 'laps', name: 'Defrag laps', gain: { life: 9 } }, { id: 'ram', name: 'Ram the firewall', gain: { force: 9 } },
    { id: 'index', name: 'Sort the index', gain: { logic: 9 } }, { id: 'click', name: 'Chase the pointer', gain: { aim: 9 } },
    { id: 'race', name: 'Race the loading bar', gain: { speed: 9 } }, { id: 'packets', name: 'Catch packets', gain: { guard: 9 } },
    { id: 'haul', name: 'Haul backups', heavy: 1, gain: { force: 14, life: 7, speed: -3 } },
    { id: 'maze', name: 'Link maze', heavy: 1, gain: { logic: 14, aim: 7, force: -3 } },
    { id: 'over', name: 'Overclock sprint', heavy: 1, gain: { speed: 14, aim: 7, guard: -3 } },
    { id: 'cold', name: 'Cold storage soak', heavy: 1, gain: { guard: 14, life: 7, logic: -3 } },
];
const FOODS = {
    scraps: { name: 'Temp-file scraps', cost: 40, stress: 6, bond: -1, text: 'Cheap. Nobody is proud of this, and it will sulk.' },
    mix: { name: 'Mixed bits', cost: 130, stress: -4, bond: 2, text: 'A decent, balanced month. It takes the edge off.' },
    feast: { name: 'Warm cache feast', cost: 320, stress: -14, bond: 6, text: 'Rich and comforting. A month of this calms anyone down.' },
};
// `text` is what the game says, with no numbers in it, and `exact` is for the wiki. The shop only has an item with a `season` in those months.
const ITEMS = {
    gel: { name: 'Cooling gel', cost: 120, text: 'Eases its fatigue', exact: 'Fatigue down 25', use: b => b.fatigue = Math.max(0, b.fatigue - 25) },
    tune: { name: 'Lullaby chip', cost: 140, text: 'Eases its stress', exact: 'Stress down 20', use: b => b.stress = Math.max(0, b.stress - 20) },
    bell: { name: 'Focus bell', cost: 220, text: 'Steadies its composure', exact: 'Composure up 5', use: b => b.composure = Math.min(100, b.composure + 5) },
    tape: { name: 'Backup tape', cost: 900, text: 'Gives it a little more time, a few times at most', exact: 'Adds 5 weeks of life (3 per beast)', max: 3, use: b => { b.left += 5; b.span += 5; } },
    brush: { name: 'Defrag brush', cost: 200, text: 'A spring clean. Eases its fatigue and its stress', exact: 'Fatigue down 20 and stress down 15', season: 'Spring', use: b => { b.fatigue = Math.max(0, b.fatigue - 20); b.stress = Math.max(0, b.stress - 15); } },
    lolly: { name: 'Heat sink lolly', cost: 190, text: 'Cools it right down. Eases a lot of fatigue', exact: 'Fatigue down 45', season: 'Summer', use: b => b.fatigue = Math.max(0, b.fatigue - 45) },
    cookies: { name: 'Tin of cookies', cost: 210, text: 'It will remember who gave it these. Brings you closer', exact: 'Bond up 10', season: 'Autumn', use: b => b.bond = Math.min(100, b.bond + 10) },
    scarf: { name: 'Cable-knit scarf', cost: 220, text: 'Warm and tangled. Eases a lot of stress', exact: 'Stress down 40', season: 'Winter', use: b => b.stress = Math.max(0, b.stress - 40) },
};
function stage(b) {
    const f = b.age / (b.age + b.left || 1);
    return f < .15 ? { name: 'Sprout', mul: .8 } : f < .35 ? { name: 'Growing', mul: 1.05 } : f < .7 ? { name: 'Prime', mul: 1.3 }
        : f < .88 ? { name: 'Seasoned', mul: .95 } : { name: 'Fading', mul: .6 };
}
const wearIndex = (b) => b.fatigue + b.stress * 1.2;
const wear = (b) => { const i = wearIndex(b); return i > 150 ? 3 : i > 110 ? 2 : i > 75 ? 1 : 0; };
const slackChance = (b) => clamp((b.stress - 45) * .008 + (b.fatigue - 60) * .006 + (30 - b.bond) * .004, 0, .6);
const greatChance = (b) => clamp(.08 + (b.bond - 30) * .003 - b.fatigue * .001, .02, .32);
const statsIn = (g) => Object.keys(g);
function drillPreview(b, d) {
    const m = stage(b).mul, out = {}; // the higher a stat already is, the slower it climbs
    for (const k of statsIn(d.gain)) {
        const g = d.gain[k];
        out[k] = g > 0 ? Math.max(1, Math.round(g * m * growthMul(b, k) * clamp(1.12 - b.stats[k] / 620, .25, 1))) : g;
    }
    return out;
}
function passWeek(b, n = 1) { let extra = 0; for (let i = 0; i < n; i++) {
    const w = wear(b);
    extra += w;
    b.age++;
    b.left -= 1 + w;
} return extra; }
function tire(b, fatigue, stress) { b.fatigue = clamp(b.fatigue + fatigue, 0, 100); b.stress = clamp(b.stress + stress, 0, 100); }
const LOAD = { light: [11, 4], heavy: [21, 9], rest: [-48, -15], lesson: [8, 2], spar: [13, 3], cup: [28, 6], study: [16, 5], explore: [14, -4] };
function doDrill(b, id, r = Math.random, load = LOAD) {
    const d = DRILLS.find(x => x.id === id), pre = drillPreview(b, d), roll = r();
    const res = roll < slackChance(b) ? 'slack' : roll > 1 - greatChance(b) ? 'great' : 'ok', m = { slack: .35, ok: 1, great: 1.5 }[res], gained = {};
    for (const k of statsIn(pre)) {
        const p = pre[k], v = Math.round(p * (p > 0 ? m * (.9 + r() * .2) : 1));
        b.stats[k] = clamp(b.stats[k] + v, 20, 999);
        gained[k] = v;
    }
    tire(b, ...load[d.heavy ? 'heavy' : 'light']);
    if (b.fatigue > 75)
        b.bond = clamp(b.bond - 2, 0, 100);
    return { res, gained, extra: passWeek(b) };
}
function doRest(b, load = LOAD) { tire(b, ...load.rest); b.bond = clamp(b.bond + 1, 0, 100); return { extra: passWeek(b) }; }
function doExplore(b, load = LOAD) { tire(b, ...load.explore); b.bond = clamp(b.bond + 1, 0, 100); return { extra: passWeek(b) }; }
function doLesson(b, id, load = LOAD) {
    applyLesson(b, id);
    b.composure = clamp(b.composure + 4, 0, 100);
    b.taught++;
    tire(b, ...load.lesson);
    for (const k of ['aim', 'speed', 'guard'])
        b.stats[k] += 2;
    return { extra: passWeek(b) };
}
function endSpar(b, load = LOAD) { b.composure = clamp(b.composure + 4, 0, 100); b.taught++; tire(b, ...load.spar); for (const k of ['aim', 'speed', 'guard'])
    b.stats[k] += 3; return { extra: passWeek(b) }; }
function doStudy(b, i, load = LOAD) { const set = learnMove(b, i); tire(b, ...load.study); return { set, extra: passWeek(b, STUDY_WEEKS) }; }
const STUDY_COST = 200, STUDY_WEEKS = 2, ARCHIVE_ROOM = 24;
/* ---------- the trainer ----------
   A creature is ready for a move once it has the stat for it and, when the move comes later in a chain, enough practice with the one before.
   Practice is every time it throws a move in a cup or a spar, whether it lands or not. */
const PRACTICE = { q: 15, b: 6 };
const usesOf = (b, i) => b.used?.[i] || 0;
const strongEnough = (b, i) => { const t = techOf(b, i); return b.stats[t.needStat] >= t.need; };
const practised = (b, i) => { const was = before(b, i); return was === null || (b.techs.includes(was) && usesOf(b, was) >= PRACTICE[techOf(b, was).slot]); };
const canStudy = (b, i) => !b.techs.includes(i) && strongEnough(b, i) && practised(b, i);
const unlearned = (b) => Array.from({ length: techCount(b) }, (_, i) => i).filter(i => !b.techs.includes(i)), readyFor = (b) => unlearned(b).filter(i => canStudy(b, i)).map(i => techOf(b, i));
function practise(b, uses) { b.used = { ...b.used }; for (const [i, n] of Object.entries(uses))
    b.used[+i] = usesOf(b, +i) + n; }
// What stands between it and its next move: a move to use more, or the stat that is closest. Nothing, once it knows them all.
function nextStep(b) {
    const left = unlearned(b).filter(i => !canStudy(b, i)), held = left.filter(i => strongEnough(b, i)).map(i => before(b, i)).find(i => b.techs.includes(i)), short = (i) => { const t = techOf(b, i); return t.need - b.stats[t.needStat]; };
    const weak = left.filter(i => !strongEnough(b, i)).sort((x, y) => short(x) - short(y))[0];
    return { ...(held === undefined ? {} : { practise: techOf(b, held) }), ...(weak === undefined ? {} : { train: techOf(b, weak).needStat }) };
}
function feed(b, k) { const f = FOODS[k], like = b.likes === k; tire(b, 0, f.stress - (like ? 6 : 0)); b.bond = clamp(b.bond + f.bond + (like ? 3 : 0), 0, 100); return like; }
// Learning from watching you: every choice you made while driving.
function learnFromDemo(b, log, mul = 1) {
    const m = {};
    for (const e of log) {
        const k = e.cell + ':' + e.a;
        m[k] = (m[k] || 0) + (e.a >= 4 ? 1 : e.a === 3 ? .6 : .22);
    }
    for (const k in m) {
        const [c, a] = k.split(':').map(Number);
        teach(b.w, c, a, Math.min(1.5, m[k] * .5) * mul);
    }
    return Object.keys(m).length;
}
/* ---------- rivals and cups ---------- */
const STYLES = {
    rusher: ['Rusher', 'Charges straight in and swings.', 'Cover up when it is loaded, then hit back.', { band: 0, aggro: 1, patience: -.6, guard: -.6, big: .4 }, ['close', 'swing', 'chip']],
    sniper: ['Sniper', 'Stays far away and picks at you.', 'Get in there. It is weak up close.', { band: 3, aggro: .9, patience: .1, guard: -.4, big: .4 }, ['chip', 'swing', 'chip']],
    turtle: ['Turtle', 'Covers up and waits you out.', 'Chip away while it is calm, or use a piercing technique.', { band: 1, aggro: .1, patience: .5, guard: 1.2, big: .1 }, ['cover', 'chip', 'cover']],
    hoarder: ['Hoarder', 'Saves charge for one huge hit.', 'Hit early. Cover up once it is loaded.', { band: 2, aggro: -.7, patience: 1, guard: .1, big: 1.5 }, ['save', 'swing', 'cover']],
    pest: ['Pest', 'Endless quick hits at mid range.', 'It never saves up, so big hits are safe.', { band: 2, aggro: 1.5, patience: -.6, guard: -.2, big: -1 }, ['chip', 'cover', 'chip']],
};
const RIVAL_TOTAL = [470, 690, 940, 1200, 1460, 1680], RIVAL_CALM = [8, 22, 40, 58, 74, 88];
const RIVAL_NAMES = 'Biscuit,Thumbs,Old Ini,Marrow,Kernel Pip,Dotty,Rasp,Quill,Fennel,Bodkin,Static,Mimeo,Pudding,Crumb,Vesper,Tatters,Clunk,Hob,Moss,Ferro,Gizzard,Lint,Oxide,Wick,Peg,Sorrel,Tock,Brindle'.split(',');
const KEEPERS = 'Ada,Moth,Ines,Barnaby,Yuki,Osei,Petra,Lund,Cass,Tomas,Wren,Ibo'.split(',');
function rival(rank, seed, used = []) {
    const r = rngFrom(seed), fam = pick(FAM_KEYS, r), st = pick(Object.keys(STYLES), r);
    const hatched = newBeast({ fam, sub: r() < .2 ? fam : pick(SUB_KEYS, r), strain: pick(['crisp', 'dense', 'sparse', 'legacy', 'tiny', 'vast'], r), seed: Math.floor(r() * 4e9) });
    let nm = pick(RIVAL_NAMES, r);
    while (used.includes(nm))
        nm = pick(RIVAL_NAMES, r);
    used.push(nm);
    const f = RIVAL_TOTAL[rank] * (.94 + r() * .12) / 510;
    for (const k of STATS)
        hatched.stats[k] = Math.round(hatched.stats[k] * f);
    const b = Object.assign(hatched, { name: nm, keeper: pick(KEEPERS, r), style: st, rank, composure: RIVAL_CALM[rank], rival: true });
    b.w = innate(STYLES[st][3], r, .3);
    const drill = STYLES[st][4];
    for (let i = 0; i < rank * 1.6; i++)
        applyLesson(b, drill[i % drill.length], .7); // better keepers teach their beasts
    const n = Math.min(8, 3 + rank), all = techCount(b);
    while (b.techs.length < n) {
        const t = Math.floor(r() * all);
        if (!b.techs.includes(t))
            b.techs.push(t);
    }
    b.techs.sort((x, y) => x - y);
    return b;
}
// Exams are three set bouts. Open cups take turns between four formats, sized so that nobody fights more than three times.
const CUPS = {
    robin: { name: 'Round robin', text: 'Four creatures, and everyone meets everyone. The table decides.', foes: 3 },
    knockout: { name: 'Knockout', text: 'Eight creatures. Lose once and you are out.', foes: 7 },
    groups: { name: 'Groups and a final', text: 'Two groups of three. The winner of each group goes to the final.', foes: 5 },
    swiss: { name: 'Swiss', text: 'Eight creatures, three rounds, and nobody is knocked out. Winners meet winners, and the table decides.', foes: 7 },
};
const cupFormat = (w) => w % 8 === 0 ? null : Object.keys(CUPS)[Math.floor(w / 8) % 4];
function makeCup(rank, exam, seed, format = null) { const used = []; return { rank, exam, format, foes: Array.from({ length: format ? CUPS[format].foes : 3 }, (_, i) => i).map(i => rival(rank, (seed * 101 + i * 7717 + rank * 13) >>> 0, used)) }; }
const PRIZE = [350, 550, 850, 1300, 2000, 3500], RUNNER_UP = .45; // second place, or any two wins, earns this share
/* ---------- the bout ---------- */
const BAND_AT = [14, 34, 56], WALL = 50, TOUCH = 7, DT = 1 / 30, BOUT = 60, SWAP = 4, NONE = Array(NA).fill(0);
const DRAW = 2; // in place of a winner (0 or 1): time ran out with both on the same percentage of health
const bandOf = (gap) => gap < BAND_AT[0] ? 0 : gap < BAND_AT[1] ? 1 : gap < BAND_AT[2] ? 2 : 3;
class Bout {
    r;
    t;
    over;
    events;
    control;
    input;
    calls;
    f;
    constructor(a, b, { control = 'none', rand = Math.random } = {}) {
        this.r = rand;
        this.t = 0;
        this.over = null;
        this.events = [];
        this.control = control;
        this.input = null;
        this.calls = control === 'calls' ? 3 : 0;
        this.f = [a, b].map((m, i) => {
            const tired = 1 - Math.max(0, wearIndex(m) - 60) * .002;
            const max = Math.round((85 + m.stats.life * .85));
            return { m, i, x: i ? 34 : -34, hp: max, max, charge: 50, rate: FAMILIES[m.fam].charge * tired,
                act: 2, next: .2 + rand() * .3, wind: null, stun: 0, streak: 0, log: [], T: temperature(m.composure - Math.max(0, wearIndex(m) - 60) * .35), order: null,
                kits: loadoutsOf(m).map((_, k) => loadout(m, k)), kit: m.chosen || 0, slots: loadout(m), hold: 0, dealt: 0, uses: {} };
        });
    }
    get gap() { return this.f[1].x - this.f[0].x; }
    get band() { return bandOf(this.gap); }
    cell(f) { const o = this.f[1 - f.i]; return cellOf(o.charge >= 58 || !!o.wind, this.band, chargeLvl(f.charge)); }
    mask(f) {
        const [q, b] = f.slots[this.band];
        return [true, f.i ? f.x < WALL - 1 : f.x > -WALL + 1, f.charge < 98, true, !!q && f.charge >= q.cost, !!b && f.charge >= b.cost];
    }
    cornered(f) { return !this.mask(f)[1]; } // its back is to the wall, so it can go no farther
    hitChance(f, t) { const o = this.f[1 - f.i]; return clamp(t.hit + (f.m.stats.aim - o.m.stats.speed) * .07 + (f.charge - 50) * .12 + f.streak * 12, 15, 97); }
    damage(f, t) {
        const o = this.f[1 - f.i], atk = f.m.stats[t.kind === 'F' ? 'force' : 'logic'], def = o.m.stats.guard;
        return t.pow * Math.pow((atk + 60) / (def + 60), .5) * (.8 + atk / 480) * (.85 + .3 * f.charge / 100);
    }
    // Switching loadouts costs no charge, but it takes a while before it can be done again.
    canSwap(f) { return !this.over && !f.hold && !f.wind && !f.stun && this.differ(f); }
    differ(f) { const [x, y] = f.kits.map(k => k.flat().map(t => t?.i ?? -1).join()); return x !== y; }
    swap(f) { if (!this.canSwap(f))
        return false; f.kit = 1 - f.kit; f.slots = f.kits[f.kit]; f.hold = SWAP; this.events.push({ e: 'swap', i: f.i, to: f.kit }); return true; }
    // On its own, a creature compares what the two loadouts are worth from where it stands: the damage it can expect from
    // the hits it has the charge for, weighed by how much it likes to throw them. The better one is likelier, so that it
    // uses both when they are close. The calmer it is, the more reliably it goes for the better one.
    rethink(f) {
        const here = (k) => f.kits[k][this.band].map(t => t?.i).join();
        if (!this.canSwap(f) || here(0) === here(1))
            return;
        const o = this.f[1 - f.i], p = f.order ? NONE.map((_, a) => +(a === f.order.a)) : odds(f.m.w, this.cell(f), f.T), covered = o.act === 3 && !o.wind;
        const worth = (k) => f.kits[k][this.band].reduce((s, t, i) => s + (t && f.charge >= t.cost ? p[4 + i] * this.hitChance(f, t) * this.damage(f, t) * (1 + t.crit / 100 * (CRIT_MUL - 1)) * (covered && t.tag !== 'pierce' ? .32 : 1) : 0), 0);
        const now = worth(f.kit), other = worth(1 - f.kit);
        if (other > 0 && this.r() < 1 / (1 + (now / other) ** (1 / f.T)))
            this.swap(f);
    }
    start(f, a) {
        f.act = a;
        if (a < 4)
            return;
        const t = f.slots[this.band][a - 4];
        f.wind = { t, left: t.slot === 'q' ? .4 : .85, hit: this.hitChance(f, t), dmg: this.damage(f, t), entry: f.log[f.log.length - 1] };
        f.charge -= t.cost;
        f.uses[t.i] = (f.uses[t.i] || 0) + 1;
        this.events.push({ e: 'wind', i: f.i, t });
        const o = this.f[1 - f.i]; // the other side gets a chance to react
        if (!o.wind && !o.stun)
            o.next = Math.min(o.next, clamp(.5 - o.m.stats.speed * .0006, .2, .5) * (.8 + this.r() * .6));
    }
    note(f, cell, a) { const e = { t: +this.t.toFixed(1), cell, a, band: this.band, charge: Math.round(f.charge), dealt: 0, took: 0 }; f.log.push(e); return e; }
    decide(f) {
        this.rethink(f);
        const cell = this.cell(f), mask = this.mask(f);
        let a;
        if (f.order) {
            a = f.order.a;
            if (!mask[a])
                a = a >= 4 ? (this.nearest(f, a)) : 2;
            if (this.t > f.order.until)
                f.order = null;
            else if (a >= 4)
                f.order = null;
        }
        else {
            const p = odds(f.m.w, cell, f.T, mask);
            let x = this.r();
            a = 0;
            while (a < NA - 1 && (x -= p[a]) > 0)
                a++;
            while (!mask[a])
                a = 2;
        }
        this.note(f, cell, a);
        this.start(f, a);
        f.next = clamp(.62 - f.m.stats.speed * .0005, .32, .62) * (.85 + this.r() * .3) + (a === 3 ? .35 : 0);
    }
    nearest(f, a) {
        const s = a - 4;
        let best = null;
        for (const [b, sl] of f.slots.entries())
            if (sl[s] && (best === null || Math.abs(b - this.band) < Math.abs(best - this.band)))
                best = b;
        return best === null || best === this.band ? 2 : best < this.band ? 0 : 1;
    }
    call(a) {
        if (this.calls < 1 || this.over)
            return null;
        this.calls--;
        const f = this.f[0], ok = this.r() < .45 + f.m.bond * .006;
        if (ok) {
            f.order = { a, until: this.t + 1.6 };
            f.next = Math.min(f.next, .1);
        }
        this.events.push({ e: 'call', ok, a });
        return ok;
    }
    drive(f) {
        f.next -= DT;
        const want = this.input === null ? 2 : this.input, mask = this.mask(f);
        if (want >= 4) {
            if (mask[want]) {
                this.note(f, this.cell(f), want);
                this.start(f, want);
                this.input = null;
                f.next = .3;
                return;
            }
            f.act = 2;
        }
        else
            f.act = want === 1 && !mask[1] ? 2 : want;
        if (f.next <= 0) {
            this.note(f, this.cell(f), f.act);
            f.next = .5;
        }
    }
    // Some moves carry the one who throws them closer or farther away, hit or miss. Nobody can go through the foe or the wall.
    carry(f, step) { if (!step)
        return; const by = step > 0 ? Math.min(step, Math.max(0, this.gap - TOUCH)) : step; f.x = clamp(f.x + (f.i ? -by : by), -WALL, WALL); }
    land(f) {
        const o = this.f[1 - f.i], { t, hit, dmg, entry } = f.wind;
        f.wind = null;
        f.stun = t.slot === 'q' ? .25 : .45;
        if (this.r() * 100 > hit) {
            f.streak++;
            if (entry)
                entry.miss = true;
            this.events.push({ e: 'miss', i: f.i, t });
            this.carry(f, t.step);
            return;
        }
        f.streak = 0;
        const crit = this.r() * 100 < t.crit, covered = o.act === 3 && !o.wind;
        let d = dmg * (.93 + this.r() * .14) * (crit ? CRIT_MUL : 1) * (covered && t.tag !== 'pierce' ? .32 : 1);
        d = Math.max(1, Math.round(d));
        o.hp = Math.max(0, o.hp - d);
        f.dealt += d;
        if (entry)
            entry.dealt += d;
        const oe = o.log[o.log.length - 1];
        if (oe) {
            oe.took += d;
            if (covered)
                oe.blocked = true;
        }
        if (covered)
            o.charge = Math.min(100, o.charge + 7);
        o.charge = Math.max(0, o.charge - t.sap);
        const push = (t.tag === 'knock' ? 16 : t.slot === 'b' ? 5 : 1.5) * (covered ? .3 : 1);
        o.x = clamp(o.x + (o.i ? push : -push), -WALL, WALL);
        this.carry(f, t.step);
        if (!covered && !o.wind && t.slot === 'b') {
            o.stun = .3;
            o.next = Math.max(o.next, .3);
        }
        this.events.push({ e: 'hit', i: f.i, t, d, crit, covered });
        if (o.hp <= 0)
            this.end(f.i, 'KO');
    }
    end(w, how) { this.over = { w, how }; this.events.push({ e: 'end', w, how }); }
    step() {
        if (this.over)
            return;
        this.t += DT;
        for (const f of this.f) {
            f.hold = Math.max(0, f.hold - DT);
            const o = this.f[1 - f.i], away = f.i ? 1 : -1;
            f.charge = Math.min(100, f.charge + f.rate * DT * (f.wind ? .3 : f.act === 3 ? .45 : f.act === 2 ? 1.35 : .85));
            if (f.wind) {
                f.wind.left -= DT;
                if (f.wind.left <= 0) {
                    this.land(f);
                    if (this.over)
                        return;
                }
                continue;
            }
            if (f.stun > 0) {
                f.stun = Math.max(0, f.stun - DT);
                if (f.stun > 0) {
                    f.act = 2;
                    continue;
                }
            }
            if (f.i === 0 && this.control === 'full')
                this.drive(f);
            else {
                f.next -= DT;
                if (f.next <= 0)
                    this.decide(f);
            }
            if (f.wind)
                continue;
            const v = (15 + f.m.stats.speed * .022) * DT;
            if (f.act === 1)
                f.x = clamp(f.x + away * v * .8, -WALL, WALL);
            if (f.act === 0) {
                if (this.gap > TOUCH + v)
                    f.x -= away * v;
                else if (f.charge >= 8 && !o.wind) {
                    f.charge -= 8;
                    o.x = clamp(o.x - away * 13, -WALL, WALL);
                    f.stun = .35;
                    this.events.push({ e: 'shove', i: f.i });
                }
            }
        }
        if (this.t >= BOUT) {
            const [a, b] = this.f.map(f => Math.round(f.hp / f.max * 100));
            this.end(a === b ? DRAW : a > b ? 0 : 1, 'time');
        }
    }
    run() { while (!this.over)
        this.step(); return this.over; }
}
// The most telling moments of a bout, for the after-spar chat.
function moments(f, n = 5) {
    const c = f.log.map((e, i) => ({ ...e, i, score: (e.dealt * (e.a >= 4 ? 1 : 0)) + e.took * 1.15 + (e.miss ? 12 : 0) + (e.blocked ? 25 : 0) })).filter(e => e.score > 0).sort((a, b) => b.score - a.score);
    const out = [], seen = {};
    for (const e of c) {
        const k = e.cell + ':' + e.a;
        if (seen[k])
            continue;
        seen[k] = 1;
        out.push(e);
        if (out.length >= n)
            break;
    }
    return out.sort((a, b) => a.t - b.t);
}
function review(b, m, verdict, instead) {
    if (verdict === 'good') {
        teach(b.w, m.cell, m.a, 1.5);
        b.bond = clamp(b.bond + 1, 0, 100);
    }
    else if (instead != null)
        teach(b.w, m.cell, instead, 1.9);
}
/* ---------- new game / weeks ---------- */
const cupWeek = (w) => w % 4 === 0, examWeek = (w) => w % 8 === 0;
const newGame = () => ({ v: 1, seq: 0, at: 0, week: 1, cash: 900, beast: null, archive: [], items: { gel: 1, tune: 1 }, itemUsed: false, best: 0, champion: 0, seen: {}, cupSeed: Math.floor(Math.random() * 1e6), log: [], open: [...STARTERS], won: 0, ranch: {}, themes: [], extras: {} });
export { RULES, FILES_FROM, NA, CELLS, clamp, rngFrom, pick, STATS, STAT_INFO, RANKS, CONTROL, CONTROL_TEXT, FAMILIES, FAM_KEYS, FILE_FAMS, ANY_FAM, STARTERS, TAG_TEXT, CRIT, CRIT_MUL, strength, techOf, techCount, LOADOUTS, SPOTS, movesFor, loadoutsOf, loadout, setMove, spotOf, spotsOf, GROWTH, THEMES, THEME_KEYS, ANY_THEME, SUB_KEYS, ANY_SUB, subOf, subName, isPure, kindName, grade, gradeLetter, growthMul, mergeSubs, STRAINS, NATURES, ACTIONS, ACTION_TEXT, BANDS, CHARGES, cellOf, cellParts, odds, teach, temperature, LESSONS, applyLesson, isCreatureFile, ENDINGS, INSIDE, familyFor, readBytes, newBeast, merge, DRILLS, FOODS, ITEMS, LOAD, stage, wear, wearIndex, slackChance, greatChance, drillPreview, passWeek, tire, doDrill, doRest, doExplore, doLesson, endSpar, doStudy, canStudy, readyFor, practised, practise, usesOf, nextStep, before, PRACTICE, STUDY_COST, STUDY_WEEKS, ARCHIVE_ROOM, feed, learnFromDemo, STYLES, RIVAL_TOTAL, rival, makeCup, CUPS, cupFormat, PRIZE, RUNNER_UP, Bout, moments, review, cupWeek, examWeek, newGame, BOUT, SWAP, DRAW, WALL, BAND_AT, TOUCH, bandOf, DT, };
export { an, COSTUMES, COSTUME_TEXT };
