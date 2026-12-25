export type LanguageCode =
  | "en-IN" | "hi-IN" | "bn-IN" | "ta-IN" | "te-IN" | "mr-IN" | "gu-IN" | "kn-IN" | "ml-IN" | "pa-IN" | "od-IN";

/** `id` is an exact bulbul:v4-pro speaker, taken from the list the API returns. */
export type Voice = { id: string; name: string; style: string };

export type Language = {
  code: LanguageCode;
  name: string;
  native: string;
  /** Font family used for this script, on the page and in the film. */
  font: string;
  voices: Voice[];
  voiceNote?: string;
};

const v = (id: string, style: string): Voice => ({
  id,
  name: id[0].toUpperCase() + id.slice(1, id.indexOf("_")),
  style,
});

export const LANGUAGES: Language[] = [
  { code: "en-IN", name: "English", native: "English", font: "Tiro Devanagari Hindi", voices: [
    v("shubh_en_narration_gentle", "Gentle narrator"), v("aditi_en_stories", "Storyteller"),
    v("chandrika_en_stories", "Storyteller"), v("ishita_en_stories", "Storyteller"),
    v("shubh_en_audiobook", "Audiobook"), v("aparna_en_companion", "Warm companion"),
    v("girish_en_documentary", "Documentary"), v("neha_en_latenight", "Late night") ] },
  { code: "hi-IN", name: "Hindi", native: "हिन्दी", font: "Tiro Devanagari Hindi", voices: [
    v("roopa_hi_narration", "Narrator"), v("ratan_hi_latenight_warm", "Warm, late night"),
    v("tanya_hi_narration", "Narrator"), v("shilpa_hi_narration", "Narrator"),
    v("shubh_hi_stories_mixed", "Storyteller"), v("suman_hi_companion", "Warm companion"),
    v("simran_hi_narration", "Narrator"), v("mahesh_hi_documentary", "Documentary") ] },
  { code: "bn-IN", name: "Bengali", native: "বাংলা", font: "Tiro Bangla", voices: [
    v("roopa_bn_conversational", "Conversational"), v("arnab_bn_conversation", "Conversational"),
    v("bimal_bn_suspense", "Dramatic") ] },
  { code: "ta-IN", name: "Tamil", native: "தமிழ்", font: "Tiro Tamil", voices: [
    v("vijay_ta_narration", "Narrator"), v("gokul_ta_narration", "Narrator"),
    v("aravind_ta_suspense", "Dramatic") ] },
  { code: "te-IN", name: "Telugu", native: "తెలుగు", font: "Tiro Telugu", voices: [
    v("kavitha_te_narration", "Narrator"), v("tarun_te_narration", "Narrator"),
    v("pooja_te_conversation", "Conversational") ] },
  { code: "mr-IN", name: "Marathi", native: "मराठी", font: "Tiro Devanagari Hindi", voices: [
    v("rupali_mr_stories", "Storyteller"), v("mukul_mr_stories", "Storyteller"),
    v("mrunal_mr_narration", "Narrator"), v("soham_mr_narration", "Narrator"), v("neha_mr_narration", "Narrator") ] },
  { code: "gu-IN", name: "Gujarati", native: "ગુજરાતી", font: "Noto Serif Gujarati", voices: [
    v("pooja_gu_conversational", "Conversational"), v("bhavik_gu_conversation", "Conversational") ] },
  { code: "kn-IN", name: "Kannada", native: "ಕನ್ನಡ", font: "Tiro Kannada", voices: [
    v("chaitra_kn_narration", "Narrator"), v("suchitra_kn_narration", "Narrator"),
    v("chetan_kn_conversation", "Conversational") ] },
  { code: "ml-IN", name: "Malayalam", native: "മലയാളം", font: "Noto Serif Malayalam",
    voiceNote: "Bulbul v4 Pro has no Malayalam-born voices yet. These Tamil and Kannada voices read Malayalam, with their own accent.",
    voices: [ v("vijay_ta_narration", "Tamil accent"), v("gokul_ta_narration", "Tamil accent"), v("chaitra_kn_narration", "Kannada accent") ] },
  { code: "pa-IN", name: "Punjabi", native: "ਪੰਜਾਬੀ", font: "Tiro Gurmukhi", voices: [
    v("harpreet_pa_narration", "Narrator"), v("anand_pa_conversation", "Conversational") ] },
  { code: "od-IN", name: "Odia", native: "ଓଡ଼ିଆ", font: "Noto Serif Oriya",
    voiceNote: "Bulbul v4 Pro has no Odia-born voices yet. These Bengali and Hindi voices read Odia, with their own accent.",
    voices: [ v("roopa_bn_conversational", "Bengali accent"), v("arnab_bn_conversation", "Bengali accent"), v("roopa_hi_narration", "Hindi accent") ] },
];

export const languageOf = (code: string) => LANGUAGES.find((l) => l.code === code);
