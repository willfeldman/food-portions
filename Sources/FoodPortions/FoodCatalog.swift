import Foundation

/// One entry in foods.json. Paths are relative to the root of the collection.
public struct FoodItem: Identifiable, Decodable, Sendable {
    public enum Mode: String, Decodable, Sendable {
        case pieces, serving, fill
    }

    public let id: String
    public let name: String
    public let category: String
    public let image: String
    public let mode: Mode
    public let levels: [String]?
    public let single: String?

    /// Custom entries can use arbitrary image keys when paired with an image lookup.
    public init(id: String, name: String, category: String = "", image: String,
                mode: Mode, levels: [String]? = nil, single: String? = nil) {
        self.id = id
        self.name = name
        self.category = category
        self.image = image
        self.mode = mode
        self.levels = levels
        self.single = single
    }

    /// Count individual items instead of grouped servings. A single-item image
    /// takes precedence over the standard artwork when available.
    public func asPieces() -> FoodItem {
        FoodItem(id: id, name: name, category: category, image: image, mode: .pieces, single: single)
    }
}

public struct FoodCatalog: Sendable {
    public let foods: [FoodItem]
    private let index: [String: FoodItem]

    public subscript(id: String) -> FoodItem? { index[id] }

    /// Loaded once. An unavailable catalog leaves the collection empty.
    public static let bundled: FoodCatalog = {
        guard let url = Bundle.module.url(forResource: "foods", withExtension: "json"),
              let catalog = try? FoodCatalog(data: Data(contentsOf: url)) else {
            return FoodCatalog(foods: [])
        }
        return catalog
    }()

    /// Load a compatible collection from JSON.
    public init(data: Data) throws {
        struct Manifest: Decodable {
            let version: Int
            let foods: [FoodItem]
        }
        let manifest = try JSONDecoder().decode(Manifest.self, from: data)
        guard manifest.version == 1 else {
            throw DecodingError.dataCorrupted(.init(codingPath: [], debugDescription: "Unsupported catalog version"))
        }
        guard Set(manifest.foods.map(\.id)).count == manifest.foods.count else {
            throw DecodingError.dataCorrupted(.init(codingPath: [], debugDescription: "Duplicate food IDs"))
        }
        self.init(foods: manifest.foods)
    }

    private init(foods: [FoodItem]) {
        self.foods = foods
        index = Dictionary(uniqueKeysWithValues: foods.map { ($0.id, $0) })
    }
}
