import type { LanguageCode } from "./languages";
import type { StyleId } from "./styles";

export const SCENES = [
  "home", "kitchen", "tree", "rain", "road", "train", "sea", "night", "festival", "field", "school", "market", "letter",
] as const;
export type SceneName = (typeof SCENES)[number];

/** Stories made before styles were added have none. */
export type Story = { language: LanguageCode; style?: StyleId; title: string; body: string };

export type Caption = { text: string; start: number; end: number };
export type SceneCue = { scene: SceneName; start: number; end: number };

/** Everything the film needs to stay in step with the narration. Times are in seconds. */
export type Timeline = { duration: number; captions: Caption[]; scenes: SceneCue[] };

export type Narration = Timeline & {
  /** Base64 MP3. */
  audio: string;
  speaker: string;
  emotions: string[];
};

export const LIMITS = { memoryMin: 15, memoryMax: 6000, storyMax: 2600, titleMax: 120, recordSeconds: 300 };
