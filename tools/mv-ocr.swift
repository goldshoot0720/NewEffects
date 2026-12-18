import Foundation
import Vision
import AppKit

// 對資料夾內每一張影格跑 Vision 文字辨識，輸出每格辨識到的文字與框位置。
// 用法：swift mv-ocr.swift <影格資料夾> <輸出檔>
// 輸出格式：每行一個 JSON {"file":"...","texts":[{"text":"...","x":..,"y":..,"w":..,"h":..}]}

let args = CommandLine.arguments
guard args.count >= 3 else { print("usage: mv-ocr <dir> <out.jsonl>"); exit(1) }
let dir = URL(fileURLWithPath: args[1])
let outPath = args[2]

let fm = FileManager.default
let files = try fm.contentsOfDirectory(at: dir, includingPropertiesForKeys: nil)
    .filter { ["jpg", "jpeg", "png"].contains($0.pathExtension.lowercased()) }
    .sorted { $0.lastPathComponent < $1.lastPathComponent }

var out = ""
out.reserveCapacity(files.count * 400)

for file in files {
    guard let img = NSImage(contentsOf: file),
          let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else { continue }
    let handler = VNImageRequestHandler(cgImage: cg, options: [:])
    let req = VNRecognizeTextRequest()
    req.recognitionLevel = .accurate
    req.recognitionLanguages = ["ja-JP", "en-US"]
    req.usesLanguageCorrection = false
    do { try handler.perform([req]) } catch { continue }

    var items: [[String: Any]] = []
    for obs in (req.results ?? []) {
        guard let top = obs.topCandidates(1).first else { continue }
        let b = obs.boundingBox
        items.append([
            "text": top.string,
            "c": top.confidence,
            "x": b.origin.x, "y": b.origin.y, "w": b.width, "h": b.height,
        ])
    }
    var parts: [String] = []
    for it in items {
        let t = (it["text"] as! String).replacingOccurrences(of: "\"", with: "\\\"")
        parts.append("{\"text\":\"\(t)\",\"c\":\(it["c"]!),\(it["x"]!),\(it["y"]!),\(it["w"]!),\(it["h"]!)}")
    }
    out += "{\"file\":\"\(file.lastPathComponent)\",\"texts\":[\(parts.joined(separator: ","))]}\n"
    if out.utf8.count > 1_000_000 {
        try? out.write(toFile: outPath, atomically: true, encoding: .utf8)
        out = ""
    }
}
try? out.write(toFile: outPath, atomically: true, encoding: .utf8)
print("done \(files.count) frames -> \(outPath)")
