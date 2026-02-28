import notifier from 'node-notifier';
import { type AlertContext } from '../index.js';

export function systemNotify(alert: AlertContext): void {
  notifier.notify({
    title: 'tokenomics',
    message: alert.message,
    sound: alert.severity === 'critical',
  });
}
