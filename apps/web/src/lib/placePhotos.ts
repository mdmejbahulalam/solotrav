/**
 * Openly licensed photos of the curated places, served from Wikimedia Commons.
 * CC BY-SA requires visible credit: keep author, licence and source with every entry.
 */
export interface PlacePhoto { src: string; alt: string; author: string; licence: string; source: string }

const thumb = (path: string) => `https://thumb.wikimedia.org/wikipedia/commons/thumb/${path}/1280px-${path.split('/')[2]}`;

export const PLACE_PHOTOS: Record<string, PlacePhoto> = {
  'coxs-bazar': { src: thumb('9/92/Cox%27s_Bazar_sea_beach_01.jpg'), alt: 'Cox’s Bazar sea beach', author: 'Tanweer Morshed', licence: 'CC BY-SA 3.0', source: 'https://commons.wikimedia.org/wiki/File:Cox%27s_Bazar_sea_beach_01.jpg' },
  'sajek-valley': { src: thumb('d/dc/Clouds_at_Sajek_Valley_20171220.jpg'), alt: 'Clouds over Sajek Valley', author: 'Sahriar ahmed tasvir', licence: 'CC BY-SA 4.0', source: 'https://commons.wikimedia.org/wiki/File:Clouds_at_Sajek_Valley_20171220.jpg' },
  'sylhet-ratargul': { src: thumb('6/63/Ratargul_Swamp_Forest%2C_Sylhet..jpg'), alt: 'Ratargul swamp forest', author: 'Sumon Mallick', licence: 'CC BY-SA 4.0', source: 'https://commons.wikimedia.org/wiki/File:Ratargul_Swamp_Forest,_Sylhet..jpg' },
  'old-dhaka': { src: thumb('a/a4/Street_scenes_in_old_Dhaka_03.jpg'), alt: 'A street in Old Dhaka', author: 'Kritzolina', licence: 'CC BY-SA 4.0', source: 'https://commons.wikimedia.org/wiki/File:Street_scenes_in_old_Dhaka_03.jpg' },
  'bandarban-nilgiri': { src: thumb('8/80/Nilgiri_Hill_Resort%2C_Nilgiri%2C_Bandarban_%289789%29.jpg'), alt: 'Nilgiri, Bandarban', author: 'Moheen Reeyad', licence: 'CC BY-SA 4.0', source: 'https://commons.wikimedia.org/wiki/File:Nilgiri_Hill_Resort,_Nilgiri,_Bandarban_(9789).jpg' },
};
