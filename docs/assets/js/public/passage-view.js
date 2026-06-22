function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

export function createPassageBlock(passage, { compact = false } = {}) {
  if (!passage || typeof passage.text !== "string") {
    return null;
  }

  const block = createElement(
    "section",
    `reading-passage ${compact ? "reading-passage--compact" : ""}`.trim(),
  );

  if (typeof passage.title === "string" && passage.title.trim()) {
    block.append(
      createElement("p", "reading-passage__title", passage.title.trim()),
    );
  }

  const content = createElement("div", "reading-passage__content");
  const paragraphs = passage.text
    .replace(/\r\n?/gu, "\n")
    .split(/\n\s*\n/gu)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  (paragraphs.length > 0 ? paragraphs : [passage.text]).forEach((paragraph) => {
    content.append(createElement("p", "", paragraph));
  });

  block.append(content);
  return block;
}
