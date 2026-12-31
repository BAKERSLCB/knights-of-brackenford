// The clerk keeps the account beside the hall, with the papers below it on a narrow phone.
export const RANSOM_CSS = `
.kl.rd {
  --oak:#39212b; --cream:#ffefc5; --wine:#632f36; --paper:#edd39c;
  background: repeating-linear-gradient(90deg,#211622 0 16px,#241722 16px 32px);
  grid-template-rows: auto minmax(0,1fr); padding-bottom: var(--b); line-height:1.28;
}
.kl.rd[hidden] {display:none}
.rd > header,.rd-stage { width:min(100%, 980px); margin:auto }
.rd > header { margin:0 auto; display:flex; align-items:center; gap:8px; padding:5px 10px 6px;
  background:#301e2a; border-bottom:3px solid #885341; box-shadow:0 2px #140f19 }
.rd h1,.rd h2 { font-size:clamp(24px,3.3vw,34px); line-height:1; color:var(--gold) }
.rd > header p { color:#dec4bd; font-size:12px; margin-top:1px }
.rd-when { margin-right:auto; padding-left:12px; border-left:1px solid #856157 }
.rd .rd-when p { color:var(--cream) }
.rd button,.rd select,.rd input { font:600 14px/1.15 Inter,system-ui,sans-serif; background:var(--wine);
  color:var(--cream); box-shadow:inset 0 -3px #381a26; border:1px solid #ab7050; border-radius:5px;
  min-height:44px; padding:4px 7px; touch-action:manipulation }
.rd button { transition:none }
.rd select,.rd input { background:#32202d; min-width:0; font-size:16px }
.rd select { flex:1 }
.rd button:disabled { opacity:.64 }
.rd button.rd-gold { background:#ffc856; border-color:#ffe6a7; color:#362118; box-shadow:inset 0 -3px #bc7425 }
.rd button.rd-wait { background:#3b2836; color:#f7d49e; box-shadow:inset 0 -3px #28111e }
.rd-stage { min-height:0; height:100%; display:grid; grid-template-columns:minmax(180px, 37%) minmax(0,1fr);
  align-items:safe center; overflow:auto; overscroll-behavior:contain; gap:14px; padding:9px 14px }
.rd-stage:focus { outline:none }
.rd-stage > * { min-width:0 }
.rd-sides,.rd-scene,.rd-options { display:flex; flex-direction:column; gap:9px }
.rd-team { text-align:center; padding:4px 0; background:linear-gradient(90deg, transparent 0%,var(--cloth) 50%,transparent 100%);
  text-shadow:1px 1px 2px #180e1d,-1px 0 2px #180e1d }
.rd-team h2 { color:#fff3cb; font-size:clamp(21px,3vw,28px) }
.rd-team p { font-size:13px }
.rd-faces { display:flex; justify-content:center; gap:3px; margin:3px auto }
.rd-faces figure { width:min(23%,14dvh); background:#2d1924; border:1px solid #a76d48 }
.rd-faces img { display:block; width:100%; aspect-ratio:1; object-fit:cover; background:#c6a173 }
.rd-faces figcaption { font-size:12px; color:#ffdf91; padding:1px 0 }
.rd-options { gap:10px }
.rd-fields,.rd-fields label,.rd-money { display:flex; gap:7px; align-items:center; justify-content:space-between }
.rd-fields input { width:6.4em }
.rd-paper { padding:10px 14px; background:linear-gradient(110deg, #f1dca5 0%,#f8eabe 65%,#edcf92); color:#382330;
  border:2px solid #ba8751; border-radius:2px; box-shadow:inset 0 0 0 2px #fadd9d, 0 3px #110b15; }
.rd-paper h2 { color:#6e2824; margin-bottom:5px }
.rd-paper p { font-size:clamp(14px,1.9vw,18px) }
.rd-paper p + p { margin-top:6px }
.rd-actions { display:grid; grid-template-columns:1fr 1fr; gap:6px }
.rd-actions > :only-child,.rd-actions > :first-child:nth-last-child(2):has(+ .rd-wait),.rd-actions .rd-wait { grid-column:1 / -1 }
.rd-scene { align-items:center; text-align:center; gap:4px }
.rd-scene canvas { display:block; width:min(100%,52dvh); height:auto; border:2px solid #a06741; box-shadow:0 3px #130f18 }
.rd-scene h2 { margin-top:4px }
.rd .rd-soft { color:#e1c0af }
.rd .rd-due { color:#ffd370; font-weight:700 }
.rd-sum { color:#77362b; font-weight:700 }
.rd-ledger { grid-column:1 / -1; align-self:start; padding:6px 16px }
.rd-ledger ol { padding:0; list-style:none }
.rd-ledger li { padding:8px 0; border-top:1px solid #78504a }
.rd-ledger li p { color:#f2cf8e }
@media (max-height:360px), (max-width:710px) {
  .rd > header { padding:3px 6px 4px; gap:5px }
  .rd > header p { font-size:11px }
  .rd-when { padding-left:6px }
  .rd-stage { gap:8px; padding:5px 8px }
  .rd button { font-size:13px; padding:3px 5px }
  .rd-options,.rd-sides { gap:6px }
  .rd-actions { gap:5px }
  .rd-paper { padding:6px 9px }
  .rd-paper h2 { margin-bottom:3px; font-size:23px }
  .rd-scene { gap:2px }
  .rd-scene h2 { margin-top:2px }
  .rd-scene canvas { width:min(100%,45dvh) }
  .rd-money { font-size:12px; gap:3px }
  .rd-team p { font-size:12px }
  .rd-team { padding:2px 0 }
  .rd-faces figure { width:min(23%,13.5dvh) }
  .rd-faces figcaption { font-size:11px }
  .rd-fields { gap:4px }
  .rd-fields input { width:5.8em }
}
@media (max-width:510px) {
  .rd-stage { grid-template-columns:1fr; align-content:safe center }
  .rd > header { flex-wrap:wrap }
  .rd-when { flex:1 }
  .rd-sides { flex-direction:row; justify-content:center }
  .rd-team { flex:1; min-width:0 }
  .rd-faces { gap:1px }
  .rd-faces figcaption { font-size:10px }
  .rd-scene canvas { width:144px }
}
`;
