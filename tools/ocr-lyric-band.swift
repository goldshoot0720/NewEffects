import Foundation
import Vision
import AVFoundation
import AppKit
import CoreGraphics

// カラオケPVの映像には歌詞が焼き込まれている。
// 映像的下端にある歌詞帯をフレームごとに OCR し、
// 「何秒のどの台詞」かを出力する（台詞の区切りと人声の入りの根拠になる）。
//
// 使い方：
//   swift tools/ocr-lyric-band.swift <video> <cropY> <cropH> <fps> [outTsv]
//
//   cropY / cropH : 1280x720 の元画像で歌詞帯の y 位置と高さ
//   fps           : サンプリングレート（5 あれば台詞の区切りに十分）
//
// 出力は TSV：time<TAB>text。OCR できなかったフレームは text が空。
import Foundation

let args = CommandLine.arguments
guard args.count >= 5 else {
  print("usage: ocr-lyric-band <video> <cropY> <cropH> <fps> [outTsv]")
  exit(1)
}
let videoURL = URL(fileURLWithPath: args[1])
guard let cropY = Int(args[2]), let cropH = Int(args[3]), let fps = Double(args[4]) else {
  print("引数が読めません"); exit(1)
}
let outURL = args.count >= 6 ? URL(fileURLWithPath: args[5]) : nil

let asset = AVAsset(url: videoURL)
let duration = CMTimeGetSeconds(asset.duration)
let generator = AVAssetImageGenerator(asset: asset)
generator.appliesPreferredTrackTransform = true
generator.requestedTimeToleranceBefore = .zero
generator.requestedTimeToleranceAfter = .zero

// OCR 用には言語固定の認識度高、リビジョンを油的证人にする。
let request = VNRecognizeTextRequest()
request.recognitionLevel = .accurate
request.recognitionLanguages = ["ja-JP", "en-US"]
request.usesLanguageCorrection = false

var lines: [String] = []
var t = 0.0
while t < duration {
  let time = CMTime(seconds: t, preferredTimescale: 600)
  var actual = CMTime.zero
  let cg: CGImage
  do {
    cg = try generator.copyCGImage(at: time, actualTime: &actual)
  } catch {
    t += 1.0 / fps
    continue
  }
  let ts = CMTimeGetSeconds(actual)
  let w = cg.width, h = cg.height
  guard let cropped = cg.cropping(to: CGRect(x: 0, y: cropY, width: w, height: cropH)) else {
    t += 1.0 / fps
    continue
  }
  let handler = VNImageRequestHandler(cgImage: cropped, options: [:])
  var text = ""
  do {
    try handler.perform([request])
    let best = (request.results ?? []).first
    if let candidate = best?.topCandidates(1).first {
      text = candidate.string
        .replacingOccurrences(of: "\n", with: "")
        .replacingOccurrences(of: "\t", with: " ")
        .trimmingCharacters(in: .whitespaces)
    }
  } catch {
    text = ""
  }
  lines.append(String(format: "%.3f\t%@", ts, text))
  t += 1.0 / fps
}

let body = lines.joined(separator: "\n") + "\n"
if let outURL {
  try body.write(to: outURL, atomically: true, encoding: .utf8)
  print("→ \(outURL.path)（\(lines.count) フレーム）")
} else {
  print(body, terminator: "")
}
