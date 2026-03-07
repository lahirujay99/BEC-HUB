export type AIProgressStage =
    | 'INITIALIZING'
    | 'ANALYZING_DOCUMENT'
    | 'EXTRACTING_DATA'
    | 'VALIDATING_SCHEMA'
    | 'COMPLETED'
    | 'FAILED';

export interface AIProgressEvent {
    stage: AIProgressStage;
    message: string;
    progressPercent: number;
}

export const AI_PROGRESS_STAGES: Record<AIProgressStage, AIProgressEvent> = {
    INITIALIZING: { stage: 'INITIALIZING', message: 'Initializing AI model and preparing document...', progressPercent: 10 },
    ANALYZING_DOCUMENT: { stage: 'ANALYZING_DOCUMENT', message: 'Analyzing document structure and tables...', progressPercent: 30 },
    EXTRACTING_DATA: { stage: 'EXTRACTING_DATA', message: 'Extracting line items and quantities...', progressPercent: 70 },
    VALIDATING_SCHEMA: { stage: 'VALIDATING_SCHEMA', message: 'Validating extracted data format...', progressPercent: 90 },
    COMPLETED: { stage: 'COMPLETED', message: 'Extraction completed successfully.', progressPercent: 100 },
    FAILED: { stage: 'FAILED', message: 'Extraction failed. Please try again.', progressPercent: 0 },
};
