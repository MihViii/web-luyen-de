/* [CUỐI KÌ 1] - SỞ QUẢNG NINH 2026-2027 · Toán
   Cắt ảnh tự động bằng tools/cat-de từ file PDF đề.
   Đề chính thức mã 0101, thi ngày 17/12/2026 (theo toanmath.com), nguồn toanmath.com. Đáp án lấy từ bảng đáp án trong file, đã giải lại để đối chiếu.
   Mỗi câu là một ảnh cắt từ de.pdf. Muốn sửa đáp án thì đổi dapAn bên dưới. */

themDe({
  id: "toan-cuoi-ki-1-so-quang-ninh-2026-2027",
  mon: "Toán",
  ten: "[CUỐI KÌ 1] - SỞ QUẢNG NINH 2026-2027",
  moTa: "",
  thoiGian: 90, // phút
  diemPhan1: 0.25,
  diemPhan3: 0.5,
  pdf: "de.pdf", // file học sinh bấm "Tải đề" nhận được

  phan1: [
    { hinh: "p1-01.png", dapAn: "B" },
    { hinh: "p1-02.png", dapAn: "C" },
    { hinh: "p1-03.png", dapAn: "A" },
    { hinh: "p1-04.png", dapAn: "D" },
    { hinh: "p1-05.png", dapAn: "B" },
    { hinh: "p1-06.png", dapAn: "A" },
    { hinh: "p1-07.png", dapAn: "C" },
    { hinh: "p1-08.png", dapAn: "D" },
    { hinh: "p1-09.png", dapAn: "A" },
    { hinh: "p1-10.png", dapAn: "C" },
    { hinh: "p1-11.png", dapAn: "B" },
    { hinh: "p1-12.png", dapAn: "D" }
  ],

  phan2: [
    { hinh: "p2-01.png", y: [{ dapAn: false }, { dapAn: false }, { dapAn: true }, { dapAn: true }] },
    { hinh: "p2-02.png", y: [{ dapAn: true }, { dapAn: false }, { dapAn: true }, { dapAn: false }] },
    { hinh: "p2-03.png", y: [{ dapAn: true }, { dapAn: false }, { dapAn: true }, { dapAn: false }] },
    { hinh: "p2-04.png", y: [{ dapAn: true }, { dapAn: true }, { dapAn: true }, { dapAn: false }] }
  ],

  phan3: [
    { hinh: "p3-01.png", dapAn: 14.2 },
    { hinh: "p3-02.png", dapAn: 0.57 },
    { hinh: "p3-03.png", dapAn: 4.47 },
    { hinh: "p3-04.png", dapAn: 25 },
    { hinh: "p3-05.png", dapAn: 124 },
    { hinh: "p3-06.png", dapAn: 146 }
  ]
});
