
import { TCM_DB } from '../constants';
import { tcmPoints } from '../data/tcmPoints';
import { masterTungPoints } from '../data/masterTungPoints';
import { Point, AcupunctureSystem } from '../types/acupuncture';
import { Syndrome } from '../types';

export interface RecommendedPoint extends Point {
  rationale: string;
  meridian?: string;
  isMasterPoint?: boolean;
}

export interface RecommendationResult {
  syndrome: Syndrome;
  points: RecommendedPoint[];
  summary: string;
}

/**
 * Normalizes point codes to match across different datasets
 * e.g., "LR-3" -> "LR3", "HE-5" -> "HT5", "Ren-14" -> "CV14"
 */
const normalizePointCode = (code: string): string => {
  return code
    .toUpperCase()
    .replace('-', '')
    .replace('HE', 'HT')
    .replace('LIV', 'LR')
    .replace('LIV-', 'LR')
    .replace('REN', 'CV')
    .replace('DU', 'GV')
    .replace('P', 'PC')
    .replace('LI-', 'LI')
    .replace('LU-', 'LU')
    .replace('ST-', 'ST')
    .replace('SP-', 'SP')
    .replace('HT-', 'HT')
    .replace('SI-', 'SI')
    .replace('BL-', 'BL')
    .replace('KI-', 'KI')
    .replace('PC-', 'PC')
    .replace('TB-', 'TB')
    .replace('GB-', 'GB')
    .replace('LR-', 'LR')
    .replace('CV-', 'CV')
    .replace('GV-', 'GV');
};

const getMeridianName = (code: string): string => {
  const prefix = code.substring(0, 2).toUpperCase();
  const map: Record<string, string> = {
    'LU': 'Lung',
    'LI': 'Large Intestine',
    'ST': 'Stomach',
    'SP': 'Spleen',
    'HT': 'Heart',
    'SI': 'Small Intestine',
    'BL': 'Bladder',
    'KI': 'Kidney',
    'PC': 'Pericardium',
    'TB': 'Triple Burner (Sanjiao)',
    'GB': 'Gallbladder',
    'LR': 'Liver',
    'CV': 'Conception Vessel (Ren Mai)',
    'GV': 'Governing Vessel (Du Mai)'
  };
  return map[prefix] || 'Extra/Special';
};

export const getAcupunctureRecommendation = (syndromeId: string): RecommendationResult | null => {
  const syndrome = TCM_DB.syndromes.FILLED_FROM_PDF.find(s => s.id === syndromeId) ||
                   TCM_DB.syndromes.TODO_FROM_PDF.find(s => s.id === syndromeId);

  if (!syndrome) return null;

  const recommendedPoints: RecommendedPoint[] = [];

  syndrome.acupuncture_points.forEach(pointCode => {
    const normCode = normalizePointCode(pointCode);
    
    // Find in TCM points
    const tcmPoint = tcmPoints.find(p => normalizePointCode(p.name.split(' ')[0]) === normCode);
    
    if (tcmPoint) {
      const meridian = getMeridianName(normCode);
      const rationale = generateRationale(tcmPoint, syndrome);
      recommendedPoints.push({
        ...tcmPoint,
        meridian,
        rationale
      });
    } else {
      // maybe check Tung points if code is numeric
      const tungPoint = masterTungPoints.find(p => p.name.includes(pointCode));
      if (tungPoint) {
         recommendedPoints.push({
           ...tungPoint,
           rationale: `Master Tung point selected for its ${tungPoint.reactionArea} reaction area properties. ${tungPoint.indication}`
         });
      }
    }
  });

  return {
    syndrome,
    points: recommendedPoints,
    summary: `Based on the diagnosis of ${syndrome.name_en}, the treatment principle is to ${syndrome.treatment_principle.join(', ')}. This point prescription targets the ${syndrome.primary_organs.join(' and ')} organs through their respective meridians and therapeutic relationships.`
  };
};

const generateRationale = (point: Point, syndrome: Syndrome): string => {
  const meridian = getMeridianName(normalizePointCode(point.name.split(' ')[0]));
  let rationale = `${point.name} is a point on the ${meridian} Meridian. `;
  
  // Specific Wu Xing link
  if (point.element === syndrome.wuxing_element) {
    rationale += `As a ${point.element} element point, it directly harmonizes the element associated with this syndrome. `;
  }

  // Action based on indication
  rationale += `It is indicated for ${point.indication.toLowerCase()}, which supports the goal of ${syndrome.treatment_principle[0].toLowerCase()}.`;

  return rationale;
};
