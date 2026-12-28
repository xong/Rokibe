/** Kibi, der kleine Eisvogel. Die Stimmung steuert CSS über data-mood. */
export function birdSvg(): string {
  return `<svg class="bird" viewBox="0 0 220 210" aria-hidden="true">
  <g class="b-all">
    <path class="b-tail" d="M52 138 L14 176 Q10 184 20 183 L40 178 L36 190 Q38 198 47 191 L84 164 Z" fill="#0b5f8a"/>
    <path d="M92 184 v14 M92 198 l-9 4 M92 198 l9 4 M118 184 v14 M118 198 l-9 4 M118 198 l9 4" stroke="#e2512f" stroke-width="6" stroke-linecap="round" fill="none"/>
    <path d="M46 118 C44 78 82 62 112 70 C148 76 160 108 154 138 C148 172 124 190 100 189 C68 188 48 158 46 118 Z" fill="#f58a3a"/>
    <path d="M76 180 C92 166 126 164 142 164 C130 182 114 190 100 189 C91 189 83 186 76 180 Z" fill="#ffb067"/>
    <g class="b-head">
      <path d="M58 74 C56 34 88 12 122 16 C154 20 172 44 170 74 C168 104 142 116 112 114 C82 112 60 102 58 74 Z" fill="#118fbe"/>
      <path d="M80 28 C70 18 58 16 50 20 C56 26 58 32 62 42 Z M94 18 C88 6 78 2 68 3 C74 10 76 16 80 26 Z" fill="#0b78a6"/>
      <g fill="#7fdcf0"><circle cx="84" cy="36" r="4"/><circle cx="102" cy="26" r="4"/><circle cx="121" cy="25" r="3.6"/><circle cx="74" cy="52" r="3.6"/><circle cx="94" cy="44" r="3.2"/><circle cx="112" cy="38" r="3"/></g>
      <path d="M84 92 C94 106 134 112 156 92 C158 104 138 120 112 119 C96 118 84 108 84 92 Z" fill="#fff8ec"/>
      <path d="M64 76 C70 66 92 66 98 78 C96 92 78 98 68 92 C64 88 63 82 64 76 Z" fill="#f58a3a"/>
      <path d="M60 92 C68 98 82 98 88 92 C88 106 76 112 66 108 C61 104 59 98 60 92 Z" fill="#fff8ec"/>
      <path class="b-beak-low" d="M160 82 L205 88 Q208 91 203 92 L162 94 Z" fill="#e2703a"/>
      <path class="b-beak-up" d="M160 68 Q188 72 212 86 Q214 90 208 90 L160 86 Z" fill="#2c3e50"/>
      <g class="b-eye"><circle cx="132" cy="66" r="15" fill="#fff"/><circle cx="135" cy="67" r="11.5" fill="#17202b"/><circle cx="139" cy="62" r="4.4" fill="#fff"/><circle cx="131" cy="72" r="2.2" fill="#fff"/></g>
      <path class="b-lid" d="M118 68 Q132 80 146 68" stroke="#0a4f73" stroke-width="5" fill="none" stroke-linecap="round"/>
      <ellipse cx="142" cy="90" rx="9" ry="5.5" fill="#ff9d8a" opacity=".75"/>
    </g>
    <path class="b-wing" d="M46 112 C58 96 88 102 98 122 C106 140 92 164 60 174 C52 176 48 172 50 166 C44 152 42 130 46 112 Z" fill="#0b78a6"/>
    <path class="b-wing" d="M58 122 q12 -6 22 6 M56 138 q14 -4 24 6 M56 154 q10 -2 18 2" stroke="#7fdcf0" stroke-width="4.5" fill="none" stroke-linecap="round"/>
  </g></svg>`;
}

export type Mood = 'ruhig' | 'spricht' | 'jubelt' | 'schlaeft';
