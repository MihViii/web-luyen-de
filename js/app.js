/* =====================================================================
   GIAO DIỆN TRANG HỌC SINH
   ---------------------------------------------------------------------
   Trang có 4 "màn" (section) trong index.html, mỗi lúc chỉ hiện 1 màn:
     1. man-chon-de    : danh sách đề
     2. man-thong-tin  : nhập họ tên, lớp
     3. man-lam-bai    : làm bài + đồng hồ + phiếu trả lời
     4. man-ket-qua    : điểm + xem lại từng câu

   Dữ liệu dùng chung nằm trong biến "trangThai" bên dưới.
   ===================================================================== */

const KHOA_LUU_TAM = "phong-luyen-de:dang-lam"; // khóa localStorage để không mất bài khi lỡ tải lại trang

const trangThai = {
  de: null,          // đề đang làm
  hoTen: "",
  lop: "",
  baiLam: null,      // câu trả lời của học sinh
  batDau: 0,         // thời điểm bắt đầu (mili giây)
  hetGio: 0,         // thời điểm hết giờ (mili giây)
  boDem: null,       // setInterval của đồng hồ
  ketQua: null       // kết quả sau khi chấm
};

/* ---------------- Tiện ích nhỏ ---------------- */

const $ = (id) => document.getElementById(id);

function dinhDangThoiGian(giay) {
  const g = Math.max(0, Math.floor(giay));
  const phut = Math.floor(g / 60);
  return String(phut).padStart(2, "0") + ":" + String(g % 60).padStart(2, "0");
}

function hienMan(id) {
  ["man-chon-de", "man-thong-tin", "man-lam-bai", "man-ket-qua"].forEach((m) => {
    $(m).hidden = m !== id;
  });
  window.scrollTo(0, 0);
}

function luuTam() {
  try {
    localStorage.setItem(KHOA_LUU_TAM, JSON.stringify({
      maDe: trangThai.de.id, hoTen: trangThai.hoTen, lop: trangThai.lop,
      batDau: trangThai.batDau, hetGio: trangThai.hetGio, baiLam: trangThai.baiLam
    }));
  } catch (e) { /* trình duyệt chặn lưu trữ thì thôi, không ảnh hưởng làm bài */ }
}

/* ---- Bài đã làm trên máy này (chỉ lưu trong trình duyệt, không cần mật khẩu) ---- */

const KHOA_LICH_SU = "phong-luyen-de:da-lam";
const SO_BAI_GIU_LAI = 60;

function docLichSu() {
  try {
    const ds = JSON.parse(localStorage.getItem(KHOA_LICH_SU));
    return Array.isArray(ds) ? ds : [];
  } catch (e) { return []; }
}

function luuVaoLichSu() {
  const kq = trangThai.ketQua;
  const ban = {
    maDe: trangThai.de.id, tenDe: trangThai.de.ten, hoTen: trangThai.hoTen,
    nopLuc: kq.nopLuc, giayDaLam: kq.giayDaLam, doHetGio: kq.doHetGio, baiLam: trangThai.baiLam
  };
  const ds = [ban, ...docLichSu()].slice(0, SO_BAI_GIU_LAI);
  // Đầy bộ nhớ thì bỏ bớt bài cũ nhất rồi thử lại
  while (ds.length) {
    try { localStorage.setItem(KHOA_LICH_SU, JSON.stringify(ds)); return; }
    catch (e) { ds.pop(); }
  }
}

const ngayGioNgan = (iso) => {
  const d = new Date(iso);
  if (isNaN(d)) return "";
  const hai = (n) => String(n).padStart(2, "0");
  return `${hai(d.getDate())}/${hai(d.getMonth() + 1)}/${d.getFullYear()} ${hai(d.getHours())}:${hai(d.getMinutes())}`;
};

// Vẽ danh sách bài đã làm vào khung "noi". chiCacDe: chỉ hiện bài của các đề này (null = mọi đề).
function veLichSu(noi, chiCacDe, tieuDe) {
  const theoId = new Map(DANH_SACH_DE.map((d) => [d.id, d]));
  const ds = docLichSu()
    .map((b, viTri) => ({ ...b, viTri }))
    .filter((b) => theoId.has(b.maDe) && (!chiCacDe || chiCacDe.includes(b.maDe)));
  if (!ds.length) { noi.innerHTML = ""; return; }
  noi.innerHTML = `
    <details class="thu-muc-hs lich-su">
      <summary><span class="ten-thu-muc">${tieuDe}</span><span class="dem-cau">${ds.length} lần</span></summary>
      <div class="ruot-thu-muc-hs">
        <p class="goi-y">Chỉ máy này thấy được. Làm trên máy khác hoặc xóa dữ liệu trình duyệt thì không còn ở đây.</p>
        ${ds.map((b) => {
          const de = theoId.get(b.maDe);
          const kq = chamBai(de, b.baiLam);
          return `<button type="button" class="dong-lich-su" data-vi-tri="${b.viTri}">
            <span class="ls-ten">${anToan(de.ten)}</span>
            <span class="ls-phu">${anToan(b.hoTen || "")} · ${ngayGioNgan(b.nopLuc)}</span>
            <strong class="ls-diem">${vietSo(kq.tong)}/${vietSo(diemToiDa(de))}</strong>
          </button>`;
        }).join("")}
      </div>
    </details>`;
}

function moBaiTrongLichSu(viTri) {
  const b = docLichSu()[viTri];
  const de = b && DANH_SACH_DE.find((d) => d.id === b.maDe);
  if (!de) return;
  trangThai.de = de;
  trangThai.hoTen = b.hoTen || "";
  trangThai.lop = "";
  trangThai.baiLam = b.baiLam;
  // Chấm lại theo đáp án hiện tại (lỡ MINHVI sửa đáp án sau khi em nộp)
  trangThai.ketQua = { ...chamBai(de, b.baiLam), giayDaLam: b.giayDaLam, doHetGio: b.doHetGio, nopLuc: b.nopLuc };
  veKetQua();
  $("trang-thai-luu").textContent = "Bài làm lúc " + ngayGioNgan(b.nopLuc);
  taiBangXepHang(true);
}

["lich-su-chon-de", "lich-su-thong-tin"].forEach((id) =>
  $(id).addEventListener("click", (e) => {
    const nut = e.target.closest(".dong-lich-su");
    if (nut) moBaiTrongLichSu(Number(nut.dataset.viTri));
  }));

function xoaLuuTam() {
  try { localStorage.removeItem(KHOA_LUU_TAM); } catch (e) {}
}

/* ================= MÀN 1: CHỌN ĐỀ ================= */

// Cây đề theo Kho đề (de-thi/kho-de.js, gia sư sắp xếp ở trang admin), đúng thứ tự.
// Mỗi thư mục: { ten, ma, con: [thư mục con], cacDe: [đề nằm thẳng trong đó], tong: số đề cả cây con }.
// conLai: đề chưa xếp vào thư mục nào.
function cayDe() {
  const theoId = new Map(DANH_SACH_DE.map((d) => [d.id, d]));
  const daXep = new Set();
  const dung = (ds) => ds.map((t) => {
    const cacDe = t.de.filter((id) => theoId.has(id)).map((id) => { daXep.add(id); return theoId.get(id); });
    const con = dung(t.con);
    return { ten: t.ten, ma: t.ma, con, cacDe, tong: cacDe.length + con.reduce((tong, c) => tong + c.tong, 0) };
  });
  const cay = dung(layKhoDe());
  return { cay, conLai: DANH_SACH_DE.filter((d) => !daXep.has(d.id)) };
}

function timThuMuc(cay, ma) {
  for (const t of cay) {
    if (t.ma === ma) return t;
    const trongCon = timThuMuc(t.con, ma);
    if (trongCon) return trongCon;
  }
  return null;
}

const tatCaDeTrong = (t) => [...t.cacDe, ...t.con.flatMap(tatCaDeTrong)];

function veTheDe(de) {
  return `
    <button type="button" class="the-de" data-ma-de="${anToan(de.id)}">
      <h3>${de.ten}</h3>
      <p>${de.moTa || ""}</p>
      <div class="thong-so">
        <span>${de.mon}</span>
        <span>${de.thoiGian} phút</span>
        <span>${de.phan1.length + de.phan2.length + de.phan3.length} câu</span>
        <span>Thang ${vietSo(diemToiDa(de))} điểm</span>
        ${de.pdf ? "<span>Có file PDF</span>" : ""}
      </div>
    </button>`;
}

const veLuoiDe = (cacDe) => (cacDe.length ? `<div class="danh-sach-de">${cacDe.map(veTheDe).join("")}</div>` : "");

// Nội dung bên trong một thư mục: thư mục con (đóng sẵn, bấm để mở) rồi tới các đề
function veRuotThuMuc(t) {
  return t.con.filter((c) => c.tong).map((c) => `
    <details class="thu-muc-hs">
      <summary>${ICON_THU_MUC}<span class="ten-thu-muc">${anToan(c.ten)}</span><span class="dem-cau">${c.tong} đề</span></summary>
      <div class="ruot-thu-muc-hs">${veRuotThuMuc(c)}</div>
    </details>`).join("") + veLuoiDe(t.cacDe);
}

// goc: null = cả kho; một thư mục = mở bằng link thư mục (chỉ hiện cây con của thư mục đó)
function veDanhSachDe(goc = null) {
  $("ten-lop-hoc").textContent = CAU_HINH.TEN_LOP_HOC;
  let html;
  if (goc) {
    html = `<h2 class="tieu-de-thu-muc">${ICON_THU_MUC}${anToan(goc.ten)}</h2>${veRuotThuMuc(goc)}`;
  } else {
    const { cay, conLai } = cayDe();
    const coThuMuc = cay.some((t) => t.tong);
    html = veRuotThuMuc({ con: cay, cacDe: [] }) +
      (conLai.length ? `${coThuMuc ? `<h2 class="tieu-de-thu-muc">Đề khác</h2>` : ""}${veLuoiDe(conLai)}` : "");
  }
  $("danh-sach-mon").innerHTML = `<div class="cay-de">${html}</div>`;
}

$("danh-sach-mon").addEventListener("click", (e) => {
  const the = e.target.closest(".the-de");
  if (!the) return;
  trangThai.de = DANH_SACH_DE.find((d) => d.id === the.dataset.maDe);
  moManThongTin();
});

/* ================= MÀN 2: THÔNG TIN ================= */

function moManThongTin() {
  const de = trangThai.de;
  $("tt-mon").textContent = de.mon;
  $("tt-ten-de").textContent = de.ten;
  $("tt-mo-ta").textContent =
    `${de.phan1.length} câu trắc nghiệm, ${de.phan2.length} câu đúng/sai, ` +
    `${de.phan3.length} câu trả lời ngắn. Thời gian ${de.thoiGian} phút, hết giờ bài tự nộp.` +
    (de.pdf ? " Bấm Bắt đầu làm bài thì mới tải được file PDF của đề." : "");
  $("loi-thong-tin").hidden = true;
  veLichSu($("lich-su-thong-tin"), [de.id], "Bạn đã làm đề này");
  veOHoTen();
  hienMan("man-thong-tin");
  $("o-ho-ten").focus();
}

// Có danh sách học sinh trong config thì cho chọn tên (để tên luôn viết một kiểu), không thì tự gõ
function veOHoTen() {
  const ds = CAU_HINH.DANH_SACH_HOC_SINH || [];
  const o = $("o-ho-ten");
  if (!ds.length || o.tagName === "SELECT") return;
  const chon = document.createElement("select");
  chon.id = "o-ho-ten";
  chon.required = true;
  chon.innerHTML = `<option value="">Chọn tên của bạn</option>` +
    ds.map((ten) => `<option>${anToan(ten)}</option>`).join("");
  const nhoTen = localStorage.getItem("tenHocSinh");
  if (ds.includes(nhoTen)) chon.value = nhoTen;
  o.replaceWith(chon);
}

$("nut-quay-lai").addEventListener("click", () => {
  veLichSuChonDe();
  hienMan("man-chon-de");
});

$("form-thong-tin").addEventListener("submit", (e) => {
  e.preventDefault();
  const hoTen = $("o-ho-ten").value.trim();
  if (!hoTen) { $("loi-thong-tin").hidden = false; return; }
  trangThai.hoTen = hoTen;
  trangThai.lop = "";
  try { localStorage.setItem("tenHocSinh", hoTen); } catch {}
  batDauLamBai();
});

/* ================= MÀN 3: LÀM BÀI ================= */

function taoBaiLamTrong(de) {
  return {
    phan1: de.phan1.map(() => null),
    phan2: de.phan2.map((cau) => cau.y.map(() => null)),
    phan3: de.phan3.map(() => "")
  };
}

function batDauLamBai(duLieuCu) {
  const de = trangThai.de;
  if (duLieuCu) {
    // Khôi phục bài đang làm dở
    Object.assign(trangThai, {
      hoTen: duLieuCu.hoTen, lop: duLieuCu.lop, batDau: duLieuCu.batDau,
      hetGio: duLieuCu.hetGio, baiLam: duLieuCu.baiLam
    });
  } else {
    trangThai.baiLam = taoBaiLamTrong(de);
    trangThai.batDau = Date.now();
    trangThai.hetGio = trangThai.batDau + de.thoiGian * 60 * 1000;
  }
  luuTam();
  veToDe();
  vePhieu();
  hienMan("man-lam-bai");
  chayDongHo();
}

// Vẽ toàn bộ câu hỏi của đề
function veToDe() {
  const de = trangThai.de;
  const bl = trangThai.baiLam;

  const phan1 = de.phan1.map((cau, i) => `
    <article class="cau" id="cau-p1-${i}">
      <div class="cau-hoi"><b>Câu ${i + 1}.</b> ${cau.noiDung || ""}${veHinh(de, cau)}</div>
      <div class="lua-chon${cau.luaChon ? "" : " chi-chu"}">
        ${phuongAn(cau).map((lc, j) => `
          <label>
            <input type="radio" name="p1-${i}" value="${CHU_CAI[j]}" ${bl.phan1[i] === CHU_CAI[j] ? "checked" : ""}>
            <span class="bong">${CHU_CAI[j]}</span>
            ${lc ? `<span>${lc}</span>` : ""}
          </label>`).join("")}
      </div>
    </article>`).join("");

  const phan2 = de.phan2.map((cau, i) => `
    <article class="cau" id="cau-p2-${i}">
      <div class="cau-hoi"><b>Câu ${i + 1}.</b> ${cau.noiDung || ""}${veHinh(de, cau)}</div>
      <div class="y-dung-sai">
        ${cau.y.map((y, j) => `
          <div class="dong-y">
            <span class="chu-y">${"abcd"[j]})</span>
            <span class="noi-dung-y">${y.noiDung || ""}</span>
            <span class="chon-ds">
              <label><input type="radio" name="p2-${i}-${j}" value="dung" ${bl.phan2[i][j] === true ? "checked" : ""}><span>Đ</span></label>
              <label><input type="radio" name="p2-${i}-${j}" value="sai" ${bl.phan2[i][j] === false ? "checked" : ""}><span>S</span></label>
            </span>
          </div>`).join("")}
      </div>
    </article>`).join("");

  const phan3 = de.phan3.map((cau, i) => `
    <article class="cau" id="cau-p3-${i}">
      <div class="cau-hoi"><b>Câu ${i + 1}.</b> ${cau.noiDung || ""}${veHinh(de, cau)}</div>
      <div class="o-tra-loi">
        <input type="text" maxlength="4" data-p3="${i}" value="${anToan(bl.phan3[i])}"
               aria-label="Đáp án câu ${i + 1} phần III" autocomplete="off" spellcheck="false">
        <small>Tối đa 4 ký tự: chữ số, dấu phẩy, dấu trừ</small>
      </div>
    </article>`).join("");

  // Nút tải PDF chỉ có ở màn làm bài (đồng hồ đã chạy), để học sinh không tải về làm trước rồi mới vào điền đáp án
  const taiPdf = de.pdf
    ? `<a class="nut nut-nho" href="${anToan(new URL(de.pdf, de.thuMuc).href)}" download="${anToan(de.id)}.pdf">Tải đề (PDF)</a>`
    : "";

  $("to-de").innerHTML = `
    <div class="tieu-de-phan">
      <span class="nhan">${anToan(trangThai.hoTen)}${trangThai.lop ? " · Lớp " + anToan(trangThai.lop) : ""}</span>
      <div class="dau-cau"><h2>${de.ten}</h2>${taiPdf}</div>
    </div>
    ${phan1 && `<div class="tieu-de-phan"><h2>Phần I</h2><p>Trắc nghiệm nhiều lựa chọn. Mỗi câu chọn một phương án.</p></div>`}
    ${phan1}
    ${phan2 && `<div class="tieu-de-phan"><h2>Phần II</h2><p>Trắc nghiệm đúng sai. Mỗi ý a), b), c), d) chọn Đúng hoặc Sai.</p></div>`}
    ${phan2}
    ${phan3 && `<div class="tieu-de-phan"><h2>Phần III</h2><p>Trả lời ngắn. Điền kết quả là một số, dùng dấu phẩy cho số thập phân.</p></div>`}
    ${phan3}`;

  veCongThuc($("to-de"));
}

// Ghi nhận câu trả lời mỗi khi học sinh chọn/gõ
$("to-de").addEventListener("change", (e) => {
  const o = e.target;
  if (o.type !== "radio") return;
  const [phan, i, j] = o.name.split("-");
  if (phan === "p1") trangThai.baiLam.phan1[+i] = o.value;
  if (phan === "p2") trangThai.baiLam.phan2[+i][+j] = o.value === "dung";
  luuTam();
  vePhieu();
});

$("to-de").addEventListener("input", (e) => {
  const o = e.target;
  if (o.dataset.p3 === undefined) return;
  o.value = o.value.replace(/[^0-9,.\-]/g, "").replace(".", ","); // chỉ giữ ký tự hợp lệ
  trangThai.baiLam.phan3[+o.dataset.p3] = o.value;
  luuTam();
  vePhieu();
});

// Trạng thái từng câu để tô màu ô trên phiếu: "trong" | "mot-phan" | "xong"
function trangThaiCau(phan, i) {
  const bl = trangThai.baiLam;
  if (phan === 1) return bl.phan1[i] ? "xong" : "trong";
  if (phan === 3) return bl.phan3[i].trim() ? "xong" : "trong";
  const soYDaChon = bl.phan2[i].filter((v) => v !== null).length;
  if (soYDaChon === 0) return "trong";
  return soYDaChon === bl.phan2[i].length ? "xong" : "mot-phan";
}

// Vẽ phiếu trả lời (lưới số câu) + thanh tiến độ
function vePhieu() {
  const de = trangThai.de;
  const nhom = [
    { phan: 1, ten: "Phần I", soCau: de.phan1.length },
    { phan: 2, ten: "Phần II", soCau: de.phan2.length },
    { phan: 3, ten: "Phần III", soCau: de.phan3.length }
  ].filter((n) => n.soCau > 0); // đề thiếu phần nào thì phiếu bỏ phần đó
  let daLam = 0, tong = 0;

  $("luoi-phieu").innerHTML = nhom.map((n) => `
    <div>
      <h3>${n.ten}</h3>
      <div class="o-so">
        ${Array.from({ length: n.soCau }, (_, i) => {
          const tt = trangThaiCau(n.phan, i);
          tong++;
          if (tt === "xong") daLam++;
          const lop = tt === "xong" ? "da-lam" : tt === "mot-phan" ? "lam-mot-phan" : "";
          return `<button type="button" class="${lop}" data-den="cau-p${n.phan}-${i}" aria-label="${n.ten} câu ${i + 1}">${i + 1}</button>`;
        }).join("")}
      </div>
    </div>`).join("");

  $("dem-cau").textContent = `Đã làm ${daLam}/${tong} câu`;
  $("tien-do").style.width = (daLam / tong) * 100 + "%";
}

// Bấm số câu trên phiếu -> cuộn tới câu đó
$("luoi-phieu").addEventListener("click", (e) => {
  const nut = e.target.closest("button[data-den]");
  if (!nut) return;
  $(nut.dataset.den).scrollIntoView({ behavior: "smooth", block: "start" });
  if (window.matchMedia("(max-width: 860px)").matches) dongMoPhieu(false);
});

function dongMoPhieu(mo) {
  $("luoi-phieu-wrap").dataset.mo = String(mo);
  $("nut-mo-phieu").setAttribute("aria-expanded", String(mo));
}
$("nut-mo-phieu").addEventListener("click", () =>
  dongMoPhieu($("luoi-phieu-wrap").dataset.mo !== "true"));

/* ---- Đồng hồ đếm ngược ---- */

function chayDongHo() {
  clearInterval(trangThai.boDem);
  const capNhat = () => {
    const conLai = (trangThai.hetGio - Date.now()) / 1000;
    $("so-dong-ho").textContent = dinhDangThoiGian(conLai);
    $("dong-ho").classList.toggle("sap-het", conLai <= 5 * 60); // còn 5 phút thì đỏ
    if (conLai <= 0) {
      clearInterval(trangThai.boDem);
      nopBai(true);
    }
  };
  // Bật bộ đếm trước rồi mới cập nhật: mở lại bài đã quá giờ thì capNhat nộp bài ngay,
  // bật sau sẽ còn bộ đếm chạy sót và nộp thêm lần nữa
  trangThai.boDem = setInterval(capNhat, 1000);
  capNhat();
}

/* ---- Nộp bài ---- */

$("nut-nop").addEventListener("click", () => {
  const de = trangThai.de;
  const tong = de.phan1.length + de.phan2.length + de.phan3.length;
  let chuaXong = 0;
  [[1, de.phan1], [2, de.phan2], [3, de.phan3]].forEach(([p, ds]) =>
    ds.forEach((_, i) => { if (trangThaiCau(p, i) !== "xong") chuaXong++; }));
  $("xn-noi-dung").textContent = chuaXong
    ? `Bạn còn ${chuaXong}/${tong} câu chưa làm xong. Nộp rồi thì không sửa được nữa.`
    : "Bạn đã làm hết các câu. Nộp rồi thì không sửa được nữa.";
  $("hop-xac-nhan").hidden = false;
  $("xn-huy").focus();
});
$("xn-huy").addEventListener("click", () => { $("hop-xac-nhan").hidden = true; });
$("xn-dong-y").addEventListener("click", () => { $("hop-xac-nhan").hidden = true; nopBai(false); });

// Chưa trả lời câu nào (vd mở đề rồi bỏ đó tới hết giờ)
function laBaiTrong(baiLam) {
  return baiLam.phan1.every((v) => v === null) &&
    baiLam.phan2.every((y) => y.every((v) => v === null)) &&
    baiLam.phan3.every((v) => !v.trim());
}

function nopBai(doHetGio) {
  clearInterval(trangThai.boDem);
  const de = trangThai.de;
  const ketQua = chamBai(de, trangThai.baiLam);
  const giayDaLam = Math.min(de.thoiGian * 60, Math.round((Date.now() - trangThai.batDau) / 1000));

  trangThai.ketQua = { ...ketQua, giayDaLam, doHetGio, nopLuc: new Date().toISOString() };
  xoaLuuTam();
  // Bài trống thì không gửi, không lưu: khỏi thành một lần làm 0 điểm trong Sheet và bảng xếp hạng
  if (laBaiTrong(trangThai.baiLam)) {
    veKetQua();
    $("trang-thai-luu").textContent = "Bạn chưa làm câu nào nên bài này không được gửi và không tính điểm";
    taiBangXepHang(true);
    return;
  }
  luuVaoLichSu();
  veKetQua();
  guiKetQuaLenMayChu();
}

/* ================= MÀN 4: KẾT QUẢ ================= */

function veKetQua() {
  const de = trangThai.de;
  const kq = trangThai.ketQua;
  $("kq-ten-de").textContent = de.ten;
  luotTaiXepHang++; // bỏ bảng xếp hạng đang tải của bài trước (nếu có)
  $("bang-xep-hang").innerHTML = "";

  // veBangDiem, veXemLai nằm trong js/xem-lai.js (dùng chung với trang thống kê)
  $("bang-diem").innerHTML = veBangDiem(de, kq, `
    <span>${anToan(trangThai.hoTen)}${trangThai.lop ? " · " + anToan(trangThai.lop) : ""}</span>
    <span>Thời gian làm: ${dinhDangThoiGian(kq.giayDaLam)}${kq.doHetGio ? " (hết giờ, tự nộp)" : ""}</span>
    <span class="trang-thai-luu" id="trang-thai-luu"></span>`);

  // Mặc định không cho học sinh xem đáp án, chỉ biết câu nào sai (đổi trong js/config.js)
  $("xem-lai").innerHTML = veXemLai(de, trangThai.baiLam, kq.chiTiet, "Bạn", CAU_HINH.HIEN_DAP_AN_CHO_HOC_SINH !== true);
  datBoLoc("tat-ca");
  hienMan("man-ket-qua");
  veCongThuc($("xem-lai"));
}

// Lọc "Tất cả" / "Chỉ câu sai"
function datBoLoc(loai) {
  document.querySelectorAll(".loc-ket-qua button").forEach((b) =>
    b.setAttribute("aria-pressed", String(b.dataset.loc === loai)));
  document.querySelectorAll("#xem-lai .cau").forEach((c) => {
    c.hidden = loai === "sai" && c.dataset.dung === "true";
  });
}
document.querySelector(".loc-ket-qua").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-loc]");
  if (b) datBoLoc(b.dataset.loc);
});

$("nut-lam-lai").addEventListener("click", () => batDauLamBai());
$("nut-ve-trang-chu").addEventListener("click", () => {
  veLichSuChonDe();
  hienMan("man-chon-de");
});

// Ở màn chọn đề: mở bằng link thư mục thì chỉ hiện bài của các đề trong thư mục đó
function veLichSuChonDe() {
  const goc = MA_THU_MUC_TU_LINK && timThuMuc(cayDe().cay, MA_THU_MUC_TU_LINK);
  veLichSu($("lich-su-chon-de"), goc ? tatCaDeTrong(goc).map((d) => d.id) : null, "Bài đã làm trên máy này");
}

/* ---- Gửi kết quả lên Google Sheet ---- */

async function guiKetQuaLenMayChu() {
  const o = $("trang-thai-luu");
  if (!CAU_HINH.LINK_APPS_SCRIPT) {
    o.textContent = "Chế độ chạy thử: kết quả không được lưu";
    return;
  }
  const de = trangThai.de;
  const kq = trangThai.ketQua;
  const goiTin = {
    nopLuc: kq.nopLuc,
    hoTen: trangThai.hoTen,
    lop: trangThai.lop,
    maDe: de.id,
    tenDe: de.ten,
    mon: de.mon,
    diem: kq.tong,
    diem1: kq.diem1,
    diem2: kq.diem2,
    diem3: kq.diem3,
    diemToiDa: diemToiDa(de),
    giayDaLam: kq.giayDaLam,
    chiTiet: kq.chiTiet,
    baiLam: trangThai.baiLam
  };

  o.className = "trang-thai-luu";
  o.textContent = "Đang gửi kết quả cho MINHVI…";
  try {
    // Gửi dạng text/plain để trình duyệt không chặn (tránh lỗi CORS với Apps Script)
    const phanHoi = await fetch(CAU_HINH.LINK_APPS_SCRIPT, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(goiTin)
    });
    const duLieu = await phanHoi.json();
    if (!duLieu.ok) throw new Error(duLieu.loi || "Máy chủ báo lỗi");
    o.classList.add("ok");
    o.textContent = "Đã gửi kết quả cho MINHVI";
    taiBangXepHang(true);
  } catch (loi) {
    console.error(loi);
    o.classList.add("loi");
    o.innerHTML = 'Chưa gửi được kết quả. <button type="button" class="nut" id="nut-gui-lai">Gửi lại</button>';
    $("nut-gui-lai").addEventListener("click", guiKetQuaLenMayChu);
    taiBangXepHang(false); // vẫn cho xem bảng, kèm bài vừa làm (chưa lên máy chủ)
  }
}

/* ---- Bảng xếp hạng của đề vừa làm ----
   Lấy mọi lượt làm đề này từ Apps Script (?bxh=<mã đề>, không cần mật khẩu), chấm lại theo đáp án hiện tại
   giống trang admin, gom theo học sinh (chuanHoaTen trong xem-lai.js). Xếp theo điểm LẦN LÀM ĐẦU,
   vì làm lại sau khi đã biết câu nào sai thì dễ hơn; bằng điểm thì ai làm nhanh hơn đứng trên. */

let luotTaiXepHang = 0; // học sinh bấm qua lại nhanh thì bỏ kết quả của lần tải cũ

// daGui: bài vừa làm đã nằm trên máy chủ chưa. Chưa thì tự thêm vào để học sinh vẫn thấy mình đứng đâu.
async function taiBangXepHang(daGui) {
  const noi = $("bang-xep-hang");
  const de = trangThai.de;
  if (!CAU_HINH.LINK_APPS_SCRIPT) { noi.innerHTML = ""; return; }
  const luot = ++luotTaiXepHang;
  const baiNay = { hoTen: trangThai.hoTen, nopLuc: trangThai.ketQua.nopLuc, giayDaLam: trangThai.ketQua.giayDaLam, baiLam: trangThai.baiLam };
  noi.innerHTML = veKhungXepHang(`<p class="goi-y">Đang tải bảng xếp hạng…</p>`);
  try {
    const url = CAU_HINH.LINK_APPS_SCRIPT + "?bxh=" + encodeURIComponent(de.id);
    const duLieu = await (await fetch(url)).json();
    if (luot !== luotTaiXepHang) return;
    // Code.gs cũ chưa có ?bxh: trả "Sai mật khẩu". Bấm thử lại cũng vô ích nên báo luôn.
    if (!duLieu.ok) {
      noi.innerHTML = veKhungXepHang(`<p class="goi-y">Bảng xếp hạng chưa mở. Bạn quay lại sau nhé.</p>`);
      return;
    }
    const ds = Array.isArray(duLieu.ketQua) ? duLieu.ketQua : [];
    noi.innerHTML = veKhungXepHang(veBangXepHang(de, daGui ? ds : [...ds, baiNay]));
  } catch (loi) {
    if (luot !== luotTaiXepHang) return;
    console.error(loi);
    noi.innerHTML = veKhungXepHang(`<p class="goi-y">Chưa xem được bảng xếp hạng.
      <button type="button" class="nut nut-nho" id="nut-tai-xep-hang">Thử lại</button></p>`);
    $("nut-tai-xep-hang").addEventListener("click", () => taiBangXepHang(daGui));
  }
}

const veKhungXepHang = (ruot) => `<section class="xep-hang"><h2>Bảng xếp hạng đề này</h2>${ruot}</section>`;

function veBangXepHang(de, cacLuot) {
  const khoa = (ten) => boDau(String(ten ?? "").trim()).replace(/\s+/g, " ");
  const hocSinh = new Map(); // khóa tên -> { ten, cacLan: [{ diem, giay, nopLuc }] }
  cacLuot.forEach((r) => {
    const ten = chuanHoaTen(r.hoTen);
    if (!String(ten ?? "").trim()) return;
    const diem = r.baiLam ? chamBai(de, chuanHoaBaiLam(de, r.baiLam)).tong : Number(r.diem) || 0;
    const hs = hocSinh.get(khoa(ten)) || { ten, cacLan: [] };
    hs.cacLan.push({ diem, giay: Number(r.giayDaLam) || 0, nopLuc: String(r.nopLuc || "") });
    hocSinh.set(khoa(ten), hs);
  });

  const hang = [...hocSinh.values()].map((hs) => {
    hs.cacLan.sort((a, b) => (a.nopLuc < b.nopLuc ? -1 : 1));
    return { ...hs, dau: hs.cacLan[0], caoNhat: Math.max(...hs.cacLan.map((l) => l.diem)) };
  }).sort((a, b) => b.dau.diem - a.dau.diem || a.dau.giay - b.dau.giay);

  if (!hang.length) return `<p class="goi-y">Chưa có ai làm đề này.</p>`;

  const toi = khoa(chuanHoaTen(trangThai.hoTen));
  const toiDa = vietSo(diemToiDa(de));
  let thuHang = 0;
  const dong = hang.map((hs, i) => {
    const truoc = hang[i - 1];
    if (!truoc || truoc.dau.diem !== hs.dau.diem || truoc.dau.giay !== hs.dau.giay) thuHang = i + 1; // bằng cả điểm lẫn giờ thì đồng hạng
    const lamLai = hs.cacLan.length > 1
      ? `<small class="xh-lam-lai">Làm ${hs.cacLan.length} lần${hs.caoNhat > hs.dau.diem ? `, cao nhất ${vietSo(hs.caoNhat)}` : ""}</small>` : "";
    return `<tr${khoa(hs.ten) === toi ? ` class="la-toi"` : ""}>
      <td class="xh-hang">${thuHang <= 3 ? `<span class="huy-chuong h${thuHang}">${thuHang}</span>` : thuHang}</td>
      <td class="xh-ten">${anToan(hs.ten)}${khoa(hs.ten) === toi ? " <small class=\"xh-ban\">(bạn)</small>" : ""}${lamLai}</td>
      <td class="xh-gio">${dinhDangThoiGian(hs.dau.giay)}</td>
      <td class="xh-diem"><strong>${vietSo(hs.dau.diem)}</strong>/${toiDa}</td>
    </tr>`;
  }).join("");

  // Học sinh trong danh sách lớp mà chưa làm
  const daLam = new Set(hang.map((hs) => khoa(hs.ten)));
  const chuaLam = (CAU_HINH.DANH_SACH_HOC_SINH || []).filter((ten) => !daLam.has(khoa(ten)));

  return `
    <p class="goi-y">${hang.length} bạn đã làm. Xếp theo điểm lần làm đầu tiên, bằng điểm thì ai làm nhanh hơn đứng trên.</p>
    <table class="bang-xep-hang">
      <thead><tr><th>#</th><th>Họ tên</th><th>Thời gian</th><th>Điểm</th></tr></thead>
      <tbody>${dong}</tbody>
    </table>
    ${chuaLam.length ? `<p class="goi-y">Chưa làm: ${chuaLam.map(anToan).join(", ")}</p>` : ""}`;
}

/* ================= KHỞI ĐỘNG ================= */

// Nếu học sinh lỡ tải lại trang khi đang làm bài -> mở lại đúng bài đó.
// chiCacDe: đang mở bằng link riêng (của đề hoặc thư mục) thì chỉ khôi phục bài dở của các đề trong đó.
// Trả về true nếu đã khôi phục.
function khoiPhucBaiDangLam(chiCacDe) {
  let duLieu = null;
  try { duLieu = JSON.parse(localStorage.getItem(KHOA_LUU_TAM)); } catch (e) {}
  if (!duLieu) return false;
  if (chiCacDe && !chiCacDe.includes(duLieu.maDe)) return false;
  const de = DANH_SACH_DE.find((d) => d.id === duLieu.maDe);
  if (!de) { xoaLuuTam(); return false; }
  trangThai.de = de;
  batDauLamBai(duLieu); // nếu đã quá giờ, đồng hồ sẽ tự nộp ngay
  return true;
}

// Link riêng của một đề (index.html?de=<id đề>, tạo bằng linkDe trong tai-de.js):
// mở thẳng đề đó và ẩn nút "Chọn đề khác", để học sinh không làm nhầm đề.
// Link thư mục (index.html?thu-muc=<mã thư mục>, tạo bằng linkThuMuc): chỉ hiện cây con của thư mục đó
// (thư mục con + đề), học sinh làm xong đề này thì bấm "Chọn đề khác" để làm tiếp đề khác trong đó.
const THAM_SO_LINK = new URLSearchParams(location.search);
const MA_DE_TU_LINK = THAM_SO_LINK.get("de");
const MA_THU_MUC_TU_LINK = THAM_SO_LINK.get("thu-muc");

function moDeTuLink() {
  $("nut-quay-lai").hidden = true;
  $("nut-ve-trang-chu").hidden = true;
  const de = DANH_SACH_DE.find((d) => d.id === MA_DE_TU_LINK);
  if (!de) {
    $("danh-sach-mon").innerHTML = `<p class="thong-bao-xem">Link này không đúng hoặc đề đã bị ẩn.
      Bạn hỏi lại MINHVI link của đề nhé.</p>`;
    return;
  }
  if (khoiPhucBaiDangLam([de.id])) return;
  trangThai.de = de;
  moManThongTin();
}

function moThuMucTuLink() {
  const goc = timThuMuc(cayDe().cay, MA_THU_MUC_TU_LINK);
  if (!goc) {
    $("ten-lop-hoc").textContent = CAU_HINH.TEN_LOP_HOC;
    $("danh-sach-mon").innerHTML = `<p class="thong-bao-xem">Link này không đúng hoặc thư mục đã bị xóa.
      Bạn hỏi lại MINHVI link nhé.</p>`;
    return;
  }
  veDanhSachDe(goc);
  if (!goc.tong) {
    $("danh-sach-mon").insertAdjacentHTML("beforeend", `<p class="thong-bao-xem">Thư mục này chưa có đề nào.</p>`);
    return;
  }
  khoiPhucBaiDangLam(tatCaDeTrong(goc).map((d) => d.id));
}

// Chờ js/tai-de.js nạp xong các file đề rồi mới vẽ
DE_DA_TAI.then(() => {
  if (MA_DE_TU_LINK) {
    $("ten-lop-hoc").textContent = CAU_HINH.TEN_LOP_HOC;
    moDeTuLink();
  } else if (MA_THU_MUC_TU_LINK) {
    veLichSuChonDe();
    moThuMucTuLink();
  } else {
    veDanhSachDe();
    veLichSuChonDe();
    khoiPhucBaiDangLam();
  }
});
