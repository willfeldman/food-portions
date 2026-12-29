import SwiftUI
import XCTest
@testable import FoodPortions

final class FoodPortionsTests: XCTestCase {
    func testCatalogResources() async throws {
        try await MainActor.run {
            let catalog = FoodCatalog.bundled
            XCTAssertFalse(catalog.foods.isEmpty)
            for item in catalog.foods {
                XCTAssertEqual(catalog[item.id]?.image, item.image)
                if item.mode == .fill {
                    let levels = try XCTUnwrap(item.levels, item.id)
                    XCTAssertEqual(levels.count, 4, item.id)
                    XCTAssertEqual(levels.last, item.image, item.id)
                }
                let paths = [item.image] + (item.levels ?? []) + [item.single].compactMap { $0 }
                for path in Set(paths) {
                    XCTAssertNotNil(BundledImages.load(path), path)
                }
            }
        }
    }

    func testInvalidCatalog() {
        let entry = #"{"id":"berry","name":"Berry","image":"b","category":"Fruit","mode":"pieces"}"#
        let duplicate = #"{"version":1,"foods":[\#(entry),\#(entry)]}"#
        XCTAssertThrowsError(try FoodCatalog(data: Data(duplicate.utf8)))
        XCTAssertThrowsError(try FoodCatalog(data: Data(#"{"version":2,"foods":[]}"#.utf8)))
    }

    func testQuantities() {
        for amount: Double in [-1, 0, .infinity, .nan] {
            XCTAssertTrue(PortionPlan(amount).fractions.isEmpty)
        }
        XCTAssertEqual(PortionPlan(2.125).fractions, [1, 1, 0.125])
        XCTAssertEqual(PortionPlan(4.875).fractions, [1, 1, 1, 1, 0.875])
        XCTAssertEqual(PortionPlan(5.25).overflow, 0.25)
        XCTAssertEqual(PortionPlan(.greatestFiniteMagnitude).fractions.count, 5)
    }

    func testFractions() {
        let fruit = FoodItem(id: "berries", name: "Berries", image: "bunch", mode: .serving, single: "berry")
        XCTAssertEqual(PortionStyle(food: fruit, fraction: 0.25), .mound("bunch", scale: 0.5))
        XCTAssertEqual(PortionStyle(food: fruit.asPieces(), fraction: 0.25), .slice("berry", fraction: 0.25))
        let dish = FoodItem(id: "salad", name: "Salad", image: "bowl", mode: .serving)
        XCTAssertEqual(PortionStyle(food: dish, fraction: 0.25), .mound("bowl", scale: 0.5))
        let cup = FoodItem(id: "coffee", name: "Coffee", image: "4", mode: .fill, levels: ["1", "2", "3", "4"])
        XCTAssertEqual(PortionStyle(food: cup, fraction: 0.125), .fill("1", next: "2", blend: 0))
        XCTAssertEqual(PortionStyle(food: cup, fraction: 0.625), .fill("2", next: "3", blend: 0.5))
        XCTAssertEqual(PortionStyle(food: cup, fraction: 1), .fill("4", next: nil, blend: 0))
    }

    func testRenderedPortionsChange() async throws {
        try await MainActor.run {
            for mode: FoodItem.Mode in [.pieces, .serving, .fill] {
                let food = try XCTUnwrap(FoodCatalog.bundled.foods.first { $0.mode == mode })
                let snapshots = try [0.5, 1, 1.5].map { amount in
                    let content = PortionIllustration(food: food, amount: amount)
                        .frame(width: 320, height: 160)
                    let image = try XCTUnwrap(ImageRenderer(content: content).cgImage)
                    return try XCTUnwrap(image.dataProvider?.data) as Data
                }
                XCTAssertEqual(Set(snapshots).count, 3, food.id)
            }
        }
    }

    func testCustomLookup() async {
        await MainActor.run {
            var requested = Set<String>()
            let food = FoodItem(id: "pea", name: "Pea", image: "pile", mode: .pieces, single: "single")
            let slider = PortionSlider(food: food, value: .constant(1.5)) { key in
                requested.insert(key)
                return Image(systemName: "circle.fill")
            }
            let renderer = ImageRenderer(content: slider.frame(width: 320))
            XCTAssertNotNil(renderer.cgImage)
            XCTAssertEqual(requested, ["single"])
        }
    }
}
