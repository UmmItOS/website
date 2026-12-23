/**
 * Inline script for every page. The search closes on `/`, also when that is typed into its field, opens the marked result on Enter while its close button has the focus,
 * and keeps the last words with the cursor behind them, so that the next word sticks to them.
 */
export const SEARCH_KEYS = `addEventListener('keydown', (e) => {
  if (e.target.closest?.('[role="dialog"]') && (e.key === '/' ? e.target.matches('input') : e.key === 'Enter' && e.target.matches('button'))) e.stopPropagation();
}, true);
addEventListener('focusin', (e) => { if (e.target.matches('[data-fd-search-dialog-input]')) e.target.select(); });`;
