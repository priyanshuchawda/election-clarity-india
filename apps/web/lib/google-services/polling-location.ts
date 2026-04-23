export function buildGoogleMapsSearchUrl(locationName: string, locationAddress: string) {
  const query = [locationName.trim(), locationAddress.trim()].filter(Boolean).join(", ");

  if (!query) {
    return null;
  }

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
