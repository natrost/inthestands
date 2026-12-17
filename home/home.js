/* In the Stands — homepage scripts. Served from jsDelivr pinned to a commit; see README.
   Edit content and structure on Home in Webflow Designer. */

(function(){
var root=document.getElementById('hp26');if(!root)return;
var H=document.documentElement;H.classList.add('hp26-page');
function clamp(v){return v<0?0:v>1?1:v}
function ease(t){return t*t*(3-2*t)}
function esc(s){return String(s||'').replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

/* teams from the nav mega menu */
var teams=[];
document.querySelectorAll('.nav26_center > .subheader_dropdown_wrapper').forEach(function(w){
  var lgEl=w.querySelector('.nav26_league_text');var lg=lgEl?lgEl.textContent.trim():'';
  w.querySelectorAll('a.megamenu_team_wrapper').forEach(function(a){
    var n=a.querySelector('.megamenu_team_name'),f=a.querySelector('.megamenu_team_field');
    var cols=[].map.call(a.querySelectorAll('.megamenu_teamcolor'),function(c){return c.style.backgroundColor});
    teams.push({lg:lg,name:n?n.textContent.trim():'',field:f?f.textContent.trim():'',href:a.getAttribute('href'),cols:cols});
  });
});
['MLB','MLS','NWSL'].forEach(function(lg){
  var c=teams.filter(function(t){return t.lg===lg}).length,el=root.querySelector('[data-hp26-count="'+lg+'"]');
  if(c&&el)el.textContent=c+' '+lg+(lg==='MLB'?' ballparks':' stadiums');
  var circle=root.querySelector('.hp26_col[data-lg="'+lg+'"] .hp26_circle');
  if(c&&circle){circle.setAttribute('data-count',String(c));circle.setAttribute('aria-label',lg+' — '+c+' stadium guides');}
});

/* hero: a random stadium photo per league on every load */
var POOL={"MLB":[["5d4259bb02c753435462c928/670587debc6072ac1615e500_66611e474892481852121aff_5e54c208b566216e5d1d0090_diamondbacks_img_1c.webp","Chase Field"],["5d4259bb02c753435462c928/69c4794ee6388292da9b31a6_athletics.jpg","Sutter Health Park"],["5d4259bb02c753435462c928/67058c5da7c0194fea84a05f_66611e470908a1b760cee066_5dab8ea565b2d9cd59095b6e_braves_img_1.webp","Truist Park"],["5d4259bb02c753435462c928/67058cb00a9289631313cfef_66611e4741cc3d923eab554f_5d75ce0e7a6dfa13e7275981_feature_image_baltimore_orioles.webp","Oriole Park at Camden Yards"],["5d4259bb02c753435462c928/67058d1b50114ce8751094ab_66611e47f5f8290224aaa401_5e5350c133d36880823df934_red_sox_img_1b.webp","Fenway Park"],["5d4259bb02c753435462c928/67058c910695f3a098da8f23_66611e4780c7b75766c49ff2_5d78822021b0b23f42a889d4_feature_image_chicago_cubs.webp","Wrigley Field"],["5d4259bb02c753435462c928/67058e5409e5c44779fb1f6a_66611e47e051bb809900db4c_62ab9775926c213f4e9ac658_chicago_white_sox_feature.webp","Rate Field"],["5d4259bb02c753435462c928/67058d04bc6072ac161b44d4_66611e48e0f4435a29cb3d27_5dad26d3cb7e17125c03dd74_reds_img_1.webp","Great American Ball Park"],["5d4259bb02c753435462c928/67058ced0695f3a098daec5d_66611e482a64acbe5f9ecaea_5dad28f5cb7e17352a0407af_indians_img_1.webp","Progressive Field"],["5d4259bb02c753435462c928/67058cccdd861e1d9f091e05_66611e482af7c5d2e1a28496_5d851f5bb6ca0b5867b4893c_feature_image_colorado_rockies.webp","Coors Field"],["5d4259bb02c753435462c928/67058c7b58f36dfa336de9ae_66611e4856abf149b14222b5_5dad2a3af43e6f996be5fb78_tigers_img_1.webp","Comerica Park"],["5d4259bb02c753435462c928/66611e48d067e3d92df0df60_5dad03434c72cc101ff3dff1_astros_img_1.jpeg","Daikin Park"],["5d4259bb02c753435462c928/66611e48419a91cb796d3823_5dad0541cb7e175ce2032bfa_royals_img_1.jpeg","Kauffman Stadium"],["5d4259bb02c753435462c928/66611e48f5f8290224aaa4ba_5e15677afa55482ea0ff5939_los_angeles_angels_img_1.jpeg","Angel Stadium"],["5d4259bb02c753435462c928/66611e48b6cde1e9a36b9622_5e156621d6f791015fa4814a_los_angeles_dodgers_img_1.jpeg","Dodger Stadium"],["5d4259bb02c753435462c928/66f5ad8eb2a95605b9a693bc_51128666409_21b5680026_k.webp","LoanDepot Park"],["5d4259bb02c753435462c928/66611e4956abf149b1422306_5e1561f117a0cf5024d6e2f4_milwaukee_brewers_img_1.jpeg","American Family Field"],["5d4259bb02c753435462c928/66611e49888fdafe0cc1e1ae_5e155ab4d6f79125b3a44841_minnesota_twins_img_1.jpeg","Target Field"],["5d4259bb02c753435462c928/66611e49c6781a3629a03077_5e15613afa5548ca60ff3ab3_new_york_mets_img_1.jpeg","Citi Field"],["5d4259bb02c753435462c928/66611e4963990938851029ab_5dab8699f43e6f4278dcc398_yankees_img_1.jpeg","Yankee Stadium"],["5d4259bb02c753435462c928/66611e490e332407025b4fad_5e15605317a0cf75bad6df5e_philadelphia_phillies_img_1.jpeg","Citizens Bank Park"],["5d4259bb02c753435462c928/66611e495a27dcd3b6cf94f6_5e155f90d6f7916865a4588e_pittsburgh_pirates_img_1.jpeg","PNC Park"],["5d4259bb02c753435462c928/6709ad54640468619a21d896_1_IMG_0985%20copy.webp","Petco Park"],["5d4259bb02c753435462c928/66611e4a5a27dcd3b6cf952d_5d75ccadfc69ff09a6e141b3_feature_image_san_francisco_giants.jpeg","Oracle Park"],["5d4259bb02c753435462c928/66611e4a7e878c918877da7b_5e155d3c7ff1c6028a4c3fdf_seattle_mariners_img_1.jpeg","T-Mobile Park"],["5d4259bb02c753435462c928/66611e4a860c1dc242d039c3_5d851f39e652c5fec5e300d1_feature_image_st_louis_cardinals.jpeg","Busch Stadium"],["5d4259bb02c753435462c928/66611e4ac6781a3629a030fa_5dad213806d0778922e6e9d5_rays_img_1.jpeg","Tropicana Field"],["5d4259bb02c753435462c928/66611e4a95c65beb1dc6b2dc_5dad255706d0776864e7034c_rangers_img_1.jpeg","Globe Life Field"],["5d4259bb02c753435462c928/66611e4a6ff01adb1a85da14_5dad2378f43e6f761be5c5cf_blue_jays_img_1.jpeg","Rogers Centre"],["5d4259bb02c753435462c928/66611e4b42742e124626fc5b_5dad2275508f0450a202136d_nationals_img_1.jpeg","Nationals Park"]],"MLS":[["5d4259bb02c753435462c928/66c780801cddd6c2859c560b_Atlanta%20United%201.jpg","Mercedes-Benz Stadium"],["5d4259bb02c753435462c928/66c78cb90b4845b4934a5677_Q2%20Stadium1.webp","Q2 Stadium"],["5d4259bb02c753435462c928/66c790933c66b543d3d12e93_Stade%20Saputo1.webp","Saputo Stadium"],["5d4259bb02c753435462c928/66c79199bc35714e75d00278_Bank%20of%20America%20Stadium%20(1).webp","Bank of America Stadium"],["5d4259bb02c753435462c928/66c79545afceed614c24b503_Solider%20Field%20Beauty%20Shot1.webp","Soldier Field"],["5d4259bb02c753435462c928/66c7969f8202bef7290721af_Dick%27s%20Sporting%20Goods%20Park1.webp","Dick's Sporting Goods Park"],["5d4259bb02c753435462c928/66c797e330ecb648b56e1c6a_Lower.com%20Field1.webp","ScottsMiracle-Gro Field"],["5d4259bb02c753435462c928/66c798fce288e90ad3cbe43d_Audi%20Field%20Packed%20Crowd%201.webp","Audi Field"],["5d4259bb02c753435462c928/66c7b2a69f8784a808020b1c_TQL%20Stadium1.webp","TQL Stadium"],["5d4259bb02c753435462c928/66c7b314ee86575ff5e6cbe3_Toyota%20Stadium1.webp","Toyota Stadium"],["5d4259bb02c753435462c928/66c7b39f94983a05ca7aa52c_Shell%20Energy%20Stadium1.webp","Shell Energy Stadium"],["5d4259bb02c753435462c928/66c7b3c3cd3f082ce0c8c729_Chase%20Stadium1.webp","Nu Stadium"],["5d4259bb02c753435462c928/66c7b453a6b2193c5c642277_LA%20Galaxy%201.webp","Dignity Health Sports Park"],["5d4259bb02c753435462c928/66bcfeb8f8a8c36d26696a2e_StadiumINT_1920x1080-8.jpg","BMO Stadium"],["5d4259bb02c753435462c928/66c7b55f9f8784a80804b229_Allianz%20Field1.webp","Allianz Field"],["5d4259bb02c753435462c928/66c7b5edee86575ff5e98008_GEODIS%20Park%20(1).webp","Geodis Park"],["5d4259bb02c753435462c928/66c7b69a1adb2ca0e626ae2f_Gilette%20Stadium1.webp","Gillette Stadium"],["5d4259bb02c753435462c928/66c8e811118820260be39b9b_dxaprtxk4a8irogkqtuf.webp","Yankee Stadium"],["5d4259bb02c753435462c928/66c7b717fb889851865b8816_Red%20Bull%20Arena%20Packed%20Out.webp","Sports Illustrated Stadium"],["5d4259bb02c753435462c928/66c8e583993142283e0836c5_Inter%26Co%2BStadium%2BMock-up%2B3%2B(1)%2B(1)%20copy.webp","Inter&Co Stadium"],["5d4259bb02c753435462c928/66db694bf30ddb39f02bb719_452229556_879926854163308_5970702879055301883_n.webp","Subaru Park"],["5d4259bb02c753435462c928/66c7b8871fa2805b60a5a4a0_AW7ZhhRlaHD0VIAG3B5TTVCCUOKzfDPpdwmnqmiq.webp","Providence Park"],["5d4259bb02c753435462c928/66c7b8e802dcc2aaa1b22aaa_America%20First%20Field%20(2).webp","America First Field"],["5d4259bb02c753435462c928/66f332028dacb326bc4bf213_1_sandiego_snapdragon_1.webp","Snapdragon Stadium"],["5d4259bb02c753435462c928/66f338cb411b0d269129f231_20415145968_d022a18228_k%20copy.webp","PayPal Park"],["5d4259bb02c753435462c928/66c38e1ea4d82da07cd3d79e_oyo8h9dibvtl12p5zqzg.webp","Lumen Field"],["5d4259bb02c753435462c928/66c7be3801b191ab8f2621e9_Children%27s%20Mercy%20Park.webp","Sporting Park"],["5d4259bb02c753435462c928/66c7be5763dc9ab36744fa0e_CITYPARK1.webp","Energizer Park"],["5d4259bb02c753435462c928/66c7bef70879ddfb439b4930_BMO%20Field%20(1).webp","BMO Field"],["5d4259bb02c753435462c928/66db6ea11d9443459ee37aa5_BC%20Place%20(2).webp","BC Place"]],"NWSL":[["5d4259bb02c753435462c928/66bcfeb8f8a8c36d26696a2e_StadiumINT_1920x1080-8.jpg","BMO Stadium"],["5d4259bb02c753435462c928/66f338cb411b0d269129f231_20415145968_d022a18228_k%20copy.webp","PayPal Park"],["5d4259bb02c753435462c928/66c7b39f94983a05ca7aa52c_Shell%20Energy%20Stadium1.webp","Shell Energy Stadium"],["5d4259bb02c753435462c928/66c7b717fb889851865b8816_Red%20Bull%20Arena%20Packed%20Out.webp","Sports Illustrated Stadium"],["5d4259bb02c753435462c928/66c8e583993142283e0836c5_Inter%26Co%2BStadium%2BMock-up%2B3%2B(1)%2B(1)%20copy.webp","Inter&Co Stadium"],["5d4259bb02c753435462c928/66c7b8871fa2805b60a5a4a0_AW7ZhhRlaHD0VIAG3B5TTVCCUOKzfDPpdwmnqmiq.webp","Providence Park"],["5d4259bb02c753435462c928/66f332028dacb326bc4bf213_1_sandiego_snapdragon_1.webp","Snapdragon Stadium"],["5d4259bb02c753435462c928/66c38e1ea4d82da07cd3d79e_oyo8h9dibvtl12p5zqzg.webp","Lumen Field"],["5d4259bb02c753435462c928/66c7b8e802dcc2aaa1b22aaa_America%20First%20Field%20(2).webp","America First Field"],["5d4259bb02c753435462c928/66c798fce288e90ad3cbe43d_Audi%20Field%20Packed%20Crowd%201.webp","Audi Field"]]};
var NW=document.querySelector('.nav_wrapper');function navH(){H.style.setProperty('--hp26-top',(NW?NW.offsetHeight:92)+'px')}navH();window.addEventListener('resize',navH);
/* the phone menu opens on sand, so the logo goes back to dark while it is open */
var MO=document.querySelector('.responsive_nav_open');function menuSync(){H.classList.toggle('hp26-menuopen',!!MO&&getComputedStyle(MO).display!=='none'&&MO.getBoundingClientRect().height>0)}
if(MO&&window.MutationObserver)new MutationObserver(menuSync).observe(MO,{attributes:true,attributeFilter:['style','class']});
root.querySelectorAll('.hp26_col').forEach(function(c){
  var list=POOL[c.getAttribute('data-lg')]||[];if(!list.length)return;
  var pick=list[Math.floor(Math.random()*list.length)],img=c.querySelector('img');if(img&&img.getAttribute('src')&&!img.src.includes('placeholder')){img.classList.add('is-in');return}if(!img){img=new Image();c.prepend(img)}
  img.onload=function(){img.classList.add('is-in')};img.alt=pick[1];img.src='https://cdn.prod.website-files.com/'+pick[0];
  if(img.complete)img.classList.add('is-in');
});

/* find: league tabs, map and list. Stadium positions are fixed here (lat, lng by guide slug). */
var LL={'arizona-diamondbacks':[33.4455,-112.0667],'athletics':[38.5806,-121.5135],'atlanta-braves':[33.8908,-84.4678],'baltimore-orioles':[39.2839,-76.6217],'boston-red-sox':[42.3467,-71.0972],'chicago-cubs':[41.9484,-87.6553],'chicago-white-sox':[41.8299,-87.6338],'cincinnati-reds':[39.0979,-84.5082],'cleveland-indians':[41.4962,-81.6852],'colorado-rockies':[39.7559,-104.9942],'detroit-tigers':[42.339,-83.0485],'houston-astros':[29.7573,-95.3555],'kansas-city-royals':[39.0517,-94.4803],'los-angeles-angels':[33.8003,-117.8827],'los-angeles-dodgers':[34.0739,-118.24],'miami-marlins':[25.7781,-80.2196],'milwaukee-brewers':[43.028,-87.9712],'minnesota-twins':[44.9817,-93.2776],'new-york-mets':[40.7571,-73.8458],'new-york-yankees':[40.8296,-73.9262],'philadelphia-phillies':[39.9061,-75.1665],'pittsburgh-pirates':[40.4469,-80.0057],'san-diego-padres':[32.7073,-117.1566],'san-francisco-giants':[37.7786,-122.3893],'seattle-mariners':[47.5914,-122.3325],'st-louis-cardinals':[38.6226,-90.1928],'tampa-bay-rays':[27.7682,-82.6534],'texas-rangers':[32.7473,-97.0847],'toronto-blue-jays':[43.6414,-79.3894],'washington-nationals':[38.873,-77.0074],
'atlanta-united':[33.7553,-84.4006],'austin-fc':[30.388,-97.7194],'cf-montreal':[45.563,-73.5525],'charlotte-fc':[35.2258,-80.8528],'chicago-fire-fc':[41.8623,-87.6167],'colorado-rapids':[39.8056,-104.8919],'columbus-crew':[39.9686,-83.017],'d-c-united':[38.8684,-77.0128],'fc-cincinnati':[39.1112,-84.5222],'fc-dallas':[33.1543,-96.8353],'houston-dynamo-fc':[29.7522,-95.3524],'inter-miami-cf':[25.793,-80.251],'la-galaxy':[33.8644,-118.2611],'los-angeles-football-club':[34.0128,-118.2841],'minnesota-united-fc':[44.9531,-93.165],'nashville-sc':[36.1302,-86.7659],'new-england-revolution':[42.0909,-71.2643],'new-york-city-fc':[40.8296,-73.9262],'new-york-red-bulls':[40.7368,-74.1503],'orlando-city-sc':[28.5411,-81.3893],'philadelphia-union':[39.8328,-75.3789],'portland-timbers':[45.5215,-122.6917],'real-salt-lake':[40.5829,-111.8932],'san-diego-fc':[32.7838,-117.1225],'san-jose-earthquakes':[37.3513,-121.925],'seattle-sounders-fc':[47.5952,-122.3316],'sporting-kansas-city':[39.1218,-94.8231],'st-louis-city-sc':[38.631,-90.2106],'toronto-fc':[43.6332,-79.4186],'vancouver-whitecaps-fc':[49.2768,-123.1119],
'angel-city-fc':[34.0128,-118.2841],'bay-fc':[37.3513,-121.925],'chicago-red-stars':[42.0657,-87.6924],'houston-dash':[29.7522,-95.3524],'kansas-city-current':[39.1077,-94.5862],'nj-ny-gotham-fc':[40.7368,-74.1503],'north-carolina-courage':[35.786,-78.757],'orlando-pride':[28.5411,-81.3893],'portland-thorns':[45.5215,-122.6917],'racing-louisville-fc':[38.2612,-85.734],'san-diego-wave-fc':[32.7838,-117.1225],'seattle-reign':[47.5952,-122.3316],'utah-royals-fc':[40.5829,-111.8932],'washington-spirit':[38.8684,-77.0128]};
var hint=document.getElementById('hp26-hint'),mapEl=document.getElementById('hp26-map');
// City aliases from Overviews. Refresh when a venue moves.
var cities={"denver-summit-fc":"Centennial, CO","boston-legacy-fc":"Pawtucket, RI","athletics":"West Sacramento, CA","san-diego-fc":"San Diego, CA","vancouver-whitecaps-fc":"Vancouver, BC","toronto-fc":"Toronto, ON","st-louis-city-sc":"St. Louis, MO","sporting-kansas-city":"Kansas City, KS","seattle-sounders-fc":"Seattle, WA","real-salt-lake":"Sandy, UT","san-jose-earthquakes":"San Jose, CA","portland-timbers":"Portland, OR","new-england-revolution":"Foxborough, MA","orlando-city-sc":"Orlando, FL","philadelphia-union":"Chester, PA","new-york-red-bulls":"Harrison, NJ","new-york-city-fc":"Bronx, NY","minnesota-united-fc":"Saint Paul, MN","nashville-sc":"Nashville, TN","houston-dynamo-fc":"Houston, TX","los-angeles-football-club":"Los Angeles, CA","la-galaxy":"Carson, CA","fc-cincinnati":"Cincinnati, OH","fc-dallas":"Frisco, TX","inter-miami-cf":"Miami, FL","columbus-crew":"Columbus, OH","colorado-rapids":"Commerce City, CO","d-c-united":"Washington, DC","chicago-fire-fc":"Chicago, IL","cf-montreal":"Montreal, QC","charlotte-fc":"Charlotte, NC","austin-fc":"Austin, TX","atlanta-united":"Atlanta, GA","orlando-pride":"Orlando, FL","washington-spirit":"Washington, DC","utah-royals-fc":"Sandy, UT","seattle-reign":"Seattle, WA","san-diego-wave-fc":"San Diego, CA","portland-thorns":"Portland, OR","racing-louisville-fc":"Louisville, KY","north-carolina-courage":"Cary, NC","bay-fc":"San Jose, CA","kansas-city-current":"Kansas City, MO","angel-city-fc":"Los Angeles, CA","houston-dash":"Houston, TX","chicago-red-stars":"Evanston, IL","nj-ny-gotham-fc":"Harrison, NJ","washington-nationals":"Washington, D.C.","toronto-blue-jays":"Toronto, Ontario","texas-rangers":"Arlington, Texas","tampa-bay-rays":"St. Petersburg, Florida","st-louis-cardinals":"St. Louis, Missouri","seattle-mariners":"Seattle, Washington","san-francisco-giants":"San Francisco, California","pittsburgh-pirates":"Pittsburgh, Pennsylvania","philadelphia-phillies":"Philadelphia, Pennsylvania","new-york-yankees":"Bronx, New York","new-york-mets":"Queens, New York","minnesota-twins":"Minneapolis, Minnesota","milwaukee-brewers":"Milwaukee, Wisconsin","miami-marlins":"Miami, Florida","los-angeles-dodgers":"Los Angeles, California","los-angeles-angels":"Anaheim, California","kansas-city-royals":"Kansas City, Missouri","houston-astros":"Houston, Texas","detroit-tigers":"Detroit, Michigan","colorado-rockies":"Denver, Colorado","cleveland-indians":"Cleveland, Ohio","cincinnati-reds":"Cincinnati, Ohio","chicago-white-sox":"Chicago, Illinois","atlanta-braves":"Cumberland, Georgia","arizona-diamondbacks":"Phoenix, Arizona","boston-red-sox":"Boston, Massachusetts","baltimore-orioles":"Baltimore, Maryland","san-diego-padres":"San Diego, California","chicago-cubs":"Chicago, Illinois"};
var leagues=['MLB','MLS','NWSL'], selected=new Set(['MLB']), topic='', query='', listMode=matchMedia('(max-width:767px)').matches;
var search=root.querySelector('.hp26_search'), chips=root.querySelector('.hp26_chips');
search.innerHTML='<form role="search"><input type="search" placeholder="Stadium, team or city" aria-label="Stadium, team or city" autocomplete="off" aria-controls="home-suggest"><button type="submit">Find a guide</button></form><div id="home-suggest" hidden></div>';
var input=search.querySelector('input'), results=search.lastElementChild;
chips.innerHTML=leagues.map(function(l){return '<button class="hp26_chip" data-lg="'+l+'" aria-pressed="'+selected.has(l)+'">'+l+' <span></span></button>'}).join('');
root.querySelector('.hp26_nav').innerHTML='<button class="hp26_btn" data-dir="-1" aria-label="Previous standout">←</button><button class="hp26_btn" data-dir="1" aria-label="Next standout">→</button>';
chips.parentElement.insertAdjacentHTML('afterend','<div class="hp26_tools"><input type="search" placeholder="Filter by team, city or stadium" aria-label="Filter guides"><button aria-pressed="false">Map</button><button aria-pressed="false">List</button></div><div class="hp26_status" role="status"></div>');
var tools=root.querySelector('.hp26_tools'), filter=tools.querySelector('input'), views=tools.querySelectorAll('button'), status=root.querySelector('.hp26_status');
var list=document.createElement('div');list.className='hp26_list hp26_wrap';mapEl.after(list);
function norm(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
function matches(t,q){return norm([t.name,t.field,cities[slug(t)],t.lg,slug(t),ABBR[slug(t)]].join(' ')).includes(norm(q))}
function links(ts){return ts.map(function(t){return '<a href="'+esc(href(t))+'"><b>'+esc(t.name)+'</b><span>'+esc(t.field)+' · '+esc(t.lg)+'</span></a>'}).join('')}
function suggest(){
 var q=input.value.trim(), found=teams.filter(function(t){return matches(t,q)});
 results.hidden=!q;results.innerHTML=found.length?links(found.slice(0,5)):'<p>No matches. Try a city or team.</p>';
}
input.oninput=suggest;input.onfocus=suggest;
search.onkeydown=function(e){if(e.key==='Escape'){input.focus();results.hidden=true}if(e.key==='ArrowDown'&&results.querySelector('a')){e.preventDefault();results.hidden=false;results.querySelector('a').focus()}};
search.onfocusout=function(e){if(!search.contains(e.relatedTarget))results.hidden=true};
search.querySelector('form').onsubmit=function(e){e.preventDefault();var q=input.value.trim(),found=teams.filter(function(t){return matches(t,q)});if(q&&found.length===1){location.href=href(found[0]);return}results.hidden=true;selected=new Set(leagues);filter.value=query=q;listMode=true;render();filter.focus();document.getElementById('find').scrollIntoView()};
var LLB='https://cdn.jsdelivr.net/gh/natrost/inthestands@1666156e94f238af2e57f95b3c360b33f4019540/league-landing/';
var ABBR={'new-york-yankees':'NYY','new-york-mets':'NYM','chicago-cubs':'CHC','chicago-white-sox':'CWS','los-angeles-dodgers':'LAD','los-angeles-angels':'LAA','la-galaxy':'LA','los-angeles-football-club':'LAFC','new-york-city-fc':'NYC','new-york-red-bulls':'RBNY','kansas-city-royals':'KC','sporting-kansas-city':'SKC','kansas-city-current':'KC','san-diego-fc':'SD','san-diego-padres':'SD','san-diego-wave-fc':'SD','san-francisco-giants':'SF','san-jose-earthquakes':'SJ','bay-fc':'BAY','st-louis-cardinals':'STL','st-louis-city-sc':'STL','tampa-bay-rays':'TB','nj-ny-gotham-fc':'NJNY','angel-city-fc':'ACFC','north-carolina-courage':'NC','racing-louisville-fc':'LOU','utah-royals-fc':'UTA','real-salt-lake':'RSL','d-c-united':'DC','washington-spirit':'WAS','washington-nationals':'WSH','cf-montreal':'MTL','new-england-revolution':'NE','fc-cincinnati':'CIN','fc-dallas':'DAL','athletics':'ATH','columbus-crew':'CLB','charlotte-fc':'CLT','nashville-sc':'NSH','inter-miami-cf':'MIA','atlanta-united':'ATL','austin-fc':'ATX','minnesota-united-fc':'MIN','minnesota-twins':'MIN','colorado-rapids':'COL','colorado-rockies':'COL','arizona-diamondbacks':'ARI','cleveland-indians':'CLE','houston-dash':'HOU','chicago-red-stars':'CHI','chicago-fire-fc':'CHI','pittsburgh-pirates':'PIT','philadelphia-phillies':'PHI','philadelphia-union':'PHI','portland-thorns':'POR','portland-timbers':'POR','seattle-reign':'SEA','seattle-sounders-fc':'SEA','seattle-mariners':'SEA','vancouver-whitecaps-fc':'VAN','toronto-fc':'TOR','toronto-blue-jays':'TOR','houston-dynamo-fc':'HOU','houston-astros':'HOU','orlando-city-sc':'ORL','orlando-pride':'ORL','atlanta-braves':'ATL','baltimore-orioles':'BAL','boston-red-sox':'BOS','cincinnati-reds':'CIN','detroit-tigers':'DET','miami-marlins':'MIA','milwaukee-brewers':'MIL','texas-rangers':'TEX'};
root.querySelectorAll('.hp26_chip').forEach(function(b){var n=teams.filter(function(t){return t.lg===b.getAttribute('data-lg')}).length;if(n)b.querySelector('span').textContent=n});
function href(t){return t.href+(topic?'#'+topic:'')}
function slug(t){return t.href.split('/').pop()}
function loadScript(src){return new Promise(function(ok,err){var s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=err;document.head.appendChild(s)})}
function getJSON(u){return fetch(u).then(function(r){return r.ok?r.json():{}}).catch(function(){return{}})}
var geo=null,extra={photos:{},colors:{}};
function prep(){
  if(geo)return geo;
  geo=(window.d3?Promise.resolve():loadScript('https://cdn.jsdelivr.net/npm/d3@7.9.0/dist/d3.min.js'))
    .then(function(){return window.topojson?0:loadScript('https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/dist/topojson-client.min.js')})
    .then(function(){return Promise.all([d3.json('https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json'),d3.json('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json'),getJSON(LLB+'photos.json'),getJSON(LLB+'colors.json')])})
    .then(function(r){extra.photos=r[2];extra.colors=r[3];
      return{states:topojson.feature(r[0],r[0].objects.states).features.filter(function(f){return['02','15','72','60','66','69','78'].indexOf(f.id)<0}),
             canada:topojson.feature(r[1],r[1].objects.countries).features.find(function(f){return f.properties.name==='Canada'})}});
  return geo;
}
/* same drawing as the league pages' map view (league-landing.js), for one league at a time */
function drawMap(g){
  var placed=teams.filter(function(t){return selected.has(t.lg)&&matches(t,query)&&LL[slug(t)]});
  mapEl.innerHTML='<svg role="group" aria-label="Map of '+esc(Array.from(selected).join(', '))+' stadiums"></svg><div class="hp26_zoom"><button data-z="in" aria-label="Zoom in">+</button><button data-z="out" aria-label="Zoom out">−</button><button data-z="reset" aria-label="Reset map">⟲</button></div><div class="hp26_card"></div>';
  var W=1200,Hh=720,svg=d3.select(mapEl.querySelector('svg')).attr('viewBox','0 0 '+W+' '+Hh);
  var proj=d3.geoConicEqualArea().parallels([29.5,45.5]).rotate([96,0]).fitExtent([[30,30],[W-30,Hh-30]],{type:'FeatureCollection',features:g.states.concat([{type:'Feature',geometry:{type:'MultiPoint',coordinates:placed.map(function(t){var l=LL[slug(t)];return[l[1],l[0]]})}}])});
  var path=d3.geoPath(proj);
  svg.append('clipPath').attr('id','hp26-clip').append('rect').attr('width',W).attr('height',Hh);
  var land=svg.append('g').attr('clip-path','url(#hp26-clip)');
  if(g.canada)land.append('path').datum(g.canada).attr('class','ca').attr('d',path);
  land.append('g').selectAll('path').data(g.states).join('path').attr('class','st').attr('d',path);
  var R=15,nodes=placed.map(function(t){var l=LL[slug(t)],xy=proj([l[1],l[0]]);return{t:t,x0:xy[0],y0:xy[1],x:xy[0],y:xy[1]}});
  var sim=d3.forceSimulation(nodes).force('x',d3.forceX(function(d){return d.x0}).strength(.3)).force('y',d3.forceY(function(d){return d.y0}).strength(.3)).force('c',d3.forceCollide(R+2)).stop();
  for(var i=0;i<200;i++)sim.tick();
  var card=mapEl.querySelector('.hp26_card');
  function hideCard(){card.classList.remove('is-on')}
  function showCard(d,el){
    var t=d.t,s=slug(t),ph=(extra.photos[s]||[])[0],r=el.querySelector('.ring').getBoundingClientRect(),wrap=mapEl.getBoundingClientRect();
    card.innerHTML=(ph?'<img src="'+esc(ph)+'" alt="">':'')+'<div><strong>'+esc(t.name)+'</strong><span>'+esc(t.field)+'</span>'+(topic?'<span class="sub">Opens on '+esc(hint.getAttribute('data-label')||'')+'</span>':'')+'</div>';
    var x=r.left-wrap.left+r.width/2,y=r.top-wrap.top,below=y<240;
    card.style.left=Math.max(0,Math.min(x-130,wrap.width-260))+'px';card.style.top=(below?y+r.height+10:y-10)+'px';
    card.classList.toggle('below',below);card.classList.add('is-on');
  }
  var pin=svg.append('g').selectAll('g').data(nodes).join('g').attr('class','pin').attr('tabindex',0).attr('role','link')
    .attr('aria-label',function(d){return d.t.name+', '+d.t.field})
    .style('--c',function(d){return extra.colors[slug(d.t)]||d.t.cols[0]||'#111'})
    .on('mouseenter focus',function(e,d){showCard(d,this)}).on('mouseleave blur',hideCard)
    .on('click',function(e,d){location.href=href(d.t)}).on('keydown',function(e,d){if(e.key==='Enter')location.href=href(d.t)});
  pin.append('line');pin.append('circle').attr('class','dot').attr('r',2.5);pin.append('circle').attr('class','ring').attr('r',R);
  pin.append('text').attr('dy','0.35em').text(function(d){return ABBR[slug(d.t)]||d.t.name.split(' ').pop().slice(0,3).toUpperCase()});
  function place(tf){pin.each(function(d){var gg=d3.select(this),ax=tf.applyX(d.x0),ay=tf.applyY(d.y0),lx=ax+(d.x-d.x0),ly=ay+(d.y-d.y0);
    gg.select('line').attr('x1',ax).attr('y1',ay).attr('x2',lx).attr('y2',ly);gg.select('.dot').attr('cx',ax).attr('cy',ay);
    gg.select('.ring').attr('cx',lx).attr('cy',ly);gg.select('text').attr('x',lx).attr('y',ly);})}
  place(d3.zoomIdentity);
  var zoom=d3.zoom().scaleExtent([1,8]).translateExtent([[0,0],[W,Hh]])
    .filter(function(e){return e.type!=='wheel'&&(!e.touches||e.touches.length>1)&&!e.button&&!(e.target.closest&&e.target.closest('.pin'))})
    .on('zoom',function(e){land.attr('transform',e.transform);land.selectAll('path').attr('stroke-width',1/e.transform.k);place(e.transform);hideCard()});
  svg.call(zoom);
  mapEl.querySelector('[data-z=in]').onclick=function(){svg.transition().call(zoom.scaleBy,1.6)};
  mapEl.querySelector('[data-z=out]').onclick=function(){svg.transition().call(zoom.scaleBy,1/1.6)};
  mapEl.querySelector('[data-z=reset]').onclick=function(){svg.transition().call(zoom.transform,d3.zoomIdentity)};
}
var version=0;
function render(){
 var key=++version, found=teams.filter(function(t){return selected.has(t.lg)&&matches(t,query)}).sort(function(a,b){return a.name.localeCompare(b.name)});
 chips.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',String(selected.has(b.dataset.lg)))});
 views[0].setAttribute('aria-pressed',String(!listMode));views[1].setAttribute('aria-pressed',String(listMode));
 status.textContent=found.length?found.length+' guide'+(found.length===1?'':'s'):'No matches. Try another league or search.';
 list.hidden=!listMode;mapEl.hidden=listMode||!found.length;
 list.innerHTML=listMode?links(found):'';
 if(!mapEl.hidden)prep().then(function(g){if(version===key)drawMap(g)}).catch(function(){if(version===key){listMode=true;render();status.textContent='Map unavailable. Showing matching guides.'}});
}
views.forEach(function(b,i){b.onclick=function(){listMode=!!i;render()}});
filter.oninput=function(){query=filter.value;render()};
chips.querySelectorAll('button').forEach(function(b){b.onclick=function(){
 var l=b.dataset.lg;if(selected.has(l)){if(selected.size===1)return;selected.delete(l)}else selected.add(l);render()
}});
root.querySelectorAll('.hp26_pr').forEach(function(r){r.onclick=function(e){
 e.preventDefault();topic=r.dataset.topic;if(topic==='LODGING'||topic==='BARS-RESTAURANTS')topic='nearby';
 hint.textContent='Choose a guide for '+r.dataset.label+'. ';hint.dataset.label=r.dataset.label;
 var reset=document.createElement('button');reset.textContent='Clear topic';reset.onclick=function(){topic='';hint.textContent='Choose one or more leagues to explore.';render()};hint.appendChild(reset);
 selected=new Set(leagues);query=filter.value='';listMode=true;render();document.getElementById('find').scrollIntoView()
}});
render();
var featured=root.querySelector('#hp26-flink'), ft=teams.find(function(t){return featured&&t.href===featured.getAttribute('href')});
var teamCol=ft&&ft.cols[0]||'#0e3386';
function parse(u){return fetch(u).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){return new DOMParser().parseFromString(t,'text/html')})}
/* unique carousel: ten special features, picked at random from all the guides on every load, in a loop */
var track=document.getElementById('hp26-track');
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),x=a[i];a[i]=a[j];a[j]=x}return a}
/* guides that have "What makes it unique" features (checked 2026-12-11); add a slug here when a guide gets them */
var UQ=['arizona-diamondbacks','baltimore-orioles','boston-red-sox','chicago-cubs','colorado-rockies','houston-astros','kansas-city-royals','miami-marlins','minnesota-twins','new-york-yankees','san-diego-padres','tampa-bay-rays','atlanta-united','cf-montreal','chicago-fire-fc','columbus-crew','fc-dallas','los-angeles-football-club','philadelphia-union','portland-timbers'];
var POOLT=shuffle(teams.filter(function(t){return UQ.indexOf(slug(t))>=0})).slice(0,12);
Promise.all(POOLT.map(function(tm){var s=slug(tm);return parse('/overview/'+s).then(function(d){
  var name=(d.querySelector('.hero26_title')||{}).textContent||tm.field;var out=[];
  d.querySelectorAll('#ballpark_features .features_wrapper').forEach(function(w){
    if(w.classList.contains('w-condition-invisible'))return;
    var im=w.querySelector('img'),t=w.querySelector('.at_the_ballpark'),p=w.querySelector('.w-richtext');
    if(!im||!t||!t.textContent.trim())return;
    out.push({img:im.getAttribute('src'),t:t.textContent.trim(),d:p?p.textContent.trim():'',at:name,col:tm.cols[0]||'#181818',href:'/overview/'+s+'#ballpark_features'});
  });return shuffle(out).slice(0,1);
}).catch(function(){return[]})})).then(function(all){
  var items=shuffle([].concat.apply([],all)).slice(0,10);
  if(!items.length){document.getElementById('hp26-uq').style.display='none';return}
  var one=items.map(function(it){
    return'<a class="hp26_uqc" href="'+esc(it.href)+'"><div class="hp26_uqc_img"><img loading="lazy" src="'+esc(it.img)+'" alt=""></div><p class="hp26_uqc_at">'+esc(it.at)+'</p><p class="hp26_uqc_t">'+esc(it.t)+'</p><p class="hp26_uqc_d">'+esc(it.d)+'</p></a>'}).join('');
  track.innerHTML=one+one+one;
  [].forEach.call(track.querySelectorAll('.hp26_uqc'),function(a,i){if(i<items.length||i>=items.length*2){a.setAttribute('tabindex','-1');a.setAttribute('aria-hidden','true')}});
  function setW(){var cs=track.querySelectorAll('.hp26_uqc');return cs[items.length].offsetLeft-cs[0].offsetLeft}
  track.scrollLeft=setW();
  var st;track.addEventListener('scroll',function(){clearTimeout(st);st=setTimeout(function(){var w=setW();if(track.scrollLeft<w*.5)track.scrollLeft+=w;else if(track.scrollLeft>w*1.5)track.scrollLeft-=w},120)},{passive:true});
  window.addEventListener('resize',function(){var w=setW();track.scrollLeft=w+(track.scrollLeft%w)});
  /* moves on by one card every 5 seconds, and stops while the pointer or a finger is on it */
  var paused=false;track.addEventListener('mouseenter',function(){paused=true});track.addEventListener('mouseleave',function(){paused=false});
  track.addEventListener('touchstart',function(){paused=true},{passive:true});track.addEventListener('focusin',function(){paused=true});track.addEventListener('focusout',function(){paused=false});
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)setInterval(function(){if(!paused&&!document.hidden)step(1)},5000);
  measure();
});
function step(dir){var c=track.querySelector('.hp26_uqc');var w=c?c.getBoundingClientRect().width+24:384;track.scrollBy({left:w*dir,behavior:'smooth'})}
root.querySelectorAll('.hp26_btn').forEach(function(b){b.addEventListener('click',function(){step(+b.getAttribute('data-dir'))})});

/* stories from Discover */
parse('/discover').then(function(d){
  var out=[];d.querySelectorAll('a.discover_landing_posts').forEach(function(a){
    if(out.length>=3)return;var t=a.querySelector('.stories_title'),c=a.querySelector('.stories_category'),im=a.querySelector('.discover_rollover_image_wrapper');
    var bg=im?(im.getAttribute('style')||'').match(/url\(["']?([^"')]+)/):null;
    out.push('<a class="hp26_stc" href="'+esc(a.getAttribute('href'))+'"><div class="hp26_stc_img"'+(bg?' style="background-image:url(\''+esc(bg[1])+'\')"':'')+'></div><p class="hp26_stc_c">'+esc(c&&c.textContent)+'</p><p class="hp26_stc_t">'+esc(t&&t.textContent)+'</p></a>');
  });
  if(out.length)document.getElementById('hp26-stories').innerHTML=out.join('');else root.querySelector('.hp26_st').style.display='none';
}).catch(function(){root.querySelector('.hp26_st').style.display='none'});

/* team colour: the page fades to the featured team's colour while the featured guide is on screen, then back to sand */
var team=root.querySelector('.hp26_team'),feat=document.getElementById('hp26-feat'),ticking=false;
function isDark(c){var m=String(c).match(/\d+/g);if(!m)return true;return(0.299*m[0]+0.587*m[1]+0.114*m[2])<150}
function setTeam(){team.style.background=teamCol}
setTeam();
function measure(){update()}
function update(){
  ticking=false;var vh=window.innerHeight,fr=feat.getBoundingClientRect();
  var t=ease(clamp((vh*0.45-fr.top)/(vh*0.25)))*(1-ease(clamp((vh*0.55-fr.bottom)/(vh*0.25))));
  team.style.opacity=t.toFixed(3);
  H.classList.toggle('hp26-teamdark',t>.5&&isDark(getComputedStyle(team).backgroundColor));
}
function onScroll(){if(!ticking){ticking=true;requestAnimationFrame(update)}}
window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('resize',update);
update();
})();
