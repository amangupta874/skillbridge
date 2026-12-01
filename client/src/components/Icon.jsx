const paths = {
  home: 'M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3z',
  compass: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm4-14-2.5 5.5L8 16l2.5-5.5L16 8Z',
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  file: 'M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6',
  exchange: 'M4 7h15m-4-4 4 4-4 4M20 17H5m4-4-4 4 4 4',
  people:
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm8-7.8a4 4 0 0 1 0 7.6',
  trend: 'M4 4v16h16M8 15l4-4 3 3 5-6',
  profile: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m12-14a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  edit: 'M12 20H4v-8m5 3 1-4L19 2l3 3-9 9-4 1Zm8-11 3 3',
  logout: 'M11 4H4v16h7m-2-8h12m-4-4 4 4-4 4',
  plus: 'M12 5v14M5 12h14',
  menu: 'M4 6h16M4 12h16M4 18h16',
  close: 'm6 6 12 12M18 6 6 18',
  right: 'M4 12h15m-6-6 6 6-6 6',
  external: 'M7 17 17 7M7 7h10v10',
  chevron: 'm9 6 6 6-6 6',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 8-3 9h18c0-1-3-2-3-9M10 21h4',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 4 4',
  filter: 'M4 7h16M7 12h10m-7 5h4',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-15v5l3 2',
  cap: 'm2 10 10-5 10 5-10 5zm4 2v5c3.5 2.5 8.5 2.5 12 0v-5m4-2v6',
};

export default function Icon({ name, className = 'size-5' }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
