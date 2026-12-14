/** Mao Mao, an original red panda mascot. */
export type Mood = 'happy' | 'cheer' | 'sad' | 'think' | 'wave' | 'sleep'

export function Mascot({ mood = 'happy', size = 96, className = '' }: { mood?: Mood; size?: number; className?: string }) {
  const eyesClosed = mood === 'cheer' || mood === 'sleep'
  return (
    <svg
      viewBox="0 0 140 140" width={size} height={size} className={`mascot mascot-${mood} ${className}`}
      role="img" aria-label="Mao Mao the red panda"
    >
      {/* tail peeking out */}
      <path d="M104 118 q30 -6 26 -34 q-2 -10 -10 -6 q4 22 -20 30 z" fill="#c9481f" />
      <path d="M121 92 q6 6 2 14 l-7 -2 q3 -6 -1 -10 z M126 104 q0 8 -6 12 l-5 -5 q4 -3 4 -8 z" fill="#3a1a12" />
      {/* body */}
      <ellipse cx="70" cy="118" rx="34" ry="20" fill="#3a1a12" />
      <ellipse cx="70" cy="110" rx="28" ry="14" fill="#c9481f" />
      {/* paws */}
      {mood === 'cheer' || mood === 'wave' ? (
        <>
          <ellipse className="paw-up" cx={mood === 'wave' ? 26 : 30} cy="60" rx="10" ry="13" fill="#2d140d" transform={mood === 'wave' ? 'rotate(-20 26 60)' : undefined} />
          {mood === 'cheer' && <ellipse className="paw-up" cx="110" cy="60" rx="10" ry="13" fill="#2d140d" />}
        </>
      ) : (
        <>
          <ellipse cx="50" cy="122" rx="10" ry="8" fill="#2d140d" />
          <ellipse cx="90" cy="122" rx="10" ry="8" fill="#2d140d" />
        </>
      )}
      {/* ears */}
      <path d="M28 38 q-6 -26 18 -22 q10 4 8 14 z" fill="#c9481f" stroke="#fff4e6" strokeWidth="4" strokeLinejoin="round" />
      <path d="M33 33 q-2 -12 10 -11 q4 3 3 8 z" fill="#3a1a12" />
      <path d="M112 38 q6 -26 -18 -22 q-10 4 -8 14 z" fill="#c9481f" stroke="#fff4e6" strokeWidth="4" strokeLinejoin="round" />
      <path d="M107 33 q2 -12 -10 -11 q-4 3 -3 8 z" fill="#3a1a12" />
      {/* head */}
      <ellipse cx="70" cy="62" rx="46" ry="38" fill="#d9572b" />
      {/* white face markings */}
      <ellipse cx="70" cy="80" rx="20" ry="14" fill="#fff4e6" />
      <ellipse cx="38" cy="74" rx="11" ry="9" fill="#fff4e6" />
      <ellipse cx="102" cy="74" rx="11" ry="9" fill="#fff4e6" />
      <ellipse cx="50" cy="44" rx="8" ry="5" fill="#fff4e6" />
      <ellipse cx="90" cy="44" rx="8" ry="5" fill="#fff4e6" />
      {/* tear marks */}
      <path d="M52 56 q-6 14 -2 26 l6 -2 q-2 -10 2 -22 z" fill="#8a2f15" />
      <path d="M88 56 q6 14 2 26 l-6 -2 q2 -10 -2 -22 z" fill="#8a2f15" />
      {/* eyes */}
      {eyesClosed ? (
        <>
          <path d="M47 58 q6 -7 12 0" stroke="#1b0b07" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M81 58 q6 -7 12 0" stroke="#1b0b07" strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <g className="eyes">
          <circle cx="53" cy="58" r="6.5" fill="#1b0b07" />
          <circle cx="87" cy="58" r="6.5" fill="#1b0b07" />
          <circle cx="55" cy="55.5" r="2.2" fill="#fff" />
          <circle cx="89" cy="55.5" r="2.2" fill="#fff" />
          {mood === 'sad' && (
            <>
              <path d="M44 48 l14 4" stroke="#1b0b07" strokeWidth="3" strokeLinecap="round" />
              <path d="M96 48 l-14 4" stroke="#1b0b07" strokeWidth="3" strokeLinecap="round" />
            </>
          )}
        </g>
      )}
      {/* nose + mouth */}
      <path d="M64 70 q6 -3 12 0 q-2 6 -6 7 q-4 -1 -6 -7 z" fill="#1b0b07" />
      {mood === 'sad' ? (
        <path d="M62 88 q8 -6 16 0" stroke="#1b0b07" strokeWidth="3" fill="none" strokeLinecap="round" />
      ) : mood === 'think' ? (
        <path d="M64 86 h12" stroke="#1b0b07" strokeWidth="3" strokeLinecap="round" />
      ) : mood === 'sleep' ? (
        <ellipse cx="70" cy="86" rx="3" ry="2.5" fill="#1b0b07" />
      ) : (
        <>
          <path d="M70 77 v4 M70 81 q-6 6 -11 1 M70 81 q6 6 11 1" stroke="#1b0b07" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          {mood === 'cheer' && <path d="M62 85 q8 9 16 0 z" fill="#e8475a" />}
        </>
      )}
      {/* blush */}
      <ellipse cx="40" cy="66" rx="5" ry="3" fill="#ff8a7a" opacity="0.55" />
      <ellipse cx="100" cy="66" rx="5" ry="3" fill="#ff8a7a" opacity="0.55" />
      {mood === 'sleep' && <text x="104" y="30" fontSize="16" fill="#ffc145" fontWeight="800">z</text>}
    </svg>
  )
}
