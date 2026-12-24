export function Celestial(){
 return <svg className="cosmos" viewBox="0 0 570 340" aria-hidden="true">
 <defs>
 <radialGradient id="tide" cx=".28" cy=".2" r=".81"><stop stopColor="#dafffa" stopOpacity=".84"/><stop offset=".18" stopColor="#46dec7" stopOpacity=".51"/><stop offset=".55" stopColor="#026870" stopOpacity=".3"/><stop offset=".82" stopColor="#01223d" stopOpacity=".73"/><stop offset=".95" stopColor="#377f88" stopOpacity=".6"/><stop offset="1" stopColor="#a5fffc" stopOpacity=".86"/></radialGradient>
 <linearGradient id="metal" x2=".95" y2=".6"><stop stopColor="#ab5f20"/><stop offset=".28" stopColor="#fcbe65"/><stop offset=".49" stopColor="#fff5c3"/><stop offset=".74" stopColor="#c98636"/><stop offset="1" stopColor="#ffdc8d"/></linearGradient>
 <linearGradient id="velvet" x2=".8" y2="1"><stop stopColor="#92ffe2"/><stop offset=".26" stopColor="#388785"/><stop offset=".63" stopColor="#123856"/><stop offset="1" stopColor="#061632"/></linearGradient>
 <radialGradient id="pearl" cx=".31" cy=".2" r=".8"><stop stopColor="#fff"/><stop offset=".31" stopColor="#ffdb85"/><stop offset=".83" stopColor="#b46b28"/><stop offset="1" stopColor="#ffe59e"/></radialGradient>
 <linearGradient id="silk"><stop stopColor="#bbfffa"/><stop offset=".48" stopColor="#4addd5" stopOpacity="0"/><stop offset="1" stopColor="#ffdf91"/></linearGradient>
 </defs>
 <g transform="translate(282 173)">
 {[0,1,2].map(n=><ellipse key={n} rx={257-n*18} ry={62+n*9} transform={'rotate('+(-18+n*25)+')'} fill="none" stroke="url(#silk)" opacity=".55"/>)}
 <circle r="137" stroke="#90fae0" strokeOpacity=".32" strokeDasharray="1 6" fill="none"/>
 <circle r="122" fill="url(#tide)" stroke="url(#silk)" strokeWidth="2"/>
 <path d="M-104 -37Q-83 -106 0 -112Q-76 -96 -104 -37" fill="#ffffff85"/>
 <g className="scholar"><g transform="rotate(-10)">
 <path d="M-61 -14V34Q-3 76 63 35V-13" fill="url(#velvet)" stroke="#97e9d8"/>
 <path d="M-61 30Q-3 69 63 31V39Q-3 79 -61 38Z" fill="url(#metal)"/>
 <path d="M-106 -24L-105 -14L0 33L110 -13V-22" fill="url(#metal)"/>
 <path d="M-106 -24L0 -66L110 -22L0 24Z" fill="url(#velvet)" stroke="url(#metal)" strokeWidth="2"/>
 <path d="M-85 -24L0 -58L88 -22L0 15Z" stroke="#ffdfa577" fill="none"/>
 <path d="M0 -23L79 -5L84 45" stroke="url(#metal)" fill="none" strokeWidth="4"/>
 <ellipse cy="-23" rx="10" ry="5" fill="url(#pearl)"/><circle cx="84" cy="44" r="6" fill="url(#pearl)"/><path d="M80 49L74 77Q87 83 96 76L88 49Z" fill="url(#metal)"/>
 </g></g>
 <path d="M-247 79C-215 186 277 2 242 -80" fill="none" stroke="url(#silk)" strokeWidth="2"/>
 <g className="sat"><circle cx="-195" cy="106" r="17" fill="url(#pearl)"/><circle cx="176" cy="-108" r="26" fill="url(#tide)"/><circle cx="219" cy="62" r="9" fill="url(#pearl)"/></g>
 {[-1,1].map(n=><path key={n} transform={'translate('+n*153+' '+n*89+')'} className="glint" fill="#fff3c9" d="M0 -17Q1 -1 15 0Q1 1 0 17Q-1 1 -15 0Q-1 -1 0 -17"/>)}
 </g></svg>
}
