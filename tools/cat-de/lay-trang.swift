// Giữ lại N trang đầu của PDF, bỏ các trang sau (trang bảng đáp án / lời giải nằm cuối file đề).
// Cách dùng: lay-trang <vào.pdf> <ra.pdf> <N>
import PDFKit
let src = CommandLine.arguments[1], dst = CommandLine.arguments[2], n = Int(CommandLine.arguments[3])!
let doc = PDFDocument(url: URL(fileURLWithPath: src))!
while doc.pageCount > n { doc.removePage(at: doc.pageCount - 1) }
doc.write(to: URL(fileURLWithPath: dst))
