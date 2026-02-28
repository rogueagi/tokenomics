import chalk from 'chalk';
import { detectActiveCollectors } from '../collectors/index.js';
import { type UsageEvent } from '../collectors/base.js';
import { SQLiteStorage } from '../storage/sqlite.js';
import { AlertEngine } from '../alerts/index.js';
import { formatCurrency, formatTokens, formatDuration } from '../utils/formatter.js';
import { log } from '../utils/logger.js';

export interface TrackOptions {
  label?: string;
  ui?: boolean;
}

export async function trackCommand(options: TrackOptions): Promise<void> {
  const storage = new SQLiteStorage();
  const session = storage.createSession(options.label);
  const alertEngine = new AlertEngine(storage);

  log.info(`Session started: ${session.id}${options.label ? ` (${options.label})` : ''}`);

  const collectors = await detectActiveCollectors();
  if (collectors.length === 0) {
    log.warn('No active collectors detected. Run "tokenomics config" to set up tools.');
    storage.close();
    return;
  }

  log.success(`Active collectors: ${collectors.map((c) => c.tool).join(', ')}`);

  const startTime = Date.now();
  let totalCost = 0;
  let totalEvents = 0;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;

  // Handle quit
  let running = true;
  const cleanup = () => {
    running = false;
    for (const c of collectors) c.stop();
    storage.endSession(session.id);
    storage.close();
    console.log('\n');
    log.info(`Session ended. Total: ${formatCurrency(totalCost)} across ${totalEvents} events.`);
    process.exit(0);
  };

  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);

  // Process events from each collector in parallel
  const streams = collectors.map(async (collector) => {
    try {
      for await (const event of collector.collect()) {
        if (!running) break;
        const storedEvent: UsageEvent = { ...event, sessionId: session.id };
        storage.insertEvent(storedEvent);
        await alertEngine.check(storedEvent);

        totalCost += event.cost;
        totalEvents++;
        totalInputTokens += event.inputTokens;
        totalOutputTokens += event.outputTokens;
      }
    } catch (err) {
      log.debug(`Collector ${collector.tool} error: ${err}`);
    }
  });

  // Terminal UI refresh loop
  const uiLoop = async () => {
    while (running) {
      if (options.ui !== false) {
        renderUI({
          label: options.label,
          startTime,
          totalCost,
          totalEvents,
          totalInputTokens,
          totalOutputTokens,
          collectors: collectors.map((c) => c.tool),
        });
      }
      await new Promise((r) => setTimeout(r, 2000));
    }
  };

  await Promise.race([Promise.all([...streams, uiLoop()]), new Promise(() => {})]);
}

interface UIState {
  label?: string;
  startTime: number;
  totalCost: number;
  totalEvents: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  collectors: string[];
}

function renderUI(state: UIState): void {
  const elapsed = Date.now() - state.startTime;

  // Clear screen and move cursor to top
  process.stdout.write('\x1b[2J\x1b[H');

  const w = 50;
  const hr = chalk.gray('-'.repeat(w));
  const title = chalk.bold('tokenomics') + chalk.gray(' — Live Session Tracker');

  console.log();
  console.log(`  ${title}`);
  console.log(`  ${hr}`);
  console.log(
    `  Session: ${chalk.cyan(state.label ?? '(unlabeled)')}    ${chalk.gray(formatDuration(elapsed))}`,
  );
  console.log();
  console.log(`  ${chalk.bold('Current Session')}       ${chalk.bold.green(formatCurrency(state.totalCost))}`);
  console.log(
    `  ${chalk.gray('Input:')} ${formatTokens(state.totalInputTokens)}  ${chalk.gray('Output:')} ${formatTokens(state.totalOutputTokens)}`,
  );
  console.log(`  ${chalk.gray('Events:')} ${state.totalEvents}`);
  console.log();
  console.log(`  ${chalk.gray('Active collectors:')} ${state.collectors.join(', ')}`);
  console.log(`  ${hr}`);
  console.log(`  ${chalk.gray('Press Ctrl+C to stop')}`);
  console.log();
}
