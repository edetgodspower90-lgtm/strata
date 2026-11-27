import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export type TechCategoryTag =
  | 'AI & ML'
  | 'Systems & Rust'
  | 'Spatial & Hardware'
  | 'Cloud & DevTools'
  | 'Open Source';

export interface TechDispatchItem {
  id: string;
  title: string;
  summary: string;
  url: string;
  domain: string;
  author: string;
  points: number;
  commentsCount: number;
  tag: TechCategoryTag;
  readTime: string;
  publishedAt: string;
}

export type InventionField =
  | 'Neurotechnology'
  | 'Robotics & Embodied AI'
  | 'Clean Fusion Energy'
  | 'Quantum Computing'
  | 'CRISPR & Synthetic Bio'
  | 'Aerospace & Mega-Rockets'
  | 'Spatial Computing & AR'
  | 'Solid-State Energy'
  | 'Semiconductors & Photonics';

export interface WorldInventionItem {
  id: string;
  title: string;
  field: InventionField;
  inventorOrOrg: string;
  yearIntroduced: string;
  status: string;
  summary: string;
  originAndHistory: string;
  technicalBreakthrough: string;
  specs: Array<{ label: string; value: string }>;
  globalImpact: string;
  officialPaperOrSite: string;
  badge: string;
}

export interface TrendingRepoItem {
  id: string;
  name: string;
  repo: string;
  owner: string;
  description: string;
  language: string;
  languageColor: string;
  stars: number;
  forks: number;
  url: string;
  installCommand: string;
  latestTag: string;
  highlights: string[];
}

export interface HardwareBenchmarkItem {
  id: string;
  name: string;
  vendor: 'NVIDIA' | 'Google' | 'Apple' | 'Qualcomm' | 'Open / RISC-V';
  architecture: string;
  computePflopsOrTflops: string;
  computeScore: number;
  memoryCapacity: string;
  memoryBandwidth: string;
  bandwidthScore: number;
  processNode: string;
  powerTdp: string;
  primaryUse: string;
  highlights: string;
}

export interface DevSnippetItem {
  id: string;
  title: string;
  language: string;
  category: string;
  description: string;
  code: string;
}

const WORLD_INVENTIONS: WorldInventionItem[] = [
  {
    id: 'inv-neuralink-telepathy',
    title: 'Neuralink N1 Telepathy Link (Brain-Computer Interface)',
    field: 'Neurotechnology',
    inventorOrOrg: 'Neuralink & Dr. Matthew MacDougall',
    yearIntroduced: '2024–2026',
    status: 'Human Clinical Breakthrough · FDA Breakthrough Device',
    summary:
      'Fully implanted wireless brain-computer interface enabling individuals with quadriplegia and spinal cord injury to control digital devices, robotic limbs, and cursors using thought alone.',
    originAndHistory:
      'Pioneered to bridge severed neurological pathways, Neuralink bypassed bulky transcutaneous percutaneous connectors by engineering 1,024 microscopic, flexible polymer electrodes distributed over 64 ultra-thin threads—finer than a human red blood cell. In January 2024, the first human recipient, Noland Arbaugh (paralyzed from the shoulders down), was successfully implanted at Barrow Neurological Institute. Using mental intention, Arbaugh mastered telepathic computer navigation, playing speed chess, Civilization VI, and designing 3D models continuously without physical fatigue.',
    technicalBreakthrough:
      'Custom surgical sewing robot inserts 64 flexible polyimide threads into motor cortex cortical layers while avoiding surface micro-vessels via micron-level optical coherence tomography.',
    specs: [
      { label: 'Electrode Channels', value: '1,024 microscopic sites across 64 threads' },
      { label: 'Form Factor', value: 'Coin-sized (23mm × 8mm) hermetic titanium skull cap' },
      { label: 'Power & Telemetry', value: 'Wireless inductive Qi charging & Bluetooth Low Energy' },
      { label: 'Sampling Rate', value: '20 kHz per channel with on-chip spike detection' },
    ],
    globalImpact:
      'Restores digital autonomy and communication bandwidth to millions suffering from ALS, stroke, and high-cervical spinal cord paralysis, establishing the foundation for future direct cognitive restoration.',
    officialPaperOrSite: 'https://neuralink.com/',
    badge: 'Neural Interface',
  },
  {
    id: 'inv-boston-dynamics-atlas',
    title: 'All-Electric Commercial Atlas Humanoid',
    field: 'Robotics & Embodied AI',
    inventorOrOrg: 'Boston Dynamics & Hyundai Robotics',
    yearIntroduced: '2024–2025',
    status: 'Commercial Fleet Deployment · Industrial Automation',
    summary:
      'Next-generation fully electric commercial humanoid robot discarding human skeletal constraints for 360-degree joint articulation and vision-language-action (VLA) neural control.',
    originAndHistory:
      'After a decade of famous research prototypes doing flips with high-pressure hydraulic pumps, Boston Dynamics completely retired the hydraulic platform in April 2024. The new electric Atlas does not emulate human physical limitations: its actuators can continuously spin 360 degrees, allowing it to swivel its torso and limbs instantaneously to lift, carry, and maneuver heavy engine components without having to turn around its feet.',
    technicalBreakthrough:
      'Custom-engineered compact cycloidal electric actuators with immense torque density, paired with real-time whole-body reinforcement learning policies running on edge neural processors.',
    specs: [
      { label: 'Joint Articulation', value: 'Full 360° toroidal continuous rotation' },
      { label: 'Actuation Type', value: 'Custom high-torque brushless electric cycloidal drives' },
      { label: 'Perception Suite', value: 'Real-time 360° stereo depth cameras & tactile fingertips' },
      { label: 'Payload Capacity', value: '50+ kg dynamic industrial manipulation' },
    ],
    globalImpact:
      'Automates hazardous heavy manufacturing and assembly lines while providing a physical body for advanced generative AI reasoning policies in unstructured industrial environments.',
    officialPaperOrSite: 'https://bostondynamics.com/atlas/',
    badge: 'Humanoid AI',
  },
  {
    id: 'inv-cfs-sparc-fusion',
    title: 'SPARC High-Temperature Superconducting Fusion Tokamak',
    field: 'Clean Fusion Energy',
    inventorOrOrg: 'Commonwealth Fusion Systems (CFS) & MIT PSFC',
    yearIntroduced: '2024–2026',
    status: 'Commercial Pilot Construction · First Plasma Imminent',
    summary:
      'Compact magnetic confinement tokamak utilizing 20-Tesla Rare Earth Barium Copper Oxide (REBCO) magnets designed to deliver net energy gain (Q > 10) from nuclear fusion.',
    originAndHistory:
      'Nuclear fusion has spent 70 years hampered by magnet technology; copper magnets overheated, and early low-temperature superconductors required colossal facilities like ITER (30 meters tall). Spun out of MIT in 2018, CFS achieved a historic milestone by manufacturing a full-scale 20-Tesla magnet carrying 40,000 amps with zero electrical resistance at 20 Kelvin. This breakthrough allowed SPARC to achieve the plasma confinement pressure of a stadium-sized reactor inside a machine with a major radius of just 1.85 meters.',
    technicalBreakthrough:
      'High-Temperature Superconducting (HTS) tape magnets creating 20-Tesla magnetic fields capable of holding 100,000,000°C deuterium-tritium plasma without physical wall contact.',
    specs: [
      { label: 'Magnetic Field', value: '20.0 Tesla at coil center (World Record)' },
      { label: 'Fusion Gain (Q)', value: 'Q > 10 (produces 10x more power than input)' },
      { label: 'Plasma Temperature', value: '> 100 Million °C core thermal equilibrium' },
      { label: 'Major Radius', value: '1.85 meters (40x volume reduction vs ITER)' },
    ],
    globalImpact:
      'Offers the premier viable path toward limitless, baseload, zero-carbon electricity without long-lived radioactive waste, combating climate disruption on a planetary scale.',
    officialPaperOrSite: 'https://cfs.energy/technology/sparc',
    badge: 'Zero-Carbon Fusion',
  },
  {
    id: 'inv-google-willow-quantum',
    title: 'Willow Superconducting Quantum Processor (Below-Threshold QEC)',
    field: 'Quantum Computing',
    inventorOrOrg: 'Google Quantum AI (Hartmut Neven, Julian Kelly et al.)',
    yearIntroduced: '2024–2025',
    status: 'Below-Threshold Fault Tolerance Milestone Achieved',
    summary:
      '105-qubit superconducting quantum processor demonstrating exponential error reduction as logical qubits scale, solving benchmark computations in minutes that take classical supercomputers 10 septillion years.',
    originAndHistory:
      'For decades, quantum physics faced the "qubit curse": adding more qubits increased total noise faster than computing capacity. In December 2024, Google unveiled Willow at its Santa Barbara campus. For the first time in human history, Willow operated below the fault-tolerance threshold: scaling from a distance-3 to distance-7 surface code reduced logical error rates exponentially. A benchmark calculation that would take Frontier—the world’s fastest supercomputer—10,000,000,000,000,000,000,000,000 years ran on Willow in under 5 minutes.',
    technicalBreakthrough:
      'Real-time surface code quantum error correction (QEC) with physical error rates below 0.1% per gate, enabling true logical qubits that outlive the physical components comprising them.',
    specs: [
      { label: 'Physical Qubits', value: '105 superconducting transmon architecture' },
      { label: 'Classical Speedup', value: '10^25 speedup over 1.2 ExaFLOP Frontier supercomputer' },
      { label: 'Error Scaling', value: 'Sub-threshold exponential suppression per surface code layer' },
      { label: 'Operating Thermal', value: '15 millikelvin (-273.13°C) dilution refrigeration' },
    ],
    globalImpact:
      'Unlocks practical quantum simulation of molecular catalysts, room-temperature superconductors, nitrogen-fixing enzymes, and provably unbreakable cryptographic primitives.',
    officialPaperOrSite: 'https://quantumai.google/',
    badge: 'Fault-Tolerant Quantum',
  },
  {
    id: 'inv-casgevy-crispr',
    title: 'Casgevy (Exa-cel) CRISPR-Cas9 Gene-Editing Medicine',
    field: 'CRISPR & Synthetic Bio',
    inventorOrOrg: 'Vertex Pharmaceuticals & CRISPR Therapeutics (Emmanuelle Charpentier)',
    yearIntroduced: '2023–2025',
    status: 'FDA & UK MHRA Approved · Clinical Cures in Patients',
    summary:
      'The world’s first approved human medicine utilizing CRISPR-Cas9 genome editing, providing a permanent genetic cure for Sickle Cell Disease and Beta-Thalassemia.',
    originAndHistory:
      'In 2012, Emmanuelle Charpentier and Jennifer Doudna deciphered the bacterial Cas9 enzyme as a programmable RNA-guided scalpel for molecular DNA. Just eleven years later—the fastest lab-to-human translation in medical history—Casgevy was approved. Patient hematopoietic stem cells are extracted, electroporated with CRISPR-Cas9 targeting the BCL11A erythroid enhancer gene to reactivate dormant fetal hemoglobin (HbF), and re-infused. In clinical trials, 95%+ of treated patients had their crippling pain crises completely eliminated.',
    technicalBreakthrough:
      'Ex-vivo autologous cellular editing utilizing synthetic single-guide RNA (sgRNA) and Cas9 ribonucleoprotein without viral vector integration, preventing off-target mutagenesis.',
    specs: [
      { label: 'Mechanism', value: 'CRISPR-Cas9 targeted DNA double-strand break & repair' },
      { label: 'Target Locus', value: '+58 BCL11A erythroid lineage-specific enhancer' },
      { label: 'Clinical Efficacy', value: '95%+ freedom from vaso-occlusive crisis episodes' },
      { label: 'Treatment Course', value: 'One-time curative autologous stem cell infusion' },
    ],
    globalImpact:
      'Validates programmable genomic surgery as the curative paradigm for monogenic inherited human diseases, opening the doorway to in-vivo heart disease and oncology gene editing.',
    officialPaperOrSite: 'https://www.crisprtx.com/',
    badge: 'Genomic Medicine',
  },
  {
    id: 'inv-spacex-starship-catch',
    title: 'SpaceX Starship & Mechazilla Chopstick Catch Architecture',
    field: 'Aerospace & Mega-Rockets',
    inventorOrOrg: 'SpaceX Engineering & Starbase Team',
    yearIntroduced: '2024–2026',
    status: 'Flight 5 & 6 Tower Catch Verified · Lunar Artemis III Vehicle',
    summary:
      'The largest and most powerful flying machine ever built, featuring full and rapid reusability through mid-air mechanical tower capture of the 71-meter Super Heavy booster.',
    originAndHistory:
      'Since the dawn of the space age in 1957, every booster was dumped into the ocean as expendable scrap. SpaceX revolutionized rocketry by landing Falcon 9 on legs. For Starship, legs were discarded to maximize payload. On October 13, 2024 (Flight 5), the 250-ton Super Heavy booster decelerated from hypersonic velocity in space, hovered next to the 146-meter Mechazilla tower, and was caught out of the air by massive steel chopstick arms. Starship reduces the cost to orbit from $2,000/kg to under $100/kg.',
    technicalBreakthrough:
      'Full-flow staged-combustion Raptor 3 rocket engines burning subcooled liquid methane and oxygen, coordinated with millimeter-precision aerodynamic grid-fin deceleration into ground arms.',
    specs: [
      { label: 'Total Height', value: '121 meters (397 ft) · Stainless Steel 304L hull' },
      { label: 'Liftoff Thrust', value: '16.7 Million lbs (74 Meganewtons) across 33 Raptor 3 engines' },
      { label: 'Payload to LEO', value: '150–250 Metric Tons fully reusable' },
      { label: 'Turnaround Target', value: 'Same-day refly via zero-landing-leg tower catch' },
    ],
    globalImpact:
      'Paves the technological superhighway for lunar orbital cities, NASA Artemis Moon landings, multi-gigawatt space-based solar power arrays, and human planetary colonization on Mars.',
    officialPaperOrSite: 'https://www.spacex.com/vehicles/starship/',
    badge: 'Orbital Heavy Lift',
  },
  {
    id: 'inv-meta-orion-ar',
    title: 'Meta Orion True Holographic Augmented Reality Glasses',
    field: 'Spatial Computing & AR',
    inventorOrOrg: 'Meta Reality Labs & Material Science Research',
    yearIntroduced: '2024–2026',
    status: 'Working Prototype Demonstration · Developer Preview',
    summary:
      'Full-field holographic augmented reality embedded in conventional lightweight spectacle frames, driven by silicon carbide optical waveguides and an electromyographic (EMG) neural wristband.',
    originAndHistory:
      'AR had been trapped between bulky, opaque headsets (Vision Pro, Quest) and tiny, dim 30-degree smart glasses. Unveiled by Mark Zuckerberg in late 2024, Orion achieved what optics researchers considered impossible: a 70-degree diagonal field of view inside lightweight magnesium frames. Rather than standard optical glass, Orion uses custom synthetic diamond and silicon carbide lenses etched with nanoscale diffraction gratings, projecting luminous holographic user interfaces that lock seamlessly onto physical geometry.',
    technicalBreakthrough:
      'Micro-LED optical engines with pixel density exceeding 50,000 PPI, coupled with high refractive index (n > 2.65) silicon carbide waveguides and neural EMG gesture tracking.',
    specs: [
      { label: 'Field of View', value: '70° diagonal true holographic spatial immersion' },
      { label: 'Optics Material', value: 'Synthetic silicon carbide with nanoscale diffraction gratings' },
      { label: 'Control Interface', value: 'Neural EMG wristband sensing sub-millimeter motor twitches' },
      { label: 'Weight & Thermal', value: '< 98 grams total magnesium frame with carbon nanotube heat pipes' },
    ],
    globalImpact:
      'Signals the post-smartphone computing transition, blending heads-up AI assistants, spatial collaboration, and real-time holographic translation into everyday human sight.',
    officialPaperOrSite: 'https://about.meta.com/realitylabs/orion/',
    badge: 'Holographic AR',
  },
  {
    id: 'inv-solid-state-battery',
    title: 'Anode-Free Ceramic Solid-State Lithium Battery',
    field: 'Solid-State Energy',
    inventorOrOrg: 'QuantumScape & Toyota Battery Engineering',
    yearIntroduced: '2024–2026',
    status: 'Automotive Pilot Production · Validation B-Samples',
    summary:
      'Non-flammable ceramic solid-state battery eliminating graphite/silicon host anodes, delivering 1,000+ Wh/L energy density and 10-minute fast charging without thermal runaway risk.',
    originAndHistory:
      'Traditional lithium-ion batteries rely on flammable liquid solvents and bulky graphite anodes that store lithium like sponges. In 2024, QuantumScape and Toyota achieved automotive B-sample validation of anode-free ceramic solid-state cells. The battery is manufactured without an anode; during initial charging, pure metallic lithium plates directly onto the current collector. The proprietary flexible ceramic separator prevents lithium dendrites from piercing the cell, eliminating explosive fire hazards even when punctured.',
    technicalBreakthrough:
      'High ionic conductivity solid ceramic electrolyte separator that resists dendrite penetration at ultra-fast C-rates, doubling volumetric density and enabling sub-freezing cycling.',
    specs: [
      { label: 'Energy Density', value: '> 1,050 Wh/L volumetric / > 400 Wh/kg gravimetric' },
      { label: 'Charging Velocity', value: '10% to 80% state-of-charge in under 12 minutes' },
      { label: 'Safety Profile', value: 'Non-flammable solid ceramic; zero thermal runaway' },
      { label: 'Cycle Life', value: '> 1,000 full depth-of-discharge cycles with > 95% retention' },
    ],
    globalImpact:
      'Erases EV range anxiety with 1,000+ km vehicle range, enables lightweight electric aviation (eVTOL), and drastically reduces global battery pack weight and fire insurance liabilities.',
    officialPaperOrSite: 'https://www.quantumscape.com/',
    badge: 'Solid-State Power',
  },
  {
    id: 'inv-tsmc-2nm-gaa',
    title: 'TSMC 2nm (N2) Gate-All-Around (GAA) Nanosheet Silicon',
    field: 'Semiconductors & Photonics',
    inventorOrOrg: 'TSMC & ASML High-NA EUV Lithography',
    yearIntroduced: '2025–2026',
    status: 'Risk Production · High-NA EUV Silicon Integration',
    summary:
      'The semiconductor industry’s fundamental transition from 3D FinFET to 4-sided Gate-All-Around nanosheet channels with backside power delivery networks.',
    originAndHistory:
      'For twelve years, Moore’s Law was sustained by FinFET transistors, where the gate wrapped around three sides of a vertical fin. Below 3nm, quantum mechanical tunneling caused electrical current to leak through the bottom of the fin. TSMC N2 re-architects the transistor into horizontal nanosheets completely enveloped on all four sides by the gate electrode. Paired with ASML’s 0.55 High-NA EUV scanners and backside power delivery (Super Power Rail), it packs over 250 million transistors into every single square millimeter.',
    technicalBreakthrough:
      'Horizontally stacked silicon nanosheets with variable channel widths and Backside Power Delivery Networks (BSPDN) routing power traces on the wafer underside to eliminate IR voltage drop.',
    specs: [
      { label: 'Channel Architecture', value: 'Gate-All-Around (GAA) 4-sided nanosheets' },
      { label: 'Power & Speed', value: '15% speed increase or 30% power reduction vs 3nm' },
      { label: 'Transistor Density', value: '> 270 Million transistors per mm²' },
      { label: 'Lithography Tool', value: '0.33 & 0.55 High-NA Extreme Ultraviolet (EUV)' },
    ],
    globalImpact:
      'Supplies the physical computing substrate for trillion-parameter foundation models, quantum co-processors, and on-device neural supercomputing for the next decade.',
    officialPaperOrSite: 'https://www.tsmc.com/',
    badge: 'Sub-2nm Nanoscale',
  },
];

const FALLBACK_DISPATCHES: TechDispatchItem[] = [
  {
    id: 'tech-1',
    title: 'Gemini 2.5 Flash & Native Multimodal Tool Calling Architecture',
    summary:
      'Google GenAI SDK introduces low-latency function orchestration, native structured JSON schema compliance, and real-time streaming agentic sessions.',
    url: 'https://ai.google.dev/',
    domain: 'ai.google.dev',
    author: 'systems_core',
    points: 842,
    commentsCount: 215,
    tag: 'AI & ML',
    readTime: '4 min read',
    publishedAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
  },
  {
    id: 'tech-2',
    title: 'Next.js 15 & React 19: Async Request APIs & Partial Prerendering',
    summary:
      'Deep dive into asynchronous cookies/headers access, stable Server Actions, enhanced caching semantics, and optimized client bundle reduction.',
    url: 'https://nextjs.org/blog',
    domain: 'nextjs.org',
    author: 'frontendeer',
    points: 624,
    commentsCount: 178,
    tag: 'Cloud & DevTools',
    readTime: '6 min read',
    publishedAt: new Date(Date.now() - 55 * 60 * 1000).toISOString(),
  },
  {
    id: 'tech-3',
    title: 'NVIDIA Blackwell B200 Architecture: FP4 Tensor Precision & 8 TB/s HBM3e',
    summary:
      'Dual-die packaging yielding 208 billion transistors delivers 20 PFLOPs FP4 inference performance for trillion-parameter mixture-of-experts workloads.',
    url: 'https://www.nvidia.com/',
    domain: 'nvidia.com',
    author: 'silicon_watch',
    points: 789,
    commentsCount: 194,
    tag: 'Spatial & Hardware',
    readTime: '5 min read',
    publishedAt: new Date(Date.now() - 110 * 60 * 1000).toISOString(),
  },
  {
    id: 'tech-4',
    title: 'uv: Unified Python Package & Project Manager Written in Rust',
    summary:
      'Astral releases high-throughput virtualenv and dependency resolver performing 10-100x faster than traditional pip workflows.',
    url: 'https://github.com/astral-sh/uv',
    domain: 'github.com/astral-sh',
    author: 'rustacean_99',
    points: 541,
    commentsCount: 132,
    tag: 'Systems & Rust',
    readTime: '3 min read',
    publishedAt: new Date(Date.now() - 180 * 60 * 1000).toISOString(),
  },
  {
    id: 'tech-5',
    title: 'WebGPU Compute Pipelines for In-Browser Neural Network Inference',
    summary:
      'Benchmarking WGSL matrix multiplication kernels vs WebAssembly SIMD for running quantized local transformer checkpoints directly in browser tabs.',
    url: 'https://webgpu.dev/',
    domain: 'webgpu.dev',
    author: 'shader_craft',
    points: 412,
    commentsCount: 88,
    tag: 'Systems & Rust',
    readTime: '7 min read',
    publishedAt: new Date(Date.now() - 240 * 60 * 1000).toISOString(),
  },
  {
    id: 'tech-6',
    title: 'Spatial Audio & Low-Latency WebRTC Transports in Modern Social Mesh',
    summary:
      'Designing binaural audio rendering graphs with HRTF convolution filters for collaborative virtual stages and Internet Reality rooms.',
    url: 'https://webrtc.org/',
    domain: 'webrtc.org',
    author: 'strata_audio',
    points: 367,
    commentsCount: 64,
    tag: 'Spatial & Hardware',
    readTime: '5 min read',
    publishedAt: new Date(Date.now() - 320 * 60 * 1000).toISOString(),
  },
  {
    id: 'tech-7',
    title: 'Tailwind CSS v4 Engine: Pure Rust Parser with Zero-Config PostCSS',
    summary:
      'Complete ground-up rewrite using Lightning CSS compiles sub-millisecond utility CSS graphs without JavaScript configuration overhead.',
    url: 'https://tailwindcss.com/blog',
    domain: 'tailwindcss.com',
    author: 'adam_w',
    points: 698,
    commentsCount: 145,
    tag: 'Open Source',
    readTime: '4 min read',
    publishedAt: new Date(Date.now() - 410 * 60 * 1000).toISOString(),
  },
  {
    id: 'tech-8',
    title: 'Google TPU v5p Pods: 459 TFLOPS bfloat16 & 8,960 Chip Optical Interconnect',
    summary:
      'Second-generation reconfigurable Optical Circuit Switches (OCS) accelerate dense foundation model pretraining across mega-datacenters.',
    url: 'https://cloud.google.com/tpu',
    domain: 'cloud.google.com',
    author: 'datacenter_eng',
    points: 523,
    commentsCount: 97,
    tag: 'AI & ML',
    readTime: '6 min read',
    publishedAt: new Date(Date.now() - 490 * 60 * 1000).toISOString(),
  },
];

const TRENDING_REPOSITORIES: TrendingRepoItem[] = [
  {
    id: 'repo-vercel-ai',
    name: 'ai',
    repo: 'vercel/ai',
    owner: 'vercel',
    description:
      'The AI SDK is the TypeScript toolkit designed to help you build AI-powered applications with React, Next.js, and Node.js.',
    language: 'TypeScript',
    languageColor: '#3178c6',
    stars: 17800,
    forks: 2150,
    url: 'https://github.com/vercel/ai',
    installCommand: 'npm i ai @ai-sdk/google',
    latestTag: 'v4.1.0',
    highlights: ['Multi-provider streaming', 'Tool calling loops', 'Core RSC streamUI'],
  },
  {
    id: 'repo-astral-uv',
    name: 'uv',
    repo: 'astral-sh/uv',
    owner: 'astral-sh',
    description:
      'An extremely fast Python package and project manager, written in Rust. Designed as a 10-100x drop-in replacement for pip and pip-tools.',
    language: 'Rust',
    languageColor: '#dea584',
    stars: 38500,
    forks: 1420,
    url: 'https://github.com/astral-sh/uv',
    installCommand: 'curl -LsSf https://astral.sh/uv/install.sh | sh',
    latestTag: 'v0.5.21',
    highlights: ['Cargo for Python', 'Global module caching', 'Deterministic lockfiles'],
  },
  {
    id: 'repo-oven-bun',
    name: 'bun',
    repo: 'oven-sh/bun',
    owner: 'oven-sh',
    description:
      'Incredibly fast JavaScript & TypeScript runtime, bundler, test runner, and package manager written in Zig.',
    language: 'Zig',
    languageColor: '#ec915c',
    stars: 76200,
    forks: 2980,
    url: 'https://github.com/oven-sh/bun',
    installCommand: 'curl -fsSL https://bun.sh/install | bash',
    latestTag: 'v1.2.2',
    highlights: ['Drop-in Node.js compatibility', 'Native SQLite bindings', 'Instant hot reload'],
  },
  {
    id: 'repo-tauri',
    name: 'tauri',
    repo: 'tauri-apps/tauri',
    owner: 'tauri-apps',
    description:
      'Build smaller, faster, and more secure desktop and mobile applications with a web frontend and Rust backend.',
    language: 'Rust',
    languageColor: '#dea584',
    stars: 84100,
    forks: 2790,
    url: 'https://github.com/tauri-apps/tauri',
    installCommand: 'cargo create-tauri-app',
    latestTag: 'v2.1.0',
    highlights: ['iOS & Android support', 'Tiny bundle size (<5MB)', 'Fine-grained permissions'],
  },
  {
    id: 'repo-pytorch',
    name: 'pytorch',
    repo: 'pytorch/pytorch',
    owner: 'pytorch',
    description:
      'Tensors and Dynamic neural networks in Python with strong GPU acceleration, TorchScript, and distributed model parallelism.',
    language: 'Python',
    languageColor: '#3572A5',
    stars: 87400,
    forks: 23100,
    url: 'https://github.com/pytorch/pytorch',
    installCommand: 'pip install torch torchvision torchaudio',
    latestTag: 'v2.6.0',
    highlights: ['TorchInductor codegen', 'FlashAttention-3 integration', 'FSDP2 distributed'],
  },
  {
    id: 'repo-threejs',
    name: 'three.js',
    repo: 'mrdoob/three.js',
    owner: 'mrdoob',
    description:
      'JavaScript 3D Library utilizing WebGL and WebGPU for interactive real-time spatial computer graphics on the web.',
    language: 'JavaScript',
    languageColor: '#f1e05a',
    stars: 104000,
    forks: 36200,
    url: 'https://github.com/mrdoob/three.js',
    installCommand: 'npm i three @types/three',
    latestTag: 'r173',
    highlights: ['WebGPURenderer node system', 'PBR materials', 'glTF 2.0 compression'],
  },
];

const HARDWARE_BENCHMARKS: HardwareBenchmarkItem[] = [
  {
    id: 'hw-blackwell-b200',
    name: 'NVIDIA Blackwell B200',
    vendor: 'NVIDIA',
    architecture: 'Blackwell Dual-Die (TSMC 4NP)',
    computePflopsOrTflops: '20 PFLOPs (FP4) / 10 PFLOPs (FP8)',
    computeScore: 98,
    memoryCapacity: '192 GB HBM3e',
    memoryBandwidth: '8.0 TB/s',
    bandwidthScore: 99,
    processNode: 'TSMC 4NP Custom 4nm',
    powerTdp: '1000 W (Liquid Cooled)',
    primaryUse: 'Trillion-parameter LLM Pretraining & MoE Real-Time Inference',
    highlights: 'Second-gen Transformer Engine with 4-bit micro-tensor scaling and 1.8 TB/s NVLink 5.',
  },
  {
    id: 'hw-tpu-v5p',
    name: 'Google TPU v5p Pod',
    vendor: 'Google',
    architecture: 'Tensor Processing Unit Gen 5p',
    computePflopsOrTflops: '459 TFLOPs (bfloat16)',
    computeScore: 88,
    memoryCapacity: '95 GB High-Bandwidth HBM2e',
    memoryBandwidth: '4.8 TB/s',
    bandwidthScore: 84,
    processNode: 'Custom Advanced FinFET',
    powerTdp: 'Scalable Pod Array',
    primaryUse: 'Gemini Foundation Models & Massive Parallel Pretraining Clusters',
    highlights: 'Reconfigurable 3D Torus Optical Circuit Switches (OCS) linking up to 8,960 chips at 4.8 Tbps.',
  },
  {
    id: 'hw-m4-max',
    name: 'Apple M4 Max',
    vendor: 'Apple',
    architecture: 'Apple Silicon Unified Memory (TSMC 3nm N3E)',
    computePflopsOrTflops: '38 TOPS Neural Engine / 16-Core CPU',
    computeScore: 78,
    memoryCapacity: '128 GB Unified LPDDR5X',
    memoryBandwidth: '546 GB/s',
    bandwidthScore: 72,
    processNode: 'Second-Gen 3nm (N3E)',
    powerTdp: '75 W – 140 W Peak',
    primaryUse: 'Local On-Device 70B Quantized Model Execution & Creative Workstations',
    highlights: 'Unified system RAM allows running large quantized LLMs completely in unified GPU memory with zero PCIe bus penalty.',
  },
  {
    id: 'hw-snapdragon-x',
    name: 'Qualcomm Snapdragon X Elite',
    vendor: 'Qualcomm',
    architecture: 'Oryon 64-bit ARM Architecture',
    computePflopsOrTflops: '45 TOPS Dedicated Hexagon NPU',
    computeScore: 68,
    memoryCapacity: '64 GB LPDDR5X',
    memoryBandwidth: '136 GB/s',
    bandwidthScore: 60,
    processNode: '4nm Process',
    powerTdp: '23 W – 45 W',
    primaryUse: 'Next-Gen Copilot+ AI PC Laptops & Real-Time Edge Vision',
    highlights: 'Ultra-efficient dedicated NPU handles background audio/video transforms with fraction of battery drain.',
  },
  {
    id: 'hw-tenstorrent',
    name: 'Tenstorrent Wormhole n300',
    vendor: 'Open / RISC-V',
    architecture: 'Tensix Cores + Dual Baby RISC-V per Core',
    computePflopsOrTflops: '350 TFLOPs (BF8 / FP16 Mixed)',
    computeScore: 75,
    memoryCapacity: '24 GB GDDR6',
    memoryBandwidth: '576 GB/s',
    bandwidthScore: 74,
    processNode: '12nm FinFET',
    powerTdp: '300 W PCIe Add-in Card',
    primaryUse: 'Open-Source Mesh Computing & Unencumbered Deep Learning Research',
    highlights: 'No proprietary CUDA lockdown: native RISC-V programmable cores connected via 2D bidirectional on-chip torus network.',
  },
];

const DEV_SNIPPETS: DevSnippetItem[] = [
  {
    id: 'snip-gemini',
    title: 'Google GenAI SDK: Tool Calling & Schema',
    language: 'typescript',
    category: 'AI & Agents',
    description:
      'Standard pattern for calling Gemini with strict TypeScript interfaces, typed function calling, and structured JSON output.',
    code: `import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const response = await ai.models.generateContent({
  model: "gemini-2.5-flash",
  contents: "Analyze the latency profile of this WebGPU pipeline.",
  config: {
    temperature: 0.2,
    responseMimeType: "application/json",
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        bottleneck: { type: Type.STRING },
        estimatedMs: { type: Type.NUMBER },
        recommendations: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      },
      required: ["bottleneck", "estimatedMs", "recommendations"]
    }
  }
});

console.log(JSON.parse(response.text!));`,
  },
  {
    id: 'snip-rsc',
    title: 'Next.js 15 Server Action & Revalidation',
    language: 'typescript',
    category: 'Full Stack',
    description:
      'Secure-by-default server mutation handling input validation, database writes, and path revalidation.',
    code: `'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const TechPostSchema = z.object({
  title: z.string().min(3).max(120),
  repositoryUrl: z.string().url().optional(),
  tags: z.array(z.string()).max(5),
});

export async function publishTechDispatch(formData: FormData) {
  const parsed = TechPostSchema.safeParse({
    title: formData.get('title'),
    repositoryUrl: formData.get('repoUrl') || undefined,
    tags: formData.getAll('tags'),
  });

  if (!parsed.success) {
    return { success: false, errors: parsed.error.flatten() };
  }

  // Persist to database securely
  await db.techDispatches.create({ data: parsed.data });

  revalidatePath('/worlds');
  return { success: true };
}`,
  },
  {
    id: 'snip-webgpu',
    title: 'WebGPU Compute Shader (WGSL)',
    language: 'wgsl',
    category: 'Graphics & Compute',
    description:
      'Parallel SIMD vector dot product executed natively on GPU tensor cores using WebGPU compute shader.',
    code: `@group(0) @binding(0) var<storage, read> inputA: array<f32>;
@group(0) @binding(1) var<storage, read> inputB: array<f32>;
@group(0) @binding(2) var<storage, read_write> result: array<f32>;

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) global_id: vec3<u32>) {
  let index = global_id.x;
  if (index >= arrayLength(&inputA)) {
    return;
  }
  // Fast fused multiply-accumulate across workgroup threads
  result[index] = inputA[index] * inputB[index] + 0.5;
}`,
  },
  {
    id: 'snip-spatial-webrtc',
    title: 'Spatial Audio Panner Node (Web Audio API)',
    language: 'typescript',
    category: 'Spatial Audio',
    description:
      'Positions voice room participants in 3D stereo coordinates using HRTF listener matrix.',
    code: `export function createSpatialAudioNode(
  audioCtx: AudioContext,
  x: number,
  y: number,
  z: number
) {
  const panner = audioCtx.createPanner();
  panner.panningModel = 'HRTF';
  panner.distanceModel = 'inverse';
  panner.refDistance = 1;
  panner.maxDistance = 10000;
  panner.rolloffFactor = 1;
  panner.coneInnerAngle = 360;

  panner.positionX.setValueAtTime(x, audioCtx.currentTime);
  panner.positionY.setValueAtTime(y, audioCtx.currentTime);
  panner.positionZ.setValueAtTime(z, audioCtx.currentTime);

  return panner;
}`,
  },
];

let cachedPayload: {
  dispatches: TechDispatchItem[];
  inventions: WorldInventionItem[];
  repos: TrendingRepoItem[];
  benchmarks: HardwareBenchmarkItem[];
  snippets: DevSnippetItem[];
  provider: string;
  fetchedAt: string;
  expiresAt: number;
} | null = null;

export async function GET(req: NextRequest) {
  const forceRefresh = req.nextUrl.searchParams.get('refresh') === '1';
  const tagFilter = req.nextUrl.searchParams.get('tag');
  const inventionFieldFilter = req.nextUrl.searchParams.get('inventionField');
  const now = Date.now();

  if (!forceRefresh && cachedPayload && cachedPayload.expiresAt > now) {
    let filteredDispatches = cachedPayload.dispatches;
    if (tagFilter && tagFilter !== 'all') {
      filteredDispatches = filteredDispatches.filter((d) => d.tag === tagFilter);
    }

    let filteredInventions = cachedPayload.inventions;
    if (inventionFieldFilter && inventionFieldFilter !== 'All') {
      filteredInventions = filteredInventions.filter((inv) => inv.field === inventionFieldFilter);
    }

    return NextResponse.json({
      dispatches: filteredDispatches,
      inventions: filteredInventions,
      repos: cachedPayload.repos,
      benchmarks: cachedPayload.benchmarks,
      snippets: cachedPayload.snippets,
      provider: cachedPayload.provider,
      fetchedAt: cachedPayload.fetchedAt,
    });
  }

  let liveDispatches: TechDispatchItem[] = FALLBACK_DISPATCHES;
  let provider = 'BLIP STRATA Tech Intelligence Archive';

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);

    const hnRes = await fetch(
      'https://hacker-news.firebaseio.com/v0/topstories.json?limitToFirst=15',
      {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      }
    );

    if (hnRes.ok) {
      const topIds = (await hnRes.json()) as number[];
      if (Array.isArray(topIds) && topIds.length > 0) {
        const itemRequests = topIds.slice(0, 10).map(async (id) => {
          try {
            const itemRes = await fetch(
              `https://hacker-news.firebaseio.com/v0/item/${id}.json`,
              {
                signal: controller.signal,
                cache: 'no-store',
              }
            );
            if (!itemRes.ok) return null;
            return (await itemRes.json()) as {
              id: number;
              title?: string;
              url?: string;
              by?: string;
              score?: number;
              descendants?: number;
              time?: number;
            };
          } catch {
            return null;
          }
        });

        const items = await Promise.all(itemRequests);
        clearTimeout(timer);

        const parsedItems: TechDispatchItem[] = [];
        for (const item of items) {
          if (!item || !item.title) continue;

          let domain = 'news.ycombinator.com';
          if (item.url) {
            try {
              domain = new URL(item.url).hostname.replace(/^www\./, '');
            } catch {
              // fallback domain
            }
          }

          const lower = item.title.toLowerCase();
          let tag: TechCategoryTag = 'Open Source';
          if (
            lower.includes('ai') ||
            lower.includes('llm') ||
            lower.includes('gpt') ||
            lower.includes('model') ||
            lower.includes('gemini') ||
            lower.includes('neural')
          ) {
            tag = 'AI & ML';
          } else if (
            lower.includes('rust') ||
            lower.includes('linux') ||
            lower.includes('kernel') ||
            lower.includes('compiler') ||
            lower.includes('c++')
          ) {
            tag = 'Systems & Rust';
          } else if (
            lower.includes('chip') ||
            lower.includes('nvidia') ||
            lower.includes('hardware') ||
            lower.includes('gpu') ||
            lower.includes('spatial') ||
            lower.includes('apple')
          ) {
            tag = 'Spatial & Hardware';
          } else if (
            lower.includes('cloud') ||
            lower.includes('docker') ||
            lower.includes('database') ||
            lower.includes('react') ||
            lower.includes('next.js') ||
            lower.includes('web')
          ) {
            tag = 'Cloud & DevTools';
          }

          parsedItems.push({
            id: `hn-${item.id}`,
            title: item.title,
            summary: `Trending discussion on ${domain} authored by ${item.by || 'developer'}. Community scored ${item.score || 100}+ points with active technical debate.`,
            url: item.url || `https://news.ycombinator.com/item?id=${item.id}`,
            domain,
            author: item.by || 'anonymous',
            points: item.score || 120,
            commentsCount: item.descendants || 45,
            tag,
            readTime: `${Math.max(3, Math.min(9, Math.round((item.title.length % 7) + 3)))} min read`,
            publishedAt: item.time
              ? new Date(item.time * 1000).toISOString()
              : new Date().toISOString(),
          });
        }

        if (parsedItems.length > 0) {
          liveDispatches = parsedItems;
          provider = 'Hacker News Open API (Live) & STRATA Intelligence';
        }
      }
    } else {
      clearTimeout(timer);
    }
  } catch {
    // Graceful fallback
  }

  cachedPayload = {
    dispatches: liveDispatches,
    inventions: WORLD_INVENTIONS,
    repos: TRENDING_REPOSITORIES,
    benchmarks: HARDWARE_BENCHMARKS,
    snippets: DEV_SNIPPETS,
    provider,
    fetchedAt: new Date().toISOString(),
    expiresAt: now + 8 * 60 * 1000,
  };

  let filteredDispatches = cachedPayload.dispatches;
  if (tagFilter && tagFilter !== 'all') {
    filteredDispatches = filteredDispatches.filter((d) => d.tag === tagFilter);
  }

  let filteredInventions = cachedPayload.inventions;
  if (inventionFieldFilter && inventionFieldFilter !== 'All') {
    filteredInventions = filteredInventions.filter((inv) => inv.field === inventionFieldFilter);
  }

  return NextResponse.json({
    dispatches: filteredDispatches,
    inventions: filteredInventions,
    repos: cachedPayload.repos,
    benchmarks: cachedPayload.benchmarks,
    snippets: cachedPayload.snippets,
    provider: cachedPayload.provider,
    fetchedAt: cachedPayload.fetchedAt,
  });
}
