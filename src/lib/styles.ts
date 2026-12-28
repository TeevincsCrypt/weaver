export const STYLES = [
  { id: "heartwarming", name: "Heartwarming", what: "Warm and affectionate. For family and people you love." },
  { id: "cinematic", name: "Cinematic", what: "Vivid, moment by moment. For journeys and big days." },
  { id: "nostalgic", name: "Nostalgic", what: "Quiet and reflective. For old friends, places and school days." },
  { id: "playful", name: "Playful", what: "Light and lively. For funny moments and everyday mix-ups." },
] as const;
export type StyleId = (typeof STYLES)[number]["id"];
export const styleOf = (id: unknown) => STYLES.find((s) => s.id === id);
