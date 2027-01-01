// Desktop cat rig SVG model (includes shared defs).
import { CAT_DEFS } from './defs';

export const CAT_RIG = `
        <defs>${CAT_DEFS}
          <mask id="deskNeckOpening" maskUnits="userSpaceOnUse" x="80" y="100" width="160" height="110">
            <rect x="80" y="100" width="160" height="110" fill="white"/>
            <use href="#desk-face" filter="url(#neckwearSilhouette)"/>
          </mask>
          <path id="tailLine" d="M212 262 C 248 270, 262 248, 262 228 C 262 210, 274 200, 288 208"/>
        </defs>
        <ellipse cx="160" cy="300" rx="120" ry="15" fill="url(#gSoftShadow)" opacity=".22"/>
        <ellipse cx="34" cy="292" rx="34" ry="12" fill="url(#gSoftShadow)" opacity=".2"/>
        <g id="catG">
          <g id="tail"><path id="tailShape" class="fur tex" style="fill:var(--c-tail)"/></g>
          <g id="bodyG" class="pattable">
            <path id="desk-body" class="fur tex rough" data-amp="1" data-tufts="sides:9" data-seed="3" style="fill:var(--c-coat)"
              d="M160 120 C 196 120, 212 166, 220 206 C 228 246, 222 278, 160 278 C 98 278, 92 246, 100 206 C 108 166, 124 120, 160 120 Z"/>
            <clipPath id="desk-body-clip"><use href="#desk-body"/></clipPath>
            <g class="coat-patches" clip-path="url(#desk-body-clip)">
              <path fill="var(--patch-warm)" d="M83 169Q120 153 129 176T117 219Q95 240 88 218Z"/>
              <path fill="var(--patch-dark)" d="M176 223Q174 199 203 194T232 213V280H184Q166 251 176 223Z"/>
            </g>
            <ellipse cx="146" cy="176" rx="22" ry="42" fill="url(#gShadeLight)"/>
            <path class="fur tex rough" data-amp=".7" data-tufts="thigh:3" data-seed="5" style="fill:var(--c-coat)"
              d="M204 202 C 221 202, 234 219, 234 240 C 234 261, 221 278, 204 278 C 187 278, 174 261, 174 240 C 174 219, 187 202, 204 202 Z"/>
            <path class="rough tex" data-amp=".8" data-tufts="chest:6" data-seed="7" style="fill:var(--c-belly)"
              d="M146 150 C 152 140, 170 140, 176 150 C 180 176, 172 196, 161 206 C 150 196, 142 176, 146 150 Z"/>
            <g fill="none" style="stroke:var(--c-stripe);opacity:var(--c-stripe-o)" stroke-width="5" stroke-linecap="round">
              <path class="rough-open" d="M104 196 q12 2 18 -6"/><path class="rough-open" d="M102 218 q12 2 18 -6"/><path class="rough-open" d="M226 214 q-12 2 -18 -6"/>
            </g>
            <g class="whiskers" style="fill:var(--c-sheen)" data-wide="2.2"
               data-w="153,160,150,171,1.5 160,158,160,171,0 167,160,170,171,-1.5 149,176,146,187,1.5 156,178,155,190,0.5 164,178,165,190,-0.5 171,176,174,187,-1.5 153,193,152,202,1 160,195,160,204,0 167,193,168,202,-1"></g>
            <g class="whiskers" style="fill:var(--c-sheen)" data-wide="3" data-w="190,208,193,266,-7"></g>
          </g>
          <g id="head" class="pattable">
            <g id="earL">
              <path class="warm-fur fur tex rough" data-amp=".5" data-seed="11" style="fill:var(--c-earout)" d="M108 84 L 112 30 Q 115 20 123 25 L 150 54 Z"/>
              <path class="rough" data-amp=".4" data-seed="12" style="fill:var(--c-earin)" opacity=".55" d="M115 70 L 117 36 Q 119 31 123 34 L 141 54 Z"/>
            </g>
            <g id="earR">
              <path class="fur tex rough" data-amp=".5" data-seed="13" style="fill:var(--c-earout)" d="M208 84 L 204 30 Q 201 20 193 25 L 166 54 Z"/>
              <path class="rough" data-amp=".4" data-seed="14" style="fill:var(--c-earin)" opacity=".55" d="M201 70 L 199 36 Q 197 31 193 34 L 175 54 Z"/>
            </g>
            <path class="long-fur" fill="var(--c-coat)" d="M111 78 Q99 104 86 106 L99 110 87 118 104 119 96 128 117 125 Q155 162 199 128 L218 131 211 121 227 123 218 112 230 109 Q216 102 203 80Z"/>
            <path id="desk-face" class="fur tex rough" data-amp="1.1" data-tufts="cheeks:8" data-seed="17" style="fill:var(--c-coat)"
              d="M158 46 C 194 46, 213 70, 213 96 C 213 122, 191 138, 158 138 C 125 138, 103 122, 103 96 C 103 70, 122 46, 158 46 Z"/>
            <clipPath id="desk-face-clip"><use href="#desk-face"/></clipPath>
            <g class="coat-patches" clip-path="url(#desk-face-clip)">
              <path fill="var(--patch-warm)" d="M95 40H152Q164 66 143 76T116 114L95 121Z"/>
              <path fill="var(--patch-dark)" d="M177 45H230V111Q207 125 193 115T172 90Q164 77 177 45Z"/>
            </g>
            <ellipse cx="148" cy="64" rx="38" ry="17" fill="url(#gShadeLight)"/>
            <g fill="none" style="stroke:var(--c-stripe);opacity:var(--c-stripe-o)" stroke-width="4" stroke-linecap="round">
              <path class="rough-open" d="M158 52 v10"/><path class="rough-open" d="M147 54 l3 9"/><path class="rough-open" d="M169 54 l-3 9"/>
            </g>
            <path class="rough tex" data-amp=".7" data-tufts="chest:3" data-seed="19" style="fill:var(--c-mask)"
              d="M140 118 C 140 108, 150 104, 159 106 C 168 104, 178 108, 178 118 C 178 128, 168 132, 159 131 C 150 132, 140 128, 140 118 Z"/>
            <g class="eyes-open">
              <g class="eye">
                <use href="#eyeShapeL" fill="url(#gIris)"/>
                <g clip-path="url(#clipEyeL)">
                  <g class="fibers" fill="none" style="stroke:var(--c-iris-dark)" stroke-width=".6" opacity=".32" data-cx="134" data-cy="96"></g>
                  <use href="#eyeShapeL" fill="url(#gLid)"/>
                  <g class="look"><ellipse class="pupil" cx="134" cy="97" rx="6.8" ry="8.4" style="fill:var(--c-pupil)"/><circle cx="138" cy="92" r="2.7" fill="#FFF" opacity=".95"/><circle cx="130" cy="101" r="1.1" fill="#FFF" opacity=".55"/></g>
                  <path class="lid" d="M112 70 H156 V96 L112 86 Z" style="fill:var(--c-lid)"/>
                </g>
                <use href="#eyeShapeL" fill="none" style="stroke:var(--c-rim)" stroke-width=".8"/>
              </g>
              <g class="eye">
                <use href="#eyeShapeR" fill="url(#gIris)"/>
                <g clip-path="url(#clipEyeR)">
                  <g class="fibers" fill="none" style="stroke:var(--c-iris-dark)" stroke-width=".6" opacity=".32" data-cx="184" data-cy="96"></g>
                  <use href="#eyeShapeR" fill="url(#gLid)"/>
                  <g class="look"><ellipse class="pupil" cx="184" cy="97" rx="6.8" ry="8.4" style="fill:var(--c-pupil)"/><circle cx="188" cy="92" r="2.7" fill="#FFF" opacity=".95"/><circle cx="180" cy="101" r="1.1" fill="#FFF" opacity=".55"/></g>
                  <path class="lid" d="M162 70 H206 V86 L162 96 Z" style="fill:var(--c-lid)"/>
                </g>
                <use href="#eyeShapeR" fill="none" style="stroke:var(--c-rim)" stroke-width=".8"/>
              </g>
            </g>
            <g class="eyes-squint" fill="none" style="stroke:var(--c-iris)" stroke-width="3" stroke-linecap="round">
              <path class="rough-open" d="M119 100 Q134 88 149 100"/><path class="rough-open" d="M169 100 Q184 88 199 100"/>
            </g>
            <g class="eyes-sleep" fill="none" style="stroke:var(--c-line)" stroke-linecap="round">
              <path class="chalk" d="M120 96 Q134 105 148 96"/><path class="chalk" d="M170 96 Q184 105 198 96"/>
            </g>
            <path d="M155.5 113 Q159 111 162.5 113 Q 161.3 116.6 159 117.4 Q 156.7 116.6 155.5 113 Z" style="fill:var(--c-nose)"/>
            <path class="mouth" d="M159 117.5 v1.6 M159 119.1 q-3 2.6 -6 .9 M159 119.1 q3 2.6 6 .9" fill="none" style="stroke:var(--c-line)" stroke-width="1" stroke-linecap="round" opacity=".28"/>
            <ellipse class="mouth-open" cx="159" cy="123" rx="5" ry="6.5" fill="#B4475A"/>
            <g class="ahh-face">
              <clipPath id="clipAhh"><path d="M146.5 119.2 Q159 121.5 171.5 119.2 Q174.5 130 166.5 137.6 Q159 141.6 151.5 137.6 Q143.5 130 146.5 119.2 Z"/></clipPath>
              <g class="ahh-mouth">
                <path d="M146.5 119.2 Q159 121.5 171.5 119.2 Q174.5 130 166.5 137.6 Q159 141.6 151.5 137.6 Q143.5 130 146.5 119.2 Z" fill="#3B1420" style="stroke:var(--c-line)" stroke-width="1.4" stroke-linejoin="round"/>
                <g clip-path="url(#clipAhh)">
                  <ellipse cx="159" cy="124" rx="6.5" ry="3.2" fill="#1E0910" opacity=".85"/>
                  <path d="M156.6 119 Q159 126.5 161.4 119 Z" fill="#7A2B3B"/>
                  <ellipse cx="159" cy="140" rx="9.5" ry="6" fill="#E27C8E"/>
                  <path d="M159 135.5 v4" stroke="#B9566A" stroke-width="1" stroke-linecap="round"/>
                </g>
                <path d="M148.6 120 L151.2 126.8 L153.6 120.4 Z M169.4 120 L166.8 126.8 L164.4 120.4 Z" fill="#FFF8EE" stroke="#d9cfc4" stroke-width=".5" stroke-linejoin="round"/>
              </g>
              <path d="M114 72 Q136 76 156 86 L156 91 Q136 83 116 80 Z M204 72 Q182 76 162 86 L162 91 Q182 83 202 80 Z" style="fill:var(--c-mask)"/>
              <g fill="none" style="stroke:var(--c-line)" stroke-width="2.2" stroke-linecap="round">
                <path d="M120 79 Q138 82 153 89"/><path d="M198 79 Q180 82 165 89"/>
              </g>
              <g fill="none" stroke="#E5484D" stroke-width="2.6" stroke-linecap="round" transform="translate(206 60)">
                <path d="M-7 -3 Q-3 -3 -3 -7"/><path d="M3 -7 Q3 -3 7 -3"/><path d="M7 3 Q3 3 3 7"/><path d="M-3 7 Q-3 3 -7 3"/>
              </g>
            </g>
            <g class="whiskers" style="fill:var(--c-line)" opacity=".85" data-w="113,108,94,103,-2 113,113,93,114,0 115,118,98,124,2 205,108,224,103,-2 205,113,225,114,0 203,118,220,124,2"></g>
          </g>
        </g>

        <g id="keyboard">
          <path id="kbEdge" fill="url(#gKbEdge)"/>
          <path id="kbBase" fill="url(#gKb)" stroke="#555059" stroke-width=".6"/>
          <g id="keys"></g>
        </g>

        <g id="pad" transform="translate(34 280)">
          <ellipse cx="0" cy="7" rx="26" ry="9" fill="#B83E2C"/>
          <ellipse cx="0" cy="4" rx="26" ry="9" fill="#E2553F"/>
          <ellipse cx="-10" cy="1" rx="8" ry="2.4" fill="#FFFFFF" opacity=".22"/>
          <path d="M-24 0 C-22 -5 -17 -6 -14 -3 C-17 0 -21 1 -24 0Z" fill="#3F8C4D"/>
        </g>

        <g id="mouse" transform="translate(34 280)">
          <ellipse cx="1.5" cy="8" rx="10.6" ry="5.1" fill="#55291D" opacity=".22"/>
          <g transform="rotate(8)">
            <path d="M0 -11 C6 -11 9.5 -6 10 .8 C11 9 7.5 13.3 .5 13.3 C-6 13.3 -10.5 9.6 -10 2 C-9.5 -5 -6 -11 0 -11Z" fill="#9C9185"/>
            <path d="M0 -12.8 C6 -12.8 9 -7.6 9.7 -1 C10.8 6.6 7.3 10.9 .5 11.1 C-6.3 11.3 -10.5 7.2 -9.9 0 C-9.5 -7.5 -6 -12.8 0 -12.8Z" fill="url(#gMouse)"/>
            <g transform="translate(0 -1.6) rotate(180)">
              <path id="mouseL" d="M0 -12.5 C-6 -12.5 -9.3 -7.2 -9.7 -.4 Q-5 1.8 0 .5Z" fill="#F2A33A" opacity="0"/>
              <path id="mouseR" d="M0 -12.5 C6 -12.5 9 -7.3 9.6 -.8 Q5 1.4 0 .5Z" fill="#F2A33A" opacity="0"/>
              <path d="M0 -12.4 V.5 M-9.6 -.4 Q0 2.4 9.5 -.8" fill="none" stroke="#B6ADA1" stroke-width=".6"/>
              <rect x="-2" y="-9.8" width="4" height="7.7" rx="2" fill="#C8BFB2"/>
              <rect id="wheel" x="-1.25" y="-8.5" width="2.5" height="4.8" rx="1.25" fill="#8F887D"/>
            </g>
          </g>
        </g>

        <g id="tomato" transform="translate(262 0)" role="button">
          <ellipse cx="28" cy="290" rx="30" ry="10.6" fill="url(#gSoftShadow)" opacity=".22"/>
          <g id="tomatoBody">
            <g transform="translate(0 249)">
              <rect id="tomatoSkin" x="1" y="4" width="54" height="34" rx="7" fill="url(#gClockCream)" stroke="#BFB3A0" stroke-width=".8"/>
              <path d="M6 6.4 H50" stroke="#FFFFFF" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>
              <rect x="6" y="9" width="44" height="18" rx="3" fill="#B9C4A4" stroke="#8E9A7C" stroke-width=".8"/>
              <text id="clockText" x="28" y="23" text-anchor="middle" font-family="ui-rounded, Nunito, system-ui, sans-serif" font-weight="800" font-size="12.5" fill="#2F3A2A" style="font-variant-numeric:tabular-nums">25:00</text>
              <rect x="6" y="31" width="44" height="3" rx="1.5" fill="#DCD2C0"/>
              <rect id="clockBar" x="6" y="31" width="44" height="3" rx="1.5" fill="#E2553E"/>
              <circle cx="46" cy="2.6" r="2" fill="#E2553E"/>
            </g>
          </g>
        </g>

        <g pointer-events="none">
          <path id="armL" style="fill:var(--c-leg)"/><path id="armLt" fill="url(#furTex)"/><path id="armLo" fill="none" style="stroke:var(--c-sheen)" stroke-width="2" stroke-linecap="round"/>
          <g id="pawL">
            <path style="fill:var(--c-paw)" d="M-12 1 C -12 -6, -6 -8.5, 0 -8.5 C 6 -8.5, 12 -6, 12 1 C 12 5.5, 8.5 7.5, 5 6.4 C 3 8.4, -3 8.4, -5 6.4 C -8.5 7.5, -12 5.5, -12 1 Z"/>
            <path fill="url(#furTex)" d="M-12 1 C -12 -6, -6 -8.5, 0 -8.5 C 6 -8.5, 12 -6, 12 1 C 12 5.5, 8.5 7.5, 5 6.4 C 3 8.4, -3 8.4, -5 6.4 C -8.5 7.5, -12 5.5, -12 1 Z"/>
            <path d="M-5 3.5 v2.4 M 5 3.5 v2.4" fill="none" style="stroke:var(--c-sheen)" stroke-width="1.1" stroke-linecap="round"/>
          </g>
        </g>
        <g pointer-events="none">
          <path id="armR" style="fill:var(--c-leg)"/><path id="armRt" fill="url(#furTex)"/><path id="armRo" fill="none" style="stroke:var(--c-sheen)" stroke-width="2" stroke-linecap="round"/>
          <g id="pawR">
            <path class="warm-fur" style="fill:var(--c-paw)" d="M-12 1 C -12 -6, -6 -8.5, 0 -8.5 C 6 -8.5, 12 -6, 12 1 C 12 5.5, 8.5 7.5, 5 6.4 C 3 8.4, -3 8.4, -5 6.4 C -8.5 7.5, -12 5.5, -12 1 Z"/>
            <path fill="url(#furTex)" d="M-12 1 C -12 -6, -6 -8.5, 0 -8.5 C 6 -8.5, 12 -6, 12 1 C 12 5.5, 8.5 7.5, 5 6.4 C 3 8.4, -3 8.4, -5 6.4 C -8.5 7.5, -12 5.5, -12 1 Z"/>
            <path d="M-5 3.5 v2.4 M 5 3.5 v2.4" fill="none" style="stroke:var(--c-sheen)" stroke-width="1.1" stroke-linecap="round"/>
          </g>
        </g>

        <g id="keyPop" opacity="0" pointer-events="none">
          <rect id="keyPopBox" x="-11" y="-11" width="22" height="20" rx="5" fill="#FFFFFF" stroke="#2A2930" stroke-width="1.2"/>
          <text id="keyPopText" x="0" y="3.5" text-anchor="middle" font-family="Nunito, ui-rounded, system-ui, sans-serif" font-weight="800" font-size="11" fill="#1A191E">S</text>
        </g>

        <g id="zzz" fill="currentColor" style="color:var(--muted)" font-family="Fredoka, Nunito, sans-serif" font-weight="600">
          <text x="214" y="44" font-size="16">z</text><text x="225" y="31" font-size="20">z</text><text x="238" y="16" font-size="25">Z</text>
        </g>
      `;
