const paths = {
  home: <><path d="M3 11l9-7.5L21 11" /><path d="M5.5 9.5V20h13V9.5" /><path d="M10 20v-5.5h4V20" /></>,
  books: <><rect x="3.5" y="4" width="5" height="16" rx="1" /><rect x="10" y="4" width="5" height="16" rx="1" /><path d="M16.5 6.5l4 1-3.4 12.6-4-1" /></>,
  grid: <><rect x="4" y="4" width="6.5" height="6.5" rx="1.6" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6" /></>,
  user: <><circle cx="12" cy="8.5" r="3.6" /><path d="M4.8 20c.9-3.4 3.7-5.4 7.2-5.4s6.3 2 7.2 5.4" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4" /></>,
  moon: <><path d="M20 14.5A8.2 8.2 0 1 1 9.5 4a6.6 6.6 0 0 0 10.5 10.5z" /></>,
  flame: <><path d="M12 3c3.2 3.6 5.5 5.9 5.5 9.2A5.5 5.5 0 0 1 12 18a5.5 5.5 0 0 1-5.5-5.8C6.5 8.9 8.8 6.6 12 3z" /><path d="M12 18a2.6 2.6 0 0 0 2.6-2.7c0-1.4-.9-2.6-2.6-4.3-1.7 1.7-2.6 2.9-2.6 4.3A2.6 2.6 0 0 0 12 18z" /></>,
  check: <><path d="M4.5 12.5l5 5 10-11" /></>,
  x: <><path d="M6 6l12 12M18 6L6 18" /></>,
  chevron: <><path d="M14 6l-6 6 6 6" /></>,
  play: <><circle cx="12" cy="12" r="8.5" /><path d="M10.2 8.8v6.4l5.3-3.2z" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" /><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5A2.5 2.5 0 0 1 4 20.5z" /></>,
  pen: <><path d="M4 20l4.5-1 10-10a2.5 2.5 0 0 0-3.5-3.5l-10 10z" /><path d="M13.5 6.5l4 4" /></>,
  chat: <><path d="M20 12.5c0 3.6-3.6 6.5-8 6.5a9.6 9.6 0 0 1-2.6-.35L5 20.5l1-3.1A6.6 6.6 0 0 1 4 12.5C4 8.9 7.6 6 12 6s8 2.9 8 6.5z" /></>,
  target: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4" /><circle cx="12" cy="12" r="1" /></>,
  chart: <><path d="M4 20V9M10 20V4M16 20v-7M22 20H2" /></>,
  logout: <><path d="M15 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-2" /><path d="M10 12h11M18 9l3 3-3 3" /></>,
  atom: <><circle cx="12" cy="12" r="2.2" /><ellipse cx="12" cy="12" rx="9" ry="4" /><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(60 12 12)" /><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(120 12 12)" /></>,
  flask: <><path d="M9 3h6M10 3v5.5L5.2 17A2.6 2.6 0 0 0 7.5 21h9a2.6 2.6 0 0 0 2.3-4L14 8.5V3" /><path d="M7.5 15h9" /></>,
  sigma: <><path d="M17 5H7l6 7-6 7h10" /></>,
  globe: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.4 2.4 2.4 14.6 0 17M12 3.5c-2.4 2.4-2.4 14.6 0 17" /></>,
  scroll: <><path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 0 2 2H8a2 2 0 0 1-2-2z" /><path d="M6 4a2 2 0 0 0-2 2v1h2" /><path d="M9.5 9h6M9.5 13h6" /></>,
  compass: <><circle cx="12" cy="12" r="8.5" /><path d="M14.8 9.2l-1.6 4.2-4.2 1.6 1.6-4.2z" /></>,
  bulb: <><path d="M9.5 18h5M10 21h4" /><path d="M12 3a6 6 0 0 1 3.6 10.8c-.6.5-.9 1.1-.9 1.7H9.3c0-.6-.3-1.2-.9-1.7A6 6 0 0 1 12 3z" /></>
}

export function Icon({ name, className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {paths[name] || paths.grid}
    </svg>
  )
}
