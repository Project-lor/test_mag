const MATHJAX_READY_EVENT = "mathjax-ready";
const SKIPPED_TAGS = new Set([
  "CODE",
  "INPUT",
  "MJX-CONTAINER",
  "NOSCRIPT",
  "PRE",
  "SCRIPT",
  "STYLE",
  "TEXTAREA",
]);
const pendingRoots = new Set();
let readyListenerAttached = false;

function looksLikeMath(value) {
  const content = value.trim();
  return (
    /\\[A-Za-z]+/u.test(content) ||
    /[=^_<>±×÷·]/u.test(content) ||
    /^[A-Za-z]$/u.test(content) ||
    (/\d/u.test(content) && /[+*/-]/u.test(content))
  );
}

function normalizeUndelimitedSegment(value) {
  return value
    .replace(/(^|[^\\])\(([^()\n]+)\)/gu, (match, prefix, content) =>
      looksLikeMath(content) ? `${prefix}\\(${content}\\)` : match,
    )
    .replace(/(^|[^\\])\[([^\[\]\n]+)\]/gu, (match, prefix, content) =>
      looksLikeMath(content) ? `${prefix}\\[${content}\\]` : match,
    );
}

export function normalizePlainMathDelimiters(value) {
  const source = String(value ?? "");
  const dollarMath = /(\$\$[\s\S]*?\$\$|\$(?:\\.|[^$\n])+\$)/gu;
  let output = "";
  let cursor = 0;
  let match = dollarMath.exec(source);
  while (match) {
    output += normalizeUndelimitedSegment(source.slice(cursor, match.index));
    output += match[0];
    cursor = match.index + match[0].length;
    match = dollarMath.exec(source);
  }
  return output + normalizeUndelimitedSegment(source.slice(cursor));
}

function shouldSkipTextNode(node) {
  let element = node.parentElement;
  while (element) {
    if (SKIPPED_TAGS.has(element.tagName) || element.classList.contains("math-ignore")) {
      return true;
    }
    element = element.parentElement;
  }
  return false;
}

export function prepareMathText(root) {
  if (!root || typeof document === "undefined") return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  let node = walker.nextNode();
  while (node) {
    if (!shouldSkipTextNode(node)) nodes.push(node);
    node = walker.nextNode();
  }
  nodes.forEach((textNode) => {
    const normalized = normalizePlainMathDelimiters(textNode.nodeValue);
    if (normalized !== textNode.nodeValue) textNode.nodeValue = normalized;
  });
}

async function typeset(root) {
  const mathJax = globalThis.MathJax;
  if (typeof mathJax?.typesetPromise !== "function") return false;
  prepareMathText(root);
  try {
    await mathJax.typesetPromise([root]);
  } catch {
    // Raw formula text remains readable when a formula is malformed.
  }
  return true;
}

async function flushPendingRoots() {
  const roots = [...pendingRoots];
  pendingRoots.clear();
  await Promise.all(roots.filter((root) => root.isConnected).map(typeset));
}

function queueUntilReady(root) {
  pendingRoots.add(root);
  if (readyListenerAttached || typeof window === "undefined") return;
  readyListenerAttached = true;
  window.addEventListener(MATHJAX_READY_EVENT, flushPendingRoots, { once: true });
}

export async function renderMath(root) {
  if (!root) return;
  if (!(await typeset(root))) queueUntilReady(root);
}
