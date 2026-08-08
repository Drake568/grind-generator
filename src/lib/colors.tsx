import type { CSSProperties, ReactNode } from 'react'

export const LEGACY_COLORS: Record<string, string> = {
  '0': '#000000', '1': '#0000AA', '2': '#00AA00', '3': '#00AAAA',
  '4': '#AA0000', '5': '#AA00AA', '6': '#FFAA00', '7': '#AAAAAA',
  '8': '#555555', '9': '#5555FF', a: '#55FF55', b: '#55FFFF',
  c: '#FF5555', d: '#FF55FF', e: '#FFFF55', f: '#FFFFFF',
}

export const COLOR_NAMES: Record<string, string> = {
  '0': 'Black', '1': 'Dark Blue', '2': 'Dark Green', '3': 'Dark Aqua',
  '4': 'Dark Red', '5': 'Dark Purple', '6': 'Gold', '7': 'Gray',
  '8': 'Dark Gray', '9': 'Blue', a: 'Green', b: 'Aqua',
  c: 'Red', d: 'Light Purple', e: 'Yellow', f: 'White',
}

interface Style {
  color: string
  bold: boolean
  italic: boolean
  underline: boolean
  strike: boolean
  obfuscated: boolean
}

const BASE: Style = {
  color: LEGACY_COLORS.f,
  bold: false,
  italic: false,
  underline: false,
  strike: false,
  obfuscated: false,
}

/** `&a`, `&l`, `{#RRGGBB}`, `&#RRGGBB` and `<#RRGGBB>` are all in the wild. */
const TOKEN = /(&[0-9a-fk-orA-FK-OR])|(\{#[0-9a-fA-F]{6}\})|(&#[0-9a-fA-F]{6})|(<#[0-9a-fA-F]{6}>)/g

interface Run {
  text: string
  style: Style
}

/** Splits a colour-coded string into styled runs. */
export function parseColorString(input: string, defaultColor = LEGACY_COLORS.f): Run[] {
  const runs: Run[] = []
  let style: Style = { ...BASE, color: defaultColor }
  let cursor = 0

  const push = (text: string) => {
    if (text) runs.push({ text, style: { ...style } })
  }

  for (const match of input.matchAll(TOKEN)) {
    push(input.slice(cursor, match.index))
    cursor = match.index + match[0].length
    const token = match[0]

    if (token.startsWith('&') && token.length === 2) {
      const code = token[1].toLowerCase()
      if (code in LEGACY_COLORS) {
        style = { ...BASE, color: LEGACY_COLORS[code] }
      } else if (code === 'r') {
        style = { ...BASE, color: defaultColor }
      } else if (code === 'l') style = { ...style, bold: true }
      else if (code === 'o') style = { ...style, italic: true }
      else if (code === 'n') style = { ...style, underline: true }
      else if (code === 'm') style = { ...style, strike: true }
      else if (code === 'k') style = { ...style, obfuscated: true }
    } else {
      // Any of the hex forms; the colour resets formatting like a legacy code.
      const hex = token.match(/[0-9a-fA-F]{6}/)![0]
      style = { ...BASE, color: `#${hex}` }
    }
  }
  push(input.slice(cursor))
  return runs
}

function styleToCss(style: Style): CSSProperties {
  const decorations = [style.underline && 'underline', style.strike && 'line-through']
    .filter(Boolean)
    .join(' ')
  return {
    color: style.color,
    fontWeight: style.bold ? 700 : 400,
    fontStyle: style.italic ? 'italic' : 'normal',
    textDecoration: decorations || undefined,
    opacity: style.obfuscated ? 0.55 : undefined,
  }
}

/** Renders one line of colour-coded text the way Minecraft would show it. */
export function ColorText({
  text,
  defaultColor,
}: {
  text: string
  defaultColor?: string
}): ReactNode {
  const runs = parseColorString(text, defaultColor)
  if (!runs.length) return <span>&nbsp;</span>
  return (
    <>
      {runs.map((run, i) => (
        <span key={i} style={styleToCss(run.style)}>
          {run.text}
        </span>
      ))}
    </>
  )
}

/** Visible length, ignoring colour codes — used to wrap generated lore. */
export function visibleLength(text: string): number {
  return parseColorString(text).reduce((total, run) => total + run.text.length, 0)
}

export function stripColors(text: string): string {
  return parseColorString(text)
    .map((run) => run.text)
    .join('')
}
