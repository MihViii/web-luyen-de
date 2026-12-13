// Vẽ từng trang PDF ra ảnh (gấp 2,5 lần, giống trang "Tạo đề từ PDF") và đọc chữ bằng Vision của macOS.
// Cách dùng: ve-trang <file.pdf> <thư mục ra> [cuoi]
//   -> <thư mục ra>/page-N.png và <thư mục ra>/ocr.json (các dòng chữ kèm toạ độ)
//   thêm "cuoi" thì chỉ vẽ trang cuối (dùng cho file ĐA, trang cuối có bảng đáp án)
import PDFKit
import Vision
import AppKit
let pdfPath = CommandLine.arguments[1], out = CommandLine.arguments[2]
try? FileManager.default.createDirectory(atPath: out, withIntermediateDirectories: true)
let doc = PDFDocument(url: URL(fileURLWithPath: pdfPath))!
let scale: CGFloat = 2.5
var result: [[String: Any]] = []
let onlyLast = CommandLine.arguments.count > 3 // chỉ trang cuối
for i in (onlyLast ? [doc.pageCount - 1] : Array(0..<doc.pageCount)) {
  let page = doc.page(at: i)!
  let b = page.bounds(for: .mediaBox)
  let w = Int(b.width * scale), h = Int(b.height * scale)
  let cs = CGColorSpaceCreateDeviceRGB()
  let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0, space: cs, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
  ctx.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1))
  ctx.fill(CGRect(x: 0, y: 0, width: w, height: h))
  ctx.scaleBy(x: scale, y: scale)
  ctx.translateBy(x: -b.origin.x, y: -b.origin.y)
  page.draw(with: .mediaBox, to: ctx)
  let img = ctx.makeImage()!
  let rep = NSBitmapImageRep(cgImage: img)
  try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "\(out)/page-\(i).png"))
  let req = VNRecognizeTextRequest()
  req.recognitionLevel = .accurate
  req.recognitionLanguages = ["vi-VT", "en-US"]
  req.usesLanguageCorrection = false
  try! VNImageRequestHandler(cgImage: img).perform([req])
  var lines: [[String: Any]] = []
  for o in req.results ?? [] {
    guard let t = o.topCandidates(1).first else { continue }
    let r = o.boundingBox // normalized, origin bottom-left
    lines.append(["t": t.string, "x": r.minX * CGFloat(w), "y": (1 - r.maxY) * CGFloat(h), "w": r.width * CGFloat(w), "h": r.height * CGFloat(h)])
  }
  result.append(["page": i, "w": w, "h": h, "lines": lines])
}
let data = try! JSONSerialization.data(withJSONObject: result, options: [.prettyPrinted])
try! data.write(to: URL(fileURLWithPath: "\(out)/ocr.json"))
print("ok", doc.pageCount)
