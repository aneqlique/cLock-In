import type { LocationGeocodedAddress } from 'expo-location';

type Address = Partial<Pick<LocationGeocodedAddress, 'name' | 'street' | 'district' | 'city' | 'region' | 'country'>>;

/** Names to offer for where you are. Leaves out street addresses, so nobody shares their home by accident. */
export function placeNames({ name, street, district, city, region, country }: Address): string[] {
  const isAddress = !name || /\d/.test(name) || (!!street && (name.includes(street) || street.includes(name)));
  const names = [!isAddress && name, district && city ? `${district}, ${city}` : district, city, city && country ? `${city}, ${country}` : (region ?? country)];
  return [...new Set(names.filter((n): n is string => !!n))].map((n) => n.slice(0, 80));
}
