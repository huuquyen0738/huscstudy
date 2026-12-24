# HuscStudy — Gia sư tài liệu thông minh

HuscStudy biến một tài liệu học tập (PDF, DOCX, PPTX, TXT) thành **bài giảng 5 bước dễ hiểu**, có thầy hoặc cô Husc vừa nói vừa viết bảng, **ý chính nhanh** (lược bỏ phần dài dòng, giữ đúng trọng tâm kèm số trang), **AI phân tích nội dung** (tổng quan, chủ đề, thuật ngữ, gợi ý học), **3 câu hỏi kiểm tra giải thích tức thì**, **AI trả lời câu hỏi dựa trên chính tài liệu** và **lịch ôn tập 1 – 3 – 7 ngày**.

Ứng dụng chạy **không cần đăng nhập, không mật khẩu, không bắt buộc API key** — chỉ cần một khảo sát 30 giây để thầy biết gọi em là ai và chọn cách giảng vừa sức. Phần AI dùng endpoint miễn phí không cần khoá khi chưa cấu hình gì, và tự quay về bộ xử lý cục bộ nếu AI bận.

## Tính năng

- **Khảo sát nhanh thay cho tài khoản**: họ tên, học sinh (lớp 6–12) hay sinh viên (Năm 1–5+), ngành học. Hồ sơ được ghi nhớ bằng cookie `husc_profile`; không có email, mật khẩu hay đăng ký.
- **Tài liệu mẫu tặng kèm**: mỗi hồ sơ mới có sẵn 2 tài liệu mẫu (Sinh học 10 – Tế bào, Vật lý 10 – Chuyển động thẳng đều) với bài giảng và câu hỏi soạn sẵn.
- **Tải lên & xử lý**: PDF (đọc theo trang bằng `pdfjs-dist`), DOCX (đọc cả đoạn văn và bảng theo đúng thứ tự trong tài liệu), PPTX, TXT. Có trạng thái xử lý, kiểm tra định dạng/dung lượng, đổi tên, soạn lại và xoá tài liệu.
- **Thư viện & lộ trình**: mỗi tài liệu là một khóa học nhỏ, chia thành các bài theo chương/mục; theo dõi tiến độ từng bài.
- **Ý chính nhanh**: mỗi tài liệu có thẻ *Ý chính nhanh* rút từ chính câu chữ trong tài liệu (gộp dòng bị xuống hàng của PDF, bỏ tiêu đề bìa/biểu mẫu/dòng bảng/trích dẫn/tài liệu tham khảo), chọn các ý cốt lõi bằng TF‑IDF + vị trí + tiêu đề mục rồi khử trùng lặp; mỗi ý ghi rõ trang nguồn, kèm thống kê số chữ đã lược bỏ và nút sao chép/thu gọn.
- **AI phân tích nội dung**: trong trang tài liệu, bấm *AI phân tích tài liệu* để nhận tổng quan, ý trọng tâm, cấu trúc/chủ đề chính, thuật ngữ cần nhớ kèm số trang và gợi ý cách học; kết quả được lưu vào DB để xem lại không cần gọi AI lần nữa. Khi AI bận/lỗi, thầy tự dựng bản phân tích cục bộ từ ý chính và lộ trình.
- **Lớp học của thầy hoặc cô Husc**: bảng phấn, nhân vật thầy Husc (vest xanh) hoặc cô Husc (vest hồng) mở miệng/nhướng tay khi nói, phụ đề đồng bộ, 3 mức độ (Dễ hơn – Bình thường – Sâu hơn), tốc độ đọc, giọng thầy hoặc cô.
  - **Bài giảng 5 bước**: câu hỏi mở đầu → giới thiệu → giải thích kèm ví dụ → câu hỏi → 3 ý chính + cầu nối.
  - Mỗi bài chỉ dạy nội dung có trong tài liệu, có **trích số trang**; ví dụ tự thêm được ghi rõ là ví dụ minh hoạ.
  - Công thức được hiển thị và đọc thành lời.
  - Ghi chú theo từng câu, báo lỗi nội dung, hỏi thầy ngay trong bài: AI trả lời dựa trên các đoạn trích liên quan của tài liệu, kèm trang nguồn, có nhớ vài lượt hội thoại trước; AI bận thì bộ trả lời cục bộ tiếp quản ngay.
- **Kiểm tra cuối bài**: 3 câu hỏi trắc nghiệm, chấm ngay, giải thích ngay kèm trang nguồn; điểm cao nhất được lưu lại.
- **Ôn tập thông minh**: câu làm sai được hẹn ôn sau 1 ngày; trả lời đúng khi ôn sẽ giãn lịch 1 → 3 → 7 ngày rồi đánh dấu đã thuộc; trả lời sai quay lại chu kỳ 1 ngày.
- **Tiến độ**: mục tiêu hằng ngày, chuỗi ngày học, tỷ lệ hoàn thành, điểm kiểm tra.
- **Cài đặt**: sửa hồ sơ, mục tiêu mỗi ngày, xem trước và chọn nhân vật thầy/cô, giọng đọc/tốc độ, giao diện Sáng – Tối – Theo máy, xoá hồ sơ để bắt đầu lại.
- Giao diện tiếng Việt, tông **xanh trời dễ đọc** trên nền "giấy ấm – bảng phấn", bề mặt kính **Liquid Glass** (có fallback cho trình duyệt cũ), hiệu ứng chuyển trang nhẹ và tôn trọng `prefers-reduced-motion`; responsive, có chế độ tối.
- **Màn hình giới thiệu trước khi vào web**: lớp chào kính lỏng trên nền trời sâu giới thiệu HuscStudy và 3 điểm nổi bật, có nút *Vào trang web*, *Vào học ngay* và *Bỏ qua*; chỉ hiện một lần trong mỗi phiên trình duyệt, hỗ trợ bàn phím (Esc, Tab) và giảm chuyển động.
- **Thanh điều hướng Liquid Dock**: menu đầu trang chủ (desktop), dock nổi (mobile/tablet của trang chủ và ứng dụng) dùng thấu kính kính lỏng trượt có lò xo giữa 4 điểm đến; kéo được bằng chuột/cảm ứng, dùng phím mũi tên/Home/End, giữ nguyên liên kết thật và trạng thái `aria-current`.

## Công nghệ

- Next.js 16.5.3 (App Router) + React 19.3.1 + TypeScript strict
- Tailwind CSS v4
- `pdfjs-dist`, `jszip` (đọc DOCX/PPTX), `lucide-react`
- Lưu trữ cục bộ dạng JSON (`data/db.json`) + file tải lên trong `data/uploads`
- Sinh bài giảng/câu hỏi **offline ngay trên máy chủ**: bộ sinh nội dung xác định (không gọi dịch vụ AI bên ngoài), ưu tiên câu văn hoàn chỉnh, lọc dòng rác/biểu mẫu/bảng, trích từ khoá, tạo câu hỏi điền khuyết có phương án nhiễu cùng độ dài và không trùng lặp giữa các bài.
- Rút ý chính nhanh bằng thuật toán cục bộ (`src/lib/brief.ts`): TF‑IDF + tín hiệu câu định nghĩa/tiêu đề mục + ưu tiên phần "Tóm tắt" + chọn MMR có kiểm soát trùng lặp, không gọi mô hình ngoài.
- Lớp AI tuỳ chọn (`src/lib/ai.ts`): gọi API OpenAI-compatible (OpenAI, OpenRouter, Groq, DeepSeek, Ollama…) hoặc Gemini; chưa cấu hình thì dùng endpoint miễn phí không cần khoá và tự dự phòng cục bộ khi bị giới hạn tần suất.

## Chạy nhanh

Yêu cầu: Node.js 20+ (khuyến nghị 22/24) và npm.

```bash
npm install
npm run dev
```

Mở http://localhost:3000 → xem màn hình giới thiệu, bấm **Vào trang web** → bấm **Bắt đầu học** → điền khảo sát ngắn → vào thư viện.

Chạy bản production:

```bash
npm run build
npm run start
```

Kiểm tra chất lượng mã:

```bash
npm run typecheck
npm run lint
```

## Triển khai lên web (Docker / Render / Railway / Fly)

Ứng dụng cần **máy chủ Node.js chạy thường trực** và **thư mục ghi được** để lưu DB JSON, tệp tải lên và cache TTS — vì vậy không chạy được trên GitHub Pages thuần tĩnh. Repo đã kèm sẵn:

- `Dockerfile` (Node 22 Alpine, cổng 3000, dữ liệu tại `/app/data`) và `.dockerignore`;
- `.github/workflows/ci.yml` để GitHub Actions tự kiểm tra kiểu dữ liệu, lint và build mỗi lần push;
- `render.yaml` mẫu cho Render (có ổ đĩa gắn vào `/app/data`).

Chạy bằng Docker tại máy hoặc VPS:

```bash
docker build -t huscstudy .
docker run -d --name huscstudy -p 3000:3000 -v husc-data:/app/data huscstudy
```

Khi đưa lên host (Render, Railway, Fly.io, VPS…):

1. Trỏ tới repo GitHub và chọn deploy bằng **Dockerfile**.
2. Đặt `HUSC_DATA_DIR=/app/data` (hoặc thư mục bất kỳ trên ổ đĩa gắn ngoài) và **gắn ổ đĩa lưu trữ** vào đúng thư mục đó. Nếu host dùng ổ đĩa tạm (ephemeral), dữ liệu tài khoản/tài liệu sẽ mất sau mỗi lần deploy hoặc khởi động lại.
3. Khai báo `PORT` nếu host yêu cầu (Dockerfile tự dùng `$PORT`, mặc định `3000`).
4. Tuỳ chọn: đặt `NEXT_PUBLIC_APP_URL=https://<tên-miền-của-em>` và các biến Azure Speech nếu muốn giọng đọc cao cấp hơn.
5. `GET /` trả `200` có thể dùng làm đường dẫn kiểm tra sức khoẻ (health check).

Đưa mã nguồn lên GitHub (khi đã có repo trống và đã đăng nhập `git`):

```bash
git init
git add .
git commit -m "HuscStudy: gia sư tài liệu thông minh"
git branch -M main
git remote add origin https://github.com/<tài-khoản>/<tên-repo>.git
git push -u origin main
```

`data/`, `.next/`, `node_modules/` và các tệp `.env` đã nằm trong `.gitignore`, không bị đẩy lên GitHub.

## Cách hoạt động

1. **Khảo sát** (`/bat-dau`): gửi thông tin tới `POST /api/profile`. Hồ sơ được tạo mới và đặt cookie `husc_profile`; nếu là học sinh, phần ngành học không bắt buộc.
2. **Tải tài liệu** (`/thu-vien`): `POST /api/documents` kiểm tra định dạng (`pdf`, `docx`, `pptx`, `txt`), dung lượng, số trang PDF, chuẩn hoá văn bản, tách đoạn/bảng/công thức rồi soạn bài giảng.
3. **Học** (`/bai-hoc/[lessonId]`): bài giảng 5 bước, phụ đề, âm thanh, hỏi đáp, ghi chú; hoàn thành bài được ghi vào tiến độ.
4. **Kiểm tra** (`/bai-hoc/[lessonId]/kiem-tra`): trả lời từng câu → `POST /api/attempts` chấm ngay và trả lời giải thích. Câu sai tự tạo lịch ôn sau 1 ngày.
5. **Ôn tập** (`/on-tap`): `GET /api/reviews/today` gom câu đến hạn theo chu kỳ 1/3/7 ngày; trả lời đúng giãn chu kỳ, đủ 7 ngày thì đánh dấu đã thuộc.
6. **Tiến độ & cài đặt** (`/tien-do`, `/cai-dat`): thống kê học tập, đổi hồ sơ/mục tiêu/giao diện/giọng đọc.

### Giọng đọc (TTS)

- Mặc định dùng **Google Translate TTS** qua endpoint `/api/tts`, có cache file trong `data/tts`.
- Với giọng thầy Husc, giọng đọc được hạ tông nhẹ bằng `ffmpeg` (filter `rubberband`) nếu máy có `ffmpeg`; nếu không có, audio vẫn phát với giọng gốc.
- Nếu cấu hình **Azure Speech** (`AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`), ứng dụng ưu tiên dùng giọng Azure (thầy: `vi-VN-NamMinhNeural`, cô: `vi-VN-HoaiMyNeural`).
- Khi không có mạng hoặc TTS lỗi, trình duyệt có thể đọc dự phòng bằng Web Speech API (nếu hỗ trợ).

### Hỏi đáp trong bài

`POST /api/lessons/[id]/ask` tìm các đoạn trích liên quan nhất trong tài liệu (khớp từ khoá, có xét dấu/không dấu) rồi gửi cho AI trả lời kèm số trang, nhận diện câu hỏi tiếp nối qua vài lượt hội thoại gần nhất. Nếu AI chưa cấu hình, đang bận hoặc lỗi, route tự chuyển sang bộ trả lời cục bộ (khớp câu + trích dẫn trang, đánh dấu `grounded`). Câu hỏi ngoài phạm vi tài liệu luôn được trả lời lịch sự, nói rõ không tìm thấy căn cứ trong tài liệu.

`POST /api/documents/[id]/analyze` tạo (hoặc phân tích lại với `{ force: true }`) phần *AI phân tích nội dung* cho tài liệu đã soạn xong, lưu kết quả vào `documents[].analysis` để xem lại; khi AI không sẵn sàng, trả về bản trích xuất cục bộ (`generatedBy: "local"`).

## Biến môi trường (tuỳ chọn)

Sao chép `.env.example` thành `.env.local` nếu muốn thay đổi. Không bắt buộc biến nào để chạy thử.

| Biến | Mặc định | Ý nghĩa |
| --- | --- | --- |
| `HUSC_DATA_DIR` | `./data` | Thư mục lưu DB JSON, file tải lên và cache TTS |
| `MAX_FILE_MB` | `20` | Dung lượng tối đa mỗi tệp |
| `MAX_PDF_PAGES` | `150` | Số trang PDF tối đa được xử lý |
| `MAX_LESSONS_PER_DOC` | `12` | Số bài tối đa sinh cho một tài liệu |
| `AI_PROVIDER` | `auto` | `auto` (tự nhận diện khoá), `openai`, `openrouter`, `groq`, `deepseek`, `gemini`, `pollinations`, `ollama`, hoặc `off` để tắt AI |
| `AI_API_KEY` | _(trống)_ | Khoá chung cho nhà cung cấp OpenAI-compatible hoặc Gemini |
| `AI_BASE_URL` | _(trống)_ | Ghi đè endpoint OpenAI-compatible (hoặc base URL Gemini/Ollama) |
| `AI_MODEL` | _(trống)_ | Ghi đè tên mô hình; mặc định tuỳ nhà cung cấp |
| `GEMINI_API_KEY`, `OPENAI_API_KEY`, `OPENROUTER_API_KEY`, `GROQ_API_KEY`, `DEEPSEEK_API_KEY`, `POLLINATIONS_API_KEY` | _(trống)_ | Tự động dùng khi có khoá tương ứng (chế độ `auto`) |
| `AI_TIMEOUT_MS` | `30000` | Thời gian chờ tối đa một lượt gọi AI (ms) |
| `AZURE_SPEECH_KEY` | _(trống)_ | Khoá Azure Speech (tuỳ chọn) |
| `AZURE_SPEECH_REGION` | _(trống)_ | Vùng Azure Speech, ví dụ `southeastasia` |
| `NEXT_PUBLIC_APP_URL` | _(trống)_ | URL công khai khi chạy sau HTTPS/proxy |

## Dữ liệu & quyền riêng tư

- Mọi dữ liệu nằm ở `data/`: `data/db.json`, `data/uploads/`, `data/tts/`. Tệp gốc không được gửi nguyên vẹn cho dịch vụ AI: khi dùng AI, chỉ các đoạn trích liên quan (Hỏi thầy) hoặc bản tóm tắt có chọn lọc (Phân tích nội dung) được gửi tới nhà cung cấp AI đang cấu hình. Đặt `AI_PROVIDER=off` nếu muốn tắt hoàn toàn AI và chỉ dùng bộ xử lý cục bộ.
- Hồ sơ gắn với trình duyệt bằng cookie nhỏ `husc_profile`. Xoá cookie hoặc dùng thiết bị khác sẽ bắt đầu lại từ khảo sát.
- Muốn đặt lại toàn bộ ứng dụng: dừng máy chủ và xoá thư mục `data/` (ứng dụng sẽ tự tạo lại khi chạy).
- Có thể xoá hồ sơ hiện tại ngay trong **Cài đặt → Xoá hồ sơ & bắt đầu lại**.

## Cấu trúc thư mục chính

```
src/
  app/
    page.tsx                     Trang giới thiệu
    bat-dau/                     Khảo sát ngắn (không đăng nhập)
    (app)/                       Khu vực đã có hồ sơ
      thu-vien/                  Thư viện tài liệu
      tai-lieu/[id]/             Chi tiết tài liệu, Ý chính nhanh & lộ trình
      bai-hoc/[lessonId]/        Lớp học, kiểm tra
      on-tap/                    Ôn tập 1–3–7 ngày
      tien-do/                   Tiến độ học tập
      cai-dat/                   Cài đặt
    api/                         Các route API (documents, lessons, attempts, reviews, notes, reports, tts, profile…)
    not-found.tsx                Trang 404
  components/                    UI dùng chung, thầy Husc SVG, toast…
  lib/
    extract.ts                   Đọc PDF/DOCX/PPTX/TXT
    generator.ts                 Sinh bài giảng 5 bước + câu hỏi
    brief.ts                     Rút ý chính nhanh (TF-IDF + MMR, kèm trang nguồn)
    ai.ts                        Gọi nhà cung cấp AI (OpenAI-compatible / Gemini / keyless) + dự phòng
    qa-ai.ts                     Hỏi thầy bằng AI bám sát đoạn trích tài liệu
    analysis.ts                  AI phân tích nội dung + bản trích xuất cục bộ dự phòng
    quiz.ts, reviews.ts, progress.ts, profiles.ts, tts.ts, db.ts…
```

## Lưu ý & giới hạn

- PDF dạng ảnh quét (không có lớp văn bản) chưa có OCR nên sẽ báo lỗi/không trích được nội dung; PDF có lớp văn bản hoạt động bình thường.
- Với tài liệu quá ngắn hoặc chủ yếu là bảng biểu, bài giảng vẫn được tạo nhưng có thể ít ý hơn; bộ sinh ưu tiên câu văn hoàn chỉnh và bỏ các dòng rác của biểu mẫu/đề bài.
- Bộ sinh bài giảng/câu hỏi và ý chính vẫn là cục bộ, xác định (không phải mô hình ngôn ngữ lớn) nên câu hỏi điền khuyết có thể đơn giản hơn gia sư AI; mục tiêu là bám sát tài liệu, có trang nguồn và giải thích ngay.
- Mặc định khi chưa có khoá AI, HuscStudy dùng endpoint miễn phí không cần khoá với giới hạn tần suất thấp (khoảng một lượt mỗi 45 giây cho mỗi mạng); lượt nào bị giới hạn sẽ tự rơi về bản cục bộ. Để AI ổn định và nhanh hơn, nên đặt một trong các khoá như `GEMINI_API_KEY` (có gói miễn phí) hoặc `OPENAI_API_KEY` trong `.env.local` / biến môi trường của host.
- Cơ sở dữ liệu JSON phù hợp cho chạy thử/dùng cá nhân trên một máy chủ; chưa dành cho nhiều máy chủ ghi đồng thời.
- TTS mặc định cần Internet; nếu muốn chạy hoàn toàn nội bộ, cấu hình Azure hoặc dùng giọng trình duyệt dự phòng.
