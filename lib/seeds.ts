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
export const SEED_REV = 2;

/** Starting sources, chosen for teaching density rather than audience size. */
export const SEEDS: Seed[] = [
  // Startups
  { h: "ycombinator", n: "Y Combinator", c: "startups", note: "Startup School lectures, office hours, partner talks" },
  { h: "stanfordecorner", id: "UCctkeBNtFIOn7Yl_9TTj_4w", alt: ["ecorner"], aka: ["eCorner"], n: "Stanford eCorner", c: "startups", note: "Entrepreneurial Thought Leaders lecture series" },
  { h: "LennysPodcast", n: "Lenny's Podcast", c: "startups", note: "Long operator interviews on product and growth" },
  { h: "AcquiredFM", n: "Acquired", c: "startups", note: "Multi-hour company histories and strategy" },
  { h: "a16z", n: "a16z", c: "startups", broad: true, note: "Investor and founder talks" },
  { h: "stanfordgsb", n: "Stanford Graduate School of Business", c: "startups", broad: true, note: "View From The Top and faculty talks" },
  { h: "sequoiacapital", n: "Sequoia Capital", c: "startups", note: "Founder interviews and company-building talks" },
  { h: "GreylockVC", n: "Greylock", c: "startups", note: "Blitzscaling course and founder talks" },
  { h: "khoslaventures", id: "UCF92qR15QflJFGO7c_PeT-g", aka: ["Khosla"], n: "Khosla Ventures", c: "startups", note: "Founder advice sessions" },
  { h: "southparkcommons", n: "South Park Commons", c: "startups", note: "Zero-to-one founder conversations" },
  { h: "20VC", n: "20VC", c: "startups", note: "Founder and investor interviews" },
  { h: "PredictableDesigns", n: "Predictable Designs", c: "startups", note: "Bringing a hardware product to market" },
  { h: "Asianometry", n: "Asianometry", c: "startups", broad: true, note: "Researched histories of hardware industries and companies" },
  { h: "slidebean", n: "Slidebean", c: "startups", note: "Startup post-mortems and fundraising explainers" },
  // Mechanical engineering
  { h: "TheEfficientEngineer", n: "The Efficient Engineer", c: "mech", note: "Animated fundamentals: stress, fatigue, FEA, fluids" },
  { h: "dgelbart", n: "Dan Gelbart", c: "mech", note: "Building Prototypes series on design and fabrication" },
  { h: "TheFACTsofMechanicalDesign", n: "The FACTs of Mechanical Design", c: "mech", note: "Flexures and precision machine design lectures" },
  { h: "AppliedScience", n: "Applied Science", c: "mech", note: "Rigorous build-and-measure experiments" },
  { h: "BreakingTaps", n: "Breaking Taps", c: "mech", note: "Machining, materials and microfabrication" },
  { h: "machinethinking", n: "Machine Thinking", c: "mech", note: "Origins of precision and machine tools" },
  { h: "engineerguyvideo", n: "engineerguy", c: "mech", note: "Bill Hammack on how manufactured things work" },
  { h: "mitocw", n: "MIT OpenCourseWare", c: "mech", broad: true, note: "Full university courses, filtered to these topics" },
  { h: "1234jhanson", n: "Jeff Hanson", c: "mech", note: "Statics, dynamics and mechanics of materials lectures" },
  { h: "Eigensteve", n: "Steve Brunton", c: "mech", broad: true, note: "Dynamics, control and fluids lectures" },
  { h: "BrianBDouglas", n: "Brian Douglas", c: "mech", note: "Control systems lectures" },
  { h: "NewMind", n: "New Mind", c: "mech", note: "Deep histories of engineered technology" },
  { h: "StuffMadeHere", n: "Stuff Made Here", c: "mech", note: "Ambitious builds with the design reasoning shown" },
  { h: "ROBRENZ", n: "ROBRENZ", c: "mech", note: "Precision toolmaking and metrology" },
  { h: "StefanGotteswinter", n: "Stefan Gotteswinter", c: "mech", note: "Precision machining practice" },
  { h: "ThisOldTony", n: "This Old Tony", c: "mech", note: "Machining and fabrication technique" },
  { h: "Lesics", id: "UCqZQJ4600a9wIfMPbYc60OQ", aka: ["Sabin", "Learn Engineering"], n: "Lesics", c: "mech", note: "Animated explanations of machines" },
  { h: "EngineeringMindset", n: "The Engineering Mindset", c: "mech", note: "How pumps, motors and HVAC systems work" },
  { h: "PracticalEngineeringChannel", n: "Practical Engineering", c: "mech", note: "Civil and infrastructure engineering with models" },
  { h: "RealEngineering", n: "Real Engineering", c: "mech", note: "Engineering behind aircraft, vehicles and energy" },
  { h: "JeremyFieldingSr", id: "UC_SLthyNX_ivd-dmsFgmJVg", alt: ["Jeremy_Fielding"], n: "Jeremy Fielding", c: "mech", note: "Motors, mechanisms and robot arms" },
  { h: "TomStantonEngineering", n: "Tom Stanton", c: "mech", note: "Test-driven mechanical experiments" },
  { h: "CNCKitchen", n: "CNC Kitchen", c: "mech", note: "Measured tests of printed parts and materials" },
  { h: "TITANSofCNC", n: "TITANS of CNC", c: "mech", note: "CNC machining academy" },
  { h: "nyccnc", n: "NYC CNC", c: "mech", note: "Running a machine shop, CAM and fixturing" },
  { h: "EngineeringExplained", n: "Engineering Explained", c: "mech", note: "Automotive engineering on a whiteboard" },
  { h: "TechIngredients", n: "Tech Ingredients", c: "mech", note: "Long-form experimental engineering" },
  // Go-to-market and sales
  { h: "30MPC", n: "30 Minutes to President's Club", c: "gtm", note: "Tactical sales plays with real talk tracks" },
  { h: "WinningByDesign", n: "Winning by Design", c: "gtm", note: "Whiteboard lessons on the SaaS revenue model" },
  { h: "UnusualVentures", n: "Unusual Ventures", c: "gtm", note: "Founder-led sales and early go-to-market" },
  { h: "SaaStr", n: "SaaStr", c: "gtm", note: "Conference talks by revenue leaders" },
  { h: "GTMnow", id: "UCGQM23b5lZbcfLtHAe87J_A", alt: ["GTM_now"], aka: ["GTM"], n: "GTMnow", c: "gtm", note: "Go-to-market operator interviews" },
  { h: "Stage2Capital", n: "Stage 2 Capital", c: "gtm", note: "Mark Roberge on the science of scaling" },
  { h: "AprilDunford", n: "April Dunford", c: "gtm", note: "Positioning for B2B products" },
  { h: "ForceManagement", n: "Force Management", c: "gtm", note: "Enterprise qualification and value messaging" },
  { h: "JohnBarrows", n: "John Barrows", c: "gtm", note: "Prospecting and negotiation training" },
  { h: "reforge", n: "Reforge", c: "gtm", note: "Growth and monetisation frameworks" },
  { h: "heavybit", n: "Heavybit", c: "gtm", note: "Selling technical products to technical buyers" },
  { h: "ProductLed", n: "ProductLed", c: "gtm", note: "Product-led growth playbooks" },
  { h: "OpenViewVenture", n: "OpenView", c: "gtm", note: "Pricing and product-led growth talks" },
  { h: "exitfive", n: "Exit Five", c: "gtm", note: "B2B marketing practitioners" },
  { h: "DemandCurve", n: "Demand Curve", c: "gtm", note: "Growth marketing tactics for startups" },
  { h: "BessemerVP", n: "Bessemer Venture Partners", c: "gtm", broad: true, note: "Cloud go-to-market benchmarks and talks" },
  { h: "PredictableRevenue", n: "Predictable Revenue", c: "gtm", note: "Outbound and pipeline building" },
  { h: "iannarino", n: "Anthony Iannarino", c: "gtm", note: "B2B sales method" },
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

/** The seed a stored source came from, if any. */
export const seedFor = (handle?: string) => {
  const k = (handle || "").toLowerCase();
  return k ? SEEDS.find((s) => s.h.toLowerCase() === k) : undefined;
};
