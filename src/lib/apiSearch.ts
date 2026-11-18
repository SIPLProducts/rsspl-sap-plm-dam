export interface SearchableApi {
  name?: string;
  endpointPath?: string;
  description?: string;
  method?: string;
  system?: string;
}

/** Every typed word must appear in the API's name, address, description, method or system (any order/case). */
export function matchesApiSearch(config: SearchableApi, query: string): boolean {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = [config.name, config.endpointPath, config.description, config.method, config.system]
    .map(v => (v ?? '').toString().toLowerCase())
    .join(' ');
  return words.every(w => hay.includes(w));
}
