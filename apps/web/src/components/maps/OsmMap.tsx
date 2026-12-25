/**
 * A fixed OpenStreetMap view built from map tiles: needs no API key and no map library.
 * OpenStreetMap requires the visible attribution and allows only light use of its tile server.
 */
export interface OsmPin { id: string; lat: number; lng: number; title: string; href?: string; active?: boolean }
export interface Bounds { west: number; east: number; south: number; north: number }

export const BANGLADESH: Bounds = { west: 87.6, east: 93.1, south: 20.4, north: 26.8 };

/** A square-ish window around one place. */
export const around = (lat: number, lng: number, span = 0.5): Bounds => ({ west: lng - span, east: lng + span, south: lat - span * 0.7, north: lat + span * 0.7 });

const tileX = (lng: number, z: number) => ((lng + 180) / 360) * 2 ** z;
const tileY = (lat: number, z: number) => ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * 2 ** z;

export function OsmMap({ bounds, zoom, pins, label, className = '' }: { bounds: Bounds; zoom: number; pins: OsmPin[]; label: string; className?: string }) {
  const x0 = tileX(bounds.west, zoom), x1 = tileX(bounds.east, zoom);
  const y0 = tileY(bounds.north, zoom), y1 = tileY(bounds.south, zoom);
  const w = x1 - x0, h = y1 - y0;
  const tiles: Array<[number, number]> = [];
  for (let x = Math.floor(x0); x < x1; x++) for (let y = Math.floor(y0); y < y1; y++) tiles.push([x, y]);
  const pct = (v: number) => `${v * 100}%`;
  return (
    <figure className={className}>
      <div role="group" aria-label={label} className="relative w-full overflow-hidden rounded-[20px] border border-line bg-fill" style={{ aspectRatio: `${w} / ${h}` }}>
        {tiles.map(([x, y]) => (
          <img key={`${x}-${y}`} src={`https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`} alt="" className="absolute max-w-none" style={{ left: pct((x - x0) / w), top: pct((y - y0) / h), width: pct(1.002 / w), height: pct(1.002 / h) }} />
        ))}
        {pins.map((p) => {
          const style = { left: pct((tileX(p.lng, zoom) - x0) / w), top: pct((tileY(p.lat, zoom) - y0) / h) };
          const body = (
            <>
              <span className="rounded-full bg-[#102a43] px-2.5 py-1 text-[11px] font-bold whitespace-nowrap text-white shadow group-hover:bg-primary sm:text-xs">{p.title}</span>
              <span className={`mt-0.5 size-3.5 rounded-full border-2 border-white shadow ${p.active === false ? 'bg-[#667085]' : 'bg-coral'}`} />
            </>
          );
          const cls = 'group absolute flex -translate-x-1/2 -translate-y-[calc(100%-7px)] flex-col items-center';
          return p.href ? <a key={p.id} href={p.href} className={`${cls} hover:z-10`} style={style}>{body}</a> : <span key={p.id} className={cls} style={style}>{body}</span>;
        })}
      </div>
      <figcaption className="mt-1.5 text-right text-xs text-muted">Map © <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a></figcaption>
    </figure>
  );
}
