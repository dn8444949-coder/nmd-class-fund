const PAYMENT_PROVIDERS = [
  { group: "Ví điện tử & Ứng dụng bên thứ 3", name: "Ví MoMo", code: "MOMO" },
  { group: "Ví điện tử & Ứng dụng bên thứ 3", name: "ZaloPay", code: "ZALOPAY" },
  { group: "Ví điện tử & Ứng dụng bên thứ 3", name: "Viettel Money", code: "VIETTEL" },
  { group: "Ví điện tử & Ứng dụng bên thứ 3", name: "VNPay", code: "VNPAY" },
  { group: "Ví điện tử & Ứng dụng bên thứ 3", name: "ShopeePay", code: "SHOPEEPAY" },
  { group: "Ví điện tử & Ứng dụng bên thứ 3", name: "VNPT Money", code: "VNPT" },
  { group: "Ví điện tử & Ứng dụng bên thứ 3", name: "MobiFone Money", code: "MOBIFONE" },
  { group: "Ví điện tử & Ứng dụng bên thứ 3", name: "Foxpay", code: "FOXPAY" },
  { group: "Ví điện tử & Ứng dụng bên thứ 3", name: "Payoo", code: "PAYOO" },
  { group: "Ví điện tử & Ứng dụng bên thứ 3", name: "Apple Pay / Google Pay", code: "APPLE/GPAY" },
  { group: "Ví điện tử & Ứng dụng bên thứ 3", name: "PayPal", code: "PAYPAL" },

  { group: "Ngân hàng Việt Nam", name: "Vietcombank (Ngoại thương VN)", code: "VCB" },
  { group: "Ngân hàng Việt Nam", name: "BIDV (Đầu tư & Phát triển VN)", code: "BIDV" },
  { group: "Ngân hàng Việt Nam", name: "VietinBank (Công thương VN)", code: "CTG" },
  { group: "Ngân hàng Việt Nam", name: "Agribank (Nông nghiệp & PTNT)", code: "AGR" },
  { group: "Ngân hàng Việt Nam", name: "Techcombank (Kỹ thương VN)", code: "TCB" },
  { group: "Ngân hàng Việt Nam", name: "MB Bank (Quân đội)", code: "MBB" },
  { group: "Ngân hàng Việt Nam", name: "ACB (Á Châu)", code: "ACB" },
  { group: "Ngân hàng Việt Nam", name: "VPBank (Việt Nam Thịnh Vượng)", code: "VPB" },
  { group: "Ngân hàng Việt Nam", name: "TPBank (Tiên Phong)", code: "TPB" },
  { group: "Ngân hàng Việt Nam", name: "Sacombank (Sài Gòn Thương Tín)", code: "STB" },
  { group: "Ngân hàng Việt Nam", name: "HDBank (Phát triển TP.HCM)", code: "HDB" },
  { group: "Ngân hàng Việt Nam", name: "VIB (Quốc tế)", code: "VIB" },
  { group: "Ngân hàng Việt Nam", name: "SHB (Sài Gòn - Hà Nội)", code: "SHB" },
  { group: "Ngân hàng Việt Nam", name: "MSB (Hàng Hải)", code: "MSB" },
  { group: "Ngân hàng Việt Nam", name: "OCB (Phương Đông)", code: "OCB" },
  { group: "Ngân hàng Việt Nam", name: "SeABank (Đông Nam Á)", code: "SSB" },
  { group: "Ngân hàng Việt Nam", name: "Eximbank (Xuất Nhập Khẩu)", code: "EIB" },
  { group: "Ngân hàng Việt Nam", name: "LPBank (Lộc Phát / Liên Việt)", code: "LPB" },
  { group: "Ngân hàng Việt Nam", name: "Nam A Bank (Nam Á)", code: "NAB" },
  { group: "Ngân hàng Việt Nam", name: "Bac A Bank (Bắc Á)", code: "BAB" },
  { group: "Ngân hàng Việt Nam", name: "ABBank (An Bình)", code: "ABB" },
  { group: "Ngân hàng Việt Nam", name: "BVBank (Bản Việt)", code: "BVB" },
  { group: "Ngân hàng Việt Nam", name: "VietBank (Việt Nam Thương Tín)", code: "VBB" },
  { group: "Ngân hàng Việt Nam", name: "VietABank (Việt Á)", code: "VAB" },
  { group: "Ngân hàng Việt Nam", name: "NCB (Quốc Dân)", code: "NCB" },
  { group: "Ngân hàng Việt Nam", name: "PVcomBank (Đại Chúng)", code: "PVCB" },
  { group: "Ngân hàng Việt Nam", name: "PGBank (Thịnh Vượng & Phát Triển)", code: "PGB" },
  { group: "Ngân hàng Việt Nam", name: "Kienlongbank (Kiên Long)", code: "KLB" },
  { group: "Ngân hàng Việt Nam", name: "Saigonbank (Sài Gòn Công Thương)", code: "SGB" },
  { group: "Ngân hàng Việt Nam", name: "BaoViet Bank (Bảo Việt)", code: "BVB-INS" },
  { group: "Ngân hàng Việt Nam", name: "MBV (OceanBank cũ)", code: "MBV" },
  { group: "Ngân hàng Việt Nam", name: "VCBNeo (CBBank cũ)", code: "VCBNEO" },
  { group: "Ngân hàng Việt Nam", name: "Vikki Bank (Đông Á cũ)", code: "VIKKI" },
  { group: "Ngân hàng Việt Nam", name: "GPBank (Dầu Khí Toàn Cầu)", code: "GPB" },
  { group: "Ngân hàng Việt Nam", name: "Cake by VPBank (Ngân hàng số)", code: "CAKE" },
  { group: "Ngân hàng Việt Nam", name: "Ubank by VPBank (Ngân hàng số)", code: "UBANK" },
  { group: "Ngân hàng Việt Nam", name: "Timo by BVBank (Ngân hàng số)", code: "TIMO" },
  { group: "Ngân hàng Việt Nam", name: "TNEX (Ngân hàng số MSB)", code: "TNEX" },
  { group: "Ngân hàng Việt Nam", name: "Liobank by OCB (Ngân hàng số)", code: "LIO" },
  { group: "Ngân hàng Việt Nam", name: "Co-opBank (Hợp tác xã VN)", code: "COOP" },
  { group: "Ngân hàng Việt Nam", name: "VBSP (Chính sách Xã hội)", code: "VBSP" },
  { group: "Ngân hàng Việt Nam", name: "Shinhan Bank Việt Nam", code: "SHBVN" },
  { group: "Ngân hàng Việt Nam", name: "HSBC Việt Nam", code: "HSBC" },
  { group: "Ngân hàng Việt Nam", name: "Standard Chartered Việt Nam", code: "SCVN" },
  { group: "Ngân hàng Việt Nam", name: "Woori Bank Việt Nam", code: "WOORI" },
  { group: "Ngân hàng Việt Nam", name: "UOB Việt Nam", code: "UOB" },
  { group: "Ngân hàng Việt Nam", name: "Public Bank Việt Nam", code: "PBVN" },
  { group: "Ngân hàng Việt Nam", name: "CIMB Việt Nam", code: "CIMB" },
  { group: "Ngân hàng Việt Nam", name: "Indovina Bank (IVB)", code: "IVB" },
  { group: "Ngân hàng Việt Nam", name: "VRB (Liên doanh Việt - Nga)", code: "VRB" }
];

let currentSlug = "";
let defaultListAmount = 100000;
let msvRule = { prefix: "", digits: 3 };
let dynamicQrConfig = { enabled: false, bankBin: "", bankAccount: "", accountOwner: "", listName: "" };
let listPaymentState = { hasBankQr: false, hasMomo: false, qrImageUrl: "" };
let infoConfirmed = false;
let billFilePayload = null;

// Extract slug from /pay/<slug> if present
const pathMatch = window.location.pathname.match(/^\/pay\/([^/]+)/);
if (pathMatch) {
  currentSlug = decodeURIComponent(pathMatch[1]);
}

const bankDropdown = document.getElementById("bankDropdown");
const bankTrigger = document.getElementById("bankTrigger");
const bankPopover = document.getElementById("bankPopover");
const bankSearchInput = document.getElementById("bankSearchInput");
const bankListScroll = document.getElementById("bankListScroll");
const bankNameInput = document.getElementById("bankName");
const selectedBankText = document.getElementById("selectedBankText");

const fullNameInput = document.getElementById("fullName");
const studentIdInput = document.getElementById("studentId");
const phoneInput = document.getElementById("phone");
const accountNumberInput = document.getElementById("accountNumber");
const amountInput = document.getElementById("amount");
const amountDisplayInput = document.getElementById("amountDisplay");
const syntaxPreview = document.getElementById("syntaxPreview");

function formatVND(val) {
  return new Intl.NumberFormat("vi-VN").format(Number(val) || 0) + " đ";
}

function normalizeText(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function renderBankList(filter = "") {
  const q = normalizeText(filter.trim());
  const filtered = PAYMENT_PROVIDERS.filter(
    (p) => normalizeText(p.name).includes(q) || normalizeText(p.code).includes(q)
  );

  bankListScroll.innerHTML = "";
  if (filtered.length === 0) {
    bankListScroll.innerHTML = `<div class="bank-empty">Không tìm thấy "${filter}"</div>`;
    return;
  }

  let currentGroup = "";
  for (const item of filtered) {
    if (item.group !== currentGroup) {
      currentGroup = item.group;
      const groupEl = document.createElement("div");
      groupEl.className = "bank-group-label";
      groupEl.textContent = currentGroup;
      bankListScroll.appendChild(groupEl);
    }

    const opt = document.createElement("button");
    opt.type = "button";
    opt.className = "bank-option" + (bankNameInput.value === item.name ? " selected" : "");
    opt.innerHTML = `<span>${item.name}</span><span class="bank-code">${item.code}</span>`;
    opt.addEventListener("click", () => {
      bankNameInput.value = item.name;
      selectedBankText.textContent = `${item.name} (${item.code})`;
      selectedBankText.classList.remove("placeholder");
      closeBankPopover();
      checkInfoReadyAndToggleQr();
    });
    bankListScroll.appendChild(opt);
  }
}

function openBankPopover() {
  bankPopover.hidden = false;
  bankTrigger.setAttribute("aria-expanded", "true");
  renderBankList(bankSearchInput.value);
  setTimeout(() => bankSearchInput.focus(), 20);
}

function closeBankPopover() {
  bankPopover.hidden = true;
  bankTrigger.setAttribute("aria-expanded", "false");
}

bankTrigger.addEventListener("click", () => {
  if (bankPopover.hidden) openBankPopover();
  else closeBankPopover();
});
bankSearchInput.addEventListener("input", (e) => renderBankList(e.target.value));
document.addEventListener("click", (e) => {
  if (!bankDropdown.contains(e.target)) closeBankPopover();
});

function updateDynamicQrImage() {
  if (!dynamicQrConfig.enabled || !dynamicQrConfig.bankBin || !dynamicQrConfig.bankAccount) return;
  const msv = studentIdInput.value.trim() || "MSV";
  const name = fullNameInput.value.trim() || "Sinh vien";
  const addInfo = `${msv} ${name} ${dynamicQrConfig.listName || "NMD Pay"}`
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 50);
  let qrUrl = `https://img.vietqr.io/image/${encodeURIComponent(dynamicQrConfig.bankBin)}-${encodeURIComponent(dynamicQrConfig.bankAccount)}-compact2.png?amount=${encodeURIComponent(defaultListAmount)}&addInfo=${encodeURIComponent(addInfo)}`;
  if (dynamicQrConfig.accountOwner) {
    qrUrl += `&accountName=${encodeURIComponent(dynamicQrConfig.accountOwner)}`;
  }
  document.getElementById("qrPlaceholder").hidden = true;
  document.getElementById("qrActive").hidden = false;
  document.getElementById("qrImage").src = qrUrl;
}

function validateStudentInfoWithAlert() {
  const name = fullNameInput.value.replace(/\s+/g, " ").trim();
  if (!name) {
    showAlert("Vui lòng nhập Họ và tên.", "error", fullNameInput);
    return false;
  }
  if (!/^\p{L}+(?: \p{L}+)*$/u.test(name)) {
    showAlert("Họ và tên không hợp lệ: chỉ được nhập chữ cái, không chứa số hoặc ký tự đặc biệt.", "error", fullNameInput);
    return false;
  }
  fullNameInput.value = name;

  const msv = studentIdInput.value.trim();
  if (!msv) {
    showAlert("Vui lòng nhập Mã sinh viên.", "error", studentIdInput);
    return false;
  }
  if (msvRule.prefix) {
    const esc = msvRule.prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (!new RegExp(`^${esc}\\d{${msvRule.digits}}$`).test(msv)) {
      showAlert(
        `Mã sinh viên không hợp lệ. Bắt buộc bắt đầu bằng "${msvRule.prefix}" và theo sau đúng ${msvRule.digits} chữ số (VD: ${msvRule.prefix}${"0".repeat(Math.max(0, msvRule.digits - 1))}1).`,
        "error",
        studentIdInput
      );
      return false;
    }
  }
  if (!bankNameInput.value.trim()) {
    showAlert("Vui lòng chọn Ngân hàng hoặc Ví điện tử.", "error", bankTrigger);
    return false;
  }
  const phoneVal = phoneInput.value.replace(/\s+/g, "").trim();
  if (!phoneVal || !/^\+?\d{9,12}$/.test(phoneVal)) {
    showAlert("Vui lòng nhập Số điện thoại hợp lệ (9–12 chữ số).", "error", phoneInput);
    return false;
  }
  phoneInput.value = phoneVal;
  if (!accountNumberInput.value.trim()) {
    showAlert("Vui lòng nhập Số tài khoản ngân hàng / SĐT ví.", "error", accountNumberInput);
    return false;
  }
  return true;
}

function setInfoLocked(locked) {
  infoConfirmed = locked;
  fullNameInput.readOnly = locked;
  studentIdInput.readOnly = locked;
  phoneInput.readOnly = locked;
  accountNumberInput.readOnly = locked;
  bankTrigger.disabled = locked;
  bankTrigger.style.opacity = locked ? "0.7" : "1";
  document.getElementById("confirmInfoBtn").hidden = locked;
  document.getElementById("editInfoBtn").hidden = !locked;
  document.getElementById("infoConfirmedBadge").hidden = !locked;
  checkInfoReadyAndToggleQr();
}

document.getElementById("confirmInfoBtn").addEventListener("click", () => {
  document.getElementById("formAlert").hidden = true;
  document.querySelectorAll(".field-error").forEach((n) => n.classList.remove("field-error"));
  if (!validateStudentInfoWithAlert()) return;
  setInfoLocked(true);
});

document.getElementById("editInfoBtn").addEventListener("click", () => {
  setInfoLocked(false);
});

function checkInfoReadyAndToggleQr() {
  const ready = infoConfirmed;
  const billNotice = document.getElementById("billLockNotice");
  const dz = document.getElementById("dropzone");

  if (ready) {
    billNotice.hidden = true;
    dz.style.opacity = "1";
    dz.style.pointerEvents = "auto";
  } else {
    billNotice.hidden = false;
    dz.style.opacity = "0.55";
    dz.style.pointerEvents = "none";
  }

  const hasAnyQr = listPaymentState.hasBankQr || listPaymentState.hasMomo;
  const tabsEl = document.getElementById("paymentMethodTabs");
  if (!hasAnyQr) {
    tabsEl.hidden = true;
    document.getElementById("qrPlaceholder").hidden = false;
    document.getElementById("qrActive").hidden = true;
    document.getElementById("qrPlaceholderMsg").innerHTML = "Khu vực đặt mã QR đang để trống.<br />Sẽ tự động hiển thị khi quản trị viên cập nhật QR.";
    return;
  }

  if (!ready) {
    tabsEl.hidden = true;
    document.getElementById("qrPlaceholder").hidden = false;
    document.getElementById("qrActive").hidden = true;
    document.getElementById("qrPlaceholderMsg").textContent =
      'Điền đầy đủ thông tin và bấm "Xác nhận thông tin & Hiện mã QR" để hiển thị mã QR chuyển khoản.';
    return;
  }

  document.getElementById("qrPlaceholder").hidden = true;
  document.getElementById("qrActive").hidden = false;
  tabsEl.hidden = !(listPaymentState.hasBankQr && listPaymentState.hasMomo);
  if (dynamicQrConfig.enabled) {
    updateDynamicQrImage();
  }
}

function updateSyntaxPreview() {
  const msv = studentIdInput.value.trim() || "MSV";
  const name = fullNameInput.value.trim() || "Họ tên";
  syntaxPreview.textContent = `${msv} - ${name} - Đóng quỹ lớp HYUTE`;
  checkInfoReadyAndToggleQr();
}
studentIdInput.addEventListener("input", updateSyntaxPreview);
fullNameInput.addEventListener("input", updateSyntaxPreview);
accountNumberInput.addEventListener("input", checkInfoReadyAndToggleQr);

document.getElementById("copySyntaxBtn").addEventListener("click", async () => {
  await navigator.clipboard.writeText(syntaxPreview.textContent);
  const btn = document.getElementById("copySyntaxBtn");
  btn.textContent = "Đã chép ✓";
  setTimeout(() => (btn.textContent = "Sao chép"), 1600);
});

// File upload
const dropzone = document.getElementById("dropzone");
const billFileInput = document.getElementById("billFile");
const dropzoneEmpty = document.getElementById("dropzoneEmpty");
const dropzonePreview = document.getElementById("dropzonePreview");
const billPreviewImg = document.getElementById("billPreviewImg");
const billFileNameText = document.getElementById("billFileNameText");

function handleSelectedFile(file) {
  if (!file) return;
  if (file.size > 10 * 1024 * 1024) {
    showAlert("Tệp bill vượt quá giới hạn 10MB.", "error");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    billFilePayload = { name: file.name, type: file.type, base64: reader.result };
    dropzoneEmpty.hidden = true;
    dropzonePreview.hidden = false;
    billFileNameText.textContent = file.name;
    if (file.type.startsWith("image/")) {
      billPreviewImg.src = reader.result;
      billPreviewImg.hidden = false;
    } else {
      billPreviewImg.hidden = true;
    }
  };
  reader.readAsDataURL(file);
}

dropzone.addEventListener("click", (e) => {
  if (e.target.id === "removeFileBtn") return;
  billFileInput.click();
});
billFileInput.addEventListener("change", (e) => handleSelectedFile(e.target.files[0]));
dropzone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropzone.classList.add("dragover");
});
dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
dropzone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropzone.classList.remove("dragover");
  handleSelectedFile(e.dataTransfer.files[0]);
});
document.getElementById("removeFileBtn").addEventListener("click", (e) => {
  e.stopPropagation();
  billFilePayload = null;
  billFileInput.value = "";
  dropzoneEmpty.hidden = false;
  dropzonePreview.hidden = true;
  billPreviewImg.hidden = true;
});

function showAlert(msg, type = "error", focusEl = null) {
  const el = document.getElementById("formAlert");
  el.textContent = msg;
  el.className = `form-alert ${type}`;
  el.hidden = false;
  document.querySelectorAll(".field-error").forEach((node) => node.classList.remove("field-error"));
  if (type === "error" && focusEl) {
    focusEl.classList.add("field-error");
    focusEl.focus();
  }
  el.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

window.addEventListener("error", (e) => showAlert("Lỗi giao diện: " + (e.message || "Không xác định")));
window.addEventListener("unhandledrejection", (e) => showAlert("Lỗi kết nối: " + (e.reason?.message || "Không thể kết nối máy chủ")));

async function loadPublicLinkData() {
  const url = currentSlug
    ? `/api/public/link?slug=${encodeURIComponent(currentSlug)}`
    : `/api/public/link`;
  const res = await fetch(url);
  const data = await res.json();

  if (!res.ok || !data.ok) {
    document.getElementById("paymentMain").hidden = true;
    document.getElementById("linkDisabledBox").hidden = false;
    document.getElementById("linkDisabledReason").textContent =
      data.error || "Đường link này không tồn tại hoặc đã bị khóa.";
    return;
  }

  document.getElementById("paymentMain").hidden = false;
  document.getElementById("linkDisabledBox").hidden = true;

  currentSlug = data.link.slug;
  defaultListAmount = data.list.defaultAmount || 100000;
  msvRule = {
    prefix: data.list.studentIdPrefix || "",
    digits: Number(data.list.studentIdSuffixDigits) || 3
  };
  if (msvRule.prefix) {
    studentIdInput.placeholder = `Ví dụ: ${msvRule.prefix}${"0".repeat(Math.max(0, msvRule.digits - 1))}1 (${msvRule.prefix} + ${msvRule.digits} số)`;
  } else {
    studentIdInput.placeholder = "Ví dụ: 10124001";
  }
  const titleEl = document.getElementById("pageListTitle");
  if (titleEl) {
    titleEl.textContent =
      data.list.id === "list-default"
        ? "NMD PAY · XÁC NHẬN CHUYỂN KHOẢN"
        : data.list.name.toUpperCase();
  }
  const subEl = document.getElementById("pageListSubtitle");
  if (subEl && data.list.description) subEl.textContent = data.list.description;
  const logoEl = document.getElementById("pageLogoImg");
  if (logoEl && data.list.logoUrl) logoEl.src = data.list.logoUrl;
  amountInput.value = defaultListAmount;
  if (amountDisplayInput) {
    amountDisplayInput.value = formatVND(defaultListAmount) + " (Cố định)";
  }

  document.getElementById("statCount").textContent = `${data.stats.count || 0} SV`;
  document.getElementById("statTotal").textContent = formatVND(data.stats.totalAmount || 0);

  const recentList = document.getElementById("recentList");
  if (!data.stats.recent || data.stats.recent.length === 0) {
    recentList.innerHTML = `<li class="empty-recent">Chưa có sinh viên nào xác nhận.</li>`;
  } else {
    recentList.innerHTML = data.stats.recent
      .map(
        (s) =>
          `<li><span><strong>${s.fullName}</strong> (${s.studentId})</span><strong>${formatVND(s.amount)}</strong></li>`
      )
      .join("");
  }

  dynamicQrConfig = {
    enabled: Boolean(data.list.enableDynamicQr && data.list.bankBin && data.list.bankAccount),
    bankBin: data.list.bankBin || "",
    bankAccount: data.list.bankAccount || "",
    accountOwner: data.list.accountOwner || "",
    listName: data.list.name || ""
  };

  const hasBankQr = Boolean(dynamicQrConfig.enabled || data.list.qrImageUrl);
  const hasMomo = Boolean(data.list.momoQrUrl || data.list.momoPhone);
  const tabsEl = document.getElementById("paymentMethodTabs");
  const bankPanel = document.getElementById("bankQrPanel");
  const momoPanel = document.getElementById("momoQrPanel");

  const BANK_THEME = {
    "970422": "#141ed2", "970436": "#00703c", "970418": "#006b68", "970415": "#005993",
    "970405": "#ae1c3f", "970407": "#d9232e", "970416": "#0066b3", "970432": "#009245",
    "970423": "#7b2cbf", "970403": "#0054a6", "970437": "#be1e2d", "970441": "#0066b3",
    "970443": "#f37021", "970426": "#f05a22", "970448": "#008744", "970440": "#c8102e"
  };
  const APP_THEME = {
    "Ví MoMo": { main: "#ae2070", bg: "#fdf2f8", border: "#fbcfe8", text: "#831843" },
    "ZaloPay": { main: "#0068ff", bg: "#eff6ff", border: "#bfdbfe", text: "#1e3a8a" },
    "Viettel Money": { main: "#ee0033", bg: "#fef2f2", border: "#fecaca", text: "#991b1b" },
    "ShopeePay": { main: "#ee4d2d", bg: "#fff7ed", border: "#fed7aa", text: "#9a3412" },
    "VNPay": { main: "#005baa", bg: "#eff6ff", border: "#bfdbfe", text: "#1e3a8a" },
    "App bên thứ 3": { main: "#475569", bg: "#f8fafc", border: "#cbd5e1", text: "#1e293b" }
  };
  const bankMainColor = BANK_THEME[data.list.bankBin] || "#1e3a8a";
  const appLabel = data.list.thirdPartyApp || "Ví MoMo";
  const appTheme = APP_THEME[appLabel] || APP_THEME["Ví MoMo"];

  function selectPaymentTab(mode) {
    const isBank = mode === "bank";
    bankPanel.hidden = !isBank;
    momoPanel.hidden = isBank;
    const bBtn = document.getElementById("tabBankQr");
    const mBtn = document.getElementById("tabMomoQr");
    bBtn.style.background = isBank ? bankMainColor : "var(--surface)";
    bBtn.style.color = isBank ? "#fff" : "var(--ink)";
    bBtn.style.borderColor = isBank ? bankMainColor : "var(--border-input)";
    mBtn.style.background = !isBank ? appTheme.main : "var(--surface)";
    mBtn.style.color = !isBank ? "#fff" : "var(--ink)";
    mBtn.style.borderColor = !isBank ? appTheme.main : "var(--border-input)";
  }

  document.getElementById("tabBankQr").onclick = () => selectPaymentTab("bank");
  document.getElementById("tabMomoQr").onclick = () => selectPaymentTab("momo");

  listPaymentState = { hasBankQr, hasMomo, qrImageUrl: data.list.qrImageUrl || "" };

  if (hasBankQr || hasMomo) {
    if (!dynamicQrConfig.enabled && data.list.qrImageUrl) {
      document.getElementById("qrImage").src = data.list.qrImageUrl;
    }

    if (hasMomo) {
      document.getElementById("tabMomoQr").textContent = `2. ${appLabel}`;
      const headingEl = document.getElementById("thirdPartyHeading");
      headingEl.textContent = `CHUYỂN KHOẢN QUA ${appLabel.toUpperCase()}`;
      headingEl.style.color = appTheme.main;
      momoPanel.style.borderColor = appTheme.main;
      momoPanel.style.background = appTheme.bg;
      const mImg = document.getElementById("momoQrImg");
      if (data.list.momoQrUrl) {
        mImg.src = data.list.momoQrUrl;
        mImg.style.borderColor = appTheme.border;
        mImg.hidden = false;
      } else {
        mImg.hidden = true;
      }
      const mInfo = document.getElementById("momoInfoText");
      mInfo.style.color = appTheme.text;
      mInfo.innerHTML = [
        data.list.momoPhone ? `Tài khoản / SĐT (${appLabel}): <strong>${data.list.momoPhone}</strong>` : "",
        data.list.momoOwner ? `Chủ ví: <strong>${data.list.momoOwner}</strong>` : "",
        `Số tiền cố định: <strong>${formatVND(defaultListAmount)}</strong>`
      ].filter(Boolean).join("<br />");

      const copyMomoBtn = document.getElementById("copyMomoBtn");
      copyMomoBtn.style.borderColor = appTheme.main;
      copyMomoBtn.style.color = appTheme.main;
      if (data.list.momoPhone) {
        copyMomoBtn.hidden = false;
        copyMomoBtn.onclick = async () => {
          await navigator.clipboard.writeText(data.list.momoPhone);
          copyMomoBtn.textContent = "Đã chép ✓";
          setTimeout(() => (copyMomoBtn.textContent = "Copy SĐT / TK"), 1400);
        };
      } else {
        copyMomoBtn.hidden = true;
      }
    }

    selectPaymentTab(hasBankQr ? "bank" : "momo");
  }
  checkInfoReadyAndToggleQr();
}

function placeQrCardByViewport() {
  const qrCard = document.getElementById("qrCard");
  const mobileMount = document.getElementById("mobileQrMount");
  const rightCol = document.querySelector(".right-column");
  if (!qrCard || !mobileMount || !rightCol) return;
  if (window.innerWidth <= 820) {
    if (qrCard.parentElement !== mobileMount) mobileMount.appendChild(qrCard);
  } else {
    if (qrCard.parentElement !== rightCol) rightCol.appendChild(qrCard);
  }
}
window.addEventListener("resize", placeQrCardByViewport);
placeQrCardByViewport();

document.getElementById("fund-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const submitBtn = document.getElementById("submitBtn");
  document.getElementById("formAlert").hidden = true;

  const payload = {
    slug: currentSlug,
    fullName: fullNameInput.value.trim(),
    studentId: studentIdInput.value.trim(),
    phone: phoneInput.value.replace(/\s+/g, "").trim(),
    bankName: bankNameInput.value.trim(),
    accountNumber: document.getElementById("accountNumber").value.trim(),
    amount: Number(amountInput.value),
    note: document.getElementById("note").value.trim(),
    confirmed: document.getElementById("confirmed").checked,
    billFileName: billFilePayload?.name || "",
    billBase64: billFilePayload?.base64 || ""
  };

  if (!payload.fullName) {
    return showAlert("Vui lòng nhập Họ và tên.", "error", fullNameInput);
  }
  const normalizedFullName = payload.fullName.replace(/\s+/g, " ").trim();
  if (!/^\p{L}+(?: \p{L}+)*$/u.test(normalizedFullName)) {
    return showAlert("Họ và tên không hợp lệ: chỉ được nhập chữ cái, không chứa số hoặc ký tự đặc biệt.", "error", fullNameInput);
  }
  payload.fullName = normalizedFullName;

  if (!payload.studentId) {
    return showAlert("Vui lòng nhập Mã sinh viên.", "error", studentIdInput);
  }
  if (msvRule.prefix) {
    const esc = msvRule.prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`^${esc}\\d{${msvRule.digits}}$`);
    if (!re.test(payload.studentId)) {
      return showAlert(
        `Mã sinh viên không hợp lệ. Bắt buộc bắt đầu bằng "${msvRule.prefix}" và theo sau đúng ${msvRule.digits} chữ số (VD: ${msvRule.prefix}${"0".repeat(Math.max(0, msvRule.digits - 1))}1).`,
        "error",
        studentIdInput
      );
    }
  }
  if (!payload.bankName) {
    return showAlert("Vui lòng chọn Ngân hàng hoặc Ví điện tử.", "error", bankTrigger);
  }
  if (!payload.accountNumber) {
    return showAlert("Vui lòng nhập Số tài khoản ngân hàng / SĐT ví.", "error", document.getElementById("accountNumber"));
  }
  if (!payload.billBase64) {
    return showAlert("Vui lòng tải lên ảnh hoặc tệp bill chuyển khoản.", "error", dropzone);
  }
  if (!payload.confirmed) {
    return showAlert("Vui lòng tích vào ô cam kết thông tin chính xác.", "error", document.getElementById("confirmed"));
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "Đang lưu lên trang tính...";

  try {
    const res = await fetch("/api/public/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    if (!res.ok || !result.ok) {
      throw new Error(result.error || "Không thể gửi thông tin.");
    }

    const syncNote = result.sheetSync?.synced
      ? "Đã đồng bộ thẳng lên Google Sheets!"
      : "Đã ghi nhận vào trang tính của lớp!";
    showAlert(`Xác nhận thành công! ${syncNote}`, "success");

    if (result.entry?.id) {
      document.getElementById("lastReceiptId").textContent = result.entry.id;
      document.getElementById("downloadReceiptImgBtn").href = `/receipt/${encodeURIComponent(result.entry.id)}?image=1`;
      document.getElementById("downloadReceiptPdfBtn").href = `/receipt/${encodeURIComponent(result.entry.id)}?print=1`;
      document.getElementById("receiptActionBox").hidden = false;
    }

    e.target.reset();
    setInfoLocked(false);
    amountInput.value = defaultListAmount;
  if (amountDisplayInput) {
    amountDisplayInput.value = formatVND(defaultListAmount) + " (Cố định)";
  }
    bankNameInput.value = "";
    selectedBankText.textContent = "Chọn ngân hàng Việt Nam hoặc ví (MoMo, ZaloPay...)";
    selectedBankText.classList.add("placeholder");
    document.getElementById("removeFileBtn").click();
    updateSyntaxPreview();
    await loadPublicLinkData();
  } catch (err) {
    showAlert(err.message, "error");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Xác nhận chuyển khoản & Gửi lên trang tính";
  }
});

loadPublicLinkData();
