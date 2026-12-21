const map = L.map('map', {
  preferCanvas: true, minZoom: 16, maxZoom: 19,
  maxBounds: [[59.9328, 30.322], [59.9442, 30.3446]]
}).setView([59.9376, 30.334], 16)
map.attributionControl.addAttribution(
  '<a href="https://osm.org/copyright">© OpenStreetMap</a> · OpenFreeMap / OpenMapTiles')
const colors = {
  landcover: '#b2d49b', water: '#75bff4',
  building: '#d8d1c0', transportation: '#ffffff'
}
for (const [name, color] of Object.entries(colors)) {
  L.geoJSON(city[name], {
    interactive: false,
    style: {color, weight: name === 'transportation' ? 4 : 0.6,
            fillOpacity: 1}
  }).addTo(map)
}

const museum = [59.9388, 30.3303]
const theatre = [59.9345, 30.3377]
const orange = '#e64017'
function dot(pos, color, size = 8) {
  return L.circleMarker(pos, {
    color: 'white', weight: 2, radius: size,
    fillColor: color, fillOpacity: 1
  })
}
function stopAt(pos, text) {
  dot(pos, orange).addTo(map).bindTooltip(text, {
    permanent: true, direction: 'top', className: 'label',
    offset: [0, -8]
  })
}
stopAt(museum, 'А  /  Русский музей')
stopAt(theatre, 'Б  /  Александринский театр')
const cathedral = [59.9343, 30.3245]
stopAt(cathedral, 'В  /  Казанский собор')
function street(pos, name, angle) {
  const icon = L.divIcon({className: 'street', iconSize: [172, 16],
    html: '<div style="transform:rotate(' + angle + 'deg)">' + name + '</div>'})
  L.marker(pos, {icon, interactive: false}).addTo(map)
}
street([59.9359, 30.3328], 'НЕВСКИЙ ПРОСПЕКТ', 14)
street([59.9404, 30.3331], 'МИХАЙЛОВСКИЙ САД', 11)

const el = id => document.getElementById(id)
function panel(name, fields) {
  const box = document.createElement('section')
  box.innerHTML = '<h2>' + name + '</h2>' + fields
  el('tools').append(box)
}
panel('01 / Прогулка', `
  <select id="place" aria-label="Место">
    <option>Русский музей</option>
    <option>Александринский театр</option>
    <option>Казанский собор</option>
  </select><output id="walk">Выберите точку на карте</output>`)
const pin = dot(museum, '#2939b6')
function pick(pos) {
  pin.setLatLng(pos).addTo(map)
  const m = Math.round(pin.getLatLng().distanceTo(museum))
  el('walk').textContent = m + ' м от музея'
}
map.on('click', e => pick(e.latlng))
const destinations = [museum, theatre, cathedral]
el('place').onchange = e => pick(destinations[e.target.selectedIndex])

function advice(m) {
  return m <= 500 ? 'пешком' : 'транспорт'
}
function showAdvice() {
  const m = Math.round(pin.getLatLng().distanceTo(museum))
  el('walk').textContent += ' · ' + advice(m)
}
map.on('click', showAdvice)
el('place').addEventListener('change', showAdvice)

const wiki = 'https://ru.wikipedia.org/w/api.php?action=query' +
  '&list=geosearch&gscoord=59.9345%7C30.3377&gsradius=700' +
  '&gslimit=15&format=json&origin=*'
const sights = L.layerGroup().addTo(map)
panel('У театра', '<button id="find">Википедия</button><output id="found"></output>')
el('find').onclick = async () => {
  if (sights.getLayers().length) {
    sights.clearLayers()
    el('found').textContent = ''
    return
  }
  el('find').disabled = true
  try {
    const data = await request(wiki, 'wiki')
    if (data.error) throw Error(data.error.info)
    for (const item of data.query.geosearch) {
      const link = document.createElement('a')
      link.href = 'https://ru.wikipedia.org/?curid=' + item.pageid
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      link.textContent = item.title
      dot([item.lat, item.lon], '#087860', 6).bindPopup(link).addTo(sights)
    }
    el('found').textContent = 'Мест: ' + sights.getLayers().length + ' · ' + origin.wiki
  } catch (e) { el('found').textContent = e.message }
  finally { el('find').disabled = false }
}

pick(museum)
showAdvice()

async function getJSON(url) {
  const response = await fetch(url)
  if (!response.ok) throw Error('HTTP ' + response.status)
  return response.json()
}
const query = '[out:json];node[amenity=cafe][name](59.933,30.323,59.943,30.344);out body;'
const api = 'https://maps.mail.ru/osm/tools/overpass/api/interpreter?data='
const cafesURL = api + encodeURIComponent(query)
panel('02 / Кафе', `
  <button id="load">Найти кафе</button>
  <button id="heat">Плотность</button>
  <output id="count">Данные OpenStreetMap</output>`)
let cafes = []
el('load').onclick = async () => {
  el('load').disabled = true
  el('count').textContent = 'Ищем…'
  try {
    const data = await request(cafesURL, 'cafes')
    cafes = data.elements.filter(c => Number.isFinite(c.lat) && Number.isFinite(c.lon) && c.tags?.name)
    el('count').textContent = 'Найдено: ' + cafes.length + ' · ' + origin.cafes
    if (typeof drawCafes === 'function') drawCafes()
    if (typeof showNearby === 'function') showNearby()
  } catch (e) {
    el('count').textContent = 'Ошибка: ' + e.message
  } finally { el('load').disabled = false }
}

const spots = L.layerGroup().addTo(map)
let heat
function drawCafes() {
  spots.clearLayers().addTo(map)
  if (heat) heat.remove()
  const points = []
  for (const cafe of cafes) {
    const pos = [cafe.lat, cafe.lon]
    const tag = document.createElement('b')
    tag.textContent = cafe.tags.name
    dot(pos, '#2939b6', 5).bindPopup(tag).addTo(spots)
    points.push(pos)
  }
  heat = L.heatLayer(points, {radius: 30, blur: 20, maxZoom: 16})
}
el('heat').onclick = () => {
  if (!heat) return
  if (map.hasLayer(spots)) {
    spots.remove()
    heat.addTo(map)
  } else {
    heat.remove()
    spots.addTo(map)
  }
}

function action(id, label, fn) {
  const btn = document.createElement('button')
  btn.textContent = label
  btn.onclick = fn
  el(id).before(btn)
}
action('count', 'GeoJSON ↓', () => {
  if (!cafes.length) return
  const features = cafes.map(c => ({
    type: 'Feature', properties: {name: c.tags.name},
    geometry: {type: 'Point', coordinates: [c.lon, c.lat]}
  }))
  const data = {type: 'FeatureCollection', features}
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data)]))
  link.download = 'cafes.geojson'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
})

function nearby(list, center, radius) {
  return list.filter(c =>
    L.latLng(c.lat, c.lon).distanceTo(center) <= radius).length
}
// Самостоятельная доработка: радиус выбирается без нового запроса.
const radiusLabel = document.createElement('label')
radiusLabel.className = 'field'
radiusLabel.innerHTML = 'Радиус от музея: <select id="radius"><option>100</option><option selected>300</option><option>500</option></select> м'
el('count').before(radiusLabel)
const circle = L.circle(museum, {radius:300, color:'#2a8063', fillOpacity:.12, interactive:false})
function showNearby() {
  const radius = Number(el('radius').value)
  circle.setRadius(radius).addTo(map)
  const n = nearby(cafes, museum, radius)
  el('near').textContent = cafes.length ? 'В радиусе ' + radius + ' м: ' + n + ' кафе' : 'Сначала загрузите кафе'
}
const near = document.createElement('output')
near.id = 'near'
el('count').after(near)
el('radius').onchange = showNearby
action('count', 'Посчитать рядом', showNearby)

const routeBase = 'https://router.project-osrm.org/route/v1/driving/'
const coords = [museum, theatre].map(p =>
  [...p].reverse().join(',')).join(';')
const routeURL = routeBase + coords + '?overview=full&geometries=geojson'
panel('03 / Поездка', `
  <button id="drive">Маршрут А → Б</button>
  <output id="info">Автомобиль · OSRM</output>`)
let trip
el('drive').onclick = async () => {
  el('drive').disabled = true
  el('info').textContent = 'Строим…'
  try {
    const data = await request(routeURL, 'route')
    if (!data.routes?.length) throw Error('Нет пути')
    trip = data.routes[0]
    el('info').textContent = Math.round(trip.distance) + ' м · ' +
      Math.ceil(trip.duration / 60) + ' мин · ' + origin.route
    if (typeof paint === 'function') paint()
    if (typeof showFare === 'function') showFare()
  } catch (e) { el('info').textContent = e.message }
  finally { el('drive').disabled = false }
}

let road, car, path, frame
function paint() {
  cancelAnimationFrame(frame)
  if (road) road.remove()
  if (car) car.remove()
  road = L.geoJSON(trip.geometry, {
    color: orange, weight: 5
  }).addTo(map)
  path = trip.geometry.coordinates.map(([x, y]) => [y, x])
  car = dot(path[0], '#172529', 10).addTo(map)
  map.fitBounds(road.getBounds(), {padding: [42, 42], maxZoom: 17})
}

action('info', 'Пуск', () => {
  if (!car) return
  cancelAnimationFrame(frame)
  const start = performance.now()
  function move(now) {
    const t = Math.max(0, Math.min(1, (now - start) / 8000))
    const i = Math.floor(t * (path.length - 1))
    car.setLatLng(path[i])
    if (t < 1) frame = requestAnimationFrame(move)
  }
  frame = requestAnimationFrame(move)
})

// Самостоятельная доработка: редактируемый тариф.
function fare(meters, tariff = 30) {
  return 100 + tariff * Math.ceil(meters / 1000)
}
function tariffValue(value) {
  if (String(value).trim() === '' || !Number.isFinite(Number(value)) || Number(value) < 0) return null
  return Number(value)
}
const tariffLabel = document.createElement('label')
tariffLabel.className = 'field'
tariffLabel.innerHTML = 'Цена за км: <input id="tariff" type="number" min="0" step="1" value="30"> ₽'
el('info').before(tariffLabel)
try {
  const previous = localStorage.getItem('tariff')
  if (previous !== null && tariffValue(previous) !== null) el('tariff').value = previous
} catch {}
const price = document.createElement('output')
price.id = 'price'
el('info').after(price)
function showFare() {
  const tariff = tariffValue(el('tariff').value)
  if (tariff === null) { price.textContent = 'Введите неотрицательный тариф'; return }
  try { localStorage.setItem('tariff', String(tariff)) } catch {}
  price.textContent = trip ? 'Стоимость поездки: ' + fare(trip.distance, tariff) + ' ₽' : 'Сначала постройте маршрут'
}
el('tariff').oninput = showFare
action('info', 'Цена', showFare)

const weatherURL = 'https://api.open-meteo.com/v1/forecast?' +
  'latitude=' + theatre[0] + '&longitude=' + theatre[1] +
  '&hourly=temperature_2m&timezone=Europe%2FMoscow&forecast_days=1'
panel('04 / Погода и сеть', `
  <button id="weather">Прогноз</button>
  <output id="temp">Open-Meteo · МСК</output>
  <div><canvas id="plot" hidden></canvas></div>`)
let hours
el('weather').onclick = async () => {
  el('weather').disabled = true
  try {
    hours = (await request(weatherURL, 'weather')).hourly
    el('temp').textContent = hours.time[0].slice(0, 10) +
      ' · 12:00 · ' + hours.temperature_2m[12] + ' °C · ' + origin.weather
    if (typeof graph === 'function') graph()
    if (typeof showCold === 'function') showCold()
  } catch (e) { el('temp').textContent = e.message }
  finally { el('weather').disabled = false }
}

let chart
function graph() {
  if (chart) chart.destroy()
  el('plot').hidden = false
  chart = new Chart(el('plot'), {
    type: 'line',
    data: {
      labels: hours.time.map(s => s.slice(11, 16)),
      datasets: [{
        label: '°C', data: hours.temperature_2m,
        borderColor: orange, pointRadius: 2, borderWidth: 2
      }]
    },
    options: {
      plugins: {legend: {display: false}},
      scales: {x: {ticks: {maxTicksLimit: 5}}}
    }
  })
}

const center = h3.latLngToCell(...theatre, 10)
const cells = h3.gridDisk(center, 2)
const grid = L.layerGroup().addTo(map)
let off = new Set([center])
panel('Учебная авария', `<button id="reset">Сначала</button>
  <button id="next">+5 мин</button><output id="stat"></output>`)
function renderGrid() {
  grid.clearLayers()
  for (const id of cells) {
    L.polygon(h3.cellToBoundary(id), {
      color: '#172529', weight: 1, fillOpacity: 0.55,
      fillColor: off.has(id) ? orange : '#9ddca2', interactive: false
    }).addTo(grid)
  }
  el('stat').textContent = 'Без света: ' + off.size + ' из ' + cells.length
}
el('reset').onclick = () => {
  off = new Set([center])
  map.setView(theatre, 16)
  renderGrid()
}

el('next').onclick = () => {
  const next = new Set(off)
  for (const id of cells) {
    if (h3.gridDisk(id, 1).some(n => off.has(n))) next.add(id)
  }
  off = next
  renderGrid()
  const affected = cafes.filter(c =>
    off.has(h3.latLngToCell(c.lat, c.lon, 10)))
  el('stat').textContent += cafes.length ?
    ' · кафе: ' + affected.length : ' · загрузите кафе'
}

// Самостоятельная доработка: пользователь сам выбирает порог.
function cold(values, threshold = 0) {
  return values.filter(v => Number.isFinite(v) && v < threshold).length
}
const thresholdLabel = document.createElement('label')
thresholdLabel.className = 'field'
thresholdLabel.innerHTML = 'Порог: <input id="threshold" type="number" value="0"> °C'
el('temp').before(thresholdLabel)
const coldResult = document.createElement('output')
coldResult.id = 'coldResult'
el('temp').after(coldResult)
function showCold() {
  if (!hours) { coldResult.textContent = 'Сначала загрузите прогноз'; return }
  const value = el('threshold').value
  if (value === '' || !Number.isFinite(Number(value))) { coldResult.textContent = 'Укажите число'; return }
  const threshold = Number(value)
  coldResult.textContent = 'Часов ниже ' + threshold + ' °C: ' + cold(hours.temperature_2m, threshold)
}
el('threshold').oninput = showCold
action('temp', 'Часы ниже порога', showCold)
