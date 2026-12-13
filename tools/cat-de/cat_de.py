#!/usr/bin/env python3
"""
CẮT ĐỀ TỪ PDF HÀNG LOẠT (chạy trên máy Mac)
=========================================
Làm thay trang "Tạo đề từ PDF" khi có nhiều đề cùng một kiểu trình bày
(mỗi câu bắt đầu bằng chữ "Câu" in đậm ở lề trái, mỗi phần bắt đầu bằng "PHẦN I/II/III").
Xem hướng dẫn đầy đủ trong tools/cat-de/README.md.

  python3 tools/cat-de/cat_de.py dap-an  --da "<file ĐA, {n} là số đề>" 4-24
  python3 tools/cat-de/cat_de.py cat     --de "<file đề, {n}>" --dap-an dapan.json \
          --thu-muc "toan/chuong-1-2-3-de-{n}" --ten "[CHƯƠNG 1+2+3] - ĐỀ {n}" --kho chuong-1-2-3 4-24
  python3 tools/cat-de/cat_de.py kiem-pdf [--sua]
  python3 tools/cat-de/cat_de.py do      --de "<file đề>"        # chỉ dò: số câu từng phần, trang đáp án

Cần: macOS (PDFKit, Vision, swiftc có sẵn khi cài Xcode Command Line Tools), python3, numpy, Pillow.
"""
import argparse, hashlib, json, os, re, shutil, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw
from numpy.lib.stride_tricks import sliding_window_view

DAY = os.path.dirname(os.path.abspath(__file__))              # tools/cat-de
GOC = os.path.abspath(os.path.join(DAY, "..", ".."))          # gốc repo
LAM = os.path.join(DAY, ".lam-viec")                          # ảnh trang, ảnh xem lại... (không đưa lên git)
BIN = os.path.join(LAM, "bin")


# ---------------------------------------------------------------- công cụ Swift
def cong_cu(ten):
    """Dịch file <ten>.swift một lần, lần sau dùng lại (dịch lại nếu file .swift mới hơn)."""
    nguon, ra = os.path.join(DAY, ten + ".swift"), os.path.join(BIN, ten)
    if not os.path.exists(ra) or os.path.getmtime(ra) < os.path.getmtime(nguon):
        os.makedirs(BIN, exist_ok=True)
        print(f"  (dịch {ten}.swift…)")
        subprocess.run(["swiftc", "-O", nguon, "-o", ra], check=True, stderr=subprocess.DEVNULL)
    return ra

def ve_trang(pdf, ra, chi_trang_cuoi=False):
    if not os.path.exists(os.path.join(ra, "ocr.json")) or os.path.getmtime(os.path.join(ra, "ocr.json")) < os.path.getmtime(pdf):
        subprocess.run([cong_cu("ve-trang"), pdf, ra] + (["cuoi"] if chi_trang_cuoi else []), check=True, stdout=subprocess.DEVNULL)
    return json.load(open(os.path.join(ra, "ocr.json")))

def thu_muc_lam(pdf, tien_to):
    """Thư mục ảnh trang riêng cho từng file PDF (khác file thì khác thư mục, không dùng nhầm ảnh cũ)."""
    ma = hashlib.md5(os.path.abspath(pdf).encode()).hexdigest()[:8]
    return os.path.join(LAM, f"{tien_to}-{ma}")

DAU_DAP_AN = re.compile(r"BẢNG ĐÁP ÁN|ĐÁP ÁN (VÀ|&|CHI TIẾT|THAM KHẢO|ĐỀ|PH)|^ĐÁP ÁN$|LỜI GIẢI|HƯỚNG DẪN GIẢI|HƯỚNG DẪN CHẤM")

def tim_trang_dap_an(ocr):
    """Trang (đếm từ 0) bắt đầu phần đáp án / lời giải nằm cuối file đề, None nếu không có.
    Chỉ xét chữ IN HOA (dòng "Đáp án: ....." để học sinh điền không tính)."""
    for p in ocr[1:]:
        for l in p["lines"]:
            if DAU_DAP_AN.search(l["t"].strip()): return p["page"]
    return None

def so_trang_de(ocr, chon):
    """Số trang đầu là đề. chon: 'tu-dong' | số trang (đếm từ 1) bắt đầu đáp án | 0 = không có đáp án."""
    if chon == "tu-dong":
        t = tim_trang_dap_an(ocr)
        return len(ocr) if t is None else t
    chon = int(chon)
    return len(ocr) if chon <= 0 else chon - 1

def so_de(chuoi):
    """'4-24' hoặc '4 5 9' -> [4, 5, ..., 24]"""
    kq = []
    for phan in (chuoi or ["1"]):
        for m in phan.split(","):
            if "-" in m:
                a, b = map(int, m.split("-")); kq += list(range(a, b + 1))
            elif m.strip():
                kq.append(int(m))
    return kq


# ---------------------------------------------------------------- dò vị trí câu
def den(img, t=140): return np.array(img.convert("L")) < t
MAU = {k: np.array(Image.open(os.path.join(DAY, "mau", k + ".png")).convert("L")) < 128 for k in ("cau", "phan", "phan2")}
LA_CAU = re.compile(r"^\W{0,2}C\S{1,2}u\s*\d")

def tim(img, mau, y_tu, y_den, x_tu=140, x_den=190, nguong=0.6):
    """Tìm chữ mẫu (vd "Câu" in đậm) ở lề trái; trả về toạ độ y các chỗ khớp."""
    h, w = mau.shape
    vung = img[y_tu:y_den, x_tu:x_den + w].astype(np.int32)
    if vung.shape[0] < h: return []
    win = sliding_window_view(vung, (h, w)); m = mau.astype(np.int32)
    giao = np.einsum("yxij,ij->yx", win, m); tong = win.sum(axis=(2, 3))
    s = (giao / (tong + m.sum() - giao + 1e-9)).max(axis=1)
    out = []
    for y in np.argsort(-s):
        if s[y] < nguong: break
        if all(abs(y - o) > 30 for o in out): out.append(int(y))
    return sorted(y + y_tu for y in out)

def phan_tich(thu_muc, ocr, nguong_cau, them_ocr=False):
    """Các mốc theo thứ tự đọc: (trang, y, 'cau' | 'phan' | 'het')."""
    trang, moc = [], []
    for p in ocr:
        i = p["page"]
        img = den(Image.open(f"{thu_muc}/page-{i}.png"))
        H = img.shape[0]
        la_dau_chan = lambda l: "Đăng" in l["t"] or "thanhvien" in l["t"].lower()
        tren = int(max([l["y"] + l["h"] for l in p["lines"] if l["y"] < 250 and la_dau_chan(l)] or [140]) + 6)
        duoi = int(min([l["y"] for l in p["lines"] if l["y"] > H * 0.85 and la_dau_chan(l)] or [H - 140]) - 6)
        trang.append((img, tren, duoi))
        for y in tim(img, MAU["cau"], tren, duoi, nguong=nguong_cau):
            # OCR đọc được dòng này mà không phải "Câu <số>" (vd "Cân nặng") thì bỏ
            doc_duoc = [l["t"] for l in p["lines"] if abs(l["y"] - y) < 18 and l["x"] < 260]
            if doc_duoc and not any(LA_CAU.match(t) for t in doc_duoc): continue
            moc.append((i, y, "cau"))
        # dự phòng cho đề khác font: dòng OCR đọc được "Câu <số>" ở lề trái mà mẫu ảnh không bắt được
        for l in (p["lines"] if them_ocr else []):
            if l["x"] < 260 and tren <= l["y"] < duoi and re.match(r"^\W{0,2}C\S{1,2}u\s*\d+\s*[:.]", l["t"]):
                y = int(l["y"])
                if not any(m[0] == i and m[2] == "cau" and abs(m[1] - y) < 25 for m in moc): moc.append((i, y, "cau"))
        phan = tim(img, MAU["phan"], tren, duoi, nguong=0.55) + tim(img, MAU["phan2"], tren, duoi, nguong=0.55)
        phan += [int(l["y"]) for l in p["lines"] if re.match(r"^(PHẦN|Phần)\s+I", l["t"]) and l["x"] < 260]
        phan = sorted(phan); phan = [y for k, y in enumerate(phan) if k == 0 or y - phan[k - 1] > 30]
        moc += [(i, y, "phan") for y in phan]
        moc += [(i, int(l["y"]) - 4, "het") for l in p["lines"] if "HẾT" in l["t"] and "--" in l["t"]]
    moc.sort(key=lambda m: (m[0], m[1]))
    moc = [m for m in moc if not (m[2] == "cau" and any(o[2] == "phan" and o[0] == m[0] and abs(o[1] - m[1]) < 20 for o in moc))]
    return trang, moc

# Thử lần lượt: mẫu ảnh với ngưỡng giảm dần, cuối cùng thêm dòng OCR đọc được "Câu <số>" (đề khác font)
CACH_DO = [(0.5, False), (0.45, False), (0.4, False), (0.5, True)]

def dem_theo_phan(moc):
    dem = []
    for _, _, l in moc:
        if l == "phan": dem.append(0)
        elif l == "cau" and dem: dem[-1] += 1
    return dem


# ---------------------------------------------------------------- cắt ảnh
def cat_manh(img, y0, y1):
    m = img[y0:y1]
    rows = np.where(m.any(axis=1))[0]
    if len(rows) == 0: return None
    cols = np.where(m.any(axis=0))[0]
    return (max(0, cols.min() - 10), y0 + max(0, rows.min() - 10), min(img.shape[1], cols.max() + 12), min(y1, y0 + rows.max() + 12))

def cac_cau(thu_muc, ocr, trang, moc):
    goc = [Image.open(f"{thu_muc}/page-{i}.png").convert("RGB") for i in range(len(trang))]
    ket_qua = []  # (phần, ảnh)
    phan = 0
    for k, (p, y, loai) in enumerate(moc):
        if loai == "phan": phan += 1
        if loai != "cau": continue
        if k + 1 < len(moc): tiep = moc[k + 1]
        else:
            # câu cuối: dừng ngay dưới dòng "Đáp án:...." cuối cùng (bỏ dòng "---HẾT---" và phần trống)
            cuoi = len(trang) - 1
            da = [l for l in ocr[cuoi]["lines"] if re.search(r"[ĐD]áp\s*án", l["t"]) and (cuoi > p or l["y"] > y)]
            tiep = (cuoi, int(max(l["y"] + l["h"] for l in da)) + 12 if da else trang[-1][2], "cuoi")
        manh, q = [], p
        while True:
            img, tren, duoi = trang[q]
            muc = img[:, 120:-120].sum(axis=1)
            def khe(y0, tam=28):
                # ranh giới giữa dòng "Câu ..." và dòng phía trên: khoảng trắng gần y0 nhất trong 28px
                # (ưu tiên khe >= 5px vì khe giữa dấu vectơ và chữ chỉ 1-3px), không có thì lấy hàng ít mực nhất
                doan, chay, r = [], 0, y0
                for r in range(y0 - 1, max(tren, y0 - tam) - 1, -1):
                    if muc[r] == 0: chay += 1
                    elif chay: doan.append((r + 1, chay)); chay = 0
                if chay: doan.append((r, chay))
                for nguong in (5, 1):
                    for dau, dai in doan:
                        if dai >= nguong: return dau + dai // 2
                return min(range(max(tren, y0 - tam), y0 + 1), key=lambda r: (muc[r - 1], -r))
            a = khe(y) if q == p else tren
            b = (tiep[1] if tiep[2] == "cuoi" else khe(tiep[1])) if q == tiep[0] else duoi
            if tiep[2] == "cuoi" and q == tiep[0]:
                # hình vẽ bên phải có thể dài xuống dưới dòng "Đáp án": lấy tới hết phần còn mực liền mạch
                while b < duoi - 10 and muc[b:b + 10].sum() > 0: b += 1
                # bỏ dòng "-----HẾT-----" (dòng cuối, ngắn, nằm giữa trang)
                while True:
                    co = np.where(img[a:b, 120:-120].any(axis=1))[0]
                    if not len(co): break
                    day = co[-1]; dinh = day; tap = set(co[-60:])
                    while dinh > 0 and dinh - 1 in tap: dinh -= 1
                    xs = np.where(img[a + dinh:a + day + 1].any(axis=0))[0]
                    W = img.shape[1]
                    if day - dinh < 30 and xs.min() > W * 0.3 and xs.max() < W * 0.7: b = a + dinh - 1
                    else: break
            hop = cat_manh(img, a, b) if b > a else None
            if hop: manh.append(goc[q].crop(hop))
            if q >= tiep[0]: break
            q += 1
        W = max(m.width for m in manh); H = sum(m.height for m in manh)
        anh = Image.new("RGB", (W, H), "white"); yy = 0
        for m in manh: anh.paste(m, (0, yy)); yy += m.height
        ket_qua.append((phan, anh))
    return ket_qua

def tam_xem_lai(cac_anh, ra):
    """Ghép mọi câu của một đề (kèm nhãn và đáp án) thành một ảnh để xem lại nhanh."""
    th = []
    for nhan, im in cac_anh:
        s = 560 / im.width; t = im.resize((560, max(1, int(im.height * s))))
        c = Image.new("RGB", (560, t.height + 22), "white"); c.paste(t, (0, 22)); ImageDraw.Draw(c).text((4, 4), nhan, fill="red"); th.append(c)
    cot, h = [[], []], [0, 0]
    for c in th: j = h.index(min(h)); cot[j].append(c); h[j] += c.height + 8
    out = Image.new("RGB", (1140, max(h)), (200, 200, 200))
    for j in (0, 1):
        y = 0
        for c in cot[j]: out.paste(c, (j * 580, y)); y += c.height + 8
    out.save(ra)


# ---------------------------------------------------------------- lệnh "cat"
def viet_so(x):
    x = float(x)
    return str(int(x)) if x.is_integer() else repr(x)

def tao_de_js(n, a, p1, p2, p3):
    d1 = 0.25 if len(p1) == 12 else round(3 / len(p1), 4)   # Phần I tổng 3 điểm
    d3 = 0.5 if len(p3) == 6 else round(3 / len(p3), 4)     # Phần III tổng 3 điểm -> cả đề 10 điểm
    L1 = ",\n".join(f'    {{ hinh: "p1-{i+1:02d}.png", dapAn: "{c}" }}' for i, c in enumerate(p1))
    L2 = ",\n".join(f'    {{ hinh: "p2-{i+1:02d}.png", y: [' + ", ".join("{ dapAn: %s }" % ("true" if c == "Đ" else "false") for c in s) + "] }" for i, s in enumerate(p2))
    L3 = ",\n".join(f'    {{ hinh: "p3-{i+1:02d}.png", dapAn: {viet_so(v)} }}' for i, v in enumerate(p3))
    ten = a.ten.format(n=n)
    return f'''/* {ten} · {a.mon}
   Cắt ảnh tự động bằng tools/cat-de từ file PDF đề.{(chr(10) + "   " + a.ghi_chu) if a.ghi_chu else ""}
   Mỗi câu là một ảnh cắt từ de.pdf. Muốn sửa đáp án thì đổi dapAn bên dưới. */

themDe({{
  id: "{a.id.format(n=n)}",
  mon: "{a.mon}",
  ten: "{ten}",
  moTa: "",
  thoiGian: {a.thoi_gian}, // phút
  diemPhan1: {d1},
  diemPhan3: {d3},
  pdf: "de.pdf", // file học sinh bấm "Tải đề" nhận được

  phan1: [
{L1}
  ],

  phan2: [
{L2}
  ],

  phan3: [
{L3}
  ]
}});
'''

def them_vao_danh_sach(cac_thu_muc, cac_id, ma_kho, ten_kho=None):
    p = os.path.join(GOC, "de-thi/danh-sach.js"); s = open(p, encoding="utf-8").read()
    moi = [t for t in cac_thu_muc if f'"{t}"' not in s]
    if moi:
        i = s.rindex("];")
        truoc = s[:i].rstrip()
        if not truoc.endswith(","): truoc += ","
        s = truoc + "\n" + "".join(f'  "{t}",\n' for t in moi) + s[i:]
        open(p, "w", encoding="utf-8").write(s)
    print(f"  danh-sach.js: thêm {len(moi)} đề")
    if not ma_kho: return
    p = os.path.join(GOC, "de-thi/kho-de.js"); s = open(p, encoding="utf-8").read()
    dau, cuoi = s.index("["), s.rindex("]")
    kho = json.loads(s[dau:cuoi + 1])
    def tim_thu_muc(ds):
        for t in ds:
            if t["ma"] == ma_kho: return t
            r = tim_thu_muc(t["con"])
            if r: return r
    t = tim_thu_muc(kho)
    if not t:
        t = {"ten": ten_kho or ma_kho, "ma": ma_kho, "de": [], "con": []}; kho.append(t)
        print(f"  kho-de.js: tạo thư mục mới \"{t['ten']}\" (mã {ma_kho})")
    moi = [i for i in cac_id if i not in t["de"]]
    t["de"] += moi
    open(p, "w", encoding="utf-8").write(s[:dau] + json.dumps(kho, ensure_ascii=False, indent=2) + s[cuoi + 1:])
    print(f"  kho-de.js: thêm {len(moi)} đề vào thư mục \"{t['ten']}\"")

def lenh_cat(a):
    dap_an = json.load(open(a.dap_an, encoding="utf-8"))
    cac_thu_muc, cac_id = [], []
    for n in so_de(a.so):
        pdf = a.de.format(n=n)
        da = dap_an.get(str(n))
        if not da: print(f"Đề {n}: thiếu đáp án trong {a.dap_an}, bỏ qua"); continue
        p1, p2, p3 = da
        can = [len(p1), len(p2), len(p3)]
        tm = thu_muc_lam(pdf, "de")
        ocr = ve_trang(pdf, tm)
        so_trang = so_trang_de(ocr, a.trang_dap_an)
        if so_trang < len(ocr):
            print(f"Đề {n}: trang {so_trang + 1}-{len(ocr)} là đáp án/lời giải -> không cắt, bỏ khỏi file PDF học sinh tải")
        ocr = ocr[:so_trang]
        # dò "Câu" với ngưỡng giảm dần tới khi số câu từng phần khớp bảng đáp án
        for nguong, them_ocr in CACH_DO:
            trang, moc = phan_tich(tm, ocr, nguong, them_ocr)
            if dem_theo_phan(moc) == can: break
        dem = dem_theo_phan(moc)
        if dem != can:
            print(f"Đề {n}: dò được {dem} câu theo từng phần, đáp án có {can}. BỎ QUA, xem README mục Lỗi thường gặp.")
            continue
        cau = cac_cau(tm, ocr, trang, moc)
        ra = os.path.join(GOC, "de-thi", a.thu_muc.format(n=n))
        os.makedirs(ra, exist_ok=True)
        for f in os.listdir(ra):
            if re.match(r"p\d-\d\d\.png$", f): os.remove(os.path.join(ra, f))
        if so_trang < len(ve_trang(pdf, tm)):
            subprocess.run([cong_cu("lay-trang"), pdf, os.path.join(ra, "de.pdf"), str(so_trang)], check=True)
        else:
            shutil.copyfile(pdf, os.path.join(ra, "de.pdf"))
        dem_phan = {1: 0, 2: 0, 3: 0}; xem = []
        for ph, anh in cau:
            dem_phan[ph] += 1; i = dem_phan[ph]
            anh.save(os.path.join(ra, f"p{ph}-{i:02d}.png"), optimize=True)
            dap = {1: p1, 2: p2, 3: p3}[ph][i - 1]
            xem.append((f"{'I' * ph}.{i}  {dap}", anh))
        open(os.path.join(ra, "de.js"), "w", encoding="utf-8").write(tao_de_js(n, a, p1, p2, p3))
        tam_xem_lai(xem, os.path.join(LAM, f"xem-{n}.png"))
        cac_thu_muc.append(a.thu_muc.format(n=n)); cac_id.append(a.id.format(n=n))
        print(f"Đề {n}: xong {sum(can)} câu -> de-thi/{a.thu_muc.format(n=n)}  (xem lại: tools/cat-de/.lam-viec/xem-{n}.png)")
    if cac_thu_muc: them_vao_danh_sach(cac_thu_muc, cac_id, a.kho, a.ten_kho)
    print("Nhớ: xem các ảnh xem-*.png, rồi chạy  python3 tools/cat-de/cat_de.py kiem-pdf  trước khi đưa lên GitHub.")


# ---------------------------------------------------------------- lệnh "dap-an"
CYR = str.maketrans("АВСЕЗОаеосрх", "ABCE3Oaeocpx")

def doan_dap_an(ocr):
    """Đoán đáp án từ chữ OCR của bảng đáp án. CHỈ LÀ GỢI Ý: phải xem ảnh bảng để soát lại."""
    L = [dict(l, t=l["t"].translate(CYR)) for l in ocr[0]["lines"]]
    tieu_de = sorted([l["y"] for l in L if "ĐÁP ÁN" in l["t"].upper()])
    if len(tieu_de) < 3: return None
    y1, y2, y3 = tieu_de[-3:]
    giua = lambda a, b: sorted([l for l in L if a + 10 < l["y"] < b - 10], key=lambda l: (round(l["y"] / 20), l["x"]))
    p1 = [m.group(1) for l in giua(y1, y2) for m in re.finditer(r"\d*\s*[.,:]\s*([ABCD])(?![a-z])", l["t"])]
    y = [(m.group(1), m.group(2) != "S") for l in giua(y2, y3) for m in re.finditer(r"([abcd])\)\s*(Đ|D|S)", l["t"])]
    p2 = ["".join("Đ" if v else "S" for _, v in y[i:i + 4]) for i in range(0, len(y), 4)]
    p3 = {}
    for l in giua(y3, y3 + 400):
        for m in re.finditer(r"C\w{1,3}\s*(\d+)\s*[:;.]\s*(-?\s*[\d.,]+)", l["t"]):
            p3[int(m.group(1))] = float(m.group(2).replace(" ", "").replace(",", "."))
    return ["".join(p1), p2, [p3[k] for k in sorted(p3)]]

def lenh_dap_an(a):
    goi_y = {}
    for n in so_de(a.so):
        pdf = a.da.format(n=n)
        tm = thu_muc_lam(pdf, "da")
        ocr = ve_trang(pdf, tm, chi_trang_cuoi=True)
        trang = [f for f in os.listdir(tm) if f.startswith("page-")][0]
        im = Image.open(os.path.join(tm, trang))
        im.resize((im.width * 2 // 3, im.height * 2 // 3)).save(os.path.join(LAM, f"bang-{n}.png"))
        goi_y[str(n)] = doan_dap_an(ocr)
        print(f"Đề {n}: ảnh bảng đáp án tools/cat-de/.lam-viec/bang-{n}.png  gợi ý: {goi_y[str(n)]}")
    ra = os.path.join(LAM, "dapan-goi-y.json")
    with open(ra, "w", encoding="utf-8") as f:
        f.write("{\n" + ",\n".join(f'"{k}": {json.dumps(v, ensure_ascii=False)}' for k, v in goi_y.items()) + "\n}\n")
    print(f"\nĐã ghi gợi ý vào {ra}.\nOCR hay đọc sai/lệch thứ tự: SOÁT LẠI từng đề với ảnh bang-*.png rồi lưu thành file đáp án (vd dapan.json).")


# ---------------------------------------------------------------- lệnh "do"
def lenh_do(a):
    """Chỉ dò, không ghi gì vào de-thi: in số câu từng phần, trang đáp án, đường dẫn ảnh trang."""
    for n in so_de(a.so):
        pdf = a.de.format(n=n)
        tm = thu_muc_lam(pdf, "de")
        ocr = ve_trang(pdf, tm)
        so_trang = so_trang_de(ocr, a.trang_dap_an)
        print(f"Đề {n}: {pdf}")
        print(f"  {len(ocr)} trang, ảnh: {tm}/page-<0..{len(ocr) - 1}>.png")
        print(f"  đáp án/lời giải: " + (f"từ trang {so_trang + 1} (đếm từ 1)" if so_trang < len(ocr) else "không thấy trong file"))
        for nguong, them_ocr in CACH_DO:
            _, moc = phan_tich(tm, ocr[:so_trang], nguong, them_ocr)
            print(f"  ngưỡng {nguong}{' + OCR' if them_ocr else ''}: số câu theo phần {dem_theo_phan(moc)}")


# ---------------------------------------------------------------- lệnh "kiem-pdf"
def lenh_kiem_pdf(a):
    doc = cong_cu("doc-chu"); phang = cong_cu("phang-trang-cuoi")
    loi = 0
    for goc, _, files in sorted(os.walk(os.path.join(GOC, "de-thi"))):
        for f in files:
            if not f.endswith(".pdf"): continue
            p = os.path.join(goc, f)
            chu = subprocess.run([doc, p], capture_output=True).stdout.decode("utf-8", "replace")
            if re.search(r"ĐÁP ÁN PH|BẢNG ĐÁP", chu):
                loi += 1
                ten = os.path.relpath(p, GOC)
                if a.sua:
                    tam = os.path.join(LAM, "tam.pdf"); os.makedirs(LAM, exist_ok=True)
                    subprocess.run([phang, p, tam], check=True); shutil.move(tam, p)
                    print(f"ĐÃ SỬA  {ten}: thay trang cuối bằng ảnh (mở file xem lại trang cuối còn đủ nội dung)")
                else:
                    print(f"CÓ ĐÁP ÁN  {ten}")
    if not loi: print("Không file PDF nào chứa bảng đáp án.")
    elif not a.sua: print("\nChạy lại với --sua để bỏ đáp án. Nếu bảng đáp án NHÌN THẤY được (không chỉ ẩn) thì phải xoá trang đó bằng tay.")


# ----------------------------------------------------------------
def main():
    ap = argparse.ArgumentParser(description="Cắt đề từ PDF hàng loạt. Xem tools/cat-de/README.md")
    sub = ap.add_subparsers(dest="lenh", required=True)
    d = sub.add_parser("dap-an", help="vẽ trang bảng đáp án trong file ĐA và đoán đáp án")
    d.add_argument("--da", required=True, help='đường dẫn file ĐA, {n} là số đề')
    d.add_argument("so", nargs="*", help="số đề, vd 4-24 (bỏ trống nếu đường dẫn không có {n})")
    c = sub.add_parser("cat", help="cắt ảnh câu, tạo de.js, thêm vào danh sách")
    c.add_argument("--de", required=True, help='đường dẫn file đề, {n} là số đề')
    c.add_argument("--dap-an", required=True, help="file đáp án JSON đã soát")
    c.add_argument("--thu-muc", required=True, help='thư mục đề trong de-thi, vd "toan/chuong-4-de-{n}"')
    c.add_argument("--ten", required=True, help='tên đề, vd "[CHƯƠNG 4] - ĐỀ {n}"')
    c.add_argument("--id", help='id đề (mặc định: thư mục, đổi "/" thành "-")')
    c.add_argument("--kho", help="mã thư mục trong Kho đề để xếp đề vào (vd chuong-1-2-3)")
    c.add_argument("--ten-kho", help="tên hiển thị khi phải tạo thư mục Kho đề mới (mặc định = mã)")
    c.add_argument("--mon", default="Toán")
    c.add_argument("--ghi-chu", default="", help='ghi chú vào đầu de.js, vd "Đáp án lấy từ trang cuối file đề"')
    c.add_argument("--thoi-gian", type=int, default=90)
    c.add_argument("--trang-dap-an", default="tu-dong",
                   help="trang (đếm từ 1) bắt đầu đáp án/lời giải trong file đề, 0 = không có (mặc định tự dò)")
    c.add_argument("so", nargs="*", help="số đề, vd 4-24 (bỏ trống nếu đường dẫn không có {n})")
    k = sub.add_parser("kiem-pdf", help="tìm file đề còn chứa bảng đáp án (kể cả trong lớp chữ ẩn)")
    k.add_argument("--sua", action="store_true", help="thay trang cuối bằng ảnh để bỏ lớp chữ ẩn")
    o = sub.add_parser("do", help="chỉ dò số câu và trang đáp án, không ghi gì")
    o.add_argument("--de", required=True)
    o.add_argument("--trang-dap-an", default="tu-dong")
    o.add_argument("so", nargs="*")
    a = ap.parse_args()
    if a.lenh == "cat" and not a.id: a.id = a.thu_muc.replace("/", "-")
    {"dap-an": lenh_dap_an, "cat": lenh_cat, "kiem-pdf": lenh_kiem_pdf, "do": lenh_do}[a.lenh](a)

if __name__ == "__main__":
    main()
