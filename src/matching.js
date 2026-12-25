function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function matchKeywords(text, keywords, mode = "phrase") {
  const body = normalizeText(text);

  const terms = (
    Array.isArray(keywords) ? keywords : [keywords]
  )
    .filter(
      (item) => typeof item === "string" && item.trim()
    )
    .map(normalizeText);
    if (!terms.length) {
      return {
        matched: true,
      matches: []
    };
  }

  const matches = terms.filter((term) => {
    if (mode === "all-words") {
      return term
      .split(/\s+/)
        .every((word) => body.includes(word));
      }

    if (mode === "any") {
      return term
        .split(/\s+/)
        .some((word) => body.includes(word));
    }
    
    // Exact phrase with token boundaries.
    const escaped = term.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );
    
    const regex = new RegExp(
      `(^|[^\\p{L}\\p{N}_])${escaped}(?=$|[^\\p{L}\\p{N}_])`,
      "iu"
    );
    return regex.test(body);
    
  });
  // console.log(text,matches)

  return {
    matched: matches.length > 0,
    matches
  };
}