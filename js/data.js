/**
 * Nour Khawajah — Portfolio, RACER (Free 3D Formula Racing), SKYBOUND, LIFE6 Latest & LIFE 1
 * Single source of truth for projects, 5 original Formula GP teams, clean media gallery,
 * system requirements, permanent download CDN URLs, and plain-English legal & license credits.
 */

export const RELEASE_URLS = {
  skybound:
    'https://github.com/nouraldenkhawajah-source/nouraldenkhawajah-source.github.io/releases/download/v1.0.0/SKYBOUND-macOS.zip',
  life6:
    'https://github.com/nouraldenkhawajah-source/nouraldenkhawajah-source.github.io/releases/download/v1.0.0/LIFE6-Latest-macOS.zip',
};

export const PROFILE = {
  name: 'Nour Khawajah',
  monogram: 'NK',
  contactEmail: 'contact@nourkhawajah.dev',
  supportEmail: 'support@life1game.com',
  legalEmail: 'legal@life1game.com',
};

export const PROJECTS = [
  {
    id: 'racer',
    title: 'RACER',
    madeBy: 'Made by Gemini 4 Neon',
    status: 'Playable Now · Free',
    isLive: true,
    summary:
      'Free 3D open-wheel Formula racing in your browser with bots, multiplayer rooms, active DRS, and five original teams.',
    image: 'assets/images/racer-grid-hero.webp',
    href: 'racer.html',
    playHref: 'racer.html#race',
  },
  {
    id: 'skybound',
    title: 'SKYBOUND',
    madeBy: 'Made by Codex 6.1 SOL',
    status: 'Playable · Free Download',
    isLive: true,
    summary:
      'Flight life simulator and open world. Fly a full commercial airliner, walk the cabin and airport, or drive to your villa.',
    image: 'assets/images/skybound-hero.webp',
    href: 'download.html#skybound',
    downloadHref: RELEASE_URLS.skybound,
  },
  {
    id: 'life6',
    title: 'LIFE6 Latest',
    madeBy: 'Made by Claude Opus 5.5',
    status: 'Playable · Free Download',
    isLive: true,
    summary:
      'Flight life simulator and coastal open world with a walkable 168-seat airliner, two airports, villa, and vehicles.',
    image: 'assets/images/life6-hero.webp',
    href: 'download.html#life6',
    downloadHref: RELEASE_URLS.life6,
  },
  {
    id: 'life1',
    title: 'LIFE 1',
    status: 'Coming Soon',
    isLive: false,
    summary:
      'Upcoming open-world game with a playable character on foot, supercars, a private cliffside villa, and a coastal city.',
    image: 'assets/images/life1-openworld-hero.webp',
    href: 'download.html',
  },
];

/**
 * RACER — 5 Original Open-Wheel Formula Grand Prix Teams ONLY
 * 100% original unbranded Formula chassis & liveries — zero real-world trademarks.
 */
export const FORMULA_TEAMS = [
  {
    id: 'apex-gp01',
    gameId: 'apex_gp01',
    name: 'APEX GP-01',
    tier: 'Crimson Works · Formula GP',
    summary: 'High-downforce ground-effect chassis tuned for balanced cornering grip and sharp braking stability.',
    drivetrain: 'RWD · 1.6 L V6 Turbo-Hybrid · 8-Speed Sequential · Active DRS',
    hp: 1020,
    zeroTo100: '2.1 s',
    topKmh: 358,
    weightKg: '798 kg',
    colorHex: '#d91e18',
    image: 'assets/images/team-apex-gp01.webp',
    thumb: 'assets/images/team-apex-gp01-800.webp',
    ratings: { speed: 96, accel: 98, braking: 99, grip: 99 },
    paints: [
      { name: 'Apex Crimson', hex: '#c81212' },
      { name: 'Signal Scarlet', hex: '#e5241b' },
      { name: 'Carbon Test Spec', hex: '#181c24' },
      { name: 'Glacier White', hex: '#e5e9f0' },
    ],
  },
  {
    id: 'solara-gp02',
    gameId: 'solara_gp02',
    name: 'SOLARA V6-R',
    tier: 'High-Downforce Aero · Formula GP',
    summary: 'Deep undercut sidepods and maximum rear wing load engineered to dominate high-speed sweepers.',
    drivetrain: 'RWD · 1.6 L V6 Turbo-Hybrid · 8-Speed Sequential · Active DRS',
    hp: 1015,
    zeroTo100: '2.1 s',
    topKmh: 354,
    weightKg: '796 kg',
    colorHex: '#1d4ed8',
    image: 'assets/images/team-solara-gp02.webp',
    thumb: 'assets/images/team-solara-gp02-800.webp',
    ratings: { speed: 94, accel: 97, braking: 100, grip: 100 },
    paints: [
      { name: 'Solara Navy', hex: '#14244d' },
      { name: 'Circuit Cobalt', hex: '#1e40af' },
      { name: 'Midnight Carbon', hex: '#121622' },
      { name: 'Solar Gold', hex: '#ca8a04' },
    ],
  },
  {
    id: 'velox-gp03',
    gameId: 'velox_gp03',
    name: 'VELOX E-TURBO',
    tier: 'Low-Drag Velocity · Formula GP',
    summary: 'Trimmed straight-line aero package and high-boost hybrid mapping built for 366 km/h DRS overtakes.',
    drivetrain: 'RWD · 1.6 L High-Boost V6 Hybrid · 8-Speed · Active DRS',
    hp: 1035,
    zeroTo100: '2.1 s',
    topKmh: 366,
    weightKg: '800 kg',
    colorHex: '#f96b00',
    image: 'assets/images/team-velox-gp03.webp',
    thumb: 'assets/images/team-velox-gp03-800.webp',
    ratings: { speed: 100, accel: 99, braking: 96, grip: 95 },
    paints: [
      { name: 'Papaya Velocity', hex: '#f06408' },
      { name: 'Amber Copper', hex: '#d9540f' },
      { name: 'Stealth Carbon', hex: '#171a22' },
      { name: 'Polar Silver', hex: '#d8dee9' },
    ],
  },
  {
    id: 'nordic-gp04',
    gameId: 'nordic_gp04',
    name: 'NORDIC SILVER-X',
    tier: 'Precision Endurance · Formula GP',
    summary: 'Ultra-consistent aero balance and progressive throttle response built for relentless race pace.',
    drivetrain: 'RWD · 1.6 L Precision Hybrid V6 · 8-Speed · Active DRS',
    hp: 1018,
    zeroTo100: '2.1 s',
    topKmh: 360,
    weightKg: '798 kg',
    colorHex: '#00d2be',
    image: 'assets/images/team-nordic-gp04.webp',
    thumb: 'assets/images/team-nordic-gp04-800.webp',
    ratings: { speed: 97, accel: 98, braking: 99, grip: 98 },
    paints: [
      { name: 'Nordic Silver', hex: '#b8c2ce' },
      { name: 'Graphite Arrow', hex: '#28303d' },
      { name: 'Arctic Teal', hex: '#0d9488' },
      { name: 'Obsidian Black', hex: '#14171e' },
    ],
  },
  {
    id: 'emerald-gp05',
    gameId: 'emerald_gp05',
    name: 'EMERALD AERO-GT',
    tier: 'Qualifying Attack · Formula GP',
    summary: 'Featherweight 794 kg chassis with razor-sharp turn-in agility and a screaming 13,800 RPM redline.',
    drivetrain: 'RWD · 1.6 L Lightweight Hybrid V6 · 8-Speed · Active DRS',
    hp: 1012,
    zeroTo100: '2.0 s',
    topKmh: 355,
    weightKg: '794 kg',
    colorHex: '#10b981',
    image: 'assets/images/team-emerald-gp05.webp',
    thumb: 'assets/images/team-emerald-gp05-800.webp',
    ratings: { speed: 95, accel: 100, braking: 99, grip: 100 },
    paints: [
      { name: 'Racing Emerald', hex: '#065f46' },
      { name: 'Deep Pine Metallic', hex: '#064e3b' },
      { name: 'Volt Lime', hex: '#65a30d' },
      { name: 'Raw Carbon', hex: '#14191e' },
    ],
  },
];

export const RACING_MEDIA = [
  {
    title: 'Formula Starting Grid',
    category: 'track',
    kind: 'Key Art',
    caption: 'Original open-wheel Formula teams lined up under five red start lights at golden hour.',
    image: 'assets/images/racer-grid-hero.webp',
    thumb: 'assets/images/racer-grid-hero-800.webp',
  },
  {
    title: 'Twilight Wet-Track Duel',
    category: 'track',
    kind: 'Key Art',
    caption: 'Wheel-to-wheel Formula battle climbing through a rain-soaked forest corner with glowing rain LEDs.',
    image: 'assets/images/racer-rain-action.webp',
    thumb: 'assets/images/racer-rain-action-800.webp',
  },
  {
    title: 'APEX GP-01 Studio',
    category: 'teams',
    kind: 'Team Showcase',
    caption: 'Crimson Works open-wheel Formula chassis with sculpted undercut sidepods and carbon floor.',
    image: 'assets/images/team-apex-gp01.webp',
    thumb: 'assets/images/team-apex-gp01-800.webp',
  },
  {
    title: 'SOLARA V6-R Studio',
    category: 'teams',
    kind: 'Team Showcase',
    caption: 'Deep matte navy and solar-gold high-downforce Formula Grand Prix contender.',
    image: 'assets/images/team-solara-gp02.webp',
    thumb: 'assets/images/team-solara-gp02-800.webp',
  },
  {
    title: 'VELOX E-TURBO Studio',
    category: 'teams',
    kind: 'Team Showcase',
    caption: 'Papaya and exposed carbon low-drag Formula machine tuned for maximum straightline velocity.',
    image: 'assets/images/team-velox-gp03.webp',
    thumb: 'assets/images/team-velox-gp03-800.webp',
  },
  {
    title: 'NORDIC SILVER-X Studio',
    category: 'teams',
    kind: 'Team Showcase',
    caption: 'Brushed liquid silver and arctic teal endurance-spec open-wheel Formula car.',
    image: 'assets/images/team-nordic-gp04.webp',
    thumb: 'assets/images/team-nordic-gp04-800.webp',
  },
  {
    title: 'EMERALD AERO-GT Studio',
    category: 'teams',
    kind: 'Team Showcase',
    caption: 'Metallic racing emerald and lime lightweight qualifying Formula chassis.',
    image: 'assets/images/team-emerald-gp05.webp',
    thumb: 'assets/images/team-emerald-gp05-800.webp',
  },
];

export const SYSTEM_REQS = {
  browser: [
    ['Game', 'RACER — 3D Formula Racing'],
    ['Browser', 'Chrome, Safari, Firefox, or Edge (WebGL 2)'],
    ['Account', 'Optional free Sign Up inside RACER'],
  ],
  desktop: [
    ['Games', 'SKYBOUND (835 MB) & LIFE6 Latest (386 MB)'],
    ['Platform', 'macOS 13+ (Apple Silicon & Intel)'],
    ['Engine', 'Godot 4.7.2 bundled inside each app'],
  ],
};

export const DOWNLOAD_FAQS = [
  {
    q: 'How do I open SKYBOUND or LIFE6 Latest on Mac?',
    a: 'Unzip the downloaded archive, right-click the .app, and choose Open -> Open (first launch caches 3D assets for ~15–30 seconds).',
  },
  {
    q: 'Do I need to install Godot separately?',
    a: 'No. Both macOS downloads are self-contained and bundle the universal Godot 4.7.2 runtime inside the app.',
  },
  {
    q: 'Does RACER require a download or account?',
    a: 'No. RACER runs free in your browser immediately; driver accounts are optional inside the game.',
  },
];

/**
 * Simple, Plain-English, Legally Complete Rules & Open-Asset Credits
 */
export const LEGAL_DOCS = {
  privacy: {
    tab: 'Privacy',
    title: 'Privacy Policy',
    updated: 'Updated December 2026',
    sections: [
      {
        heading: 'What We Collect',
        paragraphs: [
          'Browsing this site and playing as a guest requires zero personal data. We use zero ad trackers and never sell user data.',
          'If you optionally create a RACER account, your name, handle, email, salted SHA-256 password hash, and lap stats are stored locally in your browser.',
        ],
      },
      {
        heading: 'Your Rights & Age (GDPR / CCPA / COPPA)',
        paragraphs: [
          'You can export or permanently delete your RACER account anytime inside your Driver Profile, or email legal@life1game.com.',
          'Creating an account requires age 13+ (or 16+ where required by local EU law without parental consent).',
        ],
      },
    ],
  },
  terms: {
    tab: 'Terms & EULA',
    title: 'Terms of Use & Free License',
    updated: 'Updated December 2026',
    sections: [
      {
        heading: 'Free Personal License',
        paragraphs: [
          'RACER, SKYBOUND, LIFE6 Latest, and LIFE 1 are free for personal, non-commercial play. Do not resell, monetize, tamper with scores, or redistribute modified copies as your own.',
        ],
      },
      {
        heading: 'Work in Progress & Liability',
        paragraphs: [
          'All games are actively in development and provided "as is" without warranties. The creator is not liable for indirect damages or local browser data loss.',
        ],
      },
    ],
  },
  copyright: {
    tab: 'Copyright & Licenses',
    title: 'Copyright & Open Asset Credits',
    updated: 'Updated December 2026',
    sections: [
      {
        heading: 'Ownership & Non-Affiliation',
        paragraphs: [
          '© 2026 Nour Khawajah. Original code, site design, and custom rigs are protected by copyright. These are independent projects — not affiliated with or endorsed by Formula One, FIA, any airline, carmaker, or AI company (Claude/Anthropic, Gemini/Google, OpenAI).',
        ],
      },
      {
        heading: 'Open Licenses (CC BY 4.0 / CC0 / MIT)',
        paragraphs: [
          'RACER Formula Chassis (CC BY 4.0): Derived from "Formula F226" by CarlosCG31 (https://sketchfab.com/3d-models/formula-f226-a4dd03155ab64a6a9b7c677af189c1a1), modified & rigged for RACER (https://creativecommons.org/licenses/by/4.0/).',
          'RACER Music (CC BY 4.0): "Aerosol of my Love", "Floating Cities", "Equatorial Complex", "Ether Vox", "Nightdreams", "Chill Wave", and "Newer Wave" by Kevin MacLeod (incompetech.com).',
          'Engines & Packs: Godot Engine 4.7.2 (MIT), Three.js (MIT), Rapier 3D (Apache-2.0), Poly Haven & Kenney & Quaternius (CC0), pmndrs/racing-game SFX (MIT), and amvlab aircraft meshes (CC BY 4.0; full desktop credits inside CREDITS.md).',
        ],
      },
      {
        heading: 'Copyright / DMCA Requests',
        paragraphs: [
          'To report an IP concern, email legal@life1game.com with the work, URL, and contact details for prompt review.',
        ],
      },
    ],
  },
  cookies: {
    tab: 'Cookies',
    title: 'Cookie & Storage Notice',
    updated: 'Updated December 2026',
    sections: [
      {
        heading: 'Essential Storage Only',
        paragraphs: [
          'We only store essential preferences (cookie choice, km/h or mph unit, bug reports, and optional RACER local account). Zero advertising or cross-site tracking cookies are used.',
        ],
      },
    ],
  },
};
