import { buildCourseFromPages } from "./generator";
import { estimateMinutesForSentences } from "./speech";
import type {
  BoardNote,
  Database,
  DocumentRecord,
  Language,
  Lesson,
  Phase,
  Question,
  Sentence,
} from "./types";
import { uid } from "./utils";

/* ──────────────────────────── Helpers dựng dữ liệu ──────────────────────────── */

const point = (
  title: string,
  lines: string[],
  chips: string[] = [],
  opts: Partial<BoardNote> = {},
): BoardNote => ({ kind: "point", title, lines, chips, badge: "Từ tài liệu", ...opts });

const hook = (title: string, lines: string[] = []): BoardNote => ({
  kind: "hook",
  title,
  subtitle: "Câu hỏi mở đầu",
  lines,
  badge: "Câu hỏi mở đầu",
});

const agenda = (lines: string[]): BoardNote => ({
  kind: "agenda",
  title: "Hôm nay em học gì?",
  subtitle: "Mục tiêu của bài",
  lines,
  badge: "Giới thiệu",
});

const example = (lines: string[], badge = "Thầy tự thêm", title = "Ví dụ minh họa"): BoardNote => ({
  kind: "example",
  title,
  lines,
  badge,
});

const question = (q: string, hint: string, badge = "Dừng lại & suy nghĩ"): BoardNote => ({
  kind: "question",
  title: "Dừng lại & suy nghĩ",
  question: q,
  hint,
  badge,
});

const summary = (lines: string[], highlightIndex?: number): BoardNote => ({
  kind: "summary",
  title: "3 ý cần nhớ",
  subtitle: "Tổng kết bài",
  lines,
  highlightIndex,
  badge: "Tóm tắt",
});

const bridge = (title: string, lines: string[], badge = "Bài tiếp theo"): BoardNote => ({
  kind: "bridge",
  title,
  lines,
  badge,
});

interface SeedSentence {
  t: string;
  p: number;
  ph: Phase;
  d: 1 | 2 | 3;
  b: BoardNote;
  src?: string;
}

function buildSentences(lessonId: string, defs: SeedSentence[]): Sentence[] {
  return defs.map((x, i) => ({
    id: `${lessonId}_s${i + 1}`,
    text: x.t,
    page: x.p,
    phase: x.ph,
    difficulty: x.d,
    board: x.b,
    sourceText: x.src,
    grounded: x.src ? true : undefined,
  }));
}

function makeLesson(args: {
  id: string;
  docId: string;
  order: number;
  title: string;
  keyPoints: string[];
  pages: number[];
  sourceExcerpt: string;
  sentences: Sentence[];
  createdAt: string;
  updatedAt?: string;
}): Lesson {
  const normal = args.sentences.filter((s) => s.difficulty <= 2);
  const checked = args.sentences.filter((s) => s.sourceText).length;
  return {
    id: args.id,
    documentId: args.docId,
    order: args.order,
    title: args.title,
    summary: args.keyPoints,
    keyPoints: args.keyPoints,
    pages: args.pages,
    sourceExcerpt: args.sourceExcerpt,
    sentences: args.sentences,
    estimatedMinutes: estimateMinutesForSentences(normal),
    verification: { score: 1, checked, total: checked },
    createdAt: args.createdAt,
    updatedAt: args.updatedAt ?? args.createdAt,
  };
}

function q(
  lessonId: string,
  order: number,
  questionText: string,
  options: string[],
  answer: number,
  explanation: string,
  page: number,
): Question {
  return {
    id: `${lessonId}_q${order}`,
    lessonId,
    order,
    question: questionText,
    options,
    answer,
    explanation,
    page,
    skill: "comprehension",
  };
}

/* ──────────────────────────── Nội dung bài giảng mẫu ──────────────────────────── */

const CELL_KEY_POINTS_1 = [
  "Tế bào là đơn vị cấu trúc và chức năng cơ bản của mọi sinh vật.",
  "Học thuyết tế bào: mọi sinh vật được cấu tạo từ tế bào, và tế bào chỉ sinh ra từ tế bào có trước.",
  "Dựa vào số lượng tế bào, sinh vật được chia thành đơn bào và đa bào.",
];

const CELL_KEY_POINTS_2 = [
  "Tế bào nhân sơ nhỏ (1–5 μm), chưa có màng nhân; vật chất di truyền là ADN dạng vòng ở vùng nhân.",
  "Tế bào nhân thực lớn hơn (10–100 μm), có màng nhân và nhiều bào quan có màng.",
  "Kích thước nhỏ giúp tế bào nhân sơ có tỉ lệ diện tích bề mặt trên thể tích lớn, trao đổi chất nhanh.",
];

const CELL_KEY_POINTS_3 = [
  "Màng sinh chất là lớp kép phospholipid có tính thấm chọn lọc.",
  "Vận chuyển thụ động đi theo chiều giảm gradient nồng độ và không tiêu tốn ATP.",
  "Vận chuyển chủ động đi ngược gradient nồng độ, cần ATP và protein vận chuyển.",
];

function buildCellLessons(createdAt: string): { lessons: Lesson[]; questions: Question[] } {
  /* ───────── Bài 1: Khái quát về tế bào ───────── */
  const l1 = "les_cell_1";
  const b1Hook1 = hook("Vì sao chúng ta là “sinh vật sống”?");
  const b1Hook2 = hook("Vì sao chúng ta là “sinh vật sống”?", [
    "Tế bào — đơn vị nhỏ nhất cấu tạo nên sự sống",
  ]);
  const b1Agenda = agenda(CELL_KEY_POINTS_1);
  const b1P1 = point(
    "Ý 1 / 3",
    ["Tế bào = đơn vị cấu trúc và chức năng cơ bản của mọi sinh vật."],
    ["tế bào", "cấu trúc", "chức năng"],
    { subtitle: "Tế bào là gì?" },
  );
  const b1P1b = point(
    "Ý 1 / 3",
    ["Mọi cơ thể sống đều được xây dựng từ một hoặc rất nhiều tế bào."],
    ["tế bào"],
    { subtitle: "Tế bào là gì?" },
  );
  const b1Ex1 = example(["Cơ thể = tòa nhà", "Tế bào = những viên gạch"]);
  const b1Ex2 = example(["Muốn hiểu sự sống → trước hết phải hiểu tế bào"]);
  const b1P2 = point(
    "Ý 2 / 3",
    ["Ra đời từ thế kỉ 17 – 19", "Hooke, Leeuwenhoek, Schleiden, Schwann, Virchow"],
    ["học thuyết tế bào", "Robert Hooke", "Rudolf Virchow"],
    { subtitle: "Học thuyết tế bào" },
  );
  const b1P2b = point(
    "Ý 2 / 3",
    ["Hooke: quan sát tế bào bần", "Leeuwenhoek: quan sát vi sinh vật đơn bào"],
    ["Robert Hooke", "Antonie van Leeuwenhoek"],
    { subtitle: "Học thuyết tế bào" },
  );
  const b1P2c = point(
    "Ý 2 / 3",
    [
      "Mọi sinh vật được cấu tạo từ tế bào",
      "Tế bào là đơn vị cấu trúc và chức năng",
      "Tế bào chỉ sinh ra từ tế bào có trước",
    ],
    ["học thuyết tế bào", "Rudolf Virchow"],
    { subtitle: "Nội dung cốt lõi" },
  );
  const b1P2d = point(
    "Ý 2 / 3",
    ["Virchow: tế bào chỉ sinh ra từ tế bào có trước", "Bác bỏ quan niệm tự sinh"],
    ["Rudolf Virchow", "sự sống"],
    { subtitle: "Đóng góp của Virchow" },
  );
  const b1Deep = point(
    "Đào sâu từ tài liệu",
    ["Mọi sinh vật → chung một đơn vị tổ chức: tế bào"],
    ["sự thống nhất của thế giới sống"],
    { subtitle: "Sự thống nhất của thế giới sống", badge: "Đào sâu" },
  );
  const b1P3 = point(
    "Ý 3 / 3",
    ["Đơn bào: chỉ một tế bào", "Đa bào: nhiều tế bào"],
    ["sinh vật đơn bào", "sinh vật đa bào"],
    { subtitle: "Đơn bào và đa bào" },
  );
  const b1P3b = point(
    "Ý 3 / 3",
    ["Đơn bào: vi khuẩn, tảo lam, nguyên sinh vật", "Mọi hoạt động sống diễn ra trong một tế bào"],
    ["vi khuẩn", "tảo lam", "nguyên sinh vật"],
    { subtitle: "Sinh vật đơn bào" },
  );
  const b1P3c = point(
    "Ý 3 / 3",
    ["Đa bào: thực vật, động vật, con người", "Tế bào phân hóa → chức năng chuyên biệt"],
    ["sinh vật đa bào", "phân hóa", "chức năng chuyên biệt"],
    { subtitle: "Sinh vật đa bào" },
  );
  const b1Ex3 = example(
    ["Tế bào cơ → co rút, vận động", "Tế bào thần kinh → dẫn truyền xung điện"],
    "Từ tài liệu",
    "Ví dụ trong tài liệu",
  );
  const q1Text =
    "Nếu một sinh vật chỉ có một tế bào, thì trao đổi chất, sinh trưởng và sinh sản diễn ra ở đâu?";
  const q1Hint =
    "Tất cả đều diễn ra trong chính tế bào đó. Ở sinh vật đơn bào, một tế bào vừa là cơ thể, vừa đảm nhận mọi chức năng sống.";
  const b1Q = question(q1Text, q1Hint);
  const b1Qh = question(q1Text, q1Hint, "Gợi ý");
  const b1S0 = summary(CELL_KEY_POINTS_1);
  const b1Bridge1 = bridge("Bài tiếp theo", ["Cấu trúc tế bào nhân sơ và tế bào nhân thực"]);

  const s1 = buildSentences(l1, [
    {
      t: "Các em có bao giờ tự hỏi vì sao một vi khuẩn bé xíu và một cây cổ thụ khổng lồ đều được gọi là sinh vật sống không?",
      p: 1,
      ph: "hook",
      d: 1,
      b: b1Hook1,
    },
    {
      t: "Câu trả lời nằm ở đơn vị nhỏ nhất cấu tạo nên chúng: tế bào. Hôm nay thầy và các em sẽ cùng khám phá đơn vị kì diệu ấy.",
      p: 1,
      ph: "hook",
      d: 1,
      b: b1Hook2,
    },
    {
      t: "Trong bài đầu tiên này, chúng ta sẽ tìm hiểu tế bào là gì, học thuyết tế bào ra đời như thế nào, và phân biệt sinh vật đơn bào với sinh vật đa bào.",
      p: 1,
      ph: "intro",
      d: 1,
      b: b1Agenda,
    },
    {
      t: "Học xong bài này, các em sẽ giải thích được vì sao mọi sinh vật đều được cấu tạo từ tế bào, và nhận ra điểm khác nhau giữa cơ thể chỉ có một tế bào với cơ thể có nhiều tế bào.",
      p: 1,
      ph: "intro",
      d: 1,
      b: b1Agenda,
    },
    {
      t: "Ý thứ nhất: Tế bào là đơn vị cấu trúc và chức năng cơ bản của mọi sinh vật.",
      p: 1,
      ph: "explain",
      d: 1,
      b: b1P1,
      src: "Tế bào là đơn vị cấu trúc và chức năng cơ bản của mọi sinh vật.",
    },
    {
      t: "Nói cách khác, mọi cơ thể sống, dù chỉ là một vi khuẩn bé xíu hay một cây xanh to lớn, đều được xây dựng từ một hoặc rất nhiều tế bào.",
      p: 1,
      ph: "explain",
      d: 2,
      b: b1P1b,
    },
    {
      t: "Ví dụ minh họa thầy tự thêm, không nằm trong tài liệu gốc: hãy hình dung cơ thể chúng ta như một tòa nhà, còn tế bào là những viên gạch được xếp thành từng bức tường.",
      p: 1,
      ph: "example",
      d: 1,
      b: b1Ex1,
    },
    {
      t: "Ví dụ này chỉ giúp các em dễ hình dung thôi; điều quan trọng vẫn là: muốn hiểu sự sống, trước hết phải hiểu tế bào.",
      p: 1,
      ph: "example",
      d: 2,
      b: b1Ex2,
    },
    {
      t: "Ý thứ hai: Học thuyết tế bào được xây dựng từ thế kỉ 17 đến thế kỉ 19, với đóng góp của Robert Hooke, Antonie van Leeuwenhoek, Matthias Schleiden, Theodor Schwann và Rudolf Virchow.",
      p: 1,
      ph: "explain",
      d: 1,
      b: b1P2,
      src: "Học thuyết tế bào được xây dựng từ thế kỉ 17 đến thế kỉ 19, với đóng góp của Robert Hooke, Antonie van Leeuwenhoek, Matthias Schleiden, Theodor Schwann và Rudolf Virchow.",
    },
    {
      t: "Trong đó, Robert Hooke là người đầu tiên quan sát thấy tế bào bần khi nhìn qua kính hiển vi tự chế, còn Antonie van Leeuwenhoek là người đầu tiên quan sát vi sinh vật đơn bào.",
      p: 1,
      ph: "explain",
      d: 2,
      b: b1P2b,
      src: "Robert Hooke là người đầu tiên quan sát thấy tế bào bần khi nhìn qua kính hiển vi tự chế, còn Antonie van Leeuwenhoek là người đầu tiên quan sát vi sinh vật đơn bào.",
    },
    {
      t: "Nội dung cốt lõi của học thuyết tế bào gồm ba ý: mọi sinh vật được cấu tạo từ tế bào; tế bào là đơn vị cấu trúc và chức năng của sự sống; và tế bào chỉ được sinh ra từ tế bào có trước.",
      p: 1,
      ph: "explain",
      d: 1,
      b: b1P2c,
      src: "Học thuyết tế bào gồm ba nội dung cốt lõi: mọi sinh vật được cấu tạo từ tế bào; tế bào là đơn vị cấu trúc và chức năng của sự sống; tế bào chỉ được sinh ra từ tế bào có trước.",
    },
    {
      t: "Câu “tế bào chỉ sinh ra từ tế bào có trước” là đóng góp quan trọng của Rudolf Virchow, giúp bác bỏ quan niệm cho rằng sự sống có thể tự sinh ra từ vật chất không sống.",
      p: 1,
      ph: "explain",
      d: 2,
      b: b1P2d,
      src: "Rudolf Virchow khẳng định tế bào chỉ được sinh ra từ tế bào có trước, giúp bác bỏ quan niệm sự sống có thể tự sinh ra từ vật chất không sống.",
    },
    {
      t: "Đào sâu thêm: Chính ba ý này cho thấy sự thống nhất của thế giới sống. Dù khác nhau về hình dạng và kích thước, mọi sinh vật đều có chung một đơn vị tổ chức là tế bào.",
      p: 1,
      ph: "explain",
      d: 3,
      b: b1Deep,
      src: "Học thuyết tế bào cho thấy sự thống nhất của thế giới sống: dù khác nhau về hình dạng và kích thước, mọi sinh vật đều có chung một đơn vị tổ chức là tế bào.",
    },
    {
      t: "Ý thứ ba: Dựa vào số lượng tế bào, sinh vật được chia thành hai nhóm là sinh vật đơn bào và sinh vật đa bào.",
      p: 2,
      ph: "explain",
      d: 1,
      b: b1P3,
      src: "Dựa vào số lượng tế bào, sinh vật được chia thành hai nhóm: sinh vật đơn bào và sinh vật đa bào.",
    },
    {
      t: "Sinh vật đơn bào chỉ gồm một tế bào, như vi khuẩn, tảo lam và một số nguyên sinh vật; mọi hoạt động sống như trao đổi chất, sinh trưởng và sinh sản đều diễn ra trong tế bào đó.",
      p: 2,
      ph: "explain",
      d: 1,
      b: b1P3b,
      src: "Sinh vật đơn bào chỉ gồm một tế bào, như vi khuẩn, tảo lam và một số nguyên sinh vật. Mọi hoạt động sống như trao đổi chất, sinh trưởng và sinh sản đều diễn ra trong tế bào đó.",
    },
    {
      t: "Sinh vật đa bào gồm nhiều tế bào, như thực vật, động vật và con người. Các tế bào trong cơ thể đa bào phân hóa thành nhiều loại khác nhau để đảm nhận những chức năng chuyên biệt.",
      p: 2,
      ph: "explain",
      d: 2,
      b: b1P3c,
      src: "Sinh vật đa bào gồm nhiều tế bào, như thực vật, động vật và con người. Các tế bào phân hóa thành nhiều loại khác nhau để đảm nhận chức năng chuyên biệt.",
    },
    {
      t: "Ví dụ trong tài liệu: ở người, tế bào cơ co rút giúp cơ thể vận động, còn tế bào thần kinh dẫn truyền xung điện để điều khiển hoạt động của các cơ quan.",
      p: 2,
      ph: "example",
      d: 2,
      b: b1Ex3,
      src: "Ở người, tế bào cơ co rút giúp cơ thể vận động, còn tế bào thần kinh dẫn truyền xung điện để điều khiển hoạt động của các cơ quan.",
    },
    {
      t: "Dừng lại một chút và suy nghĩ: Nếu một sinh vật chỉ có một tế bào, thì những hoạt động như trao đổi chất, sinh trưởng và sinh sản diễn ra ở đâu?",
      p: 2,
      ph: "question",
      d: 1,
      b: b1Q,
    },
    {
      t: "Gợi ý của thầy: Tất cả đều diễn ra trong chính tế bào đó. Ở sinh vật đơn bào, một tế bào vừa là cơ thể, vừa đảm nhận mọi chức năng sống.",
      p: 2,
      ph: "question",
      d: 2,
      b: b1Qh,
    },
    {
      t: "Tóm lại, hôm nay các em hãy nhớ ba ý chính sau đây.",
      p: 2,
      ph: "summary",
      d: 1,
      b: b1S0,
    },
    {
      t: "Ý thứ nhất: Tế bào là đơn vị cấu trúc và chức năng cơ bản của mọi sinh vật.",
      p: 1,
      ph: "summary",
      d: 1,
      b: summary(CELL_KEY_POINTS_1, 0),
    },
    {
      t: "Ý thứ hai: Học thuyết tế bào khẳng định mọi sinh vật được cấu tạo từ tế bào, và tế bào chỉ được sinh ra từ tế bào có trước.",
      p: 1,
      ph: "summary",
      d: 1,
      b: summary(CELL_KEY_POINTS_1, 1),
    },
    {
      t: "Ý thứ ba: Dựa vào số lượng tế bào, sinh vật được chia thành sinh vật đơn bào và sinh vật đa bào.",
      p: 2,
      ph: "summary",
      d: 1,
      b: summary(CELL_KEY_POINTS_1, 2),
    },
    {
      t: "Ở bài tiếp theo, chúng ta sẽ cùng mở cánh cửa bước vào bên trong tế bào để xem nó được cấu tạo từ những bộ phận nào.",
      p: 2,
      ph: "bridge",
      d: 1,
      b: b1Bridge1,
    },
    {
      t: "Trước khi đi tiếp, các em hãy làm ba câu kiểm tra nhỏ để chắc rằng bài này đã thật sự nằm trong đầu mình nhé.",
      p: 2,
      ph: "bridge",
      d: 1,
      b: b1Bridge1,
    },
  ]);

  const lesson1 = makeLesson({
    id: l1,
    docId: "doc_cell",
    order: 1,
    title: "Khái quát về tế bào",
    keyPoints: CELL_KEY_POINTS_1,
    pages: [1, 2],
    sourceExcerpt:
      "Tế bào là đơn vị cấu trúc và chức năng cơ bản của mọi sinh vật. Học thuyết tế bào được xây dựng từ thế kỉ 17 đến thế kỉ 19… Sinh vật đơn bào chỉ gồm một tế bào… Sinh vật đa bào gồm nhiều tế bào…",
    sentences: s1,
    createdAt,
    updatedAt: createdAt,
  });

  /* ───────── Bài 2: Cấu trúc tế bào nhân sơ và tế bào nhân thực ───────── */
  const l2 = "les_cell_2";
  const b2Hook = hook("Vì sao vi khuẩn khác tế bào của chúng ta?", [
    "Bí mật nằm ở cách tổ chức bên trong tế bào",
  ]);
  const b2Agenda = agenda(CELL_KEY_POINTS_2);
  const b2P1 = point(
    "Ý 1 / 3",
    ["Nhỏ: 1 – 5 μm", "Chưa có màng nhân bao bọc"],
    ["tế bào nhân sơ", "micromet", "màng nhân"],
    { subtitle: "Tế bào nhân sơ" },
  );
  const b2P1b = point(
    "Ý 1 / 3",
    ["Vùng nhân: ADN dạng vòng", "Không kết hợp với protein histon"],
    ["vùng nhân", "ADN dạng vòng", "protein histon"],
    { subtitle: "Vật chất di truyền" },
  );
  const b2P1c = point(
    "Ý 1 / 3",
    ["Màng sinh chất", "Thành peptidoglycan", "Vỏ nhầy & lông roi (ở một số vi khuẩn)"],
    ["thành tế bào", "peptidoglycan", "vỏ nhầy", "lông roi"],
    { subtitle: "Các lớp bao bên ngoài" },
  );
  const b2P1d = point(
    "Ý 1 / 3",
    ["Không có bào quan có màng", "Ribosome: tổng hợp protein"],
    ["ribosome", "tế bào chất", "protein"],
    { subtitle: "Bên trong tế bào chất" },
  );
  const b2Ex1 = example(["Căn phòng nhỏ, đồ đạc xếp chung"]);
  const b2Ex2 = example(["Ngôi nhà nhiều phòng riêng", "Mỗi phòng = một chức năng"]);
  const b2P2 = point(
    "Ý 2 / 3",
    ["Lớn hơn: 10 – 100 μm", "Có màng nhân bao bọc"],
    ["tế bào nhân thực", "màng nhân", "micromet"],
    { subtitle: "Tế bào nhân thực" },
  );
  const b2P2b = point(
    "Ý 2 / 3",
    ["Nhiễm sắc thể = ADN + protein histon", "Màng nhân tách biệt vật chất di truyền"],
    ["nhiễm sắc thể", "ADN", "protein histon"],
    { subtitle: "Bên trong nhân" },
  );
  const b2P2c = point(
    "Ý 2 / 3",
    ["Hệ thống nội màng", "Ti thể, lục lạp, lưới nội chất, bộ máy Golgi, lysosome"],
    ["hệ thống nội màng", "ti thể", "lục lạp", "bộ máy Golgi", "lysosome"],
    { subtitle: "Hệ thống bào quan có màng" },
  );
  const b2P2d = point(
    "Ý 2 / 3",
    ["Mỗi bào quan = một chức năng riêng", "Phân công → hoạt động hiệu quả, chuyên hóa cao"],
    ["bào quan", "chuyên hóa"],
    { subtitle: "Sự phân công trong tế bào" },
  );
  const b2P3 = point(
    "Ý 3 / 3",
    ["Nhân sơ: không màng nhân, không bào quan có màng", "Nhân thực: có màng nhân, có bào quan có màng"],
    ["màng nhân", "bào quan có màng"],
    { subtitle: "So sánh hai dạng tế bào" },
  );
  const b2P3b = point(
    "Ý 3 / 3",
    ["Nhỏ → tỉ lệ S/V lớn", "Trao đổi chất với môi trường nhanh"],
    ["tỉ lệ diện tích bề mặt trên thể tích", "trao đổi chất"],
    { subtitle: "Vì sao tế bào nhân sơ trao đổi chất nhanh?" },
  );
  const b2Deep = point(
    "Đào sâu từ tài liệu",
    ["Màng nhân + bào quan có màng", "→ Phân chia công việc, phát triển phức tạp hơn"],
    ["tiến hóa", "màng nhân"],
    { subtitle: "Một bước tiến hóa quan trọng", badge: "Đào sâu" },
  );
  const q2Text =
    "Nếu một tế bào không có màng nhân và cũng không có ti thể, em sẽ xếp nó vào nhóm nào, và vì sao?";
  const q2Hint =
    "Đó là tế bào nhân sơ, vì tế bào nhân sơ chưa có màng nhân bao bọc vật chất di truyền và không có các bào quan có màng như ti thể.";
  const b2Bridge = bridge("Bài tiếp theo", ["Vận chuyển các chất qua màng sinh chất"]);

  const s2 = buildSentences(l2, [
    {
      t: "Điều gì khiến một vi khuẩn bé xíu lại khác biệt rõ rệt với tế bào trong cơ thể chúng ta? Bí mật nằm ở cách tổ chức bên trong tế bào.",
      p: 3,
      ph: "hook",
      d: 1,
      b: b2Hook,
    },
    {
      t: "Chỉ cần vài phút tới, các em sẽ phân biệt được tế bào nhân sơ và tế bào nhân thực — hai dạng tế bào đã được nhắc đến ở bài trước.",
      p: 3,
      ph: "hook",
      d: 1,
      b: b2Hook,
    },
    {
      t: "Bài học hôm nay sẽ giúp các em nhận diện cấu trúc của tế bào nhân sơ, khám phá tế bào nhân thực phức tạp hơn, rồi so sánh để thấy vì sao chúng khác nhau.",
      p: 3,
      ph: "intro",
      d: 1,
      b: b2Agenda,
    },
    {
      t: "Đây là kiến thức nền tảng để các em hiểu vì sao vi khuẩn thường rất nhỏ, còn tế bào người lại có thể chuyên hóa thành nhiều loại khác nhau.",
      p: 4,
      ph: "intro",
      d: 1,
      b: b2Agenda,
    },
    {
      t: "Ý thứ nhất: Tế bào nhân sơ có kích thước nhỏ, thường từ 1 đến 5 micromet, và chưa có màng nhân bao bọc.",
      p: 3,
      ph: "explain",
      d: 1,
      b: b2P1,
      src: "Tế bào nhân sơ có kích thước nhỏ, thường từ 1 đến 5 micromet, và chưa có màng nhân bao bọc.",
    },
    {
      t: "Vùng chứa vật chất di truyền của tế bào nhân sơ được gọi là vùng nhân. Vật chất di truyền ở đây chủ yếu là một phân tử ADN dạng vòng, không kết hợp với protein histon.",
      p: 3,
      ph: "explain",
      d: 2,
      b: b2P1b,
      src: "Vùng chứa vật chất di truyền của tế bào nhân sơ được gọi là vùng nhân. Vật chất di truyền ở đây chủ yếu là một phân tử ADN dạng vòng, không kết hợp với protein histon.",
    },
    {
      t: "Ngoài màng sinh chất, tế bào nhân sơ còn có thành tế bào bằng peptidoglycan; một số vi khuẩn có thêm vỏ nhầy bảo vệ và lông roi giúp di chuyển.",
      p: 3,
      ph: "explain",
      d: 1,
      b: b2P1c,
      src: "Ngoài màng sinh chất, tế bào nhân sơ còn có thành tế bào bằng peptidoglycan. Một số vi khuẩn có thêm vỏ nhầy và lông roi giúp di chuyển.",
    },
    {
      t: "Bên trong tế bào chất, tế bào nhân sơ không có các bào quan có màng. Ribosome là bào quan duy nhất, đảm nhận việc tổng hợp protein.",
      p: 3,
      ph: "explain",
      d: 2,
      b: b2P1d,
      src: "Trong tế bào chất, tế bào nhân sơ không có các bào quan có màng. Ribosome là bào quan duy nhất, thực hiện tổng hợp protein.",
    },
    {
      t: "Ví dụ minh họa thầy tự thêm, không nằm trong tài liệu gốc: hãy hình dung tế bào nhân sơ như một căn phòng nhỏ, mọi thứ được xếp chung trong cùng một không gian.",
      p: 3,
      ph: "example",
      d: 1,
      b: b2Ex1,
    },
    {
      t: "Còn tế bào nhân thực giống như một ngôi nhà có nhiều phòng riêng, mỗi phòng được ngăn cách để làm một công việc chuyên biệt.",
      p: 4,
      ph: "example",
      d: 2,
      b: b2Ex2,
    },
    {
      t: "Ý thứ hai: Tế bào nhân thực có kích thước lớn hơn, thường từ 10 đến 100 micromet, và có nhân được bao bọc bởi màng nhân.",
      p: 4,
      ph: "explain",
      d: 1,
      b: b2P2,
      src: "Tế bào nhân thực có kích thước lớn hơn, thường từ 10 đến 100 micromet, và có nhân được bao bọc bởi màng nhân.",
    },
    {
      t: "Bên trong nhân là nhiễm sắc thể, gồm ADN liên kết với protein histon. Chính màng nhân giúp tách biệt vật chất di truyền với phần còn lại của tế bào.",
      p: 4,
      ph: "explain",
      d: 2,
      b: b2P2b,
      src: "Bên trong nhân là nhiễm sắc thể gồm ADN liên kết với protein histon. Màng nhân giúp tách biệt vật chất di truyền với phần còn lại của tế bào.",
    },
    {
      t: "Tế bào nhân thực còn có hệ thống nội màng chia tế bào chất thành các xoang riêng biệt, cùng nhiều bào quan có màng như ti thể, lục lạp, lưới nội chất, bộ máy Golgi và lysosome.",
      p: 4,
      ph: "explain",
      d: 1,
      b: b2P2c,
      src: "Tế bào nhân thực có hệ thống nội màng chia tế bào chất thành các xoang riêng biệt, cùng nhiều bào quan có màng như ti thể, lục lạp, lưới nội chất, bộ máy Golgi và lysosome.",
    },
    {
      t: "Mỗi bào quan đảm nhận một chức năng riêng. Nhờ sự phân công đó, tế bào nhân thực hoạt động hiệu quả và chuyên hóa cao hơn hẳn.",
      p: 4,
      ph: "explain",
      d: 2,
      b: b2P2d,
      src: "Mỗi bào quan đảm nhận một chức năng riêng, nhờ đó tế bào nhân thực hoạt động hiệu quả và chuyên hóa cao.",
    },
    {
      t: "Ý thứ ba: Điểm khác biệt cơ bản nhất giữa hai dạng tế bào là tế bào nhân thực có màng nhân và hệ thống bào quan có màng, còn tế bào nhân sơ thì không.",
      p: 4,
      ph: "explain",
      d: 1,
      b: b2P3,
      src: "Điểm khác biệt cơ bản nhất giữa hai dạng tế bào là tế bào nhân thực có màng nhân và hệ thống bào quan có màng, còn tế bào nhân sơ thì không.",
    },
    {
      t: "Kích thước nhỏ giúp tế bào nhân sơ có tỉ lệ diện tích bề mặt trên thể tích lớn, nhờ đó sự trao đổi chất với môi trường diễn ra nhanh hơn.",
      p: 4,
      ph: "explain",
      d: 2,
      b: b2P3b,
      src: "Kích thước nhỏ giúp tế bào nhân sơ có tỉ lệ diện tích bề mặt trên thể tích lớn, nên sự trao đổi chất với môi trường diễn ra nhanh hơn.",
    },
    {
      t: "Đào sâu thêm từ tài liệu: Sự xuất hiện của màng nhân và các bào quan có màng được xem là bước tiến hóa quan trọng, giúp tế bào nhân thực phân chia công việc và phát triển phức tạp hơn.",
      p: 4,
      ph: "explain",
      d: 3,
      b: b2Deep,
      src: "Sự xuất hiện của màng nhân và các bào quan có màng được xem là bước tiến hóa quan trọng, giúp tế bào nhân thực phân chia công việc và phát triển phức tạp hơn.",
    },
    {
      t: `Dừng lại một chút: ${q2Text}`,
      p: 4,
      ph: "question",
      d: 1,
      b: question(q2Text, q2Hint),
    },
    {
      t: `Gợi ý của thầy: ${q2Hint}`,
      p: 4,
      ph: "question",
      d: 2,
      b: question(q2Text, q2Hint, "Gợi ý"),
    },
    {
      t: "Tóm lại, hãy cùng nhắc lại ba điều quan trọng nhất của bài hôm nay.",
      p: 4,
      ph: "summary",
      d: 1,
      b: summary(CELL_KEY_POINTS_2),
    },
    {
      t: "Ý thứ nhất: Tế bào nhân sơ nhỏ, chưa có màng nhân; vật chất di truyền là ADN dạng vòng nằm ở vùng nhân.",
      p: 3,
      ph: "summary",
      d: 1,
      b: summary(CELL_KEY_POINTS_2, 0),
    },
    {
      t: "Ý thứ hai: Tế bào nhân thực có màng nhân bao bọc vật chất di truyền và nhiều bào quan có màng, giúp phân chia công việc hiệu quả.",
      p: 4,
      ph: "summary",
      d: 1,
      b: summary(CELL_KEY_POINTS_2, 1),
    },
    {
      t: "Ý thứ ba: Kích thước nhỏ giúp tế bào nhân sơ có tỉ lệ diện tích bề mặt trên thể tích lớn, nên trao đổi chất với môi trường rất nhanh.",
      p: 4,
      ph: "summary",
      d: 1,
      b: summary(CELL_KEY_POINTS_2, 2),
    },
    {
      t: "Ở bài tiếp theo, chúng ta sẽ tìm hiểu cách các chất ra vào tế bào qua màng sinh chất — một quá trình diễn ra liên tục trong cơ thể em.",
      p: 4,
      ph: "bridge",
      d: 1,
      b: b2Bridge,
    },
    {
      t: "Trước khi sang bài mới, em hãy làm ba câu kiểm tra nhỏ để chắc mình đã phân biệt thật rõ hai dạng tế bào nhé.",
      p: 4,
      ph: "bridge",
      d: 1,
      b: b2Bridge,
    },
  ]);

  const lesson2 = makeLesson({
    id: l2,
    docId: "doc_cell",
    order: 2,
    title: "Cấu trúc tế bào nhân sơ và tế bào nhân thực",
    keyPoints: CELL_KEY_POINTS_2,
    pages: [3, 4],
    sourceExcerpt:
      "Tế bào nhân sơ có kích thước nhỏ, thường từ 1 đến 5 micromet, và chưa có màng nhân bao bọc… Tế bào nhân thực có kích thước lớn hơn, thường từ 10 đến 100 micromet, và có nhân được bao bọc bởi màng nhân…",
    sentences: s2,
    createdAt,
    updatedAt: createdAt,
  });

  /* ───────── Bài 3: Vận chuyển các chất qua màng sinh chất ───────── */
  const l3 = "les_cell_3";
  const b3Hook = hook("Điều gì quyết định chất nào đi qua màng tế bào?", [
    "Màng sinh chất — “người gác cổng” thông minh của tế bào",
  ]);
  const b3Agenda = agenda(CELL_KEY_POINTS_3);
  const b3P1 = point(
    "Ý 1 / 3",
    ["Lớp kép phospholipid", "Protein xen kẽ hoặc bám trên bề mặt"],
    ["màng sinh chất", "lớp kép phospholipid", "protein"],
    { subtitle: "Cấu tạo của màng sinh chất" },
  );
  const b3P1b = point(
    "Ý 1 / 3",
    ["Đầu ưa nước quay ra ngoài", "Đuôi kị nước quay vào trong", "→ Màng mềm dẻo, chắc chắn"],
    ["đầu ưa nước", "đuôi kị nước", "phospholipid"],
    { subtitle: "Cách sắp xếp phospholipid" },
  );
  const b3P1c = point(
    "Ý 1 / 3",
    ["Thấm chọn lọc: chất dễ qua — chất cần protein vận chuyển"],
    ["tính thấm chọn lọc", "protein vận chuyển"],
    { subtitle: "Tính thấm chọn lọc" },
  );
  const b3P1d = point(
    "Ý 1 / 3",
    ["Kiểm soát lượng chất ra – vào", "Giữ môi trường bên trong ổn định"],
    ["môi trường bên trong", "tính thấm chọn lọc"],
    { subtitle: "Vai trò của màng" },
  );
  const b3Ex1 = example(["Cánh cửa có người bảo vệ", "Chất được phép → đi qua; không được phép → giữ lại"]);
  const b3P2 = point(
    "Ý 2 / 3",
    ["Nồng độ cao → nồng độ thấp", "Không tiêu tốn năng lượng ATP"],
    ["vận chuyển thụ động", "khuếch tán", "ATP"],
    { subtitle: "Vận chuyển thụ động" },
  );
  const b3P2b = point(
    "Ý 2 / 3",
    ["O₂, CO₂: khuếch tán trực tiếp qua lớp kép phospholipid"],
    ["O₂", "CO₂", "khuếch tán"],
    { subtitle: "Chất khuếch tán trực tiếp" },
  );
  const b3P2c = point(
    "Ý 2 / 3",
    ["Nước đi qua kênh aquaporin", "Hiện tượng này gọi là thẩm thấu"],
    ["aquaporin", "thẩm thấu", "nước"],
    { subtitle: "Thẩm thấu" },
  );
  const b3Deep1 = point(
    "Đào sâu từ tài liệu",
    ["Chất tự di chuyển theo chiều giảm gradient nồng độ", "→ Tế bào không cần tiêu tốn ATP"],
    ["gradient nồng độ", "vận chuyển thụ động"],
    { subtitle: "Vì sao không cần ATP?", badge: "Đào sâu" },
  );
  const b3P3 = point(
    "Ý 3 / 3",
    ["Nồng độ thấp → nồng độ cao (ngược gradient)", "Cần ATP + protein vận chuyển"],
    ["vận chuyển chủ động", "gradient nồng độ", "ATP", "protein vận chuyển"],
    { subtitle: "Vận chuyển chủ động" },
  );
  const b3Ex3 = example(
    ["Bơm Na⁺/K⁺ tiêu tốn ATP", "Đưa Na⁺ ra ngoài, K⁺ vào trong → duy trì điện thế màng"],
    "Từ tài liệu",
    "Ví dụ trong tài liệu",
  );
  const b3P3b = point(
    "Ý 3 / 3",
    ["Xuất bào và nhập bào", "Vận chuyển chất kích thước lớn: protein, vi khuẩn"],
    ["xuất bào", "nhập bào", "protein"],
    { subtitle: "Vận chuyển chất có kích thước lớn" },
  );
  const b3Deep2 = point(
    "Đào sâu từ tài liệu",
    ["Vận chuyển chủ động và thụ động cùng diễn ra", "→ Đáp ứng nhu cầu sống của tế bào"],
    ["vận chuyển chủ động", "vận chuyển thụ động"],
    { subtitle: "Hai hình thức không loại trừ nhau", badge: "Đào sâu" },
  );
  const q3Text = "Nếu tế bào bị thiếu ATP, kiểu vận chuyển nào sẽ bị ảnh hưởng trước tiên, và vì sao?";
  const q3Hint =
    "Vận chuyển chủ động sẽ bị ảnh hưởng trước tiên, vì quá trình này cần tiêu tốn ATP; còn vận chuyển thụ động vẫn có thể tiếp tục theo gradient nồng độ.";
  const b3Bridge = bridge("Hoàn thành tài liệu", ["Làm 3 câu kiểm tra cuối bài để tổng kết"], "Tổng kết");

  const s3 = buildSentences(l3, [
    {
      t: "Mỗi giây, hàng triệu phân tử đang ra vào tế bào của em. Điều gì quyết định chất nào được đi qua và chất nào bị giữ lại?",
      p: 5,
      ph: "hook",
      d: 1,
      b: hook("Điều gì quyết định chất nào đi qua màng tế bào?"),
    },
    {
      t: "Câu trả lời nằm ở màng sinh chất — “người gác cổng” thông minh của tế bào. Chúng ta cùng tìm hiểu cách nó làm việc nhé.",
      p: 5,
      ph: "hook",
      d: 1,
      b: b3Hook,
    },
    {
      t: "Bài học này sẽ giải thích cấu tạo của màng sinh chất, sau đó so sánh hai cách vận chuyển các chất qua màng: vận chuyển thụ động và vận chuyển chủ động.",
      p: 5,
      ph: "intro",
      d: 1,
      b: b3Agenda,
    },
    {
      t: "Hiểu được điều này, các em sẽ giải thích được vì sao tế bào giữ được môi trường bên trong ổn định, và vì sao một số loại thuốc lại tác động vào màng tế bào.",
      p: 5,
      ph: "intro",
      d: 1,
      b: b3Agenda,
    },
    {
      t: "Ý thứ nhất: Màng sinh chất có cấu tạo từ lớp kép phospholipid, với các phân tử protein xen kẽ hoặc bám trên bề mặt.",
      p: 5,
      ph: "explain",
      d: 1,
      b: b3P1,
      src: "Màng sinh chất có cấu tạo từ lớp kép phospholipid, với các phân tử protein xen kẽ hoặc bám trên bề mặt.",
    },
    {
      t: "Mỗi phân tử phospholipid có đầu ưa nước quay ra ngoài, đuôi kị nước quay vào trong. Cách sắp xếp này tạo nên một lớp màng mềm dẻo nhưng rất chắc chắn.",
      p: 5,
      ph: "explain",
      d: 2,
      b: b3P1b,
      src: "Mỗi phân tử phospholipid có đầu ưa nước quay ra ngoài và đuôi kị nước quay vào trong, tạo nên lớp màng mềm dẻo và chắc chắn.",
    },
    {
      t: "Màng sinh chất có tính thấm chọn lọc: một số chất đi qua dễ dàng, còn một số chất khác phải nhờ protein vận chuyển mới qua được.",
      p: 5,
      ph: "explain",
      d: 1,
      b: b3P1c,
      src: "Màng sinh chất có tính thấm chọn lọc: một số chất đi qua dễ dàng, số khác phải nhờ protein vận chuyển.",
    },
    {
      t: "Nhờ tính thấm chọn lọc, tế bào kiểm soát được lượng chất đi vào và đi ra, giữ cho môi trường bên trong luôn ổn định.",
      p: 5,
      ph: "explain",
      d: 2,
      b: b3P1d,
    },
    {
      t: "Ví dụ minh họa thầy tự thêm, không nằm trong tài liệu gốc: hãy nghĩ đến cánh cửa có người bảo vệ ở một tòa nhà. Màng sinh chất cũng chọn lọc như vậy: chất nào được phép thì đi qua, chất nào không được phép thì bị giữ lại.",
      p: 5,
      ph: "example",
      d: 1,
      b: b3Ex1,
    },
    {
      t: "Ý thứ hai: Vận chuyển thụ động là sự khuếch tán các chất qua màng từ nơi có nồng độ cao đến nơi có nồng độ thấp, không tiêu tốn năng lượng ATP.",
      p: 5,
      ph: "explain",
      d: 1,
      b: b3P2,
      src: "Vận chuyển thụ động là sự khuếch tán các chất qua màng từ nơi có nồng độ cao đến nơi có nồng độ thấp, không tiêu tốn năng lượng ATP.",
    },
    {
      t: "Các phân tử nhỏ, không phân cực như O2 và CO2 có thể khuếch tán trực tiếp qua lớp kép phospholipid mà không cần protein trợ giúp.",
      p: 5,
      ph: "explain",
      d: 2,
      b: b3P2b,
      src: "Các phân tử nhỏ, không phân cực như O2 và CO2 khuếch tán trực tiếp qua lớp kép phospholipid.",
    },
    {
      t: "Nước cũng được vận chuyển thụ động qua màng nhờ một loại kênh protein đặc biệt gọi là aquaporin; hiện tượng nước đi qua màng theo cách này được gọi là thẩm thấu.",
      p: 5,
      ph: "explain",
      d: 1,
      b: b3P2c,
      src: "Nước được vận chuyển thụ động qua màng nhờ các kênh protein đặc biệt gọi là aquaporin; hiện tượng này được gọi là thẩm thấu.",
    },
    {
      t: "Đào sâu thêm từ tài liệu: Vận chuyển thụ động không cần tế bào tiêu tốn năng lượng, vì các chất luôn có xu hướng tự di chuyển theo chiều giảm dần gradient nồng độ.",
      p: 5,
      ph: "explain",
      d: 3,
      b: b3Deep1,
      src: "Vận chuyển thụ động không tiêu tốn năng lượng vì các chất có xu hướng tự di chuyển theo chiều giảm dần gradient nồng độ.",
    },
    {
      t: "Ý thứ ba: Vận chuyển chủ động đưa các chất qua màng ngược chiều gradient nồng độ, từ nơi nồng độ thấp đến nơi nồng độ cao, cần tiêu tốn năng lượng ATP và protein vận chuyển.",
      p: 6,
      ph: "explain",
      d: 1,
      b: b3P3,
      src: "Vận chuyển chủ động đưa các chất qua màng ngược chiều gradient nồng độ, từ nơi nồng độ thấp đến nơi nồng độ cao, cần tiêu tốn năng lượng ATP và protein vận chuyển.",
    },
    {
      t: "Ví dụ trong tài liệu: bơm natri – kali (Na+/K+) tiêu tốn ATP để đưa Na+ ra ngoài và K+ vào trong tế bào, giúp duy trì điện thế màng.",
      p: 6,
      ph: "example",
      d: 2,
      b: b3Ex3,
      src: "Bơm natri – kali (Na+/K+) tiêu tốn ATP để đưa Na+ ra ngoài và K+ vào trong tế bào, duy trì điện thế màng.",
    },
    {
      t: "Ngoài hai hình thức trên, tế bào còn có thể xuất bào và nhập bào để vận chuyển các chất có kích thước lớn như protein hoặc vi khuẩn.",
      p: 6,
      ph: "explain",
      d: 2,
      b: b3P3b,
      src: "Tế bào còn có thể xuất bào và nhập bào để vận chuyển các chất có kích thước lớn như protein hoặc vi khuẩn.",
    },
    {
      t: "Đào sâu thêm: Vận chuyển chủ động và vận chuyển thụ động không loại trừ nhau; trong cùng một tế bào, cả hai cùng diễn ra để đáp ứng nhu cầu sống.",
      p: 6,
      ph: "explain",
      d: 3,
      b: b3Deep2,
      src: "Vận chuyển chủ động và vận chuyển thụ động không loại trừ nhau; trong cùng một tế bào, cả hai cùng diễn ra để đáp ứng nhu cầu sống.",
    },
    {
      t: `Dừng lại một chút: ${q3Text}`,
      p: 6,
      ph: "question",
      d: 1,
      b: question(q3Text, q3Hint),
    },
    {
      t: `Gợi ý của thầy: ${q3Hint}`,
      p: 6,
      ph: "question",
      d: 2,
      b: question(q3Text, q3Hint, "Gợi ý"),
    },
    {
      t: "Tóm lại, hôm nay các em hãy ghi nhớ ba ý chính về màng sinh chất.",
      p: 6,
      ph: "summary",
      d: 1,
      b: summary(CELL_KEY_POINTS_3),
    },
    {
      t: "Ý thứ nhất: Màng sinh chất là lớp kép phospholipid có tính thấm chọn lọc, giúp tế bào kiểm soát các chất ra vào.",
      p: 5,
      ph: "summary",
      d: 1,
      b: summary(CELL_KEY_POINTS_3, 0),
    },
    {
      t: "Ý thứ hai: Vận chuyển thụ động đưa chất từ nơi nồng độ cao đến nơi nồng độ thấp và không tiêu tốn ATP.",
      p: 5,
      ph: "summary",
      d: 1,
      b: summary(CELL_KEY_POINTS_3, 1),
    },
    {
      t: "Ý thứ ba: Vận chuyển chủ động đưa chất ngược gradient nồng độ, cần tiêu tốn ATP và protein vận chuyển.",
      p: 6,
      ph: "summary",
      d: 1,
      b: summary(CELL_KEY_POINTS_3, 2),
    },
    {
      t: "Đến đây, các em đã đi qua ba bài về tế bào: khái quát, cấu trúc và vận chuyển qua màng. Hãy làm ba câu kiểm tra cuối bài để tổng kết và ghi nhớ thật lâu nhé.",
      p: 6,
      ph: "bridge",
      d: 1,
      b: b3Bridge,
    },
  ]);

  const lesson3 = makeLesson({
    id: l3,
    docId: "doc_cell",
    order: 3,
    title: "Vận chuyển các chất qua màng sinh chất",
    keyPoints: CELL_KEY_POINTS_3,
    pages: [5, 6],
    sourceExcerpt:
      "Màng sinh chất có cấu tạo từ lớp kép phospholipid… Vận chuyển thụ động là sự khuếch tán các chất qua màng từ nơi có nồng độ cao đến nơi có nồng độ thấp, không tiêu tốn năng lượng ATP… Vận chuyển chủ động… cần tiêu tốn năng lượng ATP và protein vận chuyển.",
    sentences: s3,
    createdAt,
    updatedAt: createdAt,
  });

  /* ───────── Câu hỏi trắc nghiệm ───────── */
  const questions: Question[] = [
    q(
      l1,
      1,
      "Theo học thuyết tế bào, điều nào sau đây là đúng?",
      [
        "Tế bào có thể tự sinh ra từ vật chất không sống.",
        "Tế bào chỉ được sinh ra từ tế bào có trước.",
        "Mọi tế bào đều có màng nhân bao bọc.",
        "Sinh vật đa bào chỉ được cấu tạo từ một tế bào.",
      ],
      1,
      "Tài liệu nêu rõ: “Tế bào chỉ được sinh ra từ tế bào có trước.” Đây là đóng góp quan trọng của Rudolf Virchow, giúp bác bỏ quan niệm tự sinh. Các phương án còn lại đều trái với nội dung bài (trang 1).",
      1,
    ),
    q(
      l1,
      2,
      "Sinh vật nào sau đây là sinh vật đơn bào?",
      ["Vi khuẩn", "Cây lúa", "Con người", "Con mèo"],
      0,
      "Tài liệu cho biết sinh vật đơn bào chỉ gồm một tế bào, ví dụ như vi khuẩn, tảo lam và một số nguyên sinh vật. Cây lúa, con người và con mèo đều là sinh vật đa bào (trang 2).",
      2,
    ),
    q(
      l1,
      3,
      "Vì sao tế bào được gọi là đơn vị cơ bản của sự sống?",
      [
        "Vì tế bào là đơn vị cấu trúc và chức năng của mọi sinh vật.",
        "Vì tế bào luôn có kích thước lớn nhất trong cơ thể.",
        "Vì mọi tế bào đều có thành tế bào bằng peptidoglycan.",
        "Vì tế bào không cần trao đổi chất với môi trường.",
      ],
      0,
      "Tài liệu định nghĩa: “Tế bào là đơn vị cấu trúc và chức năng cơ bản của mọi sinh vật.” Mọi cơ thể sống đều được xây dựng từ một hoặc rất nhiều tế bào (trang 1).",
      1,
    ),
    q(
      l2,
      1,
      "Đặc điểm nào chỉ có ở tế bào nhân thực mà không có ở tế bào nhân sơ?",
      [
        "Màng sinh chất",
        "Ribosome",
        "Màng nhân bao bọc vật chất di truyền",
        "Tế bào chất",
      ],
      2,
      "Tế bào nhân thực có nhân được bao bọc bởi màng nhân, còn tế bào nhân sơ chưa có màng nhân. Cả hai dạng tế bào đều có màng sinh chất, ribosome và tế bào chất (trang 3–4).",
      4,
    ),
    q(
      l2,
      2,
      "Vật chất di truyền chủ yếu trong vùng nhân của tế bào nhân sơ có dạng nào?",
      ["ADN dạng vòng", "Nhiễm sắc thể kết hợp với protein histon", "ARN mạch kép", "Protein dạng sợi"],
      0,
      "Tài liệu nêu: vùng nhân của tế bào nhân sơ chứa chủ yếu một phân tử ADN dạng vòng, không kết hợp với protein histon. Nhiễm sắc thể kết hợp histon là đặc điểm của tế bào nhân thực (trang 3–4).",
      3,
    ),
    q(
      l2,
      3,
      "Vì sao tế bào nhân sơ trao đổi chất nhanh dù không có nhiều bào quan?",
      [
        "Vì kích thước nhỏ làm tỉ lệ diện tích bề mặt trên thể tích lớn.",
        "Vì có màng nhân rộng bao quanh vùng nhân.",
        "Vì có nhiều ti thể và lục lạp trong tế bào chất.",
        "Vì có hệ thống nội màng phát triển mạnh.",
      ],
      0,
      "Tài liệu giải thích: kích thước nhỏ giúp tế bào nhân sơ có tỉ lệ diện tích bề mặt trên thể tích lớn, nhờ đó sự trao đổi chất với môi trường diễn ra nhanh hơn. Tế bào nhân sơ không có màng nhân, ti thể, lục lạp hay hệ thống nội màng (trang 4).",
      4,
    ),
    q(
      l3,
      1,
      "Vận chuyển thụ động khác vận chuyển chủ động ở điểm cơ bản nào?",
      [
        "Vận chuyển thụ động không tiêu tốn năng lượng ATP.",
        "Vận chuyển thụ động chỉ xảy ra với các phân tử có kích thước lớn.",
        "Vận chuyển thụ động đưa chất đi ngược chiều gradient nồng độ.",
        "Vận chuyển thụ động chỉ diễn ra ở tế bào nhân sơ.",
      ],
      0,
      "Vận chuyển thụ động là sự khuếch tán chất từ nơi nồng độ cao đến nơi nồng độ thấp, không tiêu tốn ATP. Ngược lại, vận chuyển chủ động đi ngược gradient nồng độ và cần ATP cùng protein vận chuyển (trang 5–6).",
      6,
    ),
    q(
      l3,
      2,
      "Nước đi qua màng sinh chất nhờ loại kênh protein đặc biệt nào?",
      ["Aquaporin", "Bơm natri – kali", "Kênh protein histon", "Hemoglobin"],
      0,
      "Tài liệu cho biết nước được vận chuyển thụ động qua màng nhờ các kênh protein đặc biệt gọi là aquaporin; hiện tượng này được gọi là thẩm thấu (trang 5).",
      5,
    ),
    q(
      l3,
      3,
      "Bơm natri – kali (Na+/K+) là ví dụ của quá trình nào?",
      ["Khuếch tán đơn thuần", "Thẩm thấu", "Vận chuyển chủ động", "Xuất bào"],
      2,
      "Bơm Na+/K+ tiêu tốn ATP để đưa Na+ ra ngoài và K+ vào trong tế bào, duy trì điện thế màng. Đây là ví dụ của vận chuyển chủ động vì cần năng lượng ATP và protein vận chuyển (trang 6).",
      6,
    ),
  ];

  return { lessons: [lesson1, lesson2, lesson3], questions };
}

const CELL_CHUNKS: { page: number; text: string }[] = [
  {
    page: 1,
    text: "TẾ BÀO – ĐƠN VỊ CƠ BẢN CỦA SỰ SỐNG\nBài 1. Khái quát về tế bào\nTế bào là đơn vị cấu trúc và chức năng cơ bản của mọi sinh vật. Mọi cơ thể sống, dù là vi khuẩn, cây xanh hay con người, đều được xây dựng từ một hoặc rất nhiều tế bào.\nHọc thuyết tế bào được xây dựng từ thế kỉ 17 đến thế kỉ 19, với đóng góp của Robert Hooke, Antonie van Leeuwenhoek, Matthias Schleiden, Theodor Schwann và Rudolf Virchow. Robert Hooke là người đầu tiên quan sát thấy tế bào bần khi nhìn qua kính hiển vi tự chế, còn Antonie van Leeuwenhoek là người đầu tiên quan sát vi sinh vật đơn bào. Học thuyết tế bào gồm ba nội dung cốt lõi: mọi sinh vật được cấu tạo từ tế bào; tế bào là đơn vị cấu trúc và chức năng của sự sống; tế bào chỉ được sinh ra từ tế bào có trước. Rudolf Virchow khẳng định tế bào chỉ được sinh ra từ tế bào có trước, giúp bác bỏ quan niệm sự sống có thể tự sinh ra từ vật chất không sống. Học thuyết tế bào cho thấy sự thống nhất của thế giới sống: dù khác nhau về hình dạng và kích thước, mọi sinh vật đều có chung một đơn vị tổ chức là tế bào.",
  },
  {
    page: 2,
    text: "Dựa vào số lượng tế bào, sinh vật được chia thành hai nhóm: sinh vật đơn bào và sinh vật đa bào. Sinh vật đơn bào chỉ gồm một tế bào, như vi khuẩn, tảo lam và một số nguyên sinh vật. Mọi hoạt động sống như trao đổi chất, sinh trưởng và sinh sản đều diễn ra trong tế bào đó. Sinh vật đa bào gồm nhiều tế bào, như thực vật, động vật và con người. Các tế bào phân hóa thành nhiều loại khác nhau để đảm nhận chức năng chuyên biệt. Ở người, tế bào cơ co rút giúp cơ thể vận động, còn tế bào thần kinh dẫn truyền xung điện để điều khiển hoạt động của các cơ quan.",
  },
  {
    page: 3,
    text: "Bài 2. Cấu trúc tế bào nhân sơ và tế bào nhân thực\nTế bào nhân sơ có kích thước nhỏ, thường từ 1 đến 5 micromet, và chưa có màng nhân bao bọc. Vùng chứa vật chất di truyền của tế bào nhân sơ được gọi là vùng nhân. Vật chất di truyền ở đây chủ yếu là một phân tử ADN dạng vòng, không kết hợp với protein histon. Ngoài màng sinh chất, tế bào nhân sơ còn có thành tế bào bằng peptidoglycan. Một số vi khuẩn có thêm vỏ nhầy và lông roi giúp di chuyển. Trong tế bào chất, tế bào nhân sơ không có các bào quan có màng. Ribosome là bào quan duy nhất, thực hiện tổng hợp protein.",
  },
  {
    page: 4,
    text: "Tế bào nhân thực có kích thước lớn hơn, thường từ 10 đến 100 micromet, và có nhân được bao bọc bởi màng nhân. Bên trong nhân là nhiễm sắc thể gồm ADN liên kết với protein histon. Màng nhân giúp tách biệt vật chất di truyền với phần còn lại của tế bào. Tế bào nhân thực có hệ thống nội màng chia tế bào chất thành các xoang riêng biệt, cùng nhiều bào quan có màng như ti thể, lục lạp, lưới nội chất, bộ máy Golgi và lysosome. Mỗi bào quan đảm nhận một chức năng riêng, nhờ đó tế bào nhân thực hoạt động hiệu quả và chuyên hóa cao. Điểm khác biệt cơ bản nhất giữa hai dạng tế bào là tế bào nhân thực có màng nhân và hệ thống bào quan có màng, còn tế bào nhân sơ thì không. Kích thước nhỏ giúp tế bào nhân sơ có tỉ lệ diện tích bề mặt trên thể tích lớn, nên sự trao đổi chất với môi trường diễn ra nhanh hơn. Sự xuất hiện của màng nhân và các bào quan có màng được xem là bước tiến hóa quan trọng, giúp tế bào nhân thực phân chia công việc và phát triển phức tạp hơn.",
  },
  {
    page: 5,
    text: "Bài 3. Vận chuyển các chất qua màng sinh chất\nMàng sinh chất có cấu tạo từ lớp kép phospholipid, với các phân tử protein xen kẽ hoặc bám trên bề mặt. Mỗi phân tử phospholipid có đầu ưa nước quay ra ngoài và đuôi kị nước quay vào trong, tạo nên lớp màng mềm dẻo và chắc chắn. Màng sinh chất có tính thấm chọn lọc: một số chất đi qua dễ dàng, số khác phải nhờ protein vận chuyển. Nhờ đó tế bào kiểm soát được lượng chất ra vào và giữ môi trường bên trong ổn định.\nVận chuyển thụ động là sự khuếch tán các chất qua màng từ nơi có nồng độ cao đến nơi có nồng độ thấp, không tiêu tốn năng lượng ATP. Các phân tử nhỏ, không phân cực như O2 và CO2 khuếch tán trực tiếp qua lớp kép phospholipid. Nước được vận chuyển thụ động qua màng nhờ các kênh protein đặc biệt gọi là aquaporin; hiện tượng này được gọi là thẩm thấu. Vận chuyển thụ động không tiêu tốn năng lượng vì các chất có xu hướng tự di chuyển theo chiều giảm dần gradient nồng độ.",
  },
  {
    page: 6,
    text: "Vận chuyển chủ động đưa các chất qua màng ngược chiều gradient nồng độ, từ nơi nồng độ thấp đến nơi nồng độ cao, cần tiêu tốn năng lượng ATP và protein vận chuyển. Bơm natri – kali (Na+/K+) tiêu tốn ATP để đưa Na+ ra ngoài và K+ vào trong tế bào, duy trì điện thế màng. Tế bào còn có thể xuất bào và nhập bào để vận chuyển các chất có kích thước lớn như protein hoặc vi khuẩn. Vận chuyển chủ động và vận chuyển thụ động không loại trừ nhau; trong cùng một tế bào, cả hai cùng diễn ra để đáp ứng nhu cầu sống.",
  },
];

const PHYSICS_PAGES: { page: number; text: string }[] = [
  {
    page: 1,
    text: "# Chuyển động thẳng đều\nChuyển động thẳng đều là chuyển động có quỹ đạo là một đường thẳng và có vận tốc không đổi theo thời gian. Trong chuyển động thẳng đều, vật đi được những quãng đường bằng nhau trong những khoảng thời gian bằng nhau bất kì. Vận tốc của chuyển động thẳng đều được xác định bằng công thức v = s / t, trong đó v là vận tốc, s là quãng đường đi được và t là thời gian chuyển động. Đơn vị vận tốc trong hệ SI là mét trên giây, kí hiệu là m/s. Ngoài ra, người ta còn thường dùng đơn vị kilômét trên giờ (km/h); để đổi từ km/h sang m/s, ta chia cho 3,6.\nVectơ vận tốc là một đại lượng có hướng. Trong chuyển động thẳng đều, vectơ vận tốc có phương và chiều trùng với quỹ đạo, có độ lớn không đổi. Nếu vật chuyển động theo chiều dương của trục tọa độ thì vận tốc mang dấu dương; nếu chuyển động ngược chiều dương thì vận tốc mang dấu âm.\nTốc độ trung bình của một vật trong một khoảng thời gian là quãng đường vật đi được chia cho khoảng thời gian đó. Cần phân biệt tốc độ trung bình với vận tốc trung bình: tốc độ trung bình luôn là một giá trị không âm, còn vận tốc trung bình là một đại lượng vectơ. Trong chuyển động thẳng đều, tốc độ trung bình trên mọi khoảng thời gian đều bằng nhau và bằng độ lớn của vận tốc.",
  },
  {
    page: 2,
    text: "Giả sử chất điểm chuyển động thẳng đều dọc theo trục Ox. Chọn gốc tọa độ O và gốc thời gian tại thời điểm bắt đầu khảo sát. Phương trình chuyển động của chất điểm có dạng x = x0 + v.t, trong đó x là tọa độ của vật ở thời điểm t, x0 là tọa độ ban đầu của vật tại thời điểm t = 0, v là vận tốc và t là thời gian chuyển động. Nếu chọn gốc tọa độ trùng với vị trí ban đầu của vật thì x0 = 0 và phương trình trở thành x = v.t.\nĐồ thị tọa độ – thời gian của chuyển động thẳng đều là một đường thẳng. Trong hệ trục tọa độ (t, x), thời gian t được biểu diễn trên trục hoành, còn tọa độ x được biểu diễn trên trục tung. Độ dốc của đường thẳng này bằng vận tốc của vật: đường thẳng càng dốc thì vật chuyển động càng nhanh. Nếu đường thẳng nằm ngang thì vật đứng yên, vì tọa độ không thay đổi theo thời gian. Nếu đường thẳng đi xuống theo chiều tăng của t thì vật chuyển động ngược chiều dương.\nĐồ thị vận tốc – thời gian của chuyển động thẳng đều là một đường thẳng song song với trục thời gian, vì vận tốc không đổi theo thời gian. Diện tích hình chữ nhật giữa đồ thị vận tốc – thời gian và trục thời gian có giá trị bằng quãng đường vật đi được trong khoảng thời gian đó.",
  },
  {
    page: 3,
    text: "# Bài toán vận dụng và tổng kết\nDạng thứ nhất là xác định vận tốc, quãng đường và thời gian. Từ công thức v = s / t, ta suy ra s = v.t và t = s / v. Khi giải bài toán, cần đổi tất cả các đại lượng về cùng một hệ đơn vị trước khi tính toán. Ví dụ trong tài liệu: một ô tô đi được quãng đường 120 km trong 2 giờ thì vận tốc của ô tô là 120 chia 2, bằng 60 km/h. Đổi sang đơn vị SI, vận tốc này xấp xỉ 16,7 m/s.\nDạng thứ hai là viết phương trình chuyển động và xác định vị trí gặp nhau của hai vật. Với mỗi vật, ta cần xác định rõ gốc tọa độ, chiều dương, gốc thời gian, tọa độ ban đầu và vận tốc (kể cả dấu). Sau đó viết phương trình chuyển động cho từng vật. Hai vật gặp nhau khi chúng có cùng tọa độ ở cùng một thời điểm, nghĩa là ta giải phương trình x1 = x2 để tìm thời điểm gặp nhau, rồi thay thời điểm đó vào một trong hai phương trình để tìm vị trí gặp.\nDạng thứ ba là đọc và vẽ đồ thị tọa độ – thời gian. Muốn xác định vận tốc từ đồ thị, ta chọn hai điểm trên đường thẳng và tính độ dốc bằng độ biến thiên tọa độ chia cho độ biến thiên thời gian. Cần chú ý đọc đúng đơn vị trên hai trục và dấu của vận tốc.",
  },
  {
    page: 4,
    text: "Chuyển động thẳng đều là dạng chuyển động đơn giản nhất trong cơ học. Ba đại lượng cần ghi nhớ là vận tốc, quãng đường và thời gian, liên hệ với nhau qua công thức v = s / t. Phương trình chuyển động x = x0 + v.t cho phép xác định vị trí của vật ở bất kì thời điểm nào. Trên đồ thị tọa độ – thời gian, chuyển động thẳng đều được biểu diễn bằng một đường thẳng có độ dốc bằng vận tốc. Khi giải bài toán, điều quan trọng nhất là chọn đúng hệ quy chiếu, đổi đơn vị thống nhất và xác định đúng dấu của vận tốc.\nCần phân biệt quãng đường và độ dịch chuyển. Quãng đường là độ dài của quỹ đạo mà vật đã đi, còn độ dịch chuyển là vectơ nối vị trí đầu với vị trí cuối. Trong chuyển động thẳng đều theo một chiều không đổi, độ lớn của độ dịch chuyển bằng quãng đường đi được. Nếu vật đổi chiều chuyển động thì quãng đường luôn dương và có thể lớn hơn độ lớn của độ dịch chuyển.\nChuyển động thẳng đều có vận tốc không đổi nên gia tốc bằng không. Đây là điểm khác biệt quan trọng so với chuyển động thẳng biến đổi đều, dạng chuyển động sẽ được học ở bài tiếp theo. Hiểu chắc chuyển động thẳng đều giúp em đọc đồ thị, giải bài toán gặp nhau và chuẩn bị tốt cho các nội dung động học tiếp theo.",
  },
];

/* ──────────────────────────── Thư viện tài liệu mẫu ──────────────────────────── */

/** Đổi ID bài học / câu hỏi / câu giảng để mỗi hồ sơ có bộ ID riêng, không đụng nhau. */
function rekeyLessons(
  lessons: Lesson[],
  questions: Question[],
  docId: string,
): { lessons: Lesson[]; questions: Question[] } {
  const suffix = docId.replace(/^doc_/, "");
  const map = new Map<string, string>();
  const newLessons = lessons.map((l) => {
    const newId = `les_${suffix}_${l.order}`;
    map.set(l.id, newId);
    return {
      ...l,
      id: newId,
      documentId: docId,
      sentences: l.sentences.map((s, idx) => ({ ...s, id: `${newId}_s${idx + 1}` })),
    };
  });
  const newQuestions = questions.map((q) => ({
    ...q,
    id: `${map.get(q.lessonId) ?? q.lessonId}_q${q.order}`,
    lessonId: map.get(q.lessonId) ?? q.lessonId,
  }));
  return { lessons: newLessons, questions: newQuestions };
}

/**
 * Tặng kèm 2 tài liệu mẫu đã soạn sẵn cho mỗi hồ sơ mới:
 *  - Sinh học 10 – Tế bào (bài giảng thủ công, giàu nội dung)
 *  - Vật lý 10 – Chuyển động thẳng đều (soạn tự động bằng bộ soạn bài cục bộ)
 * Không tạo tiến độ giả — người học tự bắt đầu.
 */
export function createSampleLibraryFor(db: Database, userId: string): string[] {
  const iso = new Date().toISOString();
  const docIds: string[] = [];

  /* ── Tài liệu mẫu 1: Sinh học 10 – Tế bào ── */
  const cellDocId = uid("doc");
  const cellSuffix = cellDocId.replace(/^doc_/, "");
  const cellBuilt = buildCellLessons(iso);
  const cellRekeyed = rekeyLessons(cellBuilt.lessons, cellBuilt.questions, cellDocId);
  const docCell: DocumentRecord = {
    id: cellDocId,
    userId,
    title: "Sinh học 10 – Tế bào: Đơn vị cơ bản của sự sống",
    fileName: "sinh-hoc-10-te-bao.docx",
    fileType: "docx",
    fileSize: 48_210,
    filePath: "",
    pageCount: 6,
    status: "ready",
    progress: 100,
    processingStep: 5,
    processingLabel: "Sẵn sàng",
    language: "vi",
    isSample: true,
    createdAt: iso,
    updatedAt: iso,
  };
  db.documents.push(docCell);
  for (const c of CELL_CHUNKS) {
    db.chunks.push({
      id: `chk_${cellSuffix}_${c.page}`,
      documentId: cellDocId,
      page: c.page,
      text: c.text,
    });
  }
  db.lessons.push(...cellRekeyed.lessons);
  db.questions.push(...cellRekeyed.questions);
  docIds.push(cellDocId);

  /* ── Tài liệu mẫu 2: Vật lý 10 – Chuyển động thẳng đều ── */
  const physicsDocId = uid("doc");
  const physicsSuffix = physicsDocId.replace(/^doc_/, "");
  const physicsBuilt = buildCourseFromPages({
    docId: physicsDocId,
    title: "Vật lý 10 – Chuyển động thẳng đều",
    pages: PHYSICS_PAGES,
    language: "vi" as Language,
    now: iso,
  });
  const docPhysics: DocumentRecord = {
    id: physicsDocId,
    userId,
    title: "Vật lý 10 – Chuyển động thẳng đều",
    fileName: "vat-ly-10-chuyen-dong-thang-deu.pdf",
    fileType: "pdf",
    fileSize: 312_480,
    filePath: "",
    pageCount: 4,
    status: "ready",
    progress: 100,
    processingStep: 5,
    processingLabel: "Sẵn sàng",
    language: "vi",
    isSample: true,
    createdAt: iso,
    updatedAt: iso,
  };
  db.documents.push(docPhysics);
  for (const p of PHYSICS_PAGES) {
    db.chunks.push({
      id: `chk_${physicsSuffix}_${p.page}`,
      documentId: physicsDocId,
      page: p.page,
      text: p.text.replace(/^#\s*/gm, ""),
    });
  }
  for (const b of physicsBuilt.lessons) {
    db.lessons.push(b.lesson);
    db.questions.push(...b.questions);
  }
  docIds.push(physicsDocId);

  return docIds;
}

export function createSeedDatabase(): Database {
  return {
    users: [],
    documents: [],
    chunks: [],
    lessons: [],
    questions: [],
    progress: [],
    attempts: [],
    reviews: [],
    notes: [],
    reports: [],
  };
}
