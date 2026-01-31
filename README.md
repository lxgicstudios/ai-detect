# AI Detect CLI

A powerful AI detection scoring tool that analyzes text for AI-generated content and provides actionable humanization suggestions.

[![npm version](https://badge.fury.io/js/ai-detect-cli.svg)](https://www.npmjs.com/package/ai-detect-cli)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## Features

🔍 **Multi-Layer Detection**
- Heuristic-based analysis (sentence variance, burstiness, perplexity)
- Banned word detection from copywriting best practices
- Contraction usage analysis
- Hedging language detection
- Optional GPTZero and Originality.ai API integration

📝 **Actionable Suggestions**
- Word replacement recommendations
- Contraction suggestions
- Sentence structure improvements
- Tone adjustment guidance

🛠 **Multiple Interfaces**
- CLI tool for terminal usage
- Programmatic API for integration
- File watching for continuous monitoring
- Auto-fix capabilities

## Installation

```bash
# Install globally
npm install -g ai-detect-cli

# Or install locally in your project
npm install ai-detect-cli
```

## Quick Start

### Analyze a file
```bash
ai-detect check document.txt
```

### Analyze inline text
```bash
ai-detect check --text "Your text here"
```

### Get just the score (for CI/CD)
```bash
ai-detect score document.txt
# Output: 73
```

### Auto-fix issues
```bash
ai-detect fix document.txt
```

### Watch directory for changes
```bash
ai-detect watch ./content --threshold 70
```

## Example Output

```
AI Detection Score: 73% likely AI
Confidence: 85.2%

Issues Found:
  🔴 Contains 4 banned AI words
     Examples: utilize, comprehensive, leverage, facilitate
  🟡 Missing contractions (3 instances)
     Examples: do not, it is, we are
  🟡 Low sentence length variation (std dev: 2.1)
  🟡 Too much hedging language (12.3%)

Suggestions:
  🔥 Replace banned AI words with simpler alternatives
     "utilize" → "use"
     "comprehensive" → "complete"
  ⚡ Use contractions to sound more natural
     "do not" → "don't"
     "it is" → "it's"
  💡 Vary sentence length (add short punchy sentences)
```

## CLI Commands

### `check` - Analyze content

```bash
# Analyze a file
ai-detect check document.txt

# Analyze inline text
ai-detect check --text "Your content here"

# Output as JSON
ai-detect check document.txt --format json

# Compact output
ai-detect check document.txt --format compact

# Hide suggestions
ai-detect check document.txt --no-suggestions

# Save results to file
ai-detect check document.txt --output results.json
```

### `score` - Get numeric score only

```bash
# Perfect for CI/CD pipelines
ai-detect score document.txt
# Output: 73

# Use in scripts
if [ $(ai-detect score content.md) -gt 70 ]; then
  echo "Content may be AI-generated"
fi
```

### `fix` - Auto-suggest fixes

```bash
# Apply automatic fixes
ai-detect fix document.txt

# Preview fixes without applying
ai-detect fix document.txt --dry-run

# Save fixed version to specific file
ai-detect fix document.txt --output document-fixed.txt
```

### `watch` - Monitor directory

```bash
# Watch current directory
ai-detect watch . --threshold 70

# Watch with custom file pattern
ai-detect watch ./content --filter "**/*.{md,txt}" --threshold 80

# Skip initial scan
ai-detect watch ./blog --no-initial
```

### `config` - Show configuration

```bash
ai-detect config
# Shows API key status, settings, and supported file types
```

## API Integration

### GPTZero Integration

1. Get an API key from [GPTZero](https://gptzero.me/api)
2. Set environment variable:
   ```bash
   export GPTZERO_API_KEY="your-key-here"
   ```

### Originality.ai Integration

1. Get an API key from [Originality.ai](https://originality.ai/api)
2. Set environment variable:
   ```bash
   export ORIGINALITY_API_KEY="your-key-here"
   ```

### Environment Variables

Create a `.env` file in your project:

```bash
# API Keys
GPTZERO_API_KEY=your-gptzero-key
ORIGINALITY_API_KEY=your-originality-key

# Optional: Customize thresholds
AI_DETECT_SENTENCE_VARIANCE_THRESHOLD=3.0
AI_DETECT_CONTRACTION_WEIGHT=0.2
AI_DETECT_HEDGING_THRESHOLD=0.15
```

## Supported File Types

- Text files: `.txt`, `.text`
- Markdown: `.md`, `.markdown`
- Code files: `.js`, `.ts`, `.py`, `.java`, `.cpp`, `.c`, `.css`
- Web files: `.html`, `.htm`
- Data files: `.json`

For code files, the tool analyzes comments and documentation blocks.

## Programmatic Usage

```typescript
import { AIDetectionAnalyzer } from 'ai-detect-cli';

const analyzer = new AIDetectionAnalyzer({
  enableApiChecks: true,
  apiKeys: {
    gptzero: 'your-key',
    originality: 'your-key'
  }
});

// Analyze text
const result = await analyzer.analyzeText('Your text here');
console.log(`Score: ${result.score}%`);
console.log(`Issues: ${result.issues.length}`);

// Analyze file
const fileResult = await analyzer.analyzeFile('document.txt');

// Generate fixes
const fixedText = await analyzer.generateFixes('Original text');
```

## Scoring Algorithm

The AI detection score (0-100) combines multiple signals:

- **Banned Words (40 points max)**: Corporate jargon and AI-favored terms
- **Contractions (20 points)**: Lack of natural contractions
- **Sentence Variance (20 points)**: Uniform sentence length patterns  
- **Hedging Language (15 points)**: Excessive uncertainty markers
- **Burstiness (10 points)**: Predictable sentence patterns
- **Issue Penalties**: High/medium/low severity issues add 8/4/2 points

When API keys are configured, local analysis is weighted 40% and API results 60%.

## CI/CD Integration

### GitHub Actions

```yaml
name: AI Content Check
on: [push, pull_request]

jobs:
  ai-check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install AI Detect
        run: npm install -g ai-detect-cli
      
      - name: Check content
        run: |
          for file in docs/**/*.md; do
            score=$(ai-detect score "$file")
            if [ $score -gt 70 ]; then
              echo "::warning::$file may be AI-generated (score: $score%)"
            fi
          done
```

### Pre-commit Hook

```bash
#!/bin/sh
# .git/hooks/pre-commit

for file in $(git diff --cached --name-only --diff-filter=AM | grep -E '\.(md|txt)$'); do
  score=$(ai-detect score "$file")
  if [ $score -gt 80 ]; then
    echo "⚠️  $file appears AI-generated (${score}%)"
    echo "Run: ai-detect fix $file"
    exit 1
  fi
done
```

## Development

```bash
# Clone and setup
git clone https://github.com/lxgicstudios/ai-detect.git
cd ai-detect
npm install

# Build
npm run build

# Run tests
npm test

# Development mode
npm run dev check test-samples/ai-text.txt
```

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make changes and add tests
4. Run tests: `npm test`
5. Submit a pull request

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Links

- [npm package](https://www.npmjs.com/package/ai-detect-cli)
- [GitHub repository](https://github.com/lxgicstudios/ai-detect)
- [Issues & Feature Requests](https://github.com/lxgicstudios/ai-detect/issues)

---

**Built by [LXGIC Studios](https://lxgicstudios.com)**

🔗 [GitHub](https://github.com/lxgicstudios/ai-detect) · [Twitter](https://x.com/lxgicstudios)