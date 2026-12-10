// Filled glyphs, drawn in the current text colour. Most are from SVG Repo, with sources and
// licenses in NOTICE; to add one, copy its viewBox and path data here and credit it there.

interface Glyph { viewBox: string, d: string, evenOdd?: boolean }

const GLYPHS = {
  // An anvil. game-icons.net, CC BY 3.0.
  anvil: { viewBox: '0 0 512 512', d: 'M128.688 115.594v147.75h285v-147.75h-285zm-111.844 20.47c17.374 47.14 54.372 80.413 94.906 93.81v-93.81H16.844zm414.375 12.31v88.657c21.457-9.083 42.92-25.257 64.374-47.374-21.52-22.562-42.633-35.173-64.375-41.28zm-226.25 132.47c-12.15 38.536-33.897 71.5-60.595 100.47l257.844-.002c-28.705-29.016-49.952-62.054-61.5-100.468H204.97zM101.843 400v43.78h337.562V400H101.844z' },
  // A flag on a pole. Noah Jacobus, public domain.
  flag: { viewBox: '0 0 16 16', d: 'M1 1V16H3V10H7L9 12H15V3H9L7 1H1Z' },
  // A head and shoulders. blivesta (Flexicon), MIT.
  person: { viewBox: '0 0 32 32', d: 'M16 15.503A5.041 5.041 0 1 0 16 5.42a5.041 5.041 0 0 0 0 10.083zm0 2.215c-6.703 0-11 3.699-11 5.5v3.363h22v-3.363c0-2.178-4.068-5.5-11-5.5z' },
  // A scroll. Shannon E. Thomas, CC BY.
  scroll: { viewBox: '0 0 32 32', d: 'M24,19V7c0-1.657-1.343-3-3-3H7C5.343,4,4,5.343,4,7v5h4v12c0,1.657,1.343,3,3,3h14 c1.657,0,3-1.343,3-3v-5H24z M8,10H6V7c0-0.551,0.449-1,1-1c0.552,0,1,0.448,1,1V10z M10,24V7c0-0.35-0.06-0.687-0.171-1H21 c0.551,0,1,0.449,1,1v12H12v5c0,0.552-0.448,1-1,1C10.449,25,10,24.551,10,24z M26,24c0,0.551-0.449,1-1,1H13.829 C13.94,24.687,14,24.35,14,24v-3h12V24z M20,12h-8v-2h8V12z M20,16h-8v-2h8V16z' },
  // A sword. Zest Icons (32pixels), MIT.
  sword: { viewBox: '0 0 24 24', d: 'M19 1.48416e-05L23 0C23.2652 -9.53668e-07 23.5195 0.105355 23.7071 0.292891C23.8946 0.480426 24 0.73478 24 0.999997L24 5.00001C24 5.26523 23.8946 5.51958 23.7071 5.70712L11.9142 17.5L13.7071 19.2929C14.0976 19.6834 14.0976 20.3166 13.7071 20.7071C13.3166 21.0977 12.6834 21.0977 12.2929 20.7071L9.79289 18.2071L9.46376 17.878L5.9999 20.9955C6.00096 21.7635 5.70873 22.534 5.12132 23.1214C3.94975 24.293 2.05025 24.293 0.87868 23.1214C-0.292893 21.9498 -0.292893 20.0503 0.87868 18.8787C1.46607 18.2913 2.23647 17.9991 3.00451 18.0002L6.12202 14.5363L5.79287 14.2071L3.29289 11.7071C2.90237 11.3166 2.90237 10.6834 3.29289 10.2929C3.68342 9.90239 4.31658 9.90239 4.70711 10.2929L6.49998 12.0858L18.2929 0.292907C18.4804 0.105372 18.7348 1.57952e-05 19 1.48416e-05ZM7.91419 13.5L8.2071 13.7929L10.2071 15.7929L10.5 16.0858L22 4.5858L22 2L19.4142 2.00001L7.91419 13.5ZM7.53819 15.9524L5.00435 18.7678C5.0441 18.8035 5.08311 18.8405 5.12132 18.8787C5.15952 18.9169 5.19648 18.9559 5.23221 18.9957L8.04759 16.4618L7.53819 15.9524ZM3.20676 20.0214C2.88445 19.954 2.54009 20.0458 2.29289 20.293C1.90237 20.6835 1.90237 21.3166 2.29289 21.7072C2.68342 22.0977 3.31658 22.0977 3.70711 21.7072C3.95431 21.46 4.0461 21.1156 3.97862 20.7933C3.94032 20.6103 3.85075 20.4366 3.70711 20.293C3.56346 20.1493 3.3897 20.0597 3.20676 20.0214Z', evenOdd: true },
  // A trash can. Giovana (Iconship Interface Icons), CC BY. Framed tighter than its 0 0 24 24
  // canvas, which leaves the can small at button size; the path is unchanged.
  trash: { viewBox: '3 3 18 18', d: 'M9 4.5V6H6V7.5H18V6H15V4.5H9ZM6.75 8.25H8.25V17.6893L8.56066 18H15.4393L15.75 17.6893V8.25H17.25V18.3107L16.0607 19.5H7.93934L6.75 18.3107V8.25Z', evenOdd: true },
  // A pen. SVG Repo (Minimalistic Linear Icons), SVG Repo License.
  pen: { viewBox: '0 0 1024 1024', d: 'M710.695 80.787l211.189 211.189-600.81 600.809H109.885V681.596l600.81-600.81zM195.219 716.942v90.51h90.509L695.61 397.57l-90.51-90.509-409.881 409.881zM665.44 246.721l90.51 90.51 45.255-45.255-90.51-90.51-45.255 45.255z' },
  // A skull, eyes, nose and teeth cut out. Drawn for Quill.
  skull: {
    viewBox: '0 0 24 24',
    d: 'M12 2C7.03 2 3 5.8 3 10.5c0 2.9 1.5 5.4 4 6.9V20a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-2.6c2.5-1.5 4-4 4-6.9C21 5.8 16.97 2 12 2z'
      + ' M8.5 9a2.25 2.25 0 1 0 0 4.5a2.25 2.25 0 1 0 0-4.5z M15.5 9a2.25 2.25 0 1 0 0 4.5a2.25 2.25 0 1 0 0-4.5z'
      + ' M12 14l-1.25 2.25h2.5z M10.25 18.5h.75V21h-.75z M13 18.5h.75V21H13z',
    evenOdd: true,
  },
} satisfies Record<string, Glyph>;

export type GlyphName = keyof typeof GLYPHS;

export function Glyph({ name, size, className }: {
  name: GlyphName,
  size: number,
  className?: string,
}) {
  const glyph: Glyph = GLYPHS[name];
  return (
    <svg className={className} viewBox={glyph.viewBox} width={size} height={size} aria-hidden="true" fill="currentColor">
      <path d={glyph.d} fillRule={glyph.evenOdd ? 'evenodd' : undefined} clipRule={glyph.evenOdd ? 'evenodd' : undefined} />
    </svg>
  );
}
