import { AIDetectionAnalyzer } from '../src/analyzer';

describe('AIDetectionAnalyzer', () => {
  let analyzer: AIDetectionAnalyzer;

  beforeEach(() => {
    analyzer = new AIDetectionAnalyzer();
  });

  test('should analyze AI-like text with high score', async () => {
    const aiText = `
      In today's rapidly evolving digital landscape, businesses must leverage comprehensive solutions to optimize their operational efficiency. Furthermore, organizations that utilize cutting-edge technologies can enhance their competitive advantage and streamline their processes.
    `;

    const result = await analyzer.analyzeText(aiText);

    expect(result.score).toBeGreaterThan(50);
    expect(result.issues.length).toBeGreaterThan(0);
    expect(result.suggestions.length).toBeGreaterThan(0);
    expect(result.metrics.bannedWordCount).toBeGreaterThan(0);
  });

  test('should analyze human-like text with lower score', async () => {
    const humanText = `
      I can't believe how expensive coffee's gotten lately. Five bucks for a latte? That's insane.
      But here's the thing - I keep buying it anyway. Why? Because I'm addicted, obviously.
    `;

    const result = await analyzer.analyzeText(humanText);

    expect(result.score).toBeLessThan(50);
    expect(result.metrics.contractionUsage).toBeGreaterThan(0);
    expect(result.metrics.bannedWordCount).toBe(0);
  });

  test('should detect banned words', async () => {
    const textWithBannedWords = 'We need to leverage our comprehensive solution to optimize and streamline the process.';

    const result = await analyzer.analyzeText(textWithBannedWords);

    expect(result.issues.some(issue => issue.type === 'banned-words')).toBe(true);
    expect(result.suggestions.some(suggestion => suggestion.type === 'word-replacement')).toBe(true);
  });

  test('should detect missing contractions', async () => {
    const textWithoutContractions = 'I do not think this will work. It is not a good idea.';

    const result = await analyzer.analyzeText(textWithoutContractions);

    expect(result.issues.some(issue => issue.type === 'no-contractions')).toBe(true);
    expect(result.suggestions.some(suggestion => suggestion.type === 'add-contractions')).toBe(true);
  });

  test('should handle short text', async () => {
    await expect(analyzer.analyzeText('Short')).rejects.toThrow('Text must be at least 10 characters long');
  });

  test('should generate fixes', async () => {
    const textWithIssues = 'We utilize comprehensive solutions. Do not worry about it.';

    const fixedText = await analyzer.generateFixes(textWithIssues);

    expect(fixedText).toContain('use');
    expect(fixedText).not.toContain('utilize');
    expect(fixedText).toContain("don't");
    expect(fixedText).not.toContain('Do not');
  });

  test('should check file support', () => {
    expect(analyzer.isFileSupported('test.txt')).toBe(true);
    expect(analyzer.isFileSupported('test.md')).toBe(true);
    expect(analyzer.isFileSupported('test.js')).toBe(true);
    expect(analyzer.isFileSupported('test.png')).toBe(false);
    expect(analyzer.isFileSupported('test.docx')).toBe(false);
  });
});