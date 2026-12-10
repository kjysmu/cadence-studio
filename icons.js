'use strict';
(() => {
  const paths = {
    shuffle:
      '<path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2.1 0 3.7-2.3 5-4.5M13.5 8.6C15.2 6.4 16.2 6 18 6h3m-3-3 3 3-3 3"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
    timer: '<circle cx="12" cy="14" r="7.5"/><path d="M12 14l2.8-3.7M9 2h6m-3 0v4m5.7 1.7 1.6-1.6"/>',
    layers: '<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
    play: '<path d="m8 5 10 7-10 7z" fill="currentColor" stroke-width="1.5"/>',
    stop: '<rect x="5.5" y="5.5" width="13" height="13" rx="1.5" fill="currentColor" stroke="none"/>',
    check: '<path d="m4.5 12 5 5 10-11"/>',
    person: '<circle cx="12" cy="7.5" r="3.6"/><path d="M4.5 20v-1.1c0-3.6 3.1-6 7.5-6s7.5 2.4 7.5 6V20"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    book: '<path d="M3 5c3-1 6-.9 9 1 3-1.9 6-2 9-1v13c-3-.9-6-.9-9 1-3-1.9-6-1.9-9-1zM12 6v13"/>',
    bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    flag: '<path d="M5 21V3m0 2c4-3 8 3 14 0v10c-6 3-10-3-14 0"/>',
    chart: '<path d="M4 20h16M6 16v-4m6 4V5m6 11V9"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4" cy="6" r=".7"/><circle cx="4" cy="12" r=".7"/><circle cx="4" cy="18" r=".7"/>',
    repeat: '<path d="M4.4 8A8 8 0 1 1 4 15m.2-11v4.5H9"/>',
    pencil: '<path d="m4 16 11-11 4 4L8 20l-5 1zM13 7l4 4"/>',
    award: '<circle cx="12" cy="9" r="6"/><path d="m8 14-1 7 5-2.4 5 2.4-1-7"/>',
    page: '<path d="M6 3h9l3 3v15H6zM14 3v5h4M9 12h6m-6 4h6"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    rhythm:
      '<path d="M8 17V6l11-2v11M8 9l11-2"/><ellipse cx="5.6" cy="17.6" rx="2.6" ry="1.7" transform="rotate(-20 5.6 17.6)" fill="currentColor"/><ellipse cx="16.6" cy="15.6" rx="2.6" ry="1.7" transform="rotate(-20 16.6 15.6)" fill="currentColor"/>',
    pitch:
      '<path d="M16.5 14c.4-3-3.5-5.6-6.8-3.3-4.6 3.4-1 8.5 3.7 7.4 3.9-.9 5.4-5.8 1.8-8.3-2.8-1.9-6.3 1-5.6 3.3M11.2 21c.4 1.8 3.8 1.8 3.7-1.1L11.8 5.8c-.9-4.8 3.1-6.1 3.3-2.6.2 3-3.2 5.2-5 7"/>',
    keys: '<rect x="2" y="4.5" width="20" height="15" rx="1.7"/><path d="M7 12v7m5-7v7m5-7v7"/><path d="M5.5 5h3v8h-3zm5 0h3v8h-3zm5 0h3v8h-3z" fill="currentColor" stroke="none"/>',
    intervals:
      '<path d="M3 18h17M3 13h17M3 8h17" opacity=".42" stroke-width="1"/><path d="M7 17V9m10 2V3M8 5l5-2"/><ellipse cx="5.3" cy="17.4" rx="2.3" ry="1.5" fill="currentColor"/><ellipse cx="15.3" cy="11.4" rx="2.3" ry="1.5" fill="currentColor"/>',
    chords:
      '<path d="M2 7h20M2 12h20M2 17h20" opacity=".42" stroke-width="1"/><path d="M15.2 16.5v-14"/><g fill="currentColor"><ellipse cx="13" cy="17" rx="2.4" ry="1.55"/><ellipse cx="13" cy="12" rx="2.4" ry="1.55"/><ellipse cx="13" cy="7" rx="2.4" ry="1.55"/></g>',
    terms:
      '<path d="M7 14h9M4.5 20c3 2.6 6.2-.7 7.2-5.4L14 6.2c.9-4.2 4.7-5.7 6.1-2.4m-13 6.5h9.7" stroke-width="2.35"/>',
    context:
      '<path d="M3 5h18M3 8.5h18M3 12h18M3 15.5h18M3 19h18" opacity=".5" stroke-width=".9"/><path d="M9 15V7l8-1v7"/><ellipse cx="7.2" cy="15.5" rx="2" ry="1.2" fill="currentColor"/><ellipse cx="15.3" cy="13.4" rx="2" ry="1.2" fill="currentColor"/>',
  };
  window.Cadence.icon = (name, size = 20) =>
    '<svg class="icon" aria-hidden="true" width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' +
    (paths[name] || '') +
    '</svg>';
})();
