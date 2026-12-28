import { PLACE_PHOTOS } from '@/lib/placePhotos';
import { PlaceImage } from '@/components/PlaceImage';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { around, BANGLADESH, OsmMap } from '@/components/maps/OsmMap';
import { PLACE_GUIDES } from '@/lib/placeGuides';
import { PostCard } from '@/components/PostCard';
import { ConfigNotice, LinkButton } from '@/components/ui';
import { supabaseConfigured } from '@/lib/env';
import { enrichPosts } from '@/lib/feed';
import { createAnonSupabase, createServerSupabase, getUser } from '@/lib/supabase/server';
import { DestinationActions } from './DestinationActions';

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  if (!supabaseConfigured) return { title: 'Destination' };
  const { data } = await createAnonSupabase().from('destinations').select('name,description,region,country').eq('slug', slug).eq('is_published', true).maybeSingle();
  if (!data?.name) return { title: 'Destination not found', robots: { index: false } };
  return { title: data.name, description: (data.description || `Explore ${data.name} on SoloTrav.`).slice(0, 160), alternates: { canonical: `/destinations/${slug}` } };
}

const panel = 'rounded-[20px] border border-line bg-surface p-6';
const cap = (s: string | null) => (s ? s[0]!.toUpperCase() + s.slice(1) : '');

export default async function DestinationPage({ params }: P) {
  const { slug } = await params;
  if (!supabaseConfigured) return <ConfigNotice what="Supabase" vars={['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY']} />;
  const db = await createServerSupabase();
  const user = await getUser();
  const { data: d } = await db.from('destinations').select('*').eq('slug', slug).eq('is_published', true).maybeSingle();
  if (!d || !d.name) notFound();

  const [{ data: feedRows }, saved, myTrips, planning, tips, others] = await Promise.all([
    db.rpc('get_home_feed', { p_scope: 'discover', p_limit: 50 }),
    user ? db.from('saved_items').select('id').eq('user_id', user.id).eq('item_type', 'destination').eq('item_id', d.id).maybeSingle() : Promise.resolve({ data: null }),
    user ? db.from('trips').select('id,title').eq('owner_id', user.id).in('status', ['draft', 'planned', 'active']).order('created_at', { ascending: false }) : Promise.resolve({ data: [] }),
    db.from('trip_stops').select('trip_id', { count: 'exact', head: true }).eq('destination_id', d.id),
    db.from('trip_stops').select('tip,trip:trips(owner_id)').eq('destination_id', d.id).not('tip', 'is', null).limit(5),
    db.from('destinations').select('id,slug,name,category,latitude,longitude').eq('is_published', true).not('name', 'is', null).neq('id', d.id).not('latitude', 'is', null).limit(60),
  ]);
  const here = ((feedRows ?? []) as Array<{ destination_id: string | null }>).filter((r) => r.destination_id === d.id).slice(0, 6);
  const posts = await enrichPosts(db, here as never, user?.id);
  const guide = PLACE_GUIDES[slug];
  const at = d.latitude != null && d.longitude != null ? { lat: d.latitude as number, lng: d.longitude as number } : null;
  // Straight-line distance (haversine); road journeys are longer.
  const km = (lat: number, lng: number) => { const r = Math.PI / 180; const h = Math.sin(((lat - at!.lat) * r) / 2) ** 2 + Math.cos(at!.lat * r) * Math.cos(lat * r) * Math.sin(((lng - at!.lng) * r) / 2) ** 2; return Math.round(12742 * Math.asin(Math.sqrt(h))); };
  const nearby = at ? (others.data ?? []).map((o) => ({ ...o, km: km(o.latitude as number, o.longitude as number) })).sort((x, y) => x.km - y.km).slice(0, 4) : [];

  return (
    <article>
      <nav aria-label="Breadcrumb" className="mb-3 text-[13px] text-muted"><Link href="/explore" className="font-semibold text-primary">Explore</Link> / {d.country ?? 'Destinations'}{d.region ? ` / ${d.region}` : ''}</nav>
      <PlaceImage slug={slug} category={d.category} className="h-[240px] rounded-[28px] lg:h-80" />
      {PLACE_PHOTOS[slug] && <p className="mt-1.5 text-right text-xs text-muted">Photo: <a className="underline" href={PLACE_PHOTOS[slug].source} target="_blank" rel="noreferrer">{PLACE_PHOTOS[slug].author}, {PLACE_PHOTOS[slug].licence}, Wikimedia Commons</a> (cropped)</p>}
      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[1fr_340px]">
        <div className="flex min-w-0 flex-col gap-6">
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-4xl leading-tight font-extrabold text-navy">{d.name}</h1>
              <p className="mt-1 text-[15px] text-muted">{[cap(d.category), d.region, d.country].filter(Boolean).join(' · ')}</p>
            </div>
            {user ? <DestinationActions destinationId={d.id} slug={slug} saved={Boolean(saved.data)} trips={(myTrips.data ?? []) as Array<{ id: string; title: string }>} /> : <LinkButton href={`/login?next=/destinations/${slug}`}>Log in to save or plan</LinkButton>}
          </header>

          <section className={panel}><h2 className="mb-2 text-xl font-extrabold">About</h2><p className="text-[15px] leading-6 text-body">{guide?.intro ?? (d.description || 'No description yet.')}</p></section>

          {guide && (
            <>
              <section className={panel}><h2 className="mb-3 text-xl font-extrabold">Highlights</h2><ul className="grid gap-3 sm:grid-cols-2">{guide.highlights.map(([name, text]) => <li key={name} className="rounded-2xl border border-line p-4"><b className="block text-[15px]">{name}</b><span className="mt-1 block text-sm leading-[21px] text-body">{text}</span></li>)}</ul></section>
              <section className={panel}><h2 className="mb-3 text-xl font-extrabold">Plan your visit</h2><dl className="space-y-3">{([['Best time', guide.bestTime], ['Getting there', guide.gettingThere], ['Where to stay', guide.stay]] as const).map(([k, v]) => <div key={k}><dt className="text-sm font-bold">{k}</dt><dd className="text-sm leading-[21px] text-body">{v}</dd></div>)}</dl></section>
              <section className={panel}><h2 className="mb-3 text-xl font-extrabold">Good to know</h2><ul className="list-disc space-y-1.5 pl-5 text-sm leading-[21px] text-body">{guide.tips.map((t) => <li key={t}>{t}</li>)}</ul><p className="mt-3 text-xs text-muted">General guidance only. Access rules, opening times and transport change, so check locally before you travel.</p></section>
            </>
          )}

          {at && (
            <section className={panel}>
              <h2 className="mb-3 text-xl font-extrabold">Map</h2>
              <OsmMap label={`Map around ${d.name}`} bounds={around(at.lat, at.lng)} zoom={10} pins={[{ id: d.id, ...at, title: d.name }]} />
              <a className="text-sm font-semibold text-primary" target="_blank" rel="noopener noreferrer" href={`https://www.openstreetmap.org/?mlat=${at.lat}&mlon=${at.lng}#map=14/${at.lat}/${at.lng}`}>Open in OpenStreetMap ↗</a>
            </section>
          )}

          {nearby.length > 0 && (
            <section className={panel}><h2 className="mb-3 text-xl font-extrabold">Other places to visit</h2><ul className="grid gap-3 sm:grid-cols-2">{nearby.map((o) => <li key={o.id}><Link href={`/destinations/${o.slug}`} className="block overflow-hidden rounded-2xl border border-line hover:border-primary"><PlaceImage slug={o.slug} category={o.category} className="h-28" /><span className="block p-3"><b className="block text-sm">{o.name}</b><span className="text-xs text-muted">About {o.km} km in a straight line</span></span></Link></li>)}</ul></section>
          )}

          {(tips.data ?? []).length > 0 && (
            <section className={panel}><h2 className="mb-3 text-xl font-extrabold">Traveler tips</h2><ul className="space-y-2">{(tips.data ?? []).map((t, i) => <li key={i} className="border-t border-line pt-2 text-sm leading-[21px] text-body first:border-0 first:pt-0">“{t.tip}”</li>)}</ul></section>
          )}

          <section className={panel}>
            <h2 className="mb-3 text-xl font-extrabold">Traveler posts</h2>
            {posts.length === 0 ? <p className="text-muted">No posts about this place yet.</p> : <div className="space-y-4">{posts.map((p) => <PostCard key={p.id} post={p} signedIn={Boolean(user)} />)}</div>}
          </section>
        </div>

        <aside aria-label="Destination facts" className="flex flex-col gap-4 lg:sticky lg:top-24">
          <div className="flex flex-col gap-2.5 rounded-[20px] border border-line bg-surface p-5">
            <h2 className="text-base font-extrabold">At a glance</h2>
            {([['Travelers planning', String(planning.count ?? 0)], ['Category', cap(d.category) || '—'], ['Source', d.source === 'curated' ? 'SoloTrav' : 'Google Places']] as const).map(([k, v]) => (
              <div key={k} className="flex justify-between border-t border-line pt-2.5 text-sm"><span className="text-muted">{k}</span><b>{v}</b></div>
            ))}
          </div>
          {at && <OsmMap label={`${d.name} in Bangladesh`} bounds={BANGLADESH} zoom={7} pins={[{ id: d.id, ...at, title: d.name }]} />}
          <div className="rounded-2xl border border-ok bg-ok-soft p-3.5 text-[13px] leading-[19px]"><b>About tracking.</b> Visiting a place never records you. Tracking starts only when you start it in a trip.</div>
        </aside>
      </div>
    </article>
  );
}
