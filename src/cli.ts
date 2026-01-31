#!/usr/bin/env node

import { Command } from 'commander';
import { readFile, writeFile } from 'fs/promises';
import { watch } from 'chokidar';
import { resolve, relative } from 'path';
import { config } from 'dotenv';
import chalk from 'chalk';

import { AIDetectionAnalyzer } from './analyzer';
import { Formatter } from './utils/formatter';
import { FileProcessor } from './utils/fileProcessor';
import { FileAnalysisOptions } from './types';

// Load environment variables
config();

const program = new Command();

program
  .name('ai-detect')
  .description('AI detection scoring tool with humanization suggestions')
  .version('1.0.0');

// Check command
program
  .command('check')
  .description('Analyze text for AI detection')
  .option('-t, --text <text>', 'Analyze inline text')
  .option('-f, --format <format>', 'Output format (text|json|compact)', 'text')
  .option('--no-suggestions', 'Hide suggestions')
  .option('--no-metrics', 'Hide metrics')
  .option('-o, --output <file>', 'Save results to file')
  .argument('[file]', 'File to analyze')
  .action(async (file, options) => {
    try {
      const analyzer = new AIDetectionAnalyzer(AIDetectionAnalyzer.loadConfig());
      let result;

      if (options.text) {
        result = await analyzer.analyzeText(options.text);
      } else if (file) {
        if (!analyzer.isFileSupported(file)) {
          console.error(Formatter.formatError(`Unsupported file type. Supported: ${analyzer.getSupportedFileTypes().join(', ')}`));
          process.exit(1);
        }
        result = await analyzer.analyzeFile(file);
      } else {
        console.error(Formatter.formatError('Please provide either a file path or use --text option'));
        process.exit(1);
      }

      const formatOptions: FileAnalysisOptions = {
        format: options.format,
        includeMetrics: options.metrics,
        includeSuggestions: options.suggestions,
        outputFile: options.output
      };

      const output = Formatter.formatResult(result, formatOptions);

      if (options.output) {
        await writeFile(options.output, output);
        console.log(Formatter.formatSuccess(`Results saved to ${options.output}`));
      } else {
        console.log(output);
      }

    } catch (error) {
      console.error(Formatter.formatError((error as Error).message));
      process.exit(1);
    }
  });

// Score command
program
  .command('score')
  .description('Get just the AI detection score (for CI/CD)')
  .option('-t, --text <text>', 'Analyze inline text')
  .argument('[file]', 'File to analyze')
  .action(async (file, options) => {
    try {
      const analyzer = new AIDetectionAnalyzer(AIDetectionAnalyzer.loadConfig());
      let result;

      if (options.text) {
        result = await analyzer.analyzeText(options.text);
      } else if (file) {
        result = await analyzer.analyzeFile(file);
      } else {
        console.error(Formatter.formatError('Please provide either a file path or use --text option'));
        process.exit(1);
      }

      console.log(Formatter.formatScoreOnly(result));

    } catch (error) {
      console.error(Formatter.formatError((error as Error).message));
      process.exit(1);
    }
  });

// Fix command
program
  .command('fix')
  .description('Auto-suggest fixes for AI-detected content')
  .option('-o, --output <file>', 'Save fixed text to file')
  .option('--dry-run', 'Show fixes without applying them')
  .argument('<file>', 'File to fix')
  .action(async (file, options) => {
    try {
      const analyzer = new AIDetectionAnalyzer(AIDetectionAnalyzer.loadConfig());
      
      if (!analyzer.isFileSupported(file)) {
        console.error(Formatter.formatError(`Unsupported file type. Supported: ${analyzer.getSupportedFileTypes().join(', ')}`));
        process.exit(1);
      }

      const originalText = await FileProcessor.extractText(file);
      const originalResult = await analyzer.analyzeText(originalText);

      console.log(chalk.bold('Original Analysis:'));
      console.log(Formatter.formatResult(originalResult, { format: 'compact' }));
      console.log();

      if (options.dryRun) {
        console.log(chalk.bold('Suggested Fixes:'));
        for (const suggestion of originalResult.suggestions) {
          console.log(chalk.blue(`• ${suggestion.description}`));
          for (const example of suggestion.examples.slice(0, 3)) {
            console.log(chalk.gray(`  "${example.original}" → "${example.suggested}"`));
          }
        }
      } else {
        const fixedText = await analyzer.generateFixes(originalText);
        const fixedResult = await analyzer.analyzeText(fixedText);

        console.log(chalk.bold('Fixed Analysis:'));
        console.log(Formatter.formatResult(fixedResult, { format: 'compact' }));
        console.log();

        const improvement = originalResult.score - fixedResult.score;
        if (improvement > 0) {
          console.log(Formatter.formatSuccess(`Improved by ${improvement} points!`));
        } else {
          console.log(Formatter.formatWarning('No significant improvement detected'));
        }

        const outputFile = options.output || file.replace(/(\.[^.]+)$/, '_fixed$1');
        await writeFile(outputFile, fixedText);
        console.log(Formatter.formatSuccess(`Fixed text saved to ${outputFile}`));
      }

    } catch (error) {
      console.error(Formatter.formatError((error as Error).message));
      process.exit(1);
    }
  });

// Watch command
program
  .command('watch')
  .description('Watch directory for changes and analyze new content')
  .option('-f, --filter <pattern>', 'File pattern to watch (glob)', '**/*.{txt,md,js,ts,py}')
  .option('-t, --threshold <score>', 'Alert threshold (0-100)', '70')
  .option('--no-initial', 'Skip initial scan')
  .argument('<directory>', 'Directory to watch')
  .action(async (directory, options) => {
    try {
      const analyzer = new AIDetectionAnalyzer(AIDetectionAnalyzer.loadConfig());
      const threshold = parseInt(options.threshold);

      console.log(Formatter.formatSuccess(`Watching ${directory} for changes...`));
      console.log(chalk.gray(`Alert threshold: ${threshold}%`));
      console.log(chalk.gray(`File pattern: ${options.filter}`));
      console.log();

      const watcher = watch(options.filter, {
        cwd: directory,
        persistent: true,
        ignoreInitial: options.initial === false
      });

      let fileCount = 0;

      const analyzeFile = async (filePath: string) => {
        const fullPath = resolve(directory, filePath);
        
        try {
          if (!analyzer.isFileSupported(fullPath)) {
            return;
          }

          fileCount++;
          console.log(Formatter.formatWatchEvent('Analyzing', relative(process.cwd(), fullPath)));

          const result = await analyzer.analyzeFile(fullPath);
          
          if (result.score >= threshold) {
            console.log(chalk.red(`⚠️  HIGH AI SCORE: ${result.score}% - ${relative(process.cwd(), fullPath)}`));
            
            if (result.issues.length > 0) {
              console.log(chalk.gray('  Issues:'));
              for (const issue of result.issues.slice(0, 3)) {
                console.log(chalk.gray(`    • ${issue.description}`));
              }
            }
            console.log();
          } else {
            console.log(Formatter.formatWatchEvent('✅ Analyzed', relative(process.cwd(), fullPath), result.score));
          }

        } catch (error) {
          console.log(Formatter.formatWatchEvent('❌ Error', relative(process.cwd(), fullPath)));
          console.error(chalk.red(`  ${(error as Error).message}`));
        }
      };

      watcher
        .on('add', analyzeFile)
        .on('change', analyzeFile)
        .on('error', error => {
          console.error(Formatter.formatError(`Watch error: ${error.message}`));
        });

      // Handle graceful shutdown
      process.on('SIGINT', () => {
        console.log();
        console.log(Formatter.formatSuccess(`Watch session ended. Analyzed ${fileCount} files.`));
        watcher.close();
        process.exit(0);
      });

    } catch (error) {
      console.error(Formatter.formatError((error as Error).message));
      process.exit(1);
    }
  });

// Config command
program
  .command('config')
  .description('Show configuration and API key status')
  .action(() => {
    const config = AIDetectionAnalyzer.loadConfig();
    
    console.log(chalk.bold('AI Detect Configuration:'));
    console.log();
    
    console.log('API Integration:');
    console.log(`  GPTZero API: ${config.apiKeys?.gptzero ? chalk.green('✓ Configured') : chalk.gray('✗ Not configured')}`);
    console.log(`  Originality.ai API: ${config.apiKeys?.originality ? chalk.green('✓ Configured') : chalk.gray('✗ Not configured')}`);
    console.log();
    
    console.log('Settings:');
    console.log(`  API Checks: ${config.enableApiChecks ? chalk.green('Enabled') : chalk.gray('Disabled')}`);
    console.log(`  Sentence Variance Threshold: ${config.sentenceVarianceThreshold || 3.0}`);
    console.log(`  Contraction Weight: ${config.contractionWeight || 0.2}`);
    console.log(`  Hedging Threshold: ${config.hedgingThreshold || 0.15}`);
    console.log();
    
    console.log('Supported File Types:');
    const extensions = new AIDetectionAnalyzer().getSupportedFileTypes();
    console.log(`  ${extensions.join(', ')}`);
    console.log();
    
    if (!config.apiKeys?.gptzero && !config.apiKeys?.originality) {
      console.log(chalk.yellow('💡 To enable API-based detection, set environment variables:'));
      console.log(chalk.gray('   export GPTZERO_API_KEY="your-key-here"'));
      console.log(chalk.gray('   export ORIGINALITY_API_KEY="your-key-here"'));
    }
  });

// Parse command line arguments
program.parse();

// If no command provided, show help
if (!process.argv.slice(2).length) {
  program.outputHelp();
}