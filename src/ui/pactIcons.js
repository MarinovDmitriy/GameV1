// One hand-drawn sign per bargain (24×24, inherits the text colour).
const P = {
  crowns:  '<path d="M3 18h18M4 15 3 6l5 4 4-7 4 7 5-4-1 9z"/><circle cx="12" cy="12.5" r="1.4" fill="currentColor"/>',
  glass:   '<path d="M8 3a2.4 2.4 0 0 1 4 1 2.4 2.4 0 0 1 4-1 2.5 2.5 0 0 1-1 4l-1 10a2.5 2.5 0 0 1-1 4 2.4 2.4 0 0 1-2-1 2.4 2.4 0 0 1-3 1 2.5 2.5 0 0 1 0-4L9 7a2.5 2.5 0 0 1-1-4z"/><path d="m9.500 9 3 2.500-2.500 2 3 2.500"/>',
  legion:  '<path d="M5 21V9a3.500 3.500 0 0 1 7 0v12M12 21v-9a3.500 3.500 0 0 1 7 0v9M2 21h20M8.500 10v5M7 11.700h3M15.500 13v4M14 14.500h3"/>',
  powder:  '<circle cx="10.500" cy="14.500" r="6.500"/><path d="m15 9.500 2.500-2.500M17.500 7c1.500-2 3-1 3.500 0M20 2v2M23 6h-1.500M8 13.500h.01M13 13.500h.01M8.500 17.500h4" />',
  gallop:  '<path d="M6 21c-1-5 1-7 3-9L5 13l-2-2 5-6 3-3 1 3c5 1 8 5 8 16"/><path d="M9.500 7.500h.01M14 6c2 2 3 4 3 7M12 12c0 3-2 4-2 9"/>',
  thirst:  '<path d="M6 3h12c0 6-2 9-6 9S6 9 6 3zM12 12v7M8 21h8M7 6.500h10"/><path d="M20 12c1.500 2 1.500 4 0 4s-1.500-2 0-4z" fill="currentColor"/>',
  avarice: '<path d="M9 6 7 3h10l-2 3M9 6h6c4 4 6 7 6 11 0 3-2 4-4 4H7c-2 0-4-1-4-4 0-4 2-7 6-11z"/><path d="M14.500 11.500c-1-1-5-1-5 .8 0 2 5 1.200 5 3.200 0 1.800-4 1.800-5 .5M12 10v8"/>',
  martyr:  '<path d="M12 21C5 16 3 12.500 3 9a4.500 4.500 0 0 1 9-1.500A4.500 4.500 0 0 1 21 9c0 3.500-2 7-9 12z"/><path d="M19 3 6 18M15.500 3.500 19 3l-.3 3.500M6 18l-.5-3M6 18l3 .3"/>',
  witch:   '<path d="M6 2h12M6 22h12M7 2c0 6 4 7 4 10s-4 4-4 10M17 2c0 6-4 7-4 10s4 4 4 10"/><path d="M9.500 20h5L12 16.500zM10 7h4" fill="currentColor"/>',
  omenist: '<path d="M16 3a9.500 9.500 0 1 0 5 13A8 8 0 0 1 16 3z"/><path d="m18 6 .8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8zM9 12h.01M8 16h.01M12 15h.01"/>',
  hubris:  '<path d="M12 2v16M9 5h6M12 18l-2 4h4zM4 9c0 5 3 8 8 9 5-1 8-4 8-9l-4 2-4-3-4 3z"/>',
  scholar: '<path d="M12 6C9 4 6 4 3 4.500v14c3-.5 6-.5 9 1.500 3-2 6-2 9-1.500v-14C18 4 15 4 12 6zM12 6v14"/><path d="M6 11c1.500-1.500 3-1.500 4 0-1 1.300-2.500 1.300-4 0zM15 9h3M15 12h3"/>',
  eclipse: '<circle cx="12" cy="12" r="6" fill="currentColor"/><path d="M12 1.500v2.500M12 20v2.500M1.500 12H4M20 12h2.500M4.600 4.600l1.800 1.800M17.600 17.600l1.800 1.800M19.400 4.600l-1.800 1.800M6.400 17.600l-1.800 1.800"/>',
  titans:  '<path d="M2 21 9 5l3 5 2.500-4L22 21zM9 5l-1 6 2 2-1.500 4M14.500 6l1 6-1.500 2 2 4"/>',
  beggar:  '<path d="M4 11h16c0 5-3 8-8 8s-8-3-8-8zM9 19l-1.500 3h9L15 19M6 11l-.500-6L9 8l3-5 3 5 3.500-3-.500 6"/>',
  borrowed: '<circle cx="12" cy="13" r="8.500"/><path d="M12 8v5l3.500 2M9.500 1.500h5M12 1.500v3M4 21 2.500 22.500M20 21l1.500 1.500M12 13l-4-1.500"/>',
};
export const pactIcon = (id) => `<svg class="pic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${P[id] ?? ''}</svg>`;
export const PACT_ICON_IDS = Object.keys(P);
