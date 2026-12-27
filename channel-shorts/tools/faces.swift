// Face boxes for comment_place.py (macOS Vision). Usage: faces IMG... -> one line per image:
// "<name> top,bottom@left,right ..." as fractions of the image, y measured from the top.
// Built on demand by comment_place.py into tools/.bin/faces (swiftc -O faces.swift -o .bin/faces).
import Vision
import AppKit

for p in CommandLine.arguments.dropFirst() {
    guard let im = NSImage(contentsOfFile: p),
          let cg = im.cgImage(forProposedRect: nil, context: nil, hints: nil) else { print((p as NSString).lastPathComponent); continue }
    let req = VNDetectFaceRectanglesRequest()
    try? VNImageRequestHandler(cgImage: cg, options: [:]).perform([req])
    let boxes = (req.results ?? []).map { r -> String in
        let b = r.boundingBox
        return String(format: "%.3f,%.3f@%.3f,%.3f", 1 - b.maxY, 1 - b.minY, b.minX, b.maxX)
    }
    print(([(p as NSString).lastPathComponent] + boxes).joined(separator: " "))
}
