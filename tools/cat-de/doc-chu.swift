// In lớp chữ của từng trang PDF (để dò bảng đáp án giấu trong lớp chữ ẩn).
// Cách dùng: doc-chu <file.pdf>
import PDFKit
let doc = PDFDocument(url: URL(fileURLWithPath: CommandLine.arguments[1]))!
for i in 0..<doc.pageCount {
  print("=== trang \(i)")
  print(doc.page(at: i)?.string ?? "")
}
