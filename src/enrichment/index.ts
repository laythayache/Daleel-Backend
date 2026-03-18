/**
 * Enrichment pipeline placeholder.
 * When AI enrichment is ready (Claude, OpenAI, etc.), replace the no-op
 * implementation in enrichItem() below. Only this file needs to change.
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

/**
 * Enriches an item with AI-derived metadata.
 * Currently a no-op placeholder — returns null/empty so the caller
 * skips all enrichment updates (zero extra DB calls).
 */
export async function enrichItem(_input: EnrichmentInput): Promise<EnrichmentResult> {
  // TODO: Replace with actual AI enrichment
  return {
    category: null,
    sentiment: null,
    entities: [],
    isWarning: false,
    warningAlert: null,
  };
}
