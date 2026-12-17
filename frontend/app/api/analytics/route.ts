
import { NextResponse } from "next/server";



async function githubGet(path: string) {
  const token = process.env.GITHUB_TOKEN;

  const response = await fetch(`https://api.github.com${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    next: { revalidate: 300 },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `GitHub API error: ${response.status}`);
  }

  return response.json();
}

export async function GET() {
  const repository =
    process.env.GITHUB_REPOSITORY || "souravedas-afk/research-pilot";

  const [owner, repo] = repository.split("/");

  if (!owner || !repo || repository.split("/").length !== 2) {
    return NextResponse.json(
      { error: "Invalid GitHub repository configuration." },
      { status: 500 }
    );
  }

  const base = `/repos/${owner}/${repo}`;

  try {
    const [details, branches, commits, contributors, pullRequests] =
      await Promise.all([
        githubGet(base),
        githubGet(`${base}/branches?per_page=20`),
        githubGet(`${base}/commits?per_page=8`),
        githubGet(`${base}/contributors?per_page=10`),
        githubGet(`${base}/pulls?state=all&per_page=10`),
      ]);

    return NextResponse.json({
      repository: details,
      branches,
      commits: commits.map((item: any) => ({
        sha: item.sha,
        message: item.commit.message.split("\n")[0],
        author: item.author?.login ||
          item.commit.author?.name || "Unknown",
        date: item.commit.author?.date || "",
        url: item.html_url,
      })),
      contributors,
      pullRequests: pullRequests.map((item: any) => ({
        number: item.number,
        title: item.title,
        state: item.state,
        html_url: item.html_url,
        user: item.user?.login || "Unknown",
        merged_at: item.merged_at,
        created_at: item.created_at,
      })),
      fetchedAt: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error
          ? error.message
          : "Unable to retrieve GitHub analytics.",
      },
      { status: 502 }
    );
  }
}
