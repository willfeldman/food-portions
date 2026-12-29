import SwiftUI

/// A native slider with a live illustration. Use PortionIllustration on its own
/// to connect the same artwork to a different input control.
@MainActor
public struct PortionSlider: View {
    private let food: FoodItem
    @Binding private var value: Double
    private let range: ClosedRange<Double>
    private let step: Double
    private let image: PortionImageLookup?

    public init(food: FoodItem, value: Binding<Double>, range: ClosedRange<Double> = 0.125...4,
                step: Double = 0.125, image: PortionImageLookup? = nil) {
        precondition(range.lowerBound >= 0 && range.upperBound.isFinite)
        precondition(step > 0 && step <= range.upperBound - range.lowerBound)
        self.food = food
        _value = value
        self.range = range
        self.step = step
        self.image = image
    }

    private var amount: Double {
        value.isFinite ? min(range.upperBound, max(range.lowerBound, value)) : range.lowerBound
    }

    public var body: some View {
        VStack(spacing: 12) {
            PortionIllustration(food: food, amount: amount, image: image)
                .frame(height: 160)
                .accessibilityHidden(true)
            HStack {
                Text(verbatim: food.name)
                Spacer()
                Text("× \(amount.formatted())")
                    .monospacedDigit().fixedSize()
            }
            .font(.headline)
            .accessibilityHidden(true)
            Slider(value: Binding(get: { amount }, set: { value = $0 }), in: range, step: step) {
                Text(verbatim: food.name)
            }
            .labelsHidden()
            .accessibilityLabel(Text(verbatim: food.name))
            .accessibilityValue(Text(amount, format: .number))
        }
    }
}
