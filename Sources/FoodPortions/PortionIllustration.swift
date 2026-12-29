import SwiftUI
#if canImport(UIKit)
import UIKit
private typealias NativeImage = UIImage
#else
import AppKit
private typealias NativeImage = NSImage
#endif

/// Return a ready-to-display image for a catalog path, or nil if unavailable.
/// SwiftUI may call this repeatedly during a drag, so cache any expensive work.
public typealias PortionImageLookup = @MainActor (String) -> Image?

@MainActor
enum BundledImages {
    private static let cache: NSCache<NSString, NativeImage> = {
        let cache = NSCache<NSString, NativeImage>()
        cache.countLimit = 24
        return cache
    }()

    static func load(_ path: String) -> Image? {
        let key = path as NSString
        let image: NativeImage
        if let cached = cache.object(forKey: key) {
            image = cached
        } else {
            guard path.hasPrefix("images/"), !path.dropFirst(7).contains("/"), path.hasSuffix(".png"),
                  let file = Bundle.module.path(forResource: path, ofType: nil),
                  let loaded = NativeImage(contentsOfFile: file) else { return nil }
            cache.setObject(loaded, forKey: key)
            image = loaded
        }
        #if canImport(UIKit)
        return Image(uiImage: image)
        #else
        return Image(nsImage: image)
        #endif
    }
}

struct PortionPlan {
    static let limit = 5
    let fractions: [Double]
    let overflow: Double

    init(_ amount: Double) {
        let quantity = amount.isFinite ? max(0, amount) : 0
        let shown = min(quantity, Double(Self.limit))
        fractions = (0..<Int(ceil(shown))).map { min(1, shown - Double($0)) }
        overflow = quantity - shown
    }
}

enum PortionStyle: Equatable {
    case slice(String, fraction: Double)
    case mound(String, scale: Double)
    case fill(String, next: String?, blend: Double)

    init(food: FoodItem, fraction: Double) {
        switch food.mode {
        case .pieces:
            self = .slice(food.single ?? food.image, fraction: fraction)
        case .fill where food.levels?.isEmpty == false:
            let levels = food.levels ?? []
            let position = fraction * Double(levels.count)
            let base = max(1, Int(position))
            let next = base < levels.count ? levels[base] : nil
            self = .fill(levels[base - 1], next: next, blend: max(0, position - Double(base)))
        default:
            // Keep projected area proportional to the fraction of a serving.
            self = .mound(food.image, scale: sqrt(fraction))
        }
    }
}

/// Display the portion in the space provided by its parent.
/// One unit is a single piece, one serving or a full vessel depending on the food.
@MainActor
public struct PortionIllustration: View {
    private let food: FoodItem
    private let amount: Double
    private let image: PortionImageLookup
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    public init(food: FoodItem, amount: Double, image: PortionImageLookup? = nil) {
        self.food = food
        self.amount = amount
        self.image = image ?? BundledImages.load
    }

    public var body: some View {
        let plan = PortionPlan(amount)
        GeometryReader { geometry in
            let size = geometry.size
            let width = min(size.height * 1.35, size.width / max(1, CGFloat(plan.fractions.count)))
            HStack(spacing: 0) {
                ForEach(plan.fractions.indices, id: \.self) { index in
                    PortionUnit(food: food, fraction: plan.fractions[index], image: image)
                        .frame(width: width, height: size.height)
                }
            }
            .frame(width: size.width, height: size.height)
            .overlay(alignment: .bottomTrailing) {
                if plan.overflow > 0 {
                    Text("+\(plan.overflow.formatted())")
                        .font(.caption.bold()).monospacedDigit()
                        .padding(.horizontal, 8).padding(.vertical, 4)
                        .background(.regularMaterial, in: Capsule())
                }
            }
        }
        .animation(reduceMotion ? nil : .easeOut(duration: 0.14), value: plan.fractions)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: food.name))
        .accessibilityValue(Text(max(0, amount.isFinite ? amount : 0), format: .number))
        .allowsHitTesting(false)
    }
}

// Animate the amount, so a drag through a level boundary changes both images
// together. An independent opacity animation would retain the previous level.
private struct PortionUnit: View, Animatable {
    let food: FoodItem
    var fraction: Double
    let image: PortionImageLookup

    nonisolated var animatableData: Double {
        get { fraction }
        set { fraction = newValue }
    }

    var body: some View {
        switch PortionStyle(food: food, fraction: fraction) {
        case let .slice(path, fraction):
            artwork(path).mask {
                GeometryReader { frame in
                    Rectangle().opacity(0.12)
                    Rectangle().frame(width: frame.size.width * fraction)
                }
            }
        case let .mound(path, scale):
            artwork(path).scaleEffect(scale)
        case let .fill(path, next, blend):
            ZStack {
                artwork(path).opacity(1 - blend)
                if let next, blend > 0 {
                    artwork(next).opacity(blend).blendMode(.plusLighter)
                }
            }
            // Add the weighted pixels within one vessel, including its alpha.
            // Keep the vessel size fixed even below the smallest illustration.
            .compositingGroup()
            .opacity(min(1, sqrt(fraction * Double(food.levels?.count ?? 1))))
            .transaction { $0.animation = nil }
        }
    }

    private func artwork(_ path: String) -> some View {
        (image(path) ?? Image(systemName: "fork.knife")).resizable().scaledToFit()
    }
}
