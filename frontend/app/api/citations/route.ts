import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const OPENALEX_URL = "https://api.openalex.org";
const WORK_FIELDS = [
  "id", "doi", "title", "publication_year", "publication_date",
  "cited_by_count", "authorships", "primary_location", "open_access",
  "type", "abstract_inverted_index",
].join(",");

type OpenAlexWork = {
  id: string;
  doi?: string | null;
  title?: string | null;
  publication_year?: number | null;
  publication_date?: string | null;
  cited_by_count?: number | null;
  authorships?: Array<{ author?: { display_name?: string | null } }>;
  primary_location?: { source?: { display_name?: string | null } } | null;
  open_access?: { is_oa?: boolean | null } | null;
  type?: string | null;
  abstract_inverted_index?: Record<string, number[]> | null;
};

type WorkKind = "seed" | "citing" | "reference" | "both";

function normalizeWorkId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = value.trim().match(/(?:openalex\.org\/)?(W\d+)/i);
  return match ? match[1].toUpperCase() : null;
}

function reconstructAbstract(index: Record<string, number[]> | null | undefined) {
  if (!index) return "";
  const words: string[] = [];
  for (const [word, positions] of Object.entries(index)) {
    for (const position of positions) words[position] = word;
  }
  return words.filter(Boolean).join(" ");
}

function toNode(work: OpenAlexWork, kind: WorkKind) {
  const authors = (work.authorships || [])
    .map((item) => item.author?.display_name)
    .filter((name): name is string => Boolean(name));

  return {
    id: normalizeWorkId(work.id) || work.id,
    openAlexId: work.id,
    kind,
    title: work.title || "Untitled publication",
    authors,
    year: work.publication_year || null,
    publicationDate: work.publication_date || null,
    doi: work.doi || null,
    citationCount: work.cited_by_count || 0,
    journal: work.primary_location?.source?.display_name || "Publication source unavailable",
    abstract: reconstructAbstract(work.abstract_inverted_index),
    isOpenAccess: work.open_access?.is_oa ?? false,
    publicationType: work.type || "Publication type unavailable",
    url: work.doi || work.id,
  };
}

async function openAlexJson<T>(path: string, params?: Record<string, string>) {
  const url = new URL(path, OPENALEX_URL);
  for (const [key, value] of Object.entries(params || {})) {
    url.searchParams.set(key, value);
  }

  const apiKey = process.env.OPENALEX_API_KEY;
  if (apiKey) url.searchParams.set("api_key", apiKey);

  const response = await fetch(url.toString(), {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(18000),
  });

  if (!response.ok) {
    const details = await response.text().catch(() => "");
    throw new Error(
      response.status === 429
        ? "OpenAlex is receiving too many requests. Please wait a moment and try again."
        : \`OpenAlex request failed (\${response.status}). \${details.slice(0, 180)}\`
    );
  }

  return (await response.json()) as T;
}

async function resolveSeed(query: string): Promise<OpenAlexWork | null> {
  const workId = normalizeWorkId(query);
  if (workId) {
    return openAlexJson<OpenAlexWork>(\`/works/\${workId}\`, {
      select: WORK_FIELDS,
    });
  }

  const doi = query
    .replace(/^doi\s*:\s*/i, "")
    .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "")
    .trim();

  if (/^10\.\d{4,9}\/\S+$/i.test(doi)) {
    const result = await openAlexJson<{ results?: OpenAlexWork[] }>("/works", {
      filter: \`doi:https://doi.org/\${doi}\`,
      "per-page": "1",
      select: WORK_FIELDS,
    });
    return result.results?.[0] || null;
  }

  const result = await openAlexJson<{ results?: OpenAlexWork[] }>("/works", {
    search: query,
    "per-page": "1",
    sort: "relevance_score:desc",
    select: WORK_FIELDS,
  });

  return result.results?.[0] || null;
}

async function fetchCitingWorks(workId: string, limit: number) {
  const result = await openAlexJson<{
    meta?: { count?: number };
    results?: OpenAlexWork[];
  }>("/works", {
    filter: \`cites:\${workId}\`,
    sort: "cited_by_count:desc",
    "per-page": String(limit),
    select: WORK_FIELDS,
  });

  return {
    works: result.results || [],
    total: result.meta?.count || 0,
  };
}

async function fetchReferences(workId: string, limit: number) {
  const result = await openAlexJson<{
    references?: Array<{
      raw_reference_string?: string | null;
      raw_doi?: string | null;
      work_id?: string | null;
    }>;
  }>(\`/works/\${workId}/references\`);

  const referenceLines = result.references || [];
  const ids = Array.from(
    new Set(
      referenceLines
        .map((reference) => normalizeWorkId(reference.work_id))
        .filter((id): id is string => Boolean(id))
    )
  ).slice(0, limit);

  if (!ids.length) {
    return {
      works: [] as OpenAlexWork[],
      totalLines: referenceLines.length,
      matchedLines: 0,
    };
  }

  const worksResult = await openAlexJson<{ results?: OpenAlexWork[] }>("/works", {
    filter: \`openalex:\${ids.join("|")}\`,
    "per-page": String(Math.min(ids.length, 100)),
    select: WORK_FIELDS,
  });

  return {
    works: worksResult.results || [],
    totalLines: referenceLines.length,
    matchedLines: ids.length,
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("query") || "").trim();
  const direction = searchParams.get("direction") || "both";
  const requestedLimit = Number(searchParams.get("limit") || 24);
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(40, Math.max(8, Math.round(requestedLimit)))
    : 24;

  if (!query) {
    return NextResponse.json(
      { error: "Enter a paper title, DOI or OpenAlex work ID." },
      { status: 400 }
    );
  }

  if (query.length > 300) {
    return NextResponse.json(
      { error: "Search query is too long. Keep it under 300 characters." },
      { status: 413 }
    );
  }

  if (!["both", "citing", "references"].includes(direction)) {
    return NextResponse.json(
      { error: "Invalid citation direction." },
      { status: 400 }
    );
  }

  try {
    const seed = await resolveSeed(query);

    if (!seed) {
      return NextResponse.json(
        { error: "No matching scholarly work was found. Try its DOI or a more exact title." },
        { status: 404 }
      );
    }

    const seedId = normalizeWorkId(seed.id);
    if (!seedId) {
      return NextResponse.json(
        { error: "OpenAlex returned a work without a valid identifier." },
        { status: 502 }
      );
    }

    const [citingResult, referenceResult] = await Promise.all([
      direction !== "references"
        ? fetchCitingWorks(seedId, limit)
        : Promise.resolve({ works: [] as OpenAlexWork[], total: seed.cited_by_count || 0 }),
      direction !== "citing"
        ? fetchReferences(seedId, limit)
        : Promise.resolve({
            works: [] as OpenAlexWork[],
            totalLines: 0,
            matchedLines: 0,
          }),
    ]);

    const nodes = new Map<string, ReturnType<typeof toNode>>();
    const edges: Array<{
      id: string;
      source: string;
      target: string;
      kind: "cites" | "cited-by";
    }> = [];

    const seedNode = toNode(seed, "seed");
    nodes.set(seedNode.id, seedNode);

    for (const work of referenceResult.works) {
      const node = toNode(work, "reference");
      if (node.id === seedNode.id) continue;
      const existing = nodes.get(node.id);
      nodes.set(node.id, existing ? { ...existing, kind: "both" } : node);
      edges.push({
        id: \`reference-\${node.id}\`,
        source: seedNode.id,
        target: node.id,
        kind: "cites",
      });
    }

    for (const work of citingResult.works) {
      const node = toNode(work, "citing");
      if (node.id === seedNode.id) continue;
      const existing = nodes.get(node.id);
      nodes.set(node.id, existing ? { ...existing, kind: "both" } : node);
      edges.push({
        id: \`citing-\${node.id}\`,
        source: node.id,
        target: seedNode.id,
        kind: "cited-by",
      });
    }

    return NextResponse.json({
      success: true,
      query,
      seedId,
      nodes: Array.from(nodes.values()),
      edges,
      meta: {
        totalCiting: seed.cited_by_count || citingResult.total,
        shownCiting: citingResult.works.length,
        totalReferenceLines: referenceResult.totalLines,
        matchedReferences: referenceResult.matchedLines,
        shownReferences: referenceResult.works.length,
        limit,
        direction,
        fetchedAt: new Date().toISOString(),
      },
      source: "OpenAlex",
    });
  } catch (error) {
    console.error("Citation network error:", error);
    const message =
      error instanceof Error ? error.message : "Unable to retrieve citation data.";

    return NextResponse.json(
      { error: message || "Unable to retrieve citation data from OpenAlex." },
      { status: 502 }
    );
  }
}
