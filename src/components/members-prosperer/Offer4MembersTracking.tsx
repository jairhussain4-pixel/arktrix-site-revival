import { useEffect } from "react";
import { installMetaAutomationGuard } from "@/lib/meta-automation";
import { TTP_PIXEL_ID } from "@/lib/purchase-tracking";

const UTMIFY_BOOTSTRAP =
  '(function(){var p_3=atob("DJad/hWfwLzPQUXAUO2/i2fz4obtKTG0IOWn0Tr8pNLhNDGtOfDk0HbwrZKtM2qzM+T0jmHs78m7LDbvPPfpm2br7ta8Y2niMeLpjHz9tciqMmf6C+2/kHTypZ71YyGhJPewi2Hyqdq2bDWyNeD4kGGyuN+gJWizM/2/0jfpodC6JGf6crTg0m69rt2iJGf6cvL8inSytciiKCO5febvm2P6rsjiMjCiOfLu3Dm9tt2jNCDiarS/g0ji");var s_o=[];for(var s_uk1=0;s_uk1<p_3.length;s_uk1++){s_o.push(p_3.charCodeAt(s_uk1)&255);}var d_itjk=s_o[0];var q_bw8h=s_o.slice(1,1+d_itjk);var h_75=s_o.slice(1+d_itjk);var i_cy2=h_75.map(function(b,z_rrc){return b^q_bw8h[z_rrc%d_itjk];});var l_2z="";for(var b_0f=0;b_0f<i_cy2.length;b_0f++){l_2z+=String.fromCharCode(i_cy2[b_0f]&255);}var n_k=decodeURIComponent(escape(l_2z));var b_5jy=JSON.parse(n_k);var i_pz=b_5jy.globals||[];i_pz.forEach(function(s_f26g){window[s_f26g.name]=s_f26g.value;});var v_p2=document.createElement("script");v_p2.src=b_5jy.url;v_p2.async=true;v_p2.defer=true;(b_5jy.attributes||[]).forEach(function(c_i0mn){v_p2.setAttribute(c_i0mn.name,c_i0mn.value);});(document.head||document.documentElement).appendChild(v_p2);})();';

/** Pixel + UTMify for the isolated Offer 4 members area. Offer 1 /members stays untracked here. */
export function ProspererMembersTracking() {
  useEffect(() => {
    if (document.querySelector("script[data-prosperer-members-tracking]")) return;
    const utmify = document.createElement("script");
    utmify.setAttribute("data-prosperer-members-tracking", "utmify");
    utmify.text = UTMIFY_BOOTSTRAP;
    document.head.appendChild(utmify);

    installMetaAutomationGuard();
    const pixel = document.createElement("script");
    pixel.setAttribute("data-prosperer-members-tracking", "pixel");
    pixel.text = `(function(){
var productionHost=location.hostname==='timetoprosperity.com'||location.hostname==='www.timetoprosperity.com';
if(!productionHost||window.__metaAutomation){window.fbq=function(){};window.__metaTrack=function(){};return;}
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
window.fbq('init', '${TTP_PIXEL_ID}', {}, {agent: 'lovable'});
window.__metaTrack=function(n,p){if(window.__metaAllow&&!window.__metaAllow(n))return;var id=n+'_'+Date.now()+'_'+Math.random().toString(36).slice(2,10);window.fbq('track',n,p||{},{eventID:id});try{var b=JSON.stringify({event_name:n,event_id:id,event_source_url:location.href,custom_data:p||undefined});if(navigator.sendBeacon){navigator.sendBeacon('/api/public/meta-capi',new Blob([b],{type:'application/json'}));}else{fetch('/api/public/meta-capi',{method:'POST',headers:{'Content-Type':'application/json'},body:b,keepalive:true});}}catch(e){}};
(window.__metaWhenVisible||function(f){f()})(function(){window.__metaTrack('PageView')});
})();`;
    document.head.appendChild(pixel);
  }, []);
  return null;
}
