// Vite uses relative URLs in a versioned release. In the optional, portable
// build the same asset keys point at embedded WebP and WAV data instead.
export function resource(file){
  return globalThis.sunfallBundle?.[file]??(import.meta.env?.BASE_URL||'./')+file;
}
