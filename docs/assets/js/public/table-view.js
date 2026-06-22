function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function getColumnCount(table) {
  return Math.max(
    Array.isArray(table?.headers) ? table.headers.length : 0,
    ...(Array.isArray(table?.rows)
      ? table.rows.map((row) => (Array.isArray(row) ? row.length : 0))
      : [0]),
  );
}

export function createQuestionTable(table, { compact = false } = {}) {
  if (!table || !Array.isArray(table.rows)) return null;

  const columnCount = getColumnCount(table);
  const block = createElement(
    "section",
    `question-table ${compact ? "question-table--compact" : ""}`.trim(),
  );

  if (typeof table.title === "string" && table.title.trim()) {
    block.append(
      createElement("p", "question-table__title", table.title.trim()),
    );
  }

  const scroll = createElement("div", "question-table__scroll");
  scroll.tabIndex = 0;
  if (typeof table.title === "string" && table.title.trim()) {
    scroll.setAttribute("aria-label", table.title.trim());
  }

  const tableElement = createElement("table", "question-table__table");
  if (Array.isArray(table.headers) && table.headers.length > 0) {
    const head = document.createElement("thead");
    const row = document.createElement("tr");
    for (let index = 0; index < columnCount; index += 1) {
      const cell = createElement("th", "", table.headers[index] ?? "");
      cell.scope = "col";
      row.append(cell);
    }
    head.append(row);
    tableElement.append(head);
  }

  const body = document.createElement("tbody");
  table.rows.forEach((sourceRow) => {
    const row = document.createElement("tr");
    for (let index = 0; index < columnCount; index += 1) {
      row.append(createElement("td", "", sourceRow[index] ?? ""));
    }
    body.append(row);
  });
  tableElement.append(body);
  scroll.append(tableElement);
  block.append(scroll);
  return block;
}

