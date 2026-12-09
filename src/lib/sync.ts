/** Tells the sync that something worth saving to the account has changed. */
export const notifyChange = () => window.dispatchEvent(new Event('linecheck:changed'));
