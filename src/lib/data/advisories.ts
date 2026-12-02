// Official government travel-advice portals by traveler nationality. Entry rules are never stored here:
// the app links to the authoritative source and records when the couple last checked it.
export const ADVISORY_BY_NATIONALITY: Record<string, { name: string; url: string }> = {
  American: { name: "U.S. State Department, travel.state.gov", url: "https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages.html" },
  Canadian: { name: "Government of Canada, travel.gc.ca", url: "https://travel.gc.ca/travelling/advisories" },
  British: { name: "UK FCDO foreign travel advice", url: "https://www.gov.uk/foreign-travel-advice" },
  Australian: { name: "Smartraveller (Australia)", url: "https://www.smartraveller.gov.au/destinations" },
  "New Zealander": { name: "SafeTravel (New Zealand)", url: "https://www.safetravel.govt.nz/destinations" },
  Irish: { name: "Department of Foreign Affairs (Ireland)", url: "https://www.ireland.ie/en/dfa/overseas-travel/advice/" },
  German: { name: "Auswärtiges Amt", url: "https://www.auswaertiges-amt.de/de/ReiseUndSicherheit/reise-und-sicherheitshinweise" },
  French: { name: "France Diplomatie, Conseils aux voyageurs", url: "https://www.diplomatie.gouv.fr/fr/conseils-aux-voyageurs/" },
  Italian: { name: "Viaggiare Sicuri (Farnesina)", url: "https://www.viaggiaresicuri.it/" },
  Spanish: { name: "Ministerio de Asuntos Exteriores, recomendaciones de viaje", url: "https://www.exteriores.gob.es/es/ServiciosAlCiudadano/Paginas/Recomendaciones-de-viaje.aspx" },
  Dutch: { name: "Nederlandwereldwijd reisadvies", url: "https://www.nederlandwereldwijd.nl/reisadvies" },
};

export const GENERAL_SOURCES = [
  { name: "IATA Travel Centre (passport, visa & health rules used by airlines)", url: "https://www.iatatravelcentre.com/" },
  { name: "WHO international travel and health", url: "https://www.who.int/health-topics/travel-and-health" },
  { name: "CDC Travelers' Health destination pages", url: "https://wwwnc.cdc.gov/travel/destinations/list" },
];
