export const YARD_CSS = `
.kl.yd {
  --gap: clamp(8px,1.5vw,18px); --grass: #a2e2b4; --glow: #ffe09b;
  grid-template-rows: auto minmax(0,1fr) auto;
  padding-bottom: var(--b); background: #121a2b; color: #fff5df;
  font-size: calc(clamp(13px,1.72vw,18px) * var(--nrl-text-scale, 1)); line-height: 1.4;
}
.yd > header, .yd > footer {
  display: flex; padding: 5px var(--gap); align-items: center; gap: var(--gap);
  background: #1f2b43; border-block: 1px solid #334462;
}
.yd-trials { display:flex; align-items:center; justify-content:center; min-height:48px; min-width:48px; color:var(--gold); white-space:nowrap; text-decoration:none; font-weight:600; }
.yd-head { font: 400 clamp(23px,3.3vw,34px)/1 "Jersey 10",sans-serif; }
.yd nav, .yd footer > div, .yd-row { display: flex; align-items: stretch; gap: 8px; }
.yd nav { margin-right: auto; }
.yd button { min-width: 48px; min-height: 48px; padding: 6px 13px; font-size: 1em; line-height: 1.15; }
.yd button.yd-main { min-height: 56px; background: var(--gold); color: #302008; border-color: #ffde83; font-weight: 700; }
.yd header button { padding: 4px 10px; border-color: transparent; background: transparent; color: var(--soft); }
.yd header nav button[aria-current="page"] { color: var(--gold); background: #141d31; box-shadow: inset 0 -3px var(--gold); }
.yd header .yd-new { position:relative; }
.yd .yd-new::after { content:""; position:absolute; top:6px; right:3px; width:6px; height:6px; border-radius:50%; background:var(--gold); }
.yd-week, .yd-crowns { white-space: nowrap; font-variant-numeric: tabular-nums; }
.yd-crowns { display: flex; align-items: center; gap: .36em; font-weight: 700; color: var(--glow); }
.yd-crowns::before { content:""; display: inline-block; height: .98em; width: .98em; border-radius: 50%; background: #f9be38; border: 2px solid #c68327; box-shadow: inset 2px 2px #ffdf70, 0 1px #5e311e; }
.yd-spread { width: min(100%,1120px,202vh); margin: 0 auto; min-height: 0; display: grid; grid-template-columns: minmax(0,43fr) minmax(0,57fr); gap: calc(1.3 * var(--gap)); padding: var(--gap); }
.yd figure { display: grid; min-height: 0; grid-template-rows: minmax(0,1fr) auto; border: 1px solid #485b71; border-radius: 9px; overflow: hidden; background: #203448; }
.yd-art { position: relative; min-height: 0; }
.yd-art canvas { position:absolute; inset: 0; display: block; width:100%; height:100%; object-fit:cover; object-position:50% 68%; }
.yd .yd-ride canvas { object-position:50% 90%; }
.yd figcaption { background:#203448; padding: 8px var(--gap); line-height: 1.3; overflow-wrap: anywhere; }
.yd figcaption b { color: #f8e5b3; }
.yd figcaption p { font-size: max(.93em,12px); color: #d1e0e7; margin-top: 3px; }
.yd-page { min-width:0; min-height:0; overflow-x:hidden; overflow-y:auto; scrollbar-color:var(--line) transparent; scrollbar-width:thin; padding: .25em .28em .25em 0; overflow-wrap:anywhere; }
.yd-page.nrl-scroll-more {
  -webkit-mask-image: linear-gradient(#000 calc(100% - 24px), transparent);
  mask-image: linear-gradient(#000 calc(100% - 24px), transparent);
}
.yd-page h1 { font-size:clamp(30px,4.6vw,48px); line-height:.98; outline:none; }
.yd-page h1:focus-visible { outline:none; }
.yd .yd-page > * + * { margin-top: .75em; }
.yd-page p { color:#c6d1e5; }
.yd p.yd-good { color:var(--grass); font-weight:600; }
.yd p.yd-warn { color:#ffae90; }
.yd p:empty { display:none; }
.yd p.yd-bright { color:#fff5df; font-weight:600; }
.yd-list { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
.yd-row > * { flex: 1; min-width:0; }
.yd-list .yd-option { min-height:48px; }
.yd .yd-option { justify-content:flex-start; gap:.55em; text-align:left; padding:8px 10px; }
.yd .yd-list .yd-option { padding-block:4px; }
.yd .yd-option canvas { width:clamp(35px,5vw,54px); height:auto; }
.yd-label { display:grid; gap:.24em; line-height:1.25; min-width:0; }
.yd-label b { font-weight:700; }
.yd-label small { font-weight:500; font-size:max(12px,.91em); }
.yd .yd-option:not([aria-pressed="true"]) small { color:#d2ddee; }
.yd button:disabled { opacity:.74; cursor:default; }
.yd-name { min-height:48px; padding:4px 13px; color:var(--text); width:100%; border:1px solid #697fa8; border-radius:6px; background:#23324d; font:600 max(16px,1em)/1.2 Inter,sans-serif; }
.yd footer { justify-content:space-between; flex-wrap:wrap; }
@media (min-height: 510px) and (orientation: landscape) {
  .yd-spread { max-height: 540px; align-self:center; height: min(62vh,100%,42vw); }
  .yd figcaption { padding: 13px var(--gap); }
  .yd .yd-page > * + * { margin-top:1.2em; }
  .yd .yd-option { padding: 13px; min-height:68px; }
}
@media (max-height:409px) and (min-width:811px) {
  .yd-spread { padding-block:max(6px,calc(var(--gap) - var(--b)/3)); }
  .yd-page { padding-block:max(0px,calc(.25em - var(--b)/5)); }
}
@media (max-width: 949px), (max-height: 369px) {
  .yd-head { display:none; }
}
@media (max-width: 870px), (max-height: 369px) {
  .yd button { padding:6px 9px; }
  .yd header button { padding:3px 5px; }
  .yd > header, .yd > footer { padding:2px 8px; gap:8px; }
  .yd .yd-option { padding:5px 7px; gap:5px; }
  .yd-spread { padding:8px; gap:10px; }
  .yd figcaption { padding:6px 8px; }
  .yd .yd-page > * + * { margin-top:.5em; }
}
@media (max-width: 725px) {
  .yd > header { gap:5px; font-size:min(1em,2.62vw); }
  .yd > header nav { gap:4px; }
  .yd > footer { gap:5px; }
  .yd footer > div { flex-wrap:wrap; gap:5px; }
  .yd footer button { font-size:min(1em,2.74vw); }
  .yd button { padding:5px 7px; }
  .yd header button { padding:3px; }
  .yd .yd-option canvas { width:30px; }
  .yd .yd-option { padding:6px 5px; }
  .yd-list .yd-option { padding:5px; }
  .yd-list .yd-option canvas { display:none; }
  .yd-page { padding-block:0; line-height:1.25; }
  .yd .yd-page > * + * { margin-top:.32em; }
  .yd-page h1 { font-size:29px; }
  .yd .yd-page h1 + .yd-list { margin-top:4px; }
  .yd-list { gap:4px; }
}
@media (orientation:portrait) {
  .kl.yd { overflow-y:auto; grid-template-rows:auto auto auto; }
  .yd > header { flex-wrap:wrap; font-size:.92em; }
  .yd footer button { font-size:.92em; }
  .yd nav { order:1; width:100%; justify-content:space-around; }
  .yd-crowns { margin-right:auto; }
  .yd-spread { grid-template-columns:1fr; width:100%; }
  .yd-art { aspect-ratio:1.85; }
  .yd-page { overflow:visible; }
}
`;
