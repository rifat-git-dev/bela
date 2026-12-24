import { AREAS } from './areas';
import { SAMPLE } from './bn';

/* Names on the map. The free map data is written by many hands: it has misspellings, "Dirty Pond" and "Block E",
   and it hides big areas behind small ones. So the areas are our own checked list, in both languages.
   1 = seen from far away, 2 = closer, 3 = close. Positions come from OpenStreetMap. */
const MORE: [string, string, number, number, 1 | 2 | 3][] = [
  ['Uttara', 'উত্তরা', 23.8693, 90.3927, 1], ['Tongi', 'টঙ্গী', 23.8915, 90.4023, 1], ['Airport', 'বিমানবন্দর', 23.8475, 90.4055, 1], ['Cantonment', 'ক্যান্টনমেন্ট', 23.816, 90.3985, 1], ['Bashundhara', 'বসুন্ধরা', 23.8189, 90.4368, 1], ['Keraniganj', 'কেরানীগঞ্জ', 23.6985, 90.3826, 1], ['Demra', 'ডেমরা', 23.7285, 90.4974, 1], ['Narayanganj', 'নারায়ণগঞ্জ', 23.6237, 90.4988, 1],
  ['Khilkhet', 'খিলক্ষেত', 23.8317, 90.4248, 2], ['Baridhara', 'বারিধারা', 23.8029, 90.4205, 2], ['Pallabi', 'পল্লবী', 23.825, 90.362, 2], ['Shewrapara', 'শেওড়াপাড়া', 23.7915, 90.3752, 2], ['Kalyanpur', 'কল্যাণপুর', 23.7807, 90.3613, 2], ['Shyamoli', 'শ্যামলী', 23.7744, 90.3665, 2], ['Gabtali', 'গাবতলী', 23.7828, 90.3437, 2], ['Kafrul', 'কাফরুল', 23.7892, 90.3856, 2], ['Vatara', 'ভাটারা', 23.7997, 90.4313, 2],
  ['Tejgaon', 'তেজগাঁও', 23.7649, 90.4015, 2], ['Karwan Bazar', 'কারওয়ান বাজার', 23.7512, 90.3939, 2], ['Moghbazar', 'মগবাজার', 23.75, 90.4065, 2], ['Malibagh', 'মালিবাগ', 23.7455, 90.4138, 2], ['Banasree', 'বনশ্রী', 23.7617, 90.4335, 2], ['Aftabnagar', 'আফতাবনগর', 23.7678, 90.4452, 2], ['Shahbag', 'শাহবাগ', 23.7383, 90.3958, 2], ['New Market', 'নিউ মার্কেট', 23.7333, 90.384, 2], ['Azimpur', 'আজিমপুর', 23.7265, 90.3835, 2], ['Hazaribagh', 'হাজারীবাগ', 23.732, 90.3684, 2],
  ['Rayer Bazar', 'রায়ের বাজার', 23.745, 90.363, 2], ['Bosila', 'বছিলা', 23.7485, 90.3445, 2], ['Chawkbazar', 'চকবাজার', 23.7153, 90.3965, 2], ['Sadarghat', 'সদরঘাট', 23.7085, 90.411, 2], ['Wari', 'ওয়ারী', 23.7187, 90.4165, 2], ['Gulistan', 'গুলিস্তান', 23.7249, 90.4121, 2], ['Paltan', 'পল্টন', 23.733, 90.4114, 2], ['Kamalapur', 'কমলাপুর', 23.733, 90.4265, 2], ['Bashabo', 'বাসাবো', 23.7415, 90.4333, 2], ['Mugda', 'মুগদা', 23.7291, 90.4345, 2], ['Sayedabad', 'সায়েদাবাদ', 23.7165, 90.4265, 2], ['Gendaria', 'গেন্ডারিয়া', 23.7029, 90.4241, 2],
  ['Kuril', 'কুড়িল', 23.8181, 90.4215, 3], ['Nikunja', 'নিকুঞ্জ', 23.827, 90.4175, 3], ['Nadda', 'নদ্দা', 23.8104, 90.4205, 3], ['Notun Bazar', 'নতুন বাজার', 23.7983, 90.4235, 3], ['Gulshan 1', 'গুলশান ১', 23.7806, 90.4169, 3], ['Niketan', 'নিকেতন', 23.7733, 90.4112, 3], ['Satarkul', 'সাতারকুল', 23.7861, 90.446, 3], ['Meradia', 'মেরাদিয়া', 23.7557, 90.4405, 3],
  ['Mirpur 2', 'মিরপুর ২', 23.805, 90.3595, 3], ['Mirpur 11', 'মিরপুর ১১', 23.8179, 90.3705, 3], ['Mirpur 12', 'মিরপুর ১২', 23.8275, 90.3697, 3], ['Mirpur 14', 'মিরপুর ১৪', 23.7995, 90.3855, 3], ['Kazipara', 'কাজীপাড়া', 23.7985, 90.3726, 3], ['Rupnagar', 'রূপনগর', 23.8147, 90.3546, 3], ['Kochukhet', 'কচুক্ষেত', 23.796, 90.3905, 3], ['Ibrahimpur', 'ইব্রাহিমপুর', 23.7945, 90.3825, 3],
  ['Adabor', 'আদাবর', 23.772, 90.3565, 3], ['Lalmatia', 'লালমাটিয়া', 23.7558, 90.3692, 3], ['Nakhalpara', 'নাখালপাড়া', 23.7695, 90.394, 3], ['Jigatola', 'জিগাতলা', 23.7395, 90.374, 3], ['Hatirpool', 'হাতিরপুল', 23.7418, 90.391, 3], ['Kathalbagan', 'কাঁঠালবাগান', 23.7473, 90.3885, 3], ['Bangla Motor', 'বাংলামোটর', 23.7458, 90.3955, 3], ['Eskaton', 'ইস্কাটন', 23.7462, 90.4005, 3], ['Kataban', 'কাঁটাবন', 23.7383, 90.3893, 3], ['Nilkhet', 'নীলক্ষেত', 23.7318, 90.3875, 3],
  ['Ramna', 'রমনা', 23.7415, 90.402, 3], ['Kakrail', 'কাকরাইল', 23.7382, 90.4078, 3], ['Shantinagar', 'শান্তিনগর', 23.7398, 90.4128, 3], ['Segunbagicha', 'সেগুনবাগিচা', 23.734, 90.406, 3], ['Shahjahanpur', 'শাহজাহানপুর', 23.7415, 90.4235, 3], ['Goran', 'গোড়ান', 23.7479, 90.4365, 3], ['Maniknagar', 'মানিকনগর', 23.7225, 90.4335, 3],
  ['Bangshal', 'বংশাল', 23.7176, 90.405, 3], ['Armanitola', 'আরমানিটোলা', 23.7133, 90.4025, 3], ['Islampur', 'ইসলামপুর', 23.7098, 90.4055, 3], ['Sutrapur', 'সূত্রাপুর', 23.7064, 90.4175, 3], ['Postogola', 'পোস্তগোলা', 23.6918, 90.4287, 3], ['Shyampur', 'শ্যামপুর', 23.6862, 90.4391, 3], ['Matuail', 'মাতুয়াইল', 23.7053, 90.4606, 3],
];
/** Every area name for the map. An area with a marker has its own place for the name, in letter heights, or null when there is no room. */
export const areaNames = (own: Record<string, [number, number] | null>) => ({ type: 'FeatureCollection' as const, features: [
  ...Object.entries(AREAS).map(([en, [lat, lon]]) => [en, (SAMPLE as Record<string, string>)[en], lat, lon, 1] as const), ...MORE].map(([en, bn, lat, lon, level]) =>
  ({ type: 'Feature' as const, properties: { en, bn, level, own: own[en] ? 'yes' : en in own ? 'hidden' : '', at: own[en] ?? [0, 0] }, geometry: { type: 'Point' as const, coordinates: [lon, lat] } })) });

/** Rivers and lakes worth naming. Every other pond stays without a name. */
export const WATER: Record<string, [string, string]> = {
  'Buriganga River': ['Buriganga River', 'বুড়িগঙ্গা নদী'], Buriganga: ['Buriganga River', 'বুড়িগঙ্গা নদী'], 'Turag River': ['Turag River', 'তুরাগ নদী'], 'Balu River': ['Balu River', 'বালু নদী'], 'Dhaleshwari River': ['Dhaleshwari River', 'ধলেশ্বরী নদী'], 'Shitalakshya River': ['Shitalakshya River', 'শীতলক্ষ্যা নদী'],
  'Hatirjheel Lake': ['Hatirjheel', 'হাতিরঝিল'], 'Dhanmondi Lake': ['Dhanmondi Lake', 'ধানমন্ডি লেক'], 'Ramna Lake': ['Ramna Lake', 'রমনা লেক'], 'Gulshan-Badda Lake': ['Gulshan Lake', 'গুলশান লেক'], 'Banani-Gulshan Lake': ['Banani Lake', 'বনানী লেক'], 'uttara lake': ['Uttara Lake', 'উত্তরা লেক'],
};
/** Main roads: English, Bangla, then the other spellings found in the map data. Other roads are drawn without a name. */
export const ROADS: Record<string, [string, string]> = Object.fromEntries(`
Begum Rokeya Sarani|বেগম রোকেয়া সরণি|Begum Rokeya Sharani|Begum Rokeya Avenue|Begum Rokeya avenue
Pragati Sarani|প্রগতি সরণি|Sarani Pragati
Bijoy Sarani|বিজয় সরণি|Bijoy Sharani
Zahir Raihan Sarani|জহির রায়হান সরণি|Zahir Raihan Road|Zahir Raihan Sharani Road
Airport Road|বিমানবন্দর সড়ক|New Airport Road
Old Airport Road|পুরাতন বিমানবন্দর সড়ক
Kazi Nazrul Islam Avenue|কাজী নজরুল ইসলাম এভিনিউ
Shahid Tajuddin Ahmad Avenue|শহীদ তাজউদ্দীন আহমদ সরণি|Shahid Tazuddin Ahamed Avenue|Shaheed Tazuddin Avenue
Syed Nazrul Islam Sarani|সৈয়দ নজরুল ইসলাম সরণি|Sayed Nazrul Islam Sharani|S. Nazrul Islam Sharani
Mirpur Road|মিরপুর রোড
Satmasjid Road|সাতমসজিদ রোড
Green Road|গ্রিন রোড
Panthapath|পান্থপথ
Manik Mia Avenue|মানিক মিয়া এভিনিউ
Asad Avenue|আসাদ এভিনিউ
Ring Road|রিং রোড
Indira Road|ইন্দিরা রোড
New Elephant Road|নিউ এলিফ্যান্ট রোড
Kataban Road|কাঁটাবন রোড
Nilkhet Road|নীলক্ষেত রোড
Shahbag Road|শাহবাগ রোড
Azimpur Road|আজিমপুর রোড
Lalbagh Road|লালবাগ রোড
Darus Salam Road|দারুস সালাম রোড
Mazar Road|মাজার রোড
60 Feet Road|৬০ ফিট রোড|60 Feet
Zoo Road|চিড়িয়াখানা রোড
Kalshi Road|কালশী রোড|Kalsi Road|Kalshi road
Mirpur 10 Road|মিরপুর ১০ রোড
Mirpur 14 Road|মিরপুর ১৪ রোড|Mirpur 14 Rd|Mirpur Road 14
Beribadh Road|বেড়িবাঁধ সড়ক
Mirpur Beribadh Road|মিরপুর বেড়িবাঁধ সড়ক
Bosila Road|বছিলা রোড
Outer Circular Road|আউটার সার্কুলার রোড
Inner Circular Road|ইনার সার্কুলার রোড
DIT Road|ডিআইটি রোড|DIT Road, Rampura|D. I. T. Road, Rampura
DIT Avenue|ডিআইটি এভিনিউ
Rampura-Banasree Road|রামপুরা-বনশ্রী রোড
Banasree-Demra Road|বনশ্রী-ডেমরা রোড
Hatirjheel Link Road|হাতিরঝিল লিংক রোড|Hatir Jheel Link Road|Hatirjheel link road
Tejgaon Link Road|তেজগাঁও লিংক রোড|Tejgaon Gulshan Link Road
Gulshan Avenue|গুলশান এভিনিউ|Gulshan Ave|Bir Uttam Mir Shawkat Sarak (Gulshan Avenue)
Gulshan-Badda Link Road|গুলশান-বাড্ডা লিংক রোড|Gulshan Badda Link Road
Kamal Ataturk Avenue|কামাল আতাতুর্ক এভিনিউ
Madani Avenue|মাদানী এভিনিউ
Purbachal Link Road|পূর্বাচল লিংক রোড
New Eskaton Road|নিউ ইস্কাটন রোড
Eskaton Garden Road|ইস্কাটন গার্ডেন রোড
Minto Road|মিন্টো রোড
Bailey Road|বেইলি রোড|Baily Road
Kakrail Road|কাকরাইল রোড
Shantinagar Road|শান্তিনগর রোড
Topkhana Road|তোপখানা রোড
Toyenbee Road|টয়েনবি রোড|Toynbee Road
Abdul Gani Road|আব্দুল গনি রোড
Atish Dipankar Road|অতীশ দীপঙ্কর রোড|Atish Depankar Road|Autish Dipankar Road
Hatkhola Road|হাটখোলা রোড|Hakthola Road
North South Road|নর্থ সাউথ রোড
English Road|ইংলিশ রোড
Nawabpur Road|নবাবপুর রোড
Johnson Road|জনসন রোড
Dholaikhal Road|ধোলাইখাল রোড
Bangshal Road|বংশাল রোড|Bongshal Road
Nazimuddin Road|নাজিমউদ্দিন রোড|Najimuddin Road
Mitford Road|মিটফোর্ড রোড
Narinda Road|নারিন্দা রোড
Dhaka Elevated Expressway|ঢাকা এলিভেটেড এক্সপ্রেসওয়ে
Dhaka-Mawa Expressway|ঢাকা-মাওয়া এক্সপ্রেসওয়ে
Mohakhali Flyover|মহাখালী ফ্লাইওভার
Khilgaon Flyover|খিলগাঁও ফ্লাইওভার
Kuril Flyover|কুড়িল ফ্লাইওভার
Kalshi Flyover|কালশী ফ্লাইওভার
Mirpur-Banani Flyover|মিরপুর-বনানী ফ্লাইওভার
Jatrabari-Gulistan Flyover|যাত্রাবাড়ী-গুলিস্তান ফ্লাইওভার
Moghbazar-Mouchak Flyover|মগবাজার-মৌচাক ফ্লাইওভার|Moghbazar Mouchak Flyover|Malibagh Mouchak Flyover
Dhaka-Aricha Highway|ঢাকা-আরিচা মহাসড়ক|Dhaka - Aricha Highway
Dhaka-Cumilla Highway|ঢাকা-কুমিল্লা মহাসড়ক|Dhaka–Cumilla Highway
Dhaka-Chattogram Highway|ঢাকা-চট্টগ্রাম মহাসড়ক|Dhaka-Chittagong Highway
Dhaka-Demra Highway|ঢাকা-ডেমরা মহাসড়ক|Dhaka - Demra Highway
Dhaka-Narayanganj Link Road|ঢাকা-নারায়ণগঞ্জ লিংক রোড
Sonargaon Janapath|সোনারগাঁও জনপথ
`.trim().split('\n').flatMap(row => { const [en, bn, ...also] = row.split('|'); return [en, ...also].map(k => [k, [en, bn]]); }));
