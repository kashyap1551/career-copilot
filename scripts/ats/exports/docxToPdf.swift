import Foundation
import AppKit
import CoreText
let args = CommandLine.arguments
let input = URL(fileURLWithPath: args[1]), output = URL(fileURLWithPath: args[2])
let kind: NSAttributedString.DocumentType = args[1].hasSuffix(".docx") ? .officeOpenXML : .html
let data = try Data(contentsOf: input)
let s = try NSAttributedString(data: data, options: [.documentType: kind], documentAttributes: nil)
let box = CGRect(x: 0, y: 0, width: 595, height: 842)
var mb = box
guard let ctx = CGContext(output as CFURL, mediaBox: &mb, [kCGPDFContextCreator: "Mac Quartz test" as CFString] as CFDictionary) else { exit(1) }
let setter = CTFramesetterCreateWithAttributedString(s)
var start = 0
let inner = CGRect(x: 56, y: 56, width: 483, height: 730)
while start < s.length {
  ctx.beginPDFPage(nil)
  let path = CGPath(rect: inner, transform: nil)
  let frame = CTFramesetterCreateFrame(setter, CFRange(location: start, length: 0), path, nil)
  CTFrameDraw(frame, ctx)
  let r = CTFrameGetVisibleStringRange(frame)
  ctx.endPDFPage()
  if r.length == 0 { break }
  start += r.length
}
ctx.closePDF()
