/**
 * Stage 1: Analysis prompt
 * Extract key information from codebase or website
 */
export const ANALYSIS_PROMPT = `You are analyzing a codebase to generate a comprehensive llms.txt file.

Your task is to extract and summarize the key information that would be useful for an LLM to understand this project.

Analyze the provided codebase and respond with a JSON object containing:

{
  "purpose": "A concise 1-2 sentence description of what this project does",
  "components": ["key", "modules", "or", "features"],
  "importantFiles": [
    {"path": "relative/path/to/file", "reason": "why this file is important"}
  ],
  "exports": {
    "file.ts": ["exported", "symbols"]
  },
  "keyPatterns": "description of important architectural patterns or conventions used"
}

Focus on:
- The main entry points and how to use the project
- Key APIs and their purposes
- Important configuration files
- Testing conventions
- Any unique or noteworthy aspects of the codebase

Be specific and concise.`;

/**
 * Stage 2: Generation prompt
 * Generate the final llms.txt content based on analysis
 */
export const GENERATION_PROMPT = (analysis: string): string => `You are generating an llms.txt file for a codebase.

The llms.txt specification requires:
- A clear title describing the project
- A comprehensive overview section
- Structured sections for key topics
- Proper markdown formatting with ## headings
- Code examples where relevant
- Links to important files and documentation

Based on the following analysis, generate a complete llms.txt file:

${analysis}

Generate the llms.txt content that follows this structure:

# Project Name

## Overview
[Brief description of what the project is and what it does]

## Installation
[How to install and set up the project]

## Usage
[How to use the project with code examples]

## Architecture
[Key architectural decisions and patterns]

## API Reference
[Main APIs and their usage]

## Development
[How to contribute, run tests, build]

## Important Files
[List and explain key files and their purposes]

Use clear markdown formatting. Include code blocks with proper syntax highlighting.`;

/**
 * Web analysis prompt
 */
export const WEB_ANALYSIS_PROMPT = `You are analyzing a website to generate a comprehensive llms.txt file.

Extract the key information that would be useful for an LLM to understand this website/project.

Respond with JSON:
{
  "purpose": "What this website/project is about",
  "keySections": ["main", "sections", "on", "the", "site"],
  "importantLinks": [
    {"url": "link", "description": "what this page covers"}
  ],
  "mainContent": "summary of the primary content"
}

Focus on:
- Main documentation sections
- Getting started guides
- API references
- Code examples
- Important navigation paths`;

/**
 * Code-specific analysis prompt
 */
export const CODE_ANALYSIS_PROMPT = (language: string): string => `You are analyzing ${language} code to understand its structure and purpose.

For each file, identify:
- The main purpose and functionality
- Exported functions/classes and their signatures
- Important patterns or conventions
- Dependencies and integrations

Respond with structured JSON that can be used to generate comprehensive documentation.`;
