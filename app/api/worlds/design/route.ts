import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export type DesignDiscipline =
  | 'Spatial & UI'
  | 'Illustration'
  | 'Typography'
  | 'Sculpture & 3D'
  | 'Museum Art';

export type DesignAssetKey =
  | 'designSpatialInterface'
  | 'designNeoIllustration'
  | 'designEditorialPoster'
  | 'designKineticSculpture';

export interface DesignArtworkItem {
  id: string;
  title: string;
  artist: string;
  discipline: DesignDiscipline;
  year: string;
  medium: string;
  valuation?: string;
  museum?: string;
  description: string;
  palette: string[];
  assetKey?: DesignAssetKey;
  imageUrl?: string | null;
  sourceUrl?: string;
}

export interface DesignChallengeBrief {
  id: string;
  title: string;
  prompt: string;
  deadlineIso: string;
  constraints: string[];
  initialEntries: Array<{
    id: string;
    title: string;
    authorName: string;
    authorUsername: string;
    discipline: string;
    notes: string;
    votes: number;
    palette: string[];
    assetKey?: DesignAssetKey;
    imageUrl?: string | null;
  }>;
}

const STUDIO_SHOWCASE_ITEMS: DesignArtworkItem[] = [
  {
    id: 'studio-obsidian-arc',
    title: 'Project: Obsidian Arc — Spatial Viewport OS',
    artist: 'Elena Vance · STRATA Design',
    discipline: 'Spatial & UI',
    year: '2026',
    medium: 'Translucent Glass UI & Architectural Grid',
    description:
      'Spatial architecture workstation balancing hairline orthographic viewports with warm amber edge refraction and zero-clutter depth hierarchy.',
    palette: ['#0E1117', '#1E293B', '#E59D5C', '#4F7CAC', '#F1F5F9'],
    assetKey: 'designSpatialInterface',
  },
  {
    id: 'studio-pavilion-dusk',
    title: 'Brutalist Pavilion at Twilight',
    artist: 'Kaito Mori',
    discipline: 'Illustration',
    year: '2026',
    medium: 'Digital Gouache & Risograph Grain',
    description:
      'Architectural study contrasting cast-in-place concrete planes with layered botanical silhouettes and warm dusk ochre gradients.',
    palette: ['#182126', '#46545C', '#9E7963', '#D9A78B', '#F4EFE6'],
    assetKey: 'designNeoIllustration',
  },
  {
    id: 'studio-swiss-modernisme',
    title: 'Modernisme Suisse — Exhibition Monograph',
    artist: 'Atelier Zürich / Clara Lindqvist',
    discipline: 'Typography',
    year: '2026',
    medium: 'Archival Letterpress & Geometric Grid',
    description:
      'Swiss modernist typographic poster pairing disciplined grotesk hierarchy with radial geometric blocks in cinnabar red and carbon ink.',
    palette: ['#1D1E1C', '#B83324', '#D8CFC0', '#EDE5D5', '#6E6960'],
    assetKey: 'designEditorialPoster',
  },
  {
    id: 'studio-kinetic-equilibrium',
    title: 'Arc Equilibrium No. 4',
    artist: 'Soren Halvorsen',
    discipline: 'Sculpture & 3D',
    year: '2026',
    medium: 'Kiln-Cast Glass & Anodized Aluminum on Travertine',
    description:
      'Balanced kinetic glass study exploring refraction, counterweight tension, and crisp directional gallery shadows.',
    palette: ['#2B2D30', '#6C737A', '#C9C4BA', '#E6E2DA', '#99B2B7'],
    assetKey: 'designKineticSculpture',
  },
];

const MASTERPIECE_MUSEUM_ITEMS: DesignArtworkItem[] = [
  {
    id: 'master-mona-lisa',
    title: 'Mona Lisa (La Gioconda)',
    artist: 'Leonardo da Vinci',
    discipline: 'Museum Art',
    year: 'c. 1503–1519',
    medium: 'Oil on poplar panel',
    valuation: '$1.0B+ Est. (Priceless · $100M insured in 1962)',
    museum: 'Louvre Museum, Paris',
    description:
      'The most famous portrait in art history, celebrated for Leonardo’s sfumato atmospheric modeling and enigmatic expression.',
    palette: ['#221E18', '#524734', '#8A7B56', '#B5A37A', '#D6C9A5'],
    imageUrl: '/assets/museum/mona_lisa.jpg',
    sourceUrl: 'https://collections.louvre.fr/en/ark:/53355/cl010062370',
  },
  {
    id: 'master-interchange',
    title: 'Interchange',
    artist: 'Willem de Kooning',
    discipline: 'Museum Art',
    year: '1955',
    medium: 'Oil on canvas',
    valuation: '$300 Million (2015 Private Sale · ~$395M adj.)',
    museum: 'Art Institute of Chicago (Loan)',
    description:
      'Landmark Abstract Expressionist canvas marking de Kooning’s shift toward gestural urban landscapes and luminous flesh-pink planes.',
    palette: ['#23282E', '#D98E8A', '#E6B84C', '#4B7FA8', '#F2EDE4'],
    imageUrl: '/assets/museum/interchange.jpg',
    sourceUrl: 'https://www.artic.edu/',
  },
  {
    id: 'master-card-players',
    title: 'The Card Players',
    artist: 'Paul Cézanne',
    discipline: 'Museum Art',
    year: '1892–1893',
    medium: 'Oil on canvas',
    valuation: '$250 Million+ (2011 Private Sale · ~$350M adj.)',
    museum: 'Qatar Museums / Musée d’Orsay Series',
    description:
      'Monumental Post-Impressionist study of quiet geometric stillness and balanced sculptural form.',
    palette: ['#1E1B18', '#5A4636', '#9C7853', '#C9B28B', '#4D5C6E'],
    imageUrl: '/assets/museum/card_players.jpg',
    sourceUrl: 'https://www.musee-orsay.fr/',
  },
  {
    id: 'master-when-will-you-marry',
    title: 'Nafea Faa Ipoipo (When Will You Marry?)',
    artist: 'Paul Gauguin',
    discipline: 'Museum Art',
    year: '1892',
    medium: 'Oil on canvas',
    valuation: '$210 Million (2015 Private Sale)',
    museum: 'Private Collection (ex-Kunstmuseum Basel)',
    description:
      'Vibrant Tahitian double portrait combining saturated emerald, ochre, and vermilion planes in rhythmic flattening.',
    palette: ['#263327', '#8C3E2D', '#E0AC41', '#4D7856', '#EDE2C7'],
    imageUrl: '/assets/museum/when_will_you_marry.jpg',
    sourceUrl: 'https://kunstmuseumbasel.ch/',
  },
  {
    id: 'master-starry-night',
    title: 'The Starry Night',
    artist: 'Vincent van Gogh',
    discipline: 'Museum Art',
    year: '1889',
    medium: 'Oil on canvas',
    valuation: '$200 Million+ Est. (Permanent Collection)',
    museum: 'Museum of Modern Art (MoMA), New York',
    description:
      'Swirling nocturnal sky over Saint-Rémy rendered in rhythmic cobalt impasto and incandescent lemon-gold starlight.',
    palette: ['#131E3A', '#264B8C', '#5C8ED6', '#E8C547', '#D9E4EC'],
    imageUrl: '/assets/museum/starry_night.jpg',
    sourceUrl: 'https://www.moma.org/collection/works/79802',
  },
  {
    id: 'master-adele-bloch-bauer',
    title: 'Portrait of Adele Bloch-Bauer I',
    artist: 'Gustav Klimt',
    discipline: 'Museum Art',
    year: '1907',
    medium: 'Oil, silver, and gold leaf on canvas',
    valuation: '$135 Million (2006 Sale · $200M+ Est. Today)',
    museum: 'Neue Galerie, New York',
    description:
      'Pinnacle of Klimt’s Golden Phase, fusing Byzantine mosaic ornament and shimmering gold leaf with tender Viennese portraiture.',
    palette: ['#2B2113', '#8C6A2B', '#D4AF37', '#E8CE72', '#EDE4D3'],
    imageUrl: '/assets/museum/adele_bloch_bauer.jpg',
    sourceUrl: 'https://www.neuegalerie.org/',
  },
  {
    id: 'master-the-scream',
    title: 'The Scream',
    artist: 'Edvard Munch',
    discipline: 'Museum Art',
    year: '1893',
    medium: 'Tempera, oil, and pastel on cardboard',
    valuation: '$119.9 Million (2012 Sotheby’s Pastel Record)',
    museum: 'National Museum of Norway, Oslo',
    description:
      'Iconic Expressionist cry echoing beneath blood-orange twilight bands above the Oslo fjord.',
    palette: ['#1F2433', '#B8472A', '#E38D3B', '#3E5E7A', '#E8D5B7'],
    imageUrl: '/assets/museum/the_scream.jpg',
    sourceUrl: 'https://www.nasjonalmuseet.no/',
  },
  {
    id: 'master-the-kiss',
    title: 'The Kiss (Der Kuss)',
    artist: 'Gustav Klimt',
    discipline: 'Museum Art',
    year: '1907–1908',
    medium: 'Oil and gold leaf on canvas',
    valuation: '$150 Million+ Est. (National Treasure)',
    museum: 'Österreichische Galerie Belvedere, Vienna',
    description:
      'Luminous Art Nouveau embrace draped in geometric gold robes over a wildflower cliffside.',
    palette: ['#2E2517', '#9A782C', '#DFB848', '#5E7A4B', '#F0E6CE'],
    imageUrl: '/assets/museum/the_kiss.jpg',
    sourceUrl: 'https://www.belvedere.at/',
  },
  {
    id: 'master-girl-pearl-earring',
    title: 'Girl with a Pearl Earring',
    artist: 'Johannes Vermeer',
    discipline: 'Museum Art',
    year: 'c. 1665',
    medium: 'Oil on canvas',
    valuation: '$100 Million+ Est. (Permanent Collection)',
    museum: 'Mauritshuis, The Hague',
    description:
      'Intimate Dutch Golden Age tronie illuminated by ultramarine turban folds and a single luminous pearl reflection.',
    palette: ['#14161A', '#244A73', '#C49A45', '#D9C2A3', '#E8E4DB'],
    imageUrl: '/assets/museum/girl_with_pearl_earring.jpg',
    sourceUrl: 'https://www.mauritshuis.nl/',
  },
  {
    id: 'master-birth-of-venus',
    title: 'The Birth of Venus',
    artist: 'Sandro Botticelli',
    discipline: 'Museum Art',
    year: 'c. 1484–1486',
    medium: 'Tempera on canvas',
    valuation: '$500 Million+ Est. Cultural Valuation',
    museum: 'Uffizi Gallery, Florence',
    description:
      'High Renaissance mythic masterpiece depicting Venus arriving ashore upon a scallop shell in lyrical flowing line.',
    palette: ['#2F3D36', '#72948E', '#D8B589', '#C98A70', '#EDE4D5'],
    imageUrl: '/assets/museum/birth_of_venus.jpg',
    sourceUrl: 'https://www.uffizi.it/',
  },
  {
    id: 'master-night-watch',
    title: 'The Night Watch',
    artist: 'Rembrandt van Rijn',
    discipline: 'Museum Art',
    year: '1642',
    medium: 'Oil on canvas',
    valuation: '$500 Million+ Est. Cultural Valuation',
    museum: 'Rijksmuseum, Amsterdam',
    description:
      'Dramatic Baroque civic guard group portrait driven by theatrical chiaroscuro lighting and dynamic motion.',
    palette: ['#14110D', '#4A3825', '#966F3A', '#D1AD67', '#E6D9C2'],
    imageUrl: '/assets/museum/night_watch.jpg',
    sourceUrl: 'https://www.rijksmuseum.nl/',
  },
  {
    id: 'master-great-wave',
    title: 'The Great Wave off Kanagawa',
    artist: 'Katsushika Hokusai',
    discipline: 'Museum Art',
    year: 'c. 1831',
    medium: 'Polychrome woodblock print (Prussian blue)',
    valuation: '$2.76 Million (2023 Christie’s Record Impression)',
    museum: 'Metropolitan Museum / British Museum',
    description:
      'Edo-period ukiyo-e masterpiece framing snow-capped Mount Fuji inside a towering claw of Prussian blue sea.',
    palette: ['#1D2D44', '#3E5C76', '#8DA9C4', '#D9C7A7', '#F0EBD8'],
    imageUrl: '/assets/museum/great_wave.jpg',
    sourceUrl: 'https://www.metmuseum.org/',
  },
];

const NATIONAL_MUSEUM_SCULPTURES: DesignArtworkItem[] = [
  {
    id: 'sculpture-david',
    title: 'David',
    artist: 'Michelangelo Buonarroti',
    discipline: 'Sculpture & 3D',
    year: '1501–1504',
    medium: 'Carved Carrara Marble · 517 cm (17 ft)',
    valuation: '$500M+ Est. (National Heritage)',
    museum: 'Galleria dell’Accademia, Florence',
    description:
      'High Renaissance monumental marble sculpture capturing anatomical poise and quiet civic resolve before confronting Goliath.',
    palette: ['#1E1D1B', '#6A655E', '#B7B2A8', '#E5E1D8', '#F5F3EE'],
    imageUrl: '/assets/museum/sculptures/david.jpg',
    sourceUrl: 'https://www.galleriaaccademiafirenze.it/en/artworks/david-michelangelo/',
  },
  {
    id: 'sculpture-winged-victory',
    title: 'Winged Victory of Samothrace',
    artist: 'Hellenistic Rhodian School',
    discipline: 'Museum Art',
    year: 'c. 200–190 BCE',
    medium: 'Parian Marble & Rhodian Limestone · 244 cm',
    valuation: '$400M+ Est. (National Treasure)',
    museum: 'Musée du Louvre, Paris',
    description:
      'Masterpiece of Hellenistic sculpture depicting Nike alighting on a stone ship prow amid wind-swept marble drapery.',
    palette: ['#1A1816', '#5E574D', '#A79E90', '#D9D2C5', '#EFECE4'],
    imageUrl: '/assets/museum/sculptures/winged_victory.jpg',
    sourceUrl: 'https://collections.louvre.fr/en/ark:/53355/cl010252531',
  },
  {
    id: 'sculpture-venus-de-milo',
    title: 'Venus de Milo (Aphrodite of Melos)',
    artist: 'Alexandros of Antioch',
    discipline: 'Museum Art',
    year: 'c. 150–125 BCE',
    medium: 'Parian Marble · 204 cm',
    valuation: '$350M+ Est. (Permanent Collection)',
    museum: 'Musée du Louvre, Paris',
    description:
      'Ancient Greek marble statue celebrated for spiral contrapposto balance, serene expression, and classical drapery.',
    palette: ['#1F1B17', '#6E6354', '#B5A893', '#DED6C7', '#F2EEE4'],
    imageUrl: '/assets/museum/sculptures/venus_de_milo.jpg',
    sourceUrl: 'https://collections.louvre.fr/en/ark:/53355/cl010277627',
  },
  {
    id: 'sculpture-the-thinker',
    title: 'The Thinker (Le Penseur)',
    artist: 'Auguste Rodin',
    discipline: 'Sculpture & 3D',
    year: '1880 / cast 1904',
    medium: 'Cast Patinated Bronze · 186 cm',
    valuation: '$15.3M (Sotheby’s Cast Record · $50M+ Primary)',
    museum: 'Musée Rodin, Paris',
    description:
      'Monumental modern bronze study of concentrated intellect and muscular tension originally conceived atop The Gates of Hell.',
    palette: ['#121311', '#383A32', '#5F5C4A', '#8F8A76', '#D5D2C8'],
    imageUrl: '/assets/museum/sculptures/the_thinker.jpg',
    sourceUrl: 'https://www.musee-rodin.fr/en/collections/sculptures/thinker',
  },
  {
    id: 'sculpture-apollo-daphne',
    title: 'Apollo and Daphne',
    artist: 'Gian Lorenzo Bernini',
    discipline: 'Sculpture & 3D',
    year: '1622–1625',
    medium: 'Carved Carrara Marble · 243 cm',
    valuation: '$300M+ Est. (National Heritage)',
    museum: 'Galleria Borghese, Rome',
    description:
      'Baroque marble virtuoso group freezing the exact instant Daphne’s fingers and hair sprout into delicate laurel leaves.',
    palette: ['#24201C', '#6B6053', '#B8AF9E', '#E3DDD0', '#F7F4ED'],
    imageUrl: '/assets/museum/sculptures/apollo_and_daphne.jpg',
    sourceUrl: 'https://galleriaborghese.beniculturali.it/en/opere/apollo-and-daphne/',
  },
  {
    id: 'sculpture-pieta',
    title: 'Pietà',
    artist: 'Michelangelo Buonarroti',
    discipline: 'Museum Art',
    year: '1498–1499',
    medium: 'Carved Carrara Marble · 174 × 195 cm',
    valuation: '$500M+ Est. (Vatican Patrimony)',
    museum: 'St. Peter’s Basilica, Vatican City',
    description:
      'Signed at age twenty-four, fusing Renaissance pyramidal harmony with deeply polished marble drapery folds.',
    palette: ['#1D1B1A', '#6A625B', '#B0A9A0', '#DED8CE', '#F4F1EA'],
    imageUrl: '/assets/museum/sculptures/pieta.jpg',
    sourceUrl: 'https://www.vatican.va/',
  },
  {
    id: 'sculpture-nefertiti',
    title: 'Bust of Nefertiti',
    artist: 'Thutmose (Royal Workshop)',
    discipline: 'Museum Art',
    year: 'c. 1345 BCE',
    medium: 'Painted Stucco-Coated Limestone · 48 cm',
    valuation: '$400M+ Est. (Permanent Collection)',
    museum: 'Neues Museum, Berlin',
    description:
      'Amarna-period polychrome royal bust prized for symmetrical poise, lapis-toned crown, and quartz-inlaid eye.',
    palette: ['#1E2836', '#9D7B47', '#C89E68', '#526A7E', '#EBE2D3'],
    imageUrl: '/assets/museum/sculptures/nefertiti.jpg',
    sourceUrl: 'https://www.smb.museum/en/museums-institutions/aegyptisches-museum-und-papyrussammlung/',
  },
  {
    id: 'sculpture-discobolus',
    title: 'Discobolus (Discus Thrower)',
    artist: 'Myron of Eleutherae (Roman Marble Copy)',
    discipline: 'Sculpture & 3D',
    year: 'c. 450 BCE / 2nd c. CE',
    medium: 'Carved Marble · 155 cm',
    valuation: '$120M+ Est. (National Collection)',
    museum: 'Museo Nazionale Romano, Rome',
    description:
      'Classical Greek athletic ideal capturing torsion, coiled momentum, and geometric balance just before release.',
    palette: ['#221F1D', '#6E665D', '#B2AAA0', '#DCD6CC', '#F3EFE8'],
    imageUrl: '/assets/museum/sculptures/discobolus.jpg',
    sourceUrl: 'https://museonazionaleromano.beniculturali.it/',
  },
];

const WEEKLY_CHALLENGE: DesignChallengeBrief = {
  id: 'brief-2026-w48',
  title: 'Obsidian Spatial HUD — 3-Hue Constraint',
  prompt:
    'Design a translucent interface card, poster, or 3D composition using at most 3 core hues plus neutral surfaces, relying on typographic hierarchy and shadow depth instead of decorative badges.',
  deadlineIso: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString(),
  constraints: [
    'Maximum 3 accent hues paired with calibrated neutral surfaces',
    'Minimum 4.5:1 text contrast ratio for all primary copy',
    'Include a 1-line rationale explaining grid or material choices',
  ],
  initialEntries: [
    {
      id: 'entry-obsidian-grid',
      title: 'Site Plan Elevation Overlay',
      authorName: 'Elena Vance',
      authorUsername: 'elenavance',
      discipline: 'Spatial & UI',
      notes: 'Used 1px orthographic grid hairlines with warm amber callouts on matte slate.',
      votes: 42,
      palette: ['#0E1117', '#E59D5C', '#4F7CAC'],
      assetKey: 'designSpatialInterface',
    },
    {
      id: 'entry-swiss-arc',
      title: 'Radial Form Monograph',
      authorName: 'Clara Lindqvist',
      authorUsername: 'claralind',
      discipline: 'Typography',
      notes: 'Strict 12-column Swiss proportion with cinnabar red radial counterweight.',
      votes: 37,
      palette: ['#1D1E1C', '#B83324', '#EDE5D5'],
      assetKey: 'designEditorialPoster',
    },
  ],
};

let cache: {
  artworks: DesignArtworkItem[];
  provider: string;
  fetchedAt: string;
  expiresAt: number;
} | null = null;

export async function GET(req: NextRequest) {
  const forceRefresh = req.nextUrl.searchParams.get('refresh') === '1';
  const now = Date.now();

  if (!forceRefresh && cache && cache.expiresAt > now) {
    return NextResponse.json({
      artworks: cache.artworks,
      challenge: WEEKLY_CHALLENGE,
      provider: cache.provider,
      fetchedAt: cache.fetchedAt,
    });
  }

  let liveArchiveItems: DesignArtworkItem[] = [];
  let provider = 'BLIP Studio + World Museum Masterpieces';

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const [posterRes, sculptureRes] = await Promise.all([
      fetch(
        'https://openaccess-api.clevelandart.org/api/artworks/?q=poster&has_image=1&cc0=1&limit=4',
        {
          signal: controller.signal,
          cache: 'no-store',
          headers: { 'User-Agent': 'BLIP-Worlds-Gallery/1.0' },
        }
      ),
      fetch(
        'https://openaccess-api.clevelandart.org/api/artworks/?type=Sculpture&has_image=1&cc0=1&limit=4',
        {
          signal: controller.signal,
          cache: 'no-store',
          headers: { 'User-Agent': 'BLIP-Worlds-Gallery/1.0' },
        }
      ),
    ]);
    clearTimeout(timer);

    type CmaItem = {
      id: number;
      title?: string;
      creation_date?: string | null;
      technique?: string | null;
      tombstone?: string | null;
      url?: string | null;
      creators?: Array<{ description?: string | null }>;
      images?: {
        web?: { url?: string | null };
      };
    };

    const collected: DesignArtworkItem[] = [];

    if (posterRes.ok) {
      const json = (await posterRes.json()) as { data?: CmaItem[] };
      const valid = (json.data ?? []).filter(
        (item) => item.images?.web?.url && item.title
      );
      collected.push(
        ...valid.slice(0, 3).map((item) => ({
          id: `cma-${item.id}`,
          title: item.title || 'Untitled Archive Work',
          artist:
            item.creators?.[0]?.description ||
            'Cleveland Museum of Art CC0 Archive',
          discipline: 'Museum Art' as const,
          year: item.creation_date || 'Archive',
          medium: item.technique || 'Archival print / study',
          valuation: 'Public Domain Museum Collection (CC0)',
          museum: 'Cleveland Museum of Art',
          description:
            item.tombstone ||
            `CC0 open-access work from the Cleveland Museum of Art (${item.technique || 'archival collection'}).`,
          palette: ['#1C1917', '#57534E', '#A8A29E', '#D6D3D1', '#F5F5F4'],
          imageUrl: item.images?.web?.url
            ? `/api/worlds/design/image?url=${encodeURIComponent(item.images.web.url)}`
            : null,
          sourceUrl:
            item.url || `https://www.clevelandart.org/art/${item.id}`,
        }))
      );
    }

    if (sculptureRes.ok) {
      const sJson = (await sculptureRes.json()) as { data?: CmaItem[] };
      const validSculptures = (sJson.data ?? []).filter(
        (item) => item.images?.web?.url && item.title
      );
      collected.push(
        ...validSculptures.slice(0, 3).map((item) => ({
          id: `cma-sculp-${item.id}`,
          title: item.title || 'Untitled Museum Sculpture',
          artist:
            item.creators?.[0]?.description ||
            'Cleveland Museum of Art Sculpture Archive',
          discipline: 'Sculpture & 3D' as const,
          year: item.creation_date || 'Archive',
          medium: item.technique || 'Carved / cast museum sculpture',
          valuation: 'Public Domain Sculpture Collection (CC0)',
          museum: 'Cleveland Museum of Art',
          description:
            item.tombstone ||
            `Open-access museum sculpture (${item.technique || 'three-dimensional work'}) in the Cleveland Museum of Art.`,
          palette: ['#1E1D1B', '#6A655E', '#A8A29E', '#D6D3D1', '#F5F3EE'],
          imageUrl: item.images?.web?.url
            ? `/api/worlds/design/image?url=${encodeURIComponent(item.images.web.url)}`
            : null,
          sourceUrl:
            item.url || `https://www.clevelandart.org/art/${item.id}`,
        }))
      );
    }

    if (collected.length > 0) {
      liveArchiveItems = collected;
      provider = 'BLIP Studio + World Masterpieces, National Sculptures & Cleveland Museum Open Access';
    }
  } catch {
    // preserve clean masterpiece list
  }

  const artworks = [
    ...STUDIO_SHOWCASE_ITEMS,
    ...NATIONAL_MUSEUM_SCULPTURES,
    ...MASTERPIECE_MUSEUM_ITEMS,
    ...liveArchiveItems,
  ];
  const fetchedAt = new Date().toISOString();

  cache = {
    artworks,
    provider,
    fetchedAt,
    expiresAt: now + 10 * 60 * 1000,
  };

  return NextResponse.json({
    artworks,
    challenge: WEEKLY_CHALLENGE,
    provider,
    fetchedAt,
  });
}
