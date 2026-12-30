import { readCatalog } from '../web/food-portion.js'

const byId = id => document.getElementById(id)
const slider = document.querySelector('food-portion')
const preview = document.querySelector('.preview')
const gallery = byId('foods')
const search = byId('search')
const category = byId('category')
const fillOnly = byId('fill-only')
const copyLabel = byId('copy').querySelector('span')
const batchSize = 48
const drinkCategories = new Set(['Cocktails', 'Wine, beer and spirits', 'Drinks'])
const featured = [
  'white-rice', 'banana-nut-muffin', 'strawberry-overnight-oats', 'chicken-avocado-sandwich',
  'raspberry-croissant', 'baja-fish-taco', 'ube-cake', 'vegetable-biryani',
  'blueberry-bagel', 'heirloom-tomato', 'shrimp-fried-rice', 'raspberry-tart',
  'shortbread-cookie', 'clementine', 'jollof-rice', 'yellow-watermelon',
  'salmon-hand-roll', 'strawberry-cheesecake', 'avocado', 'mango-chia-pudding',
  'crispy-fish-sandwich', 'strawberry', 'chicken-tortilla-soup', 'croque-monsieur',
  'blueberry-pie', 'mango-salsa', 'crumpet', 'salmon-roll', 'injera',
  'breakfast-taco', 'croissant', 'salmon', 'blueberries', 'mango-sorbet',
  'gyoza', 'chocolate-chip-cookie', 'purple-cauliflower', 'brown-sugar',
  'banana', 'broccoli', 'latte', 'pancake', 'egg', 'cherries',
  'veggie-patty', 'almonds', 'greek-yogurt', 'lemon', 'shrimp', 'waffle',
  'black-beans', 'apple', 'granola', 'orange-juice', 'peach', 'pizza'
]
let foods = []
let results = []
let copyTimer

function showDownloads(food) {
  const group = byId('downloads')
  const full = byId('download')
  const levels = food.mode === 'fill' && food.levels?.length === 4
  group.querySelectorAll('a:not(#download)').forEach(link => link.remove())
  group.classList.toggle('levels', levels)
  byId('png-label').hidden = !levels
  function linkImage(link, path, label, amount) {
    link.href = path
    link.download = path.split('/').pop()
    link.textContent = label
    link.title = 'Download PNG for ' + food.name + (amount ? ', ' + amount : '')
    link.setAttribute('aria-label', link.title)
  }
  if (levels) {
    const labels = ['¼', '½', '¾']
    labels.forEach((label, i) => {
      const link = document.createElement('a')
      linkImage(link, food.levels[i], label, (i + 1) * 25 + '% full')
      group.insertBefore(link, full)
    })
  }
  linkImage(full, food.image, levels ? 'Full' : 'Download PNG', levels ? 'full serving' : '')
}

function syncLocation() {
  const url = new URL(location.href)
  if (fillOnly.checked) url.searchParams.set('mode', 'fill')
  else url.searchParams.delete('mode')
  if (category.value) url.searchParams.set('category', category.value)
  else url.searchParams.delete('category')
  url.hash = slider.food === foods[0].id && !url.search ? '' : slider.food
  if (url.href !== location.href) history.replaceState(null, '', url)
}

function choose(food) {
  slider.food = food.id
  byId('group').textContent = food.category
  byId('food-name').textContent = food.name
  showDownloads(food)
  syncLocation()
  gallery.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false')
  gallery.querySelector('[data-food="' + CSS.escape(food.id) + '"]')?.setAttribute('aria-pressed', 'true')
  resetCopyLabel()
  setArrowState()
}

function showBatch() {
  const start = gallery.childElementCount
  for (const food of results.slice(start, start + batchSize)) {
    const tile = byId('tile').content.firstElementChild.cloneNode(true)
    tile.dataset.food = food.id
    tile.setAttribute('aria-pressed', String(food.id === slider.food))
    tile.querySelector('img').src = food.image
    tile.querySelector('span').textContent = food.name
    tile.onclick = () => {
      choose(food)
      // On shorter screens the preview scrolls away to leave room for browsing.
      if (preview.getBoundingClientRect().top < 0) preview.scrollIntoView()
    }
    gallery.append(tile)
  }
  byId('more').hidden = gallery.childElementCount >= results.length
}

function normalize(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[-_]/g, ' ')
}

function filter() {
  const terms = normalize(search.value.trim()).split(/\s+/)
  results = foods.filter(food => {
    if (fillOnly.checked && food.mode !== 'fill') return false
    if (category.value && food.category !== category.value) return false
    const type = food.category === 'Cocktails' ? ' cocktails drinks' : drinkCategories.has(food.category) ? ' drinks' : ''
    const text = normalize(food.name + ' ' + food.id + type)
    return terms.every(term => text.includes(term))
  })
  gallery.replaceChildren()
  const unit = category.value === 'Cocktails' ? 'cocktail' : drinkCategories.has(category.value) ? 'drink' : 'item'
  byId('count').textContent = results.length.toLocaleString() + ' ' + unit + (results.length === 1 ? '' : 's')
  byId('empty').hidden = results.length > 0
  setArrowState()
  showBatch()
}

function setArrowState() {
  const onlyMatch = results.length === 1 && slider.food === results[0].id
  byId('previous').disabled = byId('next').disabled = !results.length || onlyMatch
}

function step(direction) {
  const index = results.findIndex(food => food.id === slider.food)
  const from = index === -1 && direction < 0 ? 0 : index
  choose(results[(from + results.length + direction) % results.length])
}

function resetCopyLabel() {
  clearTimeout(copyTimer)
  copyLabel.textContent = 'Copy embed'
}

async function copyEmbed() {
  // The hosted demo can provide the module and art to an unrelated page.
  // A local copy should never put a loopback URL in someone’s embed code.
  const hosted = location.hostname === 'willfeldman.github.io'
  const src = hosted ? new URL('../web/food-portion.js', import.meta.url).href : './web/food-portion.js'
  const snippet = '<script type="module" src="' + src + '"></script>\n' + slider.outerHTML
  try {
    await navigator.clipboard.writeText(snippet)
    clearTimeout(copyTimer)
    copyLabel.textContent = 'Copied!'
    copyTimer = setTimeout(resetCopyLabel, 2000)
  } catch {
    const dialog = document.querySelector('dialog')
    const code = dialog.querySelector('textarea')
    byId('setup').hidden = hosted
    code.value = snippet
    dialog.showModal()
    code.select()
  }
}

async function start() {
  const { foods: byID } = await readCatalog()
  const catalog = [...byID.values()]
  if (!catalog.length) throw new Error('Empty catalog')

  const byName = (a, b) => a.name.localeCompare(b.name, 'en')
  foods = [
    ...featured.map(id => byID.get(id)).filter(Boolean),
    ...catalog.filter(food => !featured.includes(food.id)).sort(byName)
  ]
  const categories = new Set(foods.map(food => food.category))
  for (const group of [...categories].sort()) category.add(new Option(group, group))

  const params = new URLSearchParams(location.search)
  fillOnly.checked = params.get('mode') === 'fill'
  const group = params.get('category')
  if (categories.has(group)) category.value = group
  choose(byID.get(location.hash.slice(1)) ?? foods[0])
  search.oninput = filter
  category.onchange = fillOnly.onchange = () => {
    filter()
    if (results.length && !results.some(food => food.id === slider.food)) choose(results[0])
    else syncLocation()
  }
  category.onchange()
  search.onkeydown = event => {
    if (event.key === 'Enter' && !event.isComposing && results.length) {
      event.preventDefault()
      search.blur()
      gallery.firstElementChild.click()
    }
  }
  byId('clear').onclick = () => {
    search.value = category.value = ''
    fillOnly.checked = false
    category.onchange()
    search.focus()
  }
  byId('previous').onclick = () => step(-1)
  byId('next').onclick = () => step(1)
  byId('more').onclick = event => {
    const next = gallery.childElementCount
    showBatch()
    if (event.detail === 0) gallery.children[next].focus()
  }
  byId('copy').onclick = copyEmbed
  slider.oninput = resetCopyLabel
  document.querySelector('main').hidden = false

  // Leave room for browsing with a software keyboard or larger text.
  function pinPreview() {
    const stacked = getComputedStyle(preview.parentElement).display === 'flex'
    const freeHeight = (window.visualViewport?.height ?? innerHeight) - preview.offsetHeight
    const pin = freeHeight >= (stacked ? 255 : 16)
    preview.classList.toggle('unpinned', !pin)
    document.documentElement.style.scrollPaddingTop = pin && stacked ? (preview.offsetHeight + 20) + 'px' : ''
  }
  const viewport = window.visualViewport ?? window
  new ResizeObserver(pinPreview).observe(preview)
  viewport.addEventListener('resize', pinPreview)
}

start().catch(error => {
  console.error(error)
  byId('status').hidden = false
  byId('status').textContent = 'Couldn’t load the food library. Serve this folder over HTTP and reload the page.'
})
