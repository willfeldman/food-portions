# Food Portions for the web

Use a native range input, the arrow keys, or the − and + buttons to change the amount. The illustration updates as you move. The component is a standalone ES module with no package dependencies.

## Quick start

Serve `web/food-portion.js`, `foods.json` and `images/` in their original layout over HTTP or HTTPS. Add this snippet to a page at the project root.

```html
<script type="module" src="./web/food-portion.js"></script>
<food-portion food="veggie-patty" value="1.5" min="0.125" max="4" step="0.125"></food-portion>
```

The illustration is a visual guide. A serving has no built-in weight, volume or nutritional value. Add any conversions in your own application.

## Configure the slider

| Attribute | Default | Purpose |
| --- | --- | --- |
| `food` | Required for artwork | An ID from the catalog, such as `white-rice` |
| `value` | 1 | Amount, clamped and rounded to a valid step by the native range |
| `min`, `max`, `step` | 0.125, 4, 0.125 | Nonnegative bounds and a positive increment |
| `unit`, `plural` | piece or serving, with an added s | Display labels. For example, `unit="berry" plural="berries"` |
| `mode` | Catalog mode | Set `mode="pieces"` to count individual items when a serving also includes a single-item PNG |
| `disabled` | Absent | Include to lock the controls |
| `catalog` | `../foods.json` relative to the module | Custom catalog URL relative to the page |

The catalog determines how the amount appears. **Pieces** show a cut edge with a faint remainder and use the single-item PNG when available. **Fill** keeps the vessel at a consistent size and blends neighboring quarter, half, three-quarter and full illustrations. Below a quarter, the first illustration fades toward zero. **Serving** scales a partial helping. After five visible portions, a badge shows any additional amount.

### Read and update the value

```js
import { readCatalog } from './web/food-portion.js'

const portion = document.querySelector('food-portion')
const { foods } = await readCatalog()
portion.food = 'white-rice'
portion.value = 1.5

portion.addEventListener('input', () => {
  console.log(foods.get(portion.food).name, portion.value)
})
```

Use `input` for live updates and `change` for committed adjustments. Both bubble from the element. Setting the numeric `value` or string `food` property from JavaScript is silent for these events. Listen directly on the element for `load` when the illustration is ready or `error` when loading fails.

`readCatalog(url?)` shares one catalog request among sliders. It resolves to an object with the catalog URL in `base` and a `foods` map keyed by ID. Each image path resolves relative to the catalog. When serving the catalog across origins, allow the page to fetch it with CORS.

### Style the component

```css
food-portion {
  --fp-ink: #282924;
  --fp-accent: #23684a;
  --fp-surface: #f3f1eb;
  --fp-height: clamp(150px, 30vw, 250px);
  --fp-size: 1.5rem;
  --fp-gap: 8px;
}
food-portion::part(value) { font-weight: 600; }
```

The component inherits the page font and respects reduced motion and forced colors. Available shadow parts are `stage`, `controls`, `decrease`, `value`, `increase` and `range`. The height variable sizes only the illustration.

## Test locally

From the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1`. Open [the browser checks](http://127.0.0.1:8000/web/tests.html) and then [the gallery](http://127.0.0.1:8000/). Tab to the slider and try the arrow keys, Home and End.
