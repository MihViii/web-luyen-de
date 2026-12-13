# Công cụ cắt đề từ PDF hàng loạt

Dùng khi có **nhiều đề cùng một kiểu trình bày**, ví dụ bộ "ĐỀ CUỐI KÌ" (file đề + file ĐA có bảng đáp án ở trang cuối).
Công cụ tự tìm chữ **"Câu"** in đậm ở lề trái, cắt mỗi câu thành một ảnh, ghép câu bị ngắt trang, tạo `de.js` rồi thêm đề vào danh sách và Kho đề.
Đề lẻ, trình bày khác thường thì vẫn dùng trang **Tạo đề từ PDF** như cũ.

Chạy trên **máy Mac** (dùng PDFKit và Vision có sẵn của macOS), cần `python3` với `numpy` và `Pillow`.
Mọi lệnh chạy từ thư mục gốc của repo.

## Các bước

### 1. Lấy đáp án từ file ĐA

```bash
python3 tools/cat-de/cat_de.py dap-an --da "/Users/minhviii/Documents/Gia sư/Toán 12/ĐA - ĐỀ CUỐI KÌ/[CHƯƠNG 1+2+3] - ĐA ĐỀ {n}.pdf" 4-24
```

`{n}` là chỗ số đề. Lệnh này:
- lưu ảnh trang cuối (bảng đáp án) của từng đề vào `tools/cat-de/.lam-viec/bang-<n>.png`
- đoán đáp án bằng cách đọc chữ trong ảnh, ghi vào `tools/cat-de/.lam-viec/dapan-goi-y.json`

**Phần đoán hay sai** (đọc nhầm 11 thành 1, lệch thứ tự hàng…), nên phải mở từng ảnh `bang-<n>.png` ra soát.
Soát xong thì lưu thành một file trong `tools/cat-de/dap-an/`, ví dụ `chuong-4.json`:

```json
{
"4": ["BBBBCCDCCADC", ["ĐSĐS","ĐSĐS","ĐSSĐ","ĐSSĐ"], [-52,-3,7200,2,550,2]],
"5": ["AACBADCDACCB", ["SĐSĐ","ĐSĐS","ĐSĐS","SSSĐ"], [3,3,612,47,4.64,5]]
}
```

Mỗi đề gồm: chuỗi đáp án Phần I (mỗi chữ một câu), danh sách Phần II (mỗi câu 4 chữ Đ/S cho ý a, b, c, d), danh sách số Phần III (dùng dấu chấm thập phân).
Xem mẫu đầy đủ ở `dap-an/chuong-1-2-3.json`.

### 2. Cắt đề

```bash
python3 tools/cat-de/cat_de.py cat --de "/Users/minhviii/Documents/Gia sư/Toán 12/ĐỀ CUỐI KÌ/[CHƯƠNG 1+2+3] - ĐỀ {n}.pdf" --dap-an tools/cat-de/dap-an/chuong-1-2-3.json --thu-muc "toan/chuong-1-2-3-de-{n}" --ten "[CHƯƠNG 1+2+3] - ĐỀ {n}" --kho chuong-1-2-3 4-24
```

- `--thu-muc`: thư mục đề trong `de-thi/`. Id đề lấy theo thư mục (`toan/chuong-4-de-1` → `toan-chuong-4-de-1`), muốn khác thì thêm `--id`.
- `--kho`: mã thư mục trong Kho đề để xếp đề vào. Chưa có thì công cụ tạo thư mục mới, vào trang admin đổi tên cho đẹp.
- Thêm `--thoi-gian 45` nếu đề không phải 90 phút.
- Điểm: đủ 12/4/6 câu thì 0,25 và 0,5 điểm một câu. Số câu khác thì chia sao cho Phần I và Phần III mỗi phần 3 điểm, cả đề vẫn 10.

Công cụ chỉ tạo đề khi số câu dò được ở từng phần **khớp** với file đáp án, không khớp thì bỏ qua đề đó và báo.

### 3. Xem lại ảnh

Mỗi đề có một ảnh tổng `tools/cat-de/.lam-viec/xem-<n>.png`: mọi câu xếp hai cột, nhãn đỏ ghi số câu và đáp án.
Lướt qua xem có câu nào bị cắt thiếu, dính câu khác, hay đáp án lệch không.

### 4. Kiểm tra file PDF học sinh tải về

```bash
python3 tools/cat-de/cat_de.py kiem-pdf
```

Một số file đề giấu bảng đáp án trong **lớp chữ ẩn** ở trang cuối (nhìn không thấy nhưng Ctrl+F hay bôi đen là ra).
Lệnh này quét mọi `de.pdf` trong `de-thi/`. Có file nào bị thì chạy thêm `--sua` để thay trang cuối bằng ảnh của chính nó.

### 5. Mở thử trang web rồi đưa lên GitHub

## Lỗi thường gặp

- **"dò được [11, 4, 6] câu… BỎ QUA"**: có câu mà chữ "Câu" không giống mẫu (font khác, bị dính chữ). Đề đó làm bằng trang Tạo đề từ PDF, hoặc nhờ Claude xem.
- **Hình vẽ nằm cạnh dòng đầu câu sau** (cùng hàng ngang): công cụ chỉ cắt theo hàng ngang nên mẩu hình đó sang ảnh câu sau. Sửa tay ảnh đó, hoặc làm lại câu đó bằng trang Tạo đề. Ví dụ đã gặp: câu 7, 8 của [CHƯƠNG 1+2+3] Đề 10 (đã sửa tay, **đừng chạy lại công cụ cho đề 10** kẻo mất phần sửa).
- **Dấu mũi tên vectơ dính ở mép dưới ảnh**: do dòng sau có vectơ cao. Không ảnh hưởng nội dung, bỏ qua được.

## Các file

| File | Việc |
|---|---|
| `cat_de.py` | chương trình chính (3 lệnh `dap-an`, `cat`, `kiem-pdf`) |
| `ve-trang.swift` | vẽ trang PDF ra ảnh và đọc chữ bằng Vision |
| `doc-chu.swift` | in lớp chữ của PDF (để dò đáp án ẩn) |
| `phang-trang-cuoi.swift` | thay trang cuối PDF bằng ảnh |
| `mau/` | mẫu chữ "Câu", "PHẦN", "Phần" in đậm để dò vị trí |
| `dap-an/` | file đáp án đã soát của từng bộ đề |
| `.lam-viec/` | ảnh trang, ảnh xem lại, file Swift đã dịch (không đưa lên git) |
