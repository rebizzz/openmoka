(()=>{window.MOKA_SPRITES={mountDefs(){let t=document.createElementNS("http://www.w3.org/2000/svg","svg");t.id="catDefs",t.setAttribute("width","0"),t.setAttribute("height","0"),t.style.position="absolute",t.innerHTML=`<defs>
    <ellipse id="eyeShapeL" cx="134" cy="96" rx="16.5" ry="12.8" transform="rotate(-9 134 96)"/>
    <ellipse id="eyeShapeR" cx="184" cy="96" rx="16.5" ry="12.8" transform="rotate(9 184 96)"/>
    <clipPath id="clipEyeL"><use href="#eyeShapeL"/></clipPath>
    <clipPath id="clipEyeR"><use href="#eyeShapeR"/></clipPath>
    <clipPath id="shadesClip" clipPathUnits="userSpaceOnUse"><path d="M60 85.5L153 87.5H165L260 85.5V200H60Z"/></clipPath>
    <filter id="soft" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
    <filter id="neckwearSilhouette" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"/></filter>
    <radialGradient id="gSoftShadow"><stop offset="0" stop-color="#000"/><stop offset=".55" stop-color="#000" stop-opacity=".7"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <linearGradient id="gKb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#555159"/><stop offset=".28" stop-color="#38353C"/><stop offset="1" stop-color="#27252A"/></linearGradient>
    <linearGradient id="gKbEdge" x2="0" y2="1"><stop offset=".84" stop-color="#302D33"/><stop offset=".94" stop-color="#211F24"/><stop offset="1" stop-color="#121115"/></linearGradient>
    <linearGradient id="gKey" x2=".3" y2="1"><stop stop-color="#FFFEF8"/><stop offset="1" stop-color="#E9E3D8"/></linearGradient>
    <linearGradient id="gAccentKey" x2=".3" y2="1"><stop stop-color="#FFCD67"/><stop offset="1" stop-color="#EBA131"/></linearGradient>
    <radialGradient id="gMouse" cx="34%" cy="29%" r="77%"><stop offset="0" stop-color="#FFFFFA"/><stop offset=".53" stop-color="#F2EEE6"/><stop offset=".83" stop-color="#D9D1C3"/><stop offset="1" stop-color="#B9AFA1"/></radialGradient>
    <radialGradient id="gIris" cx="50%" cy="72%" r="60%"><stop offset="0" style="stop-color:var(--c-iris-light)"/><stop offset=".75" style="stop-color:var(--c-iris)"/></radialGradient>
    <linearGradient id="gLid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".62"/><stop offset=".48" stop-color="#000" stop-opacity="0"/></linearGradient>
    <radialGradient id="gShadeDark"><stop offset="0" stop-color="#000" stop-opacity=".42"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <radialGradient id="gShadeLight"><stop offset="0" stop-color="#FFF" stop-opacity=".11"/><stop offset="1" stop-color="#FFF" stop-opacity="0"/></radialGradient>
    <linearGradient id="gClockCream" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBF6EC"/><stop offset="1" stop-color="#E7DDCB"/></linearGradient>

    <g id="beret" transform="rotate(-9 151 46)"><path d="M117 47Q108 38 120 31Q133 21 154 24Q178 23 184 36Q188 43 178 46L174 51Q148 46 123 53Z" fill="#bf574a" stroke="#733f36" stroke-width="1.8"/><path d="M149 25q-3-8 2-10" fill="none" stroke="#733f36" stroke-width="4" stroke-linecap="round"/></g>
    <g id="flower" transform="translate(199 54)"><g fill="#ffdfa0" stroke="#a46c40" stroke-width="1"><ellipse cy="-7" rx="5" ry="8"/><ellipse cy="-7" rx="5" ry="8" transform="rotate(72)"/><ellipse cy="-7" rx="5" ry="8" transform="rotate(144)"/><ellipse cy="-7" rx="5" ry="8" transform="rotate(216)"/><ellipse cy="-7" rx="5" ry="8" transform="rotate(288)"/></g><circle r="4.5" fill="#b96936"/></g>
    <g id="crown" stroke-linecap="round" stroke-linejoin="round"><path d="M132 31l15 9 12-21 11 21 16-12-5 23q-24-5-46 0z" fill="#f3c55a" stroke="#865b27" stroke-width="2"/><path d="M138 46q20-4 40-1" fill="none" stroke="#ffe9a2" stroke-width="3"/><path d="M159 35l4 5-4 5-4-5z" fill="#bd5853"/></g>
    <g id="tophat" stroke-linecap="round" stroke-linejoin="round" transform="rotate(-8 158 46)"><ellipse cx="158" cy="47" rx="31" ry="6.5" fill="#3d3443" stroke="#231d28" stroke-width="2"/><path d="M139 47L141 13Q158 9 175 13L177 47Q158 51 139 47Z" fill="#4b4152" stroke="#231d28" stroke-width="2"/><ellipse cx="158" cy="13" rx="17" ry="4" fill="#5d5265" stroke="#231d28" stroke-width="1.6"/><path d="M140 36Q158 40 176.5 36L177 44Q158 48 139.5 44Z" fill="#e9a3a8"/><path d="M173 40l7-5v10zm0 0l-6-5v10z" fill="#f2b9bd" stroke="#a9616a" stroke-width="1.2"/><path d="M146 18q1 8 0 15" fill="none" stroke="#6e6377" stroke-width="2"/></g>
    <g id="beanie" stroke-linecap="round" stroke-linejoin="round" transform="translate(159 36.5) scale(1.02) translate(-159 -33)"><path d="M112 57C112 31 129 13 159 13S206 31 206 57Z" fill="#789e90" stroke="#476b60" stroke-width="2"/><path d="M125 48Q127 32 138 23M193 48Q191 32 180 23" fill="none" stroke="#92b3a4" stroke-width="2"/><path d="M145 23q-5 4 0 8t0 8l-3 5m8-21q5 4 0 8t0 8l3 5M168 23q-5 4 0 8t0 8l-3 5m8-21q5 4 0 8t0 8l3 5" fill="none" stroke="#acc6b6" stroke-width="2"/><path d="M112 50Q159 43 206 50Q208 51 208 54L207 64Q207 67 204 67Q159 60 114 67Q111 67 111 64L110 54Q110 51 112 50Z" fill="#9dbbaa" stroke="#476b60" stroke-width="2"/><path d="M118 54v8m8-9v8m8-9v8m8-10v8m8-8v8m9-9v8m9-7v8m8-10v8m8-6v8m8-7v8m8-7v8" fill="none" stroke="#799e8d" stroke-width="1.6"/></g>
    <g id="bucket" stroke-linecap="round" stroke-linejoin="round"><path d="M117 49l8-26q2-6 9-7 25-5 50 0 7 1 9 7l8 26z" fill="#b1c4ac" stroke="#546d60" stroke-width="2"/><path d="M130 21q29 6 58 0m-49 5-4 15m44-15 4 15" fill="none" stroke="#859f89" stroke-width="1.4"/><path d="M117 44q42 8 84 0l13 17q2 4-3 5-52 13-104 0-5-1-3-5z" fill="#c4d1b9" stroke="#546d60" stroke-width="2"/><path d="M111 56q48 13 96 0m-101 6q53 14 106 0" fill="none" stroke="#8fa78f" stroke-width="1.3" stroke-dasharray="3 2"/><path d="M166 31l12-1 1 10-12 1z" fill="#f3e4bf" stroke="#998765" stroke-width="1"/><path d="M170 37q0-4 5-4-1 4-5 4z" fill="#738a69"/></g>
    <g id="chef" stroke-linejoin="round" stroke-linecap="round"><path d="M114 50C100 49 94 40 97 29C99 21 106 17 115 18C119 8 129 5 140 10C145 3 151 1 159 1C167 1 173 3 178 10C189 5 199 8 203 18C212 17 219 21 221 29C224 40 218 49 204 50L201 55H117Z" fill="#fffbf1" stroke="#a69a88" stroke-width="2"/><path d="M119 28q0 7 5 12m18-20q-2 8 0 16m34-16q2 8 0 16m23-8q0 7-5 12" fill="none" stroke="#d6ccbd" stroke-width="2"/><path d="M111 47Q159 39 207 47L205 64Q159 57 113 64Z" fill="#f3ebdc" stroke="#a69a88" stroke-width="2"/></g>
    <g id="sunhat" stroke-linejoin="round" stroke-linecap="round"><path d="M115 50C117 26 127 14 142 14H176C191 14 201 26 203 50Z" fill="#edca8a" stroke="#967347" stroke-width="2"/><path d="M129 29Q159 23 189 29M133 22Q159 18 185 22" fill="none" stroke="#c39a63" stroke-width="1.6" stroke-dasharray="2 3"/><path d="M117 38Q159 30 201 38L203 50H115Z" fill="#94735d"/><ellipse cx="159" cy="53" rx="68" ry="12" fill="#f2d59c" stroke="#967347" stroke-width="2"/><path d="M98 53C112 65 206 65 220 53" fill="none" stroke="#c39a63" stroke-width="1.5" stroke-dasharray="2 3"/></g>

    <g id="glasses" fill="none" stroke="#dba767" stroke-width="2.7"><circle cx="134" cy="96" r="18"/><circle cx="184" cy="96" r="18"/><path d="M152 94q7-6 14 0M116 91l-11-5m97 5 10-5"/></g>
    <g id="square" stroke-linecap="round" stroke-linejoin="round"><path d="M114 84q0-3 4-3h30q5 0 5 5l-2 16q0 6-6 6h-24q-6 0-6-6z M165 86q0-5 5-5h30q4 0 4 4l-1 17q0 6-6 6h-24q-6 0-6-6z" fill="none" stroke="#b2784e" stroke-width="3"/><path d="M152 93q7-6 14 0M114 90l-9-5m99 5 9-5" fill="none" stroke="#b2784e" stroke-width="3"/><path d="M120 82h7m13 0h4m30 0h7m12 0h5" stroke="#ecc080" stroke-width="2.5"/></g>
    <g id="shades" stroke-linecap="round" stroke-linejoin="round"><path d="M112 84l41 2-3 15q-3 11-17 10-15-1-18-13z M165 86l41-2-3 14q-4 13-18 13-14 1-17-10z" fill="#344350" style="stroke:var(--shades-frame,#839098)" stroke-width="3"/><path d="M152 93q7-6 14 0M114 90l-9-5m99 5 9-5" fill="none" style="stroke:var(--shades-frame,#839098)" stroke-width="3"/><path d="M122 94l7-6m51 7 8-6" stroke="#adbfc8" stroke-width="2"/></g>
    <g id="catseye" stroke-linecap="round" stroke-linejoin="round"><path d="M109 78q24 3 44 12-3 21-23 17-12-3-21-29z M209 78q-24 3-44 12 3 21 23 17 12-3 21-29z" fill="none" stroke="#ed7983" stroke-width="3"/><path d="M152 93q7-6 14 0M114 90l-9-5m99 5 9-5" fill="none" stroke="#ed7983" stroke-width="3"/></g>
    <g id="hexframes" fill="none" stroke="#bdadc9" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><path d="M114 89l9-9h21l10 9v12l-10 10h-21l-9-10z M164 89l10-9h21l9 9v12l-9 10h-21l-10-10z"/><path d="M154 93q5-5 10 0M114 91l-9-5m99 5 9-5"/></g>
    <g id="monocle" stroke-linecap="round" stroke-linejoin="round"><circle cx="184" cy="96" r="18" fill="none" stroke="#e8c276" stroke-width="3"/><path d="M198 106q11 9 6 22t6 18" fill="none" stroke="#d1a85f" stroke-width="1.6" stroke-dasharray="2 2"/></g>
    <g id="goggles" stroke-linecap="round" stroke-linejoin="round"><path d="M113 85q18-9 38-1 6 8 0 18-9 13-25 9-15-4-13-26z M205 85q-18-9-38-1-6 8 0 18 9 13 25 9 15-4 13-26z" fill="#87bfca55" stroke="#c9a276" stroke-width="3"/><path d="M152 93q7-6 14 0M114 90l-9-5m99 5 9-5" fill="none" stroke="#c9a276" stroke-width="3"/><path d="M119 93l10-5m45 7 10-6" fill="none" stroke="#e8f9ef" stroke-width="2"/></g>
    <g id="eyepatch" stroke-linecap="round" stroke-linejoin="round"><path d="M113 70Q139 72 168 88M199 90L211 85" fill="none" stroke="#9c8876" stroke-width="2.5"/><path d="M164 85Q181 76 202 82L203 95Q201 111 185 112Q168 113 164 96Z" fill="#453d40" stroke="#a49485" stroke-width="2"/><path d="M174 89l15-3" stroke="#706269" stroke-width="2"/></g>

    <g id="bow" transform="translate(160 142)" fill="#d78088" stroke="#82414e" stroke-width="1.5"><path d="M0 0Q-30-20-23 0Q-29 18 0 4Q30 18 24 0Q30-18 0 0Z"/><rect x="-5" y="-5" width="10" height="11" rx="3" fill="#f2a2a2"/></g>
    <g id="bandana"><path d="M128 131Q160 144 191 131L161 166Q143 153 128 131Z" fill="#739eb3" stroke="#446879" stroke-width="1.7"/><path d="M135 137l26 23 22-23" fill="none" stroke="#e9e4cb" stroke-dasharray="2 2"/></g>
    <g id="scarf" stroke-linecap="round" stroke-linejoin="round"><path d="M173 140l10 1 6 25-11 3z" fill="#d66c50" stroke="#864b3c" stroke-width="1.5"/><path d="M130 131q30 11 59-1l-1 10q-26 14-57 2z" fill="#ed9875" stroke="#864b3c" stroke-width="1.5"/><path d="M141 136l-2 7m13-5-1 7m26-10 2 6m0 15 6-2" stroke="#fbe2b7" stroke-width="3"/></g>
    <g id="bell" stroke-linecap="round" stroke-linejoin="round"><path d="M130 131q28 13 59 0l-2 7q-26 13-55 0z" fill="#ae5654"/><circle cx="160" cy="145" r="4" fill="none" stroke="#eec77c" stroke-width="2"/><circle cx="160" cy="153" r="8" fill="#efc35a" stroke="#9c6d36" stroke-width="1.7"/><path d="M155 154q5 3 10 0m-5 2v4" fill="none" stroke="#825d38" stroke-width="1.5"/></g>
    <g id="tie" stroke-linecap="round" stroke-linejoin="round"><path d="M133 131Q159 141 185 131L183 135Q160 146 135 135Z" fill="#425770"/><path d="M152 138h16l-5 8 6 15-9 9-8-9 5-15z" fill="#526781" stroke="#34445e" stroke-width="1.6"/><path d="M156 157l8-5m-9 12 11-7" stroke="#a4c3cf" stroke-width="2"/></g>
    <g id="pearls"><circle cx="132" cy="134" r="3.5" fill="#f5e6d2" stroke="#ba9d89" stroke-width="1"/><circle cx="138" cy="138" r="3.5" fill="#f5e6d2" stroke="#ba9d89" stroke-width="1"/><circle cx="145" cy="141" r="3.5" fill="#f5e6d2" stroke="#ba9d89" stroke-width="1"/><circle cx="152" cy="143" r="3.5" fill="#f5e6d2" stroke="#ba9d89" stroke-width="1"/><circle cx="159" cy="144" r="3.5" fill="#f5e6d2" stroke="#ba9d89" stroke-width="1"/><circle cx="166" cy="143" r="3.5" fill="#f5e6d2" stroke="#ba9d89" stroke-width="1"/><circle cx="173" cy="141" r="3.5" fill="#f5e6d2" stroke="#ba9d89" stroke-width="1"/><circle cx="180" cy="138" r="3.5" fill="#f5e6d2" stroke="#ba9d89" stroke-width="1"/><circle cx="186" cy="134" r="3.5" fill="#f5e6d2" stroke="#ba9d89" stroke-width="1"/></g>
    <g id="moon" stroke-linecap="round" stroke-linejoin="round"><path d="M131 133q27 28 56 0" fill="none" stroke="#e1be85" stroke-width="2"/><path d="M162 146c-8 4-5 15 5 14-8 9-22-2-15-11q4-4 10-3z" fill="#f5d382" stroke="#a07b48" stroke-width="1.4"/></g>
    <g id="sailor" stroke-linecap="round" stroke-linejoin="round"><path d="M128 129q29 18 62 0l-6 20-17 5-7-10-8 10-18-5z" fill="#718ab4" stroke="#42587c" stroke-width="1.7"/><path d="M132 135l5 11 14 4m35-15-5 11-13 4" fill="none" stroke="#f9f3dc" stroke-width="1.8"/><path d="M156 143h8l-2 6 6 10-8-3-7 3 5-11z" fill="#dd7d6b"/></g>
  </defs>`,document.body.prepend(t)},mountCatStage(t,e){t.innerHTML=`
        <defs>
    <ellipse id="eyeShapeL" cx="134" cy="96" rx="16.5" ry="12.8" transform="rotate(-9 134 96)"/>
    <ellipse id="eyeShapeR" cx="184" cy="96" rx="16.5" ry="12.8" transform="rotate(9 184 96)"/>
    <clipPath id="clipEyeL"><use href="#eyeShapeL"/></clipPath>
    <clipPath id="clipEyeR"><use href="#eyeShapeR"/></clipPath>
    <clipPath id="shadesClip" clipPathUnits="userSpaceOnUse"><path d="M60 85.5L153 87.5H165L260 85.5V200H60Z"/></clipPath>
    <filter id="soft" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
    <filter id="neckwearSilhouette" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"/></filter>
    <radialGradient id="gSoftShadow"><stop offset="0" stop-color="#000"/><stop offset=".55" stop-color="#000" stop-opacity=".7"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <linearGradient id="gKb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#555159"/><stop offset=".28" stop-color="#38353C"/><stop offset="1" stop-color="#27252A"/></linearGradient>
    <linearGradient id="gKbEdge" x2="0" y2="1"><stop offset=".84" stop-color="#302D33"/><stop offset=".94" stop-color="#211F24"/><stop offset="1" stop-color="#121115"/></linearGradient>
    <linearGradient id="gKey" x2=".3" y2="1"><stop stop-color="#FFFEF8"/><stop offset="1" stop-color="#E9E3D8"/></linearGradient>
    <linearGradient id="gAccentKey" x2=".3" y2="1"><stop stop-color="#FFCD67"/><stop offset="1" stop-color="#EBA131"/></linearGradient>
    <radialGradient id="gMouse" cx="34%" cy="29%" r="77%"><stop offset="0" stop-color="#FFFFFA"/><stop offset=".53" stop-color="#F2EEE6"/><stop offset=".83" stop-color="#D9D1C3"/><stop offset="1" stop-color="#B9AFA1"/></radialGradient>
    <radialGradient id="gIris" cx="50%" cy="72%" r="60%"><stop offset="0" style="stop-color:var(--c-iris-light)"/><stop offset=".75" style="stop-color:var(--c-iris)"/></radialGradient>
    <linearGradient id="gLid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".62"/><stop offset=".48" stop-color="#000" stop-opacity="0"/></linearGradient>
    <radialGradient id="gShadeDark"><stop offset="0" stop-color="#000" stop-opacity=".42"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <radialGradient id="gShadeLight"><stop offset="0" stop-color="#FFF" stop-opacity=".11"/><stop offset="1" stop-color="#FFF" stop-opacity="0"/></radialGradient>
    <linearGradient id="gClockCream" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBF6EC"/><stop offset="1" stop-color="#E7DDCB"/></linearGradient>

    <g id="beret" transform="rotate(-9 151 46)"><path d="M117 47Q108 38 120 31Q133 21 154 24Q178 23 184 36Q188 43 178 46L174 51Q148 46 123 53Z" fill="#bf574a" stroke="#733f36" stroke-width="1.8"/><path d="M149 25q-3-8 2-10" fill="none" stroke="#733f36" stroke-width="4" stroke-linecap="round"/></g>
    <g id="flower" transform="translate(199 54)"><g fill="#ffdfa0" stroke="#a46c40" stroke-width="1"><ellipse cy="-7" rx="5" ry="8"/><ellipse cy="-7" rx="5" ry="8" transform="rotate(72)"/><ellipse cy="-7" rx="5" ry="8" transform="rotate(144)"/><ellipse cy="-7" rx="5" ry="8" transform="rotate(216)"/><ellipse cy="-7" rx="5" ry="8" transform="rotate(288)"/></g><circle r="4.5" fill="#b96936"/></g>
    <g id="crown" stroke-linecap="round" stroke-linejoin="round"><path d="M132 31l15 9 12-21 11 21 16-12-5 23q-24-5-46 0z" fill="#f3c55a" stroke="#865b27" stroke-width="2"/><path d="M138 46q20-4 40-1" fill="none" stroke="#ffe9a2" stroke-width="3"/><path d="M159 35l4 5-4 5-4-5z" fill="#bd5853"/></g>
    <g id="tophat" stroke-linecap="round" stroke-linejoin="round" transform="rotate(-8 158 46)"><ellipse cx="158" cy="47" rx="31" ry="6.5" fill="#3d3443" stroke="#231d28" stroke-width="2"/><path d="M139 47L141 13Q158 9 175 13L177 47Q158 51 139 47Z" fill="#4b4152" stroke="#231d28" stroke-width="2"/><ellipse cx="158" cy="13" rx="17" ry="4" fill="#5d5265" stroke="#231d28" stroke-width="1.6"/><path d="M140 36Q158 40 176.5 36L177 44Q158 48 139.5 44Z" fill="#e9a3a8"/><path d="M173 40l7-5v10zm0 0l-6-5v10z" fill="#f2b9bd" stroke="#a9616a" stroke-width="1.2"/><path d="M146 18q1 8 0 15" fill="none" stroke="#6e6377" stroke-width="2"/></g>
    <g id="beanie" stroke-linecap="round" stroke-linejoin="round" transform="translate(159 36.5) scale(1.02) translate(-159 -33)"><path d="M112 57C112 31 129 13 159 13S206 31 206 57Z" fill="#789e90" stroke="#476b60" stroke-width="2"/><path d="M125 48Q127 32 138 23M193 48Q191 32 180 23" fill="none" stroke="#92b3a4" stroke-width="2"/><path d="M145 23q-5 4 0 8t0 8l-3 5m8-21q5 4 0 8t0 8l3 5M168 23q-5 4 0 8t0 8l-3 5m8-21q5 4 0 8t0 8l3 5" fill="none" stroke="#acc6b6" stroke-width="2"/><path d="M112 50Q159 43 206 50Q208 51 208 54L207 64Q207 67 204 67Q159 60 114 67Q111 67 111 64L110 54Q110 51 112 50Z" fill="#9dbbaa" stroke="#476b60" stroke-width="2"/><path d="M118 54v8m8-9v8m8-9v8m8-10v8m8-8v8m9-9v8m9-7v8m8-10v8m8-6v8m8-7v8m8-7v8" fill="none" stroke="#799e8d" stroke-width="1.6"/></g>
    <g id="bucket" stroke-linecap="round" stroke-linejoin="round"><path d="M117 49l8-26q2-6 9-7 25-5 50 0 7 1 9 7l8 26z" fill="#b1c4ac" stroke="#546d60" stroke-width="2"/><path d="M130 21q29 6 58 0m-49 5-4 15m44-15 4 15" fill="none" stroke="#859f89" stroke-width="1.4"/><path d="M117 44q42 8 84 0l13 17q2 4-3 5-52 13-104 0-5-1-3-5z" fill="#c4d1b9" stroke="#546d60" stroke-width="2"/><path d="M111 56q48 13 96 0m-101 6q53 14 106 0" fill="none" stroke="#8fa78f" stroke-width="1.3" stroke-dasharray="3 2"/><path d="M166 31l12-1 1 10-12 1z" fill="#f3e4bf" stroke="#998765" stroke-width="1"/><path d="M170 37q0-4 5-4-1 4-5 4z" fill="#738a69"/></g>
    <g id="chef" stroke-linejoin="round" stroke-linecap="round"><path d="M114 50C100 49 94 40 97 29C99 21 106 17 115 18C119 8 129 5 140 10C145 3 151 1 159 1C167 1 173 3 178 10C189 5 199 8 203 18C212 17 219 21 221 29C224 40 218 49 204 50L201 55H117Z" fill="#fffbf1" stroke="#a69a88" stroke-width="2"/><path d="M119 28q0 7 5 12m18-20q-2 8 0 16m34-16q2 8 0 16m23-8q0 7-5 12" fill="none" stroke="#d6ccbd" stroke-width="2"/><path d="M111 47Q159 39 207 47L205 64Q159 57 113 64Z" fill="#f3ebdc" stroke="#a69a88" stroke-width="2"/></g>
    <g id="sunhat" stroke-linejoin="round" stroke-linecap="round"><path d="M115 50C117 26 127 14 142 14H176C191 14 201 26 203 50Z" fill="#edca8a" stroke="#967347" stroke-width="2"/><path d="M129 29Q159 23 189 29M133 22Q159 18 185 22" fill="none" stroke="#c39a63" stroke-width="1.6" stroke-dasharray="2 3"/><path d="M117 38Q159 30 201 38L203 50H115Z" fill="#94735d"/><ellipse cx="159" cy="53" rx="68" ry="12" fill="#f2d59c" stroke="#967347" stroke-width="2"/><path d="M98 53C112 65 206 65 220 53" fill="none" stroke="#c39a63" stroke-width="1.5" stroke-dasharray="2 3"/></g>

    <g id="glasses" fill="none" stroke="#dba767" stroke-width="2.7"><circle cx="134" cy="96" r="18"/><circle cx="184" cy="96" r="18"/><path d="M152 94q7-6 14 0M116 91l-11-5m97 5 10-5"/></g>
    <g id="square" stroke-linecap="round" stroke-linejoin="round"><path d="M114 84q0-3 4-3h30q5 0 5 5l-2 16q0 6-6 6h-24q-6 0-6-6z M165 86q0-5 5-5h30q4 0 4 4l-1 17q0 6-6 6h-24q-6 0-6-6z" fill="none" stroke="#b2784e" stroke-width="3"/><path d="M152 93q7-6 14 0M114 90l-9-5m99 5 9-5" fill="none" stroke="#b2784e" stroke-width="3"/><path d="M120 82h7m13 0h4m30 0h7m12 0h5" stroke="#ecc080" stroke-width="2.5"/></g>
    <g id="shades" stroke-linecap="round" stroke-linejoin="round"><path d="M112 84l41 2-3 15q-3 11-17 10-15-1-18-13z M165 86l41-2-3 14q-4 13-18 13-14 1-17-10z" fill="#344350" style="stroke:var(--shades-frame,#839098)" stroke-width="3"/><path d="M152 93q7-6 14 0M114 90l-9-5m99 5 9-5" fill="none" style="stroke:var(--shades-frame,#839098)" stroke-width="3"/><path d="M122 94l7-6m51 7 8-6" stroke="#adbfc8" stroke-width="2"/></g>
    <g id="catseye" stroke-linecap="round" stroke-linejoin="round"><path d="M109 78q24 3 44 12-3 21-23 17-12-3-21-29z M209 78q-24 3-44 12 3 21 23 17 12-3 21-29z" fill="none" stroke="#ed7983" stroke-width="3"/><path d="M152 93q7-6 14 0M114 90l-9-5m99 5 9-5" fill="none" stroke="#ed7983" stroke-width="3"/></g>
    <g id="hexframes" fill="none" stroke="#bdadc9" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><path d="M114 89l9-9h21l10 9v12l-10 10h-21l-9-10z M164 89l10-9h21l9 9v12l-9 10h-21l-10-10z"/><path d="M154 93q5-5 10 0M114 91l-9-5m99 5 9-5"/></g>
    <g id="monocle" stroke-linecap="round" stroke-linejoin="round"><circle cx="184" cy="96" r="18" fill="none" stroke="#e8c276" stroke-width="3"/><path d="M198 106q11 9 6 22t6 18" fill="none" stroke="#d1a85f" stroke-width="1.6" stroke-dasharray="2 2"/></g>
    <g id="goggles" stroke-linecap="round" stroke-linejoin="round"><path d="M113 85q18-9 38-1 6 8 0 18-9 13-25 9-15-4-13-26z M205 85q-18-9-38-1-6 8 0 18 9 13 25 9 15-4 13-26z" fill="#87bfca55" stroke="#c9a276" stroke-width="3"/><path d="M152 93q7-6 14 0M114 90l-9-5m99 5 9-5" fill="none" stroke="#c9a276" stroke-width="3"/><path d="M119 93l10-5m45 7 10-6" fill="none" stroke="#e8f9ef" stroke-width="2"/></g>
    <g id="eyepatch" stroke-linecap="round" stroke-linejoin="round"><path d="M113 70Q139 72 168 88M199 90L211 85" fill="none" stroke="#9c8876" stroke-width="2.5"/><path d="M164 85Q181 76 202 82L203 95Q201 111 185 112Q168 113 164 96Z" fill="#453d40" stroke="#a49485" stroke-width="2"/><path d="M174 89l15-3" stroke="#706269" stroke-width="2"/></g>

    <g id="bow" transform="translate(160 142)" fill="#d78088" stroke="#82414e" stroke-width="1.5"><path d="M0 0Q-30-20-23 0Q-29 18 0 4Q30 18 24 0Q30-18 0 0Z"/><rect x="-5" y="-5" width="10" height="11" rx="3" fill="#f2a2a2"/></g>
    <g id="bandana"><path d="M128 131Q160 144 191 131L161 166Q143 153 128 131Z" fill="#739eb3" stroke="#446879" stroke-width="1.7"/><path d="M135 137l26 23 22-23" fill="none" stroke="#e9e4cb" stroke-dasharray="2 2"/></g>
    <g id="scarf" stroke-linecap="round" stroke-linejoin="round"><path d="M173 140l10 1 6 25-11 3z" fill="#d66c50" stroke="#864b3c" stroke-width="1.5"/><path d="M130 131q30 11 59-1l-1 10q-26 14-57 2z" fill="#ed9875" stroke="#864b3c" stroke-width="1.5"/><path d="M141 136l-2 7m13-5-1 7m26-10 2 6m0 15 6-2" stroke="#fbe2b7" stroke-width="3"/></g>
    <g id="bell" stroke-linecap="round" stroke-linejoin="round"><path d="M130 131q28 13 59 0l-2 7q-26 13-55 0z" fill="#ae5654"/><circle cx="160" cy="145" r="4" fill="none" stroke="#eec77c" stroke-width="2"/><circle cx="160" cy="153" r="8" fill="#efc35a" stroke="#9c6d36" stroke-width="1.7"/><path d="M155 154q5 3 10 0m-5 2v4" fill="none" stroke="#825d38" stroke-width="1.5"/></g>
    <g id="tie" stroke-linecap="round" stroke-linejoin="round"><path d="M133 131Q159 141 185 131L183 135Q160 146 135 135Z" fill="#425770"/><path d="M152 138h16l-5 8 6 15-9 9-8-9 5-15z" fill="#526781" stroke="#34445e" stroke-width="1.6"/><path d="M156 157l8-5m-9 12 11-7" stroke="#a4c3cf" stroke-width="2"/></g>
    <g id="pearls"><circle cx="132" cy="134" r="3.5" fill="#f5e6d2" stroke="#ba9d89" stroke-width="1"/><circle cx="138" cy="138" r="3.5" fill="#f5e6d2" stroke="#ba9d89" stroke-width="1"/><circle cx="145" cy="141" r="3.5" fill="#f5e6d2" stroke="#ba9d89" stroke-width="1"/><circle cx="152" cy="143" r="3.5" fill="#f5e6d2" stroke="#ba9d89" stroke-width="1"/><circle cx="159" cy="144" r="3.5" fill="#f5e6d2" stroke="#ba9d89" stroke-width="1"/><circle cx="166" cy="143" r="3.5" fill="#f5e6d2" stroke="#ba9d89" stroke-width="1"/><circle cx="173" cy="141" r="3.5" fill="#f5e6d2" stroke="#ba9d89" stroke-width="1"/><circle cx="180" cy="138" r="3.5" fill="#f5e6d2" stroke="#ba9d89" stroke-width="1"/><circle cx="186" cy="134" r="3.5" fill="#f5e6d2" stroke="#ba9d89" stroke-width="1"/></g>
    <g id="moon" stroke-linecap="round" stroke-linejoin="round"><path d="M131 133q27 28 56 0" fill="none" stroke="#e1be85" stroke-width="2"/><path d="M162 146c-8 4-5 15 5 14-8 9-22-2-15-11q4-4 10-3z" fill="#f5d382" stroke="#a07b48" stroke-width="1.4"/></g>
    <g id="sailor" stroke-linecap="round" stroke-linejoin="round"><path d="M128 129q29 18 62 0l-6 20-17 5-7-10-8 10-18-5z" fill="#718ab4" stroke="#42587c" stroke-width="1.7"/><path d="M132 135l5 11 14 4m35-15-5 11-13 4" fill="none" stroke="#f9f3dc" stroke-width="1.8"/><path d="M156 143h8l-2 6 6 10-8-3-7 3 5-11z" fill="#dd7d6b"/></g>
  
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
      `,e.innerHTML=`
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
              <g fill="none" style="stroke:var(--c-line)" stroke-width="3" stroke-linecap="round">
                <path class="chalk" d="M106 170 q13 10 26 0"/>
                <path class="closed-right chalk" d="M160 170 q13 10 26 0"/>
              </g>
              <g class="one-eye">
                <circle cx="173" cy="172" r="11" style="fill:var(--c-iris)"/>
                <circle cx="173" cy="173" r="4.5" style="fill:var(--c-pupil)"/>
                <path d="M160 166 Q173 158 186 166" fill="none" style="stroke:var(--c-coat)" stroke-width="7"/>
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
      `}}})();
