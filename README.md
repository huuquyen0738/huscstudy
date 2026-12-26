# EduFlow — Học tập theo một lộ trình liền mạch

**Biến tài liệu dài dòng thành một lộ trình học ngắn gọn.** EduFlow biến một tài liệu học tập (PDF, DOCX, PPTX, TXT) thành **bài giảng 5 bước dễ hiểu**, có **thầy Minh** hoặc **cô My** vừa nói vừa viết bảng, **ý chính nhanh** (lược bỏ phần dài dòng, giữ đúng trọng tâm kèm số trang), **AI phân tích nội dung** (tổng quan, chủ đề, thuật ngữ, gợi ý học), **3 câu hỏi kiểm tra giải thích tức thì**, **AI trả lời câu hỏi dựa trên chính tài liệu** và **lịch ôn tập 1 – 3 – 7 ngày**.

Ứng dụng chạy **không cần đăng nhập, không mật khẩu, không bắt buộc API key** — chỉ cần một khảo sát 30 giây để thầy biết gọi em là ai và chọn cách giảng vừa sức. Phần AI dùng endpoint miễn phí không cần khoá khi chưa cấu hình gì, và tự quay về bộ xử lý cục bộ nếu AI bận.

- 🌐 **Bản web công khai (GitHub Pages, không cần máy chủ):** <https://huuquyen0738.github.io/huscstudy/>
- 📱 **Tải app Android (APK):** <https://github.com/huuquyen0738/huscstudy/releases/latest/download/HuscStudy.apk>
- 💻 **Mã nguồn:** <https://github.com/huuquyen0738/huscstudy>

> Bản GitHub Pages và app Android là bản **local-first**: tệp tài liệu được đọc và lưu ngay trong trình duyệt/thiết bị (IndexedDB), không cần máy chủ. Bản chạy máy chủ Node (bên dưới) vẫn giữ nguyên đầy đủ và ổn định hơn cho AI, đồng thời có thêm TTS neural qua máy chủ nếu em cấu hình khoá.

## Tính năng

- **Khảo sát nhanh thay cho tài khoản**: họ tên, học sinh (lớp 6–12) hay sinh viên (Năm 1–5+), ngành học. Hồ sơ được ghi nhớ bằng cookie `husc_profile`; không có email, mật khẩu hay đăng ký.
- **Tài liệu mẫu tặng kèm**: mỗi hồ sơ mới có sẵn 2 tài liệu mẫu (Sinh học 10 – Tế bào, Vật lý 10 – Chuyển động thẳng đều) với bài giảng và câu hỏi soạn sẵn.
- **Tải lên & xử lý**: PDF (đọc theo trang bằng `pdfjs-dist`), DOCX (đọc cả đoạn văn và bảng theo đúng thứ tự trong tài liệu), PPTX, TXT. Có trạng thái xử lý, kiểm tra định dạng/dung lượng, đổi tên, soạn lại và xoá tài liệu.
- **Thư viện & lộ trình**: mỗi tài liệu là một khóa học nhỏ, chia thành các bài theo chương/mục; theo dõi tiến độ từng bài.
- **Ý chính nhanh**: mỗi tài liệu có thẻ *Ý chính nhanh* rút từ chính câu chữ trong tài liệu (gộp dòng bị xuống hàng của PDF, bỏ tiêu đề bìa/biểu mẫu/dòng bảng/trích dẫn/tài liệu tham khảo), chọn các ý cốt lõi bằng TF‑IDF + vị trí + tiêu đề mục rồi khử trùng lặp; mỗi ý ghi rõ trang nguồn, kèm thống kê số chữ đã lược bỏ và nút sao chép/thu gọn.
- **AI phân tích nội dung**: trong trang tài liệu, bấm *AI phân tích tài liệu* để nhận tổng quan, ý trọng tâm, cấu trúc/chủ đề chính, thuật ngữ cần nhớ kèm số trang và gợi ý cách học; kết quả được lưu vào DB để xem lại không cần gọi AI lần nữa. Khi AI bận/lỗi, thầy tự dựng bản phân tích cục bộ từ ý chính và lộ trình.
- **Lớp học của thầy Minh hoặc cô My**: bảng phấn, nhân vật thầy Minh (vest xanh) hoặc cô My (vest hồng) mở miệng/nhướng tay khi nói, phụ đề đồng bộ, 3 mức độ (Dễ hơn – Bình thường – Sâu hơn), tốc độ đọc, giọng thầy hoặc cô.
  - **Bài giảng 5 bước**: câu hỏi mở đầu → giới thiệu → giải thích kèm ví dụ → câu hỏi → 3 ý chính + cầu nối.
  - Mỗi bài chỉ dạy nội dung có trong tài liệu, có **trích số trang**; ví dụ tự thêm được ghi rõ là ví dụ minh hoạ.
  - Công thức được hiển thị và đọc thành lời.
  - Ghi chú theo từng câu, báo lỗi nội dung, hỏi thầy ngay trong bài: AI trả lời dựa trên các đoạn trích liên quan của tài liệu, kèm trang nguồn, có nhớ vài lượt hội thoại trước; AI bận thì bộ trả lời cục bộ tiếp quản ngay.
- **Kiểm tra cuối bài**: 3 câu hỏi trắc nghiệm, chấm ngay, giải thích ngay kèm trang nguồn; điểm cao nhất được lưu lại.
- **Ôn tập thông minh**: câu làm sai được hẹn ôn sau 1 ngày; trả lời đúng khi ôn sẽ giãn lịch 1 → 3 → 7 ngày rồi đánh dấu đã thuộc; trả lời sai quay lại chu kỳ 1 ngày.
- **Tiến độ**: mục tiêu hằng ngày, chuỗi ngày học, tỷ lệ hoàn thành, điểm kiểm tra.
- **Cài đặt**: sửa hồ sơ, mục tiêu mỗi ngày, xem trước và chọn nhân vật thầy/cô, giọng đọc/tốc độ, **cấu hình giọng AI tự nhiên hơn** (OpenAI, ElevenLabs, Google Cloud, Azure — nhập khoá riêng ngay trong trình duyệt; riêng ElevenLabs có nút **Cài giọng Việt tự nhiên** tự thêm Thầy Trung Caha / Cô Kiều Linh vào tài khoản), giao diện Sáng – Tối – Theo máy, xoá hồ sơ để bắt đầu lại.
- Giao diện tiếng Việt tối giản, tông **xanh trời dễ đọc** trên nền "giấy sáng – bảng phấn", bề mặt kính **Liquid Glass** (có fallback cho trình duyệt cũ), hiệu ứng chuyển trang nhẹ và tôn trọng `prefers-reduced-motion`; responsive, tối ưu bảng dạy cho màn hình điện thoại 360–430px (vùng chạm lớn, thanh điều khiển dính đáy trong tầm ngón cái, an toàn tai thỏ) và có chế độ tối.
- **Màn hình giới thiệu trước khi vào web**: lớp chào kính lỏng nền sáng giới thiệu EduFlow và 3 điểm nổi bật, có nút *Vào trang web*, *Vào học ngay* và *Bỏ qua*; chỉ hiện một lần trong mỗi phiên trình duyệt, hỗ trợ bàn phím (Esc, Tab) và giảm chuyển động.
- **Thanh điều hướng Liquid Dock**: menu đầu trang chủ (desktop), dock nổi (mobile/tablet của trang chủ và ứng dụng) dùng thấu kính kính lỏng trượt có lò xo giữa 4 điểm đến; kéo được bằng chuột/cảm ứng, dùng phím mũi tên/Home/End, giữ nguyên liên kết thật và trạng thái `aria-current`.

## Công nghệ

- Next.js 16.5.3 (App Router) + React 19.3.1 + TypeScript strict
- Tailwind CSS v4
- `pdfjs-dist`, `jszip` (đọc DOCX/PPTX), `lucide-react`
- Bản máy chủ: lưu trữ JSON (`data/db.json`) + file tải lên trong `data/uploads` + cache TTS trong `data/tts`
- Bản tĩnh GitHub Pages: dữ liệu trong trình duyệt — IndexedDB `huscstudy-static` (tệp gốc ở store `files`, DB ở `kv`, fallback `localStorage`) — xem `src/lib/static-store.ts`, `static-api.ts`, `extract-browser.ts`
- Sinh bài giảng/câu hỏi **offline ngay trên máy chủ**: bộ sinh nội dung xác định (không gọi dịch vụ AI bên ngoài), ưu tiên câu văn hoàn chỉnh, lọc dòng rác/biểu mẫu/bảng, trích từ khoá, tạo câu hỏi điền khuyết có phương án nhiễu cùng độ dài và không trùng lặp giữa các bài.
- Rút ý chính nhanh bằng thuật toán cục bộ (`src/lib/brief.ts`): TF‑IDF + tín hiệu câu định nghĩa/tiêu đề mục + ưu tiên phần "Tóm tắt" + chọn MMR có kiểm soát trùng lặp, không gọi mô hình ngoài.
- Lớp AI tuỳ chọn (`src/lib/ai.ts`): gọi API OpenAI-compatible (OpenAI, OpenRouter, Groq, DeepSeek, Ollama…) hoặc Gemini; chưa cấu hình thì dùng endpoint miễn phí không cần khoá và tự dự phòng cục bộ khi bị giới hạn tần suất.
- Lớp giọng đọc neural (`src/lib/tts.ts` phía máy chủ, `src/lib/voice-client.ts` gọi trực tiếp từ trình duyệt): hỗ trợ Azure Speech, Google Cloud TTS, OpenAI TTS, ElevenLabs và FPT.AI, luôn có Google TTS / giọng trình duyệt dự phòng.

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

## Bản web trên GitHub Pages & app Android

### Web tĩnh — chạy trực tiếp trên GitHub Pages

Trang <https://huuquyen0738.github.io/huscstudy/> được xuất tĩnh hoàn toàn (`out/`) và tự deploy bằng workflow `.github/workflows/pages.yml` mỗi khi push lên `main` (đường dẫn repo `/huscstudy` được giữ nguyên để không vỡ liên kết cũ):

```bash
npm run build:static      # xuất bản tĩnh vào out/ với basePath /huscstudy (tạm cất src/app/api, bỏ qua API routes)
npm run preview:static    # xem thử tại http://localhost:4173/huscstudy/
```

- Trong bản tĩnh, `src/lib/static-client.ts` chặn các lời gọi `/api/*` và chuyển cho `src/lib/static-api.ts` xử lý hoàn toàn trong trình duyệt: khảo sát, tạo hồ sơ + 2 tài liệu mẫu, tải tệp (PDF/DOCX/PPTX/TXT trích bằng `src/lib/extract-browser.ts` + `pdfjs-dist` worker ở `public/pdf.worker.min.mjs`), soạn bài giảng, ghi chú, kiểm tra, ôn tập 1–3–7 ngày, tiến độ, phân tích tài liệu, hỏi đáp, báo lỗi, đổi tên/xoá/soạn lại.
- Mọi thứ được lưu trong **IndexedDB của trình duyệt** trên chính thiết bị của em; đổi trình duyệt/thiết bị hoặc xoá dữ liệu trình duyệt sẽ bắt đầu lại từ khảo sát. Không có máy chủ nào nhận tệp của em.
- **AI trên bản tĩnh:** Hỏi thầy và Phân tích nội dung thử gọi endpoint miễn phí không cần khoá (Pollinations) trực tiếp từ trình duyệt; nếu mạng/CORS/chờ quá lâu hoặc endpoint bận, ứng dụng tự chuyển sang bộ trả lời và phân tích **cục bộ** ngay trên tài liệu (có trích trang). Muốn AI ổn định, hãy tự chạy bản máy chủ kèm API key (xem bên dưới).
- **Giọng đọc:** mặc định gọi Google Translate TTS công khai (`https://translate.googleapis.com/translate_tts?...&client=gtx`) trực tiếp từ trình duyệt, chia nhỏ câu dài; nếu em đã nhập khoá neural trong **Cài đặt → Giọng AI tự nhiên hơn**, trình duyệt gọi thẳng nhà cung cấp đó. Lỗi hoặc thiếu mạng sẽ tự quay về giọng mặc định / giọng có sẵn của máy.

### App Android (APK)

- Tệp cài đặt: **HuscStudy.apk** tại <https://github.com/huuquyen0738/huscstudy/releases/latest/download/HuscStudy.apk> (mục **Releases** của repo, workflow `.github/workflows/android.yml` tự build và đính kèm mỗi khi đẩy tag `v*`, ví dụ `v1.0.0`; tên tệp được giữ để liên kết cũ không vỡ, tên hiển thị trong máy là **EduFlow**).
- Yêu cầu Android 7.0+ (minSdk 24, targetSdk 35). App là vỏ WebView gọn nhẹ (`android/src/com/huscstudy/app/MainActivity.java`) mở bản web GitHub Pages, hỗ trợ chọn tệp để tải tài liệu lên, phát audio giảng, điều hướng Back của Android; liên kết ngoài mở bằng trình duyệt.
- APK được ký bằng khoá debug cố định (`android/debug.keystore`, mật khẩu `android`) để cài trực tiếp/sideload và cập nhật ổn định — **không dùng để đăng Play Store**.
- Build tại máy (cần JDK 17+ và Android SDK có platform `android-35` + build-tools `35.0.1`):

```bash
npm run build:apk         # → android/build/HuscStudy.apk (tự sinh android/debug.keystore nếu chưa có)
```

## Triển khai bản máy chủ Node (Docker / Render / Railway / Fly)

Bản máy chủ đầy đủ cần **máy chủ Node.js chạy thường trực** và **thư mục ghi được** để lưu DB JSON, tệp tải lên và cache TTS — phù hợp khi muốn AI và TTS neural ổn định với API key hoặc lưu dữ liệu tập trung. Repo đã kèm sẵn:

- `Dockerfile` (Node 22 Alpine, cổng 3000, dữ liệu tại `/app/data`) và `.dockerignore`;
- `.github/workflows/ci.yml` để GitHub Actions tự kiểm tra kiểu dữ liệu, lint và build mỗi lần push;
- `.github/workflows/pages.yml` build bản tĩnh và deploy GitHub Pages;
- `.github/workflows/android.yml` build APK và đính kèm vào GitHub Release khi đẩy tag `v*`;
- `render.yaml` mẫu cho Render (có ổ đĩa gắn vào `/app/data`).

Chạy bằng Docker tại máy hoặc VPS:

```bash
docker build -t eduflow .
docker run -d --name huscstudy -p 3000:3000 -v husc-data:/app/data eduflow
```

Khi đưa lên host (Render, Railway, Fly.io, VPS…):

1. Trỏ tới repo GitHub và chọn deploy bằng **Dockerfile**.
2. Đặt `HUSC_DATA_DIR=/app/data` (hoặc thư mục bất kỳ trên ổ đĩa gắn ngoài) và **gắn ổ đĩa lưu trữ** vào đúng thư mục đó. Nếu host dùng ổ đĩa tạm (ephemeral), dữ liệu tài khoản/tài liệu sẽ mất sau mỗi lần deploy hoặc khởi động lại.
3. Khai báo `PORT` nếu host yêu cầu (Dockerfile tự dùng `$PORT`, mặc định `3000`).
4. Tuỳ chọn: đặt `NEXT_PUBLIC_APP_URL=https://<tên-miền-của-em>` và khoá TTS neural (Azure Speech, Google Cloud, OpenAI, ElevenLabs hoặc FPT.AI) nếu muốn giọng đọc tự nhiên hơn cho mọi người dùng.
5. `GET /` trả `200` có thể dùng làm đường dẫn kiểm tra sức khoẻ (health check).

Đưa mã nguồn lên GitHub (khi đã có repo trống và đã đăng nhập `git`):

```bash
git init
git add .
git commit -m "EduFlow: học tập theo một lộ trình liền mạch"
git branch -M main
git remote add origin https://github.com/<tài-khoản>/<tên-repo>.git
git push -u origin main
```

`data/`, `.next/`, `node_modules/` và các tệp `.env` đã nằm trong `.gitignore`, không bị đẩy lên GitHub.

## Cách hoạt động

1. **Khảo sát** (`/bat-dau`): gửi thông tin tới `POST /api/profile`. Hồ sơ được tạo mới và đặt cookie `husc_profile`; nếu là học sinh, phần ngành học không bắt buộc.
2. **Tải tài liệu** (`/thu-vien`): `POST /api/documents` kiểm tra định dạng (`pdf`, `docx`, `pptx`, `txt`), dung lượng, số trang PDF, chuẩn hoá văn bản, tách đoạn/bảng/công thức rồi soạn bài giảng.
3. **Học** (`/bai-hoc?id=<lessonId>`): bài giảng 5 bước, lớp học có bảng phấn/phụ đề/âm thanh, hỏi đáp, ghi chú; hoàn thành bài được ghi vào tiến độ.
4. **Kiểm tra** (`/kiem-tra?id=<lessonId>`): trả lời từng câu → `POST /api/attempts` chấm ngay và trả lời giải thích. Câu sai tự tạo lịch ôn sau 1 ngày.
5. **Ôn tập** (`/on-tap`): `GET /api/reviews/today` gom câu đến hạn theo chu kỳ 1/3/7 ngày; trả lời đúng giãn chu kỳ, đủ 7 ngày thì đánh dấu đã thuộc.
6. **Tiến độ & cài đặt** (`/tien-do`, `/cai-dat`): thống kê học tập, đổi hồ sơ/mục tiêu/giao diện/giọng đọc.

Các trang chi tiết dùng query (`?id=...`) thay cho route động để bản xuất tĩnh trên GitHub Pages chạy được mà không cần máy chủ; bản máy chủ cũng dùng chung đường dẫn này.

### Giọng đọc (TTS)

- **Mặc định không cần khoá:** Google Translate TTS (qua `/api/tts` trên bản máy chủ, hoặc gọi công khai trực tiếp trên bản tĩnh), có cache file trong `data/tts`. Với giọng thầy, bản máy chủ hạ tông nhẹ bằng `ffmpeg` (filter `rubberband`) nếu máy có `ffmpeg`.
- **Giọng neural tự nhiên hơn (tuỳ chọn):**
  - **Phía máy chủ:** đặt biến môi trường cho một trong các nhà cung cấp bên dưới, hoặc ép chọn bằng `TTS_PROVIDER`. Thứ tự tự chọn mặc định: Azure → Google Cloud → OpenAI → ElevenLabs → FPT.AI → Google. Khi nhà cung cấp lỗi, máy chủ tự quay về Google TTS và báo `fallbackFrom` (header `X-TTS-Provider`, `X-TTS-Voice`, `X-TTS-Fallback-From`).
  - **Phía trình duyệt (cả bản tĩnh lẫn bản máy chủ):** mở **Cài đặt → Giọng AI tự nhiên hơn**, chọn nhà cung cấp và dán khoá của riêng em. Cấu hình lưu trong `localStorage` (`eduflow-voice-ai`), chỉ nằm trên máy em; bấm *Nghe thử* để kiểm tra ngay, hoặc *Xoá cấu hình* để quay về giọng mặc định. Với ElevenLabs, bấm **Cài giọng Việt tự nhiên** (hoặc chỉ cần Lưu khi để trống voice ID): EduFlow tự thêm hai giọng Việt *Thầy Trung Caha* (`ueSxRO0nLF1bj93J2hVt`) và *Cô Kiều Linh* (`qByVAGjXwGlkcRDJoiHg`) vào tài khoản ElevenLabs của em, rồi lưu voice ID mới với model `eleven_turbo_v2_5`. Khoá ElevenLabs phải là API key bắt đầu bằng `sk_...` (không phải Key ID 64 ký tự), có quyền **Text to Speech** và **Voices (Read & Write)** (`voices_write`) để tự thêm giọng. **Lưu ý:** ElevenLabs chỉ cho tài khoản trả phí (Starter trở lên) dùng giọng thư viện (giọng Việt) qua API; gói Free gọi API sẽ nhận lỗi `paid_plan_required`. Với gói Free, bấm **Dùng giọng đa ngôn ngữ có sẵn** để dùng giọng premade *George* (`JBFqnCBsd6RMkjVDRZzb`) / *Sarah* (`EXAVITQu4vr4xnSDxMaL`) — đọc được tiếng Việt nhưng có thể còn dấu giọng tiếng Anh nhẹ. Tài khoản cũng cần còn chỗ trống trong giới hạn số giọng (`voice_limit`).
  - **Nhà cung cấp hỗ trợ:** Azure Speech (`vi-VN-NamMinhNeural` / `vi-VN-HoaiMyNeural`), Google Cloud TTS (`vi-VN-Neural2-D` / `vi-VN-Neural2-A`), OpenAI TTS (`onyx` / `nova`, `gpt-4o-mini-tts`), ElevenLabs (`eleven_turbo_v2_5` — model hỗ trợ tiếng Việt; giọng Việt tự cài như trên), FPT.AI (`leminh`, chỉ dùng phía máy chủ vì API bất đồng bộ).
- Khi nhà cung cấp neural lỗi (sai khoá, hết hạn mức, thiếu mạng), ứng dụng tự quay về Google TTS; nếu vẫn lỗi, trình duyệt đọc dự phòng bằng Web Speech API (nếu máy có giọng tiếng Việt).
- Không dùng Microsoft Edge TTS (dịch vụ đã bị chặn truy cập trái phép).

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
| `TTS_PROVIDER` | `auto` | `auto`, `azure`, `googlecloud`, `openai`, `elevenlabs`, `fpt`, hoặc `google` (ép dùng Google TTS miễn phí), `off` để tắt TTS máy chủ |
| `TTS_VOICE_THAY`, `TTS_VOICE_CO` | _(trống)_ | Ghi đè voice ID cho thầy Minh / cô My |
| `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` | _(trống)_ | Khoá & vùng Azure Speech (ví dụ `southeastasia`) |
| `GOOGLE_TTS_API_KEY` | _(trống)_ | Khoá Google Cloud Text-to-Speech |
| `TTS_OPENAI_API_KEY` (hoặc `OPENAI_API_KEY`) | _(trống)_ | Khoá OpenAI TTS; `TTS_OPENAI_MODEL` mặc định `gpt-4o-mini-tts` |
| `ELEVENLABS_API_KEY` | _(trống)_ | Khoá ElevenLabs TTS (API key `sk_...`, cần quyền `text_to_speech`; thêm `voices_write` nếu muốn tự thêm giọng từ thư viện); `ELEVENLABS_MODEL` mặc định `eleven_turbo_v2_5` (hỗ trợ tiếng Việt). Giọng thư viện (giọng Việt) qua API yêu cầu gói trả phí (Starter trở lên); muốn dùng phía máy chủ, thêm giọng trong tài khoản ElevenLabs rồi đặt `TTS_VOICE_THAY` / `TTS_VOICE_CO` |
| `FPT_API_KEY` | _(trống)_ | Khoá FPT.AI TTS (chỉ máy chủ); `FPT_TTS_MODEL` mặc định `leminh` |
| `NEXT_PUBLIC_APP_URL` | _(trống)_ | URL công khai khi chạy sau HTTPS/proxy |
| `NEXT_PUBLIC_HUSC_STATIC` | _(trống)_ | `1` khi build bản tĩnh (script `build:static` tự đặt) |
| `NEXT_PUBLIC_BASE_PATH` | `/huscstudy` (bản tĩnh) | Tiền tố đường dẫn khi deploy dưới thư mục con của GitHub Pages |

## Dữ liệu & quyền riêng tư

- **Bản tĩnh GitHub Pages / APK:** mọi dữ liệu (hồ sơ, tệp gốc, bài giảng, ghi chú, tiến độ) nằm trong IndexedDB `huscstudy-static` của trình duyệt/WebView trên máy em; không có máy chủ EduFlow nào nhận dữ liệu. Xoá hồ sơ trong **Cài đặt** hoặc xoá dữ liệu trang web sẽ xoá toàn bộ. Khi dùng AI, chỉ đoạn trích liên quan/câu hỏi được gửi tới endpoint AI công khai; nếu không kết nối được, mọi thứ xử lý cục bộ.
- **Bản máy chủ:** dữ liệu nằm ở `data/`: `data/db.json`, `data/uploads/`, `data/tts/`. Tệp gốc không được gửi nguyên vẹn cho dịch vụ AI: khi dùng AI, chỉ các đoạn trích liên quan (Hỏi thầy) hoặc bản tóm tắt có chọn lọc (Phân tích nội dung) được gửi tới nhà cung cấp AI đang cấu hình. Tương tự, khi bật TTS neural phía máy chủ, chỉ nội dung câu giảng được gửi tới nhà cung cấp TTS đã chọn. Đặt `AI_PROVIDER=off` hoặc `TTS_PROVIDER=off` nếu muốn tắt hoàn toàn các dịch vụ ngoài.
- **Khoá TTS neural nhập trong Cài đặt** chỉ lưu trong `localStorage` của trình duyệt em (`eduflow-voice-ai`), không gửi lên máy chủ EduFlow; trình duyệt gọi trực tiếp nhà cung cấp.
- Hồ sơ gắn với trình duyệt bằng cookie nhỏ `husc_profile`. Xoá cookie hoặc dùng thiết bị khác sẽ bắt đầu lại từ khảo sát.
- Muốn đặt lại toàn bộ ứng dụng: dừng máy chủ và xoá thư mục `data/` (ứng dụng sẽ tự tạo lại khi chạy).
- Có thể xoá hồ sơ hiện tại ngay trong **Cài đặt → Xoá hồ sơ & bắt đầu lại**.

## Cấu trúc thư mục chính

```
src/
  app/
    page.tsx                     Trang giới thiệu
    bat-dau/                     Khảo sát ngắn (không đăng nhập)
    (app)/                       Khu vực đã có hồ sơ (dữ liệu tải phía client qua API)
      thu-vien/                  Thư viện tài liệu
      tai-lieu/                  Chi tiết tài liệu (?id=), Ý chính nhanh & lộ trình
      bai-hoc/                   Lớp học (?id=&level=), kiểm tra ở kiem-tra/?id=
      kiem-tra/                  Phòng kiểm tra cuối bài
      on-tap/                    Ôn tập 1–3–7 ngày
      tien-do/                   Tiến độ học tập
      cai-dat/                   Cài đặt
    api/                         Các route API máy chủ (documents, lessons, attempts, reviews, notes, reports, stats, profile, tts…)
    not-found.tsx                Trang 404
  components/                    UI dùng chung, thầy Minh/cô My SVG, toast, Liquid Dock, IntroGate…
  lib/
    extract.ts / extract-browser.ts  Đọc PDF/DOCX/PPTX/TXT (máy chủ / trình duyệt)
    generator.ts                 Sinh bài giảng 5 bước + câu hỏi
    brief.ts                     Rút ý chính nhanh (TF-IDF + MMR, kèm trang nguồn)
    ai.ts                        Gọi nhà cung cấp AI (OpenAI-compatible / Gemini / keyless) + dự phòng
    qa-ai.ts                     Hỏi thầy bằng AI bám sát đoạn trích tài liệu
    analysis.ts                  AI phân tích nội dung + bản trích xuất cục bộ dự phòng
    static-store.ts              IndexedDB cho bản tĩnh
    static-api.ts                Cài đặt API cục bộ trong trình duyệt (bản GitHub Pages)
    static-client.ts             Chặn fetch /api/* → static-api khi chạy tĩnh
    paths.ts, tts-url.ts, runtime.ts  Đường dẫn query, TTS trực tiếp/qua máy chủ, cờ bản tĩnh
    tts.ts                       Máy chủ TTS đa nhà cung cấp + cache + fallback Google
    voice-client.ts              Gọi TTS neural trực tiếp từ trình duyệt bằng khoá người dùng
    quiz.ts, reviews.ts, progress.ts, profiles.ts, db.ts…
android/                         Vỏ WebView Android (MainActivity.java, manifest, res, debug.keystore)
scripts/                         build-static.mjs, serve-static.mjs, build-apk.mjs
.github/workflows/               ci.yml, pages.yml, android.yml
```

## Lưu ý & giới hạn

- PDF dạng ảnh quét (không có lớp văn bản) chưa có OCR nên sẽ báo lỗi/không trích được nội dung; PDF có lớp văn bản hoạt động bình thường.
- Với tài liệu quá ngắn hoặc chủ yếu là bảng biểu, bài giảng vẫn được tạo nhưng có thể ít ý hơn; bộ sinh ưu tiên câu văn hoàn chỉnh và bỏ các dòng rác của biểu mẫu/đề bài.
- Bộ sinh bài giảng/câu hỏi và ý chính vẫn là cục bộ, xác định (không phải mô hình ngôn ngữ lớn) nên câu hỏi điền khuyết có thể đơn giản hơn gia sư AI; mục tiêu là bám sát tài liệu, có trang nguồn và giải thích ngay.
- Mặc định khi chưa có khoá AI, EduFlow dùng endpoint miễn phí không cần khoá với giới hạn tần suất thấp (khoảng một lượt mỗi 45 giây cho mỗi mạng); lượt nào bị giới hạn sẽ tự rơi về bản cục bộ. Trên bản tĩnh GitHub Pages, AI keyless gọi trực tiếp từ trình duyệt nên còn phụ thuộc CORS/mạng của endpoint — fallback cục bộ luôn hoạt động. Để AI ổn định và nhanh hơn, nên chạy bản máy chủ và đặt một trong các khoá như `GEMINI_API_KEY` (có gói miễn phí) hoặc `OPENAI_API_KEY` trong `.env.local` / biến môi trường của host.
- Bản tĩnh không có máy chủ nên dữ liệu không đồng bộ giữa các thiết bị/trình duyệt; mỗi trình duyệt/ứng dụng có hồ sơ riêng. Tệp rất lớn hoặc nhiều tài liệu sẽ dùng dung lượng lưu trữ của trình duyệt.
- APK Android là vỏ WebView nên cần Internet để mở web GitHub Pages; dữ liệu học tập lưu trong WebView của app (xoá dữ liệu ứng dụng sẽ đặt lại).
- Cơ sở dữ liệu JSON phù hợp cho chạy thử/dùng cá nhân trên một máy chủ; chưa dành cho nhiều máy chủ ghi đồng thời.
- TTS mặc định (Google TTS / giọng trình duyệt) cần Internet; nếu muốn giọng tự nhiên hơn, cấu hình một nhà cung cấp neural phía máy chủ hoặc nhập khoá riêng trong Cài đặt.
