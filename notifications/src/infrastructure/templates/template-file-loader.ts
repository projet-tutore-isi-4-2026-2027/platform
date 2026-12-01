import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * Reads the template files of the repository: templates/<template>/<file>, cached in memory.
 * Returns null when the file does not exist. Template names never come from a path given by a message.
 */
export class TemplateFileLoader {
  private readonly cache = new Map<string, string | null>();

  constructor(private readonly directory: string) {}

  async load(template: string, file: string): Promise<string | null> {
    if (!/^[\w.-]+$/.test(template) || template.includes('..')) return null;
    const path = join(this.directory, template, file);
    if (!this.cache.has(path)) {
      this.cache.set(path, await readFile(path, 'utf8').catch(() => null));
    }
    return this.cache.get(path) ?? null;
  }
}
