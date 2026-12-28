/**
 * HƯỚNG DẪN ĐỒNG BỘ TRỰC TIẾP LÊN GOOGLE SHEETS:
 * 1. Tạo một Google Sheet mới, đặt tên các cột ở dòng 1:
 *    Thời gian | Họ và tên | Mã sinh viên | Ngân hàng / Ví | Số tài khoản | Số tiền (VNĐ) | Ghi chú | Cam kết | Tệp Bill
 * 2. Vào menu: Tiện ích mở rộng (Extensions) -> Apps Script.
 * 3. Xóa mã mặc định, dán toàn bộ đoạn mã bên dưới vào và Lưu (Ctrl+S).
 * 4. Nhấn Triển khai (Deploy) -> Tùy chọn triển khai mới (New deployment) -> Loại: Ứng dụng web (Web app).
 *    - Thực thi dưới dạng (Execute as): Tôi (Me)
 *    - Ai có quyền truy cập (Who has access): Bất kỳ ai (Anyone)
 * 5. Copy URL Web App dán vào phần Cài đặt Google Sheets trên trang web (hoặc biến môi trường GOOGLE_SHEET_WEBHOOK_URL).
 */

function doPost(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    var data = JSON.parse(e.postData.contents);

    sheet.appendRow([
      data.timestamp || new Date().toLocaleString("vi-VN"),
      data.fullName || "",
      data.studentId || "",
      data.bankName || "",
      data.accountNumber || "",
      data.amount || 0,
      data.note || "",
      data.confirmed ? "Đã cam kết đúng thông tin" : "Chưa cam kết",
      data.billUrl || data.billFileName || ""
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
