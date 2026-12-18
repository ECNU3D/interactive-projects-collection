const shapes = {
film:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4m-4 6h4m10-6h4m-4 6h4M7 12h10"/>',
people:'<circle cx="9" cy="7.7" r="3.6"/><path d="M2 20c0-8 14-8 14 0m-1-16q6 3 0 7m3 3q4 1 4 6"/>',
dish:'<path d="M2 11h20C21 22 3 22 2 11ZM8 21h8M7 8q3-1 0-4M12 8q3-2 0-6M17 8q3-1 0-4"/>',
pot:'<path d="M5 11h14v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2ZM3 8h18m-16 0Q7 2 19 8M12 4V2m-7 11H2m17 0h3"/>',
audit:'<rect width="9" height="4" x="7.5" y="2" rx="1.5"/><path d="M7 4H6q-2 0-2 2v13q0 2 2 2h12q2 0 2-2V6q0-2-2-2h-1M8 13l3 3 5-6"/>',
search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14"/>',
next:'<path d="m9 5 7 7-7 7"/>',back:'<path d="m15 5-7 7 7 7"/>',up:'<path d="M5 13l7-7 7 7m-7-6v14"/>',
check:'<path d="m4 12 5 5L20 6"/>',right:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
x:'<path d="M5 5l14 14M5 19 19 5"/>',
grid:'<rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><rect x="14" y="14" width="7" height="7" rx="1.2"/>',
list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5"/>',
zoom:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
link:'<path d="M14 4h6v6m0-6L10 14m0-9H6a2 2 0 0 0-2 2v11q0 2 2 2h11q2 0 2-2v-4"/>',
info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.1"/>',
edit:'<path d="M4 16 16 4q2-2 4 0 2 2 0 4L8 20l-5 1ZM14 6l4 4M12 21h9"/>',
play:'<path fill="currentColor" d="M6 5q0-2 2-1l12 7q2 1 0 2L8 20q-2 1-2-1Z"/>'
};
function icon(name,size=19){
 return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" fill="none">${shapes[name]}</svg>`;
}
