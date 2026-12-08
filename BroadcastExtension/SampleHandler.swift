import CoreImage
import CoreMedia
import CoreVideo
import ImageIO
import ReplayKit
import UniformTypeIdentifiers

final class SampleHandler: RPBroadcastSampleHandler {
    private let ciContext = CIContext(options: [.cacheIntermediates: false])
    private let workQueue = DispatchQueue(label: "com.nexusvrscreen.broadcast.state", qos: .utility)
    private var frameCount: UInt64 = 0
    private var lastPTS: CMTime?
    private var lastThumbnailTime: TimeInterval = 0
    private var lastStatusWriteTime: TimeInterval = 0
    private var lastWidth = 0
    private var lastHeight = 0
    private var lastIntervalMS = 0.0
    private var lastProcessingMS = 0.0
    private var paused = false

    override func broadcastStarted(withSetupInfo setupInfo: [String: NSObject]?) {
        frameCount = 0
        lastPTS = nil
        lastStatusWriteTime = 0
        paused = false
        publish(isBroadcasting: true)
    }

    override func broadcastPaused() {
        paused = true
        publish(isBroadcasting: true)
    }

    override func broadcastResumed() {
        paused = false
        publish(isBroadcasting: true)
    }

    override func broadcastFinished() {
        publish(isBroadcasting: false)
    }

    override func processSampleBuffer(_ sampleBuffer: CMSampleBuffer, with sampleBufferType: RPSampleBufferType) {
        guard sampleBufferType == .video, !paused,
              let pixelBuffer = CMSampleBufferGetImageBuffer(sampleBuffer) else { return }

        let start = DispatchTime.now().uptimeNanoseconds
        frameCount &+= 1
        lastWidth = CVPixelBufferGetWidth(pixelBuffer)
        lastHeight = CVPixelBufferGetHeight(pixelBuffer)
        let pts = CMSampleBufferGetPresentationTimeStamp(sampleBuffer)
        if let previous = lastPTS, pts.isValid, previous.isValid {
            let delta = CMTimeGetSeconds(CMTimeSubtract(pts, previous))
            if delta.isFinite, delta > 0 { lastIntervalMS = delta * 1_000 }
        }
        if pts.isValid { lastPTS = pts }

        // A low-rate JPEG is a diagnostic preview only. This is not a live video bridge.
        // Keep work bounded because Broadcast Upload Extensions have tight resource limits.
        let now = ProcessInfo.processInfo.systemUptime
        if now - lastThumbnailTime >= 2.0 {
            lastThumbnailTime = now
            writeThumbnail(pixelBuffer)
        }
        lastProcessingMS = Double(DispatchTime.now().uptimeNanoseconds - start) / 1_000_000
        if now - lastStatusWriteTime >= 0.5 {
            lastStatusWriteTime = now
            publish(isBroadcasting: true)
        }
    }

    private func writeThumbnail(_ pixelBuffer: CVPixelBuffer) {
        guard let root = SharedBroadcastState.containerURL() else { return }
        let image = CIImage(cvPixelBuffer: pixelBuffer)
        guard let cgImage = ciContext.createCGImage(image, from: image.extent) else { return }
        let url = root.appendingPathComponent(SharedBroadcastState.thumbnailFile) as CFURL
        guard let destination = CGImageDestinationCreateWithURL(url, UTType.jpeg.identifier as CFString, 1, nil) else { return }
        CGImageDestinationAddImage(destination, cgImage, [kCGImageDestinationLossyCompressionQuality: 0.55] as CFDictionary)
        CGImageDestinationFinalize(destination)
    }

    private func publish(isBroadcasting: Bool) {
        let snapshot = SharedBroadcastState.Snapshot(
            isBroadcasting: isBroadcasting,
            videoFrames: frameCount,
            lastFrameWidth: lastWidth,
            lastFrameHeight: lastHeight,
            lastFrameIntervalMS: lastIntervalMS,
            lastProcessingMS: lastProcessingMS,
            updatedAt: .now,
            error: nil
        )
        workQueue.async { SharedBroadcastState.write(snapshot) }
    }
}
