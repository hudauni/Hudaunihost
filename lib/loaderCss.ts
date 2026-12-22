// বিলাসবহুল লোডিং অ্যানিমেশন: শুরুর পর্দা (layout.tsx) ও সব পাতার HudaSpinner একই ডিজাইন ব্যবহার করে
export const LOADER_CSS = `
.hl{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;color:#fff}
.hl-st{position:absolute;inset:-90px -70px;pointer-events:none}
.hl-st i{position:absolute;width:3px;height:3px;border-radius:50%;background:#fde68a;box-shadow:0 0 6px #f5c542;opacity:0;animation:hltw 3.2s ease-in-out infinite}
.hl-emb{position:relative;width:132px;height:132px;margin-bottom:14px}
.hl-emb svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.hl-s1{transform-origin:66px 66px;animation:hlrot 22s linear infinite}
.hl-s2{transform-origin:66px 66px;animation:hlrot 14s linear infinite reverse}
.hl-core{position:absolute;inset:36px;border-radius:50%;background:radial-gradient(circle,rgba(245,197,66,.5),rgba(245,197,66,0) 70%);animation:hlpulse 2.2s ease-in-out infinite}
.hl-ring{position:absolute;inset:4px;border-radius:50%;border:3px solid transparent;border-top-color:#f1d78a;border-right-color:rgba(241,215,138,.3);animation:hlrot 1.3s linear infinite;filter:drop-shadow(0 0 6px rgba(241,215,138,.65))}
.hl-orb{position:absolute;inset:-8px;animation:hlrot 5s linear infinite}
.hl-orb.b{inset:12px;animation-duration:3.4s;animation-direction:reverse}
.hl-orb b{position:absolute;top:-3px;left:50%;width:6px;height:6px;margin-left:-3px;border-radius:50%;background:#fde68a;box-shadow:0 0 9px #f5c542}
.hl-orb.b b{background:#22d3ee;box-shadow:0 0 9px #22d3ee;width:5px;height:5px}
.hl-nm{font:italic 700 27px/1.2 serif;background:linear-gradient(100deg,#fff 34%,#f6dc8c 47%,#fff 60%);background-size:260% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent;animation:hlshine 2.6s linear infinite}
.hl-nm i{-webkit-text-fill-color:#22d3ee;color:#22d3ee}
.hl-ar{font:400 19px/1.5 serif;color:#fde68a;margin-top:4px;opacity:.92;text-shadow:0 0 12px rgba(245,197,66,.4)}
.hl-bar{width:150px;height:3px;border-radius:3px;background:rgba(255,255,255,.1);overflow:hidden;margin-top:12px}
.hl-bar span{display:block;width:42%;height:100%;border-radius:3px;background:linear-gradient(90deg,transparent,#f5c542,transparent);animation:hlbar 1.5s ease-in-out infinite}
.hl-tips{position:relative;height:20px;width:270px;margin-top:14px;font-size:12.5px;color:rgba(253,230,138,.85)}
.hl-tips span{position:absolute;left:0;right:0;opacity:0;animation:hltip 9s infinite}
.hl-tips span:nth-child(2){animation-delay:3s}.hl-tips span:nth-child(3){animation-delay:6s}
@keyframes hlrot{to{transform:rotate(360deg)}}
@keyframes hlpulse{0%,100%{opacity:.55;transform:scale(.9)}50%{opacity:1;transform:scale(1.08)}}
@keyframes hlshine{0%{background-position:130% 0}100%{background-position:-130% 0}}
@keyframes hlbar{0%{transform:translateX(-120%)}100%{transform:translateX(320%)}}
@keyframes hltw{0%,100%{opacity:0;transform:scale(.4)}50%{opacity:1;transform:scale(1.5)}}
@keyframes hltip{0%{opacity:0;transform:translateY(6px)}7%,27%{opacity:1;transform:none}34%,100%{opacity:0;transform:translateY(-6px)}}
`;

const STARS = [[8,12,0],[88,8,.6],[20,78,1.2],[92,70,.3],[50,4,1.8],[4,46,2.2],[96,40,1.5],[60,94,.9],[34,22,2.6],[74,30,2.0]]
  .map(([x, y, d]) => `<i style="left:${x}%;top:${y}%;animation-delay:${d}s"></i>`).join('');

export const LOADER_MARKUP = `<div class="hl"><div class="hl-st">${STARS}</div>
<div class="hl-emb">
<div class="hl-core"></div>
<svg viewBox="0 0 132 132" fill="none" stroke="#f1d78a" stroke-width="1.2">
<g class="hl-s1"><rect x="26" y="26" width="80" height="80" rx="3" opacity=".75"/><rect x="26" y="26" width="80" height="80" rx="3" transform="rotate(45 66 66)" opacity=".75"/></g>
<g class="hl-s2" stroke="#22d3ee" opacity=".55"><rect x="38" y="38" width="56" height="56" rx="2"/><rect x="38" y="38" width="56" height="56" rx="2" transform="rotate(45 66 66)"/></g>
<path d="M70 50a17 17 0 1 0 0 32a13.5 13.5 0 1 1 0-32z" fill="#f5c542" stroke="none"/>
</svg>
<div class="hl-ring"></div><div class="hl-orb"><b></b></div><div class="hl-orb b"><b></b></div>
</div>
<div class="hl-nm">Huda <i>Uni</i></div>
<div class="hl-ar">بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>
<div class="hl-bar"><span></span></div>
<div class="hl-tips"><span>লোড হচ্ছে…</span><span>আপনার শেখার যাত্রা শুরু হচ্ছে</span><span>একটু অপেক্ষা করুন, প্রায় হয়ে গেছে</span></div></div>`;
