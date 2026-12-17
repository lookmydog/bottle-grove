export const NEST_PATHS = {
  lantern: 'M 118 221 C 146 155, 250 137, 298 207',
  eave: 'M 118 221 C 103 202, 81 208, 72 240',
  cloud: 'M 118 221 C 142 176, 176 170, 209 210',
  crown: 'M 118 221 C 180 155, 272 97, 352 142'
} as const;
// Shared endpoints keep each leg joined to the next waypoint.
export const SEED_PATHS = {
  direct: NEST_PATHS.lantern,
  eave: 'M 118 221 C 165 164, 171 216, 119 228 Q 97 231, 72 240',
  cloudApproach: NEST_PATHS.cloud,
  cloudCross: 'M 209 210 C 229 181, 265 204, 298 207',
  cloudTurn: 'M 209 210 C 240 177, 267 208, 209 210',
  crownApproach: NEST_PATHS.crown,
  crownDown: 'M 352 142 C 376 144, 363 176, 330 185 Q 309 193, 298 207',
} as const;

export const NEST_SCENE = `
<svg class="bg-nest-scene" viewBox="0 0 400 366" aria-hidden="true">
 <defs>
  <linearGradient id="cnSky" x2="0%" y2="100%" gradientUnits="objectBoundingBox">
   <stop stop-color="#1a3558"/><stop offset=".54" stop-color="#557a87"/><stop offset="1" stop-color="#776c88"/>
  </linearGradient>
  <radialGradient id="cnDawn"><stop stop-color="#fde1af" stop-opacity=".95"/><stop offset="1" stop-color="#e7b8a0" stop-opacity="0"/></radialGradient>
  <linearGradient id="cnStone" x2="0%" y2="100%" gradientUnits="objectBoundingBox">
   <stop stop-color="#5a7d73"/><stop offset="1" stop-color="#233950"/>
  </linearGradient>
  <linearGradient id="cnLichen" x2="0%" y2="100%" gradientUnits="objectBoundingBox">
   <stop stop-color="#91aa79"/><stop offset="1" stop-color="#40695c"/>
  </linearGradient>
  <radialGradient id="cnLight"><stop stop-color="#ffdb8a" stop-opacity=".5"/><stop offset="1" stop-color="#ffd784" stop-opacity="0"/></radialGradient>
  <linearGradient id="cnLeaf" x2="0%" y2="100%" gradientUnits="objectBoundingBox">
   <stop stop-color="#d4da93"/><stop offset="1" stop-color="#5f967e"/>
  </linearGradient>
  <linearGradient id="cnMist" x2="0%" y2="100%" gradientUnits="objectBoundingBox">
   <stop stop-color="#e6e9dc" stop-opacity="0"/><stop offset=".4" stop-color="#e5e8e7" stop-opacity=".4"/><stop offset="1" stop-color="#97aebd" stop-opacity="0"/>
  </linearGradient>
 </defs>
 <rect width="400" height="366" fill="url(#cnSky)"/>
 <ellipse cx="260" cy="121" rx="145" ry="118" fill="url(#cnDawn)" opacity=".52"/>
 <circle cx="228" cy="87" r="25" fill="#f2d8a8" opacity=".25"/>
 <circle cx="228" cy="87" r="18" fill="#fcebc1" opacity=".81"/>
 <path d="M0 222L25 195 47 196 83 170 93 191 119 179 162 215 190 198 222 219 254 187 287 208 322 182 361 203 400 182V366H0Z" fill="#4a697e" opacity=".58"/>
 <path d="M0 258L27 243 57 252 107 215 131 232 166 210 198 236 228 223 259 244 293 218 324 238 357 221 400 244V366H0Z" fill="#385469" opacity=".72"/>
 <g class="bg-nest-cloud">
  <path d="M-34 128Q22 111 63 122Q91 128 126 116Q143 113 163 126Q180 135 225 127Q257 120 288 134L329 146H-34Z" fill="#fbf2dc" opacity=".15"/>
  <path d="M140 264Q173 236 203 256Q220 261 242 250Q261 239 294 246Q321 252 365 242L422 275H140Z" fill="#d0dce1" opacity=".22"/>
  <path d="M-27 303Q11 282 63 290T164 289Q211 276 244 296T334 298L433 338H-27Z" fill="url(#cnMist)"/>
 </g>
 <path d="M0 247Q34 227 66 231T118 232Q146 229 149 247L132 272 118 290 115 319 88 342 67 351 41 339 29 317 0 319Z" fill="url(#cnStone)" stroke="#597f76" stroke-width="1.3"/>
 <path d="M0 246Q36 225 67 230Q101 238 119 231Q141 228 149 246Q125 257 112 252L88 258 72 252 55 259 31 250 0 256Z" fill="url(#cnLichen)"/>
 <path d="M16 262L38 281 62 279 65 307 83 330M117 264L99 276 97 294M28 315L50 318M124 252L111 260" fill="none" stroke="#99aba0" opacity=".43" stroke-width="1.2"/>
 <path d="M271 224Q304 217 337 217Q373 213 400 196V302L382 320 360 326 343 344 315 329 300 315 295 280 275 264 262 241Z" fill="url(#cnStone)" stroke="#597f76" stroke-width="1.3"/>
 <path d="M263 240Q280 220 312 219Q360 222 400 195V221L372 231 345 227 321 237 304 232 289 240Z" fill="url(#cnLichen)"/>
 <path d="M285 246L307 254 312 280 336 300 344 326M390 236L369 248 368 280 355 293M397 279L389 297 375 303" fill="none" stroke="#9eaaa3" opacity=".43" stroke-width="1.2"/>
 <g stroke-linecap="round">
  <path d="M52 237Q56 199 44 145Q38 126 40 106M48 170Q32 151 18 149M47 198Q71 180 111 196Q123 201 127 211" fill="none" stroke="#383d39" stroke-width="10"/>
  <path d="M53 214Q55 193 44 151M53 199Q76 184 111 199M47 172Q35 152 23 151" fill="none" stroke="#837358" stroke-width="2"/>
  <path d="M19 105Q11 87 29 77Q36 61 57 68Q79 66 91 88Q102 92 99 108Q86 125 65 119Q49 130 40 119Q20 125 19 105Z" fill="#456c5e" stroke="#7d9c79"/>
  <path d="M27 91Q43 77 65 82T88 93M35 105Q51 98 74 102" fill="none" stroke="#a6bc8a" opacity=".56" stroke-width="2"/>
  <path d="M360 217Q350 197 355 172Q359 157 372 146M357 194Q338 174 317 177M348 211Q319 197 286 214" fill="none" stroke="#4e4c40" stroke-width="8"/>
  <path d="M360 216Q352 197 356 180M347 211Q313 200 292 213" fill="none" stroke="#a59063" stroke-width="1.8"/>
  <path d="M327 144Q326 128 343 119Q357 105 379 110Q391 109 400 120V157Q379 169 365 160Q348 168 337 156Z" fill="#476f61" stroke="#89a480"/>
  <path d="M339 137Q349 121 372 125M346 147Q365 143 385 143" fill="none" stroke="#a2b78d" opacity=".52" stroke-width="1.8"/>
 </g>
 <g class="bg-nest-eave">
  <ellipse cx="69" cy="247" rx="22" ry="5" fill="#3c6256"/>
  <path d="M51 226H87V246H51Z" fill="#886b52" stroke="#4a5046" stroke-width="1.5"/>
  <path d="M45 228L70 208 95 229 86 229 69 217 52 230Z" fill="#bd9172" stroke="#584e43" stroke-width="1.5"/>
  <path d="M45 227L70 208 92 227" fill="none" stroke="#d1ae83" stroke-width="1.8"/>
  <rect x="64" y="231" width="13" height="15" rx="4" fill="#3b5046" stroke="#be946d"/>
  <rect x="81" y="231" width="4" height="6" rx="1" fill="#f6cf84"/>
 </g>
 <g class="bg-nest-lantern">
  <circle cx="313" cy="202" r="29" fill="url(#cnLight)"/>
  <path d="M326 215V179Q326 171 316 171H310V184" fill="none" stroke="#4c574b" stroke-width="3" stroke-linecap="round"/>
  <rect x="304" y="185" width="13" height="17" rx="3" fill="#f6c778" stroke="#805b4c" stroke-width="1.5"/>
  <path d="M301 185L310 180 320 185M303 202H318" fill="none" stroke="#dba76e" stroke-width="2" stroke-linecap="round"/>
  <path d="M309 189V198" stroke="#fff1a9" stroke-width="2" stroke-linecap="round"/>
 </g>
 <path d="M0 342Q78 321 135 337T248 327T400 334V366H0Z" fill="url(#cnMist)"/>
 <g class="bg-nest-legacy-stars" fill="#f4e6bd" opacity=".74"><circle cx="100" cy="90" r="1.3"/><circle cx="181" cy="74" r="1.4"/><circle cx="283" cy="75" r="1.4"/><circle cx="341" cy="82" r="1.2"/><circle cx="163" cy="118" r="1.2"/><circle cx="269" cy="110" r="1.1"/></g>
 <g class="bg-nest-windlines" fill="none" stroke="#e7efdc" stroke-linecap="round" stroke-width="1.1" opacity=".58">
   <path d="M146 173Q177 160 207 162M222 162Q240 161 264 154M258 149L265 154 261 159"/>
   <path d="M149 193Q182 178 220 183M235 182Q251 182 269 173M262 171L271 173 267 179" opacity=".66"/>
   <path d="M166 215Q191 206 212 207M240 206Q252 201 263 196M253 195L266 196 261 202" opacity=".56"/>
 </g>
 <g class="bg-nest-island">
   <path d="M170 215Q181 200 195 205Q210 190 222 204Q244 202 247 217Q239 233 213 230Q181 234 170 215Z" fill="#9cb7b8" opacity=".8"/>
   <path d="M175 213Q184 204 197 207Q213 195 219 208Q234 204 242 214Q226 225 212 221Q192 226 175 213Z" fill="#d1dfd5" opacity=".95"/>
   <path d="M185 221Q203 221 216 219Q231 221 238 217" fill="none" stroke="#f1e4bf" stroke-width="1.1" opacity=".85"/>
 </g>
 <path d="M367 155Q365 146 354 145Q343 141 333 146M356 147Q348 139 341 138" fill="none" stroke="#6c6651" stroke-width="4" stroke-linecap="round"/>
 <g class="bg-nest-updraft" fill="none" stroke="#d4f4e8" stroke-width="1.25" stroke-linecap="round">
   <path d="M206 253Q248 221 224 188Q204 156 237 114M231 121L237 114 242 122"/>
   <path d="M250 265Q278 237 255 208Q237 183 272 150M266 157L272 150 276 158" opacity=".64"/>
 </g>
 <g class="bg-nest-sockets">
   <ellipse cx="112" cy="253" rx="9.5" ry="4.8"/>
   <ellipse cx="190" cy="232" rx="8" ry="3.7"/>
   <ellipse cx="210" cy="213" rx="10" ry="4.6"/>
   <ellipse cx="131" cy="243" rx="9" ry="4.3"/>
 </g>
 <g data-nest-pad class="bg-nest-pad">
   <ellipse cy="1" rx="13" ry="5.3" fill="#536b81" opacity=".6"/>
   <path d="M-14 0Q-15-4-9-6Q-5-10 0-7Q7-10 10-6Q16-5 14 0Q9 5 1 4Q-8 6-14 0Z" fill="#d3d9e8" stroke="#74899e" stroke-width=".9"/>
   <path d="M-9 -2Q0 1 9 -2" fill="none" stroke="#f9eee4" stroke-width="1.3" stroke-linecap="round"/>
 </g>
 <g data-nest-bell class="bg-nest-bell">
   <path d="M0 0V10" stroke="#cab98a" stroke-width="1.05"/>
   <g class="bg-nest-bell-swing">
    <path d="M-5 12Q-3 9-1 7Q2 6 4 11L6 15Q0 18-6 15Z" fill="#e9be74" stroke="#7d6250" stroke-width="1"/>
    <circle cy="16" r="1.5" fill="#fff0ae"/>
    <path d="M8 9Q13 12 9 17M11 6Q19 12 13 20" class="bg-nest-bell-ring" fill="none" stroke="#ffe7a8" stroke-width=".9" stroke-linecap="round"/>
   </g>
 </g>
 <g data-nest-leaf class="bg-nest-leaf">
   <path d="M-7 9Q1 4 5-11" fill="none" stroke="#473f39" stroke-width="2.1" stroke-linecap="round"/>
   <path d="M-4 2Q-13-12 6-22Q14-13 9-4Q5 3-4 2Z" fill="url(#cnLeaf)" stroke="#486b55" stroke-width="1.2"/>
   <path d="M-6 5L6-18M0-5L-5-12M1-8L8-10" fill="none" stroke="#d6dfac" stroke-width=".9" stroke-linecap="round"/>
 </g>
 <g data-seed-motion-paths visibility="hidden" pointer-events="none"/>
 <path data-nest-route class="bg-nest-route" fill="none" stroke="#f9dda3" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="3 5"/>
 <g class="bg-nest-site" data-site="eave"><circle cx="72" cy="240" r="11"/><text x="66" y="274">近處屋簷</text></g>
 <g class="bg-nest-site" data-site="lantern"><circle cx="298" cy="207" r="12"/><text x="312" y="260">對岸暖燈</text></g>
 <g class="bg-nest-site" data-site="cloud"><circle cx="209" cy="210" r="11"/><text x="213" y="254">棉雲島</text></g>
 <g class="bg-nest-site" data-site="crown"><circle cx="352" cy="142" r="11"/><text x="352" y="102">高枝風口</text></g>
 <g class="bg-nest-softcloud" fill="#f2eadc"><circle cx="211" cy="208" r="4"/><circle cx="224" cy="205" r="2.4"/><circle cx="199" cy="204" r="2.8"/></g>
 <svg data-nest-squirrel width="58" height="43" viewBox="180 0 180 132" overflow="hidden">
  <image href="/art/visitors/squirrel.webp" width="360" height="264"/>
 </svg>
 <g data-nest-seed class="bg-nest-seed">
  <circle r="11" fill="#ffdc86" opacity=".24"/>
  <path d="M-5 3Q-7-4 1-4Q7-4 6 0Q3 6-5 3Z" fill="#ffe293" stroke="#6d4739" stroke-width="1.2"/>
  <path d="M-3 2L3-2" stroke="#ae704a" stroke-width="1.1" stroke-linecap="round"/>
 </g>
 <path d="M15 27V296Q15 325 36 341M385 27V296Q385 325 364 341" fill="none" stroke="#d5efed" stroke-width="2" opacity=".18" stroke-linecap="round"/>
 <path d="M22 35V96M378 43V67" fill="none" stroke="#f5f8f0" stroke-width="3" opacity=".12" stroke-linecap="round"/>
</svg>`;
