import { runDueRules } from '../services/recurringService.js';
import { logger } from '../utils/logger.js';

/**
 * Runs the recurring rules now and then every `minutes`.
 * Returns a function that stops the timer (used on shutdown).
 */
export function startRecurringJob(minutes) {
  if (!minutes || minutes <= 0) {
    logger.info('Recurring job is off (RECURRING_JOB_MINUTES=0)');
    return () => {};
  }

  const run = async () => {
    try {
      await runDueRules();
    } catch (err) {
      // A failed run must not crash the server; the next run will try again.
      logger.error('Recurring job failed', err);
    }
  };

  run();
  const timer = setInterval(run, minutes * 60 * 1000);
  // unref: this timer alone does not keep Node running.
  timer.unref();
  return () => clearInterval(timer);
}
