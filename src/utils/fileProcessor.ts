import { readFile } from 'fs/promises';
import { extname } from 'path';

export class FileProcessor {
  private static readonly supportedExtensions = [
    '.txt', '.md', '.markdown', '.text', 
    '.html', '.htm', '.js', '.ts', '.py', 
    '.java', '.cpp', '.c', '.css', '.json'
  ];

  static async extractText(filePath: string): Promise<string> {
    const ext = extname(filePath).toLowerCase();
    
    if (!this.supportedExtensions.includes(ext)) {
      throw new Error(`Unsupported file type: ${ext}. Supported types: ${this.supportedExtensions.join(', ')}`);
    }

    try {
      const content = await readFile(filePath, 'utf8');
      return this.cleanText(content, ext);
    } catch (error) {
      throw new Error(`Failed to read file: ${(error as Error).message}`);
    }
  }

  static cleanText(content: string, extension: string): string {
    let text = content;

    switch (extension) {
      case '.html':
      case '.htm':
        // Remove HTML tags and decode entities
        text = text.replace(/<[^>]*>/g, '');
        text = text.replace(/&nbsp;/g, ' ');
        text = text.replace(/&amp;/g, '&');
        text = text.replace(/&lt;/g, '<');
        text = text.replace(/&gt;/g, '>');
        text = text.replace(/&quot;/g, '"');
        break;

      case '.md':
      case '.markdown':
        // Remove markdown formatting but keep text
        text = text.replace(/^#{1,6}\s+/gm, ''); // Headers
        text = text.replace(/\*\*(.*?)\*\*/g, '$1'); // Bold
        text = text.replace(/\*(.*?)\*/g, '$1'); // Italic
        text = text.replace(/`([^`]+)`/g, '$1'); // Inline code
        text = text.replace(/```[\s\S]*?```/g, ''); // Code blocks
        text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1'); // Links
        break;

      case '.js':
      case '.ts':
      case '.py':
      case '.java':
      case '.cpp':
      case '.c':
      case '.css':
        // Extract comments and documentation
        text = this.extractCodeComments(text, extension);
        break;

      case '.json':
        // Pretty format and extract string values
        try {
          const parsed = JSON.parse(text);
          text = this.extractJsonStrings(parsed).join(' ');
        } catch {
          // If JSON parsing fails, use as is
        }
        break;
    }

    // Clean up whitespace
    text = text.replace(/\s+/g, ' ').trim();
    
    return text;
  }

  private static extractCodeComments(content: string, extension: string): string {
    const comments: string[] = [];

    switch (extension) {
      case '.js':
      case '.ts':
      case '.java':
      case '.cpp':
      case '.c':
      case '.css':
        // Multi-line comments /* */
        const multiLineMatches = content.match(/\/\*[\s\S]*?\*\//g) || [];
        comments.push(...multiLineMatches.map(match => 
          match.replace(/^\/\*|\*\/$/g, '').trim()
        ));

        // Single-line comments //
        const singleLineMatches = content.match(/\/\/.*$/gm) || [];
        comments.push(...singleLineMatches.map(match => 
          match.replace(/^\/\//, '').trim()
        ));
        break;

      case '.py':
        // Python comments #
        const pythonMatches = content.match(/#.*$/gm) || [];
        comments.push(...pythonMatches.map(match => 
          match.replace(/^#/, '').trim()
        ));

        // Python docstrings
        const docstringMatches = content.match(/"""[\s\S]*?"""/g) || [];
        comments.push(...docstringMatches.map(match => 
          match.replace(/^"""|"""$/g, '').trim()
        ));
        break;
    }

    return comments.filter(comment => comment.length > 10).join(' ');
  }

  private static extractJsonStrings(obj: any): string[] {
    const strings: string[] = [];

    if (typeof obj === 'string' && obj.length > 5) {
      strings.push(obj);
    } else if (Array.isArray(obj)) {
      for (const item of obj) {
        strings.push(...this.extractJsonStrings(item));
      }
    } else if (obj && typeof obj === 'object') {
      for (const value of Object.values(obj)) {
        strings.push(...this.extractJsonStrings(value));
      }
    }

    return strings;
  }

  static isTextFile(filePath: string): boolean {
    const ext = extname(filePath).toLowerCase();
    return this.supportedExtensions.includes(ext);
  }

  static getSupportedExtensions(): string[] {
    return [...this.supportedExtensions];
  }
}