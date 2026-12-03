// Generates public/data/seed.json — the initial Christmas Road Trip 2026 dataset.
// Rules followed here:
//  * Nothing is marked booked. Preferred hotels are "preferred", everything else is research/candidate.
//  * Every researched fact carries a source and a verification state:
//      checked   = seen on an official page (via search) on CHECKED date — still re-confirm before booking
//      reported  = third-party listing or general knowledge; needs confirmation
//      conflict  = sources disagree
//      unverified= no source yet
//  * Coordinates flagged coord:'approx' are town/area-level planning positions, not addresses.
import fs from 'node:fs';
const CHECKED = '2026-11-28';
const src = (label, url, kind = 'official', note) => ({ label, url, kind, checked: CHECKED, ...(note ? { note } : {}) });
const TZ = { TX: 'America/Chicago', NM: 'America/Denver', AZ: 'America/Phoenix', CA: 'America/Los_Angeles', NV: 'America/Los_Angeles' };

// ---------------------------------------------------------------- places
const P = {};
const place = (id, name, kind, lat, lng, st, extra = {}) => { P[id] = { id, name, kind, lat, lng, state: st, tz: TZ[st], ...extra }; };
// Towns / overnight areas (kind: town)
place('dallas', 'Dallas', 'town', 32.7767, -96.7970, 'TX', { desc: 'Trip origin and final destination.' });
place('roswell', 'Roswell', 'town', 33.3943, -104.5230, 'NM', { desc: 'Day 1 overnight target. Pecos Valley town; UFO Museum downtown.' });
place('capitan', 'Capitan', 'town', 33.5451, -105.5725, 'NM', { desc: 'Small mountain town (6,350 ft), home of Smokey Bear Historical Park.' });
place('alamogordo', 'Alamogordo', 'town', 32.8995, -105.9603, 'NM', { desc: 'Gateway town for White Sands; Tesla Supercharger in town.' });
place('las_cruces', 'Las Cruces', 'town', 32.3199, -106.7637, 'NM');
place('deming', 'Deming', 'town', 32.2687, -107.7586, 'NM', { desc: 'Alternative Day 2 overnight on I-10.' });
place('lordsburg', 'Lordsburg', 'town', 32.3504, -108.7087, 'NM', { desc: 'Alternative Day 2 overnight on I-10.' });
place('willcox', 'Willcox', 'town', 32.2529, -109.8320, 'AZ', { desc: 'Day 2 overnight target; ~36 road miles from Chiricahua.' });
place('benson', 'Benson', 'town', 31.9679, -110.2943, 'AZ');
place('tucson', 'Tucson', 'town', 32.2226, -110.9747, 'AZ', { desc: 'Day 3 fallback overnight.' });
place('casa_grande', 'Casa Grande', 'town', 32.8795, -111.7574, 'AZ', { desc: 'Day 3 fallback overnight.' });
place('gila_bend', 'Gila Bend', 'town', 32.9478, -112.7168, 'AZ', { desc: 'Day 3 overnight target. Small desert town at the I-8 / AZ-85 junction.' });
place('dateland', 'Dateland', 'town', 32.7989, -113.5419, 'AZ', { coord: 'approx', desc: 'I-8 travel center (date shakes) with a large Supercharger.' });
place('yuma', 'Yuma', 'town', 32.6927, -114.6277, 'AZ', { desc: 'Day 3 stretch target; cuts ~115 mi off Day 4.' });
place('el_centro', 'El Centro', 'town', 32.7920, -115.5631, 'CA');
place('palm_springs', 'Palm Springs', 'town', 33.8303, -116.5453, 'CA');
place('lone_pine', 'Lone Pine', 'town', 36.6060, -118.0629, 'CA', { desc: 'Owens Valley town below Mt. Whitney; gateway to Alabama Hills.' });
place('beatty', 'Beatty', 'town', 36.9086, -116.7590, 'NV', { desc: 'Nevada gateway ~35 mi from Furnace Creek. Supercharger on site at Stagecoach Hotel.' });
place('pahrump', 'Pahrump', 'town', 36.2083, -115.9839, 'NV');
place('shoshone', 'Shoshone', 'town', 35.9730, -116.2700, 'CA', { coord: 'approx' });
place('baker', 'Baker', 'town', 35.2650, -116.0730, 'CA', { desc: 'I-15 town; very large Supercharger. North gateway to Mojave National Preserve via Kelbaker Rd.' });
place('henderson', 'Henderson', 'town', 36.0395, -114.9817, 'NV', { desc: 'Las Vegas outskirts option, away from Strip fireworks.' });
place('summerlin', 'Summerlin (west Las Vegas)', 'town', 36.1590, -115.3280, 'NV', { coord: 'approx', desc: 'Closest Las Vegas area to Red Rock Canyon; ~15 mi from Strip fireworks.' });
place('las_vegas', 'Las Vegas', 'town', 36.1699, -115.1398, 'NV');
place('kingman', 'Kingman', 'town', 35.1894, -114.0530, 'AZ');
place('flagstaff', 'Flagstaff', 'town', 35.1983, -111.6513, 'AZ', { desc: 'Day 14 overnight target at ~7,000 ft. Snow and ice are common in early January.' });
place('albuquerque', 'Albuquerque', 'town', 35.0844, -106.6504, 'NM', { desc: 'Possible split point for the long Day 15 drive.' });
place('tucumcari', 'Tucumcari', 'town', 35.1717, -103.7250, 'NM');
place('amarillo', 'Amarillo', 'town', 35.2220, -101.8313, 'TX', { desc: 'Day 15 overnight target.' });
place('julian', 'Julian', 'town', 33.0786, -116.6020, 'CA', { optional: true, desc: 'Historic gold-rush mountain town (4,200 ft) known for apple pie. No longer a required overnight.' });
place('idyllwild', 'Idyllwild', 'town', 33.7400, -116.7187, 'CA', { optional: true, desc: 'Dog-friendly mountain village in the San Jacinto Mountains (5,400 ft). Possible Day 9 detour.' });
place('pioneertown', 'Pioneertown', 'town', 34.1564, -116.4964, 'CA', { optional: true, desc: '1940s Western movie-set town; Mane Street is walkable with dogs.' });
place('coronado', 'Coronado', 'town', 32.6859, -117.1831, 'CA', { desc: 'Island-like city across the bay; historic Orange Ave and Hotel del Coronado.' });
place('del_mar', 'Del Mar', 'town', 32.9595, -117.2653, 'CA', { optional: true });
place('encinitas', 'Encinitas', 'town', 33.0370, -117.2920, 'CA', { optional: true });
place('laguna_beach', 'Laguna Beach', 'town', 33.5427, -117.7854, 'CA', { optional: true });
place('bisbee', 'Bisbee', 'town', 31.4482, -109.9284, 'AZ', { optional: true, desc: 'Previously visited and enjoyed. ~70 mi detour from Willcox.' });
place('sedona', 'Sedona', 'town', 34.8697, -111.7610, 'AZ', { optional: true, desc: 'Previously visited and enjoyed. ~30 mi south of Flagstaff via AZ-89A (Oak Creek Canyon can ice in winter).' });

// Parks & public lands (kind: park)
place('smokey_bear', 'Smokey Bear Historical Park', 'park', 33.5446, -105.5765, 'NM', { coord: 'approx', priority: 'high', address: '118 W Smokey Bear Blvd, Capitan, NM 88316', website: 'https://www.emnrd.nm.gov/sfd/smokey-bear-historical-park/', agency: 'NM State Forestry' });
place('white_sands', 'White Sands National Park', 'park', 32.7797, -106.1718, 'NM', { priority: 'high', address: 'Visitor Center, 19955 US-70, Alamogordo, NM', website: 'https://www.nps.gov/whsa/', agency: 'NPS' });
place('chiricahua', 'Chiricahua National Monument', 'park', 32.0067, -109.3565, 'AZ', { priority: 'high', address: 'Visitor Center, 12856 E Rhyolite Creek Rd, Willcox, AZ', website: 'https://www.nps.gov/chir/', agency: 'NPS' });
place('fort_bowie', 'Fort Bowie National Historic Site', 'park', 32.1467, -109.4359, 'AZ', { coord: 'approx', optional: true, website: 'https://www.nps.gov/fobo/', agency: 'NPS' });
place('imperial_dunes', 'Imperial Sand Dunes — Osborne Overlook', 'park', 32.9950, -115.1350, 'CA', { coord: 'approx', priority: 'high', address: 'CA-78 east of Brawley (Glamis area)', website: 'https://www.blm.gov/visit/imperial-sand-dunes', agency: 'BLM' });
place('imperial_dunes_i8', 'Imperial Sand Dunes — Buttercup / I-8 viewing area', 'park', 32.7240, -114.8650, 'CA', { coord: 'approx', optional: true, desc: 'Dunes right beside I-8 west of Yuma; the lowest-detour way to see the dunes.', website: 'https://www.blm.gov/visit/imperial-sand-dunes', agency: 'BLM' });
place('joshua_tree', 'Joshua Tree National Park — West Entrance', 'park', 34.0787, -116.3880, 'CA', { coord: 'approx', priority: 'high', website: 'https://www.nps.gov/jotr/', agency: 'NPS' });
place('death_valley', 'Death Valley — Furnace Creek Visitor Center', 'park', 36.4617, -116.8656, 'CA', { priority: 'high', website: 'https://www.nps.gov/deva/', agency: 'NPS', links: [{ label: 'NPS Death Valley — Pets: where dogs can go and what to do with them', url: 'https://www.nps.gov/deva/planyourvisit/pets.htm', addedAt: '2026-12-03' }] });
place('mojave', 'Mojave National Preserve — Kelso Depot', 'park', 35.0125, -115.6536, 'CA', { priority: 'high', website: 'https://www.nps.gov/moja/', agency: 'NPS' });
place('red_rock', 'Red Rock Canyon NCA — Visitor Center', 'park', 36.1355, -115.4275, 'NV', { priority: 'high', website: 'https://www.blm.gov/programs/national-conservation-lands/nevada/red-rock-canyon', agency: 'BLM' });
place('alabama_hills', 'Alabama Hills National Scenic Area', 'park', 36.6106, -118.1251, 'CA', { coord: 'approx', optional: true, provisional: true, website: 'https://www.blm.gov/visit/alabama-hills', agency: 'BLM' });

// Specific points inside parks / along route
place('wh_boardwalk', 'Interdune Boardwalk', 'hike', 32.8070, -106.2560, 'NM', { coord: 'approx', parent: 'white_sands' });
place('wh_alkali', 'Alkali Flat Trailhead', 'hike', 32.8130, -106.2920, 'NM', { coord: 'approx', parent: 'white_sands' });
place('massai_point', 'Massai Point', 'view', 32.0300, -109.3270, 'AZ', { coord: 'approx', parent: 'chiricahua' });
place('faraway_ranch', 'Faraway Ranch', 'attraction', 32.0060, -109.3710, 'AZ', { coord: 'approx', parent: 'chiricahua' });
place('ob_dog_beach', 'Ocean Beach Dog Beach', 'beach', 32.7503, -117.2508, 'CA', { website: 'https://www.sandiego.gov/lifeguards/beaches/dogbeach' });
place('sunset_cliffs', 'Sunset Cliffs Natural Park', 'view', 32.7189, -117.2556, 'CA', { website: 'https://www.sandiego.gov/park-and-recreation/parks/regional/shoreline/sunset' });
place('la_jolla_cove', 'La Jolla Cove', 'beach', 32.8504, -117.2717, 'CA', { optional: true });
place('coronado_dog_beach', 'Coronado Dog Beach', 'beach', 32.6869, -117.1886, 'CA', { website: 'https://www.coronado.ca.us/' });
place('hotel_del', 'Hotel del Coronado', 'attraction', 32.6807, -117.1786, 'CA', { website: 'https://www.hoteldel.com/' });
place('del_mar_dog_beach', 'Del Mar North Beach (Dog Beach)', 'beach', 32.9790, -117.2735, 'CA', { coord: 'approx', optional: true });
place('moonlight_beach', 'Encinitas — Moonlight Beach & downtown 101', 'beach', 33.0478, -117.2972, 'CA', { coord: 'approx', optional: true });
place('laguna_main', 'Laguna Beach — Main Beach & Heisler Park', 'beach', 33.5420, -117.7840, 'CA', { coord: 'approx', optional: true });
place('ernie_maxwell', 'Ernie Maxwell Scenic Trail (Humber Park)', 'hike', 33.7637, -116.6860, 'CA', { coord: 'approx', optional: true });
place('ps_downtown', 'Palm Canyon Drive (downtown Palm Springs)', 'attraction', 33.8236, -116.5466, 'CA', { coord: 'approx' });
place('ps_tram', 'Palm Springs Aerial Tramway', 'attraction', 33.8370, -116.6140, 'CA', { coord: 'approx', optional: true, website: 'https://pstramway.com/' });
place('hidden_valley', 'Hidden Valley (Joshua Tree)', 'hike', 34.0123, -116.1680, 'CA', { coord: 'approx', parent: 'joshua_tree' });
place('keys_view', 'Keys View', 'view', 33.9268, -116.1873, 'CA', { coord: 'approx', parent: 'joshua_tree' });
place('cholla', 'Cholla Cactus Garden', 'view', 33.9254, -115.9289, 'CA', { coord: 'approx', parent: 'joshua_tree' });
place('oasis_mara', 'Oasis of Mara (Oasis Visitor Center)', 'hike', 34.1356, -116.0398, 'CA', { coord: 'approx', parent: 'joshua_tree' });
place('mobius_arch', 'Mobius Arch Loop Trailhead', 'hike', 36.6106, -118.1251, 'CA', { coord: 'approx', parent: 'alabama_hills', provisional: true });
place('father_crowley', 'Father Crowley Vista Point', 'view', 36.3555, -117.5440, 'CA', { coord: 'approx', parent: 'death_valley' });
place('mesquite_dunes', 'Mesquite Flat Sand Dunes', 'view', 36.6066, -117.1153, 'CA', { coord: 'approx', parent: 'death_valley' });
place('badwater', 'Badwater Basin', 'view', 36.2303, -116.7670, 'CA', { coord: 'approx', parent: 'death_valley' });
place('zabriskie', 'Zabriskie Point', 'view', 36.4204, -116.8105, 'CA', { coord: 'approx', parent: 'death_valley' });
place('dantes_view', "Dante's View", 'view', 36.2208, -116.7266, 'CA', { coord: 'approx', parent: 'death_valley', optional: true });
place('rhyolite', 'Rhyolite ghost town & Goldwell Open Air Museum', 'attraction', 36.9000, -116.8280, 'NV', { coord: 'approx', optional: true });
place('kelso_dunes', 'Kelso Dunes Trailhead', 'hike', 34.9065, -115.7305, 'CA', { coord: 'approx', parent: 'mojave' });
place('hole_in_wall', 'Hole-in-the-Wall (Rings Loop)', 'hike', 35.0445, -115.3960, 'CA', { coord: 'approx', parent: 'mojave', optional: true });
place('calico_tanks', 'Calico Tanks Trailhead (Sandstone Quarry)', 'hike', 36.1640, -115.4510, 'NV', { coord: 'approx', parent: 'red_rock' });
place('moenkopi', 'Moenkopi Loop (at Visitor Center)', 'hike', 36.1355, -115.4275, 'NV', { coord: 'approx', parent: 'red_rock' });
place('ufo_museum', 'International UFO Museum', 'attraction', 33.3946, -104.5225, 'NM', { coord: 'approx', optional: true });
place('cadillac_ranch', 'Cadillac Ranch', 'attraction', 35.1872, -101.9871, 'TX', { coord: 'approx', optional: true });
place('buffalo_park', 'Buffalo Park (Flagstaff)', 'hike', 35.2245, -111.6340, 'AZ', { coord: 'approx', optional: true });
place('pappy', "Pappy & Harriet's", 'restaurant', 34.1560, -116.4970, 'CA', { coord: 'approx', optional: true });
place('julian_pie', 'Julian Pie Company', 'restaurant', 33.0780, -116.6010, 'CA', { coord: 'approx', optional: true });

// Hotel places (kind: hotel). Coordinates are approximate unless an address was verified.
place('h_oceanvilla', 'Ocean Villa Inn', 'hotel', 32.7489, -117.2496, 'CA', { coord: 'approx', address: '5142 W Point Loma Blvd, San Diego, CA 92107' });
place('h_rowan', 'Kimpton Rowan Palm Springs', 'hotel', 33.8228, -116.5469, 'CA', { coord: 'approx', address: '100 W Tahquitz Canyon Way, Palm Springs, CA 92262' });
place('h_hiex_roswell', 'Holiday Inn Express & Suites Roswell', 'hotel', 33.4300, -104.5230, 'NM', { coord: 'approx' });
place('h_studio6_willcox', 'Studio 6 Suites Willcox', 'hotel', 32.2600, -109.8400, 'AZ', { coord: 'approx' });
place('h_redroof_gilabend', 'Red Roof Inn Gila Bend', 'hotel', 32.9480, -112.7060, 'AZ', { coord: 'approx', address: '1044 E Pima St, Gila Bend, AZ' });
place('h_gilabend_lodge', 'Gila Bend Lodge', 'hotel', 32.9470, -112.7200, 'AZ', { coord: 'approx' });
place('h_home2_yuma', 'Home2 Suites by Hilton Yuma Pivot Point', 'hotel', 32.7266, -114.6236, 'AZ', { coord: 'approx', address: '310 N Madison Ave, Yuma, AZ' });
place('h_dowvilla', 'Dow Villa Motel', 'hotel', 36.6040, -118.0620, 'CA', { coord: 'approx', address: '310 S Main St, Lone Pine, CA 93545' });
place('h_stagecoach', 'Stagecoach Hotel & Casino', 'hotel', 36.9030, -116.7500, 'NV', { coord: 'approx', address: '900 E US-95, Beatty, NV' });
place('h_hiex_amarillo', 'Holiday Inn Express Amarillo (IHG listing "amarl")', 'hotel', 35.1900, -101.8500, 'TX', { coord: 'approx' });

// ---------------------------------------------------------------- activities
const A = {};
const dog = (status, extra = {}) => ({ status, ...extra });
const act = (id, name, placeId, category, extra = {}) => { A[id] = { id, name, placeId, category, ...extra }; };

act('a_smokey', 'Smokey Bear Historical Park & grave site', 'smokey_bear', 'historic', {
  priority: 'must', durationMin: 60, fee: 'Small admission fee reported (~$2) — verify', hours: 'Reported 9:00–4:30 daily; closed some holidays. Sunday Dec 20 hours: verify.',
  desc: 'Museum and grounds about the real Smokey Bear, rescued from the 1950 Capitan Gap fire; his grave is in the park garden.',
  dog: dog('unverified', { notes: 'Outdoor grounds may allow leashed dogs; dogs are generally not allowed inside museum buildings. Confirm with NM State Forestry.', buildings: 'Likely no dogs inside (verify)' }),
  sources: [src('NM EMNRD — Smokey Bear Historical Park', 'https://www.emnrd.nm.gov/sfd/smokey-bear-historical-park/', 'official', 'Hours, fee and pet rules not yet confirmed')], verify: 'unverified',
});
act('a_whsa_drive', 'Dunes Drive scenic drive', 'white_sands', 'scenic', {
  priority: 'must', durationMin: 60, fee: '$25 per vehicle (America the Beautiful pass accepted) — verify', reservation: 'None. Dunes Drive and US-70 can close for up to ~3 hours during White Sands Missile Range tests; check the NPS closure calendar.',
  desc: '8-mile drive into the gypsum dune field with pullouts and picnic areas.', dog: dog('full', { leash: 'Leash required (6 ft max)', notes: 'White Sands is one of the most dog-friendly NPS units: leashed pets are allowed on all trails. Pick up waste; gypsum gets cold in December mornings.' }),
  sources: [src('NPS White Sands — Pets', 'https://www.nps.gov/whsa/planyourvisit/pets.htm', 'official', 'Policy from general knowledge of NPS page; re-check'), src('NPS White Sands — Park closures', 'https://www.nps.gov/whsa/planyourvisit/park-closures.htm')], verify: 'reported',
});
act('a_whsa_boardwalk', 'Interdune Boardwalk', 'wh_boardwalk', 'hiking', { priority: 'preferred', durationMin: 30, dog: dog('full', { leash: 'Leash required' }),
  hike: { distanceMi: 0.4, gainFt: 0, difficulty: 'Easy', timeH: 0.5, type: 'Out-and-back', surface: 'Boardwalk', winter: 'None notable', safety: 'Accessible' }, verify: 'reported', sources: [src('NPS White Sands — Trails', 'https://www.nps.gov/whsa/planyourvisit/trails.htm')] });
act('a_whsa_alkali', 'Alkali Flat Trail', 'wh_alkali', 'hiking', { priority: 'optional', durationMin: 150, dog: dog('full', { leash: 'Leash required', notes: 'Strenuous in soft sand; carry water for dogs.' }),
  hike: { distanceMi: 5, gainFt: 300, difficulty: 'Strenuous', timeH: 2.5, type: 'Loop (marked posts)', surface: 'Gypsum sand dunes', winter: 'Cold wind; short daylight', safety: 'Easy to get disoriented; turn back if visibility drops' }, verify: 'reported', sources: [src('NPS White Sands — Trails', 'https://www.nps.gov/whsa/planyourvisit/trails.htm')] });
act('a_chir_drive', 'Bonita Canyon Drive to Massai Point', 'massai_point', 'scenic', { priority: 'must', durationMin: 60, fee: 'No entrance fee reported — verify',
  desc: '8-mile paved road climbing to Massai Point (6,870 ft) with views over the rhyolite pinnacles.', dog: dog('partial', { notes: 'Dogs fine at overlooks and parking areas on leash; most trails from Massai Point (Echo Canyon, Heart of Rocks) do not allow pets.' }),
  seasonal: 'Snow/ice can close the upper road in winter storms', verify: 'reported', sources: [src('NPS Chiricahua — Pets', 'https://www.nps.gov/chir/planyourvisit/pets.htm', 'official', 'Trail list to re-check')] });
act('a_chir_faraway', 'Faraway Ranch & Silver Spur Meadow trails', 'faraway_ranch', 'hiking', { priority: 'preferred', durationMin: 75,
  dog: dog('full', { leash: 'Leash required', notes: 'These lower-canyon trails are reported as the pet-permitted trails at Chiricahua.' }),
  hike: { distanceMi: 1.5, gainFt: 100, difficulty: 'Easy', timeH: 1, type: 'Network', surface: 'Dirt path', winter: 'Usually snow-free', safety: 'Mountain lion country — keep dogs close' }, verify: 'reported', sources: [src('NPS Chiricahua — Pets', 'https://www.nps.gov/chir/planyourvisit/pets.htm')] });
act('a_chir_echo', 'Echo Canyon Loop (no dogs)', 'massai_point', 'hiking', { priority: 'backup', durationMin: 120, dog: dog('none', { notes: 'Pets not permitted on this trail (reported). Would require leaving the dogs — not recommended.' }),
  hike: { distanceMi: 3.3, gainFt: 500, difficulty: 'Moderate', timeH: 2, type: 'Loop', surface: 'Rock and dirt', winter: 'Icy patches in shade', safety: 'Steep drop-offs' }, verify: 'reported', sources: [src('NPS Chiricahua — Pets', 'https://www.nps.gov/chir/planyourvisit/pets.htm')] });
act('a_fobo', 'Fort Bowie trail', 'fort_bowie', 'hiking', { priority: 'optional', durationMin: 120, dog: dog('unverified', { notes: 'Leashed pets reported allowed; verify.' }),
  hike: { distanceMi: 3, gainFt: 400, difficulty: 'Moderate', timeH: 1.5, type: 'Out-and-back', surface: 'Dirt trail', winter: 'Gravel access road can be muddy', safety: 'Carry water' }, verify: 'unverified', sources: [src('NPS Fort Bowie', 'https://www.nps.gov/fobo/')] });
act('a_isd', 'Osborne Overlook & dune walk', 'imperial_dunes', 'scenic', { priority: 'must', durationMin: 75,
  desc: 'Largest dune system in California (Algodones Dunes). Osborne Overlook on CA-78 gives the classic view; short walks onto the sand.',
  reservation: 'BLM requires a recreation permit for vehicles within the Imperial Sand Dunes Recreation Area in season (Oct–Apr). Confirm whether a day-use stop at the overlook needs one (recreation.gov).',
  dog: dog('full', { leash: 'Leash recommended; BLM land', notes: 'Holiday weeks bring heavy off-highway-vehicle traffic and noise; keep dogs clear of OHV routes.' }), verify: 'reported',
  sources: [src('BLM — Imperial Sand Dunes', 'https://www.blm.gov/visit/imperial-sand-dunes'), src('Recreation.gov — ISDRA permits', 'https://www.recreation.gov/', 'official', 'Search "Imperial Sand Dunes" for permit terms')] });
act('a_isd_i8', 'Buttercup / I-8 dunes stop', 'imperial_dunes_i8', 'scenic', { priority: 'backup', durationMin: 40, desc: 'Lower-detour backup if Day 4 runs long.', dog: dog('full', { leash: 'Leash recommended' }), verify: 'reported', sources: [src('BLM — Imperial Sand Dunes', 'https://www.blm.gov/visit/imperial-sand-dunes')] });
act('a_ob_dogbeach', 'Ocean Beach Dog Beach', 'ob_dog_beach', 'beach', { priority: 'must', durationMin: 90, hours: 'Open 24 hours (reported)',
  dog: dog('full', { offLeash: 'Off-leash beach at any hour (reported)', notes: 'A short walk from Ocean Villa Inn.' }), verify: 'reported', sources: [src('City of San Diego — Dog Beach', 'https://www.sandiego.gov/lifeguards/beaches/dogbeach')] });
act('a_sunset_cliffs', 'Sunset Cliffs walk at sunset', 'sunset_cliffs', 'viewpoint', { priority: 'preferred', durationMin: 60,
  dog: dog('full', { leash: 'Leash required (reported)', notes: 'Unfenced, eroding cliff edges — keep dogs on a short leash.' }), verify: 'reported', sources: [src('City of San Diego — Sunset Cliffs', 'https://www.sandiego.gov/park-and-recreation/parks/regional/shoreline/sunset')] });
act('a_lajolla', 'La Jolla Cove & coastal walk', 'la_jolla_cove', 'beach', { priority: 'optional', durationMin: 120,
  dog: dog('partial', { notes: 'San Diego city beaches restrict dogs during daytime hours; Coast Walk sidewalks are fine on leash. Sea lions/seals: keep dogs well back.' }), verify: 'reported', sources: [src('City of San Diego — Dogs on beaches', 'https://www.sandiego.gov/lifeguards/beaches/dogs')] });
act('a_coronado_dogbeach', 'Coronado Dog Beach', 'coronado_dog_beach', 'beach', { priority: 'must', durationMin: 75, dog: dog('full', { offLeash: 'Off-leash area (reported)' }), verify: 'reported', sources: [src('City of Coronado', 'https://www.coronado.ca.us/')] });
act('a_coronado_town', 'Orange Avenue historic downtown', 'coronado', 'town', { priority: 'preferred', durationMin: 90, dog: dog('full', { notes: 'Sidewalks and many patios; shops vary.' }), verify: 'reported' });
act('a_hotel_del', 'Hotel del Coronado Christmas atmosphere', 'hotel_del', 'holiday', { priority: 'preferred', durationMin: 60,
  hours: 'Christmas Eve events and access: verify', dog: dog('partial', { notes: 'Grounds walk likely fine; dogs generally not allowed in restaurants or indoor areas (verify).' }), verify: 'unverified', sources: [src('Hotel del Coronado', 'https://www.hoteldel.com/')] });
act('a_xmas_eve_dinner', 'Christmas Eve dinner (reservation needed)', 'coronado', 'restaurant', { priority: 'must', durationMin: 120, reservation: 'Book early — holiday seatings fill. Dog-friendly patio options to research.',
  dog: dog('unverified', { notes: 'Decide: patio with dogs, or dogs rest at Ocean Villa Inn (check unattended-pet rule).' }), verify: 'unverified' });
act('a_xmas_meal', 'Christmas Day meal', 'h_oceanvilla', 'restaurant', { priority: 'must', durationMin: 120, reservation: 'Many restaurants close Dec 25. Confirm Christmas Day hours and book.', dog: dog('unverified'), verify: 'unverified' });
act('a_del_mar', 'Del Mar Dog Beach', 'del_mar_dog_beach', 'beach', { priority: 'preferred', durationMin: 75, dog: dog('full', { offLeash: 'Reported off-leash in the off-season (approx. mid-Sept to mid-June) — verify', seasonal: 'Seasonal rules' }), verify: 'reported', sources: [src('City of Del Mar', 'https://www.delmar.ca.us/')] });
act('a_encinitas', 'Encinitas downtown & coastal overlooks', 'moonlight_beach', 'town', { priority: 'preferred', durationMin: 90, dog: dog('partial', { notes: 'Dogs are not allowed on most Encinitas beaches (reported); downtown Highway 101 sidewalks are fine.' }), verify: 'reported' });
act('a_laguna', 'Laguna Beach — Heisler Park & Main Beach', 'laguna_main', 'beach', { priority: 'optional', durationMin: 120, dog: dog('partial', { notes: 'Seasonal beach hours for dogs (reported more permissive in winter). ~75 mi each way from Ocean Beach.' }), verify: 'reported' });
act('a_idyllwild', 'Idyllwild village & Ernie Maxwell Scenic Trail', 'ernie_maxwell', 'hiking', { priority: 'optional', durationMin: 150,
  dog: dog('full', { leash: 'Leash required (San Bernardino NF)', notes: 'Village is very dog-friendly.' }), seasonal: 'Snow possible at 5,400–6,400 ft. Check Caltrans for CA-74/CA-243 chain controls.',
  hike: { distanceMi: 5.2, gainFt: 600, difficulty: 'Easy–Moderate', timeH: 2.5, type: 'Out-and-back (2.6 mi each way)', surface: 'Forest path', winter: 'Snow/ice possible', safety: 'Cold mornings' }, verify: 'reported', sources: [src('USFS San Bernardino NF', 'https://www.fs.usda.gov/sbnf'), src('Caltrans QuickMap', 'https://quickmap.dot.ca.gov/')] });
act('a_ps_downtown', 'Palm Canyon Drive stroll', 'ps_downtown', 'town', { priority: 'preferred', durationMin: 90, dog: dog('full', { notes: 'Walkable from Kimpton Rowan.' }), verify: 'reported' });
act('a_ps_tram', 'Palm Springs Aerial Tramway (dogs stay behind)', 'ps_tram', 'attraction', { priority: 'backup', durationMin: 180, dog: dog('none', { notes: 'Pets not allowed on the tram (service animals only, reported).' }), verify: 'reported', sources: [src('Palm Springs Aerial Tramway', 'https://pstramway.com/')] });
act('a_jt_drive', 'Park Boulevard scenic drive (west → Keys View)', 'joshua_tree', 'scenic', { priority: 'must', durationMin: 120, fee: '$35 per vehicle (America the Beautiful pass accepted) — verify',
  dog: dog('partial', { notes: 'Leashed pets allowed on roads, in campgrounds, picnic areas and within 100 ft of roads; most trails do not allow pets. Check the NPS pet-friendly trail list.' }), verify: 'reported', sources: [src('NPS Joshua Tree — Pets', 'https://www.nps.gov/jotr/planyourvisit/pets.htm')] });
act('a_jt_keys', 'Keys View overlook', 'keys_view', 'viewpoint', { priority: 'preferred', durationMin: 30, dog: dog('full', { leash: 'Paved overlook path near parking' }), verify: 'reported', sources: [src('NPS Joshua Tree — Pets', 'https://www.nps.gov/jotr/planyourvisit/pets.htm')] });
act('a_jt_cholla', 'Cholla Cactus Garden', 'cholla', 'viewpoint', { priority: 'optional', durationMin: 30, dog: dog('unverified', { notes: 'Cholla spines are a real hazard for dog paws and noses. Consider car-side viewing only.' }), verify: 'unverified' });
act('a_jt_mara', 'Oasis of Mara walk', 'oasis_mara', 'hiking', { priority: 'preferred', durationMin: 30, dog: dog('full', { leash: 'Reported as a pet-permitted trail' }),
  hike: { distanceMi: 0.5, gainFt: 0, difficulty: 'Easy', timeH: 0.3, type: 'Loop', surface: 'Paved/packed', winter: 'None', safety: 'Accessible' }, verify: 'reported', sources: [src('NPS Joshua Tree — Pets', 'https://www.nps.gov/jotr/planyourvisit/pets.htm')] });
act('a_pioneertown', 'Pioneertown Mane Street', 'pioneertown', 'town', { priority: 'preferred', durationMin: 60, dog: dog('full', { notes: 'Outdoor Western street; leashed dogs.' }), verify: 'reported' });
act('a_pappy', "Pappy & Harriet's dinner", 'pappy', 'restaurant', { priority: 'optional', durationMin: 90, hours: 'Holiday-week hours: verify', dog: dog('unverified', { notes: 'Patio dog policy unverified.' }), verify: 'unverified' });
act('a_mobius', 'Mobius Arch Loop & Movie Road', 'mobius_arch', 'hiking', { priority: 'preferred', durationMin: 90, provisional: true,
  dog: dog('full', { leash: 'BLM land; leash recommended', notes: 'Natural arches framing Mt. Whitney; very dog-friendly.' }),
  hike: { distanceMi: 0.6, gainFt: 50, difficulty: 'Easy', timeH: 0.5, type: 'Loop', surface: 'Sand and granite', winter: 'Cold, windy; daylight ends ~4:45 pm', safety: 'Dirt Movie Road: fine for a Tesla when dry; check after rain' }, verify: 'reported', sources: [src('BLM — Alabama Hills', 'https://www.blm.gov/visit/alabama-hills')] });
act('a_dv_crowley', 'Father Crowley Vista (Rainbow Canyon)', 'father_crowley', 'viewpoint', { priority: 'optional', durationMin: 20, dog: dog('full', { notes: 'Roadside viewpoint.' }), verify: 'reported' });
act('a_dv_dunes', 'Mesquite Flat Sand Dunes (edge)', 'mesquite_dunes', 'viewpoint', { priority: 'preferred', durationMin: 40, dog: dog('partial', { notes: 'Dogs allowed only within 100 yards of roads/parking (reported). No hiking into the dunes with dogs.' }), verify: 'reported', sources: [src('NPS Death Valley — Pets', 'https://www.nps.gov/deva/planyourvisit/pets.htm')] });
act('a_dv_fc', 'Furnace Creek Visitor Center', 'death_valley', 'national_park', { priority: 'preferred', durationMin: 30, fee: '$30 per vehicle (America the Beautiful pass accepted) — verify', dog: dog('partial', { notes: 'No dogs inside buildings.' }), verify: 'reported', sources: [src('NPS Death Valley', 'https://www.nps.gov/deva/')] });
act('a_dv_badwater', 'Badwater Basin', 'badwater', 'viewpoint', { priority: 'must', durationMin: 45, dog: dog('partial', { notes: 'Pets allowed on the boardwalk/parking area within 100 yards of the road (reported), not out on the salt flat. Salt can irritate paws.' }), verify: 'reported', sources: [src('NPS Death Valley — Pets', 'https://www.nps.gov/deva/planyourvisit/pets.htm')] });
act('a_dv_zabriskie', 'Zabriskie Point', 'zabriskie', 'viewpoint', { priority: 'must', durationMin: 30, dog: dog('full', { notes: 'Short paved walk to the overlook.' }), verify: 'reported' });
act('a_dv_dantes', "Dante's View", 'dantes_view', 'viewpoint', { priority: 'optional', durationMin: 60, dog: dog('full', { notes: 'Overlook at 5,475 ft; cold and windy.' }), verify: 'reported' });
act('a_rhyolite', 'Rhyolite & Goldwell Open Air Museum', 'rhyolite', 'historic', { priority: 'optional', durationMin: 45, dog: dog('full', { notes: 'Outdoor BLM site.' }), verify: 'reported' });
act('a_kelso_depot', 'Kelso Depot Visitor Center', 'mojave', 'historic', { priority: 'preferred', durationMin: 30, hours: 'Open days/hours vary seasonally; New Year\'s Eve opening unverified', dog: dog('partial', { notes: 'Dogs outside on leash; not inside the depot.' }), verify: 'unverified', sources: [src('NPS Mojave — Kelso Depot', 'https://www.nps.gov/moja/planyourvisit/kelso-depot-visitor-center.htm')] });
act('a_kelso_dunes', 'Kelso Dunes hike', 'kelso_dunes', 'hiking', { priority: 'must', durationMin: 150,
  dog: dog('full', { leash: 'Leash required (reported); Mojave allows leashed pets on trails', notes: 'Unpaved Kelso Dunes Rd (~3 mi, graded) to trailhead.' }),
  hike: { distanceMi: 3, gainFt: 650, difficulty: 'Strenuous (soft sand climb)', timeH: 2.5, type: 'Out-and-back', surface: 'Soft sand', winter: 'Cold wind; short daylight', safety: 'Unmarked route; turn around by mid-afternoon' }, verify: 'reported', sources: [src('NPS Mojave — Pets', 'https://www.nps.gov/moja/planyourvisit/pets.htm')] });
act('a_hole_wall', 'Rings Loop at Hole-in-the-Wall', 'hole_in_wall', 'hiking', { priority: 'optional', durationMin: 75, dog: dog('partial', { notes: 'The ring-climb section is not dog-friendly; do it as an out-and-back from the bottom.' }),
  hike: { distanceMi: 1.5, gainFt: 200, difficulty: 'Moderate', timeH: 1, type: 'Loop with metal rings', surface: 'Volcanic rock', winter: 'None', safety: 'Rings section unsuitable for dogs' }, verify: 'reported' });
act('a_rr_drive', 'Red Rock Scenic Drive (13 mi one-way)', 'red_rock', 'scenic', { priority: 'must', durationMin: 90, fee: 'Per-vehicle fee (America the Beautiful pass accepted) — verify',
  reservation: 'Timed-entry reservation is required for the Scenic Drive roughly Oct–May during daytime hours (recreation.gov). Book for Jan 1.',
  dog: dog('full', { leash: 'Leashed pets allowed on trails (BLM, reported)' }), verify: 'reported', sources: [src('BLM — Red Rock Canyon NCA', 'https://www.blm.gov/programs/national-conservation-lands/nevada/red-rock-canyon'), src('Recreation.gov — Red Rock timed entry', 'https://www.recreation.gov/')] });
act('a_rr_calico', 'Calico Tanks Trail', 'calico_tanks', 'hiking', { priority: 'preferred', durationMin: 120, dog: dog('full', { leash: 'Leash required' }),
  hike: { distanceMi: 2.5, gainFt: 450, difficulty: 'Moderate', timeH: 1.5, type: 'Out-and-back', surface: 'Sandstone, some scrambling', winter: 'Shaded ice possible', safety: 'Scramble sections — help dogs over ledges' }, verify: 'reported' });
act('a_rr_moenkopi', 'Moenkopi Loop', 'moenkopi', 'hiking', { priority: 'backup', durationMin: 60, dog: dog('full', { leash: 'Leash required' }),
  hike: { distanceMi: 2, gainFt: 200, difficulty: 'Easy', timeH: 1, type: 'Loop', surface: 'Rocky path', winter: 'None', safety: 'Easy' }, verify: 'reported' });
act('a_ufo', 'International UFO Museum', 'ufo_museum', 'attraction', { priority: 'optional', durationMin: 60, dog: dog('none', { notes: 'Indoor museum; dogs not allowed (reported).' }), verify: 'unverified' });
act('a_cadillac', 'Cadillac Ranch', 'cadillac_ranch', 'attraction', { priority: 'optional', durationMin: 30, dog: dog('full', { notes: 'Open field; can be muddy.' }), verify: 'reported' });
act('a_buffalo', 'Buffalo Park loop (Flagstaff)', 'buffalo_park', 'hiking', { priority: 'optional', durationMin: 60, dog: dog('full', { leash: 'Leash required (reported)' }),
  hike: { distanceMi: 2, gainFt: 50, difficulty: 'Easy', timeH: 1, type: 'Loop', surface: 'Gravel', winter: 'Snow likely', safety: 'Cold' }, verify: 'reported' });
act('a_julian', 'Julian main street & apple pie', 'julian_pie', 'town', { priority: 'optional', durationMin: 90, dog: dog('partial', { notes: 'Sidewalks yes; inside shops vary.' }), verify: 'reported' });
act('a_bisbee', 'Bisbee old town (revisit)', 'bisbee', 'town', { priority: 'optional', durationMin: 120, dog: dog('full', { notes: 'Previously visited.' }), verify: 'reported' });
act('a_sedona', 'Sedona red rocks (revisit)', 'sedona', 'town', { priority: 'optional', durationMin: 180, dog: dog('full', { notes: 'Previously visited. Many leashed-dog trails in Coconino NF.' }), verify: 'reported' });

// ---------------------------------------------------------------- accommodations
const H = {};
const hotel = (id, o) => { H[id] = { id, ...o }; };
const noCost = { rate: null, taxes: null, parking: null, resort: null, pet: null, status: 'unknown', currency: 'USD' };
hotel('oceanvilla', { name: 'Ocean Villa Inn', placeId: 'h_oceanvilla', brand: 'Independent', loyalty: 'None', website: 'https://www.oceanvillainn.com/', phone: '',
  status: 'preferred', cancelBy: null, costs: { ...noCost, pet: '$30 per pet per stay (third-party listing)', petPerStay: 90 },
  pets: { maxDogs: 'conflict', maxDogsNote: 'You previously identified up to 4 dogs with no weight limit. Current Expedia / Hotels.com / Booking listings show "maximum 2 pets" and $30 per pet per stay. Only some room types are pet-friendly.', perDogLb: null, combinedLb: null, unattended: 'Unverified', relief: 'Ocean Beach Dog Beach is a ~2-minute walk', verify: 'conflict' },
  ev: { status: 'unverified', note: 'No overnight charging identified yet. Ask the hotel; otherwise plan daytime Supercharging in San Diego.' },
  nearbyDog: ['a_ob_dogbeach', 'a_sunset_cliffs'],
  notes: 'Preferred base Dec 22–27 (5 nights). Call the hotel to confirm 3 dogs in one pet-friendly room before anything else.',
  sources: [src('Ocean Villa Inn (official)', 'https://www.oceanvillainn.com/', 'official', 'Pet policy not yet confirmed on official site'), src('Expedia listing', 'https://www.expedia.com/San-Diego-Hotels-Ocean-Villa-Inn.h1047474.Hotel-Information', 'third-party', 'States max 2 pets, $30/pet/stay'), src('Hotels.com listing', 'https://www.hotels.com/ho486111/ocean-villa-inn-san-diego-united-states-of-america/', 'third-party')] });
hotel('rowan', { name: 'Kimpton Rowan Palm Springs', placeId: 'h_rowan', brand: 'Kimpton', loyalty: 'IHG One Rewards', website: 'https://www.rowanpalmsprings.com/', phone: '',
  status: 'preferred', cancelBy: null, costs: { ...noCost, resort: 'Reported ~$49 + tax per night incl. valet (third-party); conflicting info on parking', pet: '$0 (Kimpton policy)', petPerStay: 0 },
  pets: { maxDogs: 'no-limit', maxDogsNote: 'Kimpton policy: pets of any size, weight or breed, no extra charge. Confirm 3 dogs at property level.', perDogLb: 'none', combinedLb: 'none', unattended: 'Unverified', relief: 'Ask hotel', verify: 'checked' },
  ev: { status: 'onsite', type: 'Tesla Destination Charging (Level 2)', note: 'Listed as an official Tesla Destination Charging location; IHG lists EV chargers. Valet may control access — confirm overnight plug-in.', verify: 'checked' },
  nearbyDog: ['a_ps_downtown'], notes: 'Preferred base Dec 27–29 (2 nights).',
  sources: [src('Kimpton Rowan (official)', 'https://www.kimptonhotels.com/hotels/us/en/rowan-palm-springs-hotel-ca/pspnp/hoteldetail'), src('IHG amenities page', 'https://www.ihg.com/kimptonhotels/hotels/us/en/rowan-palm-springs-hotel-ca/pspnp/hoteldetail/amenities'), src('Booking.com listing (resort fee)', 'https://booking.com/hotel/us/kimpton-rowan-palm-springs.tl.html', 'third-party')] });
hotel('hiex_roswell', { name: 'Holiday Inn Express & Suites Roswell', placeId: 'h_hiex_roswell', brand: 'Holiday Inn Express', loyalty: 'IHG One Rewards', website: 'https://www.ihg.com/holidayinnexpress/hotels/us/en/roswell/rowmh/hoteldetail', phone: '',
  status: 'candidate', costs: { ...noCost, pet: '$25 per stay (IHG page) — third-party says $25/night' },
  pets: { maxDogs: 3, perDogLb: 'none', combinedLb: 'none', maxDogsNote: 'IHG amenities page: up to 3 pets, no weight limit per pet, $25 per stay. A third-party listing differs on the fee.', unattended: 'Unverified', relief: 'Unverified', verify: 'checked' },
  ev: { status: 'nearby', note: 'Roswell Supercharger (2110 N Main St) reported; status unclear — verify it is open.' },
  notes: 'Best Day 1 lead so far. Exact address not yet captured.',
  sources: [src('IHG — HIEX Roswell amenities', 'https://www.ihg.com/holidayinnexpress/hotels/us/en/roswell/rowmh/hoteldetail/amenities'), src('HotelPlanner (fee differs)', 'https://www.hotelplanner.com/Hotels/4698-Pet-Friendly-Hotels-in-Roswell-NM', 'third-party')] });
hotel('studio6_willcox', { name: 'Studio 6 Suites Willcox', placeId: 'h_studio6_willcox', brand: 'Studio 6', loyalty: 'None', website: '', phone: '', status: 'pet-verify', costs: { ...noCost, pet: '$0 reported' },
  pets: { maxDogs: null, perDogLb: 'none', combinedLb: null, maxDogsNote: 'BringFido: dogs of any size accepted at no extra charge; number of dogs not stated.', unattended: 'Unverified', verify: 'reported' },
  ev: { status: 'unverified', note: 'Willcox V2 Supercharger reported in town.' }, sources: [src('BringFido — Willcox', 'https://www.bringfido.com/lodging/city/willcox_az_us/', 'third-party')] });
hotel('redroof_gilabend', { name: 'Red Roof Inn Gila Bend', placeId: 'h_redroof_gilabend', brand: 'Red Roof', loyalty: 'RediRewards', website: 'https://www.redroof.com/property/az/gila-bend/rri1581', phone: '', status: 'pet-verify', costs: { ...noCost, pet: 'First pet free; additional pets charged' },
  pets: { maxDogs: null, perDogLb: 80, combinedLb: null, maxDogsNote: 'Official page: one well-behaved pet stays free; additional pets charged; pets may not exceed 80 lb. Maximum count not stated — call.', unattended: 'Unverified', verify: 'checked' },
  ev: { status: 'nearby', note: 'Gila Bend Supercharger at Carl\'s Jr., 826 W Pima St (16 stalls) is ~1 mi away.' }, sources: [src('Red Roof — Gila Bend', 'https://www.redroof.com/property/az/gila-bend/rri1581')] });
hotel('gilabend_lodge', { name: 'Gila Bend Lodge', placeId: 'h_gilabend_lodge', brand: 'Independent', loyalty: 'None', website: '', phone: '', status: 'pet-verify', costs: { ...noCost, pet: '$15 per pet per night (third-party)' },
  pets: { maxDogs: null, perDogLb: null, combinedLb: null, maxDogsNote: 'Expedia: dogs allowed, $15/pet/night; count and weight not stated.', unattended: 'Unverified', verify: 'reported' },
  ev: { status: 'nearby', note: 'Gila Bend Supercharger in town.' }, sources: [src('Expedia — Gila Bend Lodge', 'https://www.expedia.com/Gila-Bend-Hotels-Gila-Bend-Lodge.h38908724.Hotel-Information', 'third-party')] });
hotel('home2_yuma', { name: 'Home2 Suites by Hilton Yuma Pivot Point', placeId: 'h_home2_yuma', brand: 'Home2 Suites', loyalty: 'Hilton Honors', website: '', phone: '', status: 'pet-verify', costs: { ...noCost },
  pets: { maxDogs: null, perDogLb: null, combinedLb: null, maxDogsNote: 'Pet policy not yet researched. Many Hilton brands cap at 2 pets — likely to fail; call before relying on it.', unattended: 'Unverified', verify: 'unverified' },
  ev: { status: 'onsite', type: 'Tesla Supercharger on property (8 stalls, up to 120 kW)', note: 'Tesla lists a Supercharger at 310 N Madison Ave (this hotel). Supercharger, not a dedicated overnight port.', verify: 'checked' },
  notes: 'Only relevant if Day 3 stretches to Yuma.', sources: [src('Tesla — Yuma Supercharger', 'https://www.tesla.com/en_HK/findus/location/supercharger/yumasupercharger')] });
hotel('dowvilla', { name: 'Dow Villa Motel', placeId: 'h_dowvilla', brand: 'Independent', loyalty: 'None', website: '', phone: '', status: 'pet-verify', costs: { ...noCost },
  pets: { maxDogs: null, perDogLb: null, combinedLb: null, maxDogsNote: 'Conflicting: AAA / Virtual Tourist list it as pet-friendly (9 pet rooms reported); Expedia says no pets.', unattended: 'Unverified', verify: 'conflict' },
  ev: { status: 'nearby', note: 'Lone Pine Supercharger, 701 S Main St (16–21 stalls), ~0.4 mi.' }, sources: [src('AAA — Dow Villa', 'https://ww1.aaa.com/tripcanvas/hotel/dow-villa-motel-AA134440', 'third-party'), src('Expedia — Dow Villa', 'https://www.expedia.com/Lone-Pine-Hotels-Dow-Villa-Motel.h12735192.Hotel-Information', 'third-party')] });
hotel('stagecoach', { name: 'Stagecoach Hotel & Casino', placeId: 'h_stagecoach', brand: 'Independent', loyalty: 'None', website: '', phone: '', status: 'pet-verify', costs: { ...noCost },
  pets: { maxDogs: null, perDogLb: null, combinedLb: null, maxDogsNote: 'AAA lists it as pet-friendly; dog count/weight not stated.', unattended: 'Unverified', verify: 'reported' },
  ev: { status: 'onsite', type: 'Tesla Supercharger on site (8 stalls, 24/7)', note: 'Tesla lists the Beatty Supercharger at this address.', verify: 'checked' },
  notes: 'Strongest Day 12 charging option. Casino property — ask for a quiet room.', sources: [src('AAA — Stagecoach Hotel', 'https://www.aaa.com/travelinfo/nv/beatty/hotels/stagecoach-hotel-casino-44149.html', 'third-party'), src('Tesla — Beatty Supercharger', 'https://tesla.com/findus/location/supercharger/beattysupercharger')] });
hotel('hiex_amarillo', { name: 'Holiday Inn Express Amarillo (IHG code AMARL)', placeId: 'h_hiex_amarillo', brand: 'Holiday Inn Express', loyalty: 'IHG One Rewards', website: 'https://www.ihg.com/holidayinnexpress/hotels/gb/en/amarillo/amarl/hoteldetail/amenities', phone: '', status: 'pet-verify', costs: { ...noCost, pet: '$40 per night (IHG page)' },
  pets: { maxDogs: null, perDogLb: 'none', combinedLb: null, maxDogsNote: 'IHG page: no weight limit per pet, $40/night, dogs only. Maximum number of pets not shown — call.', unattended: 'Unverified', verify: 'checked' },
  ev: { status: 'nearby', note: 'Amarillo Superchargers on I-40 East (Buc-ee\'s, 20 stalls) reported.' }, sources: [src('IHG — Amarillo HIEX', 'https://www.ihg.com/holidayinnexpress/hotels/gb/en/amarillo/amarl/hoteldetail/amenities')] });

// Screened out (kept so they are not re-researched; hidden from map by default)
const screened = (id, name, town, reason, url, kind = 'official') => { H[id] = { id, name, placeId: null, town, brand: '', loyalty: '', status: 'screened-out', screenReason: reason, pets: { verify: 'checked', maxDogs: 2 }, ev: { status: 'unverified' }, costs: { ...noCost }, sources: [src(name, url, kind)] }; };
screened('x_towneplace_roswell', 'TownePlace Suites Roswell', 'Roswell', 'Max 2 pets, 50 lb each', 'https://www.marriott.com/ROWTS');
screened('x_candlewood_roswell', 'Candlewood Suites Roswell', 'Roswell', 'Max 2 pets', 'https://www.ihg.com/candlewood/hotels/us/en/roswell/rswcw/hoteldetail/amenities');
screened('x_hiex_willcox', 'Holiday Inn Express & Suites Willcox', 'Willcox', 'Official IHG page: max 2 pets, 40 lb each (BringFido says 3 — official page wins)', 'https://www.ihg.com/holidayinnexpress/hotels/us/en/willcox/wilaz/hoteldetail');
screened('x_bw_spaceage', 'Best Western Space Age Lodge', 'Gila Bend', 'Max 2 dogs, 80 lb each', 'https://www.bestwestern.com/spaceagelodge');
screened('x_little_america', 'Little America Hotel Flagstaff', 'Flagstaff', 'Pets not accepted (third-party listing)', 'https://www.tripster.com/detail/little-america-hotel-flagstaff', 'third-party');
screened('x_hyatt_amarillo', 'Hyatt Place Amarillo – West', 'Amarillo', 'Max 2 pets, 50 lb each, 75 lb combined', 'https://www.hyatt.com/hyatt-place/en-US/amaza-hyatt-place-amarillo-west/policies');
screened('x_courtyard_amarillo', 'Courtyard Amarillo West/Medical Center', 'Amarillo', 'Max 2 pets', 'https://www.marriott.com/AMACY');
screened('x_shs_henderson', 'SpringHill Suites Las Vegas Henderson', 'Henderson', 'Max 2 pets, 50 lb each', 'https://www.marriott.com/LASHD');
screened('x_virgin_lv', 'Virgin Hotels Las Vegas', 'Las Vegas', 'Max 2 dogs', 'https://www.timeout.com/las-vegas/hotels/best-las-vegas-pet-friendly-hotels', 'third-party');

// ---------------------------------------------------------------- chargers
const C = {};
const ch = (id, o) => { C[id] = { id, ...o }; };
const tesla = (slug) => 'https://www.tesla.com/findus/location/supercharger/' + slug;
// kind: supercharger | destination | dcfc | l2 ; status: open | unconfirmed ; verify as above
ch('sc_alamogordo', { name: 'Alamogordo Supercharger', kind: 'supercharger', network: 'Tesla', lat: 32.8995, lng: -105.9603, coord: 'approx', address: '675 E 10th St, Alamogordo, NM', stalls: 8, kw: 325, hours: '24/7', status: 'open', verify: 'checked', source: src('Tesla Find Us', tesla('27147')), note: 'Third-party tracker reports intermittent outages in 2026.' });
ch('sc_roswell', { name: 'Roswell Supercharger', kind: 'supercharger', network: 'Tesla', lat: 33.4180, lng: -104.5230, coord: 'approx', address: '2110 N Main St, Roswell, NM', stalls: 8, kw: null, hours: '', status: 'unconfirmed', verify: 'conflict', source: src('ChargeHub', 'https://chargehub.com/fr/bornes-de-recharge/etats-unis/nouveau-mexique/roswell/roswell-nm-supercharger/recharge-vehicule-electrique?locId=170324', 'third-party', 'Listed as under construction'), note: 'Confirm it is open in the Tesla app before relying on it for Day 1.' });
ch('sc_lascruces', { name: 'Las Cruces Supercharger', kind: 'supercharger', network: 'Tesla', lat: 32.3100, lng: -106.8050, coord: 'approx', address: '2702 W Amador Ave, Las Cruces, NM', stalls: 15, kw: 250, hours: '', status: 'open', verify: 'checked', source: src('Tesla Find Us', tesla('19232')) });
ch('sc_deming', { name: 'Deming Supercharger', kind: 'supercharger', network: 'Tesla', lat: 32.2687, lng: -107.7586, coord: 'approx', address: '1695 US-180, Deming, NM', stalls: 8, kw: 150, hours: '24/7', status: 'open', verify: 'checked', source: src('Tesla Find Us', tesla('demingnmsupercharger')) });
ch('sc_lordsburg', { name: 'Lordsburg Supercharger (Circle K)', kind: 'supercharger', network: 'Tesla', lat: 32.3504, lng: -108.7087, coord: 'approx', address: '1316 Main St, Lordsburg, NM', stalls: 12, kw: 325, hours: '24/7', status: 'open', verify: 'checked', source: src('CleanTechnica (cites Tesla listing)', 'https://cleantechnica.com/2024/12/23/the-back-road-from-el-paso-to-phoenix-is-better-than-i-10-for-evs/', 'third-party') });
ch('sc_willcox', { name: 'Willcox Supercharger (V2)', kind: 'supercharger', network: 'Tesla', lat: 32.2529, lng: -109.8320, coord: 'approx', address: 'Willcox, AZ (address TBD)', stalls: null, kw: null, status: 'open', verify: 'reported', source: src('CleanTechnica', 'https://cleantechnica.com/2024/12/23/the-back-road-from-el-paso-to-phoenix-is-better-than-i-10-for-evs/', 'third-party', 'V2 site; Tesla vehicles only') });
ch('sc_benson', { name: 'Benson Supercharger (unconfirmed)', kind: 'supercharger', network: 'Tesla', lat: 31.9679, lng: -110.2943, coord: 'approx', address: 'Benson, AZ', status: 'unconfirmed', verify: 'unverified', source: src('Tesla Motors Club thread', 'https://teslamotorsclub.com/tmc/threads/supercharger-benson-az.40407/latest', 'third-party') });
ch('sc_tucson', { name: 'Tucson area Superchargers (multiple)', kind: 'supercharger', network: 'Tesla', lat: 32.2226, lng: -110.9747, coord: 'approx', address: 'Tucson metro', status: 'open', verify: 'reported', source: src('Tesla Find Us', 'https://www.tesla.com/findus', 'official', 'Not individually verified in this build') });
ch('sc_casagrande', { name: 'Casa Grande Supercharger', kind: 'supercharger', network: 'Tesla', lat: 32.8795, lng: -111.7574, coord: 'approx', address: 'Casa Grande, AZ', status: 'open', verify: 'reported', source: src('Tesla Find Us', 'https://www.tesla.com/findus', 'official', 'Not individually verified in this build') });
ch('sc_gilabend', { name: "Gila Bend Supercharger (Carl's Jr.)", kind: 'supercharger', network: 'Tesla', lat: 32.9470, lng: -112.7230, coord: 'approx', address: '826 W Pima St, Gila Bend, AZ', stalls: 16, kw: 250, hours: '24/7', status: 'open', verify: 'checked', source: src('Tesla Find Us', tesla('gilabendsupercharger')) });
ch('sc_dateland', { name: 'Dateland Supercharger (Travel Center)', kind: 'supercharger', network: 'Tesla', lat: 32.7989, lng: -113.5419, coord: 'approx', address: 'Dateland Travel Center, Ave 64 E, Dateland, AZ', stalls: 40, kw: 250, hours: '24/7', status: 'open', verify: 'checked', source: src('Tesla Find Us', tesla('26790')) });
ch('sc_yuma_fortuna', { name: 'Yuma Supercharger — S Fortuna Rd (Circle K)', kind: 'supercharger', network: 'Tesla', lat: 32.6570, lng: -114.4110, coord: 'approx', address: '11235 S Fortuna Rd, Yuma, AZ', stalls: 16, kw: 250, status: 'open', verify: 'checked', source: src('Tesla Find Us', tesla('YumaAZQ322')) });
ch('sc_yuma_home2', { name: 'Yuma Supercharger — Home2 Suites', kind: 'supercharger', network: 'Tesla', lat: 32.7266, lng: -114.6236, coord: 'approx', address: '310 N Madison Ave, Yuma, AZ', stalls: 8, kw: 120, status: 'open', verify: 'checked', hotelId: 'home2_yuma', source: src('Tesla Find Us', tesla('yumasupercharger')) });
ch('sc_elcentro', { name: 'El Centro Supercharger — Imperial Valley Mall', kind: 'supercharger', network: 'Tesla', lat: 32.7736, lng: -115.5630, coord: 'approx', address: 'Imperial Valley Mall, S Dogwood Rd, El Centro, CA', stalls: 24, kw: 325, status: 'open', verify: 'checked', source: src('Tesla Find Us', tesla('elcentrosupercharger')) });
ch('sc_sandiego', { name: 'San Diego metro Superchargers (multiple)', kind: 'supercharger', network: 'Tesla', lat: 32.7700, lng: -117.1700, coord: 'approx', address: 'San Diego — check Point Loma / Mission Valley sites in the Tesla app', status: 'open', verify: 'reported', source: src('Tesla Find Us', 'https://www.tesla.com/findus', 'official', 'Not individually verified in this build') });
ch('sc_cabazon', { name: 'Cabazon Supercharger', kind: 'supercharger', network: 'Tesla', lat: 33.9220, lng: -116.7700, coord: 'approx', address: 'Cabazon, CA (I-10)', status: 'open', verify: 'reported', source: src('Tesla Find Us', 'https://www.tesla.com/findus', 'official', 'Not individually verified in this build') });
ch('sc_yuccavalley', { name: 'Yucca Valley Supercharger (Desert Hills Plaza)', kind: 'supercharger', network: 'Tesla', lat: 34.1200, lng: -116.4300, coord: 'approx', address: 'Twentynine Palms Hwy, Yucca Valley, CA', stalls: 16, kw: 250, hours: '24/7', status: 'open', verify: 'checked', source: src('Tesla Find Us', tesla('YuccaValleyCASupercharger')) });
ch('sc_29palms', { name: 'Twentynine Palms Supercharger (Tortoise Rock Casino)', kind: 'supercharger', network: 'Tesla', lat: 34.1350, lng: -116.0700, coord: 'approx', address: 'Baseline Rd, Twentynine Palms, CA', stalls: 8, kw: 150, hours: '24/7', status: 'open', verify: 'checked', source: src('Tesla Find Us', tesla('twentyninepalmssupercharger')) });
ch('sc_barstow', { name: 'Barstow Superchargers', kind: 'supercharger', network: 'Tesla', lat: 34.8958, lng: -117.0173, coord: 'approx', address: 'Barstow, CA', status: 'open', verify: 'reported', source: src('Tesla Find Us', 'https://www.tesla.com/findus', 'official', 'Not individually verified in this build') });
ch('sc_lonepine', { name: 'Lone Pine Supercharger', kind: 'supercharger', network: 'Tesla', lat: 36.5990, lng: -118.0600, coord: 'approx', address: '701 S Main St, Lone Pine, CA 93545', stalls: 16, kw: null, hours: '24/7', status: 'open', verify: 'conflict', source: src('Tesla Find Us', tesla('lonepinecasupercharger'), 'official', 'Regional pages list 16 or 21 stalls') });
ch('sc_beatty', { name: 'Beatty Supercharger (Stagecoach Hotel)', kind: 'supercharger', network: 'Tesla', lat: 36.9030, lng: -116.7500, coord: 'approx', address: '900 E US-95, Beatty, NV', stalls: 8, kw: null, hours: '24/7', status: 'open', verify: 'checked', hotelId: 'stagecoach', source: src('Tesla Find Us', tesla('beattysupercharger')) });
ch('sc_pahrump', { name: 'Pahrump Supercharger (Burger King)', kind: 'supercharger', network: 'Tesla', lat: 36.2050, lng: -115.9900, coord: 'approx', address: '667 NV-160, Pahrump, NV', stalls: 8, kw: 250, hours: '24/7', status: 'open', verify: 'checked', source: src('Tesla Find Us', tesla('33591')) });
ch('sc_baker', { name: 'Baker Supercharger', kind: 'supercharger', network: 'Tesla', lat: 35.2650, lng: -116.0730, coord: 'approx', address: '71808 Baker Blvd, Baker, CA', stalls: 96, kw: 250, hours: '24/7', status: 'open', verify: 'conflict', source: src('Tesla Find Us', tesla('bakercasupercharger'), 'official', 'MapQuest lists "permanently closed" — Tesla page shows open') });
ch('sc_lasvegas', { name: 'Las Vegas metro Superchargers (multiple)', kind: 'supercharger', network: 'Tesla', lat: 36.1450, lng: -115.2000, coord: 'approx', address: 'Las Vegas / Summerlin / Henderson', status: 'open', verify: 'reported', source: src('Tesla Find Us', 'https://www.tesla.com/findus', 'official', 'Not individually verified in this build') });
ch('sc_kingman', { name: 'Kingman Supercharger', kind: 'supercharger', network: 'Tesla', lat: 35.1894, lng: -114.0530, coord: 'approx', address: 'Kingman, AZ', status: 'open', verify: 'reported', source: src('Phoenix New Times', 'https://www.phoenixnewtimes.com/?p=40561507', 'third-party') });
ch('sc_flagstaff', { name: 'Flagstaff Supercharger', kind: 'supercharger', network: 'Tesla', lat: 35.1983, lng: -111.6513, coord: 'approx', address: 'Flagstaff, AZ', status: 'open', verify: 'reported', source: src('Phoenix New Times', 'https://www.phoenixnewtimes.com/?p=40561507', 'third-party') });
ch('sc_holbrook', { name: 'Holbrook Supercharger (Burger King)', kind: 'supercharger', network: 'Tesla', lat: 34.9022, lng: -110.1582, coord: 'approx', address: 'Navajo Blvd, Holbrook, AZ', stalls: 12, kw: 250, hours: '24/7', status: 'open', verify: 'checked', source: src('Tesla Find Us', tesla('holbrooksupercharger')) });
ch('sc_gallup', { name: 'Gallup Supercharger (Best Western)', kind: 'supercharger', network: 'Tesla', lat: 35.5170, lng: -108.7000, coord: 'approx', address: 'Twin Buttes Rd, Gallup, NM', stalls: 8, status: 'open', verify: 'checked', source: src('Tesla Find Us', tesla('gallupsupercharger')) });
ch('sc_albuquerque', { name: 'Albuquerque Superchargers (multiple)', kind: 'supercharger', network: 'Tesla', lat: 35.0844, lng: -106.6504, coord: 'approx', address: 'Albuquerque metro', status: 'open', verify: 'reported', source: src('Tesla Find Us', 'https://www.tesla.com/findus', 'official', 'Not individually verified in this build') });
ch('sc_santarosa', { name: 'Santa Rosa NM Supercharger', kind: 'supercharger', network: 'Tesla', lat: 34.9387, lng: -104.6825, coord: 'approx', address: 'Santa Rosa, NM', status: 'open', verify: 'reported', source: src('Tesla Find Us', 'https://www.tesla.com/en_HK/findus/location/supercharger/santarosanmsupercharger') });
ch('sc_tucumcari', { name: 'Tucumcari Supercharger (unconfirmed)', kind: 'supercharger', network: 'Tesla', lat: 35.1717, lng: -103.7250, coord: 'approx', address: 'Tucumcari, NM', status: 'unconfirmed', verify: 'unverified', source: src('Tesla Motors Club', 'https://teslamotorsclub.com/tmc/threads/tesla-nerfs-i-40.236981', 'third-party', '"Pre-permit" on an old Coming Soon map') });
ch('sc_amarillo_bucees', { name: "Amarillo Supercharger (Buc-ee's)", kind: 'supercharger', network: 'Tesla', lat: 35.1950, lng: -101.7200, coord: 'approx', address: '9900 I-40 E, Amarillo, TX', stalls: 20, kw: 325, status: 'open', verify: 'checked', source: src('Tesla Find Us', tesla('AmarilloTXSupercharger')) });
ch('sc_quanah', { name: 'Quanah Supercharger (V3)', kind: 'supercharger', network: 'Tesla', lat: 34.2979, lng: -99.7401, coord: 'approx', address: 'Quanah, TX (US-287)', status: 'open', verify: 'reported', source: src('F150 Lightning forum trip report', 'https://www.f150lightningforum.com/forum/threads/2-500-mile-trip-report-in-a-lariat-er-texas-to-colorado.16464/page-2', 'third-party') });
ch('sc_dallas', { name: 'Dallas metro Superchargers (multiple)', kind: 'supercharger', network: 'Tesla', lat: 32.7767, lng: -96.7970, coord: 'approx', address: 'Dallas metro', status: 'open', verify: 'checked', source: src('Tesla Find Us — Dallas Mountain Creek Pkwy', 'https://www.tesla.com/de_AT/findus/location/supercharger/19035') });
ch('dc_ruidoso', { name: 'Francis Energy — behind Hotel Ruidoso', kind: 'dcfc', network: 'Francis Energy', lat: 33.3317, lng: -105.6731, coord: 'approx', address: 'Ruidoso, NM', connector: 'CCS1 — Tesla needs a CCS adapter and a CCS-enabled vehicle', status: 'open', verify: 'reported', source: src('Cybertruck Owners Club thread', 'https://www.cybertruckownersclub.com/forum/threads/fort-worth-to-ruidosa-nm-trip-lesson-learned-from-fried-ccs-charger-adapter.46313/post-30639838', 'third-party', 'Forum report of adapter trouble at this site') });
ch('dc_roswell_cp', { name: 'ChargePoint DC fast — Roswell', kind: 'dcfc', network: 'ChargePoint', lat: 33.3943, lng: -104.5230, coord: 'approx', address: 'Roswell, NM (site TBD)', connector: 'CCS1 — adapter required', status: 'open', verify: 'reported', source: src('CleanTechnica', 'https://cleantechnica.com/?p=309550', 'third-party') });
ch('dest_rowan', { name: 'Kimpton Rowan — Tesla Destination Charging', kind: 'destination', network: 'Tesla Destination', lat: 33.8228, lng: -116.5469, coord: 'approx', address: '100 W Tahquitz Canyon Way, Palm Springs', connector: 'Tesla (NACS) Level 2', access: 'Hotel guests (valet)', overnight: true, status: 'open', verify: 'checked', hotelId: 'rowan', source: src('IHG amenities (EV chargers)', 'https://ihg.com/kimptonhotels/hotels/us/en/rowan-palm-springs-hotel-ca/pspnp/hoteldetail/amenities') });
ch('dest_autocamp_jt', { name: 'AutoCamp Joshua Tree — Tesla Destination', kind: 'destination', network: 'Tesla Destination', lat: 34.1300, lng: -116.3000, coord: 'approx', address: 'Verbena Rd, Joshua Tree, CA', connector: 'Tesla Level 2', access: 'Likely guests only', status: 'open', verify: 'reported', source: src('Cardog charging directory', 'https://cardog.app/tools/charging/us/twentynine-palms-ca', 'third-party') });
ch('dest_oasis_dv', { name: 'The Oasis at Death Valley — destination chargers (unverified)', kind: 'destination', network: 'Tesla Destination', lat: 36.4560, lng: -116.8660, coord: 'approx', address: 'Furnace Creek, CA', connector: 'Unverified', access: 'Guests / possibly public', status: 'unconfirmed', verify: 'unverified', source: src('The Oasis at Death Valley', 'https://www.oasisatdeathvalley.com/', 'official', 'Charger availability not confirmed') });
ch('l2_yucca', { name: 'Yucca Valley public Level 2 (J1772)', kind: 'l2', network: 'Various', lat: 34.1142, lng: -116.4320, coord: 'approx', address: 'Yucca Valley public sites', connector: 'J1772 — Tesla J1772 adapter', kw: 3.7, status: 'open', verify: 'reported', source: src('Cardog charging directory', 'https://cardog.app/tools/charging/us/twentynine-palms-ca', 'third-party') });

// ---------------------------------------------------------------- days
const stop = (id, activityId, priority) => ({ id, activityId, ...(priority ? { priority } : {}) });
const D = {};
const day = (n, date, o) => { const id = 'd' + n; D[id] = { id, n, date, ...o }; };
day(1, '2026-12-19', { title: 'West across Texas into New Mexico', startPlaceId: 'dallas', endPlaceId: 'roswell', altOvernightIds: ['capitan'], accommodationId: 'hiex_roswell', candidateHotelIds: ['hiex_roswell'],
  departTime: '06:00', stops: [stop('s1a', 'a_ufo', 'optional')], notes: 'Longest unknown of the trip for charging: no Supercharger confirmed on US-380 between DFW and Roswell. Let the Tesla route plan the stops (it may choose I-20 or US-287 corridors instead). Gain an hour crossing into Mountain Time.' });
day(2, '2026-12-20', { title: 'Smokey Bear and White Sands', endPlaceId: 'willcox', altOvernightIds: ['lordsburg', 'deming'], accommodationId: null, candidateHotelIds: ['studio6_willcox'],
  departTime: '07:30', stops: [stop('s2a', 'a_smokey'), stop('s2b', 'a_whsa_drive'), stop('s2c', 'a_whsa_boardwalk'), stop('s2d', 'a_whsa_alkali', 'optional')],
  notes: 'Willcox is a target, not a requirement. Sunset at White Sands is ~5:00 pm; the I-10 drive west after White Sands will be in the dark. Lordsburg or Deming shorten the night drive.' });
day(3, '2026-12-21', { title: 'Chiricahua, then west on I-10 / I-8', endPlaceId: 'gila_bend', altOvernightIds: ['yuma', 'casa_grande', 'tucson'], accommodationId: null, candidateHotelIds: ['redroof_gilabend', 'gilabend_lodge', 'home2_yuma'],
  departTime: '07:30', stops: [stop('s3a', 'a_chir_drive'), stop('s3b', 'a_chir_faraway'), stop('s3c', 'a_fobo', 'optional')],
  notes: 'Winter solstice — shortest day of the year. Prioritize Chiricahua, then drive as far west as reasonable.' });
day(4, '2026-12-22', { title: 'Imperial Sand Dunes to the Pacific', endPlaceId: 'h_oceanvilla', altOvernightIds: [], accommodationId: 'oceanvilla',
  departTime: '07:30', stops: [stop('s4a', 'a_isd'), stop('s4b', 'a_isd_i8', 'backup')], notes: 'Gain an hour entering Pacific Time. Julian is no longer a required stop.' });
day(5, '2026-12-23', { title: 'Flexible coastal day', endPlaceId: 'h_oceanvilla', accommodationId: 'oceanvilla', flexible: true,
  departTime: '08:30', stops: [stop('s5a', 'a_ob_dogbeach'), stop('s5b', 'a_lajolla', 'optional'), stop('s5c', 'a_sunset_cliffs')], notes: 'This day could be reallocated to Palm Springs, Death Valley, Mojave or the return drive.' });
day(6, '2026-12-24', { title: 'Christmas Eve in Coronado', holiday: 'Christmas Eve', endPlaceId: 'h_oceanvilla', accommodationId: 'oceanvilla',
  departTime: '09:00', stops: [stop('s6a', 'a_coronado_dogbeach'), stop('s6b', 'a_coronado_town'), stop('s6c', 'a_hotel_del'), stop('s6d', 'a_xmas_eve_dinner')], notes: 'Expect holiday crowds and limited parking on Orange Ave.' });
day(7, '2026-12-25', { title: 'Christmas by the ocean', holiday: 'Christmas Day', endPlaceId: 'h_oceanvilla', accommodationId: 'oceanvilla',
  departTime: '09:00', stops: [stop('s7a', 'a_ob_dogbeach'), stop('s7b', 'a_sunset_cliffs'), stop('s7c', 'a_xmas_meal')], notes: 'Many restaurants and shops close Dec 25. Confirm the Christmas meal plan in advance.' });
day(8, '2026-12-26', { title: 'North County coast', endPlaceId: 'h_oceanvilla', accommodationId: 'oceanvilla',
  departTime: '08:30', stops: [stop('s8a', 'a_del_mar'), stop('s8b', 'a_encinitas'), stop('s8c', 'a_laguna', 'optional')], notes: 'Laguna Beach adds ~2.5 hours of round-trip driving.' });
day(9, '2026-12-27', { title: 'Coast to desert: Palm Springs', endPlaceId: 'h_rowan', accommodationId: 'rowan',
  departTime: '09:00', stops: [stop('s9a', 'a_idyllwild', 'optional'), stop('s9b', 'a_ps_downtown')], notes: 'Idyllwild only if roads are clear of snow and chains are not required.' });
day(10, '2026-12-28', { title: 'Joshua Tree and Pioneertown', endPlaceId: 'h_rowan', accommodationId: 'rowan',
  departTime: '07:30', stops: [stop('s10a', 'a_jt_drive'), stop('s10b', 'a_jt_keys'), stop('s10c', 'a_jt_mara'), stop('s10d', 'a_pioneertown'), stop('s10e', 'a_pappy', 'optional')], notes: 'Most Joshua Tree trails exclude dogs; this plan sticks to roads, overlooks and the pet-permitted Oasis of Mara walk.' });
day(11, '2026-12-29', { title: 'North to Lone Pine & Alabama Hills', endPlaceId: 'lone_pine', altOvernightIds: ['beatty'], accommodationId: null, candidateHotelIds: ['dowvilla'], provisional: true,
  departTime: '08:00', stops: [stop('s11a', 'a_mobius')], notes: 'Alabama Hills is provisional. Alternative: skip Lone Pine and go Palm Springs → Death Valley via Baker/Shoshone.' });
day(12, '2026-12-30', { title: 'Death Valley crossing', endPlaceId: 'beatty', altOvernightIds: ['death_valley'], accommodationId: null, candidateHotelIds: ['stagecoach'],
  departTime: '07:30', stops: [stop('s12a', 'a_dv_crowley', 'optional'), stop('s12b', 'a_dv_dunes'), stop('s12c', 'a_dv_fc'), stop('s12d', 'a_dv_badwater'), stop('s12e', 'a_dv_zabriskie'), stop('s12f', 'a_rhyolite', 'optional')],
  links: [{ label: 'NPS Death Valley — Pets: where dogs can go and what to do with them', url: 'https://www.nps.gov/deva/planyourvisit/pets.htm', addedAt: '2026-12-03' }],
  notes: 'No Supercharger inside the park has been confirmed. Arrive with a healthy charge from Lone Pine; Beatty has 8 Superchargers.' });
day(13, '2026-12-31', { title: 'Mojave National Preserve to Las Vegas', holiday: "New Year's Eve", endPlaceId: 'henderson', altOvernightIds: ['summerlin'], accommodationId: null, candidateHotelIds: [],
  departTime: '07:00', stops: [stop('s13a', 'a_kelso_depot'), stop('s13b', 'a_kelso_dunes'), stop('s13c', 'a_hole_wall', 'optional')],
  notes: 'Strip fireworks at midnight — stay well away from the Strip for the dogs. Kelbaker Road alignment is approximate in this app.' });
day(14, '2027-01-01', { title: "New Year's Day at Red Rock, then east", holiday: "New Year's Day", endPlaceId: 'flagstaff', altOvernightIds: ['kingman'], accommodationId: null, candidateHotelIds: [],
  departTime: '08:00', stops: [stop('s14a', 'a_rr_drive'), stop('s14b', 'a_rr_calico'), stop('s14c', 'a_rr_moenkopi', 'backup')],
  notes: 'Red Rock Scenic Drive needs a timed-entry reservation. Flagstaff at ~7,000 ft often has snow in January; Kingman is the low-elevation fallback.' });
day(15, '2027-01-02', { title: 'Long haul on I-40', endPlaceId: 'amarillo', altOvernightIds: ['albuquerque', 'tucumcari'], accommodationId: null, candidateHotelIds: ['hiex_amarillo'],
  departTime: '06:30', stops: [], notes: 'Lose an hour entering Central Time in Texas. Over 600 road miles — consider splitting at Albuquerque if Day 14 ends early.' });
day(16, '2027-01-03', { title: 'Home to Dallas', endPlaceId: 'dallas', accommodationId: null, departTime: '08:00', stops: [stop('s16a', 'a_cadillac', 'optional')], notes: '' });

// ---------------------------------------------------------------- reservations, checklist, costs
const R = {
  r_atb: { id: 'r_atb', type: 'pass', title: 'America the Beautiful annual pass', status: 'todo', deadline: null, dayIds: ['d2', 'd3', 'd10', 'd12'], note: 'Covers entrance fees at White Sands, Joshua Tree, Death Valley and BLM standard amenity fees. Price reported $80 — verify.', url: 'https://www.nps.gov/planyourvisit/passes.htm' },
  r_redrock: { id: 'r_redrock', type: 'timed-entry', title: 'Red Rock Canyon Scenic Drive timed entry — Jan 1', status: 'todo', deadline: null, dayIds: ['d14'], note: 'Release windows vary; check recreation.gov.', url: 'https://www.recreation.gov/' },
  r_isd: { id: 'r_isd', type: 'permit', title: 'Imperial Sand Dunes recreation permit (if required for day use)', status: 'research', deadline: null, dayIds: ['d4'], note: 'Confirm with BLM El Centro Field Office.', url: 'https://www.blm.gov/visit/imperial-sand-dunes' },
  r_whsa: { id: 'r_whsa', type: 'alert', title: 'White Sands missile-test closure check', status: 'todo', deadline: '2026-12-18', dayIds: ['d2'], note: 'NPS posts scheduled Dunes Drive / US-70 closures.', url: 'https://www.nps.gov/whsa/planyourvisit/park-closures.htm' },
  r_xmaseve: { id: 'r_xmaseve', type: 'dining', title: 'Christmas Eve dinner reservation (Coronado)', status: 'todo', deadline: null, dayIds: ['d6'], note: 'Decide patio-with-dogs vs. dogs at hotel.' },
  r_xmasday: { id: 'r_xmasday', type: 'dining', title: 'Christmas Day meal plan', status: 'todo', deadline: null, dayIds: ['d7'], note: 'Confirm Dec 25 hours.' },
  r_oceanvilla_call: { id: 'r_oceanvilla_call', type: 'hotel', title: 'Call Ocean Villa Inn: 3 dogs, fees, unattended policy, EV', status: 'todo', deadline: null, dayIds: ['d4', 'd5', 'd6', 'd7', 'd8'], note: 'Listings now say max 2 pets.' },
  r_rowan_call: { id: 'r_rowan_call', type: 'hotel', title: 'Confirm Kimpton Rowan: 3 dogs, resort fee, overnight charging with valet', status: 'todo', deadline: null, dayIds: ['d9', 'd10'] },
};
const K = {
  k1: { id: 'k1', text: 'Dog vaccination records + rabies certificates (digital and paper)', done: false },
  k2: { id: 'k2', text: 'Leashes (6 ft max for NPS), harnesses, ID tags with cell number', done: false },
  k3: { id: 'k3', text: 'Dog booties for gypsum, salt flats and cholla areas', done: false },
  k4: { id: 'k4', text: 'Tesla J1772 adapter (+ CCS adapter if your car supports it)', done: false },
  k5: { id: 'k5', text: 'Winter kit: blankets, traction devices allowed for Tesla tires (for Idyllwild/Flagstaff chain controls)', done: false },
  k6: { id: 'k6', text: 'America the Beautiful pass', done: false },
  k7: { id: 'k7', text: 'Download offline maps for Chiricahua, Death Valley, Mojave (spotty cell service)', done: false },
  k8: { id: 'k8', text: 'Calming plan for New Year\'s Eve fireworks', done: false },
};
const COSTS = {
  c_atb: { id: 'c_atb', category: 'park', label: 'America the Beautiful pass', amount: 80, status: 'estimated', note: 'Reported price — verify' },
};
const trip = {
  meta: { id: 'christmas-2026', name: 'Christmas Road Trip 2026', start: '2026-12-19', end: '2027-01-03', origin: 'dallas', vehicle: 'Tesla', dogs: { count: 3, minWeightLb: 35 }, schema: 1, seededAt: CHECKED },
  settings: { gapThresholdMi: 120, aiAutonomy: 'approve-consequential', routeCorridorMi: 12, chargeAllowanceMinPer100Mi: 12, dogBreakMinPer2h: 15 },
  climate: {
    note: 'Approximate December/January daily normals (°F) for planning only — not forecasts. Source: NOAA NCEI 1991–2020 normals for nearby stations; values rounded and not individually verified.',
    url: 'https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals',
    byPlace: { dallas: [57, 38], roswell: [56, 26], capitan: [50, 22], white_sands: [58, 28], alamogordo: [58, 30], willcox: [59, 27], chiricahua: [56, 28], gila_bend: [67, 42], yuma: [69, 46], imperial_dunes: [68, 42], h_oceanvilla: [65, 48], h_rowan: [69, 45], joshua_tree: [60, 36], lone_pine: [55, 26], death_valley: [65, 40], beatty: [54, 26], mojave: [58, 33], henderson: [58, 40], red_rock: [56, 36], flagstaff: [43, 17], amarillo: [49, 24] },
  },
  places: P, activities: A, accommodations: H, chargers: C, days: D, reservations: R, checklist: K, costs: COSTS, notes: {},
};
fs.writeFileSync(process.argv[2] || 'public/data/seed.json', JSON.stringify(trip, null, 1));
console.log('places', Object.keys(P).length, 'activities', Object.keys(A).length, 'hotels', Object.keys(H).length, 'chargers', Object.keys(C).length);
