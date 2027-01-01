// Lying cat + basket SVG model for break overlay.
export const CAT_NAP = `
        <defs>
          <linearGradient id="gWickerWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A86A34"/><stop offset="1" stop-color="#6E3F1B"/></linearGradient>
          <linearGradient id="gWickerSide" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="#3E220C" stop-opacity=".45"/><stop offset=".16" stop-color="#3E220C" stop-opacity="0"/>
            <stop offset=".84" stop-color="#3E220C" stop-opacity="0"/><stop offset="1" stop-color="#3E220C" stop-opacity=".5"/>
          </linearGradient>
          <linearGradient id="gWickerFloor" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#3E220C" stop-opacity="0"/><stop offset="1" stop-color="#3E220C" stop-opacity=".45"/></linearGradient>
          <radialGradient id="gBasketInside" cx="50%" cy="25%" r="75%"><stop offset="0" stop-color="#4F2B12"/><stop offset="1" stop-color="#8A5428"/></radialGradient>
          <linearGradient id="gCushion" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7EDDF"/><stop offset="1" stop-color="#D9C3A6"/></linearGradient>
          <clipPath id="basket-clip"><path d="M34 186 Q 220 218 406 186 L 386 258 Q 220 292 54 258 Z"/></clipPath>
        </defs>
        <ellipse cx="220" cy="282" rx="196" ry="15" fill="url(#gSoftShadow)" opacity=".28"/>
        <ellipse cx="220" cy="186" rx="190" ry="42" fill="#7E4A22"/>
        <ellipse cx="220" cy="190" rx="174" ry="31" fill="url(#gBasketInside)"/>
        <path class="rough" data-amp="1" data-seed="61" fill="url(#gCushion)"
          d="M58 202 C 62 174, 140 164, 220 164 C 300 164, 378 174, 382 202 C 330 218, 110 218, 58 202 Z"/>
        <path d="M86 192 q30 -9 62 -5 M296 183 q30 2 56 11" fill="none" stroke="#C9AE8C" stroke-width="2.2" stroke-linecap="round" opacity=".75"/>
        <g id="napRimBack" pointer-events="none"></g>
        <g id="lyBody">
          <path id="nap-body" class="fur tex rough" data-amp="1.2" data-tufts="napBack:4" data-seed="31" d="M78 206 C 70 124, 150 78, 238 78 C 330 78, 384 124, 376 206 Z" style="fill:var(--c-coat)"/>
          <clipPath id="nap-body-clip"><use href="#nap-body"/></clipPath>
          <g class="coat-patches" clip-path="url(#nap-body-clip)">
            <path fill="var(--patch-warm)" d="M150 70 H262 Q 282 118 244 146 T 172 186 Q 132 168 80 178 Z"/>
            <path fill="var(--patch-dark)" d="M302 70 Q 350 116 332 160 T 350 210 H 400 V 70 Z"/>
          </g>
          <g clip-path="url(#nap-body-clip)">
            <ellipse cx="250" cy="104" rx="86" ry="30" fill="url(#gShadeLight)"/>
            <ellipse cx="160" cy="200" rx="96" ry="52" fill="url(#gShadeDark)" opacity=".55"/>
            <ellipse cx="214" cy="166" rx="44" ry="62" fill="url(#gShadeDark)" opacity=".7"/>
          </g>
          <path class="fur tex rough" data-amp="1" data-tufts="napHaunch:3" data-seed="33" style="fill:var(--c-coat)"
            d="M318 124 C 348 124, 368 146, 368 172 C 368 198, 348 212, 318 212 C 288 212, 268 198, 268 172 C 268 146, 288 124, 318 124 Z"/>
          <g fill="none" style="stroke:var(--c-stripe);opacity:var(--c-stripe-o)" stroke-width="8" stroke-linecap="round">
            <path class="rough-open" d="M226 86 q10 16 2 32"/><path class="rough-open" d="M262 84 q10 16 2 32"/><path class="rough-open" d="M296 132 q-12 4 -16 18"/><path class="rough-open" d="M346 140 q-2 14 8 24"/>
          </g>
          <path class="rough-open" d="M286 134 C 318 124, 350 136, 360 166" fill="none" style="stroke:var(--c-sheen)" stroke-width="3" stroke-linecap="round" opacity=".55"/>
        </g>
        <g class="basket">
          <path class="rough" data-amp=".7" data-seed="63" d="M34 186 Q 220 218 406 186 L 386 258 Q 220 292 54 258 Z" fill="url(#gWickerWall)"/>
          <g id="napWeave" clip-path="url(#basket-clip)" pointer-events="none"></g>
          <g clip-path="url(#basket-clip)" pointer-events="none">
            <path d="M34 186 Q 220 218 406 186 L 386 258 Q 220 292 54 258 Z" fill="url(#gWickerSide)"/>
            <path d="M34 186 Q 220 218 406 186 L 386 258 Q 220 292 54 258 Z" fill="url(#gWickerFloor)"/>
            <path d="M60 204 Q 220 236 380 204" fill="none" stroke="#3E220C" stroke-width="16" stroke-linecap="round" opacity=".3" filter="url(#soft)"/>
          </g>
          <path d="M30 186 Q 220 220 410 186" fill="none" stroke="#7E4A22" stroke-width="19" stroke-linecap="round"/>
          <g id="napRimFront" pointer-events="none"></g>
        </g>
        <g id="lyTail">
          <path id="napTailLine" d="M362 170 C 404 184, 398 222, 352 222 C 330 222, 312 218, 296 213" fill="none" stroke="none"/>
          <path id="napTailShape" style="fill:var(--c-tail)"/>
          <path id="napTailFur" fill="url(#furTex)" pointer-events="none"/>
        </g>
        <ellipse class="fur tex" cx="112" cy="214" rx="24" ry="12" style="fill:var(--c-paw)"/>
        <ellipse class="warm-fur fur tex" cx="176" cy="217" rx="24" ry="12" style="fill:var(--c-paw)"/>
        <g fill="none" style="stroke:var(--c-sheen)" stroke-width="1.6" stroke-linecap="round">
          <path d="M105 214 v5 M112 213 v6 M119 214 v5 M169 217 v5 M176 216 v6 M183 217 v5"/>
        </g>
        <g class="ly-head">
          <g transform="translate(146 172) scale(1.15) translate(-159 -96)">
            <g class="nap-ears">
              <g transform="rotate(-9 128 60)">
                <path class="warm-fur fur tex rough" data-amp=".5" data-seed="41" style="fill:var(--c-earout)" d="M108 84 L 112 30 Q 115 20 123 25 L 150 54 Z"/>
                <path class="rough" data-amp=".4" data-seed="42" style="fill:var(--c-earin)" opacity=".55" d="M115 70 L 117 36 Q 119 31 123 34 L 141 54 Z"/>
              </g>
              <g transform="rotate(11 188 60)">
                <path class="fur tex rough" data-amp=".5" data-seed="43" style="fill:var(--c-earout)" d="M208 84 L 204 30 Q 201 20 193 25 L 166 54 Z"/>
                <path class="rough" data-amp=".4" data-seed="44" style="fill:var(--c-earin)" opacity=".55" d="M201 70 L 199 36 Q 197 31 193 34 L 175 54 Z"/>
              </g>
            </g>
            <path class="long-fur" fill="var(--c-coat)" d="M111 78 Q99 104 86 106 L99 110 87 118 104 119 96 128 117 125 Q155 162 199 128 L218 131 211 121 227 123 218 112 230 109 Q216 102 203 80Z"/>
            <path id="nap-face" class="fur tex rough" data-amp="1.1" data-tufts="cheeks:8" data-seed="47" style="fill:var(--c-coat)"
              d="M158 46 C 194 46, 213 70, 213 96 C 213 122, 191 138, 158 138 C 125 138, 103 122, 103 96 C 103 70, 122 46, 158 46 Z"/>
            <clipPath id="nap-face-clip"><use href="#nap-face"/></clipPath>
            <g class="coat-patches" clip-path="url(#nap-face-clip)">
              <path fill="var(--patch-warm)" d="M95 40H152Q164 66 143 76T116 114L95 121Z"/>
              <path fill="var(--patch-dark)" d="M177 45H230V111Q207 125 193 115T172 90Q164 77 177 45Z"/>
            </g>
            <ellipse cx="148" cy="64" rx="38" ry="17" fill="url(#gShadeLight)"/>
            <g fill="none" style="stroke:var(--c-stripe);opacity:var(--c-stripe-o)" stroke-width="4" stroke-linecap="round">
              <path class="rough-open" d="M158 52 v10"/><path class="rough-open" d="M147 54 l3 9"/><path class="rough-open" d="M169 54 l-3 9"/>
            </g>
            <path class="rough tex" data-amp=".7" data-tufts="chest:3" data-seed="49" style="fill:var(--c-mask)"
              d="M140 118 C 140 108, 150 104, 159 106 C 168 104, 178 108, 178 118 C 178 128, 168 132, 159 131 C 150 132, 140 128, 140 118 Z"/>
            <g transform="translate(159 96) scale(.869565) translate(-146 -172)">
              <g fill="none" style="stroke:var(--c-line)" stroke-width="2.4" stroke-linecap="round">
                <path class="chalk" d="M106 172 q13 7 26 0"/>
                <path class="closed-right chalk" d="M160 172 q13 7 26 0"/>
              </g>
              <g class="one-eye">
                <circle cx="173" cy="174" r="10.5" fill="url(#gIris)" style="stroke:var(--c-pupil)" stroke-width="1.4"/>
                <circle cx="173" cy="175" r="7.4" style="fill:var(--c-pupil)"/>
                <circle cx="176.2" cy="171.2" r="3.1" fill="#FFF"/>
                <circle cx="169.6" cy="178" r="1.5" fill="#FFF" opacity=".9"/>
                <path d="M161.5 170 Q173 158.5 184.5 170 l3.5 -2.5" fill="none" style="stroke:var(--c-line)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
              </g>
            </g>
            <ellipse cx="131" cy="109" rx="8" ry="4.4" fill="#F29BA9" opacity=".22"/>
            <ellipse cx="187" cy="109" rx="8" ry="4.4" fill="#F29BA9" opacity=".22"/>
            <path d="M155.5 113 Q159 111 162.5 113 Q 161.3 116.6 159 117.4 Q 156.7 116.6 155.5 113 Z" style="fill:var(--c-nose)"/>
            <path d="M159 117.5 v1.6 M159 119.1 q-3 2.6 -6 .9 M159 119.1 q3 2.6 6 .9" fill="none" style="stroke:var(--c-line)" stroke-width="1" stroke-linecap="round" opacity=".28"/>
            <g class="whiskers" style="fill:var(--c-line)" opacity=".85" data-wide="2"
               data-w="113,108,94,103,-2 113,113,93,114,0 115,118,98,124,2 205,108,224,103,-2 205,113,225,114,0 203,118,220,124,2"></g>
            <g pointer-events="none"><use data-wear="headwear"/><use data-wear="eyewear"/></g>
          </g>
        </g>
        <g id="zzz2" fill="currentColor" style="color:var(--muted)" font-family="Fredoka, Nunito, sans-serif" font-weight="600">
          <text x="222" y="96" font-size="18">z</text><text x="236" y="74" font-size="24">z</text><text x="254" y="48" font-size="30">Z</text>
        </g>
      `;
