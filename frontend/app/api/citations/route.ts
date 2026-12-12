
import { NextResponse } from "next/server";

const OPENALEX_API = "https://api.openalex.org";
const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 20;

type OpenAlexWork = {
  id: string;
  display_name: string;
  publication_year: number | null;
  cited_by_count: number;
  doi: string | null;
  type: string | null;
  referenced_works?: string[];
  authorships?: {
    author?: {
      display_name?: string;
    };
  }[];
  primary_location?: {
    source?: {
      display_name?: string;
    } | null;
  } | null;
};

type OpenAlexResponse = {
  meta?: {
    count?: number;
  };
  results?: OpenAlexWork[];
};

type GraphNode = {
  id: string;
  title: string;
  year: number | null;
  citedByCount: number;
  doi: string | null;
  type: string | null;
  authors: string[];
  journal: string | null;
  url: string;
};

type GraphEdge = {
  source: string;
  target: string;
  type: "cites";
};

function clean(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function shortId(id: string): string {
  return id.split("/").pop() || id;
}

function normalizeNode(work: OpenAlexWork): GraphNode {
  const id = shortId(work.id);

  return {
    id,
    title: work.display_name || "Untitled research paper",
    year: work.publication_year ?? null,
    citedByCount: work.cited_by_count ?? 0,
    doi: work.doi ?? null,
    type: work.type ?? null,

    authors: (work.authorships || [])
      .map((item) => item.author?.display_name || "")
      .filter(Boolean)
      .slice(0, 5),

    journal:
      work.primary_location?.source?.display_name || null,

    url: `https://openalex.org/${id}`,
  };
}

async function openAlexFetch<T>(
  path: string,
  params?: Record<string, string>
): Promise<T> {
  const url = new URL(path, OPENALEX_API);

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.set(key, value);
    });
  }

  if (process.env.OPENALEX_API_KEY) {
    url.searchParams.set(
      "api_key",
      process.env.OPENALEX_API_KEY
    );
  }

  if (process.env.OPENALEX_MAILTO) {
    url.searchParams.set(
      "mailto",
      process.env.OPENALEX_MAILTO
    );
  }

  const response = await fetch(url.toString(), {
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });

if (!response.ok) {
  const errorBody = await response.text();

  throw new Error(
    `OpenAlex API returned ${response.status}: ${errorBody}`
  );
}

  return response.json() as Promise<T>;
}

// RESOLVE THE SELECTED RESEARCH PAPER

async function resolvePaper(
  input: Record<string, unknown>
): Promise<OpenAlexWork | null> {
  const workId = clean(
    input.openAlexId || input.workId
  );

  const doi = clean(input.doi);

  const title = clean(
    input.title || input.query
  );

  const idMatch = workId.match(/\bW\d+\b/i);

  // Resolve using an OpenAlex ID.

  if (idMatch) {
    return openAlexFetch<OpenAlexWork>(
      `/works/${idMatch[0].toUpperCase()}`,
      {
        select:
          "id,display_name,publication_year,cited_by_count,doi,type,authorships,primary_location,referenced_works",
      }
    );
  }

  // Resolve using DOI.

  if (doi) {
    const normalizedDoi = doi
      .replace(/^https?:\/\/(dx\.)?doi\.org\//i, "")
      .replace(/^doi:/i, "");

    const result = await openAlexFetch<OpenAlexResponse>(
      "/works",
      {
        filter: `doi:https://doi.org/${normalizedDoi}`,
        per_page: "1",
        select:
          "id,display_name,publication_year,cited_by_count,doi,type,authorships,primary_location,referenced_works",
      }
    );

    return result.results?.[0] || null;
  }

  // Resolve using paper title.

  if (title) {
    const result = await openAlexFetch<OpenAlexResponse>(
      "/works",
      {
        search: title,
        per_page: "1",
        select:
          "id,display_name,publication_year,cited_by_count,doi,type,authorships,primary_location,referenced_works",
      }
    );

    return result.results?.[0] || null;
  }

  return null;
}

// MAIN CITATION NETWORK API

async function generateCitationNetwork(
  input: Record<string, unknown>
) {
  const root = await resolvePaper(input);

  if (!root) {
    return NextResponse.json(
      {
        success: false,
        error: "Research paper not found in OpenAlex.",
      },
      { status: 404 }
    );
  }

  const direction = clean(input.direction) || "all";

  if (!["all", "incoming", "outgoing"].includes(direction)) {
    return NextResponse.json(
      { error: "Invalid citation direction." },
      { status: 400 }
    );
  }

  const requestedLimit = Number(input.limit);

  const limit = Number.isFinite(requestedLimit)
    ? Math.max(1, Math.min(MAX_LIMIT, Math.floor(requestedLimit)))
    : DEFAULT_LIMIT;

  const rootId = shortId(root.id);

  const nodes = new Map<string, GraphNode>();
  const edges = new Map<string, GraphEdge>();

  const rootNode = normalizeNode(root);

  nodes.set(rootNode.id, rootNode);

  // Fetch incoming citations and outgoing references.

  const incomingPromise =
    direction !== "outgoing"
      ? openAlexFetch<OpenAlexResponse>(
          "/works",
          {
            filter: `cites:${rootId}`,
            per_page: String(limit),
            sort: "cited_by_count:desc",
            select:
              "id,display_name,publication_year,cited_by_count,doi,type,authorships,primary_location",
          }
        )
      : Promise.resolve<OpenAlexResponse>({
          results: [],
          meta: { count: 0 },
        });

  const referenceIds =
    direction !== "incoming"
      ? (root.referenced_works || []).slice(0, limit)
      : [];

  const outgoingPromise = referenceIds.length
    ? openAlexFetch<OpenAlexResponse>(
        "/works",
        {
          filter:
            "openalex:" +
            referenceIds.map(shortId).join("|"),
          per_page: String(referenceIds.length),
          select:
            "id,display_name,publication_year,cited_by_count,doi,type,authorships,primary_location",
        }
      )
    : Promise.resolve<OpenAlexResponse>({
        results: [],
      });

  const [incoming, outgoing] = await Promise.all([
    incomingPromise,
    outgoingPromise,
  ]);

  // Process papers citing the selected paper.

  for (const work of incoming.results || []) {
    const node = normalizeNode(work);

    nodes.set(node.id, node);

    const key = `${node.id}->${rootId}`;

    edges.set(key, {
      source: node.id,
      target: rootId,
      type: "cites",
    });
  }

  // Process papers referenced by the selected paper.

  for (const work of outgoing.results || []) {
    const node = normalizeNode(work);

    nodes.set(node.id, node);

    const key = `${rootId}->${node.id}`;

    edges.set(key, {
      source: rootId,
      target: node.id,
      type: "cites",
    });
  }

  return NextResponse.json({
    success: true,

    provider: "OpenAlex",

    root: rootNode,

    nodes: Array.from(nodes.values()),

    edges: Array.from(edges.values()),

    meta: {
      direction,
      limit,

      totalCitingWorks:
        incoming.meta?.count || 0,

      referencesAvailable:
        root.referenced_works?.length || 0,

      incomingReturned:
        incoming.results?.length || 0,

      outgoingReturned:
        outgoing.results?.length || 0,

      generatedAt: new Date().toISOString(),
    },
  });
}

// POST REQUEST

export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 }
      );
    }

    const input = body as Record<string, unknown>;

    if (
      !clean(input.openAlexId) &&
      !clean(input.workId) &&
      !clean(input.doi) &&
      !clean(input.title) &&
      !clean(input.query)
    ) {
      return NextResponse.json(
        {
          error:
            "Provide an OpenAlex ID, DOI or research paper title.",
        },
        { status: 400 }
      );
    }

    return await generateCitationNetwork(input);

  } catch (error) {
    console.error(
      "Citation network error:",
      error
    );

    const message =
      error instanceof Error ? error.message : "";

    const isTimeout =
      message.toLowerCase().includes("timeout") ||
      message.toLowerCase().includes("aborted");

    return NextResponse.json(
      {
        success: false,
        error: isTimeout
          ? "Citation network request timed out. Try again."
          : "Unable to generate citation network. Please try again.",
      },
      {
        status: isTimeout ? 504 : 502,
      }
    );
  }
}
