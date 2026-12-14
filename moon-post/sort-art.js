export function shape(id,bottle=false){
  const pink=id[0]==='p', fill=pink?'#ff9baf':'#83e6c7', dark=pink?'#b45078':'#27898a';
  // Hand-drawn pixel paths at native integer resolution.
  const seal=id[1]==='m'?
    '<path d="M19 9H24V11H21V14H20V19H22V21H27V20H29V18H31V22H29V24H26V26H18V24H15V21H13V14H15V11H19Z" fill="#473158"/><path d="M19 11H20V13H18V20H20V23H27V24H19V22H16V20H15V15H17V13H19Z" fill="#fff7c6"/>':
    '<path d="M21 8H24V11H26V14H33V18H30V20H28V23H29V27H25V25H20V27H16V23H17V20H15V18H12V14H19V11H21Z" fill="#633650"/><path d="M22 11H23V13H24V16H30V17H28V19H26V24H25V23H20V24H19V19H17V17H15V16H21V13H22Z" fill="#ffdd6b"/>';
  return `<svg aria-hidden="true" viewBox="0 0 45 34" shape-rendering="crispEdges">
    ${bottle?`<path fill="#432f59" d="M16 0H29V10H32V13H35V32H32V34H13V32H10V13H13V10H16Z"/>
      <path fill="${fill}" d="M18 5H27V11H30V14H33V30H31V32H14V30H12V14H15V11H18Z"/>
      <path fill="#f0b56b" d="M18 1H27V5H18Z"/><path fill="#fff9" d="M13 21H15V28H13Z"/>`:
    `<rect x="1" y="2" width="43" height="30" fill="#392b54"/>
      <rect x="3" y="4" width="39" height="26" fill="${fill}"/>
      <path fill="${dark}" d="M3 4H42V7L23 23L3 7ZM3 28H42V30H3Z"/>
      <path fill="${pink?'#ffc0ce':'#adffdf'}" d="M3 4H42V6L23 20L3 6Z"/>
      <path stroke="#fff" d="M4 5H41"/>`}
    ${seal}</svg>`;
}
export function lamp(color){
  const flame=color==='gold'?'#ffdb69':color==='mint'?'#91ffe0':'#9991bf';
  return `<svg class="night-lamp" viewBox="0 0 36 50" aria-hidden="true" shape-rendering="crispEdges" style="color:${flame}"><path stroke="#facc8e" fill="none" stroke-width="2" d="M12 14V4H24V14"/><path fill="#61315f" d="M6 16H30V43H6Z"/><path fill="currentColor" d="M8 17H28V41H8Z"/><path fill="#ffffc7" d="M12 19H14V40H12ZM22 19H24V40H22Z"/><path fill="#c47b5a" stroke="#fadd98" stroke-width="1.5" d="M2 16H34L25 10H11ZM6 41H30V46H6Z"/></svg>`;
}
