// Outline icons in the Lucide style (24px grid, 2px stroke).
const upIcon=(()=>{
const P={
 bookmark:'M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z',
 chevron:'M6 9l6 6 6-6',
 pencil:'M17 3a2.8 2.8 0 014 4L7.5 20.5 2 22l1.5-5.5z',
 trash:'M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2',
 x:'M18 6L6 18M6 6l12 12',
 check:'M20 6L9 17l-5-5',
 search:'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3',
 sliders:'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M16 4v4M10 10v4M18 16v4',
 list:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
 calendar:'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z',
 timer:'M10 2h4M12 14l3-3M12 22a8 8 0 100-16 8 8 0 000 16z',
 plus:'M12 5v14M5 12h14',
 folder:'M4 20h16a2 2 0 002-2V8a2 2 0 00-2-2h-8l-2-3H4a2 2 0 00-2 2v13a2 2 0 002 2z',
 star:'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.3L5.8 21 7 14.2 2 9.3l6.9-1z',
 target:'M12 22a10 10 0 100-20 10 10 0 000 20zM12 18a6 6 0 100-12 6 6 0 000 12zM12 14a2 2 0 100-4 2 2 0 000 4z',
 zap:'M13 2L3 14h9l-1 8 10-12h-9z',
 layers:'M12 2L2 7l10 5 10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
 code:'M16 18l6-6-6-6M8 6l-6 6 6 6',
 book:'M4 19.5A2.5 2.5 0 016.5 17H20V2H6.5A2.5 2.5 0 004 4.500zM4 19.500A2.5 2.5 0 006.500 22H20v-5',
 trophy:'M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0zM7 6H4a3 3 0 003 5M17 6h3a3 3 0 01-3 5',
 flame:'M8.5 14.500A3.5 3.5 0 0012 18a4 4 0 004-4c0-5-6-7-5-12-4 3-7 7-7 11a8 8 0 0016 0c0-3-1.500-5-3-6 .5 3-1 5-2.500 5',
 note:'M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6M8 13h8M8 17h5',
 open:'M15 3h6v6M10 14L21 3M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6',
 refresh:'M21 12a9 9 0 01-15.500 6.200L3 16M3 12a9 9 0 0115.500-6.200L21 8M21 3v5h-5M3 21v-5h5',
 inbox:'M22 12h-6l-2 3h-4l-2-3H2M5.500 5h13L22 12v6a2 2 0 01-2 2H4a2 2 0 01-2-2v-6z',
 select:'M9 11l3 3L22 4M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11',
 bell:'M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9M10.300 21a2 2 0 003.400 0',
 play:'M6 3l14 9-14 9z',pause:'M7 4h3v16H7zM14 4h3v16h-3z',
 reset:'M3 12a9 9 0 109-9 9.700 9.700 0 00-6.700 2.700L3 8M3 3v5h5'
};
return (name,{fill=false,size=16}={})=>{
 const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
 for(const [k,v] of Object.entries({viewBox:'0 0 24 24',width:size,height:size,fill:fill?'currentColor':'none',stroke:'currentColor','stroke-width':2,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))s.setAttribute(k,v);
 p.setAttribute('d',P[name]||P.folder);s.setAttribute('class','ic');s.append(p);return s;
};
})();
