import fs from "node:fs/promises";
import path from "node:path";

const exportDirectory = path.resolve("exports");

function escapeCsv(value) {
  const text = String(value ?? "");

  return `"${text.replace(/"/g, '""')}"`;
}

export async function exportToCsv(results) {
  await fs.mkdir(exportDirectory, { recursive: true });

  const headers = [
    "channel",
    "messageId",
    "url",
    "text",
    "timestamp",
    "views",
    "searchedQuery",
    "matchedKeywords",
  ];

  const rows = results.map((post) => [
    post.channel,
    post.messageId,
    post.url,
    post.text,
    post.timestamp,
    post.views,
    post.searchedQuery,
    (post.matchedKeywords ?? []).join("; "),
  ]);

  const csvContent = [
    headers.map(escapeCsv).join(","),
    ...rows.map((row) => row.map(escapeCsv).join(",")),
  ].join("\r\n");

  const filename = `telegram-search-${Date.now()}.csv`;

  const filepath = path.join(exportDirectory, filename);

  await fs.writeFile(filepath, csvContent, "utf8");

  return {
    filename,
    path: filepath,
    totalRecords: results.length,
  };
}
