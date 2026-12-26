/**
 * Đóng gói APK EduFlow (WebView vỏ mỏng, Java thuần — không cần Gradle).
 *
 * Cách dùng: `npm run build:apk`
 * Yêu cầu: JDK 17+ (java, javac, keytool, jar) và Android SDK (platform + build-tools).
 * SDK tìm theo ANDROID_HOME / ANDROID_SDK_ROOT hoặc vị trí mặc định của Android Studio.
 *
 * Kết quả: android/build/HuscStudy.apk (giữ tên tệp cũ để link tải Releases không vỡ; ký bằng khóa debug cố định android/debug.keystore,
 * tự sinh ở lần build đầu nếu chưa có — đủ để cài trực tiếp/sideload, không dùng cho Play Store).
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const androidDir = path.join(root, "android");
const buildDir = path.join(androidDir, "build");
const resDir = path.join(androidDir, "res");
const srcDir = path.join(androidDir, "src");
const manifest = path.join(androidDir, "AndroidManifest.xml");
const keystore = path.join(androidDir, "debug.keystore");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));

const MIN_SDK = 24;
const TARGET_SDK = 35;
const KEY_ALIAS = "androiddebugkey";
const KEY_PASS = "android";

const isWin = process.platform === "win32";
const exe = (name) => (isWin ? `${name}.exe` : name);

function fail(message) {
  console.error(`\n✗ ${message}`);
  process.exit(1);
}

function run(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, { stdio: "inherit", cwd: opts.cwd ?? root, env: process.env });
  if (res.error) fail(`Không chạy được ${cmd}: ${res.error.message}`);
  if (res.status !== 0) fail(`${path.basename(cmd)} thất bại (mã ${res.status}).`);
}

function capture(cmd, args) {
  const res = spawnSync(cmd, args, { encoding: "utf8" });
  if (res.error || res.status !== 0) return null;
  return (res.stdout || "").trim();
}

function firstExisting(candidates) {
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  return null;
}

/* ── 1. Tìm Android SDK ── */
function findSdk() {
  const home = os.homedir();
  const candidates = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Android", "Sdk"),
    path.join(home, "AppData", "Local", "Android", "Sdk"),
    path.join(home, "Library", "Android", "sdk"),
    path.join(home, "Android", "Sdk"),
    "/usr/local/lib/android/sdk",
    "/opt/android-sdk",
  ];
  for (const dir of candidates) {
    if (dir && fs.existsSync(path.join(dir, "platforms")) && fs.existsSync(path.join(dir, "build-tools"))) {
      return dir;
    }
  }
  fail(
    "Không tìm thấy Android SDK. Hãy đặt ANDROID_HOME hoặc cài Android SDK (platform + build-tools).",
  );
}

function versionKey(name) {
  return name
    .split(/[^0-9]+/)
    .filter(Boolean)
    .map(Number);
}
function pickHighest(dir, names) {
  return names
    .filter((n) => fs.existsSync(path.join(dir, n)))
    .sort((a, b) => {
      const ka = versionKey(a);
      const kb = versionKey(b);
      for (let i = 0; i < Math.max(ka.length, kb.length); i++) {
        if ((ka[i] ?? 0) !== (kb[i] ?? 0)) return (kb[i] ?? 0) - (ka[i] ?? 0);
      }
      return 0;
    })[0];
}

const sdk = findSdk();
const buildToolsRoot = path.join(sdk, "build-tools");
const platformsRoot = path.join(sdk, "platforms");
const btName = pickHighest(buildToolsRoot, fs.readdirSync(buildToolsRoot));
const btDir = path.join(buildToolsRoot, btName);
const aapt2 = path.join(btDir, exe("aapt2"));
const zipalign = path.join(btDir, exe("zipalign"));
const d8Jar = firstExisting([
  path.join(btDir, "lib", "d8.jar"),
  path.join(btDir, "lib", "d8.jar"),
]);
const apksignerJar = path.join(btDir, "lib", "apksigner.jar");
for (const [label, p] of [
  ["aapt2", aapt2],
  ["zipalign", zipalign],
  ["d8.jar", d8Jar],
  ["apksigner.jar", apksignerJar],
]) {
  if (!p || !fs.existsSync(p)) fail(`Thiếu ${label} trong build-tools ${btName} (${btDir}).`);
}

let platformName = pickHighest(platformsRoot, fs.readdirSync(platformsRoot).filter((n) => n.startsWith("android-")));
let androidJar = platformName ? path.join(platformsRoot, platformName, "android.jar") : null;
if (!androidJar || !fs.existsSync(androidJar)) {
  // fallback: nếu có đúng android-35 thì dùng, ngược lại báo lỗi
  androidJar = firstExisting([path.join(platformsRoot, `android-${TARGET_SDK}`, "android.jar")]);
  if (!androidJar) fail(`Thiếu android.jar (cần platform android-${TARGET_SDK}). Hãy cài qua sdkmanager.`);
  platformName = `android-${TARGET_SDK}`;
}
const targetSdk = Math.min(TARGET_SDK, Number(platformName.replace("android-", "")) || TARGET_SDK);

/* ── 2. Tìm JDK ── */
function findJdkTool(tool) {
  const fromHome = process.env.JAVA_HOME
    ? path.join(process.env.JAVA_HOME, "bin", exe(tool))
    : null;
  if (fromHome && fs.existsSync(fromHome)) return fromHome;
  const fromPath = capture(isWin ? "where" : "which", [tool]);
  if (fromPath) {
    const first = fromPath.split(/\r?\n/)[0].trim();
    if (first && fs.existsSync(first)) return first;
  }
  return exe(tool); // để spawn tự báo lỗi rõ ràng nếu thiếu
}
const java = findJdkTool("java");
const javac = findJdkTool("javac");
const keytool = findJdkTool("keytool");
const jar = findJdkTool("jar");

console.log(`→ Android SDK: ${sdk}`);
console.log(`  platform: ${platformName} (targetSdk ${targetSdk}), build-tools: ${btName}`);

/* ── 3. Khoá ký debug cố định ── */
if (!fs.existsSync(keystore)) {
  console.log("→ Tạo khóa ký debug android/debug.keystore…");
  run(keytool, [
    "-genkeypair",
    "-v",
    "-keystore",
    keystore,
    "-storepass",
    KEY_PASS,
    "-alias",
    KEY_ALIAS,
    "-keypass",
    KEY_PASS,
    "-keyalg",
    "RSA",
    "-keysize",
    "2048",
    "-validity",
    "10000",
    "-dname",
    "CN=EduFlow Debug, OU=EduFlow, O=EduFlow, L=Ha Noi, ST=Ha Noi, C=VN",
  ]);
}

/* ── 4. Biên dịch tài nguyên (aapt2) ── */
fs.rmSync(buildDir, { recursive: true, force: true });
fs.mkdirSync(path.join(buildDir, "gen"), { recursive: true });
fs.mkdirSync(path.join(buildDir, "classes"), { recursive: true });
fs.mkdirSync(path.join(buildDir, "dex"), { recursive: true });

const versionName = pkg.version || "1.0.0";
const versionCode = (() => {
  if (process.env.ANDROID_VERSION_CODE) return Number(process.env.ANDROID_VERSION_CODE) || 1;
  const nums = versionName.split(".").map((n) => Number(n) || 0);
  return (nums[0] ?? 1) * 10000 + (nums[1] ?? 0) * 100 + (nums[2] ?? 0);
})();

const resZip = path.join(buildDir, "res.zip");
console.log("→ aapt2 compile…");
run(aapt2, ["compile", "--dir", resDir, "-o", resZip]);

const baseApk = path.join(buildDir, "base.apk");
console.log("→ aapt2 link…");
run(aapt2, [
  "link",
  "-o",
  baseApk,
  "-I",
  androidJar,
  "--manifest",
  manifest,
  resZip,
  "--java",
  path.join(buildDir, "gen"),
  "--min-sdk-version",
  String(MIN_SDK),
  "--target-sdk-version",
  String(targetSdk),
  "--version-code",
  String(versionCode),
  "--version-name",
  versionName,
  "--auto-add-overlay",
]);

/* ── 5. Biên dịch Java + dex ── */
function collectJava(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectJava(full, out);
    else if (entry.name.endsWith(".java")) out.push(full);
  }
  return out;
}
const javaFiles = [...collectJava(srcDir), ...collectJava(path.join(buildDir, "gen"))];
const classesDir = path.join(buildDir, "classes");
console.log(`→ javac (${javaFiles.length} tệp)…`);
run(javac, [
  "-encoding",
  "UTF-8",
  "-source",
  "8",
  "-target",
  "8",
  "-bootclasspath",
  androidJar,
  "-classpath",
  androidJar,
  "-d",
  classesDir,
  ...javaFiles,
]);

const classesJar = path.join(buildDir, "classes.jar");
run(jar, ["--create", "--file", classesJar, "-C", classesDir, "."]);

console.log("→ d8 (dex)…");
run(java, [
  "-cp",
  d8Jar,
  "com.android.tools.r8.D8",
  "--release",
  "--lib",
  androidJar,
  "--min-api",
  String(MIN_SDK),
  "--output",
  path.join(buildDir, "dex"),
  classesJar,
]);

const dexFile = path.join(buildDir, "dex", "classes.dex");
if (!fs.existsSync(dexFile)) fail("d8 không tạo được classes.dex.");

/* ── 6. Đóng gói dex vào APK, căn chỉnh, ký ── */
console.log("→ Đóng gói classes.dex vào APK…");
run(jar, ["--update", "--file", baseApk, "-C", path.join(buildDir, "dex"), "classes.dex"]);

const alignedApk = path.join(buildDir, "aligned.apk");
console.log("→ zipalign…");
run(zipalign, ["-f", "-p", "4", baseApk, alignedApk]);

const outApk = path.join(buildDir, "HuscStudy.apk");
console.log("→ apksigner sign…");
run(java, [
  "-jar",
  apksignerJar,
  "sign",
  "--ks",
  keystore,
  "--ks-pass",
  `pass:${KEY_PASS}`,
  "--key-pass",
  `pass:${KEY_PASS}`,
  "--ks-key-alias",
  KEY_ALIAS,
  "--out",
  outApk,
  alignedApk,
]);

console.log("→ apksigner verify…");
run(java, ["-jar", apksignerJar, "verify", "--print-certs", outApk]);

const sizeMb = (fs.statSync(outApk).size / (1024 * 1024)).toFixed(2);
console.log(`\n✓ APK: ${outApk} (${sizeMb} MB, phiên bản ${versionName})`);
