// Read GitHub's contributionCalendar.weeks from stdin. Each Sunday starts a new key.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const calendar = JSON.parse(readFileSync(0, 'utf8'))
if (!Array.isArray(calendar) || calendar.length < 52) throw new Error('Expected a year of GitHub activity')

const weeks = calendar.slice(-52).map(({ contributionDays }) => {
  const start = contributionDays[0].date
  const count = contributionDays.reduce((total, day) => total + day.contributionCount, 0)
  if (!/^\d{4}-\d\d-\d\d$/.test(start) || !Number.isSafeInteger(count) || count < 0) {
    throw new Error('Invalid contribution data')
  }
  return { start, count }
})
const peak = Math.max(1, ...weeks.map(week => week.count))
const width = 1248
const shore = 236
const keys = 334
const keyWidth = width / weeks.length

// Deterministic details keep the surroundings still between daily builds.
function scatter(n, draw) {
  let seed = 173
  const random = limit => {
    seed = (seed * 16807) % 2147483647
    return Math.floor(seed / 2147483647 * limit)
  }
  return Array.from({ length: n }, () => draw(random)).join('\n')
}

function sky(day) {
  if (day) {
    return `<g class="flock" fill="none" stroke="#615b7c" stroke-width="3" stroke-linecap="round">
      <path d="M498 90q11 0 15 9 4-11 17-12M552 70q9-2 14 6 5-10 15-9M592 98q6-2 11 4 4-8 12-9"/>
    </g>`
  }
  return scatter(90, r => `<circle cx="${r(width)}" cy="${r(154)}" r="${r(3) * .5 + .65}" fill="#e7dff9" opacity=".${3+r(7)}"/>`)
    + `<g fill="#fff5ff">
      <use href="#spark" x="143" y="82" class="glint"/>
      <use href="#spark" x="487" y="48" class="glint" style="animation-delay:-3s"/>
      <use href="#spark" x="888" y="58" class="glint"/>
      <use href="#spark" x="1118" y="100" class="glint" style="animation-delay:-5s"/>
      <path class="meteor" d="M830 10l105-36-101 37Z"/>
    </g>`
}

function building({ start, count }, i, day) {
  const x = keyWidth * i
  // A logarithmic scale keeps the quieter weeks visible alongside the busiest ones.
  const height = count ? 38 + Math.round(117 * Math.log1p(count) / Math.log1p(peak)) : 13
  const top = shore - height
  const wall = day ? ['#756d91','#8a80a1','#635c81'] : ['#312e4c','#3e3959','#27243c']
  const accent = day ? '#fff4e6' : '#e2d5ff'
  const tower = count > 0 && i % 3 === 0
  const windows = Array.from({length: Math.floor(height / 10) - 1}, (_, j) => {
    const lights = (i * 11 + j * 7) % 5
    return `M4 ${top + 10 + j * 10}${lights < 2 ? 'h4' : lights === 2 ? 'm8 0h4' : 'h4m4 0h4'}`
  }).join('')
  return `<g transform="translate(${x} 0)" style="--delay:${i * 300 - 15600}ms">
    <title>Week of ${start} · ${count} contribution${count === 1 ? '' : 's'}</title>
    <g fill="${wall[i % 3]}">
      <rect x="1" y="${top}" width="22" height="${height}"/>
      <path d="M4 ${top}v-${tower ? 8 : 4}h${i % 2 ? 9 : 14}V${top}Z"/>
      ${tower ? `<path d="M11 ${top}v-21" stroke="${wall[i % 3]}" stroke-width="2"/>` : ''}
    </g>
    <path d="M20 ${top}v${height}" stroke="#181729" stroke-opacity=".26" stroke-width="6"/>
    ${windows ? `<path d="${windows}" stroke="${accent}" stroke-opacity="${day ? .5 : .82}" stroke-width="4"/>` : ''}
    <rect class="key" x=".8" y="${keys}" width="22.4" height="75" rx="2" fill="url(#ivory)"/>
    <g class="sweep">
      <rect x="1" y="${top}" width="22" height="${height}" fill="${accent}" opacity=".48"/>
      <rect x="1" y="${keys}" width="22" height="77" rx="2" fill="#a894d8"/>
      <path d="M2 ${top}h20" stroke="#f8efff" stroke-width="3"/>
      <path d="M4 240h15m-11 6h12m-18 8h12m-5 10h10m-17 9h12" stroke="${accent}" stroke-width="2" opacity=".6"/>
    </g>
  </g>`
}

function paint(day) {
  const light = day ? '#fff6e7' : '#f4ebff'
  const ink = day ? '#534c70' : '#1d1b30'
  const skyTop = day ? '#a29abe' : '#1b1b32'
  const horizon = day ? '#ffe9de' : '#c3a4d9'
  const moonX = 372
  const moonY = day ? 142 : 83
  const date = calendar.at(-1).contributionDays.at(-1).date
  const glimmers = scatter(70, r => {
    const y = r(93)
    const x = moonX + r(35 + y) - (35 + y) / 2
    return `<path d="M${x} ${shore + y}h${r(39)+4}" opacity=".${1+r(7)}"/>`
  })
  const ripples = scatter(130, r => `<path d="M${r(width)} ${shore + r(92)}h${5+r(65)}" opacity=".${1+r(3)}"/>`)
  const skyline = weeks.map((week, i) => building(week, i, day)).join('\n')
  // A full keyboard starts at A and ends at C. Skip the gaps after B and E.
  const blackKeys = weeks.slice(0,-1).map((_, i) => {
    if ([1,4].includes(i % 7)) return ''
    return `<use href="#black" x="${(i+1)*keyWidth}" y="${keys}"/>`
  }).join('\n')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 408" width="${width}" height="408" role="img" aria-labelledby="title desc">
  <title id="title">52 weeks, 52 keys · ${day ? 'Sunrise' : 'Moonlight'}</title>
  <desc id="desc">GitHub activity from ${weeks[0].start} through ${date}. A piano follows the waterfront, one white key per week, oldest first. Taller buildings represent more contributions.</desc>
  <style>
    .glint { animation: glint 4s ease-in-out infinite alternate }
    @keyframes glint { from { opacity: .28 } to { opacity: 1 } }
    .meteor { opacity: 0; animation: meteor 15s ease-in infinite }
    @keyframes meteor {
      15% { opacity: 0; transform: translate(0,0) }
      16% { opacity: 1 }
      21% { opacity: 0; transform: translate(-216px,75px) }
    }
    .flock { animation: glide 14s ease-in-out infinite alternate }
    @keyframes glide { to { transform: translate(55px,-17px) } }
    .boat { animation: drift 5.5s ease-in-out infinite alternate; transform-origin: 494px 293px }
    @keyframes drift { from { transform: rotate(-2deg) } to { transform: rotate(2deg) translate(5px,2px) } }
    .beam { animation: beacon 9s ease-in-out infinite; transform-origin: 1144px 224px }
    @keyframes beacon {
      0%, 100% { transform: scaleX(.08); opacity: .05 }
      42%, 58% { transform: scaleX(1); opacity: .75 }
    }
    .shimmer { animation: shimmer 3s ease-in-out infinite alternate }
    @keyframes shimmer { to { opacity: .5; transform: translateX(-6px) } }
    .sweep { opacity: 0; animation: light 15600ms var(--delay) linear infinite }
    @keyframes light { 0%, 7%, 100% { opacity: 0 } 1.6% { opacity: 1 } }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important } }
  </style>
  <defs>
    <clipPath id="frame"><rect width="1248" height="408" rx="24"/></clipPath>
    <linearGradient id="sky" x2="0" y2="1">
      <stop stop-color="${skyTop}"/>
      <stop offset=".62" stop-color="${day ? '#ded0e1' : '#5d5382'}"/>
      <stop offset="1" stop-color="${horizon}"/>
    </linearGradient>
    <linearGradient id="water" x2="0" y2="1">
      <stop stop-color="${day ? '#c7b7cf' : '#766995'}"/>
      <stop offset="1" stop-color="${day ? '#807b9f' : '#2c2a4b'}"/>
    </linearGradient>
    <radialGradient id="glow">
      <stop stop-color="${light}" stop-opacity=".56"/><stop offset="1" stop-color="${light}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="beam">
      <stop stop-color="#f5ebff" stop-opacity="0"/><stop offset="1" stop-color="#f5ebff" stop-opacity=".58"/>
    </linearGradient>
    <linearGradient id="ivory" x2="0" y2="1">
      <stop stop-color="#aaa1bc"/><stop offset=".27" stop-color="#dbd4e8"/><stop offset=".95" stop-color="#f0ebf8"/><stop offset="1" stop-color="#a39ab7"/>
    </linearGradient>
    <g id="black">
      <rect x="-7.5" width="15" height="48" rx="2" fill="#161521"/>
      <rect x="-5.5" width="11" height="42" rx="1.5" fill="#302c43"/>
    </g>
    <path id="spark" d="M0-9Q1-1 7 0Q1 1 0 9Q-1 1-7 0Q-1-1 0-9"/>
  </defs>
  <g clip-path="url(#frame)">
    <rect width="1248" height="408" fill="#242133"/>
    <rect width="1248" height="236" fill="url(#sky)"/>
    ${sky(day)}
    <circle cx="${moonX}" cy="${moonY}" r="135" fill="url(#glow)"/>
    <circle cx="${moonX}" cy="${moonY}" r="${day ? 55 : 39}" fill="${light}"/>
    <g fill="${light}" opacity="${day ? .5 : .2}">
      <path d="M0 96q56-36 103-16 37-23 68 4 65-8 112 12Zm226 12q32-18 68-9 22-15 48 1 33-2 73 8Z"/>
      <path d="M764 102q77-19 112-15 35-25 70-9 58-26 119 5 57-5 89 19Zm218-36q46-16 89-12 35-20 80-6 62-19 98-7v25Z"/>
    </g>
    <path d="M0 130L58 148 113 132 152 149 247 116 277 124 304 119 406 176 546 132 592 147 639 136 721 177 859 117 913 143 996 119 1065 158 1153 117 1248 142V236H0Z" fill="${day ? '#b5a5c0' : '#776695'}"/>
    <path d="M0 147Q63 125 134 167T264 182T444 169T607 169T796 183T996 162T1150 163T1250 146V236H0Z" fill="${day ? '#948aab' : '#564c75'}"/>
    <g fill="${day ? '#887fa4' : '#463d62'}">
      ${scatter(80, r => `<rect x="${r(width)}" y="${188+r(32)}" width="${10+r(23)}" height="48"/>`)}
    </g>
    <rect y="236" width="1248" height="94" fill="url(#water)"/>
    <g stroke="${light}" stroke-width="1.5" stroke-linecap="round">
      ${ripples}
      <g class="shimmer" stroke-width="2.2">${glimmers}</g>
    </g>
    ${skyline}
    <path d="M0 235H1248" stroke="${ink}" stroke-width="4"/>
    <g transform="translate(0 8)"><g class="boat">
      <path d="M464 285h64l-12 9h-43Z" fill="${ink}"/>
      <path d="M495 230v55" stroke="${ink}" stroke-width="2"/>
      <path d="M491 237q-8 24-24 44h24Z" fill="${light}"/>
      <path d="M499 245l22 36h-22Z" fill="${day ? '#8c7fa6' : '#c8bbde'}"/>
      <path d="M495 230l-13 4 13 2Z" fill="${ink}"/>
      <path d="M465 297h52m-66 4h42m-20 5h29" fill="none" stroke="${ink}" stroke-width="2" opacity=".55"/>
    </g></g>
    <path d="M0 299l87 13 30 9 92 7H0Zm1248-18-89 17-39 15-150 15h278Z" fill="${ink}"/>
    <g fill="${ink}">
      <path d="M0 298l39-1 8 7 21-3 18 13 18-4 22 12 69 5H0Zm1050 24 61-16 14-9 40-3 8 4 34-14 41-4v48h-198Z"/>
      <path d="M1131 300l5-64h16l6 64Zm-1-70h28v7h-28Zm2-12 12-10 12 10Z"/>
      <rect x="1136" y="218" width="16" height="12" fill="${light}" stroke="${ink}" stroke-width="3"/>
      <path d="M1144 208v-7" stroke="${ink}" stroke-width="2"/>
      <path d="M1136 242h16l1 13h-18Zm-2 25h20l1 14h-22Z" fill="${day ? '#ddd0de' : '#ada3cf'}"/>
      <path d="M20 307Q13 272 7 267Q21 274 24 304Q21 270 41 249Q31 271 29 306Q33 281 57 272Q39 286 34 309ZM77 319Q64 296 51 290Q74 293 81 316Q76 287 90 278Q83 299 88 315Q97 304 113 303L89 320Z"/>
    </g>
    ${day ? '' : `<path class="beam" d="M1144 224L860 152V236Z" fill="url(#beam)"/>
    <circle cx="1144" cy="224" r="31" fill="url(#glow)" class="glint"/>`}
    <path d="M0 330H1248" stroke="#1e1b2d" stroke-width="8"/>
    ${blackKeys}
  </g>
</svg>`
}

mkdirSync('dist', { recursive: true })
writeFileSync('dist/skyline-night.svg', paint(false))
writeFileSync('dist/skyline-dawn.svg', paint(true))
