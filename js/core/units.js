/* Unit helpers. Everything is stored metric (kg, cm, ml); these format for the user's choice. */
import { store } from './store.js';
import { round } from './dom.js';

export const LB = 2.20462;
export const IN = 0.393701;
export const imperial = () => store.state.profile.units === 'imperial';
/** True when weights show in pounds. Body weight and loads can use their own unit: kg next to feet and ounces is common. */
export const weightLb = (p = store.state.profile) => (p.weightUnit === 'kg' || p.weightUnit === 'lb' ? p.weightUnit === 'lb' : p.units === 'imperial');

/** 82.4 -> "181.7 lb" or "82.4 kg" */
export const kgText = (kg, dp = 1) => (kg == null ? '–' : weightLb() ? `${round(kg * LB, dp)} lb` : `${round(kg, dp)} kg`);
export const kgUnit = () => (weightLb() ? 'lb' : 'kg');
export const kgShow = (kg, dp = 1) => round(weightLb() ? kg * LB : kg, dp);
export const kgRead = (v) => (weightLb() ? v / LB : v);

/** 94 -> "37 in" or "94 cm" */
export const cmText = (cm, dp = 1) => (cm == null ? '–' : imperial() ? `${round(cm * IN, dp)} in` : `${round(cm, dp)} cm`);
export const cmUnit = () => (imperial() ? 'in' : 'cm');
export const cmShow = (cm, dp = 1) => round(imperial() ? cm * IN : cm, dp);
export const cmRead = (v) => (imperial() ? v / IN : v);

/** 183 -> "6 ft 0 in" or "183 cm" */
export function heightText(cm) {
  if (!cm) return '–';
  if (!imperial()) return `${Math.round(cm)} cm`;
  const inches = Math.round(cm * IN);
  return `${Math.floor(inches / 12)} ft ${inches % 12} in`;
}

/** Program texts name both units ("45 cm / 18 in", "16 kg / 35 lb"): keep only the one the user chose. */
export const oneUnit = (t, p = store.state.profile) =>
  String(t ?? '').replace(/([\d.-]+ (kg|cm|m)) \/ ([\d.-]+ (?:lb|in|ft))\b/g, (_, si, u, us) => ((u === 'kg' ? weightLb(p) : p.units === 'imperial') ? us : si));

/** Backpack load from the program data: { kg, lb, each_hand } */
export const loadText = (l) => (l ? `${weightLb() ? l.lb + ' lb' : l.kg + ' kg'}${l.each_hand || l.eachHand ? ' each hand' : ''}` : '');
