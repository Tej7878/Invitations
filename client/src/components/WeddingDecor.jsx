export function ToranGarland() {
  return (
    <div className="wedding-toran" aria-hidden="true">
      <svg viewBox="0 0 1200 54" preserveAspectRatio="none" className="toran-svg">
        <defs>
          <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#d4a84f" />
            <stop offset="50%" stopColor="#f5dc96" />
            <stop offset="100%" stopColor="#c79538" />
          </linearGradient>
        </defs>
        {/* Scalloped marigold & mango-leaf garland */}
        {Array.from({ length: 12 }).map((_, i) => {
          const x = i * 100
          return (
            <g key={i}>
              <path
                d={`M ${x} 2 Q ${x + 50} 34 ${x + 100} 2`}
                fill="none"
                stroke="url(#goldGrad)"
                strokeWidth="2.5"
              />
              {/* Leaves */}
              <ellipse cx={x + 25} cy={14} rx="4" ry="9" fill="#2f7d4d" transform={`rotate(-20 ${x + 25} 14)`} />
              <ellipse cx={x + 75} cy={14} rx="4" ry="9" fill="#2f7d4d" transform={`rotate(20 ${x + 75} 14)`} />
              {/* Marigold flower */}
              <circle cx={x + 50} cy={18} r="9" fill="#f59e0b" />
              <circle cx={x + 50} cy={18} r="5.5" fill="#fbbf24" />
              <circle cx={x + 50} cy={18} r="2.5" fill="#b45309" />
              {/* Hanging bell/tassel */}
              <line x1={x + 50} y1={27} x2={x + 50} y2={40} stroke="#e6c36e" strokeWidth="1.5" />
              <circle cx={x + 50} cy={43} r="3.5" fill="#dc2626" />
              <circle cx={x + 100} cy={6} r="4.5" fill="#fef08a" />
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export function FloralCorner({ position = 'top-right' }) {
  return (
    <svg
      className={`floral-corner ${position}`}
      viewBox="0 0 90 90"
      aria-hidden="true"
    >
      <g fill="none" stroke="none">
        {/* Leaves */}
        <path d="M78 12 C62 12 52 24 58 34 C68 32 78 22 78 12 Z" fill="#4f8a65" opacity="0.45" />
        <path d="M52 8 C42 18 42 30 52 34 C58 26 58 14 52 8 Z" fill="#639f78" opacity="0.4" />
        <path d="M82 40 C70 36 60 44 62 54 C72 54 80 48 82 40 Z" fill="#4f8a65" opacity="0.4" />
        {/* Rose / Lotus petals */}
        <circle cx="64" cy="26" r="13" fill="#be185d" opacity="0.22" />
        <circle cx="64" cy="26" r="9" fill="#e11d48" opacity="0.3" />
        <circle cx="64" cy="26" r="4.5" fill="#f59e0b" opacity="0.7" />
        {/* Small buds */}
        <circle cx="40" cy="18" r="4" fill="#d97706" opacity="0.45" />
        <circle cx="72" cy="50" r="3.5" fill="#be185d" opacity="0.35" />
        {/* Gold swirl */}
        <path d="M22 10 Q42 8 54 22" stroke="#c89b3c" strokeWidth="1.4" opacity="0.55" strokeLinecap="round" />
        <path d="M80 68 Q78 48 66 38" stroke="#c89b3c" strokeWidth="1.4" opacity="0.55" strokeLinecap="round" />
      </g>
    </svg>
  )
}

export function LotusDivider() {
  return (
    <div className="lotus-divider" aria-hidden="true">
      <span className="lotus-line" />
      <svg viewBox="0 0 64 32" width="44" height="22">
        <path d="M32 4 C26 14 26 24 32 28 C38 24 38 14 32 4 Z" fill="#9d174d" opacity="0.8" />
        <path d="M32 28 C22 26 16 18 18 10 C25 14 29 20 32 28 Z" fill="#be185d" opacity="0.65" />
        <path d="M32 28 C42 26 48 18 46 10 C39 14 35 20 32 28 Z" fill="#be185d" opacity="0.65" />
        <path d="M32 28 C18 28 10 23 8 17 C16 18 24 22 32 28 Z" fill="#d97706" opacity="0.55" />
        <path d="M32 28 C46 28 54 23 56 17 C48 18 40 22 32 28 Z" fill="#d97706" opacity="0.55" />
      </svg>
      <span className="lotus-line" />
    </div>
  )
}

export function RoyalElephant({ flip = false }) {
  return (
    <svg
      viewBox="0 0 120 96"
      className={`royal-elephant ${flip ? 'flip' : ''}`}
      aria-hidden="true"
    >
      {/* Shadow */}
      <ellipse cx="60" cy="88" rx="36" ry="5" fill="#7d1f3c" opacity="0.14" />
      {/* Back legs */}
      <rect x="34" y="58" width="12" height="26" rx="5" fill="#6d6475" />
      <rect x="66" y="58" width="12" height="26" rx="5" fill="#6d6475" />
      {/* Body */}
      <ellipse cx="56" cy="50" rx="28" ry="20" fill="#857b8e" />
      {/* Front legs */}
      <rect x="42" y="60" width="12" height="26" rx="5" fill="#857b8e" />
      <rect x="74" y="60" width="12" height="26" rx="5" fill="#857b8e" />
      {/* Gold anklets */}
      <rect x="41" y="79" width="14" height="3" rx="1.5" fill="#eab308" />
      <rect x="73" y="79" width="14" height="3" rx="1.5" fill="#eab308" />
      {/* Royal Jhul (saddle blanket) */}
      <path d="M36 36 Q56 30 74 38 L72 60 Q54 64 38 58 Z" fill="#9f1239" stroke="#f5c451" strokeWidth="2" />
      <circle cx="55" cy="48" r="5" fill="#fbbf24" />
      <circle cx="46" cy="47" r="2.2" fill="#fde68a" />
      <circle cx="64" cy="47" r="2.2" fill="#fde68a" />
      {/* Tail */}
      <path d="M28 48 Q20 56 23 66" fill="none" stroke="#6d6475" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="23" cy="67" r="2.5" fill="#dc2626" />
      {/* Head & Ear */}
      <circle cx="82" cy="40" r="15" fill="#857b8e" />
      <ellipse cx="73" cy="42" rx="8" ry="11" fill="#9b90a4" stroke="#f5c451" strokeWidth="1.2" />
      {/* Animated Trunk */}
      <g className="elephant-trunk">
        <path
          d="M92 43 Q106 46 106 32 Q106 24 100 24"
          fill="none"
          stroke="#857b8e"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <circle cx="100" cy="24" r="3.5" fill="#f59e0b" />
      </g>
      {/* Tusk & Eye */}
      <path d="M89 48 Q97 52 98 46" fill="none" stroke="#fef9c3" strokeWidth="3" strokeLinecap="round" />
      <circle cx="86" cy="37" r="2" fill="#1f1726" />
      {/* Crown & Tilak */}
      <path d="M74 26 L78 17 L82 23 L86 16 L90 26 Z" fill="#f5c451" stroke="#b45309" strokeWidth="1" />
      <circle cx="88" cy="32" r="2" fill="#dc2626" />
    </svg>
  )
}

export function WeddingProcessionBanner() {
  return (
    <div className="wedding-procession" aria-hidden="true">
      <div className="procession-side">
        <RoyalElephant />
      </div>

      <div className="sticker-parade">
        {/* Mangal Kalash Sticker */}
        <div className="wedding-sticker" title="Mangal Kalash">
          <svg viewBox="0 0 48 48" width="34" height="34">
            <path d="M16 18 Q24 8 32 18" fill="#15803d" />
            <path d="M12 20 Q24 10 36 20" fill="#22c55e" opacity="0.8" />
            <circle cx="24" cy="14" r="6" fill="#92400e" />
            <path d="M15 22 L33 22 L30 39 Q24 43 18 39 Z" fill="#d97706" stroke="#fde68a" strokeWidth="1.5" />
            <path d="M21 30 L27 30 M24 27 L24 33" stroke="#991b1b" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span>કળશ</span>
        </div>

        {/* Flickering Diya Sticker */}
        <div className="wedding-sticker" title="Shubh Diya">
          <svg viewBox="0 0 48 48" width="34" height="34">
            <path className="diya-flame" d="M24 8 Q30 16 24 23 Q18 16 24 8 Z" fill="#fbbf24" stroke="#ea580c" strokeWidth="1" />
            <path d="M10 26 Q24 30 38 26 Q34 38 24 38 Q14 38 10 26 Z" fill="#b45309" stroke="#fcd34d" strokeWidth="1.5" />
          </svg>
          <span>દીવો</span>
        </div>

        <div className="procession-center-text">
          <span className="petal-sparkle">🌸</span>
          <b>શુભ લગ્ન પ્રસંગ</b>
          <span className="petal-sparkle">🌸</span>
        </div>

        {/* Shehnai / Dhol Sticker */}
        <div className="wedding-sticker" title="Wedding Dhol">
          <svg viewBox="0 0 48 48" width="34" height="34">
            <ellipse cx="24" cy="24" rx="14" ry="10" fill="#be123c" stroke="#fbbf24" strokeWidth="1.8" />
            <ellipse cx="11" cy="24" rx="4" ry="10" fill="#fef3c7" stroke="#d97706" strokeWidth="1.2" />
            <ellipse cx="37" cy="24" rx="4" ry="10" fill="#fef3c7" stroke="#d97706" strokeWidth="1.2" />
            <path d="M14 15 L20 33 M24 14 L30 33 M33 15 L26 33" stroke="#fde68a" strokeWidth="1.3" />
          </svg>
          <span>ઢોલ</span>
        </div>

        {/* Varmala Garland Sticker */}
        <div className="wedding-sticker" title="Varmala">
          <svg viewBox="0 0 48 48" width="34" height="34">
            <path d="M12 12 Q24 40 36 12" fill="none" stroke="#16a34a" strokeWidth="3" />
            <circle cx="15" cy="18" r="4" fill="#f43f5e" />
            <circle cx="20" cy="26" r="4" fill="#f59e0b" />
            <circle cx="24" cy="29" r="4.5" fill="#e11d48" />
            <circle cx="28" cy="26" r="4" fill="#f59e0b" />
            <circle cx="33" cy="18" r="4" fill="#f43f5e" />
          </svg>
          <span>વરમાળા</span>
        </div>
      </div>

      <div className="procession-side">
        <RoyalElephant flip />
      </div>
    </div>
  )
}
