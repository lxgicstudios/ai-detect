import { TextAnalyzer } from './analyzers/textAnalyzer';
import { ApiAnalyzer } from './analyzers/apiAnalyzer';
import { FileProcessor } from './utils/fileProcessor';
import { AnalysisResult, AnalyzerConfig } from './types';

export class AIDetectionAnalyzer {
  private textAnalyzer: TextAnalyzer;
  private apiAnalyzer?: ApiAnalyzer;

  constructor(config: AnalyzerConfig = {}) {
    this.textAnalyzer = new TextAnalyzer(config);
    
    if (config.enableApiChecks && (config.apiKeys?.gptzero || config.apiKeys?.originality)) {
      this.apiAnalyzer = new ApiAnalyzer(config);
    }
  }

  async analyzeText(text: string): Promise<AnalysisResult> {
    if (!text || text.trim().length < 10) {
      throw new Error('Text must be at least 10 characters long');
    }

    // Always run local analysis
    const localResult = await this.textAnalyzer.analyze(text);

    // If API analyzer is available, combine results
    if (this.apiAnalyzer) {
      const [gptzeroResult, originalityResult] = await Promise.allSettled([
        this.apiAnalyzer.analyzeWithGPTZero(text),
        this.apiAnalyzer.analyzeWithOriginality(text)
      ]);

      const apiResults = [
        gptzeroResult.status === 'fulfilled' ? gptzeroResult.value : null,
        originalityResult.status === 'fulfilled' ? originalityResult.value : null
      ];

      return this.apiAnalyzer.combineResults(localResult, ...apiResults);
    }

    return localResult;
  }

  async analyzeFile(filePath: string): Promise<AnalysisResult> {
    try {
      const text = await FileProcessor.extractText(filePath);
      return this.analyzeText(text);
    } catch (error) {
      throw new Error(`Failed to analyze file "${filePath}": ${(error as Error).message}`);
    }
  }

  async generateFixes(text: string): Promise<string> {
    const result = await this.analyzeText(text);
    let fixedText = text;

    // Apply automatic fixes based on suggestions
    for (const suggestion of result.suggestions) {
      switch (suggestion.type) {
        case 'word-replacement':
          for (const example of suggestion.examples) {
            const regex = new RegExp(`\\b${example.original}\\b`, 'gi');
            fixedText = fixedText.replace(regex, example.suggested);
          }
          break;

        case 'add-contractions':
          for (const example of suggestion.examples) {
            const regex = new RegExp(`\\b${example.original}\\b`, 'gi');
            fixedText = fixedText.replace(regex, example.suggested);
          }
          break;

        case 'reduce-hedging':
          for (const example of suggestion.examples) {
            fixedText = fixedText.replace(
              new RegExp(example.original, 'gi'),
              example.suggested
            );
          }
          break;
      }
    }

    return fixedText;
  }

  static loadConfig(): AnalyzerConfig {
    const config: AnalyzerConfig = {
      enableApiChecks: false
    };

    // Load from environment variables
    if (process.env.GPTZERO_API_KEY) {
      config.enableApiChecks = true;
      config.apiKeys = config.apiKeys || {};
      config.apiKeys.gptzero = process.env.GPTZERO_API_KEY;
    }

    if (process.env.ORIGINALITY_API_KEY) {
      config.enableApiChecks = true;
      config.apiKeys = config.apiKeys || {};
      config.apiKeys.originality = process.env.ORIGINALITY_API_KEY;
    }

    return config;
  }

  getSupportedFileTypes(): string[] {
    return FileProcessor.getSupportedExtensions();
  }

  isFileSupported(filePath: string): boolean {
    return FileProcessor.isTextFile(filePath);
  }
}