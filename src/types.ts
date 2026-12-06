export type Lang = 'uz' | 'ru';

export type ModuleId = 'home' | 'catalog' | 'normalization' | 'enterprise' | 'simulator' | 'telegram';

export type Severity = 'critical' | 'high' | 'medium';

export type PpeType =
  | 'helmet'
  | 'respirator'
  | 'earmuffs'
  | 'dielectric_gloves'
  | 'goggles'
  | 'harness'
  | 'chemical_suit'
  | 'boots';

export interface BilingualText {
  uz: string;
  ru: string;
}

export interface Hazard {
  id: string;
  name: BilingualText;
  severity: Severity;
  description: BilingualText;
  controlMeasure: BilingualText;
}

export interface EmergencyOption {
  id: string;
  text: BilingualText;
  isCorrect: boolean;
  scoreDelta: number;
  feedback: BilingualText;
}

export interface EmergencyCase {
  id: string;
  title: BilingualText;
  scenario: BilingualText;
  timeLimitSec: number;
  hazardCategory: BilingualText;
  referenceStandard: string;
  options: EmergencyOption[];
  expectedKeywords: string[];
  modelAnswer: BilingualText;
}

export interface Equipment {
  id: string;
  modelCode: string;
  oked: string;
  name: BilingualText;
  shortDesc: BilingualText;
  imageUrl: string;
  blueprintType: 'crusher' | 'conveyor' | 'mill' | 'flotation' | 'pump' | 'crane' | 'generic';
  aliases: string[];
  processes: BilingualText[];
  maxSeverity: Severity;
  lotoRequired: boolean;
  lotoCode: string;
  permitType: BilingualText;
  ppe: PpeType[];
  hazards: Hazard[];
  standards: string[];
  sourceCitation: BilingualText;
  powerRating: string;
  emergencyCase: EmergencyCase;
  isCustom?: boolean;
}

export type MatchMethod = 'alias' | 'embedding' | 'fuzzy' | 'candidate';

export type NormStatus = 'auto_linked' | 'needs_review' | 'approved' | 'rejected' | 'new_candidate';

export interface NormalizationRow {
  id: string;
  rowIndex: number;
  rawName: string;
  workshopHint: string;
  inventoryNo: string;
  matchedEquipmentId: string | null;
  matchedName: BilingualText;
  confidence: number; // 0-100
  method: MatchMethod;
  status: NormStatus;
  explanation: BilingualText;
}

export interface Workshop {
  id: string;
  code: string;
  name: BilingualText;
  declaredProcesses: BilingualText[];
  workerCount: number;
}

export type MatchDecision = 'confirmed' | 'pending' | 'rejected';

export interface WorkshopMatch {
  id: string;
  workshopId: string;
  equipmentId: string;
  processScore: number; // 0-100
  industryScore: number; // 0-100
  textScore: number; // 0-100
  totalScore: number; // 0.5*p + 0.3*i + 0.2*t
  reasoning: BilingualText;
  decision: MatchDecision;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface Worker {
  id: string;
  name: string;
  nameRu?: string;
  role: BilingualText;
  workshopId: string;
  employeeCode: string;
  experienceYears: number;
  safetyScore: number; // 0-100
  completedCases: number;
  avatarTheme: {
    bg: string;
    helmet: string;
    vest: string;
    skin: string;
    initials: string;
  };
  /** Score (0-100) per equipmentId representing hazard readiness */
  knowledgeMap: Record<string, number>;
}

export interface ChatMessage {
  id: string;
  sender: 'worker' | 'instructor';
  text: string;
  verdict?: 'safe' | 'partial' | 'unsafe';
  citations?: string[];
  scoreDelta?: number;
  timestamp: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  module: ModuleId;
  action: BilingualText;
  detail: string;
  actor: string;
  tone: 'emerald' | 'amber' | 'rose' | 'slate';
}
