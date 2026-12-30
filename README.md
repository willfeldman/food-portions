# Food Portions

**1,750 foods and drinks. 3,629 transparent PNGs.** Pick a food and drag the slider to see what half, one, or several portions look like.

[Try the interactive gallery](https://willfeldman.github.io/food-portions/) · [Try the fill levels](https://willfeldman.github.io/food-portions/?mode=fill#orange-juice) · [Browse 64 cocktails](https://willfeldman.github.io/food-portions/?category=Cocktails#espresso-martini) · [Browse the PNGs](images/) · [Download everything](https://github.com/willfeldman/food-portions/archive/refs/heads/main.zip)

<p>
  <img src="images/dragon-fruit.png" height="74" alt="Dragon fruit">
  <img src="images/white-rice.png" height="74" alt="White rice">
  <img src="images/avocado-toast.png" height="74" alt="Avocado toast">
  <img src="images/espresso-martini.png" height="74" alt="Espresso martini">
  <img src="images/california-roll.png" height="74" alt="California roll">
  <img src="images/croissant.png" height="74" alt="Croissant">
  <img src="images/strawberry.png" height="74" alt="Strawberry">
</p>

## Just the images

Search by name or filter by category in the gallery, then select **Download PNG**. Check **Fill levels** to find foods with separate **¼**, **½**, **¾** and **Full** downloads. You can also copy files directly from [images](images/). Each entry in [foods.json](foods.json) has a stable ID, display name, category, image path and drawing mode. The files work independently of the sliders.

## On a website

Copy `web/food-portion.js`, `foods.json` and `images/` into your project, preserving the folder layout. Serve them over HTTP or HTTPS. No framework or build step is required.

```html
<script type="module" src="./web/food-portion.js"></script>
<food-portion food="white-rice" value="1.5" min="0.125" max="4" step="0.125"></food-portion>
```

Change `food` to any catalog ID, like `avocado` or `margarita`. Read the element’s `value` on `input` for live changes or `change` for the committed amount. See [web options and examples](web/README.md) for styling, units and custom catalogs.

## In a SwiftUI app

Add `https://github.com/willfeldman/food-portions.git` as a Swift package dependency and select the **FoodPortions** product. The package includes the full offline catalog. It supports iOS 16+ and macOS 13+.

```swift
import FoodPortions
import SwiftUI

struct ServingPicker: View {
    @State private var amount = 1.0

    var body: some View {
        if let food = FoodCatalog.bundled["espresso-martini"] {
            PortionSlider(food: food, value: $amount)
        }
    }
}
```

Use `PortionIllustration(food: food, amount: amount).frame(height: 160)` if you have your own controls. For foods with an individual image, `food.asPieces()` switches from a group to a single item.

## How portions work

<table>
  <thead><tr><th>¼</th><th>½</th><th>¾</th><th>Full</th></tr></thead>
  <tbody>
    <tr><td><img src="images/pasta-salad-1.png" alt="Pasta salad at 25%" height="76"></td><td><img src="images/pasta-salad-2.png" alt="Pasta salad at 50%" height="76"></td><td><img src="images/pasta-salad-3.png" alt="Pasta salad at 75%" height="76"></td><td><img src="images/pasta-salad.png" alt="Pasta salad at 100%" height="76"></td></tr>
    <tr><td><img src="images/orange-juice-1.png" alt="Orange juice at 25%" height="76"></td><td><img src="images/orange-juice-2.png" alt="Orange juice at 50%" height="76"></td><td><img src="images/orange-juice-3.png" alt="Orange juice at 75%" height="76"></td><td><img src="images/orange-juice.png" alt="Orange juice at 100%" height="76"></td></tr>
    <tr><td><img src="images/espresso-martini-1.png" alt="Espresso martini at 25%" height="76"></td><td><img src="images/espresso-martini-2.png" alt="Espresso martini at 50%" height="76"></td><td><img src="images/espresso-martini-3.png" alt="Espresso martini at 75%" height="76"></td><td><img src="images/espresso-martini.png" alt="Espresso martini at 100%" height="76"></td></tr>
  </tbody>
</table>

| Mode | What the slider shows | Example |
| --- | --- | --- |
| `pieces` | Whole items and a fraction of the next one | Croissant |
| `serving` | A smaller or larger serving, repeated above one | Roast beef |
| `fill` | Four fill levels blended as you drag | White rice |

[Browse 621 foods and drinks with fill levels](https://willfeldman.github.io/food-portions/?mode=fill#strawberry-overnight-oats). The slider blends adjacent images between quarter servings and fades below ¼. Sixteen foods also include an individual piece. The images illustrate changes in quantity. A portion has no built-in weight or nutritional value.

## Run locally

From the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1`. Open [the demo](http://127.0.0.1:8000/) or [the browser checks](http://127.0.0.1:8000/web/tests.html). Run `swift test` on macOS for the native package.

## Reuse

The AI-generated [artwork and catalog](ASSETS.md) are released under CC0 1.0. You can reuse them in personal and commercial projects without attribution. Code and documentation use the [MIT license](LICENSE).
