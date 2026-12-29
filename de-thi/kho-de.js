/* =====================================================================
   KHO ĐỀ: cây thư mục chứa đề (trang học sinh và trang admin đều xếp theo cây này)
   ---------------------------------------------------------------------
   Nên sắp xếp bằng trang admin: mục Kho đề -> Sắp xếp thư mục -> Lưu.
   Sửa tay cũng được. Mỗi thư mục gồm:
     ten: tên thư mục
     ma : mã dùng trong link thư mục gửi học sinh, ĐỪNG đổi khi đã gửi link
     de : id các đề nằm trong thư mục, theo thứ tự hiện
     con: các thư mục con (cùng dạng như trên)
   Đề không nằm trong thư mục nào sẽ hiện ở mục "Chưa xếp thư mục" (admin),
   "Đề khác" (trang học sinh).
   ===================================================================== */

const KHO_DE = [
  {
    "ten": "CHƯƠNG 1",
    "ma": "chuong-1",
    "de": [
      "toan-chuong-i-de-1",
      "toan-chuong-1-de-2",
      "toan-chuong-1-de-3"
    ],
    "con": []
  },
  {
    "ten": "ĐỀ KHỞI ĐỘNG",
    "ma": "de-khoi-dong",
    "de": [
      "toan-de-khoi-dong-so-11",
      "toan-de-15",
      "toan-de-16",
      "toan-de-17",
      "toan-de-18",
      "toan-de-19",
      "toan-de-20"
    ],
    "con": []
  },
  {
    "ten": "CHƯƠNG 1 + 2",
    "ma": "chuong-1-2",
    "de": [
      "toan-chuong-1-2-de-1",
      "toan-chuong-1-2-de-2"
    ],
    "con": []
  },
  {
    "ten": "CHƯƠNG 1 + 2 + 3",
    "ma": "chuong-1-2-3",
    "de": [
      "toan-chuong-1-2-3-de-1",
      "toan-chuong-1-2-3-de-2",
      "toan-chuong-1-2-3-de-3",
      "toan-chuong-1-2-3-de-4",
      "toan-chuong-1-2-3-de-5",
      "toan-chuong-1-2-3-de-6",
      "toan-chuong-1-2-3-de-7",
      "toan-chuong-1-2-3-de-8",
      "toan-chuong-1-2-3-de-9",
      "toan-chuong-1-2-3-de-10",
      "toan-chuong-1-2-3-de-11",
      "toan-chuong-1-2-3-de-12",
      "toan-chuong-1-2-3-de-13",
      "toan-chuong-1-2-3-de-14",
      "toan-chuong-1-2-3-de-15",
      "toan-chuong-1-2-3-de-16",
      "toan-chuong-1-2-3-de-17",
      "toan-chuong-1-2-3-de-18",
      "toan-chuong-1-2-3-de-19",
      "toan-chuong-1-2-3-de-20",
      "toan-chuong-1-2-3-de-21",
      "toan-chuong-1-2-3-de-22",
      "toan-chuong-1-2-3-de-23",
      "toan-chuong-1-2-3-de-24"
    ],
    "con": []
  },
  {
    "ten": "ĐỀ SỞ CUỐI KÌ 1",
    "ma": "de-so-cuoi-ki-1",
    "de": [
      "toan-cuoi-ki-1-so-ha-noi-2026-2027",
      "toan-cuoi-ki-1-so-quang-ninh-2026-2027",
      "toan-cuoi-ki-1-so-tp-hcm-2026-2027",
      "toan-cuoi-ki-1-so-lang-son-2026-2027",
      "toan-cuoi-ki-1-so-khanh-hoa-2026-2027",
      "toan-cuoi-ki-1-so-vinh-long-2026-2027",
      "toan-cuoi-ki-1-so-phu-tho-2026-2027",
      "toan-cuoi-ki-1-so-ca-mau-2026-2027",
      "toan-cuoi-ki-1-so-hai-phong-2026-2027",
      "toan-cuoi-ki-1-so-can-tho-2026-2027"
    ],
    "con": []
  }
];
