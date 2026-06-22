export function resolveQuestionPassage(section, question) {
  if (question?.passage && typeof question.passage === "object") {
    return question.passage;
  }

  if (!question?.passageId || !Array.isArray(section?.passages)) {
    return null;
  }

  return (
    section.passages.find((passage) => passage.id === question.passageId) ??
    null
  );
}
