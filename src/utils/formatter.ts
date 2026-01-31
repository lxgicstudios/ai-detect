import { AnalysisResult, FileAnalysisOptions } from '../types';
import chalk from 'chalk';

export class Formatter {
  static formatResult(result: AnalysisResult, options: FileAnalysisOptions = {}): string {
    switch (options.format) {
      case 'json':
        return this.formatJson(result, options);
      case 'compact':
        return this.formatCompact(result);
      default:
        return this.formatText(result, options);
    }
  }

  private static formatText(result: AnalysisResult, options: FileAnalysisOptions): string {
    let output = '';
    
    // Header with score
    const scoreColor = result.score >= 70 ? 'red' : result.score >= 40 ? 'yellow' : 'green';
    output += chalk.bold(`AI Detection Score: ${chalk[scoreColor](`${result.score}%`)} likely AI\n`);
    output += chalk.gray(`Confidence: ${(result.confidence * 100).toFixed(1)}%\n\n`);

    // Issues
    if (result.issues.length > 0) {
      output += chalk.bold.red('Issues Found:\n');
      for (const issue of result.issues) {
        const severity = issue.severity === 'high' ? '🔴' : 
                        issue.severity === 'medium' ? '🟡' : '🟢';
        output += `  ${severity} ${issue.description}\n`;
        
        if (issue.examples && issue.examples.length > 0) {
          output += chalk.gray(`     Examples: ${issue.examples.join(', ')}\n`);
        }
      }
      output += '\n';
    }

    // Suggestions
    if (options.includeSuggestions !== false && result.suggestions.length > 0) {
      output += chalk.bold.blue('Suggestions:\n');
      for (const suggestion of result.suggestions) {
        const priority = suggestion.priority === 'high' ? '🔥' : 
                        suggestion.priority === 'medium' ? '⚡' : '💡';
        output += `  ${priority} ${suggestion.description}\n`;
        
        if (suggestion.examples && suggestion.examples.length > 0) {
          for (const example of suggestion.examples.slice(0, 3)) {
            output += chalk.gray(`     "${example.original}" → "${example.suggested}"\n`);
          }
        }
        output += '\n';
      }
    }

    // Metrics
    if (options.includeMetrics) {
      output += chalk.bold.gray('Metrics:\n');
      const { metrics } = result;
      output += `  Words: ${metrics.wordCount}, Sentences: ${metrics.sentenceCount}, Paragraphs: ${metrics.paragraphCount}\n`;
      output += `  Avg sentence length: ${metrics.avgSentenceLength.toFixed(1)} words\n`;
      output += `  Sentence variance: ${metrics.sentenceLengthVariance.toFixed(1)}\n`;
      output += `  Contraction usage: ${(metrics.contractionUsage * 100).toFixed(1)}%\n`;
      output += `  Banned words: ${metrics.bannedWordCount}\n`;
      output += `  Hedging words: ${metrics.hedgingLanguageCount}\n`;
      output += `  Burstiness: ${metrics.burstiness.toFixed(2)}\n`;
      output += `  Perplexity estimate: ${metrics.perplexityEstimate.toFixed(2)}\n`;
    }

    return output;
  }

  private static formatJson(result: AnalysisResult, options: FileAnalysisOptions): string {
    const output: any = {
      score: result.score,
      confidence: result.confidence,
      issues: result.issues
    };

    if (options.includeSuggestions !== false) {
      output.suggestions = result.suggestions;
    }

    if (options.includeMetrics) {
      output.metrics = result.metrics;
    }

    return JSON.stringify(output, null, 2);
  }

  private static formatCompact(result: AnalysisResult): string {
    return `${result.score}% (confidence: ${(result.confidence * 100).toFixed(1)}%)`;
  }

  static formatScoreOnly(result: AnalysisResult): string {
    return result.score.toString();
  }

  static formatProgress(current: number, total: number, filename?: string): string {
    const percentage = Math.round((current / total) * 100);
    const progressBar = '█'.repeat(Math.floor(percentage / 5)) + 
                       '░'.repeat(20 - Math.floor(percentage / 5));
    
    let output = `[${progressBar}] ${percentage}% (${current}/${total})`;
    if (filename) {
      output += ` ${chalk.gray(filename)}`;
    }
    
    return output;
  }

  static formatWatchEvent(event: string, path: string, score?: number): string {
    const timestamp = new Date().toLocaleTimeString();
    let output = chalk.gray(`[${timestamp}] `) + `${event}: ${path}`;
    
    if (score !== undefined) {
      const scoreColor = score >= 70 ? 'red' : score >= 40 ? 'yellow' : 'green';
      output += ` - ${chalk[scoreColor](`${score}%`)}`;
    }
    
    return output;
  }

  static formatError(error: string): string {
    return chalk.red(`Error: ${error}`);
  }

  static formatWarning(warning: string): string {
    return chalk.yellow(`Warning: ${warning}`);
  }

  static formatSuccess(message: string): string {
    return chalk.green(message);
  }
}