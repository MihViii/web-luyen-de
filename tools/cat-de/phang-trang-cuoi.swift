// Thay trang cuối của PDF bằng ảnh chụp của chính nó: trang nhìn y như cũ nhưng mất lớp chữ ẩn
// (một số file đề giấu bảng đáp án trong lớp chữ ẩn ở trang cuối, Ctrl+F là thấy).
// Cách dùng: phang-trang-cuoi <vào.pdf> <ra.pdf>
import PDFKit
import AppKit
let src = CommandLine.arguments[1], dst = CommandLine.arguments[2]
let doc = PDFDocument(url: URL(fileURLWithPath: src))!
let i = doc.pageCount - 1
let page = doc.page(at: i)!
let b = page.bounds(for: .mediaBox); let s: CGFloat = 3
let w = Int(b.width*s), h = Int(b.height*s)
let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
ctx.setFillColor(.white); ctx.fill(CGRect(x:0,y:0,width:w,height:h)); ctx.scaleBy(x:s,y:s); ctx.translateBy(x: -b.origin.x, y: -b.origin.y)
page.draw(with: .mediaBox, to: ctx)
let rep = NSBitmapImageRep(cgImage: ctx.makeImage()!)
let jpg = rep.representation(using: .jpeg, properties: [.compressionFactor: 0.85])!
let img = NSImage(data: jpg)!
img.size = NSSize(width: b.width, height: b.height)
let moi = PDFPage(image: img)!
doc.removePage(at: i); doc.insert(moi, at: i)
doc.write(to: URL(fileURLWithPath: dst))
