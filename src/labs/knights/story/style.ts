// Torra's book uses the house text sizes, margins and tap targets, including at 568×320.
export const STORY_CSS = `
.kh.ks-book {
  display: grid; justify-items: center; align-items: safe center; overflow: hidden auto;
  padding: calc(12px + env(safe-area-inset-top, 0px)) var(--kn-side-r) calc(12px + env(safe-area-inset-bottom, 0px)) var(--kn-side-l);
}
.ks-spread {
  width: min(100%, 900px); min-height: min(100%, 360px);
  display: grid; grid-template-columns: 30% minmax(0, 1fr); gap: 16px; align-items: stretch;
}
.ks-spread header {
  display: flex; flex-direction: column; gap: var(--kn-size-gap); align-items: center; justify-content: center;
  padding: 10px; background: var(--kn-panel); border: 1px solid var(--kn-line); border-radius: 12px; text-align: center;
}
.ks-spread header canvas { width: min(80%, 34vh, 172px); image-rendering: pixelated; }
.kn .ks-spread h1 { color: var(--kn-gold); }
.ks-spread header p { max-width: 21ch; text-wrap: balance; }
.ks-spread nav { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--kn-size-gap); }
.kn .ks-spread nav button {
  text-align: left; flex-direction: row; justify-content: flex-start; gap: 10px; padding: 8px 12px;
  border-color: var(--kn-line); box-shadow: inset 0 -3px #0003;
}
.ks-spread img { width: 36px; height: 36px; image-rendering: pixelated; }
.ks-spread b { display: block; font: 400 var(--kn-text-name)/1 var(--kn-pixel); }
.ks-spread small { display: block; margin-top: 3px; font-weight: 500; }
@media (max-height: 350px), (max-width: 700px) {
  .ks-spread { gap: 8px; }
  .ks-spread header { padding: 6px; }
  .ks-spread header canvas { width: min(70%, 25vh); }
  .kn .ks-spread nav button { padding: 5px; gap: 5px; }
  .ks-spread img { width: 26px; height: 26px; }
}
`;
