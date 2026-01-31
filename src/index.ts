// Main exports for programmatic use
export { AIDetectionAnalyzer } from './analyzer';
export { TextAnalyzer } from './analyzers/textAnalyzer';
export { ApiAnalyzer } from './analyzers/apiAnalyzer';
export { FileProcessor } from './utils/fileProcessor';
export { Formatter } from './utils/formatter';

// Type exports
export type {
  AnalysisResult,
  Issue,
  Suggestion,
  Metrics,
  AnalyzerConfig,
  FileAnalysisOptions,
  IssueType,
  SuggestionType
} from './types';

// Version
export const version = '1.0.0';