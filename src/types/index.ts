export interface AnalysisResult {
  score: number; // 0-100, higher = more likely AI
  confidence: number; // 0-1, confidence in the score
  issues: Issue[];
  suggestions: Suggestion[];
  metrics: Metrics;
}

export interface Issue {
  type: IssueType;
  severity: 'low' | 'medium' | 'high';
  description: string;
  count: number;
  examples?: string[];
  positions?: Array<{ start: number; end: number }>;
}

export interface Suggestion {
  type: SuggestionType;
  description: string;
  examples: Array<{
    original: string;
    suggested: string;
  }>;
  priority: 'low' | 'medium' | 'high';
}

export interface Metrics {
  wordCount: number;
  sentenceCount: number;
  paragraphCount: number;
  avgSentenceLength: number;
  sentenceLengthVariance: number;
  contractionUsage: number;
  bannedWordCount: number;
  transitionWordUsage: number;
  hedgingLanguageCount: number;
  perplexityEstimate: number;
  burstiness: number;
}

export type IssueType = 
  | 'banned-words'
  | 'no-contractions'
  | 'low-sentence-variance'
  | 'predictable-structure'
  | 'high-perplexity'
  | 'low-burstiness'
  | 'excessive-hedging'
  | 'formal-tone';

export type SuggestionType =
  | 'word-replacement'
  | 'add-contractions'
  | 'vary-sentence-length'
  | 'improve-structure'
  | 'reduce-hedging'
  | 'casual-tone';

export interface AnalyzerConfig {
  bannedWords?: string[];
  contractionWeight?: number;
  sentenceVarianceThreshold?: number;
  hedgingThreshold?: number;
  enableApiChecks?: boolean;
  apiKeys?: {
    gptzero?: string;
    originality?: string;
  };
}

export interface FileAnalysisOptions {
  format?: 'json' | 'text' | 'compact';
  includeMetrics?: boolean;
  includeSuggestions?: boolean;
  outputFile?: string;
}