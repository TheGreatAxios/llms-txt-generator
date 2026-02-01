import { writeFile, mkdir, readFile, unlink } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { existsSync } from 'node:fs';

/**
 * Install git pre-commit hook
 */
export async function installGitHook(options: {
  strict?: boolean;
  fastMode?: boolean;
} = {}): Promise<void> {
  const gitDir = findGitDir();
  if (!gitDir) {
    throw new Error('Not a git repository');
  }

  const hooksDir = join(gitDir, 'hooks');
  const hookPath = join(hooksDir, 'pre-commit');

  // Ensure hooks directory exists
  if (!existsSync(hooksDir)) {
    await mkdir(hooksDir, { recursive: true });
  }

  const hookContent = generateHookContent(options);
  await writeFile(hookPath, hookContent, { mode: 0o755 });

  console.log(`✓ Git pre-commit hook installed to ${hookPath}`);
}

/**
 * Find .git directory
 */
function findGitDir(): string | null {
  let currentDir = process.cwd();

  while (currentDir !== '/') {
    const gitPath = join(currentDir, '.git');
    if (existsSync(gitPath)) {
      return gitPath;
    }
    currentDir = dirname(currentDir);
  }

  return null;
}

/**
 * Generate hook script content
 */
function generateHookContent(options: {
  strict?: boolean;
  fastMode?: boolean;
}): string {
  const { strict = false, fastMode = true } = options;

  return `#!/bin/bash
# llms.txt pre-commit hook
# Regenerates llms.txt when code changes are committed

set -e

# Check if llms-txt is available
if ! command -v llms-txt &> /dev/null; then
  if [ "$DEBUG" = "1" ]; then
    echo "llms-txt not found, skipping hook"
  fi
  exit 0
fi

# Check if there are any relevant changes
CHANGED=$(git diff --cached --name-only | grep -E '\\.(ts|js|md)$' || true)
${fastMode ? `if [ -z "$CHANGED" ]; then
  if [ "$DEBUG" = "1" ]; then
    echo "No relevant changes detected, skipping"
  fi
  exit 0
fi` : ''}

# Generate llms.txt
echo "Regenerating llms.txt..."
${strict ? 'set -e' : 'set +e'}
llms-txt generate --mode local
HOOK_EXIT=$?

if [ $HOOK_EXIT -ne 0 ]; then
  if [ "$STRICT" = "1" ]; then
    echo "Error: llms.txt generation failed"
    exit 1
  else
    echo "Warning: llms.txt generation failed, continuing"
  fi
fi

# Add the generated file to the commit
git add llms.txt 2>/dev/null || true

exit 0
`;
}

/**
 * Uninstall git pre-commit hook
 */
export async function uninstallGitHook(): Promise<void> {
  const gitDir = findGitDir();
  if (!gitDir) {
    throw new Error('Not a git repository');
  }

  const hookPath = join(gitDir, 'hooks', 'pre-commit');

  if (existsSync(hookPath)) {
    const content = await readFile(hookPath, 'utf-8');
    if (content.includes('llms.txt pre-commit hook')) {
      await unlink(hookPath);
      console.log('✓ Git pre-commit hook removed');
    } else {
      console.log('Pre-commit hook exists but was not installed by llms-txt');
    }
  } else {
    console.log('No pre-commit hook found');
  }
}
