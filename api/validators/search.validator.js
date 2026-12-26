
export function validateInput(body) {
  const {
    channels,
    keywords,
    matchMode = "any",
    maxPages = 5,
    maxResults = 100,
  } = body ?? {};

  if (!Array.isArray(channels) || !channels.length) {
    throw new Error("channels must be a non-empty array.");
  }

  if (!Array.isArray(keywords) || !keywords.length) {
    throw new Error("keywords must be a non-empty array.");
  }

  if (
    !channels.every(c => typeof c === "string" && c.trim()) ||
    !keywords.every(k => typeof k === "string" && k.trim())
  ) {
    throw new Error("All channels and keywords must be non-empty strings.");
  }

  if (!["any", "phrase", "all-words"].includes(matchMode)) {
    throw new Error("Invalid matchMode.");
  }

  if (!Number.isInteger(maxPages) || maxPages < 1) {
    throw new Error("maxPages must be a positive integer.");
  }

  if (!Number.isInteger(maxResults) || maxResults < 1) {
    throw new Error("maxResults must be a positive integer.");
  }

  return {
    channels: [...new Set(channels.map(c => c.trim()))],
    keywords: [...new Set(keywords.map(k => k.trim()))],
    matchMode,
    maxPages,
    maxResults,
  };
}
