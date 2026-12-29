/* Serenestudio site content loader v1
   讀取 admin（Google Sheet）內容，更新：公告、折扣卡、A–Z 韓網、收費表、運費、首頁 Q&A。
   讀唔到就保留頁面原本內容。 */
(function(){
  var API='https://script.google.com/macros/s/AKfycbyBudNL0OUu8jUHX_y0U8pJCpyplzY48WGvvw1xjh0IsRcL8anRoLYcLakirSf8nkEq/exec?api=content';
  var KEY='serene_content_v1', TTL=5*60*1000;
  var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function $(s,r){return (r||document).querySelector(s);}
  function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));}
  function num(n){return Number(n||0).toLocaleString('en-US');}
  function lang(){try{return localStorage.getItem('serene_lang')==='en'?'en':'zh';}catch(e){return 'zh';}}
  function safeLink(u){return /^https:\/\//i.test(u||'')?u:'';}
  function endParts(end){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(end||'');return m?{y:+m[1],m:+m[2],d:+m[3]}:null;}
  function endZh(end){var p=endParts(end);return p?('至 '+p.m+' 月 '+p.d+' 日'):'';}
  function endEn(end){var p=endParts(end);return p?('Until '+MON[p.m-1]+' '+p.d):'';}

  function setLink(a,u){if(!a)return;var l=safeLink(u);if(l){a.href=l;a.style.display='';}else{a.removeAttribute('href');a.style.display='none';}}
  function logoHtml(box,logo,brand){
    if(!box)return;
    box.classList.remove('dark');
    if(logo){
      box.innerHTML='<img src="images/brands/'+esc(logo)+'" alt="'+esc(brand)+'" loading="lazy">';
      var img=box.querySelector('img');
      img.onerror=function(){this.outerHTML='<span class="wm">'+esc(brand)+'</span>';};
    }else{box.innerHTML='<span class="wm">'+esc(brand)+'</span>';}
  }
  function setLastText(el,txt){ /* 保留 icon，只換最後一段文字 */
    if(!el)return;var n=el.lastChild;
    if(n&&n.nodeType===3){n.nodeValue=txt;}else{el.appendChild(document.createTextNode(txt));}
  }
  function bi(el,zh,en,L){if(!el)return;el.setAttribute('data-zh',zh);el.setAttribute('data-en',en||zh);el.textContent=(L==='en'&&en)?en:zh;}
  function activeCat(){var t=$('.cat-tab.active');var m=t&&/filterCategory\('([^']+)'/.exec(t.getAttribute('onclick')||'');return {btn:t,cat:m?m[1]:'all'};}
  function reFilter(){try{var a=activeCat();if(typeof filterCategory==='function'&&a.btn){filterCategory(a.cat,a.btn);}}catch(e){}}

  /* ---------- 公告 ---------- */
  function renderNews(d){
    if(!d.news||typeof window.sereneAnnounceInit!=='function')return;
    var list=d.news.map(function(n){return {text:n.text,link:safeLink(n.link)};});
    var ver='cms-'+list.map(function(n){return n.text+'|'+n.link;}).join('#').length+'-'+(list[0]?list[0].text.length:0)+'-'+list.length;
    var h=0,s=JSON.stringify(list);for(var i=0;i<s.length;i++){h=(h*31+s.charCodeAt(i))|0;}
    window.sereneAnnounceInit(list,'cms-'+(h>>>0).toString(36));
  }

  /* ---------- 折扣卡（公開頁 korea-intel） ---------- */
  function renderDealsPublic(d){
    var track=$('#dealsTrack');if(!track||!d.deals||!d.deals.length)return;
    var tpl=$('article.deal',track);if(!tpl)return;
    var frag=document.createDocumentFragment();
    d.deals.forEach(function(x){
      var c=tpl.cloneNode(true);
      var b=$('.deal-badge',c);if(b){b.textContent=x.badge||'';b.style.display=x.badge?'':'none';}
      logoHtml($('.deal-logo-box',c),x.logo,x.brand);
      var br=$('.deal-brand',c);if(br)br.textContent=x.brand||'';
      var t=$('.deal-title',c);if(t)t.textContent=x.title_zh||'';
      var p=$('.deal-desc',c);if(p)p.textContent=x.desc_zh||'';
      setLastText($('.deal-foot .time',c),endZh(x.end));
      setLink($('.deal-foot a',c),x.link);
      frag.appendChild(c);
    });
    $$('article.deal',track).forEach(function(n){n.remove();});
    track.appendChild(frag);
  }

  /* ---------- 折扣卡（會員頁 intel） ---------- */
  function countText(el,L){
    var ms=new Date(el.getAttribute('data-end'))-new Date(),days=Math.ceil(ms/86400000);
    el.classList.remove('ended');
    if(ms<=0){el.textContent=L==='en'?'Ended':'已完結';el.classList.add('ended');}
    else if(days<=1){el.textContent=L==='en'?'Last day':'最後一日';}
    else{el.textContent=L==='en'?(days+' days left'):('剩餘 '+days+' 日');}
  }
  function renderDealsMember(d){
    var box=$('#dealsCarousel');if(!box||!d.deals||!d.deals.length)return;
    var tpl=$('.deal-card',box);if(!tpl)return;var L=lang();
    var frag=document.createDocumentFragment();
    d.deals.forEach(function(x){
      var c=tpl.cloneNode(true);
      var b=$('.deal-badge',c);if(b){b.textContent=x.badge||'';b.style.display=x.badge?'':'none';}
      logoHtml($('.deal-logo',c),x.logo,x.brand);
      var br=$('.deal-brand',c);if(br)br.textContent=x.brand||'';
      bi($('.deal-title',c),x.title_zh||'',x.title_en,L);
      bi($('.deal-desc',c),x.desc_zh||'',x.desc_en,L);
      bi($('.deal-time span[data-zh]',c),endZh(x.end),endEn(x.end),L);
      var cnt=$('.deal-count',c);
      if(cnt){if(x.end){cnt.setAttribute('data-end',x.end+'T23:59:59+08:00');countText(cnt,L);cnt.style.display='';}else{cnt.style.display='none';}}
      setLink($('.btn-go',c),x.link);
      frag.appendChild(c);
    });
    $$('.deal-card',box).forEach(function(n){n.remove();});
    box.appendChild(frag);
  }

  /* ---------- A–Z 韓網 ---------- */
  function catLabel(cat){
    var t=$('.cat-tab[onclick*="\''+cat+'\'"]');
    return t?t.innerHTML:esc(cat);
  }
  function renderSitesPublic(d){
    var ul=$('#brandList');if(!ul||!d.sites||!d.sites.length)return;
    var tpl=$('li.brand-row',ul);if(!tpl)return;
    var frag=document.createDocumentFragment();
    d.sites.forEach(function(x){
      var c=tpl.cloneNode(true);
      c.setAttribute('data-category',x.category);c.hidden=false;
      logoHtml($('.blogo',c),x.logo,x.name);
      var h=$('h4',c);if(h)h.textContent=x.name||'';
      var p=$('p',c);if(p)p.textContent=x.desc_zh||'';
      var cat=$('.cat',c);if(cat)cat.innerHTML=catLabel(x.category);
      setLink($(':scope > a',c),x.link);
      frag.appendChild(c);
    });
    $$('li.brand-row',ul).forEach(function(n){n.remove();});
    ul.appendChild(frag);reFilter();
  }
  function renderSitesMember(d){
    var list=$('#brandList');if(!list||!d.sites||!d.sites.length)return;
    var tpl=$('.brand-item',list);if(!tpl)return;var L=lang();
    var frag=document.createDocumentFragment();
    d.sites.forEach(function(x){
      var c=tpl.cloneNode(true);
      c.setAttribute('data-category',x.category);c.style.display='';
      logoHtml($('.brand-logo',c),x.logo,x.name);
      var h=$('.brand-info h4',c);if(h)h.textContent=x.name||'';
      bi($('.brand-info p',c),x.desc_zh||'',x.desc_en,L);
      setLink($('.brand-link',c),x.link);
      frag.appendChild(c);
    });
    $$('.brand-item',list).forEach(function(n){n.remove();});
    list.appendChild(frag);
    var cat=activeCat().cat,n=0;
    $$('.brand-item',list).forEach(function(it){var on=cat==='all'||it.getAttribute('data-category')===cat;it.style.display=on?'flex':'none';if(on)n++;});
    var es=$('#emptyState');if(es)es.style.display=n?'none':'block';
  }

  /* ---------- 收費 / 運費 ---------- */
  function fees(d){return (d.fees||[]).filter(function(f){return f.krw>0;}).sort(function(a,b){return a.min_qty-b.min_qty;});}
  function renderPricing(d){
    var F=fees(d),S=d.shipping;
    if(F.length)window.SERENE_FEES=F;
    if(S&&S.first_hkd>0)window.SERENE_SHIP=S;
    if(d.rate>=50&&d.rate<=500){window.SERENE_RATE=d.rate;var er=document.getElementById('exchangeRate');if(er)er.value=d.rate;}
    var tables=$$('table.ptable');
    tables.forEach(function(t){
      var cap=(t.caption&&t.caption.textContent)||'';
      if(/手續費/.test(cap)&&F.length){
        $$('tr',t).forEach(function(r){r.remove();});
        var body=t.tBodies[0]||t.appendChild(document.createElement('tbody'));
        F.forEach(function(f,i){
          var tr=document.createElement('tr');if(i===F.length-1&&F.length>1)tr.className='best';
          tr.innerHTML='<td>'+esc(f.label)+'</td><td>₩'+num(f.krw)+'</td>';body.appendChild(tr);
        });
      }
      if(/運費/.test(cap)&&window.SERENE_SHIP){
        var rows=$$('tr',t);
        if(rows[0])rows[0].lastElementChild.textContent='HK$'+num(S.first_hkd);
        if(rows[1])rows[1].lastElementChild.textContent='HK$'+num(S.extra_hkd);
      }
    });
    if(S&&S.note){
      $$('p.small').forEach(function(p){if(/本地派送/.test(p.textContent)){p.innerHTML=esc(S.note).replace(/\[[^\]]*\]/g,function(m){return '<span class="todo">'+m+'</span>';});}});
    }
    /* 首頁三格摘要 */
    var t=$$('.t-item');
    if(t.length>=2){
      if(F.length){var b0=$('b',t[0]),s0=$('span',t[0]);if(b0)b0.textContent='₩'+num(F[0].krw);
        if(s0&&F.length>1)s0.innerHTML='／件手續費<br>多買低至 ₩'+num(F[F.length-1].krw);}
      if(window.SERENE_SHIP){var b1=$('b',t[1]),s1=$('span',t[1]);if(b1)b1.textContent='HK$'+num(S.first_hkd);
        if(s1)s1.innerHTML='首 0.5kg 國際運費<br>之後每 0.5kg HK$'+num(S.extra_hkd);}
    }
    /* 會員計算機說明文字 */
    if(window.SERENE_SHIP){
      $$('[data-zh^="國際運費：首重"]').forEach(function(el){
        bi(el,'國際運費：首重 0.5kg HKD $'+num(S.first_hkd)+'，續重每 0.5kg HKD $'+num(S.extra_hkd)+' (不足 0.5kg 當 0.5kg 計算)',
          "Int'l Shipping: First 0.5kg HKD $"+num(S.first_hkd)+', additional 0.5kg HKD $'+num(S.extra_hkd),lang());
      });
    }
    /* 重新計一次計算機 */
    if(typeof window.calculate==='function'){try{window.calculate();}catch(e){}}
    var ev;$$('input[type=number]').slice(0,1).forEach(function(i){try{ev=new Event('input',{bubbles:true});i.dispatchEvent(ev);}catch(e){}});
  }

  /* ---------- 首頁封面輪播 ---------- */
  function imgSrc(v){v=v||'';return /^https:\/\/[^\s"'<>]+$/.test(v)||/^[a-z0-9_\/-]+\.(jpg|jpeg|png|webp)$/i.test(v)?v:'';}
  function renderCover(d){
    var root=$('#coverCarousel'),c=d.cover;if(!root||!c)return;
    var cap=root.parentNode&&$('.caption',root.parentNode);
    if(cap&&c.title)cap.textContent='— '+c.title;
    var slides=(c.slides||[]).filter(function(s){return imgSrc(s.img);}).slice(0,5);
    if(!slides.length)return;
    var track=$('.cc-track',root),dots=$('.cc-dots',root);if(!track)return;
    track.innerHTML=slides.map(function(s,k){
      var img='<img src="'+esc(imgSrc(s.img))+'" alt="'+esc(s.alt)+'" width="1080" height="1350"'+(k?' loading="lazy"':'')+'>';
      var cls='cc-slide'+(k?'':' is-active'),l=safeLink(s.link);
      return l?'<a class="'+cls+'" href="'+esc(l)+'" target="_blank" rel="noopener">'+img+'</a>':'<div class="'+cls+'">'+img+'</div>';
    }).join('');
    if(dots)dots.innerHTML=slides.map(function(s,k){return '<button type="button"'+(k?'':' class="is-active"')+' aria-label="第 '+(k+1)+' 張"></button>';}).join('');
    var many=slides.length>1;
    $$('.cc-arrow',root).forEach(function(b){b.style.display=many?'':'none';});
    if(dots)dots.style.display=many?'':'none';
    if(typeof window.sereneCoverInit==='function')window.sereneCoverInit();
  }

  /* ---------- 首頁 Q&A ---------- */
  function renderFaq(d){
    var box=$('.faq');if(!box||!d.faq||!d.faq.length)return;
    box.innerHTML=d.faq.map(function(f){
      var a=esc(f.a).replace(/\n/g,'<br>');
      return '<details><summary>'+esc(f.q)+'</summary><p'+(/^\[/.test(f.a||'')?' class="todo"':'')+'>'+a+'</p></details>';
    }).join('');
  }

  function render(d){
    window.SERENE_CONTENT=d;
    [renderNews,renderCover,renderDealsPublic,renderDealsMember,renderSitesPublic,renderSitesMember,renderPricing,renderFaq]
      .forEach(function(fn){try{fn(d);}catch(e){if(window.console)console.warn('[site-content]',fn.name,e);}});
  }
  function load(){
    try{var c=JSON.parse(sessionStorage.getItem(KEY)||'null');if(c&&c.d&&Date.now()-c.t<TTL){render(c.d);return;}}catch(e){}
    if(!window.fetch)return;
    fetch(API).then(function(r){return r.json();}).then(function(d){
      if(!d||!d.version)return;
      try{sessionStorage.setItem(KEY,JSON.stringify({t:Date.now(),d:d}));}catch(e){}
      render(d);
    }).catch(function(e){if(window.console)console.warn('[site-content] 用返頁面原本內容',e);});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',load);else load();
})();
