---
name: tao-de
description: Tạo đề luyện thi mới cho web luyện đề (Phòng Luyện Đề) từ file PDF đề người dùng gửi - hỏi tên đề và thư mục, lấy đáp án (trong file, file đáp án riêng, hoặc tự giải), cắt mỗi câu thành ảnh, bỏ đáp án khỏi file PDF học sinh tải về, rồi đưa lên GitHub. Dùng khi người dùng gửi file đề PDF và nói "tạo đề", "thêm đề", "đưa đề này lên web", "làm như mấy đề trước", hoặc gõ /tao-de.
---

# Tạo đề từ PDF rồi đưa lên GitHub

Trả lời bằng tiếng Việt, ngắn gọn, xưng "mình". Người dùng là gia sư, không cần giải thích kỹ thuật.
Mọi lệnh chạy từ thư mục gốc repo `/Users/minhviii/CODE/web-luyen-de`.
Công cụ chính: `tools/cat-de/cat_de.py`. Đọc `tools/cat-de/README.md` nếu cần chi tiết.

Người dùng **đã cho phép sẵn** commit và push thẳng lên `main` ở bước cuối của skill này, không cần hỏi lại.
Ngoài phần đó thì không sửa gì khác trong repo.

## 1. Hỏi tên đề và thư mục (luôn hỏi, một lần, bằng AskUserQuestion)

Trước khi hỏi, đọc danh sách thư mục Kho đề:
```bash
python3 -c "import json;s=open('de-thi/kho-de.js').read();k=json.loads(s[s.index('['):s.rindex(']')+1])
def p(ds,d=0):
  for t in ds: print('  '*d+t['ma'],'|',t['ten'],'|',len(t['de']),'đề'); p(t['con'],d+1)
p(k)"
```
Hỏi trong **một** lần gọi AskUserQuestion:
- **Tên đề**: gợi ý theo kiểu các đề cùng thư mục (vd `[CHƯƠNG 1+2+3] - ĐỀ 25`) và theo tiêu đề trong file. Nhiều file thì hỏi mẫu tên có số đề.
- **Thư mục**: các thư mục đang có (ghi tên hiển thị) + "Thư mục mới" (người dùng gõ tên vào ô Other).
- Chỉ hỏi thêm **thời gian** khi file ghi khác 90 phút.

Từ câu trả lời đặt:
- `--ten`: tên đề đúng như người dùng chọn.
- `--kho`: mã thư mục đã có, hoặc mã mới không dấu, viết thường, nối bằng `-` (vd `chuong-4`), kèm `--ten-kho "<tên người dùng gõ>"`.
- `--thu-muc`: `toan/<mã đề không dấu>`, vd `toan/chuong-1-2-3-de-25`. Không được trùng thư mục có sẵn trong `de-thi/toan/` (trùng là ghi đè đề cũ: dừng lại hỏi).
- Môn khác Toán thì đổi `toan/` và thêm `--mon`.

## 2. Dò file đề

```bash
python3 tools/cat-de/cat_de.py do --de "<file đề.pdf>"
```
Lệnh in số trang, đường dẫn ảnh từng trang, trang bắt đầu đáp án/lời giải (nếu có), và số câu dò được ở từng phần.
**Xem ảnh các trang** (Read ảnh page-N.png, thu nhỏ nếu cần) để biết chắc file có đáp án hay không và có bao nhiêu câu.

**Một đề có nhiều mã đề thì chỉ lấy 1 mã** (các mã thường cùng bộ câu hỏi, chỉ đảo thứ tự):
- Chọn mã có lời giải chi tiết, không có thì mã có bảng đáp án đầy đủ. Lấy đáp án đúng cột của mã đó, ghi mã vào `--ghi-chu`.
- Chỉ cắt các trang của mã đó, file `de.pdf` cũng chỉ giữ các trang này.
- So vài câu giữa các mã trước. Nếu nội dung khác hẳn nhau (không phải đảo câu) thì hỏi người dùng có lấy thêm không.
- Khi liệt kê đề cho người dùng chọn, không đếm mỗi mã là một đề.

## 3. Lấy đáp án: ba trường hợp

Ghi đáp án vào `tools/cat-de/dap-an/<mã thư mục>.json`, khoá là số đề (`"1"` khi đường dẫn không có `{n}`):
```json
{ "1": ["BBBBCCDCCADC", ["ĐSĐS","ĐSĐS","ĐSSĐ","ĐSSĐ"], [-52,-3,7200,2,550,2]] }
```
Phần I chuỗi A–D, Phần II mỗi câu 4 chữ Đ/S (ý a,b,c,d), Phần III số (dấu chấm thập phân).
File đã có thì thêm khoá mới, đừng xoá khoá cũ. Một lệnh `cat` chỉ đọc khoá của các số đề đang cắt.

**a) File đề có kèm đáp án** (bảng đáp án ở trang cuối, hoặc lời giải phía sau):
- Đọc đáp án từ chính file đó: xem ảnh trang đáp án. Bảng đáp án ở trang cuối thì thử
  `python3 tools/cat-de/cat_de.py dap-an --da "<file>"` để có gợi ý, **nhưng luôn soát lại bằng mắt** với ảnh (`.lam-viec/bang-1.png`), OCR hay đọc sai.
- Khi cắt, công cụ tự bỏ các trang đáp án khỏi file `de.pdf` học sinh tải về. Nếu `do` báo sai trang bắt đầu đáp án,
  truyền đúng bằng `--trang-dap-an <số trang, đếm từ 1>`.
- Đáp án đánh dấu ngay trong câu (in đậm/gạch chân/tô màu phương án đúng, lời giải xen ngay sau mỗi câu) thì công cụ **không** tự bỏ được:
  báo người dùng là file PDF học sinh tải sẽ lộ đáp án, đề nghị gửi bản không đáp án, hoặc đặt `pdf: ""` trong de.js để tắt nút tải PDF.

**b) Người dùng gửi kèm file đáp án riêng** (như bộ "ĐA - ĐỀ CUỐI KÌ"): đọc đáp án từ file đó như trường hợp a. Cắt ảnh từ file đề không đáp án.

**c) Không có đáp án**: **hỏi lại người dùng** có file đáp án không (AskUserQuestion: "Có, mình gửi" / "Không có, tự giải giúp").
- Có: chờ người dùng gửi rồi làm như b.
- Không có: **tự giải từng câu**. Xem ảnh câu (cắt trước bằng ảnh trang, hoặc chạy `cat` với một file đáp án tạm toàn A/ĐĐĐĐ/0 đúng số câu rồi xem ảnh p*-xx.png),
  giải cẩn thận, kiểm tra lại bằng tính toán (dùng python khi cần), rồi ghi đáp án thật và chạy `cat` lại.
  Thêm `--ghi-chu "Đáp án do Claude tự giải, chưa có đáp án gốc"`.
  Cuối cùng **liệt kê cho người dùng các câu mình không chắc** (đề thiếu dữ kiện, hình mờ, nhiều cách hiểu) để người dùng soát.

## 4. Cắt đề

```bash
python3 tools/cat-de/cat_de.py cat --de "<file đề.pdf>" --dap-an tools/cat-de/dap-an/<mã>.json \
  --thu-muc "toan/<mã đề>" --ten "<tên đề>" --kho <mã thư mục> [--ten-kho "<tên>"] [--thoi-gian 45] [--ghi-chu "..."]
```
Nhiều đề cùng kiểu: dùng `{n}` trong `--de`, `--thu-muc`, `--ten` và thêm số đề cuối lệnh (vd `25-30`), xem README.

Công cụ chỉ tạo đề khi số câu dò được khớp số đáp án. Không khớp ("BỎ QUA"):
- Xem ảnh trang để tìm câu bị sót/thừa. Thường do font khác hoặc chữ "Câu" dính chữ.
- Tự cắt bằng Python (Pillow) từ ảnh trang `.lam-viec/de-xxxx/page-N.png`: mỗi câu một ảnh `p1-01.png`, `p2-01.png`, `p3-01.png`…,
  cắt sát lề chữ, câu bị ngắt trang thì ghép dọc. Viết `de.js` theo mẫu một đề có sẵn (vd `de-thi/toan/chuong-1-2-3-de-4/de.js`),
  copy PDF (đã bỏ trang đáp án bằng `.lam-viec/bin/lay-trang <vào> <ra> <số trang giữ>`) thành `de.pdf`,
  rồi thêm thư mục đề vào `de-thi/danh-sach.js` và id vào thư mục trong `de-thi/kho-de.js`.
- Điểm: đủ 12/4/6 câu thì `diemPhan1: 0.25`, `diemPhan3: 0.5`. Số câu khác thì Phần I và Phần III mỗi phần tổng 3 điểm (vd 7 câu Phần III → 0.4286).

## 5. Soát kết quả (bắt buộc, không bỏ qua)

1. Xem ảnh tổng `tools/cat-de/.lam-viec/xem-<n>.png` (nhãn đỏ = số câu + đáp án). Mỗi ảnh phải đúng một câu, đủ phương án và hình.
   Hình nằm cạnh dòng đầu câu sau (cùng hàng ngang) hay bị cắt sang câu sau: sửa tay ảnh đó bằng Pillow.
2. Đối chiếu nhãn đáp án với nguồn đáp án lần nữa.
3. `python3 tools/cat-de/cat_de.py kiem-pdf`. Có file nào thì chạy thêm `--sua`.
4. `node --check de-thi/<thư mục>/de.js de-thi/danh-sach.js de-thi/kho-de.js`.
5. Mở thử web: `preview_start` tên `web` (cấu hình trong `.claude/launch.json`), kiểm tra đề hiện trong đúng thư mục,
   mở đề thấy đủ ảnh (không ảnh lỗi), có nút tải PDF. **Không bấm nộp bài** khi chưa tắt gửi: nộp sẽ ghi vào Google Sheet thật.
   Muốn thử chấm thì chạy `CAU_HINH.LINK_APPS_SCRIPT = ""` trong trang trước.

## 6. Đưa lên GitHub

Chỉ add đúng các file của đề mới (thư mục đề, `de-thi/danh-sach.js`, `de-thi/kho-de.js`, file đáp án trong `tools/cat-de/dap-an/`).
Không add file khác đang sửa dở của người dùng.
```bash
git add de-thi/toan/<mã đề> de-thi/danh-sach.js de-thi/kho-de.js tools/cat-de/dap-an/<mã>.json
git commit -m "Thêm đề <tên đề>"   # kèm dòng Co-Authored-By theo hướng dẫn commit hiện hành
git push origin main
```
Push lỗi (vd có commit mới trên GitHub): `git pull --rebase origin main` rồi push lại. Xung đột thì dừng, báo người dùng.

## 7. Báo lại

Ngắn gọn: tên đề, thư mục, số câu, nguồn đáp án (trong file / file riêng / tự giải), đã bỏ trang đáp án khỏi PDF chưa,
link thư mục cho học sinh nếu thư mục mới (`https://mihviii.github.io/web-luyen-de/?thu-muc=<mã>`),
và các câu cần người dùng soát lại (nếu tự giải hoặc có ảnh phải sửa tay). GitHub Pages cập nhật sau 1–2 phút.
