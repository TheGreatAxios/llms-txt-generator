/**
 * Generator orchestration
 */

import type { Config } from '../types.js';
import { generateFromLocal } from './local.js';
import { generateFromWeb } from './web.js';

/**
 * Generate llms.txt content based on input mode
 */
export async function generate(config: Config): Promise<string> {
  switch (config.input.mode) {
    case 'local':
      return await generateFromLocal(config);
    case 'web':
      return await generateFromWeb(config);
    default:
      throw new Error(`Unknown input mode: ${config.input.mode}`);
  }
}

export { generateFromLocal } from './local.js';
export { generateFromWeb } from './web.js';
