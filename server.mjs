import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import dns from "node:dns";
import { fileURLToPath } from "node:url";

dns.setDefaultResultOrder("ipv4first");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3456);
const HOST = process.env.HOST || "0.0.0.0";

const PUBLIC_DIR = path.join(__dirname, "public");
const DATA_DIR = path.join(__dirname, "data");
const UPLOADS_DIR = path.join(__dirname, "uploads");

const STORE_JSON = path.join(DATA_DIR, "store.json");
const ADMIN_JSON = path.join(DATA_DIR, "admin.json");

for (const dir of [PUBLIC_DIR, DATA_DIR, UPLOADS_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

// Default Owner Admin account (no public registration)
const DEFAULT_ADMIN_USER = process.env.ADMIN_USER || "NguyenManhDung";
const DEFAULT_ADMIN_PASS = process.env.ADMIN_PASS || "NguyenManhDung2008()";

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, keyHex] = String(storedHash || "").split(":");
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derived = crypto.scryptSync(password, salt, 64);
  return keyBuf.length === derived.length && crypto.timingSafeEqual(keyBuf, derived);
}

if (!fs.existsSync(ADMIN_JSON)) {
  fs.writeFileSync(
    ADMIN_JSON,
    JSON.stringify(
      {
        sessionSecret: crypto.randomBytes(32).toString("hex"),
        admins: [
          {
            username: DEFAULT_ADMIN_USER,
            passwordHash: hashPassword(DEFAULT_ADMIN_PASS),
            isOwner: true,
            createdAt: new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })
          }
        ]
      },
      null,
      2
    ),
    "utf8"
  );
}

const SUPABASE_URL = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const SUPABASE_BUCKET = process.env.SUPABASE_BUCKET || "class-fund-files";
const USE_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_KEY);

let memoryAdminCache = null;
let memoryStoreCache = null;

async function supabaseKvGet(key) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/app_kv?key=eq.${encodeURIComponent(key)}&select=value`, {
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
  });
  if (!res.ok) throw new Error(`Supabase KV read failed (${res.status})`);
  const rows = await res.json();
  return rows[0]?.value ?? null;
}

async function supabaseKvSet(key, value) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/app_kv`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates"
    },
    body: JSON.stringify({ key, value, updated_at: new Date().toISOString() })
  });
  if (!res.ok) {
    console.error("Supabase KV write error:", res.status, await res.text());
  }
}

async function saveUploadedFile(fileName, buffer, contentType = "application/octet-stream") {
  if (USE_SUPABASE) {
    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${SUPABASE_BUCKET}/${encodeURIComponent(fileName)}`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        "Content-Type": contentType,
        "x-upsert": "true"
      },
      body: buffer
    });
    if (!res.ok) {
      throw new Error(`Không thể lưu tệp lên Supabase Storage (${res.status}).`);
    }
    return `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_BUCKET}/${encodeURIComponent(fileName)}`;
  }
  fs.writeFileSync(path.join(UPLOADS_DIR, fileName), buffer);
  return `/uploads/${fileName}`;
}

async function deleteUploadedFile(fileUrl) {
  if (!fileUrl) return;
  try {
    const publicPrefix = `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_BUCKET}/`;
    if (USE_SUPABASE && fileUrl.startsWith(publicPrefix)) {
      const objName = decodeURIComponent(fileUrl.slice(publicPrefix.length));
      await fetch(`${SUPABASE_URL}/storage/v1/object/${SUPABASE_BUCKET}/${encodeURIComponent(objName)}`, {
        method: "DELETE",
        headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
      });
    } else if (fileUrl.startsWith("/uploads/")) {
      const rel = path.basename(fileUrl);
      const localPath = path.join(UPLOADS_DIR, rel);
      if (fs.existsSync(localPath)) fs.unlinkSync(localPath);
    }
  } catch (err) {
    console.error("Cleanup file error:", err.message);
  }
}

function readAdminConfig() {
  if (USE_SUPABASE && memoryAdminCache) return memoryAdminCache;
  const cfg = JSON.parse(fs.readFileSync(ADMIN_JSON, "utf8"));
  if (!Array.isArray(cfg.admins) && cfg.username) {
    return {
      sessionSecret: cfg.sessionSecret,
      admins: [{ username: cfg.username, passwordHash: cfg.passwordHash, isOwner: true }]
    };
  }
  return cfg;
}

function writeAdminConfig(cfg) {
  memoryAdminCache = cfg;
  fs.writeFileSync(ADMIN_JSON, JSON.stringify(cfg, null, 2), "utf8");
  if (USE_SUPABASE) {
    supabaseKvSet("admins", cfg).catch((e) => console.error(e));
  }
}

// Initialize store.json with a default list and the existing root/default link
function initStore() {
  if (fs.existsSync(STORE_JSON)) return;
  const now = new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
  const initialStore = {
    lists: [
      {
        id: "list-default",
        name: "Đóng Quỹ Lớp HYUTE (Mặc định)",
        description: "Được tạo bởi Nguyễn Mạnh Dũng - Sinh viên ĐHCNKTHY (HYUTE)",
        logoUrl: "/nmd_logo.jpg",
        defaultAmount: 100000,
        studentIdPrefix: "",
        studentIdSuffixDigits: 3,
        googleSheetWebhookUrl: process.env.GOOGLE_SHEET_WEBHOOK_URL || "",
        qrImageUrl: "",
        bankBin: "",
        bankAccount: "",
        accountOwner: "",
        enableDynamicQr: false,
        momoPhone: "",
        momoOwner: "",
        momoQrUrl: "",
        thirdPartyApp: "Ví MoMo",
        createdAt: now
      }
    ],
    links: [
      {
        id: "link-default",
        slug: "quy-lop-hyute",
        listId: "list-default",
        label: "Link chính (Trang chủ & /pay/quy-lop-hyute)",
        isPrimary: true,
        active: true,
        createdAt: now
      }
    ],
    submissions: [],
    rosters: {},
    expenses: [],
    bankWebhookSecret: process.env.BANK_WEBHOOK_SECRET || "",
    telegram: { botToken: "", chatId: "", autoDailySummary: false, lastSummaryDate: "" }
  };
  fs.writeFileSync(STORE_JSON, JSON.stringify(initialStore, null, 2), "utf8");
}

initStore();

function readStore() {
  if (USE_SUPABASE && memoryStoreCache) return memoryStoreCache;
  try {
    const raw = JSON.parse(fs.readFileSync(STORE_JSON, "utf8"));
    return {
      lists: Array.isArray(raw.lists) ? raw.lists : [],
      links: Array.isArray(raw.links) ? raw.links : [],
      submissions: Array.isArray(raw.submissions) ? raw.submissions : [],
      rosters: raw.rosters && typeof raw.rosters === "object" ? raw.rosters : {},
      expenses: Array.isArray(raw.expenses) ? raw.expenses : [],
      bankWebhookSecret: raw.bankWebhookSecret || process.env.BANK_WEBHOOK_SECRET || "",
      telegram: raw.telegram && typeof raw.telegram === "object" ? raw.telegram : { botToken: "", chatId: "", autoDailySummary: false, lastSummaryDate: "" }
    };
  } catch {
    return { lists: [], links: [], submissions: [], rosters: {}, expenses: [], bankWebhookSecret: "", telegram: {} };
  }
}

function writeStore(store) {
  memoryStoreCache = store;
  fs.writeFileSync(STORE_JSON, JSON.stringify(store, null, 2), "utf8");
  if (USE_SUPABASE) {
    supabaseKvSet("store", store).catch((e) => console.error(e));
  }
}

async function bootstrapPersistence() {
  if (!USE_SUPABASE) return;
  try {
    const remoteAdmin = await supabaseKvGet("admins");
    if (remoteAdmin && Array.isArray(remoteAdmin.admins)) {
      memoryAdminCache = remoteAdmin;
    } else {
      memoryAdminCache = readAdminConfig();
      await supabaseKvSet("admins", memoryAdminCache);
    }

    const remoteStore = await supabaseKvGet("store");
    if (remoteStore && Array.isArray(remoteStore.lists)) {
      memoryStoreCache = remoteStore;
    } else {
      memoryStoreCache = readStore();
      await supabaseKvSet("store", memoryStoreCache);
    }
    console.log("Supabase persistence connected (app_kv + Storage).");
  } catch (err) {
    console.error("Supabase bootstrap failed, falling back to local files:", err.message);
  }
}

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
  ".csv": "text/csv; charset=utf-8"
};

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...extraHeaders
  });
  res.end(JSON.stringify(payload));
}

function readBody(req, maxBytes = 25 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let total = 0;
    let settled = false;
    const chunks = [];
    req.on("data", (chunk) => {
      if (settled) return;
      total += chunk.length;
      if (total > maxBytes) {
        settled = true;
        reject(new Error("Dữ liệu vượt quá giới hạn 25MB."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (!settled) {
        settled = true;
        resolve(Buffer.concat(chunks).toString("utf8"));
      }
    });
    req.on("error", (err) => {
      if (!settled) {
        settled = true;
        reject(err);
      }
    });
  });
}

function parseCookies(req) {
  const header = req.headers.cookie || "";
  const cookies = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx > -1) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      cookies[k] = v;
    }
  }
  return cookies;
}

function createSessionToken(username, secret) {
  const exp = Date.now() + 24 * 60 * 60 * 1000; // 24h
  const payload = Buffer.from(JSON.stringify({ username, exp })).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifySessionToken(token, secret) {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  if (sig !== expected) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.exp || Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

function getAuthenticatedAdmin(req) {
  const adminCfg = readAdminConfig();
  const cookies = parseCookies(req);
  return verifySessionToken(cookies.hyute_admin, adminCfg.sessionSecret);
}

function sanitizeFileName(name) {
  return String(name || "bill")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(0, 80);
}

function slugify(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

function csvEscape(value) {
  const str = String(value ?? "");
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

async function sendTelegramNotification(botToken, chatId, list, entry, origin) {
  if (!botToken || !chatId) return { sent: false, reason: "not_configured" };
  try {
    const fullBillUrl = entry.billPath?.startsWith("http") ? entry.billPath : `${origin}${entry.billPath || ""}`;
    const receiptUrl = `${origin}/receipt/${encodeURIComponent(entry.id)}`;
    const text = [
      `💰 CÓ NGƯỜI VỪA ĐÓNG TIỀN`,
      `• Danh sách: ${list.name}`,
      `• Họ và tên: ${entry.fullName}`,
      `• Mã SV: ${entry.studentId}`,
      `• SĐT: ${entry.phone || "—"}`,
      `• Ngân hàng/Ví: ${entry.bankName}`,
      `• Số TK: ${entry.accountNumber}`,
      `• Số tiền: ${new Intl.NumberFormat("vi-VN").format(entry.amount || 0)} đ`,
      `• Ghi chú: ${entry.note || "—"}`,
      `• Trạng thái: ${entry.status || "Đang xác nhận"}`,
      `• Thời gian: ${entry.timestamp}`,
      `• Biên nhận: ${receiptUrl}`,
      `• Ảnh bill: ${fullBillUrl}`
    ].join("\n");

    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text })
    });
    return { sent: res.ok, status: res.status };
  } catch (err) {
    return { sent: false, reason: err.message };
  }
}

async function syncToGoogleSheet(webhookUrl, entry, origin) {
  if (!webhookUrl) return { synced: false, reason: "not_configured" };
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...entry,
        billUrl: entry.billPath ? `${origin}${entry.billPath}` : ""
      }),
      signal: controller.signal
    });
    clearTimeout(timer);
    return { synced: response.ok, status: response.status };
  } catch (err) {
    return { synced: false, reason: err.message };
  }
}

function serveStaticFile(res, filePath) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
}

function findPublicQrFallback() {
  for (const name of ["qr.png", "qr.jpg", "qr.jpeg", "qr.webp"]) {
    if (fs.existsSync(path.join(PUBLIC_DIR, name))) return `/${name}`;
  }
  return "";
}

async function buildAndSendTelegramSummary(store, listId = "") {
  const tgToken = store.telegram?.botToken || process.env.TELEGRAM_BOT_TOKEN || "";
  const tgChatId = store.telegram?.chatId || process.env.TELEGRAM_CHAT_ID || "";
  if (!tgToken || !tgChatId) return { sent: false, reason: "not_configured" };

  const targetLists = listId ? store.lists.filter((l) => l.id === listId) : store.lists;
  const subs = listId ? store.submissions.filter((s) => s.listId === listId) : store.submissions;
  const exps = listId ? store.expenses.filter((e) => e.listId === listId) : store.expenses;

  const totalIncome = subs.reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
  const totalExpense = exps.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const confirmedCount = subs.filter((s) => s.status === "Đã xác nhận").length;
  const pendingCount = subs.length - confirmedCount;

  const lines = [
    `📊 BÁO CÁO TỔNG KẾT QUỸ NMD PAY`,
    `• Đợt thu: ${targetLists.map((l) => l.name).join(", ") || "Tất cả"}`,
    `• Tổng lượt nộp: ${subs.length} SV (${confirmedCount} đã xác nhận · ${pendingCount} đang chờ)`,
    `• Tổng thu: ${new Intl.NumberFormat("vi-VN").format(totalIncome)} đ`,
    `• Tổng chi: ${new Intl.NumberFormat("vi-VN").format(totalExpense)} đ`,
    `• Số dư còn lại: ${new Intl.NumberFormat("vi-VN").format(totalIncome - totalExpense)} đ`
  ];

  for (const l of targetLists) {
    const roster = Array.isArray(store.rosters?.[l.id]) ? store.rosters[l.id] : [];
    if (roster.length > 0) {
      const paidIds = new Set(
        store.submissions
          .filter((s) => s.listId === l.id)
          .map((s) => String(s.studentId || "").trim().toLowerCase())
      );
      const unpaid = roster.filter((r) => !paidIds.has(String(r.studentId || "").trim().toLowerCase()));
      lines.push(`• [${l.name}] Tiến độ lớp: ${roster.length - unpaid.length}/${roster.length} SV (Còn thiếu ${unpaid.length} bạn)`);
      if (unpaid.length > 0) {
        const preview = unpaid.slice(0, 12).map((u) => `${u.studentId} (${u.fullName})`).join(", ");
        lines.push(`  → Chưa đóng: ${preview}${unpaid.length > 12 ? ` ... (+${unpaid.length - 12} bạn)` : ""}`);
      }
    }
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: tgChatId, text: lines.join("\n") })
    });
    return { sent: res.ok, status: res.status };
  } catch (err) {
    return { sent: false, reason: err.message };
  }
}

let lastSupabasePingAt = 0;

const server = http.createServer(async (req, res) => {
  try {
  const reqUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const pathname = decodeURIComponent(reqUrl.pathname);

  if (req.method === "GET" && pathname === "/health") {
    let supabaseAlive = !USE_SUPABASE;
    if (USE_SUPABASE) {
      const now = Date.now();
      if (now - lastSupabasePingAt > 10 * 60 * 1000) {
        lastSupabasePingAt = now;
        try {
          await supabaseKvGet("store");
          supabaseAlive = true;
        } catch {
          supabaseAlive = false;
        }
      } else {
        supabaseAlive = true;
      }
    }
    const store = readStore();
    if (store.telegram?.autoDailySummary) {
      const vnDate = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
      const vnHour = Number(new Date().toLocaleString("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", hour12: false }));
      if (vnHour >= 20 && store.telegram.lastSummaryDate !== vnDate) {
        store.telegram.lastSummaryDate = vnDate;
        writeStore(store);
        buildAndSendTelegramSummary(store).catch(() => {});
      }
    }
    return sendJson(res, 200, { status: "ok", uptime: process.uptime(), supabaseAlive });
  }

  // ==================== PUBLIC PAYMENT ROUTES ====================
  if (req.method === "GET" && pathname.startsWith("/api/public/link")) {
    const slugParam = reqUrl.searchParams.get("slug") || "";
    const store = readStore();
    const link = slugParam
      ? store.links.find((l) => l.slug === slugParam)
      : store.links.find((l) => l.isPrimary && l.active) || store.links.find((l) => l.active);

    if (!link || !link.active) {
      return sendJson(res, 404, {
        ok: false,
        error: "Đường link đóng quỹ này không tồn tại hoặc đã bị Admin xóa/tạm khóa."
      });
    }

    const list = store.lists.find((item) => item.id === link.listId);
    if (!list) {
      return sendJson(res, 404, {
        ok: false,
        error: "Danh sách đóng quỹ gắn với link này không còn tồn tại."
      });
    }

    if (link.expiresAt && new Date(link.expiresAt).getTime() < Date.now()) {
      return sendJson(res, 403, {
        ok: false,
        error: "Đường link đóng quỹ này đã hết hạn truy cập."
      });
    }

    const linkSubsCount = store.submissions.filter((s) => s.linkSlug === link.slug).length;
    if (link.maxSubmissions && linkSubsCount >= Number(link.maxSubmissions)) {
      return sendJson(res, 403, {
        ok: false,
        error: "Đường link đóng quỹ này đã đạt giới hạn số lượt nộp."
      });
    }

    const listSubs = store.submissions.filter((s) => s.listId === list.id);
    const totalAmount = listSubs.reduce((sum, s) => sum + (Number(s.amount) || 0), 0);

    return sendJson(res, 200, {
      ok: true,
      link: { id: link.id, slug: link.slug, label: link.label },
      list: {
        id: list.id,
        name: list.name,
        description: !list.description || list.description === "Trường ĐH Sư phạm Kỹ thuật Hưng Yên (HYUTE)" ? "Được tạo bởi Nguyễn Mạnh Dũng - Sinh viên ĐHCNKTHY (HYUTE)" : list.description,
        logoUrl: !list.logoUrl || list.logoUrl === "/hyute_logo.jpg" ? "/nmd_logo.jpg" : list.logoUrl,
        defaultAmount: list.defaultAmount || 100000,
        studentIdPrefix: list.studentIdPrefix || "",
        studentIdSuffixDigits: Number(list.studentIdSuffixDigits) || 3,
        qrImageUrl: list.qrImageUrl || findPublicQrFallback(),
        bankBin: list.bankBin || "",
        bankAccount: list.bankAccount || "",
        accountOwner: list.accountOwner || "",
        enableDynamicQr: Boolean(list.enableDynamicQr && list.bankBin && list.bankAccount),
        momoPhone: list.momoPhone || "",
        momoOwner: list.momoOwner || "",
        momoQrUrl: list.momoQrUrl || "",
        thirdPartyApp: list.thirdPartyApp || "Ví MoMo"
      },
      stats: {
        count: listSubs.length,
        totalAmount,
        recent: listSubs.slice(0, 4).map((s) => ({
          fullName: s.fullName,
          studentId: s.studentId,
          amount: s.amount
        }))
      }
    });
  }

  if (req.method === "POST" && pathname === "/api/public/submit") {
    try {
      const raw = await readBody(req);
      const data = JSON.parse(raw || "{}");
      const store = readStore();

      const slugParam = String(data.slug || "").trim();
      const link = slugParam
        ? store.links.find((l) => l.slug === slugParam)
        : store.links.find((l) => l.isPrimary && l.active) || store.links.find((l) => l.active);

      if (!link || !link.active) {
        return sendJson(res, 403, {
          ok: false,
          error: "Link đóng quỹ này đã bị xóa hoặc tạm khóa bởi Admin."
        });
      }

      const list = store.lists.find((item) => item.id === link.listId);
      if (!list) {
        return sendJson(res, 404, { ok: false, error: "Không tìm thấy danh sách đóng quỹ." });
      }
      if (link.expiresAt && new Date(link.expiresAt).getTime() < Date.now()) {
        return sendJson(res, 403, { ok: false, error: "Đường link đóng quỹ này đã hết hạn." });
      }
      const linkSubsCount = store.submissions.filter((s) => s.linkSlug === link.slug).length;
      if (link.maxSubmissions && linkSubsCount >= Number(link.maxSubmissions)) {
        return sendJson(res, 403, { ok: false, error: "Đường link đóng quỹ này đã đủ số lượt nộp tối đa." });
      }

      const fullName = String(data.fullName || "").trim();
      const studentId = String(data.studentId || "").trim();
      const phone = String(data.phone || "").trim();
      const bankName = String(data.bankName || "").trim();
      const accountNumber = String(data.accountNumber || "").trim();
      const amount = Number(data.amount || 0);
      const note = String(data.note || "").trim();
      const confirmed = Boolean(data.confirmed);

      if (!fullName || !studentId || !phone || !bankName || !accountNumber) {
        return sendJson(res, 400, {
          ok: false,
          error: "Vui lòng điền đầy đủ Họ tên, Mã sinh viên, Số điện thoại, Ngân hàng/Ví và Số tài khoản."
        });
      }
      if (!/^\+?\d{9,12}$/.test(phone.replace(/\s+/g, ""))) {
        return sendJson(res, 400, {
          ok: false,
          error: "Số điện thoại không hợp lệ (cần 9–12 chữ số)."
        });
      }

      const cleanedFullName = fullName.replace(/\s+/g, " ").trim();
      if (!/^\p{L}+(?: \p{L}+)*$/u.test(cleanedFullName)) {
        return sendJson(res, 400, {
          ok: false,
          error: "Họ và tên không hợp lệ: chỉ được nhập chữ cái, không chứa số hoặc ký tự đặc biệt."
        });
      }

      const msvPrefix = String(list.studentIdPrefix || "").trim();
      const msvDigits = Number(list.studentIdSuffixDigits) || 3;
      if (msvPrefix) {
        const escapedPrefix = msvPrefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const msvRegex = new RegExp(`^${escapedPrefix}\\d{${msvDigits}}$`);
        if (!msvRegex.test(studentId)) {
          return sendJson(res, 400, {
            ok: false,
            error: `Mã sinh viên không hợp lệ. Bắt buộc bắt đầu bằng "${msvPrefix}" và theo sau đúng ${msvDigits} chữ số (ví dụ: ${msvPrefix}${"0".repeat(Math.max(0, msvDigits - 1))}1).`
          });
        }
      }

      const normName = fullName.replace(/\s+/g, " ").toLowerCase();
      const normMsv = studentId.replace(/\s+/g, "").toLowerCase();
      const existingInList = store.submissions.filter((s) => s.listId === list.id);

      if (existingInList.some((s) => String(s.studentId || "").replace(/\s+/g, "").toLowerCase() === normMsv)) {
        return sendJson(res, 409, {
          ok: false,
          error: `Mã sinh viên "${studentId}" đã đóng quỹ trong danh sách này rồi. Mỗi sinh viên chỉ được điền 1 lần.`
        });
      }
      if (existingInList.some((s) => String(s.fullName || "").replace(/\s+/g, " ").trim().toLowerCase() === normName)) {
        return sendJson(res, 409, {
          ok: false,
          error: `Họ và tên "${fullName}" đã tồn tại trong danh sách này rồi. Mỗi người chỉ được điền 1 lần.`
        });
      }
      const fixedAmount = Number(list.defaultAmount) || 100000;
      if (amount !== fixedAmount) {
        return sendJson(res, 400, {
          ok: false,
          error: `Số tiền đóng bắt buộc phải đúng ${fixedAmount.toLocaleString("vi-VN")} đ theo quy định của Admin.`
        });
      }
      if (!confirmed) {
        return sendJson(res, 400, {
          ok: false,
          error: "Bạn cần tích chọn cam kết thông tin chính xác trước khi xác nhận."
        });
      }
      if (!data.billBase64 || !data.billFileName) {
        return sendJson(res, 400, { ok: false, error: "Vui lòng tải lên ảnh hoặc tệp bill chuyển khoản." });
      }

      const base64Match = String(data.billBase64).match(/^data:([^;]+);base64,(.+)$/);
      const base64Content = base64Match ? base64Match[2] : String(data.billBase64);
      const fileBuffer = Buffer.from(base64Content, "base64");
      if (fileBuffer.length === 0 || fileBuffer.length > 10 * 1024 * 1024) {
        return sendJson(res, 400, { ok: false, error: "Tệp bill không hợp lệ hoặc vượt quá 10MB." });
      }

      const safeOrigName = sanitizeFileName(data.billFileName);
      const storedName = `${Date.now()}_${sanitizeFileName(studentId)}_${safeOrigName}`;
      const mimeType = base64Match ? base64Match[1] : "application/octet-stream";
      const billUrl = await saveUploadedFile(storedName, fileBuffer, mimeType);

      const entry = {
        id: `QL-${Date.now()}`,
        listId: list.id,
        linkSlug: link.slug,
        timestamp: new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }),
        fullName,
        studentId,
        phone,
        bankName,
        accountNumber,
        amount,
        note,
        confirmed,
        status: "Đang xác nhận",
        billFileName: data.billFileName,
        billPath: billUrl
      };

      store.submissions.unshift(entry);
      writeStore(store);

      const origin = `${req.headers["x-forwarded-proto"] || "http"}://${req.headers.host || `localhost:${PORT}`}`;
      const sheetSync = await syncToGoogleSheet(list.googleSheetWebhookUrl, entry, origin);
      const tgToken = store.telegram?.botToken || process.env.TELEGRAM_BOT_TOKEN || "";
      const tgChatId = store.telegram?.chatId || process.env.TELEGRAM_CHAT_ID || "";
      const telegramNotify = await sendTelegramNotification(tgToken, tgChatId, list, entry, origin);

      return sendJson(res, 200, { ok: true, entry, sheetSync, telegramNotify });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: "Lỗi máy chủ: " + err.message });
    }
  }

  if (req.method === "GET" && pathname.startsWith("/api/public/receipt/")) {
    const id = pathname.replace("/api/public/receipt/", "");
    const store = readStore();
    const entry = store.submissions.find((s) => s.id === id);
    if (!entry) return sendJson(res, 404, { ok: false, error: "Không tìm thấy biên nhận." });
    const list = store.lists.find((l) => l.id === entry.listId);
    return sendJson(res, 200, {
      ok: true,
      receipt: {
        id: entry.id,
        timestamp: entry.timestamp,
        listName: list ? list.name : "Đóng Quỹ Lớp HYUTE",
        fullName: entry.fullName,
        studentId: entry.studentId,
        phone: entry.phone || "",
        bankName: entry.bankName,
        accountNumber: entry.accountNumber,
        amount: entry.amount,
        note: entry.note,
        status: entry.status || "Đang xác nhận",
        billFileName: entry.billFileName,
        billPath: entry.billPath
      }
    });
  }

  // ==================== PUBLIC LOOKUP & TRANSPARENCY ====================
  if (req.method === "GET" && pathname === "/api/public/lookup") {
    const q = String(reqUrl.searchParams.get("q") || "").trim().toLowerCase();
    if (q.length < 3) {
      return sendJson(res, 400, { ok: false, error: "Vui lòng nhập ít nhất 3 ký tự (Mã SV hoặc SĐT) để tra cứu." });
    }
    const store = readStore();
    const listMap = Object.fromEntries(store.lists.map((l) => [l.id, l.name]));
    const matches = store.submissions
      .filter((s) => {
        const msv = String(s.studentId || "").toLowerCase();
        const phone = String(s.phone || "").toLowerCase();
        return msv.includes(q) || (phone && phone.includes(q));
      })
      .map((s) => ({
        id: s.id,
        listName: listMap[s.listId] || "Quỹ lớp",
        timestamp: s.timestamp,
        fullName: s.fullName,
        studentId: s.studentId,
        amount: s.amount,
        status: s.status || "Đang xác nhận",
        receiptUrl: `/receipt/${encodeURIComponent(s.id)}`
      }));
    return sendJson(res, 200, { ok: true, results: matches });
  }

  if (req.method === "GET" && pathname === "/api/public/transparency") {
    const listId = reqUrl.searchParams.get("listId") || "";
    const store = readStore();
    const subs = listId ? store.submissions.filter((s) => s.listId === listId) : store.submissions;
    const exps = listId ? store.expenses.filter((e) => e.listId === listId) : store.expenses;
    const totalIncome = subs.reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
    const totalExpense = exps.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    return sendJson(res, 200, {
      ok: true,
      lists: store.lists.map((l) => ({ id: l.id, name: l.name })),
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
      submissionCount: subs.length,
      confirmedCount: subs.filter((s) => s.status === "Đã xác nhận").length,
      expenses: exps
    });
  }

  // ==================== BANK AUTO-VERIFY WEBHOOK (SEPAY / CASSO) ====================
  if (req.method === "POST" && pathname === "/api/webhook/bank-tx") {
    const store = readStore();
    const secret = store.bankWebhookSecret || process.env.BANK_WEBHOOK_SECRET || "";
    if (secret) {
      const authHeader = String(req.headers.authorization || "");
      const querySecret = String(reqUrl.searchParams.get("secret") || "");
      const apiKeyHeader = String(req.headers["x-api-key"] || "");
      const tokenVal = authHeader.replace(/^(Bearer|Apikey)\s+/i, "").trim();
      if (tokenVal !== secret && querySecret !== secret && apiKeyHeader !== secret) {
        return sendJson(res, 401, { ok: false, error: "Invalid webhook secret" });
      }
    }

    const body = JSON.parse((await readBody(req, 256 * 1024)) || "{}");
    const txList = Array.isArray(body.data) ? body.data : [body];
    let verifiedCount = 0;

    for (const tx of txList) {
      const txAmount = Number(tx.transferAmount ?? tx.amount ?? 0);
      const txContent = String(tx.content ?? tx.description ?? "").toLowerCase();
      if (!txAmount || !txContent) continue;

      for (const sub of store.submissions) {
        if (sub.status === "Đã xác nhận") continue;
        const msv = String(sub.studentId || "").trim().toLowerCase();
        if (msv && Number(sub.amount) === txAmount && txContent.includes(msv)) {
          sub.status = "Đã xác nhận";
          sub.verifiedAt = new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
          sub.verifiedBy = "Auto-Webhook";
          verifiedCount++;

          const tgToken = store.telegram?.botToken || process.env.TELEGRAM_BOT_TOKEN || "";
          const tgChatId = store.telegram?.chatId || process.env.TELEGRAM_CHAT_ID || "";
          if (tgToken && tgChatId) {
            fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                chat_id: tgChatId,
                text: `✅ TỰ ĐỘNG XÁC NHẬN TIỀN VỀ\n• Họ tên: ${sub.fullName} (${sub.studentId})\n• Số tiền: ${new Intl.NumberFormat("vi-VN").format(sub.amount)} đ\n• Nội dung NH: ${tx.content || tx.description}`
              })
            }).catch(() => {});
          }
        }
      }
    }

    if (verifiedCount > 0) writeStore(store);
    return sendJson(res, 200, { ok: true, verifiedCount });
  }

  // ==================== ADMIN AUTH ROUTES (NO REGISTRATION) ====================
  if (req.method === "POST" && pathname === "/api/admin/login") {
    try {
      const raw = await readBody(req, 16 * 1024);
      const { username, password } = JSON.parse(raw || "{}");
      const adminCfg = readAdminConfig();
      const matched = adminCfg.admins.find((a) => a.username === username);
      if (!matched || !verifyPassword(password, matched.passwordHash)) {
        return sendJson(res, 401, { ok: false, error: "Sai tên đăng nhập hoặc mật khẩu Admin." });
      }
      const token = createSessionToken(matched.username, adminCfg.sessionSecret);
      return sendJson(
        res,
        200,
        { ok: true, username: matched.username, isOwner: Boolean(matched.isOwner) },
        { "Set-Cookie": `hyute_admin=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=86400` }
      );
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  if (req.method === "POST" && pathname === "/api/admin/logout") {
    return sendJson(
      res,
      200,
      { ok: true },
      { "Set-Cookie": "hyute_admin=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0" }
    );
  }

  if (req.method === "GET" && pathname === "/api/admin/me") {
    const admin = getAuthenticatedAdmin(req);
    if (!admin) return sendJson(res, 401, { ok: false });
    const adminCfg = readAdminConfig();
    const record = adminCfg.admins.find((a) => a.username === admin.username);
    if (!record) return sendJson(res, 401, { ok: false });
    return sendJson(res, 200, { ok: true, username: record.username, isOwner: Boolean(record.isOwner) });
  }

  // ==================== PROTECTED ADMIN ROUTES ====================
  if (pathname.startsWith("/api/admin/")) {
    const admin = getAuthenticatedAdmin(req);
    if (!admin) {
      return sendJson(res, 401, { ok: false, error: "Phiên đăng nhập Admin đã hết hạn." });
    }
    const adminCfg = readAdminConfig();
    const currentAdmin = adminCfg.admins.find((a) => a.username === admin.username);
    if (!currentAdmin) {
      return sendJson(res, 401, { ok: false, error: "Tài khoản Admin không còn tồn tại." });
    }

    // Owner-only Admin Account Management
    if (req.method === "GET" && pathname === "/api/admin/accounts") {
      if (!currentAdmin.isOwner) {
        return sendJson(res, 403, { ok: false, error: "Chỉ tài khoản Admin chính mới có quyền xem danh sách tài khoản Admin." });
      }
      return sendJson(res, 200, {
        ok: true,
        accounts: adminCfg.admins.map((a) => ({
          username: a.username,
          isOwner: Boolean(a.isOwner),
          createdAt: a.createdAt || ""
        }))
      });
    }

    if (req.method === "POST" && pathname === "/api/admin/accounts") {
      if (!currentAdmin.isOwner) {
        return sendJson(res, 403, { ok: false, error: "Chỉ tài khoản Admin chính (NguyenManhDung) mới có quyền thêm tài khoản Admin mới." });
      }
      const body = JSON.parse((await readBody(req, 16 * 1024)) || "{}");
      const newUsername = String(body.username || "").trim();
      const newPassword = String(body.password || "");
      if (!/^[a-zA-Z0-9_.-]{3,40}$/.test(newUsername)) {
        return sendJson(res, 400, { ok: false, error: "Tên đăng nhập mới phải từ 3–40 ký tự (chữ, số, _, ., -)." });
      }
      if (newPassword.length < 6) {
        return sendJson(res, 400, { ok: false, error: "Mật khẩu phải có ít nhất 6 ký tự." });
      }
      if (adminCfg.admins.some((a) => a.username.toLowerCase() === newUsername.toLowerCase())) {
        return sendJson(res, 400, { ok: false, error: `Tài khoản "${newUsername}" đã tồn tại.` });
      }
      adminCfg.admins.push({
        username: newUsername,
        passwordHash: hashPassword(newPassword),
        isOwner: false,
        createdAt: new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })
      });
      writeAdminConfig(adminCfg);
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === "DELETE" && pathname.startsWith("/api/admin/accounts/")) {
      if (!currentAdmin.isOwner) {
        return sendJson(res, 403, { ok: false, error: "Chỉ tài khoản Admin chính mới có quyền xóa tài khoản Admin." });
      }
      const targetUser = decodeURIComponent(pathname.replace("/api/admin/accounts/", ""));
      const target = adminCfg.admins.find((a) => a.username === targetUser);
      if (!target) return sendJson(res, 404, { ok: false, error: "Không tìm thấy tài khoản." });
      if (target.isOwner) {
        return sendJson(res, 400, { ok: false, error: "Không thể xóa tài khoản Admin chính." });
      }
      adminCfg.admins = adminCfg.admins.filter((a) => a.username !== targetUser);
      writeAdminConfig(adminCfg);
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === "GET" && pathname === "/api/admin/dashboard") {
      const store = readStore();
      return sendJson(res, 200, { ok: true, ...store });
    }

    if (req.method === "GET" && pathname === "/api/admin/telegram") {
      const store = readStore();
      return sendJson(res, 200, {
        ok: true,
        botToken: store.telegram?.botToken || process.env.TELEGRAM_BOT_TOKEN || "",
        chatId: store.telegram?.chatId || process.env.TELEGRAM_CHAT_ID || "",
        autoDailySummary: Boolean(store.telegram?.autoDailySummary)
      });
    }

    if (req.method === "POST" && pathname === "/api/admin/telegram") {
      const body = JSON.parse((await readBody(req, 16 * 1024)) || "{}");
      const botToken = String(body.botToken || "").trim();
      const chatId = String(body.chatId || "").trim();
      const store = readStore();
      store.telegram = {
        ...(store.telegram || {}),
        botToken,
        chatId,
        autoDailySummary: Boolean(body.autoDailySummary)
      };
      writeStore(store);

      if (body.test && botToken && chatId) {
        const resTg = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text: "✅ Kết nối Bot thông báo NMD Pay thành công! Mọi giao dịch mới sẽ được báo về đây ngay lập tức."
          })
        });
        if (!resTg.ok) {
          const errText = await resTg.text();
          return sendJson(res, 400, { ok: false, error: "Gửi thử Telegram thất bại: " + errText });
        }
      }
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === "POST" && pathname === "/api/admin/telegram-summary") {
      const body = JSON.parse((await readBody(req, 16 * 1024)) || "{}");
      const store = readStore();
      const result = await buildAndSendTelegramSummary(store, String(body.listId || ""));
      if (!result.sent) {
        return sendJson(res, 400, { ok: false, error: "Chưa cấu hình Bot Telegram hoặc gửi thất bại." });
      }
      return sendJson(res, 200, { ok: true });
    }

    // Bank Auto-Verify Webhook Secret Config
    if (req.method === "GET" && pathname === "/api/admin/bank-webhook") {
      const store = readStore();
      return sendJson(res, 200, { ok: true, secret: store.bankWebhookSecret || "" });
    }
    if (req.method === "POST" && pathname === "/api/admin/bank-webhook") {
      const body = JSON.parse((await readBody(req, 16 * 1024)) || "{}");
      const store = readStore();
      store.bankWebhookSecret = String(body.secret || "").trim();
      writeStore(store);
      return sendJson(res, 200, { ok: true });
    }

    // Roster (Danh sách lớp mẫu -> Lọc ai chưa đóng)
    if (req.method === "GET" && pathname === "/api/admin/roster") {
      const listId = reqUrl.searchParams.get("listId") || "";
      const store = readStore();
      const roster = Array.isArray(store.rosters?.[listId]) ? store.rosters[listId] : [];
      const paidIds = new Set(
        store.submissions
          .filter((s) => s.listId === listId)
          .map((s) => String(s.studentId || "").trim().toLowerCase())
      );
      const paid = roster.filter((r) => paidIds.has(String(r.studentId || "").trim().toLowerCase()));
      const unpaid = roster.filter((r) => !paidIds.has(String(r.studentId || "").trim().toLowerCase()));
      return sendJson(res, 200, { ok: true, total: roster.length, paid, unpaid });
    }

    if (req.method === "POST" && pathname === "/api/admin/roster") {
      const body = JSON.parse((await readBody(req, 512 * 1024)) || "{}");
      const listId = String(body.listId || "").trim();
      const rawText = String(body.rawText || "");
      const store = readStore();
      if (!store.lists.some((l) => l.id === listId)) {
        return sendJson(res, 404, { ok: false, error: "Không tìm thấy danh sách." });
      }
      const parsed = [];
      for (const line of rawText.split(/\r?\n/)) {
        const clean = line.trim();
        if (!clean) continue;
        const parts = clean.split(/[,;\t|]+/).map((p) => p.trim()).filter(Boolean);
        if (parts.length >= 2) {
          parsed.push({ studentId: parts[0], fullName: parts.slice(1).join(" ") });
        } else {
          const sp = clean.split(/\s+/);
          parsed.push({ studentId: sp[0], fullName: sp.slice(1).join(" ") || sp[0] });
        }
      }
      store.rosters = store.rosters || {};
      store.rosters[listId] = parsed;
      writeStore(store);
      return sendJson(res, 200, { ok: true, count: parsed.length });
    }

    if (req.method === "DELETE" && pathname.startsWith("/api/admin/roster/")) {
      const listId = pathname.replace("/api/admin/roster/", "");
      const store = readStore();
      if (store.rosters) delete store.rosters[listId];
      writeStore(store);
      return sendJson(res, 200, { ok: true });
    }

    // Expenses (Sổ Chi tiêu minh bạch)
    if (req.method === "POST" && pathname === "/api/admin/expenses") {
      const body = JSON.parse((await readBody(req)) || "{}");
      const listId = String(body.listId || "").trim();
      const title = String(body.title || "").trim();
      const amount = Number(body.amount || 0);
      if (!listId || !title || !Number.isFinite(amount) || amount <= 0) {
        return sendJson(res, 400, { ok: false, error: "Vui lòng nhập đầy đủ Đợt quỹ, Nội dung chi và Số tiền > 0." });
      }
      let billPath = "";
      if (body.billBase64) {
        const match = String(body.billBase64).match(/^data:(image\/(?:png|jpeg|jpg|webp)|application\/pdf);base64,(.+)$/);
        if (match) {
          const ext = match[1].includes("pdf") ? "pdf" : match[1].split("/")[1].replace("jpeg", "jpg");
          const fname = `exp_${Date.now()}.${ext}`;
          billPath = await saveUploadedFile(fname, Buffer.from(match[2], "base64"), match[1]);
        }
      }
      const store = readStore();
      const expense = {
        id: `CHI-${Date.now()}`,
        listId,
        title,
        amount,
        note: String(body.note || "").trim(),
        timestamp: new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }),
        billPath
      };
      store.expenses = store.expenses || [];
      store.expenses.unshift(expense);
      writeStore(store);
      return sendJson(res, 200, { ok: true, expense });
    }

    if (req.method === "DELETE" && pathname.startsWith("/api/admin/expenses/")) {
      const expId = pathname.replace("/api/admin/expenses/", "");
      const store = readStore();
      const target = (store.expenses || []).find((e) => e.id === expId);
      if (target) await deleteUploadedFile(target.billPath);
      store.expenses = (store.expenses || []).filter((e) => e.id !== expId);
      writeStore(store);
      return sendJson(res, 200, { ok: true });
    }

    // Create new list
    if (req.method === "POST" && pathname === "/api/admin/lists") {
      const body = JSON.parse((await readBody(req)) || "{}");
      const name = String(body.name || "").trim();
      if (!name) return sendJson(res, 400, { ok: false, error: "Tên danh sách không được để trống." });

      const store = readStore();
      const now = new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
      const listId = `list-${Date.now()}`;
      const rawAmt = Number(body.defaultAmount) || 100000;
      const clampedAmt = Math.max(50000, Math.min(1000000, rawAmt));
      let qrImageUrl = "";
      if (body.qrBase64) {
        const match = String(body.qrBase64).match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);
        if (match) {
          const ext = match[1] === "jpeg" ? "jpg" : match[1];
          const qrFileName = `qr_${sanitizeFileName(listId)}_${Date.now()}.${ext}`;
          qrImageUrl = await saveUploadedFile(qrFileName, Buffer.from(match[2], "base64"), `image/${match[1]}`);
        }
      }
      let logoUrl = "/nmd_logo.jpg";
      if (body.logoBase64) {
        const match = String(body.logoBase64).match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);
        if (match) {
          const ext = match[1] === "jpeg" ? "jpg" : match[1];
          const logoFileName = `logo_${sanitizeFileName(listId)}_${Date.now()}.${ext}`;
          logoUrl = await saveUploadedFile(logoFileName, Buffer.from(match[2], "base64"), `image/${match[1]}`);
        }
      }
      let momoQrUrl = "";
      if (body.momoQrBase64) {
        const match = String(body.momoQrBase64).match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);
        if (match) {
          const ext = match[1] === "jpeg" ? "jpg" : match[1];
          const momoFileName = `momo_${sanitizeFileName(listId)}_${Date.now()}.${ext}`;
          momoQrUrl = await saveUploadedFile(momoFileName, Buffer.from(match[2], "base64"), `image/${match[1]}`);
        }
      }

      const newList = {
        id: listId,
        name,
        description: String(body.description || "Được tạo bởi Nguyễn Mạnh Dũng - Sinh viên ĐHCNKTHY (HYUTE)").trim(),
        logoUrl,
        defaultAmount: clampedAmt,
        studentIdPrefix: String(body.studentIdPrefix || "").replace(/\.+$/, "").trim(),
        studentIdSuffixDigits: Number(body.studentIdSuffixDigits) || 3,
        googleSheetWebhookUrl: String(body.googleSheetWebhookUrl || "").trim(),
        qrImageUrl,
        bankBin: String(body.bankBin || "").trim(),
        bankAccount: String(body.bankAccount || "").trim(),
        accountOwner: String(body.accountOwner || "").trim(),
        enableDynamicQr: Boolean(body.enableDynamicQr && body.bankBin && body.bankAccount),
        momoPhone: String(body.momoPhone || "").trim(),
        momoOwner: String(body.momoOwner || "").trim(),
        momoQrUrl,
        thirdPartyApp: String(body.thirdPartyApp || "Ví MoMo").trim(),
        createdAt: now
      };
      store.lists.unshift(newList);

      let newLink = null;
      if (body.createLink !== false) {
        let baseSlug = slugify(body.slug || name) || `quy-${Date.now()}`;
        if (store.links.some((l) => l.slug === baseSlug)) {
          baseSlug = `${baseSlug}-${Math.floor(100 + Math.random() * 900)}`;
        }
        const isPrimary = Boolean(body.isPrimary);
        if (isPrimary) store.links.forEach((l) => (l.isPrimary = false));
        newLink = {
          id: `link-${Date.now()}`,
          slug: baseSlug,
          listId,
          label: String(body.linkLabel || name).trim(),
          isPrimary,
          active: body.active !== undefined ? Boolean(body.active) : true,
          maxSubmissions: body.maxSubmissions ? Math.max(1, Number(body.maxSubmissions)) : null,
          expiresAt: body.expiresAt ? String(body.expiresAt).trim() : "",
          createdAt: now
        };
        store.links.unshift(newLink);
      }

      writeStore(store);
      return sendJson(res, 200, { ok: true, list: newList, link: newLink });
    }

    // Update list (name, defaultAmount, googleSheetWebhookUrl, qrBase64)
    if (req.method === "PATCH" && pathname.startsWith("/api/admin/lists/")) {
      const listId = pathname.replace("/api/admin/lists/", "");
      const body = JSON.parse((await readBody(req)) || "{}");
      const store = readStore();
      const list = store.lists.find((l) => l.id === listId);
      if (!list) return sendJson(res, 404, { ok: false, error: "Không tìm thấy danh sách." });

      if (body.name !== undefined) list.name = String(body.name).trim() || list.name;
      if (body.description !== undefined) list.description = String(body.description).trim();
      if (body.defaultAmount !== undefined) {
        const rawAmt = Number(body.defaultAmount) || 100000;
        list.defaultAmount = Math.max(50000, Math.min(1000000, rawAmt));
      }
      if (body.studentIdPrefix !== undefined) {
        list.studentIdPrefix = String(body.studentIdPrefix).replace(/\.+$/, "").trim();
      }
      if (body.studentIdSuffixDigits !== undefined) {
        list.studentIdSuffixDigits = Math.max(1, Math.min(10, Number(body.studentIdSuffixDigits) || 3));
      }
      if (body.googleSheetWebhookUrl !== undefined) {
        list.googleSheetWebhookUrl = String(body.googleSheetWebhookUrl).trim();
      }
      if (body.bankBin !== undefined) list.bankBin = String(body.bankBin).trim();
      if (body.bankAccount !== undefined) list.bankAccount = String(body.bankAccount).trim();
      if (body.accountOwner !== undefined) list.accountOwner = String(body.accountOwner).trim();
      if (body.enableDynamicQr !== undefined) {
        list.enableDynamicQr = Boolean(body.enableDynamicQr && list.bankBin && list.bankAccount);
      }
      if (body.momoPhone !== undefined) list.momoPhone = String(body.momoPhone).trim();
      if (body.momoOwner !== undefined) list.momoOwner = String(body.momoOwner).trim();
      if (body.thirdPartyApp !== undefined) list.thirdPartyApp = String(body.thirdPartyApp).trim() || "Ví MoMo";
      if (body.clearMomoQr) {
        await deleteUploadedFile(list.momoQrUrl);
        list.momoQrUrl = "";
      } else if (body.momoQrBase64) {
        const match = String(body.momoQrBase64).match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);
        if (!match) return sendJson(res, 400, { ok: false, error: "Ảnh QR MoMo phải là PNG, JPG hoặc WEBP." });
        await deleteUploadedFile(list.momoQrUrl);
        const ext = match[1] === "jpeg" ? "jpg" : match[1];
        const momoFileName = `momo_${sanitizeFileName(listId)}_${Date.now()}.${ext}`;
        list.momoQrUrl = await saveUploadedFile(momoFileName, Buffer.from(match[2], "base64"), `image/${match[1]}`);
      }
      if (body.clearQr) {
        await deleteUploadedFile(list.qrImageUrl);
        list.qrImageUrl = "";
      } else if (body.qrBase64) {
        const match = String(body.qrBase64).match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);
        if (!match) return sendJson(res, 400, { ok: false, error: "Ảnh QR phải là PNG, JPG hoặc WEBP." });
        await deleteUploadedFile(list.qrImageUrl);
        const ext = match[1] === "jpeg" ? "jpg" : match[1];
        const qrFileName = `qr_${sanitizeFileName(listId)}_${Date.now()}.${ext}`;
        list.qrImageUrl = await saveUploadedFile(qrFileName, Buffer.from(match[2], "base64"), `image/${match[1]}`);
      }
      if (body.resetLogo) {
        await deleteUploadedFile(list.logoUrl);
        list.logoUrl = "/nmd_logo.jpg";
      } else if (body.logoBase64) {
        const match = String(body.logoBase64).match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);
        if (!match) return sendJson(res, 400, { ok: false, error: "Ảnh Logo phải là PNG, JPG hoặc WEBP." });
        await deleteUploadedFile(list.logoUrl);
        const ext = match[1] === "jpeg" ? "jpg" : match[1];
        const logoFileName = `logo_${sanitizeFileName(listId)}_${Date.now()}.${ext}`;
        list.logoUrl = await saveUploadedFile(logoFileName, Buffer.from(match[2], "base64"), `image/${match[1]}`);
      }

      writeStore(store);
      return sendJson(res, 200, { ok: true, list });
    }

    // Delete list (and associated links, submissions & uploaded files)
    if (req.method === "DELETE" && pathname.startsWith("/api/admin/lists/")) {
      const listId = pathname.replace("/api/admin/lists/", "");
      const store = readStore();
      const targetList = store.lists.find((l) => l.id === listId);
      if (targetList) {
        await deleteUploadedFile(targetList.qrImageUrl);
        await deleteUploadedFile(targetList.logoUrl);
        await deleteUploadedFile(targetList.momoQrUrl);
      }
      const targetSubs = store.submissions.filter((s) => s.listId === listId);
      for (const s of targetSubs) {
        await deleteUploadedFile(s.billPath);
      }
      store.lists = store.lists.filter((l) => l.id !== listId);
      store.links = store.links.filter((lk) => lk.listId !== listId);
      store.submissions = store.submissions.filter((s) => s.listId !== listId);
      writeStore(store);
      return sendJson(res, 200, { ok: true });
    }

    // Create new link for a list
    if (req.method === "POST" && pathname === "/api/admin/links") {
      const body = JSON.parse((await readBody(req, 32 * 1024)) || "{}");
      const listId = String(body.listId || "").trim();
      const store = readStore();
      if (!store.lists.some((l) => l.id === listId)) {
        return sendJson(res, 404, { ok: false, error: "Danh sách không tồn tại." });
      }
      let slug = slugify(body.slug || body.label || "") || `link-${Date.now()}`;
      if (store.links.some((l) => l.slug === slug)) {
        return sendJson(res, 400, { ok: false, error: `Mã link "${slug}" đã tồn tại.` });
      }
      const newLink = {
        id: `link-${Date.now()}`,
        slug,
        listId,
        label: String(body.label || slug).trim(),
        isPrimary: Boolean(body.isPrimary),
        active: body.active !== undefined ? Boolean(body.active) : true,
        maxSubmissions: body.maxSubmissions ? Math.max(1, Number(body.maxSubmissions)) : null,
        expiresAt: body.expiresAt ? String(body.expiresAt).trim() : "",
        createdAt: new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })
      };
      if (newLink.isPrimary) {
        store.links.forEach((l) => (l.isPrimary = false));
      }
      store.links.unshift(newLink);
      writeStore(store);
      return sendJson(res, 200, { ok: true, link: newLink });
    }

    // Toggle/update link (set primary or active)
    if (req.method === "PATCH" && pathname.startsWith("/api/admin/links/")) {
      const linkId = pathname.replace("/api/admin/links/", "");
      const body = JSON.parse((await readBody(req, 32 * 1024)) || "{}");
      const store = readStore();
      const link = store.links.find((l) => l.id === linkId);
      if (!link) return sendJson(res, 404, { ok: false, error: "Không tìm thấy link." });

      if (body.active !== undefined) link.active = Boolean(body.active);
      if (body.label !== undefined) link.label = String(body.label).trim() || link.label;
      if (body.isPrimary === true) {
        store.links.forEach((l) => (l.isPrimary = l.id === linkId));
      }
      writeStore(store);
      return sendJson(res, 200, { ok: true, link });
    }

    // Delete link
    if (req.method === "DELETE" && pathname.startsWith("/api/admin/links/")) {
      const linkId = pathname.replace("/api/admin/links/", "");
      const store = readStore();
      store.links = store.links.filter((l) => l.id !== linkId);
      writeStore(store);
      return sendJson(res, 200, { ok: true });
    }

    // Update submission status (Đang xác nhận <-> Đã xác nhận)
    if (req.method === "PATCH" && pathname.startsWith("/api/admin/submissions/")) {
      const subId = pathname.replace("/api/admin/submissions/", "");
      const body = JSON.parse((await readBody(req, 16 * 1024)) || "{}");
      const store = readStore();
      const sub = store.submissions.find((s) => s.id === subId);
      if (!sub) return sendJson(res, 404, { ok: false, error: "Không tìm thấy giao dịch." });
      sub.status = body.status === "Đã xác nhận" ? "Đã xác nhận" : "Đang xác nhận";
      writeStore(store);
      return sendJson(res, 200, { ok: true, submission: sub });
    }

    // Delete submission (and its uploaded bill file)
    if (req.method === "DELETE" && pathname.startsWith("/api/admin/submissions/")) {
      const subId = pathname.replace("/api/admin/submissions/", "");
      const store = readStore();
      const targetSub = store.submissions.find((s) => s.id === subId);
      if (targetSub) {
        await deleteUploadedFile(targetSub.billPath);
      }
      store.submissions = store.submissions.filter((s) => s.id !== subId);
      writeStore(store);
      return sendJson(res, 200, { ok: true });
    }

    // Export CSV
    if (req.method === "GET" && pathname === "/api/admin/export.csv") {
      const listId = reqUrl.searchParams.get("listId");
      const store = readStore();
      const rows = listId
        ? store.submissions.filter((s) => s.listId === listId)
        : store.submissions;

      const header = [
        "Thời gian",
        "Danh sách",
        "Link",
        "Họ và tên",
        "Mã sinh viên",
        "Số điện thoại",
        "Ngân hàng / Ví",
        "Số tài khoản",
        "Số tiền (VNĐ)",
        "Ghi chú",
        "Cam kết",
        "Tệp Bill"
      ];
      const listMap = Object.fromEntries(store.lists.map((l) => [l.id, l.name]));
      const lines = [header.map(csvEscape).join(",")];
      for (const s of rows) {
        lines.push(
          [
            s.timestamp,
            listMap[s.listId] || s.listId,
            s.linkSlug || "",
            s.fullName,
            s.studentId,
            s.phone || "",
            s.bankName,
            s.accountNumber,
            s.amount,
            s.note,
            s.confirmed ? "Đã cam kết" : "Chưa",
            s.billFileName
          ]
            .map(csvEscape)
            .join(",")
        );
      }
      res.writeHead(200, {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="quy-lop-hyute.csv"'
      });
      res.end("\uFEFF" + lines.join("\r\n"));
      return;
    }
  }

  // ==================== STATIC & PAGE ROUTES ====================
  if (req.method === "GET" && pathname.startsWith("/uploads/")) {
    const safeRel = path.normalize(pathname.replace(/^\/uploads\//, "")).replace(/^(\.\.[/\\])+/, "");
    return serveStaticFile(res, path.join(UPLOADS_DIR, safeRel));
  }

  if (req.method === "GET" && (pathname === "/admin" || pathname === "/admin/")) {
    return serveStaticFile(res, path.join(PUBLIC_DIR, "admin.html"));
  }

  if (req.method === "GET" && (pathname === "/" || pathname.startsWith("/pay/"))) {
    return serveStaticFile(res, path.join(PUBLIC_DIR, "index.html"));
  }

  if (req.method === "GET" && pathname.startsWith("/receipt/")) {
    return serveStaticFile(res, path.join(PUBLIC_DIR, "receipt.html"));
  }

  if (req.method === "GET" && (pathname === "/tra-cuu" || pathname === "/tra-cuu/")) {
    return serveStaticFile(res, path.join(PUBLIC_DIR, "lookup.html"));
  }

  if (req.method === "GET") {
    const safePath = path.normalize(pathname.replace(/^\/+/, "")).replace(/^(\.\.[/\\])+/, "");
    return serveStaticFile(res, path.join(PUBLIC_DIR, safePath));
  }

  res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Method Not Allowed");
  } catch (err) {
    if (!res.headersSent) {
      sendJson(res, 500, { ok: false, error: err.message || "Lỗi máy chủ nội bộ." });
    }
  }
});

bootstrapPersistence().then(() => {
  server.listen(PORT, HOST, () => {
    console.log(`HYUTE Class Fund server running 24/24 at http://localhost:${PORT} (mode: ${USE_SUPABASE ? "Supabase" : "Local"})`);
  });
});
