// The UI Demo is the simulated design showcase. It is off everywhere by default,
// so the app behaves as the real tracker. Turn it on with `npm run dev:demo`
// or a build with VITE_SHOW_UI_DEMO=true.
export const SHOW_UI_DEMO = import.meta.env.VITE_SHOW_UI_DEMO === 'true';
