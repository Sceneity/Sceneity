export const TOAST_AUTO_CLOSE_MS = 2000;

export const DEFAULT_TOAST_OPTIONS = {
  autoClose: TOAST_AUTO_CLOSE_MS,
};

export const FINISH_LOADING_TOAST_OPTIONS = {
  ...DEFAULT_TOAST_OPTIONS,
  isLoading: false,
};