// Counts clicks. No cookies, names, form answers or puzzle choices are sent.
window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};
// Page addresses are counted without anything after ? or #, and referring sites by site name only.
va('beforeSend',e=>{const u=new URL(e.url);return{...e,url:u.origin+u.pathname}});
try{const r=document.referrer;if(r)Object.defineProperty(document,'referrer',{value:new URL(r).origin+'/',configurable:true})}catch{}
(()=>{const L=[['calendar.app.google','Booking click'],['pagnqn2IlbhHacbD2','Reach out click'],['pagQCCQ1EXtXwrQ2L','Roadmap click'],['pagVW76znuLEiJvRT','Speaking click'],['tel:','Phone click'],['mailto:','Email click']];
document.addEventListener('click',e=>{const a=e.target.closest('a,button');if(!a)return;const h=a.getAttribute('href')||'',m=L.find(x=>h.includes(x[0])),n=m?m[1]:'';if(n)va('event',{name:n});},true)})();
