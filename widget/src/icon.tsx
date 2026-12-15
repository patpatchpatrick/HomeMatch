// Small line icons use the same 24-unit grid as the original location marker.
const paths = {
  home: "M3 10 12 2l9 8v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z M8 13l3 3 5-6",
  bed: "M3 19V8m18 11v-6H3m0 4h18M6 13V9h4v4m3 0V9h5a3 3 0 0 1 3 3",
  bath: "M2 12h20m-19 0 1 4a4 4 0 0 0 4 3h8a4 4 0 0 0 4-3l1-4M6 19l-1 2m13-2 1 2M5 12V6a3 3 0 0 1 5-1m-2 2 4-2",
  area: "M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5m4-7h8v8H8z",
  pin: "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  park: "M10 2 4 10h3l-5 7h16l-5-7h3Zm0 15v5m8-16 3 5h-2l3 5m-4 2v3",
  grocery: "M2 4h3l3 12h11l3-9H6M10 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0m9 0a1 1 0 1 1-2 0 1 1 0 1 1 2 0",
  cafe: "M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Zm13 1h2a3 3 0 1 1 0 6h-2M7 3v2m4-2v2m4-2v2",
  restaurant: "M4 3v5a3 3 0 0 0 6 0V3M7 3v18M19 21V3q-5 3-5 11h5",
  trailhead: "m2 19 8-15 8 15H2m12-8 3-5 6 13h-5M7 10l3 2 3-2",
  price: "M20 13 13 20a2 2 0 0 1-3 0l-8-8V3h9l9 7a2 2 0 0 1 0 3ZM8 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0",
  pool: "M8 13V5a2 2 0 0 1 4 0m3 8V5a2 2 0 0 1 4 0M8 8h7m-7 3h7M2 15q2 2 5 0t5 0 5 0 5 0M2 19q2 2 5 0t5 0 5 0 5 0",
  office: "M3 4h18v13H3zM12 17v4m-5 0h10",
  fence: "M4 21V6l2-3 2 3v15Zm12 0V6l2-3 2 3v15ZM8 9h8m-8 7h8",
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6m0-10v.1",
  check: "m4 12 5 5L20 6",
  star: "m12 2 3 6.5 7 1-5 5 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5-5 7-1Z",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3h.01",
  edit: "M3 7h5m4 0h9M3 17h10m4 0h4M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm5 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z",
  off: "M3 3l18 18M9 4h10a2 2 0 0 1 2 2v10M4 4a2 2 0 0 0-1 2v12a2 2 0 0 0 2 2h14M3 17l6-6 2 2m4-5a1 1 0 1 0 2 0 1 1 0 1 0-2 0",
  previous: "m15 6-6 6 6 6",
  next: "m9 6 6 6-6 6",
  external: "M6 18 18 6M7 6h11v11",
  close: "m6 6 12 12M6 18 18 6",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6",
};
export function Icon({ name, size = 18 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
