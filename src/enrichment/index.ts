/**
 * Keyword-based enrichment pipeline.
 * Classifies Telegram messages into three categories:
 *   - "inzar"    (إنذار)  — warnings: airstrikes, shelling, military ops, evacuations
 *   - "politics" (سياسة)  — political parties, parliament, government, diplomacy
 *   - "news"     (أخبار)  — everything else
 * Also detects warning type and severity for inzar items.
 */

export interface EnrichmentInput {
  id: number;
  title: string;
  body: string;
  language: string;
  sourceName: string;
  politicalOrientation: string;
}

export interface EnrichmentResult {
  category: string | null;
  sentiment: string | null;
  entities: Array<{ name: string; type: 'person' | 'organization' | 'location' }>;
  isWarning: boolean;
  warningAlert: {
    regionName: string;
    regionCode?: string;
    latitude?: number;
    longitude?: number;
    warningType: string;
    severity: string;
  } | null;
}

// ── Inzar (warning) keywords ──────────────────────────────────────────
const INZAR_KEYWORDS_AR = [
  // General warning terms
  'إنذار',        // inzar — warning
  'تحذير',        // tahdhir — caution/warning
  'عاجل',         // 'ajil — urgent/breaking
  'خطر',          // khatar — danger
  'ابتعدوا',      // stay away
  'احذروا',       // beware
  'لا تقتربوا',   // do not approach
  // Airstrikes & bombardment
  'غارة',         // ghara — airstrike/raid
  'غارات',        // gharat — airstrikes
  'قصف',          // qasf — shelling/bombardment
  'قصف جوي',      // aerial bombardment
  'قصف مدفعي',    // artillery shelling
  'قصف إسرائيلي',  // Israeli shelling
  'صاروخ',        // missile/rocket
  'صواريخ',       // missiles
  'طيران حربي',   // warplanes
  'طائرات',       // aircraft
  'مسيّرة',       // drone
  'مسيرة',        // drone (without tashdid)
  'زنانة',        // surveillance drone (colloquial)
  'طائرة مسيّرة',  // unmanned aircraft
  // Military operations
  'اشتباك',       // clash/engagement
  'اشتباكات',     // clashes
  'استهداف',      // targeting
  'توغل',         // incursion
  'اجتياح',       // invasion/incursion
  'عملية عسكرية',  // military operation
  'إطلاق نار',    // gunfire
  // Evacuations & displacement
  'إخلاء',        // evacuation
  'اخلاء',        // evacuation (without hamza)
  'أخلوا',        // evacuate (imperative)
  'اخلوا',        // evacuate (without hamza)
  'تهجير',        // forced displacement
  'نزوح',         // displacement
  // Explosions & destruction
  'انفجار',       // explosion
  'انفجارات',     // explosions
  'حزام ناري',    // fire belt
  'تدمير',        // destruction
  // Casualties
  'شهداء',        // martyrs
  'شهيد',         // martyr
  'إصابات',       // injuries
  'جرحى',         // wounded
  'مجزرة',        // massacre
  'إبادة',        // extermination
  'ضحايا',        // victims
  'قتلى',         // killed
  // Siege & blockade
  'حصار',         // siege
  // Lebanon-specific military/security
  'عدوان إسرائيلي', // Israeli aggression
  'خرق جوي',       // airspace violation
  'خروقات',        // violations
  'الجيش اللبناني', // Lebanese army
  'اليونيفيل',     // UNIFIL
  'الخط الأزرق',   // Blue Line (Lebanon-Israel border)
  'القرار 1701',   // UN Resolution 1701
  'جنوب لبنان',    // South Lebanon
  'الجنوب',        // the South (colloquial for South Lebanon)
  'الضاحية',       // Dahiyeh (southern Beirut suburb)
  'مقاومة',        // resistance
  'رد المقاومة',   // resistance response
];

const INZAR_KEYWORDS_EN = [
  'warning', 'airstrike', 'air strike', 'airstrikes',
  'shelling', 'bombardment', 'bombing', 'missile',
  'evacuation', 'evacuate', 'explosion', 'urgent',
  'breaking', 'drone strike', 'incursion', 'massacre',
  'casualties', 'artillery', 'gunfire', 'killed',
  'south lebanon', 'blue line', 'unifil', 'israeli aggression',
];

// ── Politics keywords ─────────────────────────────────────────────────
const POLITICS_KEYWORDS_AR = [
  // Lebanese political parties
  'حزب الله',      // Hezbollah
  'التيار الوطني الحر', // Free Patriotic Movement
  'القوات اللبنانية', // Lebanese Forces
  'حركة أمل',      // Amal Movement
  'تيار المستقبل', // Future Movement
  'الكتائب',       // Kataeb party
  'الحزب التقدمي الاشتراكي', // PSP (Jumblatt)
  'المردة',        // Marada Movement
  'حزب الكتائب',   // Kataeb Party
  // Politicians
  'نبيه بري',      // Nabih Berri
  'سعد الحريري',   // Saad Hariri
  'ميشال عون',     // Michel Aoun
  'جبران باسيل',   // Gebran Bassil
  'سمير جعجع',     // Samir Geagea
  'وليد جنبلاط',   // Walid Jumblatt
  'حسن نصرالله',   // Hassan Nasrallah
  'نجيب ميقاتي',   // Najib Mikati
  // Government & parliament
  'مجلس النواب',   // parliament
  'مجلس الوزراء',  // cabinet/council of ministers
  'رئيس الجمهورية', // president of the republic
  'رئيس الحكومة',  // prime minister
  'رئيس المجلس',   // speaker of parliament
  'جلسة نيابية',   // parliamentary session
  'جلسة تشريعية',  // legislative session
  'حكومة',         // government
  'وزير',          // minister
  'وزارة',         // ministry
  'انتخابات',      // elections
  'اقتراع',        // voting/ballot
  'تصويت',         // voting
  'قانون انتخاب',   // election law
  'حوار وطني',     // national dialogue
  'تشكيل حكومة',   // government formation
  'ثقة',           // confidence (vote of confidence)
  // Diplomacy
  'سفير',          // ambassador
  'سفارة',         // embassy
  'دبلوماسي',      // diplomatic
  'الأمم المتحدة',  // United Nations
  'مجلس الأمن',    // Security Council
  'الجامعة العربية', // Arab League
  'مؤتمر',         // conference
  'قمة',           // summit
  // March 14 / March 8 alliances
  '14 آذار',       // March 14
  '8 آذار',        // March 8
];

const POLITICS_KEYWORDS_EN = [
  'hezbollah', 'free patriotic movement', 'fpm', 'lebanese forces',
  'amal movement', 'future movement', 'kataeb', 'psp',
  'parliament', 'prime minister', 'president', 'cabinet',
  'election', 'government', 'minister', 'diplomatic',
  'united nations', 'arab league', 'march 14', 'march 8',
  'berri', 'hariri', 'aoun', 'bassil', 'geagea', 'jumblatt',
  'nasrallah', 'mikati',
];

// ── Severity keywords ─────────────────────────────────────────────────
const CRITICAL_KEYWORDS = [
  'إنذار أخير',   // final warning
  'فوري',         // immediate
  'الآن',         // now
  'إخلاء فوري',   // immediate evacuation
  'مجزرة',        // massacre
  'إبادة',        // extermination
  'حزام ناري',    // fire belt
  'عاجل جداً',    // very urgent
];

// ── Warning type detection ────────────────────────────────────────────
const WARNING_TYPE_PATTERNS: Array<{ keywords: string[]; type: string }> = [
  { keywords: ['غارة', 'غارات', 'قصف جوي', 'طيران حربي', 'طائرات', 'قصف إسرائيلي', 'خرق جوي', 'airstrike', 'air strike', 'bombardment'], type: 'airstrike' },
  { keywords: ['قصف مدفعي', 'مدفعية', 'shelling', 'artillery'], type: 'shelling' },
  { keywords: ['إخلاء', 'اخلاء', 'أخلوا', 'اخلوا', 'تهجير', 'نزوح', 'evacuation', 'evacuate'], type: 'evacuation' },
  { keywords: ['توغل', 'اجتياح', 'عملية عسكرية', 'incursion', 'military operation'], type: 'military_operation' },
  { keywords: ['انفجار', 'انفجارات', 'تدمير', 'explosion'], type: 'explosion' },
  { keywords: ['إطلاق نار', 'اشتباك', 'اشتباكات', 'رصاص', 'gunfire', 'clash'], type: 'gunfire' },
  { keywords: ['مسيّرة', 'مسيرة', 'زنانة', 'طائرة مسيّرة', 'drone'], type: 'airstrike' },
  { keywords: ['صاروخ', 'صواريخ', 'missile'], type: 'shelling' },
];

/**
 * Classify and enrich a Telegram message using keyword matching.
 * Priority: inzar > politics > news
 */
export async function enrichItem(input: EnrichmentInput): Promise<EnrichmentResult> {
  const text = `${input.title} ${input.body}`.toLowerCase();

  // ── Check inzar first (highest priority) ──
  const allInzarKeywords = [...INZAR_KEYWORDS_AR, ...INZAR_KEYWORDS_EN];
  const matchedInzar = allInzarKeywords.filter((kw) => text.includes(kw.toLowerCase()));
  const isInzar = matchedInzar.length > 0;

  if (isInzar) {
    // Detect warning type
    let warningType = 'other';
    for (const pattern of WARNING_TYPE_PATTERNS) {
      if (pattern.keywords.some((kw) => text.includes(kw.toLowerCase()))) {
        warningType = pattern.type;
        break;
      }
    }

    // Detect severity
    const isCritical = CRITICAL_KEYWORDS.some((kw) => text.includes(kw.toLowerCase()));
    const severity = isCritical ? 'critical' : matchedInzar.length >= 3 ? 'high' : 'medium';

    return {
      category: 'inzar',
      sentiment: 'negative',
      entities: [],
      isWarning: true,
      warningAlert: {
        regionName: input.sourceName,
        warningType,
        severity,
      },
    };
  }

  // ── Check politics ──
  const allPoliticsKeywords = [...POLITICS_KEYWORDS_AR, ...POLITICS_KEYWORDS_EN];
  const isPolitics = allPoliticsKeywords.some((kw) => text.includes(kw.toLowerCase()));

  if (isPolitics) {
    return {
      category: 'politics',
      sentiment: null,
      entities: [],
      isWarning: false,
      warningAlert: null,
    };
  }

  // ── Default: news ──
  return {
    category: 'news',
    sentiment: null,
    entities: [],
    isWarning: false,
    warningAlert: null,
  };
}
