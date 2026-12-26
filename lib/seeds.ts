import type { CatKey } from "./types";

/** Topics. */
export const CATS: Record<CatKey, { label: string }> = {
  startups: { label: "Startups" },
  mech: { label: "Mechanical engineering" },
  gtm: { label: "Go-to-market & sales" },
};
export const CAT_KEYS = Object.keys(CATS) as CatKey[];

export interface Seed {
  /** YouTube handle, without the @. Also the key a stored source is matched to its seed by, so keep it stable. */
  h: string;
  /** Channel ID (UC…), tried before any handle. Accepted only if the channel's name matches n or aka. */
  id?: string;
  /** Other handles to try before h */
  alt?: string[];
  /** Other names the channel goes by, for checking that id points at the right channel */
  aka?: string[];
  n: string;
  c: CatKey;
  /** Covers many subjects, so each video must match the topic on its own */
  broad?: boolean;
  note: string;
}

/**
 * Raise this when a seed's id, alt or handle is corrected. Seeds that a
 * browser had marked "not found" are then looked up once more.
 */
export const SEED_REV = 3;

/**
 * Starting sources. Every ID was read from the channel's own YouTube page.
 * The startup and go-to-market lists lean on what top venture firms publish
 * and point to: the channels behind the YC Library, First Round Review's
 * videos, and the firms' own channels and the ones they feature.
 */
export const SEEDS: Seed[] = [
  // Startups
  { h: "ycombinator", id: "UCcefcZRL2oaA_uBNeo5UOWg", n: "Y Combinator", c: "startups", note: "Startup School lectures, office hours, partner talks" },
  { h: "stanfordecorner", id: "UCctkeBNtFIOn7Yl_9TTj_4w", alt: ["ecorner"], n: "Stanford eCorner", c: "startups", note: "Entrepreneurial Thought Leaders lecture series" },
  { h: "LennysPodcast", id: "UC6t1O76G0jYXOAoYCm153dA", n: "Lenny's Podcast", c: "startups", note: "Long operator interviews on product and growth" },
  { h: "AcquiredFM", id: "UCyFqFYfTW2VoIQKylJ04Rtw", n: "Acquired", c: "startups", note: "Multi-hour company histories and strategy" },
  { h: "a16z", id: "UC9cn0TuPq4dnbTY-CBsm8XA", n: "a16z", c: "startups", broad: true, note: "Investor and founder talks" },
  { h: "stanfordgsb", id: "UCGwuxdEeCf0TIA2RbPOj-8g", n: "Stanford Graduate School of Business", c: "startups", broad: true, note: "View From The Top and faculty talks" },
  { h: "sequoiacapital", id: "UCWrF0oN6unbXrWsTN7RctTw", n: "Sequoia Capital", c: "startups", note: "Founder interviews and company-building talks" },
  { h: "GreylockVC", id: "UCZ7x7yDBbEFCGztD8BYvRhA", n: "Greylock", c: "startups", note: "Blitzscaling course and founder talks" },
  { h: "khoslaventures", id: "UCF92qR15QflJFGO7c_PeT-g", alt: ["khosla.ventures"], n: "Khosla Ventures", c: "startups", note: "Founder advice sessions" },
  { h: "southparkcommons", id: "UCMR-rPSUI34DRQXUkvFuIUQ", n: "South Park Commons", c: "startups", note: "Zero-to-one founder conversations" },
  { h: "20VC", id: "UCf0PBRjhf0rF8fWBIxTuoWA", n: "20VC", c: "startups", note: "Founder and investor interviews" },
  { h: "PredictableDesigns", id: "UCDqov5THnmr0KX3f1FeK0Uw", n: "Predictable Designs", c: "startups", note: "Bringing a hardware product to market" },
  { h: "Asianometry", id: "UC1LpsuAUaKoMzzJSEt5WImw", n: "Asianometry", c: "startups", broad: true, note: "Researched histories of hardware industries and companies" },
  { h: "ycrootaccess", id: "UCxIJaCMEptJjxmmQgGFsnCg", n: "YC Root Access", c: "startups", note: "Founder interviews and event talks; a third of the YC Library's videos" },
  { h: "GarryTan", id: "UCIBgYfDjtWlbJhg--Z4sOgQ", n: "Garry Tan", c: "startups", note: "YC's president on founder stories and startup advice" },
  { h: "TheSocialRadars", id: "UCMifE9PU5FPV1M7wC61K5CQ", n: "The Social Radars", c: "startups", note: "Jessica Livingston and Carolynn Levy of YC interview founders" },
  { h: "FirstRoundCapital", id: "UC_oji6l_-xwhmZqCxRGuAXw", n: "First Round Capital", c: "startups", note: "In Depth, the long operator interviews behind First Round Review" },
  { h: "uncappedpod", id: "UC6wghONDqjhSw5KsXrnSTuA", n: "Uncapped", c: "startups", note: "Jack Altman of Benchmark interviews founders and investors" },
  { h: "KleinerPerkinsVideos", id: "UCkNsANayKfsdXFXHpBm8LQg", n: "Kleiner Perkins", c: "startups", note: "Founder interviews and company-building talks" },
  { h: "BessemerVenturePartners", id: "UCKuHAxZoh99t8uyPQhoDR3A", n: "Bessemer Venture Partners", c: "startups", note: "Founder interviews and market roadmaps" },
  { h: "nfxinsights", id: "UC2ZCl6UC4FYlvsUEtK4ZaOg", n: "NFX", c: "startups", note: "Frameworks on network effects, growth and fundraising" },
  { h: "speedrun", id: "UCp-aroxb6hOKPQGyGp0c3Dw", n: "a16z speedrun", c: "startups", note: "Accelerator talks on product-market fit and growth" },
  { h: "1stPrinciplesFM", id: "UCT2YtfXesbsU5PXGPfu4sGw", n: "First Principles", c: "startups", note: "Hardware engineering explained by startup founders, hosted by an a16z investor" },
  { h: "sciencestartupsandstories", id: "UC0-7PyfpOIJpNyi8WrHiyXA", n: "S3: Science, Startups & Stories", c: "startups", note: "Factory and lab visits to hard-tech startups" },
  { h: "ti_morse", id: "UCxYhf1bmbsXLU1ClPNS2P6g", n: "Relentless", c: "startups", note: "Long interviews with hardware founders" },
  // Mechanical engineering
  { h: "TheEfficientEngineer", id: "UCXAS_Ekkq0iFJ9dSUIkcAkw", n: "The Efficient Engineer", c: "mech", note: "Animated fundamentals: stress, fatigue, FEA, fluids" },
  { h: "dgelbart", id: "UCYA1VjSKXgNVh03wjw_HSRA", n: "Dan Gelbart", c: "mech", note: "Building Prototypes series on design and fabrication" },
  { h: "TheFACTsofMechanicalDesign", id: "UC5Jz6SBlu2Sv61kfssv4DOw", n: "The FACTs of Mechanical Design", c: "mech", note: "Flexures and precision machine design lectures" },
  { h: "AppliedScience", id: "UCivA7_KLKWo43tFcCkFvydw", n: "Applied Science", c: "mech", note: "Rigorous build-and-measure experiments" },
  { h: "BreakingTaps", id: "UC06HVrkOL33D5lLnCPjr6NQ", n: "Breaking Taps", c: "mech", note: "Machining, materials and microfabrication" },
  { h: "machinethinking", id: "UCfsznjef2zGJnrCRQBXqo6Q", n: "Machine Thinking", c: "mech", note: "Origins of precision and machine tools" },
  { h: "engineerguyvideo", id: "UC2bkHVIDjXS7sgrgjFtzOXQ", n: "engineerguy", c: "mech", note: "Bill Hammack on how manufactured things work" },
  { h: "mitocw", id: "UCEBb1b_L6zDS3xTUrIALZOw", n: "MIT OpenCourseWare", c: "mech", broad: true, note: "Full university courses, filtered to these topics" },
  { h: "1234jhanson", id: "UCXKW_dKcpFh358S1rV5qBDw", n: "Jeff Hanson", c: "mech", note: "Statics, dynamics and mechanics of materials lectures" },
  { h: "Eigensteve", id: "UCm5mt-A4w61lknZ9lCsZtBw", n: "Steve Brunton", c: "mech", broad: true, note: "Dynamics, control and fluids lectures" },
  { h: "BrianBDouglas", id: "UCq0imsn84ShAe9PBOFnoIrg", n: "Brian Douglas", c: "mech", note: "Control systems lectures" },
  { h: "NewMind", id: "UC5_Y-BKzq1uW_2rexWkUzlA", n: "New Mind", c: "mech", note: "Deep histories of engineered technology" },
  { h: "StuffMadeHere", id: "UCj1VqrHhDte54oLgPG4xpuQ", n: "Stuff Made Here", c: "mech", note: "Ambitious builds with the design reasoning shown" },
  { h: "ROBRENZ", id: "UCn4U3aEr6L2nLe1m_3as6JQ", n: "ROBRENZ", c: "mech", note: "Precision toolmaking and metrology" },
  { h: "StefanGotteswinter", id: "UCY8gSLTqvs38bR9X061jFWw", n: "Stefan Gotteswinter", c: "mech", note: "Precision machining practice" },
  { h: "ThisOldTony", id: "UC5NO8MgTQKHAWXp6z8Xl7yQ", n: "This Old Tony", c: "mech", note: "Machining and fabrication technique" },
  { h: "Lesics", id: "UCqZQJ4600a9wIfMPbYc60OQ", alt: ["SabinCivil"], aka: ["Lesics", "Learn Engineering"], n: "Sabin Civil Engineering", c: "mech", note: "Animated explanations of machines" },
  { h: "EngineeringMindset", id: "UCk0fGHsCEzGig-rSzkfCjMw", n: "The Engineering Mindset", c: "mech", note: "How pumps, motors and HVAC systems work" },
  { h: "PracticalEngineeringChannel", id: "UCMOqf8ab-42UUQIdVoKwjlQ", n: "Practical Engineering", c: "mech", note: "Civil and infrastructure engineering with models" },
  { h: "RealEngineering", id: "UCR1IuLEqb6UEA_zQ81kwXfg", n: "Real Engineering", c: "mech", note: "Engineering behind aircraft, vehicles and energy" },
  { h: "JeremyFieldingSr", id: "UC_SLthyNX_ivd-dmsFgmJVg", alt: ["Jeremy_Fielding"], n: "Jeremy Fielding", c: "mech", note: "Motors, mechanisms and robot arms" },
  { h: "TomStantonEngineering", id: "UC67gfx2Fg7K2NSHqoENVgwA", n: "Tom Stanton", c: "mech", note: "Test-driven mechanical experiments" },
  { h: "CNCKitchen", id: "UCiczXOhGpvoQGhOL16EZiTg", n: "CNC Kitchen", c: "mech", note: "Measured tests of printed parts and materials" },
  { h: "TITANSofCNC", id: "UCc2lUKVOTXKlQR7Fm7h1JfQ", n: "TITANS of CNC", c: "mech", note: "CNC machining academy" },
  { h: "nyccnc", id: "UCe0IyK4ntgdPTTjsxjvyHPg", n: "NYC CNC", c: "mech", note: "Running a machine shop, CAM and fixturing" },
  { h: "EngineeringExplained", id: "UClqhvGmHcvWL9w3R48t9QXQ", n: "Engineering Explained", c: "mech", note: "Automotive engineering on a whiteboard" },
  { h: "TechIngredients", id: "UCVSHXNNBitaPd5lYz48--yg", n: "Tech Ingredients", c: "mech", note: "Long-form experimental engineering" },
  // Go-to-market and sales
  { h: "30MPC", id: "UCku-dqryeYBuzh_0xVKPExw", n: "30 Minutes to President's Club", c: "gtm", note: "Tactical sales plays with real talk tracks" },
  { h: "WinningByDesign", id: "UCF7LXR8Pi5fr-N8OQ8XtP9g", n: "Winning by Design", c: "gtm", note: "Whiteboard lessons on the SaaS revenue model" },
  { h: "UnusualVentures", id: "UCcc5xBSjJWSPVPq5EAKln4A", n: "Unusual Ventures", c: "gtm", note: "Founder-led sales and early go-to-market" },
  { h: "SaaStr", id: "UCwOILzAcxK5CM2M7oRBuWSg", n: "SaaStr", c: "gtm", note: "Conference talks by revenue leaders" },
  { h: "GTMnow", id: "UCGQM23b5lZbcfLtHAe87J_A", alt: ["GTM_now"], n: "GTMnow", c: "gtm", note: "Go-to-market operator interviews" },
  { h: "positioningshow", id: "UCucNuc_Myj4xCQN7gUXhH-g", n: "April Dunford", c: "gtm", note: "Positioning method, worked through step by step" },
  { h: "reforgehq", id: "UCG267cMJ0SN-jbFBp2y_9kA", n: "Reforge", c: "gtm", note: "Growth and product strategy from operators" },
];

/** Searches run by "Find new sources". Each costs 100 API units. */
export const DISCOVER: Record<CatKey, string[]> = {
  startups: [
    "startup school lecture finding product market fit",
    "hardware startup founder lessons learned talk",
    "seed fundraising explained for founders",
  ],
  mech: [
    "machine design fundamentals lecture",
    "design for manufacturing injection molding tutorial",
    "tolerance stack up GD&T explained",
  ],
  gtm: [
    "founder led sales how to get first customers",
    "B2B sales discovery call framework",
    "go to market strategy pricing positioning talk",
  ],
};

/**
 * Former seeds, by handle. A browser that still has one of these as an
 * untouched starting source drops it the next time SEED_REV changes. They
 * were pointing at the wrong channel, had gone quiet, or posted mostly clips.
 */
export const RETIRED = ["slidebean", "AprilDunford", "reforge", "BessemerVP", "Stage2Capital", "JohnBarrows", "exitfive", "OpenViewVenture", "DemandCurve", "PredictableRevenue", "heavybit", "ProductLed", "iannarino", "ForceManagement"];

/** The seed a stored source came from, if any. */
export const seedFor = (handle?: string) => {
  const k = (handle || "").toLowerCase();
  return k ? SEEDS.find((s) => s.h.toLowerCase() === k) : undefined;
};
