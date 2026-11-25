import { atom, read, update } from 'claude-code'
import type { Register, SessionContextUsage, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

// The design board's swatches (the same values as the resume site's index.css).
const NEON = {
  black: '#000000',
  surface: '#0e0b14',
  teal: '#19e3d0',
  blue: '#3d7bff',
  purple: '#9850ff',
  magenta: '#ff3eb5',
  orange: '#ff8a3d',
} as const

const PLUGIN = 'miami-synthwave-sunset'
const PANE = 'sunset'
const SCENE = 'miami-synthwave-sunset'

// How full the context window is, 0 to 100. Kept in session state so the
// pane and the backdrop redraw when it moves.
const percent = atom({ plugin: 'miami-synthwave-sunset', key: 'percent' } as const, 0)

// ---------------------------------------------------------------- the look

// A night look only: neon on near-black, grays tinted toward purple.
const { theme, problems } = makeColors({
  label: 'Miami Synthwave Sunset',
  only: 'dark',
  roles: {
    accent: NEON.magenta,
    danger: '#ff4d5e',
    success: '#2de2a6',
    warning: NEON.orange,
    pro: NEON.purple,
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#07050c',
        'surface-1': NEON.surface,
        'surface-2': '#151020',
        'surface-3': '#1b1428',
        'text-primary': '#f7f3ff',
        'text-secondary': '#d2c9e4',
        'text-muted': '#a197b8',
      },
    },
    git: {
      added: '#2de2a6',
      removed: '#ff4d5e',
      // Lighter than the swatches, so the badge text stays readable.
      modified: '#7ea4ff',
      merged: '#b98cff',
      closed: '#ff4d5e',
      conflicting: NEON.orange,
      draft: '#b3aac8',
    },
  },
})

const LOOK: ThemeSetArgs = {
  colors: theme,
  overrideColorScheme: 'dark',
  backdrop: {
    scene: SCENE,
    glass: { blur: 20, tint: '#07050c', opacity: 0.62 },
  },
}

// ---------------------------------------------------------------- the scene

type SceneShape = {
  id: string
  width: number
  height: number
  horizon: number
  radius: number
  sunX: number
  stars: number
  // Slide the scene so the sun stays in view on a portrait screen.
  portraitShift: number
}

const BACKDROP: SceneShape = {
  id: 'bd',
  width: 1600,
  height: 900,
  horizon: 560,
  radius: 230,
  sunX: 1180,
  stars: 70,
  portraitShift: -380,
}

const MINI: SceneShape = {
  id: 'mn',
  width: 400,
  height: 170,
  horizon: 116,
  radius: 64,
  sunX: 200,
  stars: 18,
  portraitShift: 0,
}

const round = (n: number) => Math.round(n * 10) / 10

// A fixed, repeatable star field: the same sky on every redraw.
function starField(shape: SceneShape): string {
  let seed = 7

  const next = () => {
    seed = (seed * 16807) % 2147483647

    return seed / 2147483647
  }

  const stars: string[] = []

  for (let i = 0; i < shape.stars; i++) {
    const x = round(next() * shape.width * 1.6 - shape.width * 0.3)
    const y = round(next() * shape.horizon * 0.85)
    const size = round(0.6 + next() * (shape.width > 1000 ? 1.6 : 0.8))
    const delay = round(next() * 4)
    stars.push(`<circle class="tw" cx="${x}" cy="${y}" r="${size}" style="animation-delay:${delay}s"/>`)
  }

  return stars.join('')
}

// The sun sits high at an empty context and sinks below the horizon as it fills.
function sunsetSvg(shape: SceneShape, filled: number): string {
  const { id, width: w, height: h, horizon: hz, radius: r, sunX: cx } = shape
  const p = Math.min(100, Math.max(0, filled)) / 100
  const cy = round(hz - 0.8 * r + p * 1.8 * r)
  const dusk = 1 - p

  // The sun's stripes, thicker toward its foot, fixed to the sun as it sinks.
  const stripes: string[] = []

  for (let i = 0; i < 6; i++) {
    const y = round(cy + r * (0.08 + i * 0.16))
    const thick = round(r * (0.022 + i * 0.02))
    stripes.push(`<rect x="${cx - r - 2}" y="${y}" width="${2 * r + 4}" height="${thick}" fill="#000"/>`)
  }

  // The grid: lines fanning from the vanishing point, and rungs that roll
  // toward the viewer, each from its own place to the next one's.
  const rungs = 14
  const depth = h - hz
  const rungY = (k: number) => hz + depth * Math.pow(k / rungs, 2.1)
  const rungLines: string[] = []
  const keyframes: string[] = []

  for (let k = 0; k < rungs; k++) {
    const y = round(rungY(k))
    const dy = round(rungY(k + 1) - rungY(k))
    const opacity = round(0.15 + 0.7 * (k / rungs))
    keyframes.push(`@keyframes ${id}r${k}{to{transform:translateY(${dy}px)}}`)
    rungLines.push(
      `<line class="rung" x1="${-w}" y1="${y}" x2="${2 * w}" y2="${y}" stroke-opacity="${opacity}" style="animation-name:${id}r${k}"/>`,
    )
  }

  const fan: string[] = []
  const spread = w / 9

  for (let i = -22; i <= 22; i++) {
    const x = round(cx + i * spread)
    fan.push(`<line x1="${cx}" y1="${hz}" x2="${x}" y2="${h}"/>`)
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice">
<style>
.tw{fill:#fff;opacity:${round(0.12 + 0.88 * p)};animation:${id}tw 4s ease-in-out infinite}
@keyframes ${id}tw{50%{opacity:${round(0.05 + 0.4 * p)}}}
.rung{animation-duration:2.6s;animation-timing-function:linear;animation-iteration-count:infinite}
${keyframes.join('')}
.glow{animation:${id}pulse 6s ease-in-out infinite}
@keyframes ${id}pulse{50%{opacity:.75}}
@media (max-aspect-ratio:1/1){.scene{transform:translateX(${shape.portraitShift}px)}}
@media (prefers-reduced-motion:reduce){.tw,.rung,.glow{animation:none}}
</style>
<defs>
<linearGradient id="${id}sun" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="${NEON.orange}"/>
<stop offset=".55" stop-color="${NEON.magenta}"/>
<stop offset="1" stop-color="#b44cf2"/>
</linearGradient>
<linearGradient id="${id}sky" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#000" stop-opacity="0"/>
<stop offset=".65" stop-color="#3a1050" stop-opacity="${round(0.55 * dusk + 0.15)}"/>
<stop offset="1" stop-color="${NEON.magenta}" stop-opacity="${round(0.35 * dusk + 0.05)}"/>
</linearGradient>
<linearGradient id="${id}floor" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#2a0c3c" stop-opacity="${round(0.7 * dusk + 0.2)}"/>
<stop offset=".5" stop-color="#0a0612"/>
<stop offset="1" stop-color="#000"/>
</linearGradient>
<radialGradient id="${id}halo">
<stop offset="0" stop-color="${NEON.magenta}" stop-opacity=".45"/>
<stop offset=".6" stop-color="${NEON.purple}" stop-opacity=".12"/>
<stop offset="1" stop-color="${NEON.purple}" stop-opacity="0"/>
</radialGradient>
<clipPath id="${id}above"><rect x="${-w}" y="0" width="${3 * w}" height="${hz}"/></clipPath>
<mask id="${id}bands" maskUnits="userSpaceOnUse" x="${cx - r - 4}" y="${cy - r - 4}" width="${2 * r + 8}" height="${2 * r + 8}">
<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff"/>
${stripes.join('')}
</mask>
</defs>
<rect x="0" y="0" width="${w}" height="${h}" fill="${NEON.black}"/>
<g class="scene">
<rect x="${-w}" y="0" width="${3 * w}" height="${hz}" fill="url(#${id}sky)"/>
${starField(shape)}
<g clip-path="url(#${id}above)">
<circle class="glow" cx="${cx}" cy="${cy}" r="${round(r * 1.75)}" fill="url(#${id}halo)" opacity="${round(0.4 + 0.6 * dusk)}"/>
<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id}sun)" mask="url(#${id}bands)"/>
</g>
<rect x="${-w}" y="${hz}" width="${3 * w}" height="${depth}" fill="url(#${id}floor)"/>
<ellipse cx="${cx}" cy="${hz + 4}" rx="${round(r * 1.4)}" ry="${round(r * 0.12)}" fill="${NEON.magenta}" opacity="${round(0.35 * dusk)}"/>
<g stroke="${NEON.purple}" stroke-width="${w > 1000 ? 1.3 : 0.8}" stroke-opacity=".55">${fan.join('')}</g>
<g stroke="${NEON.purple}" stroke-width="${w > 1000 ? 1.3 : 0.8}">${rungLines.join('')}</g>
<line x1="${-w}" y1="${hz}" x2="${2 * w}" y2="${hz}" stroke="${NEON.magenta}" stroke-width="${w > 1000 ? 6 : 3}" stroke-opacity=".25"/>
<line x1="${-w}" y1="${hz}" x2="${2 * w}" y2="${hz}" stroke="${NEON.magenta}" stroke-width="${w > 1000 ? 1.6 : 1}"/>
</g>
</svg>`
}

// ---------------------------------------------------------------- words

function toPercent(context: SessionContextUsage): number {
  if (context.percent !== undefined) {
    return Math.min(100, Math.max(0, Math.round(context.percent)))
  }

  if (context.tokens !== undefined && context.window > 0) {
    return Math.min(100, Math.round((context.tokens / context.window) * 100))
  }

  return 0
}

function skyWord(filled: number): string {
  if (filled < 25) {
    return 'High sun'
  }

  if (filled < 50) {
    return 'Golden hour'
  }

  if (filled < 75) {
    return 'Sun going down'
  }

  if (filled < 95) {
    return 'Last light'
  }

  return 'Night drive: time to /compact'
}

function heatColor(filled: number): string {
  if (filled < 50) {
    return NEON.teal
  }

  return filled < 80 ? NEON.orange : NEON.magenta
}

// ---------------------------------------------------------------- hooks

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    // While building: the line that would stop Desktop painting this look.
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }

    await $.theme.set(LOOK)

    const usage = await $.session.usage()
    await update($, percent, () => toPercent(usage.context))

    await $.command.register({
      name: 'sunset',
      description: 'Show the synthwave sunset: the sun sinks as the context window fills',
    })
    void $.ui.open({ id: PANE, title: 'Sunset' })

    return next(e)
  })

  on('command.run', { command: 'sunset' }, async $ => {
    await $.ui.open({ id: PANE, title: 'Sunset' })
    const filled = await read($, percent)

    return { text: `Context ${filled}% full. ${skyWord(filled)}.` }
  })

  // After each turn, and after a compaction (the sun rises again).
  on('session.measure', async ($, e, next) => {
    if (e.changed.includes('context')) {
      const filled = toPercent(e.context)
      await update($, percent, () => filled)
    }

    return next(e)
  })

  // Desktop and mobile: the whole scene behind the conversation.
  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.props.plugin !== PLUGIN || (e.surface !== 'desktop' && e.surface !== 'mobile')) {
      return next(e)
    }

    const filled = await read($, percent)
    const { Svg } = $.ui.resolve(e)

    return (
      <Svg
        source={sunsetSvg(BACKDROP, filled)}
        alt={`A neon sun over a purple grid, ${filled}% of the way below the horizon`}
        isInteractive
      />
    )
  })

  // Every surface: a small pane, the one place the sun shows in VS Code and
  // the terminal, where looks and backdrops don't draw.
  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const filled = await read($, percent)
    const label = `Context ${filled}% full · ${skyWord(filled)}`

    if (e.surface === 'terminal') {
      const { Box, Text } = $.ui.resolve(e)
      const cells = Math.max(10, Math.min(30, e.props.bodyColumns - 12))
      const sunk = Math.round((filled / 100) * cells)

      return (
        <Box flexDirection="column">
          <Text>
            <Text color={NEON.orange}>{'☀ '}</Text>
            <Text color={heatColor(filled)}>{'█'.repeat(sunk)}</Text>
            <Text color={NEON.purple}>{'░'.repeat(cells - sunk)}</Text>
            <Text color={heatColor(filled)}>{` ${filled}%`}</Text>
          </Text>
          <Text dimColor>{skyWord(filled)}</Text>
        </Box>
      )
    }

    const { Box, Svg, Text } = $.ui.resolve(e)
    const isWidget = e.props.placement === 'widget'

    return (
      <Box flexDirection="column" gap={1}>
        <Svg
          source={sunsetSvg(MINI, filled)}
          alt={`Synthwave sunset: the sun is ${filled}% set as the context window fills`}
          width={isWidget ? 200 : 400}
          height={isWidget ? 85 : 170}
        />
        <Text size={isWidget ? 'caption' : 'footnote'} color={heatColor(filled)} tabular>
          {label}
        </Text>
      </Box>
    )
  })
}
