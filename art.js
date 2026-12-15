const $=id=>document.getElementById(id);
const icons={
 route:'<circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="6" r="2.5"/><path d="M7.5 18H17a3 3 0 0 0 0-6H7a3 3 0 0 1 0-6h9.5"/>',
 standard:'<path d="M12 1v4M3 5h18M6 5v13l6-2 6 2V5M12 16v7"/><path d="m12 8 2 2.5-2 2.5-2-2.5Z" fill="currentColor" stroke-width="1"/>',
 flag:'<path d="M5 22V3m0 1c6-5 8 5 15 0v10c-7 5-9-5-15 0"/>',
 book:'<path d="M12 6C8 3 4 4 2 4.7v14C5 18 8 17 12 20c4-3 7-2 10-1.3v-14C20 4 16 3 12 6v14"/>',
 layers:'<path d="M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
 info:'<circle cx="12" cy="12" r="9.4"/><path d="M11 11h1v5m-1 0h2m-1-9v.5"/>',
 full:'<path d="M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6"/>',
 exit:'<path d="M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6"/>',
 focus:'<circle cx="12" cy="12" r="7.7"/><circle cx="12" cy="12" r="2.6"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>',
 restart:'<path d="M3 10a9 9 0 1 1 1.1 7M3 4v6h6"/>',
 up:'<path d="M5 15l7-7 7 7"/>',down:'<path d="M5 9l7 7 7-7"/>',
 left:'<path d="M15 5l-7 7 7 7"/>',right:'<path d="M9 5l7 7-7 7"/>',
 x:'<path d="M5 5l14 14M19 5L5 19"/>',
 plus:'<path d="M4 12h16M12 4v16"/>',minus:'<path d="M4 12h16"/>',
 pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
 link:'<path d="m10 14 4-4M8 10l-3 3a4.25 4.25 0 0 0 6 6l3-3m-4-8 3-3a4.25 4.25 0 1 1 6 6l-3 3"/>',
 external:'<path d="M13 4h7v7M10 14L20 4M10 6H4v14h14v-6"/>',
 edit:'<path d="M3 21l5-1L21 7l-4-4L4 16zM14 6l4 4"/>',
 play:'<path fill="currentColor" stroke="none" d="M6 4q0-2 2-1l13 8q1.5 1 0 2L8 21q-2 1-2-1z"/>',
 pause:'<path fill="currentColor" stroke="none" d="M5 4h5v16H5zM14 4h5v16h-5z"/>',
 back:'<path stroke-width="2.2" d="M5 5v14"/><path fill="currentColor" d="M19 5L9 12l10 7z"/>',
 forward:'<path stroke-width="2.2" d="M19 5v14"/><path fill="currentColor" d="M5 5l10 7-10 7z"/>'
};
const icon=name=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+icons[name]+'</svg>';
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon);
function compass(){
 let s='<svg viewBox="-53 -65 106 120" fill="none" stroke="currentColor" stroke-width=".8"><circle r="36"/><circle r="32"/><circle r="22"/><text y="-50" fill="currentColor" stroke="none" text-anchor="middle" font-family="Baskerville,serif" font-size="15">N</text>';
 for(let a=0;a<360;a+=5)s+='<path d="M0 -36V-'+(a%15?34:31)+'" transform="rotate('+a+')"/>';
 for(let a=0;a<8;a++){
   const d=a<4?28:46,w=a<4?3.8:6;
   s+='<g transform="rotate('+(a*90+(a<4?45:0))+')"><path fill="#fff4da" d="M0 -'+d+'L'+w+' -'+w+'L0 0L-'+w+' -'+w+'Z"/><path fill="currentColor" d="M0 -'+d+'V0L-'+w+' -'+w+'Z"/></g>';
 }
 $('compass').innerHTML=s+'<circle r="4" fill="#f7dfae"/><circle r="2" fill="currentColor"/></svg>';
}
compass();
