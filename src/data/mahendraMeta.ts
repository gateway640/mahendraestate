import type { PlotFacing } from "@/types/plot";

export interface NearbyPlace {
  name: string;
  category: "Highway & Transit" | "Shopping & Landmarks" | "Govt & Civic" | "Hospitals & Port";
  distanceHint: string;
  coords: { lat: number; lng: number };
  mapsQuery: string;
}

export interface ContactPerson {
  phone: string;
  display: string;
  whatsapp: string;
  label: string;
}

// Verified exact satellite coordinates of Sri Mahendra Estates (West side of NH-216, Turangi)
export const SITE_COORDS = {
  lat: 16.93645,
  lng: 82.20995,
  plusCode: "W6P5+HXP Turangi, Andhra Pradesh",
  entranceLat: 16.93622,
  entranceLng: 82.21122,
};

export const GOOGLE_SATELLITE_URL =
  "https://www.google.com/maps/place/16%C2%B056'11.2%22N+82%C2%B012'35.8%22E/@16.93645,82.20995,443m/data=!3m1!1e3";

export const GOOGLE_STREET_VIEW_URL =
  "https://www.google.com/maps/@16.9364409,82.211804,3a,75y,250h,90t/data=!3m7!1e1!3m5!1sKeSFd0lNvOdVvKK9OCimIg!2e0!6shttps:%2F%2Fstreetviewpixels-pa.clients6.google.com%2Fv1%2Fthumbnail%3Fcb_client%3Dmaps_sv.tactile%26w%3D900%26h%3D600%26pitch%3D0%26panoid%3DKeSFd0lNvOdVvKK9OCimIg%26yaw%3D250!7i16384!8i8192";

export const GOOGLE_DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${SITE_COORDS.entranceLat},${SITE_COORDS.entranceLng}`;

export const CONTACT_NUMBERS: ContactPerson[] = [
  {
    phone: "8332955888",
    display: "+91 83329 55888",
    whatsapp: "918332955888",
    label: "Primary Booking Desk",
  },
  {
    phone: "7989867343",
    display: "+91 79898 67343",
    whatsapp: "917989867343",
    label: "Site Visit & Sales",
  },
  {
    phone: "6303607116",
    display: "+91 63036 07116",
    whatsapp: "916303607116",
    label: "Plots & Villas Desk",
  },
];

export const PROJECT_INFO = {
  brand: "Sri Mahendra Estates",
  brandTelugu: "శ్రీ మహేంద్ర ఎస్టేట్స్",
  developer: "Sriven Developers · DMOCE Infrastructure",
  approval: "KAUDA Approved · AP RERA",
  lpNo: "L.P.No. 4/2026/1104",
  fileNo: "1104/0001/LP/KKDRMDL/2025/Mortgage",
  surveyNos: "R.S. Nos. 14-39 (LPM 119, 120, 121), 14-40 (LPM 122), 14-41 (LPM 850)",
  locationShort: "Turangi · NH-216 Highway, Kakinada Rural",
  locationFull:
    "Turangi Village & Gram Panchayath, Kakinada Rural Mandal, Kathipudi via Yanam–Amalapuram NH-216 Highway, Kakinada Dist – 533016",
  totalAcres: 5.49,
  openSpaceAcres: 0.549, // West 0.292 AC + NE 0.257 AC
  utilityAcres: 0.0275,
  roadsAcres: 1.67,
  totalPlots: 80,
  eastRatePerSqYd: 22000,
  westRatePerSqYd: 21000,
  amenities: [
    { en: "30' & 40' CC Concrete Roads", te: "30 & 40 ఫీట్ సి సి రోడ్స్" },
    { en: "CC Stormwater Drainages", te: "సి.సి. డ్రైనేజీస్" },
    { en: "Avenue Plantation & Greenery", te: "అవెన్యూ ప్లాంటేషన్" },
    { en: "Electricity & LED Street Lights", te: "ఎలక్ట్రిసిటీ & LED లైట్స్" },
    { en: "Individual Water Tap to Every Plot", te: "ప్రతి ప్లాట్ కి వాటర్ టాప్ కనెక్షన్" },
    { en: "Two Landscaped Children's Parks", te: "చిల్డ్రన్స్ పార్క్" },
    { en: "Precast Estate Compound Wall", te: "కాంపౌండ్ వాల్" },
    { en: "Serene Paddy-Field Surroundings", te: "ఆహ్లాదకరమైన వాతావరణం" },
    { en: "24 Hours NH-216 Transport Access", te: "24 గంటలు రవాణా సౌకర్యం" },
    { en: "Grand Entrance Arch with Twin Gates", te: "ఎంట్రన్స్ ఆర్చ్ రెండు గేట్లు సదుపాయం" },
  ],
  villaSpecs: [
    "2BHK & 3BHK Villas & Duplex Houses (DMOCE Infrastructure)",
    "Free Rooftop Solar Power System",
    "24/7 Estate CCTV Surveillance & Security Gatehouse",
    "UltraTech Cement · TATA Tiscon Steel · Kajaria Tiles",
    "Hindware Fittings · Asian Paints · Dr. Fixit Waterproofing",
  ],
  highlights: [
    "KAUDA Approved (L.P.No. 4/2026/1104) & AP RERA compliant clear-title layout",
    "Direct frontage on 150'-0\" NH-216 Bypass Highway (proposed 200'-0\" corridor) in Turangi",
    "Immediate house construction ready — 80 East, West & South facing plots (128.95 – 303.57 sq yds)",
    "3–5 mins from Turangi D-Mart, Kusuma Satya Convention & Kakinada Port Road",
  ],
};

export const NEARBY_PLACES: NearbyPlace[] = [
  {
    name: "Sri Satyam Car Care (Opposite across NH-216)",
    category: "Highway & Transit",
    distanceHint: "Directly Opposite · <1 min",
    coords: { lat: 16.936549, lng: 82.21213 },
    mapsQuery: "Sri+Satyam+Car+Care+Main+Branch+Turangi+Kakinada",
  },
  {
    name: "NH-216 Turangi Main Junction",
    category: "Highway & Transit",
    distanceHint: "~1.2 km · 2 min drive",
    coords: { lat: 16.9269, lng: 82.2165 },
    mapsQuery: "Turangi+Junction+NH216+Kakinada",
  },
  {
    name: "Turangi D-Mart",
    category: "Shopping & Landmarks",
    distanceHint: "~1.8 km · 3–4 min drive",
    coords: { lat: 16.933341, lng: 82.223602 },
    mapsQuery: "DMart+Turangi+Kakinada",
  },
  {
    name: "Kusuma Satya Convention (KS City)",
    category: "Shopping & Landmarks",
    distanceHint: "~1.5 km · 3 min drive",
    coords: { lat: 16.925351, lng: 82.215715 },
    mapsQuery: "Kusuma+Satya+KS+Convention+Turangi+Kakinada",
  },
  {
    name: "Collectorate & Zilla Parishad Office",
    category: "Govt & Civic",
    distanceHint: "~10 min drive",
    coords: { lat: 16.9604, lng: 82.2381 },
    mapsQuery: "Collector+Office+Kakinada",
  },
  {
    name: "Sub-Registrar Office & Auto Nagar",
    category: "Govt & Civic",
    distanceHint: "~10 min drive",
    coords: { lat: 16.952, lng: 82.228 },
    mapsQuery: "Sub+Registrar+Office+Kakinada",
  },
  {
    name: "Government General Hospital (GGH Kakinada)",
    category: "Hospitals & Port",
    distanceHint: "~10 min drive",
    coords: { lat: 16.9635, lng: 82.2368 },
    mapsQuery: "Government+General+Hospital+Kakinada",
  },
  {
    name: "Kakinada Port Road (NH-516F) & Anchorage Port",
    category: "Hospitals & Port",
    distanceHint: "~5–12 min drive",
    coords: { lat: 16.93986, lng: 82.249243 },
    mapsQuery: "Kakinada+Anchorage+Port",
  },
  {
    name: "Coringa Wildlife Sanctuary (Korangi)",
    category: "Shopping & Landmarks",
    distanceHint: "~16 km South via NH-216",
    coords: { lat: 16.821249, lng: 82.298297 },
    mapsQuery: "Coringa+Wildlife+Sanctuary+Korangi+Kakinada",
  },
];

export const SITE_MEDIA_ITEMS = [
  {
    id: "satellite",
    title: "2026 Verified Satellite Survey",
    duration: "Live Pin",
    tag: "Satellite Proof",
    description:
      "Verified 5.49-acre trapezoid geometry on Google Satellite along West NH-216 in Turangi (16.93645°N, 82.20995°E) opposite Sri Satyam Car Care.",
  },
  {
    id: "streetview",
    title: "NH-216 Entrance & Gazebo (Street View)",
    duration: "360° View",
    tag: "Nov 2025 Capture",
    description:
      "Ground-level Google Street View showing the 40'-0\" culvert entry off NH-216, thatched visitor gazebo hut, 6 coconut palms, and northeast existing drain.",
  },
];

export function getFacingRatePerSqYd(facing?: PlotFacing): number | null {
  if (!facing) return null;
  const f = facing.toLowerCase();
  if (f.includes("east")) return PROJECT_INFO.eastRatePerSqYd;
  if (f.includes("west")) return PROJECT_INFO.westRatePerSqYd;
  return null;
}

export function formatSqYdRate(facing?: PlotFacing, compact = false): string {
  const rate = getFacingRatePerSqYd(facing);
  if (rate === null) return compact ? "Enquire" : "On Request";
  return compact
    ? `₹${rate.toLocaleString("en-IN")}/yd²`
    : `₹${rate.toLocaleString("en-IN")} / sq yd`;
}
