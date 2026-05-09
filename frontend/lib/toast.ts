// Lightweight toast — no extra dep needed
export const toast = {
  success: (msg: string) => console.log('[toast:success]', msg),
  error: (msg: string) => console.error('[toast:error]', msg),
};

// In production replace with react-hot-toast or sonner
