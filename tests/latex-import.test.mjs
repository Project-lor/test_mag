import assert from "node:assert/strict";
import test from "node:test";

import { parseLatexQuestions } from "../tools/builder/js/latex-import.js";

function question(number, prompt, correct = "B", lineEnding = "") {
  return [
    `\\textbf{${number}. ${prompt}}${lineEnding}`,
    `A) Wrong answer${lineEnding}`,
    `${correct}) \\textcolor{green}{Correct answer}${lineEnding}`,
  ].join("\n");
}

test("keeps one explicit passage separate from following questions", () => {
  const source = [
    "\\passage{Christmas}",
    "Christmas is celebrated on 25 December.",
    "It is a widely observed holiday.",
    "\\endpassage",
    question(35, "On what date does Christmas take place?"),
    question(36, "Who delivers presents?"),
  ].join("\n\n");

  const result = parseLatexQuestions(source);

  assert.equal(result.passages.length, 1);
  assert.equal(result.questions.length, 2);
  assert.equal(result.passages[0].id, "christmas");
  assert.equal(result.passages[0].title, "Christmas");
  assert.equal(result.questions[0].id, "question-35");
  assert.equal(result.questions[1].id, "question-36");
  assert.match(result.passages[0].text, /25 December/u);
  assert.deepEqual(
    result.questions.map((item) => item.passageId),
    ["christmas", "christmas"],
  );
  assert.equal(
    result.questions[0].prompt,
    "On what date does Christmas take place?",
  );
  assert.equal(result.questions.some((item) => item.prompt.includes("25 December")), false);
  assert.deepEqual(result.passageUsage, [
    { id: "christmas", title: "Christmas", questionCount: 2 },
  ]);
});

test("switches passage context and supports an explicit context reset", () => {
  const source = [
    "\\passage{Christmas}",
    "Christmas reading.",
    "\\endpassage",
    question(35, "Christmas question"),
    "\\passage{Washington, D.C.}",
    "Washington reading.",
    "\\endpassage",
    question(43, "Washington question"),
    "\\endpassagecontext",
    question(51, "Independent question"),
  ].join("\n\n");

  const result = parseLatexQuestions(source);

  assert.equal(result.passages.length, 2);
  assert.deepEqual(
    result.questions.map((item) => item.passageId ?? null),
    ["christmas", "washington-d-c", null],
  );
  assert.deepEqual(
    result.passageUsage.map((item) => item.questionCount),
    [1, 1],
  );
});

test("continues to import ordinary questions without passages", () => {
  const result = parseLatexQuestions([
    question(1, "First ordinary question"),
    question(2, "Second ordinary question"),
  ].join("\n\n"));

  assert.equal(result.passages.length, 0);
  assert.equal(result.questions.length, 2);
  assert.equal(result.questions[0].passageId, undefined);
  assert.equal(result.questions[0].prompt, "First ordinary question");
  assert.equal(result.questions[0].correctOptionIds.length, 1);
});

test("imports questions and options ending with a single backslash", () => {
  const singleSlash = "\\";
  const source = [
    "\\passage{Christmas}",
    "Long reading text...",
    "\\endpassage",
    question(
      35,
      "On what date does Christmas take place?",
      "B",
      singleSlash,
    ),
  ].join("\n");

  const result = parseLatexQuestions(source);

  assert.equal(result.passages.length, 1);
  assert.equal(result.questions.length, 1);
  assert.equal(result.questions[0].prompt, "On what date does Christmas take place?");
  assert.equal(result.questions[0].options.length, 2);
  assert.deepEqual(result.questions[0].correctOptionIds, ["b"]);
  assert.equal(result.questions[0].passageId, "christmas");
});

test("imports an explicit pipe table separately from the next question", () => {
  const source = [
    "\\table{Student Scores}",
    "| Name | English | Math |",
    "| Ali | 85 | 90 |",
    "| Sara | 92 | 88 |",
    "\\endtable",
    question(1, "Who has the highest English score?"),
  ].join("\n");

  const result = parseLatexQuestions(source);
  const imported = result.questions[0];

  assert.equal(result.questions.length, 1);
  assert.equal(imported.prompt, "Who has the highest English score?");
  assert.equal(imported.prompt.includes("Student Scores"), false);
  assert.deepEqual(imported.table, {
    title: "Student Scores",
    headers: ["Name", "English", "Math"],
    rows: [
      ["Ali", "85", "90"],
      ["Sara", "92", "88"],
    ],
  });
});

test("attaches both passage context and a one-shot table to a question", () => {
  const source = [
    "\\passage{Admissions}",
    "Use the score table to answer the question.",
    "\\endpassage",
    "\\table{Scores}",
    "| Name | Score |",
    "| Ali | 85 |",
    "\\endtable",
    question(2, "What is Ali's score?"),
    question(3, "This question only uses the passage"),
  ].join("\n");

  const result = parseLatexQuestions(source);

  assert.equal(result.questions[0].passageId, "admissions");
  assert.equal(result.questions[0].table.title, "Scores");
  assert.equal(result.questions[1].passageId, "admissions");
  assert.equal(result.questions[1].table, undefined);
});

test("normalizes uneven pipe table rows with empty cells", () => {
  const source = [
    "\\table{Uneven}",
    "| A | B | C |",
    "| 1 | 2 |",
    "| 3 | 4 | 5 |",
    "\\endtable",
    question(4, "Read the table"),
  ].join("\n");

  const table = parseLatexQuestions(source).questions[0].table;
  assert.deepEqual(table.headers, ["A", "B", "C"]);
  assert.deepEqual(table.rows, [
    ["1", "2", ""],
    ["3", "4", "5"],
  ]);
});

test("imports simple tabular syntax into the same table schema", () => {
  const source = [
    "\\begin{tabular}{|c|c|}",
    "Name & Score \\\\",
    "Ali & 85 \\\\",
    "Sara & 92 \\\\",
    "\\end{tabular}",
    question(5, "Who has the highest score?"),
  ].join("\n");

  const table = parseLatexQuestions(source).questions[0].table;
  assert.deepEqual(table, {
    headers: ["Name", "Score"],
    rows: [
      ["Ali", "85"],
      ["Sara", "92"],
    ],
  });
});

test("preserves inline and block math syntax during LaTeX import", () => {
  const source = [
    String.raw`\textbf{6. Compare (a=15\cdot\sqrt{81}) and $b=25\cdot\sqrt{25}$.}`,
    String.raw`A) \textcolor{green}{(a) is larger}`,
    String.raw`B) $b$ is larger`,
  ].join("\n");

  const imported = parseLatexQuestions(source).questions[0];
  assert.equal(
    imported.prompt,
    String.raw`Compare (a=15\cdot\sqrt{81}) and $b=25\cdot\sqrt{25}$.`,
  );
  assert.equal(imported.options[0].text, "(a) is larger");
  assert.equal(imported.options[1].text, "$b$ is larger");
});
