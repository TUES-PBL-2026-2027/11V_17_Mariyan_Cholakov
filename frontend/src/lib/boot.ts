let isBooted = false;

/** Tells a cold page load apart from a screen reached inside the app. */
export const boot = {
  isDone: () => isBooted,
  finish: () => {
    isBooted = true;
  },
};
