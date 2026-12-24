export type FileType = "pdf" | "docx" | "txt" | "pptx";
export type DocStatus = "processing" | "ready" | "error";
export type Language = "vi" | "en";
export type Level = "easy" | "normal" | "deep";
export type ProgressStatus = "not_started" | "in_progress" | "completed";
export type LearnerType = "pupil" | "student";

export interface Usage {
  date: string;
  docsProcessed: number;
}

/** Hồ sơ người học — tạo từ khảo sát ngắn, không cần tài khoản/mật khẩu. */
export interface User {
  id: string;
  name: string;
  learnerType: LearnerType;
  /** "Lớp 10" với học sinh, "Năm 2" với sinh viên. */
  grade: string;
  /** Ngành học (với sinh viên); rỗng với học sinh. */
  major: string;
  createdAt: string;
  updatedAt: string;
  usage: Usage;
  dailyGoal: number;
}

export interface DocumentRecord {
  id: string;
  userId: string;
  title: string;
  fileName: string;
  fileType: FileType;
  fileSize: number;
  filePath: string;
  pageCount: number;
  status: DocStatus;
  progress: number;
  processingStep: number;
  processingLabel: string;
  errorCode?: string | null;
  errorMessage?: string | null;
  language: Language;
  /** Tài liệu mẫu được tặng kèm khi tạo hồ sơ mới. */
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
  processingStartedAt?: string;
  /** Phân tích nội dung bằng AI (hoặc trích xuất dự phòng), lưu lại để xem nhanh. */
  analysis?: DocumentAnalysisDTO | null;
}

export interface Chunk {
  id: string;
  documentId: string;
  page: number;
  text: string;
}

export type Phase =
  | "hook"
  | "intro"
  | "explain"
  | "example"
  | "question"
  | "summary"
  | "bridge";

export type BoardKind =
  | "hook"
  | "agenda"
  | "point"
  | "example"
  | "question"
  | "summary"
  | "bridge"
  | "formula";

export interface BoardNote {
  kind: BoardKind;
  title: string;
  subtitle?: string;
  lines?: string[];
  chips?: string[];
  formula?: string;
  spokenFormula?: string;
  question?: string;
  hint?: string;
  highlightIndex?: number;
  badge?: string;
}

export interface Sentence {
  id: string;
  text: string;
  page: number;
  phase: Phase;
  /** 1 = cốt lõi (mọi mức), 2 = bình thường, 3 = chỉ mức sâu */
  difficulty: 1 | 2 | 3;
  board: BoardNote;
  sourceText?: string;
  grounded?: boolean;
}

export interface LessonVerification {
  score: number;
  checked: number;
  total: number;
}

export interface Lesson {
  id: string;
  documentId: string;
  order: number;
  title: string;
  summary: string[];
  keyPoints: string[];
  pages: number[];
  sourceExcerpt: string;
  sentences: Sentence[];
  estimatedMinutes: number;
  verification?: LessonVerification;
  createdAt: string;
  updatedAt: string;
}

export interface Question {
  id: string;
  lessonId: string;
  order: number;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
  page: number;
  skill?: string;
}

/** Câu hỏi đã ẩn đáp án để gửi xuống trình duyệt trước khi nộp bài. */
export interface PublicQuestion {
  id: string;
  order: number;
  question: string;
  options: string[];
}

export interface Progress {
  id: string;
  userId: string;
  documentId: string;
  lessonId: string;
  status: ProgressStatus;
  lectureCompleted: boolean;
  lastSentenceIndex: number;
  quizScore: number | null;
  bestScore: number | null;
  quizTotal: number;
  studySeconds: number;
  updatedAt: string;
  completedAt?: string | null;
}

export interface Attempt {
  id: string;
  userId: string;
  lessonId: string;
  questionId: string;
  roundId: string;
  selectedIndex: number;
  correct: boolean;
  isReview?: boolean;
  createdAt: string;
}

export interface Review {
  id: string;
  userId: string;
  questionId: string;
  lessonId: string;
  interval: 1 | 3 | 7;
  nextReviewAt: string;
  correctStreak: number;
  createdAt: string;
  updatedAt: string;
}

export interface Note {
  id: string;
  userId: string;
  lessonId: string;
  sentenceId: string;
  text: string;
  createdAt: string;
  updatedAt: string;
}

export interface Report {
  id: string;
  userId: string;
  documentId: string;
  lessonId: string;
  sentenceId: string;
  sentenceText: string;
  reason: string;
  detail: string;
  status: "open" | "resolved";
  createdAt: string;
}

export interface Database {
  users: User[];
  documents: DocumentRecord[];
  chunks: Chunk[];
  lessons: Lesson[];
  questions: Question[];
  progress: Progress[];
  attempts: Attempt[];
  reviews: Review[];
  notes: Note[];
  reports: Report[];
}

/* ────────────────────────── DTO cho giao diện ────────────────────────── */

export interface UserPublic {
  id: string;
  name: string;
  learnerType: LearnerType;
  grade: string;
  major: string;
  createdAt: string;
  dailyGoal: number;
  usage: Usage;
}

export interface LessonSummaryDTO {
  id: string;
  documentId: string;
  order: number;
  title: string;
  summary: string[];
  keyPoints: string[];
  pages: number[];
  estimatedMinutes: number;
  sentenceCount: number;
  verification?: LessonVerification;
  progress: {
    status: ProgressStatus;
    lectureCompleted: boolean;
    lastSentenceIndex: number;
    quizScore: number | null;
    bestScore: number | null;
    quizTotal: number;
    updatedAt: string | null;
  };
  questionCount: number;
}

export interface DocumentSummaryDTO {
  id: string;
  title: string;
  fileName: string;
  fileType: FileType;
  fileSize: number;
  pageCount: number;
  status: DocStatus;
  progress: number;
  processingStep: number;
  processingLabel: string;
  errorCode?: string | null;
  errorMessage?: string | null;
  language: Language;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
  lessonCount: number;
  completedCount: number;
  totalMinutes: number;
  nextLessonId: string | null;
  nextLessonTitle: string | null;
  coverIndex: number;
}

export interface DocumentDetailDTO {
  document: DocumentSummaryDTO;
  lessons: LessonSummaryDTO[];
  stats: {
    lessonCount: number;
    completedCount: number;
    totalMinutes: number;
    progressPercent: number;
    chunkCount: number;
  };
  /** Ý chính nhanh rút từ nội dung gốc của tệp (chỉ có khi tài liệu đã soạn xong). */
  brief: DocumentBriefDTO;
  /** Phân tích nội dung (AI hoặc trích xuất cục bộ) của tài liệu, nếu đã tạo. */
  analysis: DocumentAnalysisDTO | null;
}

/** Một ý trong phần phân tích nội dung tài liệu. */
export interface AnalysisPoint {
  text: string;
  page?: number | null;
}

/** Một mục/chủ đề chính AI nhìn thấy trong bố cục tài liệu. */
export interface AnalysisSection {
  title: string;
  detail: string;
}

/** Một thuật ngữ quan trọng kèm lời giải thích ngắn và trang nguồn. */
export interface AnalysisTerm {
  term: string;
  explanation: string;
  page?: number | null;
}

/** Kết quả "AI phân tích nội dung" của một tài liệu (lưu trong DB, xem lại không cần gọi lại AI). */
export interface DocumentAnalysisDTO {
  overview: string;
  mainPoints: AnalysisPoint[];
  sections: AnalysisSection[];
  terms: AnalysisTerm[];
  tips: string[];
  generatedBy: "ai" | "local";
  model?: string;
  createdAt: string;
}

export interface LessonDetailDTO {
  id: string;
  documentId: string;
  documentTitle: string;
  order: number;
  totalLessons: number;
  title: string;
  keyPoints: string[];
  summary: string[];
  pages: number[];
  language: Language;
  level: Level;
  sentenceCount: number;
  estimatedMinutes: number;
  verification?: LessonVerification;
  sentences: Sentence[];
  progress: {
    status: ProgressStatus;
    lectureCompleted: boolean;
    lastSentenceIndex: number;
    quizScore: number | null;
    bestScore: number | null;
    quizTotal: number;
  };
  prevLesson: { id: string; title: string } | null;
  nextLesson: { id: string; title: string } | null;
  questionCount: number;
  disclaimer: string;
}

export interface QuizPayload {
  lesson: {
    id: string;
    title: string;
    documentId: string;
    documentTitle: string;
    order: number;
    totalLessons: number;
    keyPoints: string[];
    pages: number[];
    prevLesson: { id: string; title: string } | null;
    nextLesson: { id: string; title: string } | null;
    progress: {
      status: ProgressStatus;
      lectureCompleted: boolean;
      bestScore: number | null;
      quizScore: number | null;
      quizTotal: number;
    };
  };
  questions: PublicQuestion[];
}

export interface QuizAttemptResult {
  correct: boolean;
  correctIndex: number;
  explanation: string;
  page: number;
  selectedIndex: number;
  roundScore?: {
    correct: number;
    total: number;
    completed: boolean;
  };
  scheduledReview?: boolean;
  /** Dùng khi trả lời câu ôn tập: đã thuộc (không còn lịch) hay chưa. */
  mastered?: boolean;
  nextInterval?: 1 | 3 | 7 | null;
}

export interface NoteDTO {
  id: string;
  lessonId: string;
  sentenceId: string;
  text: string;
  createdAt: string;
  updatedAt: string;
  sentenceText: string;
  lessonTitle: string;
  documentId: string;
}

export interface TodayReviewDTO {
  id: string;
  interval: 1 | 3 | 7;
  dueAt: string;
  question: PublicQuestion;
  lessonTitle: string;
  documentTitle: string;
}

export interface TodayReviewsDTO {
  reviews: TodayReviewDTO[];
  totalDue: number;
  schedule: { interval: 1 | 3 | 7 | 0; count: number }[];
}

export interface AskResponse {
  answer: string;
  pages: number[];
  grounded: boolean;
  source?: "local" | "ai";
  /** Thầy trả lời rằng không tìm thấy thông tin trong tài liệu (khác với câu trả lời có căn cứ). */
  refused?: boolean;
}

/** Một ý chính được rút gọn từ tài liệu gốc, luôn kèm số trang nguồn. */
export interface BriefPoint {
  text: string;
  page: number;
}

/** Bản rút gọn "Ý chính nhanh" của cả tài liệu. */
export interface DocumentBriefDTO {
  points: BriefPoint[];
  stats: {
    /** Tổng số chữ trong tài liệu gốc. */
    sourceWords: number;
    /** Số câu đủ điều kiện được đem ra chọn lọc. */
    sourceSentences: number;
    /** Tổng số chữ của các ý chính sau khi rút gọn. */
    summaryWords: number;
    /** Tỉ lệ chữ đã lược bỏ so với tài liệu gốc (0–99). */
    reductionPercent: number;
  };
}

export interface ApiError {
  error: string;
  code?: string;
  message?: string;
}
