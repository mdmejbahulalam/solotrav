/** General visitor notes for the curated places. Conditions change, so the page tells visitors to check locally. */
export interface PlaceGuide { intro: string; highlights: Array<[string, string]>; bestTime: string; gettingThere: string; stay: string; tips: string[] }

export const PLACE_GUIDES: Record<string, PlaceGuide> = {
  'coxs-bazar': {
    intro: 'Cox’s Bazar is Bangladesh’s best-known seaside town, on the Bay of Bengal in Chattogram Division. Its long, mostly unbroken sandy beach draws visitors all year, with quieter stretches south of the town along the Marine Drive road.',
    highlights: [['Laboni and Sugandha beaches', 'The busiest stretches, close to hotels and food stalls. Popular at sunset.'], ['Himchari', 'Green hills beside the sea, south of town, with a viewpoint.'], ['Inani Beach', 'A calmer beach known for the rocks that show at low tide.'], ['Marine Drive', 'A coastal road running south towards Teknaf, with the sea on one side and hills on the other.'], ['Maheshkhali', 'A nearby island reached by boat, known for the Adinath Temple.']],
    bestTime: 'November to February is cooler and drier. The monsoon, roughly June to September, brings rough seas.',
    gettingThere: 'Fly to Cox’s Bazar from Dhaka, or travel by long-distance bus or train. Locally, use auto-rickshaws and open jeeps.',
    stay: 'There is a wide range of hotels near Kolatoli, Sugandha and Laboni. Book early for winter weekends and public holidays.',
    tips: ['Swim only where lifeguards are on duty and obey the warning flags.', 'Check tide times before walking far along the sand.', 'Agree fares before you get into a vehicle or boat.'],
  },
  'sajek-valley': {
    intro: 'Sajek is a string of hilltop villages in Rangamati District, known for mornings when cloud fills the valleys below. The usual road in is from Khagrachhari.',
    highlights: [['Ruilui Para', 'The main village, with most cottages and places to eat.'], ['Konglak Hill', 'A short climb to one of the highest viewpoints in the area.'], ['Sunrise and cloud views', 'Early morning is the time to see the valleys under cloud.'], ['Local food', 'Try bamboo chicken and hill produce.']],
    bestTime: 'The rainy season and early winter often give the best clouds. Heavy rain can disrupt the roads.',
    gettingThere: 'Take a bus to Khagrachhari, then a shared jeep. Vehicles usually travel in escorted convoys at set times.',
    stay: 'Cottages and resorts in Ruilui Para. Power and water can be limited.',
    tips: ['Carry your national ID or passport for checkpoints.', 'Check current access rules before you set out; foreign visitors may need permission.', 'Bring cash, and expect patchy mobile signal.'],
  },
  'sylhet-ratargul': {
    intro: 'Ratargul is a freshwater swamp forest in Sylhet where trees stand in the water for part of the year. Visitors explore it by small wooden boat.',
    highlights: [['Boat ride among the trees', 'Glide under the canopy along narrow channels.'], ['Watchtower', 'Look out over the treetops when it is open.'], ['Birds and wildlife', 'Go quietly and early for the best chance of seeing them.']],
    bestTime: 'June to October, when the water is high. In the dry season much of the forest floor is exposed.',
    gettingThere: 'Travel to Sylhet city, then go by road to one of the boat points near Gowainghat.',
    stay: 'Most visitors stay in Sylhet city and make a day trip.',
    tips: ['Wear a life jacket on the boat.', 'Take your rubbish back with you.', 'Watch for leeches and snakes, and do not reach into the branches.'],
  },
  'old-dhaka': {
    intro: 'Old Dhaka is the historic heart of the capital, along the Buriganga river: narrow lanes, rickshaws, trading streets and some of the city’s best-loved food.',
    highlights: [['Lalbagh Fort', 'A 17th-century Mughal fort complex with gardens.'], ['Ahsan Manzil', 'The pink riverside palace of the Nawabs of Dhaka, now a museum.'], ['Sadarghat', 'A busy river port full of launches and small boats.'], ['Shankhari Bazaar', 'A lane known for conch-shell craftwork.'], ['Food', 'Look for biryani, bakarkhani and sweets.']],
    bestTime: 'November to February for walking. Friday mornings are usually quieter on the roads.',
    gettingThere: 'Use a rickshaw, auto-rickshaw or ride-hailing app, and allow plenty of time for traffic.',
    stay: 'Many travelers stay elsewhere in Dhaka and visit for the day.',
    tips: ['Check museum opening days before you go.', 'Keep your phone and bag secure in crowds.', 'Ask before photographing people.'],
  },
  'bandarban-nilgiri': {
    intro: 'Nilgiri is a high viewpoint and hill resort in Bandarban District, on the road from Bandarban town towards Thanchi. On some mornings you can look down on the clouds.',
    highlights: [['Nilgiri viewpoint', 'Wide views across ridge after ridge of hills.'], ['Chimbuk Hill', 'A well-known stop on the way up.'], ['Shoilo Propat', 'A small waterfall closer to Bandarban town.'], ['Golden Temple', 'A hilltop Buddhist temple near the town; check whether it is open to visitors.']],
    bestTime: 'October to February for clear views; the monsoon for greener hills and more cloud.',
    gettingThere: 'Bus to Bandarban town, then hire a jeep. The road has steep bends and checkpoints.',
    stay: 'Resort rooms at Nilgiri are limited; many visitors stay in Bandarban town.',
    tips: ['Carry ID for checkpoints and check current travel restrictions first.', 'Start early so you are back down before dark.', 'Respect the customs of local communities.'],
  },
};
