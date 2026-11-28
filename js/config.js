/* =====================================================================
   CẤU HÌNH
   ---------------------------------------------------------------------
   Dán link Web App của Google Apps Script vào đây (xem README, bước 2).
   Để trống "" thì trang vẫn chạy bình thường, chỉ là KHÔNG lưu kết quả.
   ===================================================================== */

const CAU_HINH = {
  LINK_APPS_SCRIPT: "https://script.google.com/macros/s/AKfycbwXKpE5CGzr79dNNxItJZn2GR_ThspbAN4vUHigr7qorNmmPZCc-ylawc-n6NRKhTwl/exec",
  TEN_LOP_HOC: "Lớp luyện thi của MinhVi", // tên hiện trên đầu trang, sửa tùy ý

  // Sau khi nộp bài, học sinh có được xem đáp án và lời giải không.
  //   false: chỉ biết câu nào đúng, câu nào sai (Phần II chỉ biết số ý đúng của cả câu)
  //   true : thấy đáp án đúng, lời giải từng câu
  // Trang admin luôn thấy đủ đáp án.
  HIEN_DAP_AN_CHO_HOC_SINH: false,

  // Danh sách học sinh. Học sinh chọn tên trong danh sách này thay vì tự gõ.
  // Trang admin cũng gom các kiểu tên tự gõ cũ (thiếu dấu, chỉ gõ tên, viết hoa lung tung...) về đúng tên ở đây.
  // Có học sinh mới thì thêm tên vào. Để trống [] thì học sinh tự gõ tên như cũ.
  DANH_SACH_HOC_SINH: [
    "Phạm Mỹ Anh",
    "Trần Phương Bình",
    "Võ Chí Khoa",
    "Võ Phạm Tường Giang",
    "Thanh Thư"
  ],

  // Tên gọi khác / biệt danh học sinh hay gõ kèm hoặc gõ thay tên thật. Trang admin gộp về tên chính.
  TEN_GOI_KHAC: {
    "Phạm Mỹ Anh": ["Mary"]
  }
};
