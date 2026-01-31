import { AnalysisResult, AnalyzerConfig } from '../types';

export class ApiAnalyzer {
  private config: AnalyzerConfig;

  constructor(config: AnalyzerConfig) {
    this.config = config;
  }

  async analyzeWithGPTZero(text: string): Promise<Partial<AnalysisResult> | null> {
    if (!this.config.apiKeys?.gptzero) {
      console.warn('GPTZero API key not configured. Skipping GPTZero analysis.');
      return null;
    }

    try {
      const response = await fetch('https://api.gptzero.me/v2/predict/text', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': this.config.apiKeys.gptzero
        },
        body: JSON.stringify({
          document: text
        })
      });

      if (!response.ok) {
        throw new Error(`GPTZero API error: ${response.status}`);
      }

      const result = await response.json() as any;

      return {
        score: Math.round(result.documents[0].average_generated_prob * 100),
        confidence: result.documents[0].confidence,
        metrics: {
          perplexityEstimate: result.documents[0].perplexity || 0,
          burstiness: result.documents[0].burstiness || 0,
          wordCount: 0,
          sentenceCount: 0,
          paragraphCount: 0,
          avgSentenceLength: 0,
          sentenceLengthVariance: 0,
          contractionUsage: 0,
          bannedWordCount: 0,
          transitionWordUsage: 0,
          hedgingLanguageCount: 0
        }
      };
    } catch (error) {
      console.error('GPTZero analysis failed:', error);
      return null;
    }
  }

  async analyzeWithOriginality(text: string): Promise<Partial<AnalysisResult> | null> {
    if (!this.config.apiKeys?.originality) {
      console.warn('Originality.ai API key not configured. Skipping Originality analysis.');
      return null;
    }

    try {
      const response = await fetch('https://api.originality.ai/api/v1/scan/ai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-OAI-API-KEY': this.config.apiKeys.originality
        },
        body: JSON.stringify({
          content: text,
          title: 'AI Detection Scan'
        })
      });

      if (!response.ok) {
        throw new Error(`Originality.ai API error: ${response.status}`);
      }

      const result = await response.json() as any;

      return {
        score: Math.round(result.score.ai * 100),
        confidence: result.score.confidence || 0.8
      };
    } catch (error) {
      console.error('Originality.ai analysis failed:', error);
      return null;
    }
  }

  // Combine multiple API results with local analysis
  combineResults(localResult: AnalysisResult, ...apiResults: Array<Partial<AnalysisResult> | null>): AnalysisResult {
    const validApiResults = apiResults.filter(result => result !== null) as Partial<AnalysisResult>[];
    
    if (validApiResults.length === 0) {
      return localResult;
    }

    // Weight the scores: 40% local, 60% API average
    const apiScoreSum = validApiResults.reduce((sum, result) => sum + (result.score || 0), 0);
    const avgApiScore = apiScoreSum / validApiResults.length;
    
    const combinedScore = Math.round(localResult.score * 0.4 + avgApiScore * 0.6);

    // Average confidence from all sources
    const allConfidences = [localResult.confidence, ...validApiResults.map(r => r.confidence || 0.5)];
    const avgConfidence = allConfidences.reduce((sum, conf) => sum + conf, 0) / allConfidences.length;

    return {
      ...localResult,
      score: combinedScore,
      confidence: Math.round(avgConfidence * 100) / 100
    };
  }
}