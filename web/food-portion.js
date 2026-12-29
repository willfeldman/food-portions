const defaultCatalog = new URL('../foods.json', import.meta.url)
const catalogs = new Map()
const maxVisible = 5

export function readCatalog(url = defaultCatalog.href) {
  url = new URL(url, document.baseURI).href
  if (!catalogs.has(url)) {
    const request = fetch(url).then(async response => {
      if (!response.ok) throw new Error('Could not load food catalog')
      const { version, foods } = await response.json()
      if (version !== 1 || !Array.isArray(foods)) throw new Error('Unsupported food catalog')
      return { base: response.url, foods: new Map(foods.map(food => [food.id, food])) }
    })
    catalogs.set(url, request)
    request.catch(() => catalogs.delete(url))
  }
  return catalogs.get(url)
}

async function loadArt(food, base) {
  const main = food.mode === 'pieces' && food.single ? food.single : food.image
  const paths = food.mode === 'fill' ? food.levels : [main]
  if (!paths?.length || paths.some(path => !path)) throw new Error('Missing illustration')
  return Promise.all(paths.map(async path => {
    const image = new Image()
    image.alt = ''
    image.src = new URL(path, base)
    await image.decode()
    return image
  }))
}

const template = document.createElement('template')
template.innerHTML = `
  <style>
    :host {
      display: block;
      color: var(--fp-ink, #312f29);
      font-family: inherit;
      font-variant-numeric: tabular-nums;
    }
    [hidden], :host([hidden]) { display: none; }
    .layout {
      --accent: var(--fp-accent, #28755e);
      --surface: var(--fp-surface, color-mix(in srgb, currentColor 7%, transparent));
      display: grid;
      gap: var(--fp-gap, 8px);
    }
    .stage {
      display: grid;
      place-items: center;
      position: relative;
      height: var(--fp-height, clamp(160px, 40vw, 260px));
      user-select: none;
    }
    .art {
      position: absolute;
      inset: 0;
      container-type: size;
      pointer-events: none;
      direction: ltr;
    }
    .sample {
      position: absolute;
      top: 50%;
      --width: min(calc(100% / var(--span)), calc(100cqh * var(--ratio)));
      width: var(--width);
      left: calc(50% + var(--x) * var(--width));
      aspect-ratio: var(--ratio);
      filter: drop-shadow(0 4px 5px rgb(40 32 18 / 12%));
      transition: transform 145ms ease-out, width 145ms ease-out, left 145ms ease-out, opacity 100ms, --fp-fill-level 110ms ease-out;
    }
    img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: contain;
      transition: clip-path 110ms ease-out;
    }
    /* Add weights inside each vessel, including the alpha of the glass. */
    .fill { isolation: isolate; }
    .fill img {
      /* Only neighboring frames contribute, even when a drag reverses. */
      --offset: calc(var(--fp-fill-level) - var(--frame));
      opacity: max(0, 1 - max(var(--offset), -1 * var(--offset)));
      mix-blend-mode: plus-lighter;
    }
    .extra {
      position: absolute;
      inset-inline-end: 0;
      bottom: 0;
      padding: 5px 10px;
      border-radius: 99px;
      font-weight: 600;
      background: Canvas;
      color: CanvasText;
    }
    .notice { text-align: center; }
    .controls {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      gap: 8px;
      align-items: center;
    }
    button {
      width: 44px;
      height: 44px;
      display: grid;
      place-items: center;
      background: var(--surface);
      color: inherit;
      padding: 0;
      border-radius: 50%;
      border: 0;
      cursor: pointer;
      touch-action: manipulation;
      transition: transform 100ms ease-out;
    }
    button:enabled:active { transform: scale(.94); }
    button:disabled { opacity: .4; cursor: default; }
    .retry {
      width: auto;
      margin: 6px auto 0;
      border-radius: 50px;
      padding: 0 16px;
      font: inherit;
    }
    output {
      font-size: var(--fp-size, 1.5rem);
      font-weight: 650;
      text-align: center;
      overflow-wrap: anywhere;
      line-height: 1.2;
    }
    input {
      width: 100%;
      min-width: 0;
      height: 44px;
      margin: 0;
      padding: 0;
      accent-color: var(--accent);
      cursor: pointer;
    }
    input:disabled { opacity: .45; cursor: default; }
    @media (forced-colors: none) {
      input {
        --toward: right;
        --track: linear-gradient(to var(--toward), var(--accent) var(--progress), color-mix(in srgb, currentColor 16%, transparent) var(--progress));
        appearance: none;
        color: inherit;
        background: transparent;
      }
      input:dir(rtl) { --toward: left; }
      input::-webkit-slider-runnable-track { height: 6px; border-radius: 6px; background: var(--track); }
      input::-moz-range-track { height: 6px; border-radius: 6px; background: var(--track); }
      input::-webkit-slider-thumb {
        appearance: none;
        width: 22px;
        height: 22px;
        margin-top: -8px;
        border-radius: 50%;
        background: var(--accent);
      }
      input::-moz-range-thumb {
        width: 22px;
        height: 22px;
        border: 0;
        border-radius: 50%;
        background: var(--accent);
      }
    }
    :focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
    @media (forced-colors: active) { button { border: 1px solid ButtonText; } }
    @media (prefers-reduced-motion: reduce) {
      .sample, img, button { transition: none; }
      button:enabled:active { transform: none; }
    }
  </style>
  <div class="layout">
    <div class="stage" part="stage">
      <div class="art" aria-hidden="true"></div>
      <span class="extra" hidden aria-hidden="true"></span>
      <div class="notice" hidden>
        <span role="status">Illustration unavailable</span>
        <button type="button" class="retry">Try again</button>
      </div>
    </div>
    <div class="controls" part="controls">
      <button type="button" part="decrease" aria-label="Decrease portion">
        <svg width="22" height="22" aria-hidden="true"><path d="M3 11h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
      </button>
      <output for="amount" part="value"></output>
      <button type="button" part="increase" aria-label="Increase portion">
        <svg width="22" height="22" aria-hidden="true"><path d="M3 11h16M11 3v16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
      </button>
    </div>
    <input id="amount" type="range" part="range" aria-label="Portion">
  </div>
`

const eighths = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞']
function displayAmount(value) {
  if (!Number.isInteger(value * 8)) return String(value)
  const whole = Math.floor(value)
  const fraction = eighths[value * 8 % 8]
  return fraction ? (whole ? whole + ' ' : '') + fraction : String(whole)
}

export class FoodPortion extends HTMLElement {
  static observedAttributes = ['catalog', 'food', 'mode', 'min', 'max', 'step', 'value', 'disabled', 'unit', 'plural']

  #range
  #decrease
  #increase
  #output
  #art
  #extra
  #notice
  #food
  #request = 0

  constructor() {
    super()
    const root = this.attachShadow({ mode: 'open' })
    root.append(template.content.cloneNode(true))
    this.#range = root.querySelector('input')
    this.#decrease = root.querySelector('[part="decrease"]')
    this.#increase = root.querySelector('[part="increase"]')
    this.#output = root.querySelector('output')
    this.#art = root.querySelector('.art')
    this.#extra = root.querySelector('.extra')
    this.#notice = root.querySelector('.notice')
    root.querySelector('.retry').onclick = () => this.#load()
    this.#decrease.onclick = () => this.#shift(-1)
    this.#increase.onclick = () => this.#shift(1)
    for (const type of ['input', 'change']) {
      this.#range.addEventListener(type, event => {
        event.stopPropagation()
        this.#output.setAttribute('aria-live', 'off')
        this.value = this.#range.valueAsNumber
        this.#emit(type)
      })
    }
    this.#sync()
  }

  get food() { return this.getAttribute('food') ?? '' }
  set food(id) { this.setAttribute('food', id) }
  get value() { return this.#range.valueAsNumber }
  set value(amount) { this.setAttribute('value', amount) }

  connectedCallback() {
    // Honor properties set before the module upgraded existing elements.
    for (const key of ['food', 'value']) {
      if (Object.hasOwn(this, key)) {
        const value = this[key]
        delete this[key]
        this[key] = value
      }
    }
    this.#load()
  }

  disconnectedCallback() { this.#request++ }

  attributeChangedCallback(name, before, after) {
    if (before === after) return
    if (name === 'food' || name === 'catalog' || name === 'mode') {
      if (this.isConnected) this.#load()
    } else this.#sync()
  }

  async #load() {
    const request = ++this.#request
    this.#notice.hidden = true
    this.#art.replaceChildren()
    this.#food = undefined
    this.#sync()
    if (!this.food) return
    try {
      const url = new URL(this.getAttribute('catalog') || defaultCatalog, this.baseURI)
      const { base, foods } = await readCatalog(url.href)
      if (request !== this.#request) return
      const entry = foods.get(this.food)
      if (!entry) throw new Error('Food not found')
      const food = this.getAttribute('mode') === 'pieces' && entry.single
        ? { ...entry, mode: 'pieces' } : entry
      const images = await loadArt(food, base)
      if (request !== this.#request) return

      this.#food = food
      const main = images.at(-1)
      this.#art.style.setProperty('--ratio', main.naturalWidth / main.naturalHeight)
      for (let i = 0; i < maxVisible; i++) {
        const sample = document.createElement('div')
        sample.className = food.mode === 'fill' ? 'sample fill' : 'sample'
        if (food.mode === 'pieces') {
          const ghost = main.cloneNode()
          ghost.style.opacity = '.1'
          sample.append(ghost)
        }
        for (const [frame, image] of images.entries()) {
          const layer = image.cloneNode()
          if (food.mode === 'fill') layer.style.setProperty('--frame', frame)
          sample.append(layer)
        }
        this.#art.append(sample)
      }
      this.#sync()
      this.dispatchEvent(new Event('load'))
    } catch {
      if (request !== this.#request) return
      this.#notice.hidden = false
      this.dispatchEvent(new Event('error'))
    }
  }

  #sync() {
    const number = (name, fallback) => {
      const raw = this.getAttribute(name)?.trim()
      return raw && Number.isFinite(+raw) ? +raw : fallback
    }
    const range = this.#range
    const min = Math.max(0, number('min', .125))
    const max = Math.max(min, number('max', 4))
    const step = number('step', .125)
    range.min = min
    range.max = max
    range.step = step > 0 ? step : .125
    range.value = number('value', 1)
    range.disabled = this.hasAttribute('disabled') || min === max

    const amount = range.valueAsNumber
    range.style.setProperty('--progress', (max === min ? 0 : (amount - min) / (max - min) * 100) + '%')
    this.#decrease.disabled = range.disabled || amount <= min
    this.#increase.disabled = range.disabled || amount + Number(range.step) > max + Number.EPSILON * max
    const unit = this.getAttribute('unit') || (this.#food?.mode === 'pieces' ? 'piece' : 'serving')
    const label = amount > 0 && amount <= 1 ? unit : this.getAttribute('plural') || unit + 's'
    this.#output.textContent = displayAmount(amount) + ' ' + label
    range.setAttribute('aria-label', this.#food ? this.#food.name + ' portion' : 'Portion')
    const ofFood = this.#food ? ' of ' + this.#food.name : ''
    this.#increase.setAttribute('aria-label', 'Increase portion' + ofFood)
    this.#decrease.setAttribute('aria-label', 'Decrease portion' + ofFood)
    range.setAttribute('aria-valuetext', amount + ' ' + label)
    this.#extra.hidden = amount <= maxVisible || !this.#food
    if (!this.#extra.hidden) this.#extra.textContent = '+' + displayAmount(Number((amount - maxVisible).toPrecision(12)))
    if (this.#food) this.#draw(amount)
  }

  #draw(amount) {
    const visible = Math.min(maxVisible, amount)
    const count = Math.ceil(visible)
    // Fan out as a serving is added. Never allocate more layers for large amounts.
    // Keep rims distinct even when the last vessel is only partly filled.
    const spacing = this.#food.mode === 'fill' ? 1.04 : .76
    const span = this.#food.mode === 'fill'
      ? Math.max(0, count - 1) * spacing
      : Math.max(0, count - 2 + Math.min(1, (visible - count + 1) * 2)) * spacing
    this.#art.style.setProperty('--span', 1 + span)
    for (const [index, sample] of Array.from(this.#art.children).entries()) {
      const portion = Math.max(0, Math.min(1, visible - index))
      const x = Math.min(index * spacing, span) - span / 2
      let scale = 1
      let opacity = Math.min(1, portion * 10)
      if (this.#food.mode === 'pieces') {
        const cut = (1 - portion) * 100 + '%'
        sample.lastChild.style.clipPath = index ? 'inset(0 0 0 ' + cut + ')' : 'inset(0 ' + cut + ' 0 0)'
      } else if (this.#food.mode === 'fill') {
        const level = portion * sample.childElementCount
        opacity = Math.min(1, Math.sqrt(level))
        sample.style.setProperty('--fp-fill-level', Math.max(0, level - 1))
      } else {
        scale = Math.sqrt(portion)
      }
      sample.style.opacity = opacity
      sample.style.setProperty('--x', x)
      sample.style.transform = 'translate(-50%, -50%) scale(' + scale + ')'
    }
  }

  #shift(direction) {
    const previous = this.value
    this.#range.stepUp(direction)
    if (this.value === previous) return
    this.#output.setAttribute('aria-live', 'polite')
    this.value = this.#range.valueAsNumber
    this.#emit('input')
    this.#emit('change')
  }

  #emit(type) {
    this.dispatchEvent(new Event(type, { bubbles: true, composed: true }))
  }
}

if (!customElements.get('food-portion')) {
  // Animate a single position. Independent image transitions can lose opacity
  // when interrupted. Older browsers simply update the position immediately.
  CSS.registerProperty?.({ name: '--fp-fill-level', syntax: '<number>', inherits: true, initialValue: '0' })
  customElements.define('food-portion', FoodPortion)
}
