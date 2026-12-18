const icons = {
  book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14"/>',
  scroll:'<path d="M6 17V5a3 3 0 0 1 3-3h10a3 3 0 0 0-3 3v14a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-2h8v2a3 3 0 0 0 3 3M19 2q3 0 3 3v2h-6M9 8h4m-4 4h4"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m3.8 18 5.4-5 3.1 2.8 4.3-5 4.4 4.6"/>',
  game:'<path d="M8 5h8q4 0 5 5l1.2 6q.5 6-4.1 2L16 15H8l-2.3 3q-4 4-4-2l1-6Q4 5 8 5Z"/><path d="M6 10h4m-2-2v4m7-1h.1m2.8-2h.1"/>',
  list:'<rect width="9" height="4" x="7.5" y="2.5" rx="1.5"/><path d="M7 4H6q-2 0-2 2v13q0 2 2 2h12q2 0 2-2V6q0-2-2-2h-1M8 13l3 3 5-6"/>',
  pages:'<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M5 17h15M9 3v14m4-9h3m-3 4h2"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  map:'<path d="m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3ZM9 3v15m6-12v15"/>',
  pin:'<path d="M20 10q0 5-8 12-8-7-8-12a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>',
  play:'<path fill="currentColor" d="M6 4.5q0-2 2-1l12 7.2q2 1.3 0 2.6L8 20.5q-2 1-2-1Z" stroke-width="1.2"/>',
  expand:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  edit:'<path d="m4 16 12-12q1.5-2 4 0t0 4L8 20l-5 1Zm10-10 4 4M12 21h9"/>',
  x:'<path d="M6 6l12 12M6 18 18 6"/>',
  next:'<path d="m9 5 7 7-7 7"/>',
  prev:'<path d="m15 5-7 7 7 7"/>',
  right:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
  down:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  bowl:'<path d="M2 11h20c-2 11-18 11-20 0ZM8 21h8M8 8q2-1 0-3M12 8q2-2 0-5M16 8q2-1 0-3"/>',
  star:'<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>',
  back:'<path d="M4 12h16M11 5l-7 7 7 7"/>',
  zoom:'<circle cx="10" cy="10" r="7"/><path d="m16 16 5 5M7 10h6m-3-3v6"/>'
};
function icon(name, size=19) {
  return `<svg class="icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
}
const flourish = '<svg aria-hidden="true" viewBox="0 0 80 26" width="80" height="26" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.6"><path d="M1 18H58c17 0 12-15 4-11 0-10-16-7-13 2 2 5 9 1 5-1M14 14h27c8 0 5-8 1-7-3-1-4 2-2 3M25 22h28m4 0h6M69 10q7 3 10-6M58 14q5 0 4-4"/></svg>';
