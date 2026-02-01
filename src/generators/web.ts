import { load, type CheerioAPI } from 'cheerio';
import { createLlmClient, parseJsonResponse, withRetry } from '../llm/client.js';
import { WEB_ANALYSIS_PROMPT } from '../llm/prompts.js';
import type { Config } from '../types.js';

export async function generateFromWeb(config: Config): Promise<string> {
  const url = config.input.url;
  if (!url) throw new Error('URL is required for web mode');

  const content = await crawlWebsite(url, config.crawler);
  return await generateLlmsTxtFromWeb(content, config);
}

async function crawlWebsite(
  url: string,
  crawlerConfig?: { maxDepth?: number; followLinks?: boolean },
): Promise<string> {
  const maxDepth = crawlerConfig?.maxDepth ?? 3;
  const followLinks = crawlerConfig?.followLinks ?? true;

  const response = await fetch(url);
  const html = await response.text();
  const $ = load(html);

  const content = extractMainContent($, url);

  if (!followLinks || maxDepth <= 1) return content;

  const links: string[] = [];
  $('a[href]').each((_, el) => {
    const href = $(el).attr('href');
    if (href) {
      const absoluteUrl = new URL(href, url).toString();
      if (new URL(absoluteUrl).origin === new URL(url).origin) {
        links.push(absoluteUrl);
      }
    }
  });

  const linkedContent: string[] = [];
  for (const link of links.slice(0, 5)) {
    try {
      const pageContent = await crawlWebsite(link, { maxDepth: maxDepth - 1, followLinks: false });
      linkedContent.push(pageContent);
    } catch {}
  }

  return [content, ...linkedContent].join('\n\n');
}

function extractMainContent($: CheerioAPI, url: string): string {
  const mainContent =
    $('main').text() ||
    $('article').text() ||
    $('#content').text() ||
    $('.content').text() ||
    $('body').text();

  const title = $('title').text() || $('h1').first().text() || new URL(url).hostname;

  return `# ${title}\n\n${mainContent.trim()}`;
}

async function generateLlmsTxtFromWeb(content: string, config: Config): Promise<string> {
  const client = createLlmClient(config.llm);

  const analysisResponse = await withRetry(async () =>
    client.chat.completions.create({
      model: config.llm.model,
      messages: [
        { role: 'user', content: `${WEB_ANALYSIS_PROMPT}\n\nWebsite content:\n${content.slice(0, 100000)}` },
      ],
      temperature: 0.3,
      max_tokens: 4096,
    }),
  );

  const analysisText = analysisResponse.choices[0]?.message?.content ?? '';
  const parsedAnalysis = parseJsonResponse(analysisText);

  if (!parsedAnalysis.success) throw new Error(`Failed to parse web analysis: ${parsedAnalysis.error}`);

  const analysis = parsedAnalysis.data as {
    purpose?: string;
    keySections?: string[];
    importantLinks?: Array<{ url: string; description: string }>;
    mainContent?: string;
  };

  return `# ${analysis.purpose || 'Project Documentation'}

## Overview
${analysis.purpose || ''}

## Key Sections
${analysis.keySections?.map((s) => `- ${s}`).join('\n') || ''}

## Important Links
${analysis.importantLinks?.map((l) => `- [${l.description}](${l.url})`).join('\n') || ''}

## Content
${analysis.mainContent || content.slice(0, 5000)}
`;
}
