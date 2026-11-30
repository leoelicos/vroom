// Parse the real stylesheet so tokens and tests can't drift apart.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8')

function block(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`)
  const body = css.slice(start, css.indexOf('}', start))
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1] ?? '', m[2] ?? '']))
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].toSorted((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

const PAIRS: [fg: string, bg: string, min: number][] = [
  ['text', 'bg', 4.5],
  ['text', 'surface', 4.5],
  ['text', 'surface-2', 4.5],
  ['muted', 'bg', 4.5],
  ['muted', 'surface', 4.5],
  ['muted', 'surface-2', 4.5],
  ['accent-text', 'accent', 4.5],
  ['on-text', 'on', 4.5],
  ['on-ink', 'on-soft', 4.5],
  ['on-ink', 'surface', 4.5],
  ['off-ink', 'off-soft', 4.5],
  ['danger', 'surface', 4.5],
  ['danger', 'bg', 4.5],
  ['focus', 'surface', 3],
  ['focus', 'bg', 3],
  ['border', 'surface', 1.4],
]

describe.each([
  ['light', block(':root')],
  ['dark', block(":root[data-theme='dark']")],
])('%s theme contrast (WCAG 2.2 AA)', (_name, tokens) => {
  it.each(PAIRS)('%s on %s ≥ %s', (fg, bg, min) => {
    const a = tokens[fg]
    const b = tokens[bg]
    expect(a, `missing --${fg}`).toBeDefined()
    expect(b, `missing --${bg}`).toBeDefined()
    expect(contrast(a ?? '', b ?? '')).toBeGreaterThanOrEqual(min)
  })
})

it('light-theme link colour passes on every light surface', () => {
  const t = block(':root')
  for (const bg of ['bg', 'surface']) expect(contrast('#9a3412', t[bg] ?? '')).toBeGreaterThanOrEqual(4.5)
})

it('system dark tokens match the explicit dark theme', () => {
  const start = css.indexOf('@media (prefers-color-scheme: dark)')
  const sys = block(':root:not([data-theme])')
  expect(start).toBeGreaterThan(0)
  expect(sys).toEqual(block(":root[data-theme='dark']"))
})
