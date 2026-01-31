
export enum VoiceOrigin {
  HUMAN = 'HUMAN',
  AI = 'AI_GENERATED',
  UNCERTAIN = 'UNCERTAIN'
}

export enum ThreatLevel {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

export interface VoiceDNAProfile {
  pitchVariance: number;
  breathingPattern: number;
  rhythmRegularity: number;
  emotionalDepth: number;
  noiseProfile: number;
}

export interface AnalysisResult {
  origin: VoiceOrigin;
  confidence: number;
  threatLevel: ThreatLevel;
  explanation: string;
  forensicIndicators: string[];
  dnaProfile: VoiceDNAProfile;
  timestamp: number;
  fileName?: string;
}

export interface HistoryItem extends AnalysisResult {
  id: string;
}
