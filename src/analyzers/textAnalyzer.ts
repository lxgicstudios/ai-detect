import { AnalysisResult, Issue, Suggestion, Metrics, AnalyzerConfig, IssueType } from '../types';

export class TextAnalyzer {
  private config: AnalyzerConfig;

  // Banned words from copywriting playbook
  private readonly bannedWords = [
    'delve', 'realm', 'leverage', 'robust', 'seamless', 'utilize', 'comprehensive',
    'furthermore', 'moreover', 'additionally', 'subsequently', 'consequently',
    'facilitate', 'optimize', 'streamline', 'enhance', 'implement', 'innovative',
    'cutting-edge', 'state-of-the-art', 'revolutionary', 'groundbreaking'
  ];

  // Common contractions that should be used
  private readonly contractions = [
    { long: "do not", short: "don't" },
    { long: "does not", short: "doesn't" },
    { long: "cannot", short: "can't" },
    { long: "will not", short: "won't" },
    { long: "would not", short: "wouldn't" },
    { long: "should not", short: "shouldn't" },
    { long: "could not", short: "couldn't" },
    { long: "is not", short: "isn't" },
    { long: "are not", short: "aren't" },
    { long: "was not", short: "wasn't" },
    { long: "were not", short: "weren't" },
    { long: "have not", short: "haven't" },
    { long: "has not", short: "hasn't" },
    { long: "had not", short: "hadn't" },
    { long: "it is", short: "it's" },
    { long: "that is", short: "that's" },
    { long: "there is", short: "there's" },
    { long: "here is", short: "here's" },
    { long: "what is", short: "what's" },
    { long: "where is", short: "where's" },
    { long: "you are", short: "you're" },
    { long: "we are", short: "we're" },
    { long: "they are", short: "they're" },
    { long: "I am", short: "I'm" },
    { long: "you will", short: "you'll" },
    { long: "we will", short: "we'll" },
    { long: "they will", short: "they'll" }
  ];

  // Hedging/uncertainty words that AI often uses
  private readonly hedgingWords = [
    'potentially', 'possibly', 'likely', 'probably', 'perhaps', 'maybe',
    'might', 'could', 'would', 'should', 'generally', 'typically',
    'usually', 'often', 'frequently', 'sometimes', 'occasionally',
    'tends to', 'appears to', 'seems to', 'suggests that'
  ];

  constructor(config: AnalyzerConfig = {}) {
    this.config = {
      bannedWords: config.bannedWords || this.bannedWords,
      contractionWeight: config.contractionWeight || 0.2,
      sentenceVarianceThreshold: config.sentenceVarianceThreshold || 3.0,
      hedgingThreshold: config.hedgingThreshold || 0.15,
      enableApiChecks: config.enableApiChecks || false,
      ...config
    };
  }

  async analyze(text: string): Promise<AnalysisResult> {
    const metrics = this.calculateMetrics(text);
    const issues = this.detectIssues(text, metrics);
    const suggestions = this.generateSuggestions(text, issues);
    const score = this.calculateScore(metrics, issues);

    return {
      score,
      confidence: this.calculateConfidence(metrics, issues),
      issues,
      suggestions,
      metrics
    };
  }

  private calculateMetrics(text: string): Metrics {
    const sentences = this.splitIntoSentences(text);
    const words = text.split(/\s+/).filter(word => word.length > 0);
    const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 0);

    const sentenceLengths = sentences.map(s => s.split(/\s+/).length);
    const avgSentenceLength = sentenceLengths.reduce((a, b) => a + b, 0) / sentenceLengths.length;
    const variance = this.calculateVariance(sentenceLengths, avgSentenceLength);

    return {
      wordCount: words.length,
      sentenceCount: sentences.length,
      paragraphCount: paragraphs.length,
      avgSentenceLength,
      sentenceLengthVariance: Math.sqrt(variance),
      contractionUsage: this.countContractions(text),
      bannedWordCount: this.countBannedWords(text),
      transitionWordUsage: this.countTransitionWords(text),
      hedgingLanguageCount: this.countHedgingWords(text),
      perplexityEstimate: this.estimatePerplexity(text),
      burstiness: this.calculateBurstiness(sentenceLengths)
    };
  }

  private detectIssues(text: string, metrics: Metrics): Issue[] {
    const issues: Issue[] = [];

    // Banned words detection
    const bannedWordMatches = this.findBannedWords(text);
    if (bannedWordMatches.length > 0) {
      issues.push({
        type: 'banned-words',
        severity: 'high',
        description: `Contains ${bannedWordMatches.length} banned AI words`,
        count: bannedWordMatches.length,
        examples: Array.from(new Set(bannedWordMatches)).slice(0, 5)
      });
    }

    // Contraction usage
    const missedContractions = this.findMissedContractions(text);
    if (missedContractions.length > 0) {
      issues.push({
        type: 'no-contractions',
        severity: 'medium',
        description: `Missing contractions (${missedContractions.length} instances)`,
        count: missedContractions.length,
        examples: missedContractions.slice(0, 5).map(m => m.long)
      });
    }

    // Sentence variance
    if (metrics.sentenceLengthVariance < this.config.sentenceVarianceThreshold!) {
      issues.push({
        type: 'low-sentence-variance',
        severity: 'medium',
        description: `Low sentence length variation (std dev: ${metrics.sentenceLengthVariance.toFixed(1)})`,
        count: 1
      });
    }

    // Excessive hedging
    const hedgingRatio = metrics.hedgingLanguageCount / metrics.wordCount;
    if (hedgingRatio > this.config.hedgingThreshold!) {
      issues.push({
        type: 'excessive-hedging',
        severity: 'medium',
        description: `Too much hedging language (${(hedgingRatio * 100).toFixed(1)}%)`,
        count: metrics.hedgingLanguageCount
      });
    }

    // Low burstiness (AI tends to be more uniform)
    if (metrics.burstiness < 0.3) {
      issues.push({
        type: 'low-burstiness',
        severity: 'low',
        description: `Predictable sentence pattern (burstiness: ${metrics.burstiness.toFixed(2)})`,
        count: 1
      });
    }

    return issues;
  }

  private generateSuggestions(text: string, issues: Issue[]): Suggestion[] {
    const suggestions: Suggestion[] = [];

    for (const issue of issues) {
      switch (issue.type) {
        case 'banned-words':
          suggestions.push({
            type: 'word-replacement',
            description: 'Replace banned AI words with simpler alternatives',
            priority: 'high',
            examples: this.getBannedWordReplacements(text)
          });
          break;

        case 'no-contractions':
          suggestions.push({
            type: 'add-contractions',
            description: 'Use contractions to sound more natural',
            priority: 'medium',
            examples: this.getContractionSuggestions(text)
          });
          break;

        case 'low-sentence-variance':
          suggestions.push({
            type: 'vary-sentence-length',
            description: 'Add short punchy sentences and longer flowing ones',
            priority: 'medium',
            examples: [
              { original: 'This is a sentence. This is another sentence.', 
                suggested: 'This is a sentence. Short one. Now here\'s a longer, more flowing sentence with multiple clauses.' }
            ]
          });
          break;

        case 'excessive-hedging':
          suggestions.push({
            type: 'reduce-hedging',
            description: 'Be more direct and confident in your statements',
            priority: 'medium',
            examples: this.getHedgingReductions(text)
          });
          break;
      }
    }

    return suggestions;
  }

  private calculateScore(metrics: Metrics, issues: Issue[]): number {
    let score = 0;

    // Base score from metrics
    score += Math.min(metrics.bannedWordCount * 15, 40); // Max 40 points for banned words
    score += Math.min((1 - metrics.contractionUsage) * 20, 20); // Max 20 for no contractions
    score += Math.max(0, (4 - metrics.sentenceLengthVariance) * 5); // Max 20 for low variance
    score += Math.min(metrics.hedgingLanguageCount / metrics.wordCount * 100, 15); // Max 15 for hedging
    score += Math.max(0, (0.5 - metrics.burstiness) * 20); // Max 10 for low burstiness

    // Issue-based scoring
    for (const issue of issues) {
      switch (issue.severity) {
        case 'high': score += 8; break;
        case 'medium': score += 4; break;
        case 'low': score += 2; break;
      }
    }

    return Math.min(Math.round(score), 100);
  }

  private calculateConfidence(metrics: Metrics, issues: Issue[]): number {
    // Higher confidence with more text and more diverse signals
    const textLengthFactor = Math.min(metrics.wordCount / 500, 1);
    const signalDiversity = Math.min(issues.length / 5, 1);
    
    return Math.round((textLengthFactor * 0.6 + signalDiversity * 0.4) * 100) / 100;
  }

  // Utility methods
  private splitIntoSentences(text: string): string[] {
    return text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  }

  private calculateVariance(values: number[], mean: number): number {
    const squaredDiffs = values.map(value => Math.pow(value - mean, 2));
    return squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
  }

  private countContractions(text: string): number {
    const contractionPattern = /\b\w+[''](?:t|re|ve|ll|d|s|m)\b/gi;
    const matches = text.match(contractionPattern) || [];
    return matches.length / this.splitIntoSentences(text).length;
  }

  private countBannedWords(text: string): number {
    const lowerText = text.toLowerCase();
    return this.config.bannedWords!.filter(word => 
      lowerText.includes(word.toLowerCase())
    ).length;
  }

  private countTransitionWords(text: string): number {
    const transitions = ['however', 'therefore', 'furthermore', 'moreover', 'additionally'];
    const lowerText = text.toLowerCase();
    return transitions.filter(word => lowerText.includes(word)).length;
  }

  private countHedgingWords(text: string): number {
    const lowerText = text.toLowerCase();
    return this.hedgingWords.filter(word => 
      new RegExp('\\b' + word.replace(' ', '\\s+') + '\\b', 'i').test(lowerText)
    ).length;
  }

  private estimatePerplexity(text: string): number {
    // Simple perplexity estimation based on word predictability
    const words = text.toLowerCase().split(/\s+/);
    let surprisingWords = 0;
    
    // Count "unusual" word combinations or rare words
    for (let i = 1; i < words.length; i++) {
      const bigram = `${words[i-1]} ${words[i]}`;
      // Simple heuristic: longer words or uncommon combinations increase perplexity
      if (words[i].length > 8 || this.isUncommonBigram(bigram)) {
        surprisingWords++;
      }
    }
    
    return surprisingWords / words.length;
  }

  private calculateBurstiness(sentenceLengths: number[]): number {
    if (sentenceLengths.length < 2) return 0;
    
    const mean = sentenceLengths.reduce((a, b) => a + b, 0) / sentenceLengths.length;
    const variance = this.calculateVariance(sentenceLengths, mean);
    
    // Burstiness formula: (σ² - μ) / (σ² + μ)
    return (variance - mean) / (variance + mean);
  }

  private isUncommonBigram(bigram: string): boolean {
    // Very simple heuristic for uncommon bigrams
    const common = ['the the', 'of the', 'in the', 'to the', 'and the', 'a the'];
    return !common.includes(bigram);
  }

  private findBannedWords(text: string): string[] {
    const lowerText = text.toLowerCase();
    return this.config.bannedWords!.filter(word => 
      new RegExp('\\b' + word + '\\b', 'i').test(text)
    );
  }

  private findMissedContractions(text: string): Array<{long: string, short: string}> {
    const missed = [];
    for (const contraction of this.contractions) {
      if (new RegExp('\\b' + contraction.long + '\\b', 'i').test(text)) {
        missed.push(contraction);
      }
    }
    return missed;
  }

  private getBannedWordReplacements(text: string): Array<{original: string, suggested: string}> {
    const replacements = [
      { original: 'utilize', suggested: 'use' },
      { original: 'comprehensive', suggested: 'complete' },
      { original: 'facilitate', suggested: 'help' },
      { original: 'leverage', suggested: 'use' },
      { original: 'robust', suggested: 'strong' },
      { original: 'seamless', suggested: 'smooth' },
      { original: 'delve', suggested: 'explore' },
      { original: 'realm', suggested: 'world' }
    ];

    return replacements.filter(r => 
      new RegExp('\\b' + r.original + '\\b', 'i').test(text)
    );
  }

  private getContractionSuggestions(text: string): Array<{original: string, suggested: string}> {
    return this.findMissedContractions(text).map(c => ({
      original: c.long,
      suggested: c.short
    })).slice(0, 5);
  }

  private getHedgingReductions(text: string): Array<{original: string, suggested: string}> {
    const reductions = [
      { original: 'This might be', suggested: 'This is' },
      { original: 'It could potentially', suggested: 'It will' },
      { original: 'Perhaps we should', suggested: 'We should' },
      { original: 'It seems like', suggested: 'It is' },
      { original: 'This appears to be', suggested: 'This is' }
    ];

    return reductions.filter(r => 
      text.toLowerCase().includes(r.original.toLowerCase())
    ).slice(0, 3);
  }
}