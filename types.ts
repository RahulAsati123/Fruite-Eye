export interface QualityResult {
  predicted_class: string;
  confidence_score: number;
  freshness_percentage: number;
  features_detected: string[];
  processing_time_ms?: number;
}

export interface SortingResult {
  anomaly_detected: boolean;
  misplaced_items: { label: string; count: number; confidence: number }[];
  processing_time_ms?: number;
}

export enum AppMode {
  QUALITY = 'QUALITY',
  SORTING = 'SORTING',
}

export interface CameraHandle {
  capture: () => string | null;
  getFrame: () => string | null;
  triggerUpload: () => void;
}