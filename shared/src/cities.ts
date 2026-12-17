/**
 * Fixed city list with coordinates.
 *
 * Two jobs:
 *  1. Route search keys off `slug`, so "Delhi" and "delhi " can't split a route.
 *  2. fogCheck needs lat/lon to ask Open-Meteo about visibility at both ends.
 *
 * Weighted towards the North Indian fog belt, which is where the alert earns
 * its keep, plus the major cities students travel home to.
 */

export interface City {
  /** Stable key used in GSI1 route keys. Never change one after launch. */
  slug: string;
  name: string;
  state: string;
  lat: number;
  lon: number;
  /** True for the Indo-Gangetic plain, where dense winter fog is routine. */
  fogBelt: boolean;
}

export const CITIES: readonly City[] = [
  // --- Delhi NCR and the fog belt ---
  { slug: 'delhi', name: 'Delhi', state: 'Delhi', lat: 28.6139, lon: 77.209, fogBelt: true },
  { slug: 'noida', name: 'Noida', state: 'Uttar Pradesh', lat: 28.5355, lon: 77.391, fogBelt: true },
  { slug: 'gurugram', name: 'Gurugram', state: 'Haryana', lat: 28.4595, lon: 77.0266, fogBelt: true },
  { slug: 'ghaziabad', name: 'Ghaziabad', state: 'Uttar Pradesh', lat: 28.6692, lon: 77.4538, fogBelt: true },
  { slug: 'faridabad', name: 'Faridabad', state: 'Haryana', lat: 28.4089, lon: 77.3178, fogBelt: true },
  { slug: 'meerut', name: 'Meerut', state: 'Uttar Pradesh', lat: 28.9845, lon: 77.7064, fogBelt: true },
  { slug: 'aligarh', name: 'Aligarh', state: 'Uttar Pradesh', lat: 27.8974, lon: 78.088, fogBelt: true },
  { slug: 'moradabad', name: 'Moradabad', state: 'Uttar Pradesh', lat: 28.8386, lon: 78.7733, fogBelt: true },
  { slug: 'bareilly', name: 'Bareilly', state: 'Uttar Pradesh', lat: 28.367, lon: 79.4304, fogBelt: true },
  { slug: 'agra', name: 'Agra', state: 'Uttar Pradesh', lat: 27.1767, lon: 78.0081, fogBelt: true },
  { slug: 'lucknow', name: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8467, lon: 80.9462, fogBelt: true },
  { slug: 'kanpur', name: 'Kanpur', state: 'Uttar Pradesh', lat: 26.4499, lon: 80.3319, fogBelt: true },
  { slug: 'prayagraj', name: 'Prayagraj', state: 'Uttar Pradesh', lat: 25.4358, lon: 81.8463, fogBelt: true },
  { slug: 'varanasi', name: 'Varanasi', state: 'Uttar Pradesh', lat: 25.3176, lon: 82.9739, fogBelt: true },
  { slug: 'gorakhpur', name: 'Gorakhpur', state: 'Uttar Pradesh', lat: 26.7606, lon: 83.3732, fogBelt: true },
  { slug: 'patna', name: 'Patna', state: 'Bihar', lat: 25.5941, lon: 85.1376, fogBelt: true },
  { slug: 'gaya', name: 'Gaya', state: 'Bihar', lat: 24.7914, lon: 85.0002, fogBelt: true },
  { slug: 'chandigarh', name: 'Chandigarh', state: 'Chandigarh', lat: 30.7333, lon: 76.7794, fogBelt: true },
  { slug: 'ludhiana', name: 'Ludhiana', state: 'Punjab', lat: 30.901, lon: 75.8573, fogBelt: true },
  { slug: 'jalandhar', name: 'Jalandhar', state: 'Punjab', lat: 31.326, lon: 75.5762, fogBelt: true },
  { slug: 'amritsar', name: 'Amritsar', state: 'Punjab', lat: 31.634, lon: 74.8723, fogBelt: true },
  { slug: 'jammu', name: 'Jammu', state: 'Jammu and Kashmir', lat: 32.7266, lon: 74.857, fogBelt: true },
  { slug: 'dehradun', name: 'Dehradun', state: 'Uttarakhand', lat: 30.3165, lon: 78.0322, fogBelt: true },
  { slug: 'haridwar', name: 'Haridwar', state: 'Uttarakhand', lat: 29.9457, lon: 78.1642, fogBelt: true },
  { slug: 'jaipur', name: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lon: 75.7873, fogBelt: true },
  { slug: 'kota', name: 'Kota', state: 'Rajasthan', lat: 25.2138, lon: 75.8648, fogBelt: true },
  { slug: 'ajmer', name: 'Ajmer', state: 'Rajasthan', lat: 26.4499, lon: 74.6399, fogBelt: true },
  { slug: 'gwalior', name: 'Gwalior', state: 'Madhya Pradesh', lat: 26.2183, lon: 78.1828, fogBelt: true },

  // --- Hills ---
  { slug: 'shimla', name: 'Shimla', state: 'Himachal Pradesh', lat: 31.1048, lon: 77.1734, fogBelt: false },
  { slug: 'srinagar', name: 'Srinagar', state: 'Jammu and Kashmir', lat: 34.0837, lon: 74.7973, fogBelt: false },

  // --- Rest of the country ---
  { slug: 'jodhpur', name: 'Jodhpur', state: 'Rajasthan', lat: 26.2389, lon: 73.0243, fogBelt: false },
  { slug: 'udaipur', name: 'Udaipur', state: 'Rajasthan', lat: 24.5854, lon: 73.7125, fogBelt: false },
  { slug: 'bhopal', name: 'Bhopal', state: 'Madhya Pradesh', lat: 23.2599, lon: 77.4126, fogBelt: false },
  { slug: 'indore', name: 'Indore', state: 'Madhya Pradesh', lat: 22.7196, lon: 75.8577, fogBelt: false },
  { slug: 'jabalpur', name: 'Jabalpur', state: 'Madhya Pradesh', lat: 23.1815, lon: 79.9864, fogBelt: false },
  { slug: 'raipur', name: 'Raipur', state: 'Chhattisgarh', lat: 21.2514, lon: 81.6296, fogBelt: false },
  { slug: 'ranchi', name: 'Ranchi', state: 'Jharkhand', lat: 23.3441, lon: 85.3096, fogBelt: false },
  { slug: 'jamshedpur', name: 'Jamshedpur', state: 'Jharkhand', lat: 22.8046, lon: 86.2029, fogBelt: false },
  { slug: 'dhanbad', name: 'Dhanbad', state: 'Jharkhand', lat: 23.7957, lon: 86.4304, fogBelt: false },
  { slug: 'kolkata', name: 'Kolkata', state: 'West Bengal', lat: 22.5726, lon: 88.3639, fogBelt: false },
  { slug: 'durgapur', name: 'Durgapur', state: 'West Bengal', lat: 23.5204, lon: 87.3119, fogBelt: false },
  { slug: 'siliguri', name: 'Siliguri', state: 'West Bengal', lat: 26.7271, lon: 88.3953, fogBelt: false },
  { slug: 'bhubaneswar', name: 'Bhubaneswar', state: 'Odisha', lat: 20.2961, lon: 85.8245, fogBelt: false },
  { slug: 'guwahati', name: 'Guwahati', state: 'Assam', lat: 26.1445, lon: 91.7362, fogBelt: false },
  { slug: 'nagpur', name: 'Nagpur', state: 'Maharashtra', lat: 21.1458, lon: 79.0882, fogBelt: false },
  { slug: 'mumbai', name: 'Mumbai', state: 'Maharashtra', lat: 19.076, lon: 72.8777, fogBelt: false },
  { slug: 'pune', name: 'Pune', state: 'Maharashtra', lat: 18.5204, lon: 73.8567, fogBelt: false },
  { slug: 'nashik', name: 'Nashik', state: 'Maharashtra', lat: 19.9975, lon: 73.7898, fogBelt: false },
  { slug: 'ahmedabad', name: 'Ahmedabad', state: 'Gujarat', lat: 23.0225, lon: 72.5714, fogBelt: false },
  { slug: 'surat', name: 'Surat', state: 'Gujarat', lat: 21.1702, lon: 72.8311, fogBelt: false },
  { slug: 'vadodara', name: 'Vadodara', state: 'Gujarat', lat: 22.3072, lon: 73.1812, fogBelt: false },
  { slug: 'rajkot', name: 'Rajkot', state: 'Gujarat', lat: 22.3039, lon: 70.8022, fogBelt: false },
  { slug: 'panaji', name: 'Panaji', state: 'Goa', lat: 15.4909, lon: 73.8278, fogBelt: false },
  { slug: 'hyderabad', name: 'Hyderabad', state: 'Telangana', lat: 17.385, lon: 78.4867, fogBelt: false },
  { slug: 'visakhapatnam', name: 'Visakhapatnam', state: 'Andhra Pradesh', lat: 17.6868, lon: 83.2185, fogBelt: false },
  { slug: 'vijayawada', name: 'Vijayawada', state: 'Andhra Pradesh', lat: 16.5062, lon: 80.648, fogBelt: false },
  { slug: 'tirupati', name: 'Tirupati', state: 'Andhra Pradesh', lat: 13.6288, lon: 79.4192, fogBelt: false },
  { slug: 'bengaluru', name: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lon: 77.5946, fogBelt: false },
  { slug: 'mysuru', name: 'Mysuru', state: 'Karnataka', lat: 12.2958, lon: 76.6394, fogBelt: false },
  { slug: 'hubballi', name: 'Hubballi', state: 'Karnataka', lat: 15.3647, lon: 75.124, fogBelt: false },
  { slug: 'mangaluru', name: 'Mangaluru', state: 'Karnataka', lat: 12.9141, lon: 74.856, fogBelt: false },
  { slug: 'chennai', name: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lon: 80.2707, fogBelt: false },
  { slug: 'coimbatore', name: 'Coimbatore', state: 'Tamil Nadu', lat: 11.0168, lon: 76.9558, fogBelt: false },
  { slug: 'madurai', name: 'Madurai', state: 'Tamil Nadu', lat: 9.9252, lon: 78.1198, fogBelt: false },
  { slug: 'kochi', name: 'Kochi', state: 'Kerala', lat: 9.9312, lon: 76.2673, fogBelt: false },
  { slug: 'thiruvananthapuram', name: 'Thiruvananthapuram', state: 'Kerala', lat: 8.5241, lon: 76.9366, fogBelt: false },
];

const BY_SLUG = new Map(CITIES.map((c) => [c.slug, c]));

export function getCity(slug: string): City | undefined {
  return BY_SLUG.get(slug);
}

export function isCitySlug(slug: string): boolean {
  return BY_SLUG.has(slug);
}

/** Case- and space-insensitive lookup, for free-typed input. */
export function findCityByName(name: string): City | undefined {
  const needle = name.trim().toLowerCase();
  return CITIES.find((c) => c.name.toLowerCase() === needle || c.slug === needle);
}
