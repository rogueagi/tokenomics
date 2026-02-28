import { type AlertContext } from '../index.js';
import { log } from '../../utils/logger.js';

export async function slackNotify(alert: AlertContext, webhookUrl: string): Promise<void> {
  try {
    const emoji = alert.severity === 'critical' ? ':rotating_light:' : ':warning:';
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: `${emoji} *tokenomics* — ${alert.message}`,
      }),
    });
  } catch (err) {
    log.debug(`Slack notification failed: ${err}`);
  }
}
