const VIETQR_BANKS = [
  { bin: "", name: "-- Chọn ngân hàng nhận --" },
  { bin: "970422", name: "MB Bank (Quân đội)" },
  { bin: "970436", name: "Vietcombank (VCB)" },
  { bin: "970418", name: "BIDV" },
  { bin: "970415", name: "VietinBank" },
  { bin: "970405", name: "Agribank" },
  { bin: "970407", name: "Techcombank" },
  { bin: "970416", name: "ACB (Á Châu)" },
  { bin: "970432", name: "VPBank" },
  { bin: "970423", name: "TPBank" },
  { bin: "970403", name: "Sacombank" },
  { bin: "970437", name: "HDBank" },
  { bin: "970441", name: "VIB" },
  { bin: "970443", name: "SHB" },
  { bin: "970426", name: "MSB" },
  { bin: "970448", name: "OCB" },
  { bin: "970440", name: "SeABank" },
  { bin: "970431", name: "Eximbank" },
  { bin: "970449", name: "LPBank" },
  { bin: "970428", name: "Nam A Bank" },
  { bin: "970409", name: "Bac A Bank" },
  { bin: "970425", name: "ABBank" },
  { bin: "970454", name: "BVBank (Bản Việt)" },
  { bin: "970433", name: "VietBank" },
  { bin: "970427", name: "VietABank" },
  { bin: "970419", name: "NCB" },
  { bin: "970412", name: "PVcomBank" },
  { bin: "970430", name: "PGBank" },
  { bin: "970452", name: "Kienlongbank" },
  { bin: "970400", name: "Saigonbank" },
  { bin: "970438", name: "BaoViet Bank" },
  { bin: "970414", name: "MBV (OceanBank)" },
  { bin: "970458", name: "UOB Việt Nam" },
  { bin: "970424", name: "Shinhan Bank" },
  { bin: "970457", name: "Woori Bank" },
  { bin: "546034", name: "Cake by VPBank" },
  { bin: "546035", name: "Ubank by VPBank" },
  { bin: "963388", name: "Timo by BVBank" }
];

function populateBankBinSelects() {
  const html = VIETQR_BANKS.map((b) => `<option value="${b.bin}">${b.name}${b.bin ? ` (${b.bin})` : ""}</option>`).join("");
  document.getElementById("newListBankBin").innerHTML = html;
  document.getElementById("editListBankBin").innerHTML = html;
}
populateBankBinSelects();

function parseTlv(str) {
  const map = {};
  let i = 0;
  while (i + 4 <= str.length) {
    const tag = str.slice(i, i + 2);
    const len = parseInt(str.slice(i + 2, i + 4), 10);
    if (Number.isNaN(len) || i + 4 + len > str.length) break;
    map[tag] = str.slice(i + 4, i + 4 + len);
    i += 4 + len;
  }
  return map;
}

function parseVietQrString(raw) {
  if (!raw || typeof raw !== "string") return null;
  const root = parseTlv(raw);
  const tag38 = root["38"];
  if (!tag38) return null;
  const t38 = parseTlv(tag38);
  const sub01 = t38["01"] ? parseTlv(t38["01"]) : null;
  if (!sub01) return null;
  const bin = sub01["00"] || "";
  const account = sub01["01"] || "";
  if (!bin || !account) return null;
  return {
    bin,
    account,
    owner: root["59"] || ""
  };
}

function decodeQrFromDataUrl(dataUrl) {
  return new Promise((resolve) => {
    if (typeof window.jsQR !== "function") return resolve(null);
    const img = new Image();
    img.onload = () => {
      const maxDim = 900;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = window.jsQR(imgData.data, canvas.width, canvas.height);
      resolve(code ? parseVietQrString(code.data) : null);
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

let adminData = { lists: [], links: [], submissions: [] };
let pendingQrBase64 = "";
let pendingLogoBase64 = "";
let pendingMomoQrBase64 = "";
let createQrBase64 = "";
let createLogoBase64 = "";
let createMomoQrBase64 = "";

const loginView = document.getElementById("loginView");
const dashboardView = document.getElementById("dashboardView");

function formatVND(val) {
  return new Intl.NumberFormat("vi-VN").format(Number(val) || 0) + " đ";
}

function normalizeText(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

let isOwnerAdmin = false;

async function checkSession() {
  const res = await fetch("/api/admin/me");
  if (res.ok) {
    const data = await res.json();
    isOwnerAdmin = Boolean(data.isOwner);
    document.getElementById("adminNameBadge").textContent = data.username + (isOwnerAdmin ? " (Admin chính)" : "");
    document.getElementById("openAdminsModalBtn").hidden = !isOwnerAdmin;
    loginView.hidden = true;
    dashboardView.hidden = false;
    await loadDashboard();
  } else {
    isOwnerAdmin = false;
    loginView.hidden = false;
    dashboardView.hidden = true;
  }
}

document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const alertEl = document.getElementById("loginAlert");
  alertEl.hidden = true;
  const username = document.getElementById("adminUser").value.trim();
  const password = document.getElementById("adminPass").value;

  const res = await fetch("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password })
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    alertEl.textContent = data.error || "Đăng nhập thất bại.";
    alertEl.hidden = false;
    return;
  }
  await checkSession();
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
  await fetch("/api/admin/logout", { method: "POST" });
  await checkSession();
});

async function loadAdminAccounts() {
  if (!isOwnerAdmin) return;
  const data = await apiFetch("/api/admin/accounts", {}, "adminsModalAlert");
  const container = document.getElementById("adminsListContainer");
  container.innerHTML = (data.accounts || [])
    .map(
      (a) => `
      <div class="item-card">
        <div class="item-row">
          <div>
            <strong>${a.username}</strong>
            ${a.isOwner ? `<span class="tag">Admin chính (Owner)</span>` : `<span class="tag" style="background:#f3f4f6;color:#4b5563;border-color:#d1d5db;">Admin phụ</span>`}
          </div>
          ${a.isOwner ? "" : `<button type="button" class="btn-sm red" onclick="deleteAdminAccount('${a.username}')">Xóa</button>`}
        </div>
      </div>`
    )
    .join("");
}

document.getElementById("openAdminsModalBtn").addEventListener("click", async () => {
  document.getElementById("adminsModalAlert").hidden = true;
  document.getElementById("adminsModal").hidden = false;
  await loadAdminAccounts();
});
document.getElementById("closeAdminsModalBtn").addEventListener("click", () => {
  document.getElementById("adminsModal").hidden = true;
});

document.getElementById("openTelegramModalBtn").addEventListener("click", async () => {
  document.getElementById("tgModalMsg").hidden = true;
  const data = await apiFetch("/api/admin/telegram");
  document.getElementById("tgBotToken").value = data.botToken || "";
  document.getElementById("tgChatId").value = data.chatId || "";
  document.getElementById("tgAutoSummary").checked = Boolean(data.autoDailySummary);
  document.getElementById("telegramModal").hidden = false;
});
document.getElementById("closeTelegramModalBtn").addEventListener("click", () => (document.getElementById("telegramModal").hidden = true));
document.getElementById("cancelTelegramModalBtn").addEventListener("click", () => (document.getElementById("telegramModal").hidden = true));

document.getElementById("saveTelegramBtn").addEventListener("click", async () => {
  const botToken = document.getElementById("tgBotToken").value.trim();
  const chatId = document.getElementById("tgChatId").value.trim();
  const autoDailySummary = document.getElementById("tgAutoSummary").checked;
  const msgEl = document.getElementById("tgModalMsg");
  msgEl.hidden = true;
  await apiFetch("/api/admin/telegram", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ botToken, chatId, autoDailySummary, test: Boolean(botToken && chatId) })
  });
  msgEl.textContent = botToken && chatId ? "Đã lưu và gửi tin nhắn thử tới Telegram!" : "Đã lưu cấu hình Telegram!";
  msgEl.hidden = false;
});

document.getElementById("sendSummaryNowBtn").addEventListener("click", async () => {
  const msgEl = document.getElementById("tgModalMsg");
  msgEl.hidden = true;
  await apiFetch("/api/admin/telegram-summary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ listId: document.getElementById("filterListSelect").value || "" })
  });
  msgEl.textContent = "Đã gửi báo cáo tổng kết vào Telegram ngay!";
  msgEl.hidden = false;
});

document.getElementById("createAdminForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  document.getElementById("adminsModalAlert").hidden = true;
  const username = document.getElementById("newAdminUser").value.trim();
  const password = document.getElementById("newAdminPass").value;
  await apiFetch(
    "/api/admin/accounts",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    },
    "adminsModalAlert"
  );
  e.target.reset();
  await loadAdminAccounts();
});

window.deleteAdminAccount = async (username) => {
  if (!confirm(`Xóa tài khoản Admin "${username}"?`)) return;
  await apiFetch(`/api/admin/accounts/${encodeURIComponent(username)}`, { method: "DELETE" }, "adminsModalAlert");
  await loadAdminAccounts();
};

function showAdminError(msg, targetId = "adminGlobalAlert") {
  const el = document.getElementById(targetId);
  if (!el) return;
  el.textContent = "Lỗi: " + msg;
  el.className = "form-alert error";
  el.hidden = false;
  el.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function clearAdminErrors() {
  for (const id of ["adminGlobalAlert", "createListAlert"]) {
    const el = document.getElementById(id);
    if (el) el.hidden = true;
  }
}

window.addEventListener("error", (e) => showAdminError(e.message || "Lỗi giao diện không xác định."));
window.addEventListener("unhandledrejection", (e) => showAdminError(e.reason?.message || "Lỗi kết nối máy chủ."));

async function apiFetch(url, options = {}, alertTarget = "adminGlobalAlert") {
  clearAdminErrors();
  const res = await fetch(url, options);
  const contentType = res.headers.get("content-type") || "";
  const data = contentType.includes("application/json") ? await res.json() : { ok: res.ok };
  if (res.status === 401) {
    await checkSession();
    throw new Error("Phiên đăng nhập Admin đã hết hạn, vui lòng đăng nhập lại.");
  }
  if (!res.ok || data.ok === false) {
    const errMsg = data.error || `Yêu cầu thất bại (Mã ${res.status}).`;
    showAdminError(errMsg, alertTarget);
    throw new Error(errMsg);
  }
  return data;
}

async function loadDashboard() {
  try {
    adminData = await apiFetch("/api/admin/dashboard");
    renderLists();
    renderTable();
  } catch (err) {
    showAdminError(err.message);
  }
}

function renderLists() {
  const container = document.getElementById("listsContainer");
  const selectFilter = document.getElementById("filterListSelect");

  const prevFilter = selectFilter.value;
  selectFilter.innerHTML =
    `<option value="">Tất cả danh sách</option>` +
    adminData.lists.map((l) => `<option value="${l.id}">${l.name}</option>`).join("");
  selectFilter.value = prevFilter;

  if (adminData.lists.length === 0) {
    container.innerHTML = `<p style="color:#6b7280;font-size:13px;">Chưa có danh sách nào. Hãy cài đặt ở cột bên trái rồi bấm Xác nhận &amp; Tạo Link mới.</p>`;
    return;
  }

  const origin = window.location.origin;
  container.innerHTML = adminData.lists
    .map((l) => {
      const count = adminData.submissions.filter((s) => s.listId === l.id).length;
      const listLinks = adminData.links.filter((lk) => lk.listId === l.id);
      const linksHtml = listLinks
        .map((lk) => {
          const fullUrl = lk.isPrimary ? `${origin}/` : `${origin}/pay/${lk.slug}`;
          const isExpired = Boolean(lk.expiresAt && new Date(lk.expiresAt).getTime() < Date.now());
          const expiryLabel = lk.expiresAt
            ? (isExpired
                ? `<span class="tag off">Đã hết hạn</span>`
                : `<span style="color:#6b7280;">· Hết hạn: ${new Date(lk.expiresAt).toLocaleString("vi-VN")}</span>`)
            : "";
          return `
          <div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--border);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div style="font-size:12.5px;">
              <strong>/pay/${lk.slug}</strong>
              <span class="tag ${lk.active ? "" : "off"}">${lk.active ? "Đang mở" : "Đã khóa"}</span>
              ${lk.isPrimary ? `<span class="tag">Trang chủ (/)</span>` : ""}
              ${expiryLabel}
              ${lk.maxSubmissions ? `<span style="color:#6b7280;">· Tối đa ${lk.maxSubmissions} lượt</span>` : ""}
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              <button type="button" class="btn-sm" onclick="copyUrl('${fullUrl}', this)">Copy</button>
              <button type="button" class="btn-sm" onclick="openLinkQr('${fullUrl}', '${lk.slug}')">QR Link</button>
              <button type="button" class="btn-sm" onclick="renewLink('${lk.id}')">Gia hạn / Bỏ hạn</button>
              <button type="button" class="btn-sm" onclick="toggleLink('${lk.id}', ${!lk.active})">${lk.active ? "Khóa" : "Mở"}</button>
              <button type="button" class="btn-sm red" onclick="deleteLink('${lk.id}')">Xóa link</button>
            </div>
          </div>`;
        })
        .join("");

      return `
      <div class="item-card">
        <div class="item-row">
          <div>
            <strong>${l.name}</strong>
            <div style="font-size:12px;color:#6b7280;">
              ${formatVND(l.defaultAmount)} · ${count} lượt nộp · QR: ${l.enableDynamicQr && l.bankBin && l.bankAccount ? "VietQR Động" : l.qrImageUrl ? "QR Tĩnh" : "Trống"}${l.studentIdPrefix ? ` · MSV: ${l.studentIdPrefix}+${l.studentIdSuffixDigits} số` : ""}
            </div>
          </div>
          <div style="display:flex;gap:6px;flex-shrink:0;">
            <button type="button" class="btn-sm" onclick="openEditList('${l.id}')">Sửa</button>
            <button type="button" class="btn-sm red" onclick="deleteList('${l.id}')">Xóa</button>
          </div>
        </div>
        ${linksHtml || `<div style="margin-top:8px;font-size:12px;color:#6b7280;">Chưa có link.</div>`}
      </div>`;
    })
    .join("");
}

function renderTable() {
  const filterList = document.getElementById("filterListSelect").value;
  const q = normalizeText(document.getElementById("adminSearch").value.trim());
  const listMap = Object.fromEntries(adminData.lists.map((l) => [l.id, l.name]));

  const rows = adminData.submissions.filter((s) => {
    if (filterList && s.listId !== filterList) return false;
    if (!q) return true;
    return (
      normalizeText(s.fullName).includes(q) ||
      normalizeText(s.studentId).includes(q) ||
      normalizeText(s.phone || "").includes(q) ||
      normalizeText(s.bankName).includes(q)
    );
  });

  document.getElementById("exportCsvBtn").href = filterList
    ? `/api/admin/export.csv?listId=${encodeURIComponent(filterList)}`
    : "/api/admin/export.csv";

  const tbody = document.getElementById("adminTableBody");
  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="12" class="empty-row">Chưa có dữ liệu giao dịch.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows
    .map(
      (s, i) => {
        const st = s.status || "Đang xác nhận";
        const isDone = st === "Đã xác nhận";
        return `
    <tr>
      <td>${i + 1}</td>
      <td>${s.timestamp}</td>
      <td>${listMap[s.listId] || s.listId}</td>
      <td><strong>${s.fullName}</strong></td>
      <td>${s.studentId}</td>
      <td>${s.phone || "—"}</td>
      <td>${s.bankName}</td>
      <td>${s.accountNumber}</td>
      <td><strong>${formatVND(s.amount)}</strong></td>
      <td>
        <button type="button" class="btn-sm" style="${isDone ? "color:#15803d;border-color:#bbf7d0;background:#f0fdf4;" : "color:#b45309;border-color:#fde68a;background:#fffbeb;"}" onclick="toggleSubStatus('${s.id}', '${isDone ? "Đang xác nhận" : "Đã xác nhận"}')">${st}</button>
      </td>
      <td style="white-space:nowrap;">
        <button type="button" class="view-bill-btn" onclick="viewBill('${s.billPath}', '${s.fullName.replace(/'/g, "")}')">Ảnh</button>
        <a href="/receipt/${encodeURIComponent(s.id)}?print=1" target="_blank" class="view-bill-btn" style="text-decoration:none;margin-left:4px;">PDF</a>
      </td>
      <td><button type="button" class="btn-sm red" onclick="deleteSubmission('${s.id}')">Xóa</button></td>
    </tr>`;
      }
    )
    .join("");
}

document.getElementById("newListLogoFile").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) { createLogoBase64 = ""; return; }
  if (file.size > 10 * 1024 * 1024) {
    e.target.value = "";
    createLogoBase64 = "";
    return showAdminError("Ảnh Logo vượt quá 10MB.", "createListAlert");
  }
  const reader = new FileReader();
  reader.onload = () => (createLogoBase64 = reader.result);
  reader.onerror = () => showAdminError("Không đọc được tệp ảnh Logo.", "createListAlert");
  reader.readAsDataURL(file);
});

const BANK_COLORS = {
  "970422": "#141ed2",
  "970436": "#00703c",
  "970418": "#006b68",
  "970415": "#005993",
  "970405": "#ae1c3f",
  "970407": "#d9232e",
  "970416": "#0066b3",
  "970432": "#009245",
  "970423": "#7b2cbf",
  "970403": "#0054a6",
  "970437": "#be1e2d",
  "970441": "#0066b3",
  "970443": "#f37021",
  "970426": "#f05a22",
  "970448": "#008744",
  "970440": "#c8102e"
};

const THIRD_PARTY_COLORS = {
  "Ví MoMo": "#ae2070",
  "ZaloPay": "#0068ff",
  "Viettel Money": "#ee0033",
  "ShopeePay": "#ee4d2d",
  "VNPay": "#005baa",
  "App bên thứ 3": "#475569"
};

let currentCreatePanelMode = "nh";

function switchCreatePaymentPanel(mode) {
  currentCreatePanelMode = mode;
  const isNh = mode === "nh";
  document.getElementById("createPanelNh").hidden = !isNh;
  document.getElementById("createPanelBt3").hidden = isNh;
  const nhBtn = document.getElementById("modeSwitchNh");
  const bt3Btn = document.getElementById("modeSwitchBt3");
  const nhColor = BANK_COLORS[document.getElementById("newListBankBin").value] || "var(--brand)";
  const bt3Color = THIRD_PARTY_COLORS[document.getElementById("newListThirdPartyApp").value] || "#ae2070";

  nhBtn.parentElement.style.borderColor = isNh ? nhColor : bt3Color;
  bt3Btn.style.borderLeftColor = isNh ? nhColor : bt3Color;
  nhBtn.style.background = isNh ? nhColor : "#fff";
  nhBtn.style.color = isNh ? "#fff" : "var(--ink)";
  bt3Btn.style.background = !isNh ? bt3Color : "#fff";
  bt3Btn.style.color = !isNh ? "#fff" : "var(--ink)";
}
document.getElementById("modeSwitchNh").addEventListener("click", () => switchCreatePaymentPanel("nh"));
document.getElementById("modeSwitchBt3").addEventListener("click", () => switchCreatePaymentPanel("bt3"));
document.getElementById("newListBankBin").addEventListener("change", () => switchCreatePaymentPanel(currentCreatePanelMode));
document.getElementById("newListThirdPartyApp").addEventListener("change", () => switchCreatePaymentPanel(currentCreatePanelMode));

document.getElementById("newListMomoQrFile").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) { createMomoQrBase64 = ""; return; }
  const reader = new FileReader();
  reader.onload = () => (createMomoQrBase64 = reader.result);
  reader.readAsDataURL(file);
});

document.getElementById("newListQrFile").addEventListener("change", (e) => {
  const file = e.target.files[0];
  const statusEl = document.getElementById("newQrDecodeStatus");
  if (!file) { createQrBase64 = ""; statusEl.hidden = true; return; }
  if (file.size > 10 * 1024 * 1024) {
    e.target.value = "";
    createQrBase64 = "";
    return showAdminError("Ảnh QR vượt quá 10MB.", "createListAlert");
  }
  const reader = new FileReader();
  reader.onload = async () => {
    createQrBase64 = reader.result;
    const parsed = await decodeQrFromDataUrl(reader.result);
    statusEl.hidden = false;
    if (parsed) {
      document.getElementById("newListBankBin").value = parsed.bin;
      document.getElementById("newListBankAccount").value = parsed.account;
      if (parsed.owner) document.getElementById("newListAccountOwner").value = parsed.owner;
      document.getElementById("newListDynamicQr").checked = true;
      switchCreatePaymentPanel("nh");
      statusEl.className = "qr-decode-status ok";
      statusEl.textContent = `✓ Đã tự động đọc STK ${parsed.account} (Mã NH: ${parsed.bin}) từ ảnh QR — Sẵn sàng tạo VietQR Động!`;
    } else {
      statusEl.className = "qr-decode-status warn";
      statusEl.textContent = "Không đọc được mã VietQR từ ảnh (có thể do ảnh mờ hoặc ví khác). Bạn vẫn có thể chọn Ngân hàng + nhập STK ở dưới để tạo QR Động, hoặc dùng ảnh QR tĩnh này.";
    }
  };
  reader.onerror = () => showAdminError("Không đọc được tệp ảnh QR.", "createListAlert");
  reader.readAsDataURL(file);
});

document.getElementById("createListForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  clearAdminErrors();
  const payload = {
    name: document.getElementById("newListName").value.trim(),
    description: document.getElementById("newListDesc").value.trim(),
    defaultAmount: Number(document.getElementById("newListAmount").value) || 100000,
    slug: document.getElementById("newListSlug").value.trim(),
    studentIdPrefix: document.getElementById("newListMsvPrefix").value.replace(/\.+$/, "").trim(),
    studentIdSuffixDigits: Number(document.getElementById("newListMsvDigits").value) || 3,
    bankBin: document.getElementById("newListBankBin").value.trim(),
    bankAccount: document.getElementById("newListBankAccount").value.trim(),
    accountOwner: document.getElementById("newListAccountOwner").value.trim(),
    enableDynamicQr: document.getElementById("newListDynamicQr").checked,
    thirdPartyApp: document.getElementById("newListThirdPartyApp").value,
    momoPhone: document.getElementById("newListMomoPhone").value.trim(),
    momoOwner: document.getElementById("newListMomoOwner").value.trim(),
    googleSheetWebhookUrl: document.getElementById("newListWebhook").value.trim(),
    maxSubmissions: document.getElementById("newListMaxSubs").value ? Number(document.getElementById("newListMaxSubs").value) : null,
    expiresAt: document.getElementById("newListExpires").value || "",
    active: document.getElementById("newListActive").checked,
    isPrimary: document.getElementById("newListPrimary").checked,
    createLink: true
  };
  if (!payload.name) {
    return showAdminError("Vui lòng nhập Tên đợt đóng tiền.", "createListAlert");
  }
  if (payload.enableDynamicQr && (!payload.bankBin || !payload.bankAccount)) {
    return showAdminError("Để bật VietQR Động, vui lòng chọn Ngân hàng nhận và nhập Số tài khoản nhận.", "createListAlert");
  }
  if (createLogoBase64) payload.logoBase64 = createLogoBase64;
  if (createQrBase64) payload.qrBase64 = createQrBase64;
  if (createMomoQrBase64) payload.momoQrBase64 = createMomoQrBase64;

  try {
    await apiFetch(
      "/api/admin/lists",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      },
      "createListAlert"
    );
    e.target.reset();
    createLogoBase64 = "";
    createQrBase64 = "";
    createMomoQrBase64 = "";
    document.getElementById("newQrDecodeStatus").hidden = true;
    document.getElementById("newListDesc").value = "Được tạo bởi Nguyễn Mạnh Dũng - Sinh viên ĐHCNKTHY (HYUTE)";
    document.getElementById("newListAmount").value = "100000";
    document.getElementById("newListMsvDigits").value = "3";
    document.getElementById("newListActive").checked = true;
    await loadDashboard();
  } catch {
    // Error already displayed by apiFetch
  }
});

window.copyUrl = async (url, btn) => {
  await navigator.clipboard.writeText(url);
  const old = btn.textContent;
  btn.textContent = "Đã chép ✓";
  setTimeout(() => (btn.textContent = old), 1400);
};

window.toggleLink = async (id, active) => {
  await apiFetch(`/api/admin/links/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ active })
  });
  await loadDashboard();
};

window.renewLink = async (id) => {
  const input = prompt(
    "Nhập số ngày muốn gia hạn thêm (ví dụ: 30), hoặc ngày hết hạn (YYYY-MM-DD),\nhoặc ĐỂ TRỐNG rồi bấm OK để mở vĩnh viễn (không giới hạn thời gian):",
    ""
  );
  if (input === null) return;
  const trimmed = input.trim();
  let expiresAt = "";
  if (trimmed) {
    if (/^\d+$/.test(trimmed)) {
      expiresAt = new Date(Date.now() + Number(trimmed) * 24 * 60 * 60 * 1000).toISOString();
    } else {
      const parsed = new Date(trimmed);
      if (Number.isNaN(parsed.getTime())) {
        return alert("Định dạng không hợp lệ. Vui lòng nhập số ngày (VD: 30), ngày YYYY-MM-DD, hoặc để trống.");
      }
      expiresAt = parsed.toISOString();
    }
  }
  await apiFetch(`/api/admin/links/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ expiresAt, active: true })
  });
  await loadDashboard();
};

window.deleteLink = async (id) => {
  if (!confirm("Xóa đường link này? Người dùng sẽ không thể truy cập link này nữa.")) return;
  await apiFetch(`/api/admin/links/${id}`, { method: "DELETE" });
  await loadDashboard();
};

window.deleteList = async (id) => {
  if (!confirm("Xóa danh sách này sẽ xóa toàn bộ link và dữ liệu thuộc danh sách đó. Tiếp tục?")) return;
  await apiFetch(`/api/admin/lists/${id}`, { method: "DELETE" });
  await loadDashboard();
};

window.deleteSubmission = async (id) => {
  if (!confirm("Xóa dòng giao dịch này khỏi trang tính?")) return;
  await apiFetch(`/api/admin/submissions/${id}`, { method: "DELETE" });
  await loadDashboard();
};

window.toggleSubStatus = async (id, nextStatus) => {
  await apiFetch(`/api/admin/submissions/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: nextStatus })
  });
  await loadDashboard();
};

window.openEditList = (id) => {
  const list = adminData.lists.find((l) => l.id === id);
  if (!list) return;
  pendingQrBase64 = "";
  pendingLogoBase64 = "";
  pendingMomoQrBase64 = "";
  document.getElementById("editListId").value = list.id;
  document.getElementById("editListName").value = list.name;
  document.getElementById("editListDesc").value = list.description || "";
  document.getElementById("editListLogoFile").value = "";
  document.getElementById("editListAmount").value = list.defaultAmount;
  document.getElementById("editListMsvPrefix").value = list.studentIdPrefix || "";
  document.getElementById("editListMsvDigits").value = list.studentIdSuffixDigits || 3;
  updateMsvRulePreview();
  document.getElementById("editListWebhook").value = list.googleSheetWebhookUrl || "";
  document.getElementById("editListBankBin").value = list.bankBin || "";
  document.getElementById("editListBankAccount").value = list.bankAccount || "";
  document.getElementById("editListAccountOwner").value = list.accountOwner || "";
  document.getElementById("editListDynamicQr").checked = Boolean(list.enableDynamicQr);
  document.getElementById("editListThirdPartyApp").value = list.thirdPartyApp || "Ví MoMo";
  document.getElementById("editListMomoPhone").value = list.momoPhone || "";
  document.getElementById("editListMomoOwner").value = list.momoOwner || "";
  document.getElementById("editListMomoQrFile").value = "";
  document.getElementById("editQrDecodeStatus").hidden = true;
  document.getElementById("editListQrFile").value = "";
  const qrPrev = document.getElementById("editListQrPreview");
  const qrEmpty = document.getElementById("editListQrEmpty");
  if (list.enableDynamicQr && list.bankBin && list.bankAccount) {
    qrPrev.src = `https://img.vietqr.io/image/${list.bankBin}-${encodeURIComponent(list.bankAccount)}-compact2.png?amount=${list.defaultAmount || 100000}`;
    qrPrev.hidden = false;
    qrEmpty.hidden = true;
  } else if (list.qrImageUrl) {
    qrPrev.src = list.qrImageUrl;
    qrPrev.hidden = false;
    qrEmpty.hidden = true;
  } else {
    qrPrev.hidden = true;
    qrEmpty.hidden = false;
  }
  document.getElementById("editListMsg").hidden = true;
  document.getElementById("editListModal").hidden = false;
};

document.getElementById("editListQrFile").addEventListener("change", (e) => {
  const file = e.target.files[0];
  const statusEl = document.getElementById("editQrDecodeStatus");
  if (!file) { statusEl.hidden = true; return; }
  const reader = new FileReader();
  reader.onload = async () => {
    pendingQrBase64 = reader.result;
    const qrPrev = document.getElementById("editListQrPreview");
    qrPrev.src = reader.result;
    qrPrev.hidden = false;
    document.getElementById("editListQrEmpty").hidden = true;

    const parsed = await decodeQrFromDataUrl(reader.result);
    statusEl.hidden = false;
    if (parsed) {
      document.getElementById("editListBankBin").value = parsed.bin;
      document.getElementById("editListBankAccount").value = parsed.account;
      if (parsed.owner) document.getElementById("editListAccountOwner").value = parsed.owner;
      document.getElementById("editListDynamicQr").checked = true;
      statusEl.className = "qr-decode-status ok";
      statusEl.textContent = `✓ Đã tự động đọc STK ${parsed.account} (Mã NH: ${parsed.bin}) — Sẵn sàng tạo VietQR Động!`;
    } else {
      statusEl.className = "qr-decode-status warn";
      statusEl.textContent = "Không tự đọc được VietQR từ ảnh. Bạn có thể chọn Ngân hàng + nhập STK bên dưới để bật VietQR Động.";
    }
  };
  reader.readAsDataURL(file);
});

document.getElementById("editListLogoFile").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => (pendingLogoBase64 = reader.result);
  reader.readAsDataURL(file);
});

document.getElementById("editListMomoQrFile").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) { pendingMomoQrBase64 = ""; return; }
  const reader = new FileReader();
  reader.onload = () => (pendingMomoQrBase64 = reader.result);
  reader.readAsDataURL(file);
});

document.getElementById("clearMomoQrBtn").addEventListener("click", async () => {
  const id = document.getElementById("editListId").value;
  await apiFetch(`/api/admin/lists/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ clearMomoQr: true })
  });
  pendingMomoQrBase64 = "";
  document.getElementById("editListMsg").hidden = false;
  document.getElementById("editListMsg").textContent = "Đã xóa ảnh QR MoMo!";
  await loadDashboard();
});

document.getElementById("resetLogoBtn").addEventListener("click", async () => {
  const id = document.getElementById("editListId").value;
  await fetch(`/api/admin/lists/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ resetLogo: true })
  });
  document.getElementById("editListMsg").hidden = false;
  document.getElementById("editListMsg").textContent = "Đã khôi phục logo NMD mặc định!";
  await loadDashboard();
});

function updateMsvRulePreview() {
  const prefix = document.getElementById("editListMsvPrefix").value.replace(/\.+$/, "").trim();
  const digits = Math.max(1, Math.min(10, Number(document.getElementById("editListMsvDigits").value) || 3));
  const el = document.getElementById("msvRulePreview");
  if (!prefix) {
    el.textContent = "Đang để tự do (không giới hạn định dạng mã sinh viên).";
  } else {
    el.textContent = `Bắt buộc: "${prefix}" + đúng ${digits} chữ số (VD: ${prefix}${"0".repeat(Math.max(0, digits - 1))}1). Thiếu hoặc thừa số sẽ bị từ chối.`;
  }
}
document.getElementById("editListMsvPrefix").addEventListener("input", updateMsvRulePreview);
document.getElementById("editListMsvDigits").addEventListener("input", updateMsvRulePreview);

document.getElementById("saveEditListBtn").addEventListener("click", async () => {
  const id = document.getElementById("editListId").value;
  const payload = {
    name: document.getElementById("editListName").value.trim(),
    description: document.getElementById("editListDesc").value.trim(),
    defaultAmount: Number(document.getElementById("editListAmount").value) || 100000,
    studentIdPrefix: document.getElementById("editListMsvPrefix").value.replace(/\.+$/, "").trim(),
    studentIdSuffixDigits: Number(document.getElementById("editListMsvDigits").value) || 3,
    bankBin: document.getElementById("editListBankBin").value.trim(),
    bankAccount: document.getElementById("editListBankAccount").value.trim(),
    accountOwner: document.getElementById("editListAccountOwner").value.trim(),
    enableDynamicQr: document.getElementById("editListDynamicQr").checked,
    thirdPartyApp: document.getElementById("editListThirdPartyApp").value,
    momoPhone: document.getElementById("editListMomoPhone").value.trim(),
    momoOwner: document.getElementById("editListMomoOwner").value.trim(),
    googleSheetWebhookUrl: document.getElementById("editListWebhook").value.trim()
  };
  if (pendingQrBase64) payload.qrBase64 = pendingQrBase64;
  if (pendingLogoBase64) payload.logoBase64 = pendingLogoBase64;
  if (pendingMomoQrBase64) payload.momoQrBase64 = pendingMomoQrBase64;
  const res = await fetch(`/api/admin/lists/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const result = await res.json().catch(() => ({}));
  const msg = document.getElementById("editListMsg");
  msg.hidden = false;
  if (res.ok && result.ok) {
    msg.style.color = "var(--success)";
    msg.textContent = "Đã lưu thay đổi!";
    await loadDashboard();
  } else {
    msg.style.color = "var(--danger)";
    msg.textContent = "Lỗi khi lưu: " + (result.error || `Mã ${res.status}`);
  }
});

document.getElementById("clearQrBtn").addEventListener("click", async () => {
  const id = document.getElementById("editListId").value;
  await apiFetch(`/api/admin/lists/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ clearQr: true })
  });
  pendingQrBase64 = "";
  document.getElementById("editListQrPreview").hidden = true;
  document.getElementById("editListQrEmpty").hidden = false;
  document.getElementById("editListMsg").hidden = false;
  document.getElementById("editListMsg").textContent = "Đã xóa ảnh QR!";
  await loadDashboard();
});

document.getElementById("closeEditListBtn").addEventListener("click", () => (document.getElementById("editListModal").hidden = true));
document.getElementById("cancelEditListBtn").addEventListener("click", () => (document.getElementById("editListModal").hidden = true));

window.viewBill = (billPath, name) => {
  document.getElementById("billModalTitle").textContent = `Bill chuyển khoản - ${name}`;
  const body = document.getElementById("billModalBody");
  body.innerHTML = billPath.toLowerCase().endsWith(".pdf")
    ? `<iframe src="${billPath}" style="width:100%;height:65vh;border:none;"></iframe>`
    : `<img src="${billPath}" alt="Bill ${name}" />`;
  document.getElementById("billModal").hidden = false;
};
document.getElementById("closeBillModalBtn").addEventListener("click", () => (document.getElementById("billModal").hidden = true));

let currentQrLinkUrl = "";
let currentQrSlug = "";

window.openLinkQr = (url, slug) => {
  currentQrLinkUrl = url;
  currentQrSlug = slug || "link";
  const qrApi = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=10&data=${encodeURIComponent(url)}`;
  document.getElementById("linkQrTitle").textContent = `Mã QR: /pay/${currentQrSlug}`;
  document.getElementById("linkQrImg").src = qrApi;
  document.getElementById("linkQrSlugBadge").textContent = `NMD Pay · /pay/${currentQrSlug}`;
  document.getElementById("linkQrUrlText").textContent = url;
  document.getElementById("linkQrModal").hidden = false;
};

document.getElementById("closeLinkQrBtn").addEventListener("click", () => {
  document.getElementById("linkQrModal").hidden = true;
});

document.getElementById("copyLinkQrUrlBtn").addEventListener("click", async () => {
  await navigator.clipboard.writeText(currentQrLinkUrl);
  const btn = document.getElementById("copyLinkQrUrlBtn");
  btn.textContent = "Đã chép ✓";
  setTimeout(() => (btn.textContent = "Copy Link"), 1400);
});

document.getElementById("downloadLinkQrBtn").addEventListener("click", async () => {
  const qrApi = `https://api.qrserver.com/v1/create-qr-code/?size=360x360&margin=10&data=${encodeURIComponent(currentQrLinkUrl)}`;
  try {
    const res = await fetch(qrApi);
    const blob = await res.blob();
    const imgUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const w = 440;
      const h = 510;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#1e3a8a";
      ctx.lineWidth = 4;
      ctx.strokeRect(18, 18, w - 36, h - 36);

      ctx.fillStyle = "#1e3a8a";
      ctx.font = "bold 18px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("QUÉT MÃ QR ĐỂ MỞ LINK", w / 2, 58);

      ctx.strokeStyle = "#e5e7eb";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(48, 76, 344, 344);
      ctx.drawImage(img, 58, 86, 324, 324);

      ctx.fillStyle = "#374151";
      ctx.font = "bold 15px sans-serif";
      ctx.fillText(`NMD Pay · /pay/${currentQrSlug}`, w / 2, 452);
      ctx.fillStyle = "#6b7280";
      ctx.font = "12px sans-serif";
      ctx.fillText(currentQrLinkUrl.slice(0, 54), w / 2, 476);

      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = `qr-link-${currentQrSlug}.png`;
      a.click();
      URL.revokeObjectURL(imgUrl);
    };
    img.src = imgUrl;
  } catch {
    window.open(qrApi, "_blank");
  }
});

document.getElementById("filterListSelect").addEventListener("change", renderTable);
document.getElementById("adminSearch").addEventListener("input", renderTable);

checkSession();
