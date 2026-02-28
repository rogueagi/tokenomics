import { z } from 'zod';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';

const ConfigSchema = z.object({
  tools: z
    .object({
      claude_code: z
        .object({
          enabled: z.boolean().default(true),
          log_path: z.string().default('~/.claude/'),
        })
        .default({}),
      cursor: z
        .object({
          enabled: z.boolean().default(false),
          data_path: z.string().nullable().default(null),
        })
        .default({}),
      anthropic_api: z
        .object({
          enabled: z.boolean().default(false),
          api_key: z.string().nullable().default(null),
        })
        .default({}),
      openai_api: z
        .object({
          enabled: z.boolean().default(false),
          api_key: z.string().nullable().default(null),
        })
        .default({}),
    })
    .default({}),
  budgets: z
    .object({
      daily: z.number().nullable().default(null),
      weekly: z.number().nullable().default(null),
      monthly: z.number().nullable().default(null),
    })
    .default({}),
  alerts: z
    .object({
      terminal: z.boolean().default(true),
      system_notification: z.boolean().default(true),
      slack_webhook: z.string().nullable().default(null),
      threshold: z.number().default(0.8),
    })
    .default({}),
  privacy: z
    .object({
      store_prompts: z.boolean().default(false),
      store_prompt_preview: z.boolean().default(false),
      anonymize_after_days: z.number().default(90),
    })
    .default({}),
  dashboard: z
    .object({
      port: z.number().default(3847),
      auto_open: z.boolean().default(true),
    })
    .default({}),
  display: z
    .object({
      currency: z.string().default('USD'),
      compact_mode: z.boolean().default(false),
    })
    .default({}),
});

export type Config = z.infer<typeof ConfigSchema>;

export function expandPath(p: string): string {
  if (p.startsWith('~/') || p === '~') {
    return path.join(os.homedir(), p.slice(1));
  }
  return p;
}

export function getConfigDir(): string {
  return path.join(os.homedir(), '.tokenomics');
}

export function getConfigPath(): string {
  return path.join(getConfigDir(), 'config.yaml');
}

export function getDbPath(): string {
  return path.join(getConfigDir(), 'tokenomics.sqlite');
}

export function loadConfig(): Config {
  const configPath = getConfigPath();

  if (!fs.existsSync(configPath)) {
    const config = ConfigSchema.parse({});
    saveConfig(config);
    return config;
  }

  const raw = fs.readFileSync(configPath, 'utf-8');
  const parsed = parseYaml(raw) ?? {};
  return ConfigSchema.parse(parsed);
}

export function saveConfig(config: Config): void {
  const configDir = getConfigDir();
  if (!fs.existsSync(configDir)) {
    fs.mkdirSync(configDir, { recursive: true });
  }
  fs.writeFileSync(getConfigPath(), stringifyYaml(config), 'utf-8');
}

export function setConfigValue(dotPath: string, value: string): void {
  const config = loadConfig();

  // Map shorthand dot paths to nested config paths
  const pathMap: Record<string, string[]> = {
    'anthropic.key': ['tools', 'anthropic_api', 'api_key'],
    'openai.key': ['tools', 'openai_api', 'api_key'],
    'cursor.path': ['tools', 'cursor', 'data_path'],
    'alerts.slack': ['alerts', 'slack_webhook'],
  };

  const segments = pathMap[dotPath] ?? dotPath.split('.');

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let obj: any = config;
  for (let i = 0; i < segments.length - 1; i++) {
    const key = segments[i];
    if (obj[key] === undefined || obj[key] === null) {
      obj[key] = {};
    }
    obj = obj[key];
  }

  const lastKey = segments[segments.length - 1];
  // Try to parse as number or boolean
  if (value === 'true') obj[lastKey] = true;
  else if (value === 'false') obj[lastKey] = false;
  else if (value === 'null') obj[lastKey] = null;
  else if (!isNaN(Number(value)) && value.trim() !== '') obj[lastKey] = Number(value);
  else obj[lastKey] = value;

  saveConfig(config);
}
