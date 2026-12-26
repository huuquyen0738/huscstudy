import type { BoardNote, Sentence } from "./types";

/** Giáo viên người học đang chọn: thầy Minh (mặc định) hoặc cô My. */
export type TeacherChoice = "thay" | "co";

export function normalizeTeacherChoice(value: unknown): TeacherChoice {
  return value === "co" ? "co" : "thay";
}

/**
 * Đổi lời xưng hô của giáo viên trong câu chữ sinh sẵn (template, ghi chú, thông báo…)
 * khi người học chọn Cô My: "thầy" → "cô", "Thầy Minh" → "Cô My".
 * Giữ nguyên tên giọng đọc "Thầy Trung Caha" và cụm "thầy cô".
 */
const TEACHER_WORD_RE = /(^|[^\p{L}])(Thầy|thầy)(\s+(?:Trung Caha|Minh))?(?=$|[^\p{L}])/gu;

export function adaptTeacherText(text: string, choice: TeacherChoice): string {
  if (choice !== "co" || !text) return text;
  return text.replace(
    TEACHER_WORD_RE,
    (
      match: string,
      prefix: string,
      word: string,
      name: string | undefined,
      offset: number,
      full: string,
    ) => {
      const lowerName = name?.trim().toLowerCase();
      if (lowerName === "trung caha") return match;
      const after = full.slice(offset + match.length);
      if (/^(?:\s|\/|–|-)*cô(?=$|[^\p{L}])/iu.test(after)) return match;
      const role = word === "Thầy" ? "Cô" : "cô";
      if (lowerName === "minh") return `${prefix}${role} My`;
      return `${prefix}${role}`;
    },
  );
}

/** Câu có trích từ tài liệu gốc thì giữ nguyên câu chữ, không đổi xưng hô. */
export function isSourceSentence(
  sentence: Pick<Sentence, "sourceText" | "grounded">,
): boolean {
  return Boolean(sentence.sourceText) || sentence.grounded === true;
}

export function adaptBoardNote(board: BoardNote, choice: TeacherChoice): BoardNote {
  if (choice !== "co") return board;
  const next: BoardNote = {
    ...board,
    title: adaptTeacherText(board.title, choice),
  };
  if (board.subtitle !== undefined) next.subtitle = adaptTeacherText(board.subtitle, choice);
  if (board.lines) next.lines = board.lines.map((line) => adaptTeacherText(line, choice));
  if (board.chips) next.chips = board.chips.map((chip) => adaptTeacherText(chip, choice));
  if (board.formula !== undefined) next.formula = adaptTeacherText(board.formula, choice);
  if (board.spokenFormula !== undefined) {
    next.spokenFormula = adaptTeacherText(board.spokenFormula, choice);
  }
  if (board.question !== undefined) next.question = adaptTeacherText(board.question, choice);
  if (board.hint !== undefined) next.hint = adaptTeacherText(board.hint, choice);
  if (board.badge !== undefined) next.badge = adaptTeacherText(board.badge, choice);
  return next;
}

export function adaptSentence(sentence: Sentence, choice: TeacherChoice): Sentence {
  if (choice !== "co" || isSourceSentence(sentence)) return sentence;
  return {
    ...sentence,
    text: adaptTeacherText(sentence.text, choice),
    board: adaptBoardNote(sentence.board, choice),
  };
}

export function adaptSentences(sentences: Sentence[], choice: TeacherChoice): Sentence[] {
  if (choice !== "co") return sentences;
  return sentences.map((sentence) => adaptSentence(sentence, choice));
}
