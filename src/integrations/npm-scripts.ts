export interface NpmScriptsOptions {
  output?: string;
  mode?: 'local' | 'web';
}

export function generateNpmScripts(options: NpmScriptsOptions = {}): Record<string, string> {
  const { output = './llms.txt', mode = 'local' } = options;

  return {
    'llms-txt': `llms-txt generate --mode ${mode} --output ${output}`,
    'llms-txt:watch': 'llms-txt generate --mode local --watch',
    'llms-txt:check': 'test -f llms.txt || (echo "llms.txt not found" && exit 1)',
  };
}

export function printNpmScripts(options: NpmScriptsOptions = {}): void {
  const scripts = generateNpmScripts(options);

  console.log('\nAdd these scripts to your package.json:\n');
  for (const [name, command] of Object.entries(scripts)) {
    console.log(`  "${name}": "${command}"`);
  }
  console.log();
}
