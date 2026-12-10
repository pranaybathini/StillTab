import type { ComponentType, ReactNode } from 'react'

/**
 * Small still pictures of each game for the room's tiles, drawn as simple shapes. They are decoration only (aria-hidden by
 * the tile) and use the live theme colours, so they follow the user's accent and light or dark.
 */
const A = 'var(--st-accent, #a9c98a)'
const F = 'var(--st-fg, #f2f1ec)'
const M = 'color-mix(in oklab, var(--st-fg, #f2f1ec) 28%, transparent)'
const S = 'color-mix(in oklab, var(--st-fg, #f2f1ec) 14%, transparent)'
const RED = '#e0685a'
const BLUE = '#6fc1d6'
const GOLD = '#e6cf6b'
const PINK = '#d98fa8'
const ORANGE = '#e8a65a'
const GREEN = '#6aa564'

const Svg = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 100 100" className="size-full" fill="none" role="presentation">
    {children}
  </svg>
)

export const SnakePreview = () => (
  <Svg>
    <rect x="6" y="6" width="88" height="88" rx="10" fill={S} />
    <path d="M18 70 H54 V42 H30 V24 H78" stroke={A} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="78" cy="24" r="2" fill="#10150c" />
    <circle cx="74" cy="76" r="6" fill={RED} />
  </Svg>
)

export const MinesPreview = () => (
  <Svg>
    {Array.from({ length: 16 }, (_, i) => {
      const r = Math.floor(i / 4)
      const c = i % 4
      const open = [0, 1, 4, 5, 8].includes(i)
      return (
        <g key={i}>
          <rect x={10 + c * 20} y={10 + r * 20} width="18" height="18" rx="4" fill={open ? S : M} />
          {open && i === 5 && (
            <text x={19 + c * 20} y={24 + r * 20} fontSize="12" fill={BLUE} textAnchor="middle" fontWeight="700">
              1
            </text>
          )}
          {i === 10 && <path d="M52 56 v10 M52 56 l9 3 l-9 3" stroke={RED} strokeWidth="3" strokeLinecap="round" />}
        </g>
      )
    })}
  </Svg>
)

export const MemoryPreview = () => (
  <Svg>
    {Array.from({ length: 12 }, (_, i) => {
      const r = Math.floor(i / 4)
      const c = i % 4
      const face = [1, 6].includes(i)
      return (
        <g key={i}>
          <rect x={9 + c * 22} y={14 + r * 25} width="19" height="22" rx="4" fill={face ? '#f6efe0' : M} />
          {face && <circle cx={18.5 + c * 22} cy={25 + r * 25} r="5" fill={i === 1 ? RED : BLUE} />}
        </g>
      )
    })}
  </Svg>
)

export const TttPreview = () => (
  <Svg>
    <path d="M38 14 V86 M62 14 V86 M14 38 H86 M14 62 H86" stroke={M} strokeWidth="4" strokeLinecap="round" />
    <path d="M20 20 L32 32 M32 20 L20 32 M44 44 L56 56 M56 44 L44 56" stroke={A} strokeWidth="5" strokeLinecap="round" />
    <circle cx="50" cy="26" r="7" stroke={F} strokeWidth="4" />
    <circle cx="26" cy="50" r="7" stroke={F} strokeWidth="4" />
  </Svg>
)

export const DinoPreview = () => (
  <Svg>
    <path d="M6 78 H94" stroke={M} strokeWidth="3" />
    <path d="M30 78 V50 h10 V38 h16 v12 h-8 v10 h-6 v18 z" fill={A} transform="translate(-4 -6)" />
    <rect x="70" y="52" width="8" height="26" rx="2" fill={GREEN} />
    <rect x="63" y="60" width="7" height="4" rx="2" fill={GREEN} />
    <circle cx="86" cy="26" r="6" fill={GOLD} />
  </Svg>
)

export const FlapPreview = () => (
  <Svg>
    <rect x="62" y="0" width="16" height="36" rx="3" fill={GREEN} />
    <rect x="62" y="66" width="16" height="34" rx="3" fill={GREEN} />
    <circle cx="30" cy="52" r="11" fill={GOLD} />
    <circle cx="34" cy="49" r="2.4" fill="#222" />
    <path d="M40 54 l9 2 l-9 3 z" fill={ORANGE} />
    <path d="M24 56 q-6 -4 -9 2" stroke={F} strokeWidth="3" strokeLinecap="round" />
  </Svg>
)

export const BricksPreview = () => (
  <Svg>
    {[RED, ORANGE, GOLD].flatMap((c, r) =>
      Array.from({ length: 5 }, (_, i) => <rect key={`${r}${i}`} x={8 + i * 17.6} y={12 + r * 12} width="16" height="9" rx="2" fill={c} />),
    )}
    <circle cx="58" cy="62" r="4.5" fill={F} />
    <rect x="34" y="82" width="32" height="6" rx="3" fill={A} />
  </Svg>
)

export const InvadersPreview = () => (
  <Svg>
    {[0, 1, 2].map((i) => (
      <g key={i} transform={`translate(${14 + i * 28} 18)`} fill={i === 1 ? A : PINK}>
        <rect x="2" y="4" width="16" height="9" rx="2" />
        <rect x="0" y="9" width="4" height="6" rx="1" />
        <rect x="16" y="9" width="4" height="6" rx="1" />
        <rect x="5" y="0" width="3" height="5" />
        <rect x="12" y="0" width="3" height="5" />
      </g>
    ))}
    <rect x="49" y="50" width="3" height="10" rx="1.5" fill={GOLD} />
    <path d="M50 70 l9 16 h-18 z" fill={F} />
  </Svg>
)

export const AsteroidsPreview = () => (
  <Svg>
    <path d="M18 30 l10 -8 l14 4 l6 12 l-8 12 l-14 -2 z" stroke={F} strokeWidth="3" strokeLinejoin="round" />
    <path d="M66 62 l12 -6 l10 8 l-4 12 l-14 2 z" stroke={F} strokeWidth="3" strokeLinejoin="round" />
    <path d="M46 78 l-8 14 l8 -4 l8 4 z" fill={A} transform="rotate(-24 46 84)" />
    <circle cx="74" cy="24" r="2" fill={GOLD} />
  </Svg>
)

export const BlocksPreview = () => {
  const blocks: [number, number, string][] = [
    [3, 8, BLUE],
    [4, 8, BLUE],
    [5, 8, BLUE],
    [6, 8, BLUE],
    [0, 7, PINK],
    [1, 7, PINK],
    [1, 6, PINK],
    [2, 7, GOLD],
    [2, 6, GOLD],
    [3, 7, GREEN],
    [7, 7, RED],
    [8, 7, RED],
    [7, 8, ORANGE],
    [8, 8, ORANGE],
    [0, 8, GREEN],
    [1, 8, GREEN],
    [2, 8, GREEN],
    [9, 8, BLUE],
    [9, 7, BLUE],
  ]
  return (
    <Svg>
      {blocks.map(([c, r, f], i) => (
        <rect key={i} x={6 + c * 9} y={6 + r * 9} width="8" height="8" rx="2" fill={f} />
      ))}
      <rect x="42" y="6" width="8" height="8" rx="2" fill={A} />
      <rect x="42" y="15" width="8" height="8" rx="2" fill={A} />
      <rect x="51" y="15" width="8" height="8" rx="2" fill={A} />
      <rect x="33" y="15" width="8" height="8" rx="2" fill={A} />
    </Svg>
  )
}

export const ChessPreview = () => (
  <Svg>
    {Array.from({ length: 16 }, (_, i) => {
      const r = Math.floor(i / 4)
      const c = i % 4
      return <rect key={i} x={10 + c * 20} y={10 + r * 20} width="20" height="20" fill={(r + c) % 2 ? '#6e8a6a' : '#dfe4d2'} />
    })}
    <text x="30" y="44" fontSize="22" textAnchor="middle" fill="#1d201c">
      ♞
    </text>
    <text x="70" y="64" fontSize="22" textAnchor="middle" fill="#fbf8ee" stroke="#1d201c" strokeWidth="0.6">
      ♛
    </text>
    <text x="50" y="84" fontSize="20" textAnchor="middle" fill="#fbf8ee" stroke="#1d201c" strokeWidth="0.6">
      ♙
    </text>
  </Svg>
)

export const CheckersPreview = () => (
  <Svg>
    {Array.from({ length: 16 }, (_, i) => {
      const r = Math.floor(i / 4)
      const c = i % 4
      return <rect key={i} x={10 + c * 20} y={10 + r * 20} width="20" height="20" fill={(r + c) % 2 ? '#6e8a6a' : '#dfe4d2'} />
    })}
    <circle cx="30" cy="30" r="7" fill="#2a2d28" />
    <circle cx="70" cy="30" r="7" fill="#2a2d28" />
    <circle cx="50" cy="50" r="7" fill="#f6efe0" />
    <circle cx="30" cy="70" r="7" fill="#f6efe0" />
    <circle cx="70" cy="70" r="7" fill="#f6efe0" stroke={GOLD} strokeWidth="2.5" />
  </Svg>
)

export const SolitairePreview = () => (
  <Svg>
    {[0, 1, 2].map((i) => (
      <g key={i}>
        <rect x={12 + i * 26} y={16} width="22" height="30" rx="4" fill={i === 0 ? A : M} opacity={i === 0 ? 0.6 : 1} />
      </g>
    ))}
    <rect x="12" y="52" width="22" height="34" rx="4" fill="#f6efe0" />
    <text x="16" y="66" fontSize="11" fill={RED} fontWeight="700">
      Q♥
    </text>
    <rect x="38" y="52" width="22" height="34" rx="4" fill="#f6efe0" />
    <text x="42" y="66" fontSize="11" fill="#232622" fontWeight="700">
      K♠
    </text>
    <rect x="64" y="52" width="22" height="34" rx="4" fill="#f6efe0" />
    <text x="68" y="66" fontSize="11" fill={RED} fontWeight="700">
      A♦
    </text>
  </Svg>
)

export const MazePreview = () => (
  <Svg>
    <path
      d="M10 10 H90 V90 H10 Z M10 34 H60 M34 34 V62 M60 58 H90 M34 62 H62 V80"
      stroke={A}
      strokeOpacity="0.55"
      strokeWidth="6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {[22, 46, 70].map((x) => (
      <circle key={x} cx={x} cy="22" r="2.4" fill={F} />
    ))}
    <path d="M30 48 a10 10 0 1 1 0.1 0 l-10 -4 z" fill={GOLD} transform="translate(8 8)" />
    <path d="M70 76 a8 8 0 0 1 16 0 v10 l-4 -3 l-4 3 l-4 -3 l-4 3 z" fill={RED} />
  </Svg>
)

export const NonogramPreview = () => {
  const on = [0, 1, 5, 6, 7, 9, 12, 13, 14, 15, 18, 19, 21, 22, 23, 24]
  return (
    <Svg>
      {Array.from({ length: 25 }, (_, i) => (
        <rect key={i} x={22 + (i % 5) * 14} y={22 + Math.floor(i / 5) * 14} width="12" height="12" rx="2" fill={on.includes(i) ? A : S} />
      ))}
      {[[3], [2, 1], [5], [1, 2], [4]].map((c, i) => (
        <text key={i} x={12} y={32 + i * 14} fontSize="8" fill={F} textAnchor="middle">
          {c.join(' ')}
        </text>
      ))}
    </Svg>
  )
}

export const KakuroPreview = () => (
  <Svg>
    {Array.from({ length: 16 }, (_, i) => {
      const r = Math.floor(i / 4)
      const c = i % 4
      const white = r > 0 && c > 0
      return (
        <g key={i}>
          <rect x={10 + c * 20} y={10 + r * 20} width="19" height="19" rx="3" fill={white ? '#f6efe0' : M} />
          {white && [5, 6, 9, 10, 11].includes(i) && (
            <text x={19.5 + c * 20} y={25 + r * 20} fontSize="12" fill="#232622" fontWeight="700" textAnchor="middle">
              {[3, 1, 2, 4, 5][[5, 6, 9, 10, 11].indexOf(i)]}
            </text>
          )}
        </g>
      )
    })}
    <text x="52" y="22" fontSize="8" fill={F}>
      12
    </text>
    <text x="14" y="52" fontSize="8" fill={F}>
      7
    </text>
  </Svg>
)

export const SimonPreview = () => (
  <Svg>
    <rect x="12" y="12" width="35" height="35" rx="10" fill={RED} opacity="0.5" />
    <rect x="53" y="12" width="35" height="35" rx="10" fill={BLUE} />
    <rect x="12" y="53" width="35" height="35" rx="10" fill={GOLD} opacity="0.5" />
    <rect x="53" y="53" width="35" height="35" rx="10" fill={GREEN} opacity="0.5" />
  </Svg>
)

export const ReactionPreview = () => (
  <Svg>
    <rect x="10" y="22" width="80" height="56" rx="12" fill="#3fa65b" />
    <path d="M52 30 l-14 24 h12 l-4 18 l18 -26 h-12 z" fill="#fbf8ee" />
  </Svg>
)

export const PatternPreview = () => (
  <Svg>
    {Array.from({ length: 16 }, (_, i) => (
      <rect
        key={i}
        x={10 + (i % 4) * 20}
        y={10 + Math.floor(i / 4) * 20}
        width="18"
        height="18"
        rx="5"
        fill={[1, 6, 11, 12].includes(i) ? A : S}
      />
    ))}
  </Svg>
)

export const GolfPreview = () => (
  <Svg>
    <rect x="6" y="14" width="88" height="72" rx="10" fill="#4b7f49" />
    <rect x="44" y="14" width="10" height="38" fill="#6b5a45" />
    <rect x="60" y="62" width="26" height="18" rx="3" fill="#d8c58a" />
    <circle cx="22" cy="68" r="4.5" fill="#fbf8ee" />
    <path d="M26 66 L40 58" stroke="#fbf8ee" strokeWidth="2" strokeDasharray="3 4" />
    <circle cx="78" cy="32" r="6" fill="#101310" />
    <path d="M78 32 V16" stroke="#fbf8ee" strokeWidth="2" />
    <rect x="78" y="16" width="9" height="6" fill={RED} />
  </Svg>
)

export const PoolPreview = () => (
  <Svg>
    <rect x="6" y="20" width="88" height="60" rx="8" fill="#5a3a26" />
    <rect x="12" y="26" width="76" height="48" rx="3" fill="#2f6b4f" />
    {[
      [12, 26],
      [88, 26],
      [12, 74],
      [88, 74],
    ].map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r="5" fill="#0d0f0d" />
    ))}
    <circle cx="28" cy="50" r="5" fill="#f4f1e6" />
    {[
      [64, 50, GOLD],
      [71, 46, BLUE],
      [71, 54, RED],
      [78, 42, ORANGE],
    ].map(([x, y, f], i) => (
      <circle key={i} cx={x as number} cy={y as number} r="5" fill={f as string} />
    ))}
    <path d="M10 50 H22" stroke="#d9b27c" strokeWidth="3" strokeLinecap="round" />
  </Svg>
)

export const BowlingPreview = () => (
  <Svg>
    <path d="M30 8 H70 L84 96 H16 Z" fill="#c9a56a" />
    {[
      [50, 18],
      [44, 27],
      [56, 27],
      [38, 36],
      [50, 36],
      [62, 36],
    ].map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r="4.2" fill="#f6efe0" stroke={RED} strokeWidth="1.4" />
    ))}
    <circle cx="50" cy="82" r="8" fill="#2d4a8a" />
    <circle cx="47" cy="79" r="1.5" fill="#9db6ec" />
  </Svg>
)

export const HopPreview = () => (
  <Svg>
    <rect x="14" y="78" width="34" height="8" rx="4" fill={A} />
    <rect x="58" y="56" width="30" height="8" rx="4" fill={ORANGE} />
    <rect x="22" y="36" width="30" height="8" rx="4" fill={A} />
    <rect x="62" y="14" width="26" height="8" rx="4" fill={A} />
    <rect x="30" y="52" width="16" height="16" rx="6" fill={F} />
    <rect x="38" y="57" width="3" height="3" fill="#10150c" />
    <path d="M38 74 v-4" stroke={M} strokeWidth="2" strokeLinecap="round" />
  </Svg>
)

export const CrossPreview = () => (
  <Svg>
    <rect x="0" y="8" width="100" height="24" fill="#3b3e3c" />
    <rect x="0" y="32" width="100" height="22" fill="#3d6f93" />
    <rect x="0" y="54" width="100" height="46" fill="#5a8a54" />
    <rect x="12" y="14" width="26" height="12" rx="4" fill={RED} />
    <rect x="58" y="14" width="22" height="12" rx="4" fill={BLUE} />
    <rect x="24" y="36" width="36" height="14" rx="6" fill="#8a6a45" />
    <rect x="68" y="36" width="24" height="14" rx="6" fill="#8a6a45" />
    <rect x="42" y="68" width="16" height="16" rx="5" fill="#fbf8ee" />
    <rect x="52" y="72" width="3" height="3" fill="#222" />
  </Svg>
)

/** Previews by game id, for games that have no live board render of their own. */
export const STILL_PREVIEWS: Record<string, ComponentType> = {
  snake: SnakePreview,
  mines: MinesPreview,
  memory: MemoryPreview,
  ttt: TttPreview,
  dino: DinoPreview,
  flap: FlapPreview,
  bricks: BricksPreview,
  invaders: InvadersPreview,
  asteroids: AsteroidsPreview,
  blocks: BlocksPreview,
  chess: ChessPreview,
  checkers: CheckersPreview,
  solitaire: SolitairePreview,
  maze: MazePreview,
  nonogram: NonogramPreview,
  kakuro: KakuroPreview,
  simon: SimonPreview,
  reaction: ReactionPreview,
  pattern: PatternPreview,
  golf: GolfPreview,
  pool: PoolPreview,
  bowling: BowlingPreview,
  hop: HopPreview,
  cross: CrossPreview,
}
