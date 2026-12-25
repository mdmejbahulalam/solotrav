import { PLACE_PHOTOS } from '@/lib/placePhotos';
import { Scene } from './Scene';

/** A place's photo when we have a licensed one, otherwise the labelled placeholder scene. */
export function PlaceImage({ slug, category, className = '' }: { slug?: string | null; category?: string | null; className?: string }) {
  const photo = slug ? PLACE_PHOTOS[slug] : undefined;
  if (!photo) return <Scene category={category} className={className} />;
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <img src={photo.src} alt={photo.alt} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      <span className="absolute right-1.5 bottom-1.5 max-w-[92%] truncate rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] text-white">{photo.author} · {photo.licence}</span>
    </div>
  );
}
