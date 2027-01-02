/* BEST 4U 歌詞 PV：同一套 render(t) 供瀏覽器即時預覽，也供 render-pv.mjs 逐格輸出成 MP4。
   畫面全部由時間 t 決定（不保留逐格狀態），任意跳轉與重複渲染都會得到相同畫面。 */
(() => {
'use strict';
const W = 1920, H = 1080, FPS = 30;
const params = new URLSearchParams(location.search);
const CHARACTER_PV = params.get('mode') === 'characters';
const RENDER = params.has('render');
const JOB = params.get('job') || '0';
const cv = document.getElementById('pv');
const g = cv.getContext('2d');
const $ = s => document.querySelector(s);

// 主視覺：參考圖與臉部座標（Ken Burns 鏡頭的目標）；cast 第一位是主唱，sprite 由 tools/cutout.mjs 從參考圖去背
const ARTS = {
  kamisama: {"src":"assets/ref/cast/kamisama-1-full.png","crop":[0,0,460,821],"faces":[[259,104]]},
  c3bu: {"src":"assets/ref/cast/c3bu-4-full.png","crop":[0,0,174,717],"faces":[[87,94]]},
  toshokan: {"src":"assets/ref/cast/toshokan-0-full.png","crop":[0,0,240,696],"faces":[[103,63]]},
  dinoRock: {"src":"assets/ref/cast/dinoRock-0-full.png","crop":[0,0,407,723],"faces":[[221,115]]},
  clover: {"src":"assets/ref/cast/clover-0-full.png","crop":[0,0,336,710],"faces":[[143,115]]},
  milky: {"src":"assets/ref/cast/milky-0-full.png","crop":[0,0,350,745],"faces":[[206,152]]},
  konbini: {"src":"assets/ref/cast/konbini-0-full.png","crop":[0,0,228,715],"faces":[[122,97]]},
  robotBunny: {"src":"assets/ref/cast/robotBunny-0-full.png","crop":[0,0,287,505],"faces":[[146,170]]},
  orchard: {"src":"assets/ref/cast/orchard-0-full.png","crop":[0,0,336,879],"faces":[[148,81]]},
  diary: {"src":"assets/ref/cast/diary-0-full.png","crop":[0,0,338,718],"faces":[[179,107]]},
  fishFest: {"src":"assets/ref/cast/fishFest-0-full.png","crop":[0,0,402,703],"faces":[[201,114]]},
  feathers: {"src":"assets/ref/cast/feathers-0-full.png","crop":[0,0,301,696],"faces":[[149,101]]},
  loveLab: {"src":"assets/ref/cast/loveLab-0.png","crop":[0,0,286,827],"faces":[[174,112]]},
  kanataMermaid: {"src":"assets/ref/nijigasaki/kanata-cover.jpg","crop":[0,0,1200,1200],"faces":[[344,304]]},
  engageKiss: {"src":"assets/ref/cast/engageKiss-0.png","crop":[0,0,355,843],"faces":[[209,82]]},
  sylphy: {"src":"assets/ref/cast/sylphy-0.png","crop":[0,0,288,668],"faces":[[144,130]]},
  dollchestra: {"src":"assets/ref/cast/hasunosora-3.png","crop":[0,0,783,2067],"faces":[[253,242]]},
  sabagebu: {"src":"assets/ref/cast/sabagebu-0.png","crop":[0,0,125,448],"faces":[[61,51]]},
  mirapa: {"src":"assets/ref/cast/hasunosora-6.png","crop":[0,0,1068,1511],"faces":[[366,198]]},
  nagase: {"src":"assets/ref/cast/nagase-0.png","crop":[0,0,208,604],"faces":[[100,63]]},
  koe: {"src":"assets/ref/cast/koe-0.png","crop":[0,0,117,346],"faces":[[73,40]]},
  bouquet: {"src":"assets/ref/cast/hasunosora-0.png","crop":[0,0,965,1674],"faces":[[587,207]]},
  marikowa: {"src":"assets/ref/cast/marikowa-1.png","crop":[0,0,741,2186],"faces":[[340,271]]},
  watanare: {"src":"assets/ref/cast/watanare-0.png","crop":[0,0,815,1983],"faces":[[400,230]]},
  hasunosora: {"src":"assets/ref/cast/hasunosora-0.png","crop":[0,0,965,1674],"faces":[[587,207]]},
  // 氷菓：官方角色立繪的四人合圖（雪白的天光往下轉成琥珀色）
  kotenbu: {"src":"assets/ref/kotenbu/group.png","crop":[0,0,1920,1080],"faces":[[715,454],[1210,455],[243,268],[1716,270]]},
  zls: {"src":"assets/ref/zls/group7.png","crop":[0,0,1920,1080],"faces":[[695,454],[235,454],[1220,454],[315,268],[958,268],[1672,454],[1604,268]]},
  // 小島食品工場社歌：專輯《ゾンビランドサガ リベンジ フランシュシュ The Best Revenge》的官方封面
  zlsKv: {"src":"assets/ref/zls/best-revenge.jpg","crop":[0,0,720,720],"faces":[[82,315],[310,355],[215,377],[110,453],[440,305],[657,513],[570,120]]},
  // すきっちゃん！からチュッ：官方角色總覽上的十人全員（前排五人、後排五人，小吉祥物ロメロ站最前面）
  zls10: {"src":"assets/ref/zls/group10.png","crop":[0,0,1920,1080],"faces":[[551,454],[187,454],[980,454],[1337,454],[574,268],[185,268],[964,268],[1351,268],[1745,268],[1749,744]]},
  yumemiru: {"src":"assets/ref/cast/yumemiru-0-full.png","crop":[0,0,559,1672],"faces":[[292,185]]},
  osalove: {"src":"assets/ref/cast/osalove-0-full.png","crop":[0,0,498,1536],"faces":[[210,168]]},
  // 暗殺教室 3年E組うた担：官方角色頁的五人立繪群像
  ansatsu: {"src":"assets/ref/ansatsu/group.png","crop":[0,0,1920,1080],"faces":[[149,272],[520,271],[869,272],[1240,272],[1699,272]]},
  // 青春…サツバツ論！：殺せんせー站在正中間的五人＋老師群像（唱片封面的黃黑配色）
  ansatsuOp: {"src":"assets/ref/ansatsu/group-op.png","crop":[0,0,1920,1080],"faces":[[123,469],[375,482],[616,443],[1036,657],[1406,457],[1738,443]]},
  // 負けヒロインが多すぎる！：三位女主角站在青空下的加油應援草地（焼塩檸檬站中間）
  makeine: {"src":"assets/ref/makeine/group.png","crop":[0,0,1920,1080],"faces":[[475,318],[991,246],[1456,318]]},
  // feel my soul：官方單曲封面（小鞠知花在圖書館裡，紅框），臉在中央偏右
  makeineSoul: {"src":"assets/ref/makeine/feel-my-soul.jpg","crop":[0,0,720,720],"faces":[[390,310]]},
  // LOVE 2000：官方單曲封面（八奈見杏菜在店裡指著甜點），臉在中央偏右
  love2000: {"src":"assets/ref/makeine/cover.jpg","crop":[0,0,720,720],"faces":[[435,296]]},
  egatae: {"src":"assets/ref/cast/egatae-0.png","crop":[0,0,401,976],"faces":[[198,94]]},
  imouza: {"src":"assets/ref/cast/imouza-0.png","crop":[0,0,372,1462],"faces":[[213,99]]},
  gnosina: {src:'assets/ref/gnosina/cover.webp', crop:[0,0,720,720], faces:[[159,230],[374,197],[567,222],[169,405],[365,427],[547,397]]},
  gnosina1: {src:'assets/ref/gnosina1/cover.webp', crop:[0,0,720,720], faces:[[108,135],[258,113],[369,103],[502,122],[642,182],[284,369],[482,407]]},
  gnosinaBeyond: {src:'assets/ref/gnosinaBeyond/cover.webp', crop:[0,0,720,720], faces:[[206,67],[340,98],[464,152],[157,209],[343,225],[467,281]]},
  shiunji: {src:'assets/ref/shiunji/cover.webp', crop:[0,0,720,720], faces:[[382,125],[151,497],[548,283],[356,412],[195,139]]},
  lemon: {src:'assets/ref/lemon/cover.webp', crop:[0,0,720,720], faces:[[85,288],[212,310],[295,329],[477,304],[634,240]]},
  turkey: {src:'assets/ref/turkey/cover.webp', crop:[0,0,720,720], faces:[[99,82],[88,420],[419,552],[195,495],[586,482]]},
  moshimo: {src:'assets/ref/turkey/moshimo.webp', crop:[0,0,636,720], faces:[[99,82],[88,420],[419,552],[195,495],[586,482]]},
  kirare: {src:'assets/ref/kirare/cover.webp', crop:[0,0,730,720], faces:[[476,296],[351,384],[98,327],[412,306],[258,301],[550,277]]},
  future: {src:'assets/ref/kirare/future.webp', crop:[0,0,710,418], faces:[[476,103],[351,191],[98,134],[412,113],[258,108],[550,84]]},
  cry: {src:'assets/ref/kirare/cry.webp', crop:[0,0,727,720], faces:[[334,482],[567,224],[485,83],[159,386],[507,411],[90,204]]},
  kira: {src:'assets/ref/kirare/kira.webp', crop:[0,0,727,720], faces:[[373,522],[595,491],[149,214],[170,470],[379,192],[576,259]]},
  ortensia: {src:'assets/ref/ortensia/cover.webp', crop:[0,0,727,720], faces:[[289,186],[416,177]]},
  fanfare: {src:'assets/ref/vending/fanfare.webp', crop:[0,0,1000,1000], faces:[[290,513],[577,370]]},
  soup: {src:'assets/ref/vending/soup.webp', crop:[0,0,1000,1000], faces:[[331,355],[685,449]]},
  cider: {src:'assets/ref/vending/cider.webp', crop:[0,0,1000,1000], faces:[[284,366],[620,368]]},
  meta: {src:'assets/ref/cast/hatsuboshi-13-full.png', crop:[0,0,312,761], faces:[[154,90]]},
  shuki: {src:'assets/ref/cast/hatsuboshi-2-full.png', crop:[0,0,278,740], faces:[[131,87]]},
  agitato: {src:'assets/ref/cast/hatsuboshi-0-full.png', crop:[0,0,283,747], faces:[[147,88]]},
  kawaii: {src:'assets/ref/cast/hatsuboshi-2-full.png', crop:[0,0,278,740], faces:[[131,87]]},
  love: {src:'assets/ref/cast/hatsuboshi-6-full.png', crop:[0,0,292,743], faces:[[159,88]]},
  lights: {src:'assets/ref/lights/cover.webp', crop:[0,0,568,568], faces:[[184,398],[271,358],[408,311],[118,334],[77,310]]},
  tenro: {src:'assets/ref/tenro/cover.webp', crop:[0,0,568,568], faces:[[80,132],[220,250],[344,240],[486,201]]},
  isesuma: {src:'assets/ref/isesuma/cover.webp', crop:[0,0,607,720], faces:[[365,330],[255,320],[226,451],[202,226],[145,332],[379,216],[300,136]]},
  rako: {src:'assets/ref/cast/mil-3.png', crop:[0,0,704,1046], faces:[[387,173]]},
  // 恥ずかしいか青春は／ゆう。cover：封面女孩（花冠、粉色連帽外套）由 AI 立繪去背，tools/register-yuu-cast.py 登錄為 mil-12
  yu: {src:'assets/ref/cast/mil-12.png', crop:[0,0,590,1150], faces:[[205,135]]},
  nufu: {src:'assets/ref/cast/mil-8.png', crop:[0,0,778,1740], faces:[[490,261]]},
  zzz: {src:'assets/ref/cast/mil-8.png', crop:[0,0,778,1740], faces:[[490,261]]},
  moon: {src:'assets/ref/cast/mil-4.png', crop:[0,0,826,1155], faces:[[454,185]]},
  rock: {src:'assets/ref/cast/riot-7.png', crop:[0,0,1515,2084], faces:[[667,313]]},
  cherry: {src:'assets/ref/cast/riot-6.png', crop:[0,0,886,2182], faces:[[354,218]]},
  music: {src:'assets/ref/cast/riot-6.png', crop:[0,0,886,2182], faces:[[354,218]]},
  pop: {src:'assets/ref/cast/riot-3.png', crop:[0,0,972,2215], faces:[[418,288]]},
  kanade: {src:'assets/ref/cast/riot-3.png', crop:[0,0,972,2215], faces:[[418,288]]},
  aimai: {src:'assets/ref/cast/riot-3.png', crop:[0,0,972,2215], faces:[[418,288]]},
  ashita: {src:'assets/ref/cast/riot-3.png', crop:[0,0,972,2215], faces:[[418,288]]},
  material: {src:'assets/ref/cast/blitzwing-0-full.png', crop:[0,0,311,718], faces:[[146,85]]},
  statice: {src:'assets/ref/cast/riotem-0.png', crop:[0,0,1463,2159], faces:[[789,87]]},
  mystery: {src:'assets/ref/cast/seika-0.png', crop:[0,0,348,887], faces:[[178,84]]},
  nagi: {src:'assets/ref/cast/seika-2.png', crop:[0,0,538,890], faces:[[254,104]]},
  fushi: {src:'assets/ref/cast/mumu-1.png', crop:[0,0,1085,1942], faces:[[564,218]]},
  move: {src:'assets/ref/cast/mumu-0.png', crop:[0,0,823,1825], faces:[[391,205]]},
  fare: {src:'assets/ref/cast/mumu-0.png', crop:[0,0,823,1825], faces:[[391,205]]},
  wonderful: {src:'assets/ref/cast/mumu-1.png', crop:[0,0,1085,1942], faces:[[564,218]]},
  track130: {src:'assets/ref/cast/puraore-0.png', crop:[0,0,458,804], faces:[[237,233]]},
  track131: {src:'assets/ref/cast/kaidan-5.png', crop:[0,0,736,1540], faces:[[424,166]]},
  track132: {src:'assets/ref/cast/kaidan-0.png', crop:[0,0,367,1152], faces:[[177,130]]},
  track133: {src:'assets/ref/cast/nube-0.png', crop:[0,0,694,1808], faces:[[239,305]]},
  track134: {src:'assets/ref/cast/nube-7.png', crop:[0,0,1214,1662], faces:[[603,175]]},
  track135: {src:'assets/ref/cast/nube-3.png', crop:[0,0,704,1480], faces:[[417,170]]},
  track136: {src:'assets/ref/cast/nube-0.png', crop:[0,0,694,1808], faces:[[239,305]]},
  track137: {src:'assets/ref/cast/nube-2.png', crop:[0,0,712,1447], faces:[[382,167]]},
  track138: {src:'assets/ref/cast/bit-0.png', crop:[0,0,590,1451], faces:[[291,215]]},
  track139: {src:'assets/ref/cast/bit-0.png', crop:[0,0,590,1451], faces:[[291,215]]},
  track140: {src:'assets/ref/cast/kami-1.png', crop:[0,0,403,724], faces:[[219,92]]},
  track141: {src:'assets/ref/cast/kami-11.png', crop:[0,0,358,878], faces:[[161,117]]},
  track142: {src:'assets/ref/cast/kami-4.png', crop:[0,0,323,712], faces:[[160,106]]},
  track143: {src:'assets/ref/cast/pencils-0.png', crop:[0,0,289,720], faces:[[126,81]]},
  track144: {src:'assets/ref/cast/kami-8.png', crop:[0,0,261,873], faces:[[155,92]]},
  track145: {src:'assets/ref/cast/kami-3.png', crop:[0,0,286,724], faces:[[132,90]]},
  track146: {src:'assets/ref/cast/kami-2.png', crop:[0,0,420,722], faces:[[196,82]]},
  track147: {src:'assets/ref/cast/kami-4.png', crop:[0,0,323,712], faces:[[160,106]]},
  track148: {src:'assets/ref/cast/kami-4.png', crop:[0,0,323,712], faces:[[160,106]]},
  track149: {src:'assets/ref/cast/kami-1.png', crop:[0,0,403,724], faces:[[219,92]]},
  track150: {src:'assets/ref/cast/kami-4.png', crop:[0,0,323,712], faces:[[160,106]]},
  track151: {src:'assets/ref/cast/kami-4.png', crop:[0,0,323,712], faces:[[160,106]]},
  track152: {src:'assets/ref/cast/trillion-0.png', crop:[0,0,286,883], faces:[[96,81]]},
  track153: {src:'assets/ref/cast/trillion-1.png', crop:[0,0,295,878], faces:[[160,76]]},
  track154: {src:'assets/ref/cast/trillion-0.png', crop:[0,0,286,883], faces:[[96,81]]},
  track155: {src:'assets/ref/cast/trillion-2.png', crop:[0,0,309,874], faces:[[156,83]]},
  track156: {src:'assets/ref/cast/trillion-0.png', crop:[0,0,286,883], faces:[[96,81]]},
  track157: {src:'assets/ref/cast/liar-1.png', crop:[0,0,318,1180], faces:[[201,88]]},
  track158: {src:'assets/ref/cast/hotel-0.png', crop:[0,0,180,509], faces:[[64,47]]},
  track159: {src:'assets/ref/cast/taso-0.png', crop:[0,0,348,949], faces:[[186,97]]},
  track160: {src:'assets/ref/cast/taso-0.png', crop:[0,0,348,949], faces:[[186,97]]},
  track161: {src:'assets/ref/cast/taso-1.png', crop:[0,0,467,1010], faces:[[151,83]]},
  track162: {src:'assets/ref/cast/taso-0.png', crop:[0,0,348,949], faces:[[186,97]]},
  track163: {src:'assets/ref/cast/konin-0.png', crop:[0,0,437,1007], faces:[[195,116]]},
  track164: {src:'assets/ref/cast/ficotorista-0.png', crop:[0,0,494,962], faces:[[247,98]]},
  track165: {src:'assets/ref/cast/dozleDance-2.png', crop:[0,0,286,911], faces:[[144,99]]},
  track166: {src:'assets/ref/cast/dozle-2.png', crop:[0,0,450,1012], faces:[[245,112]]},
  track167: {src:'assets/ref/cast/yumemita-0.png', crop:[0,0,503,731], faces:[[265,95]]},
  track168: {src:'assets/ref/cast/yumemita-0.png', crop:[0,0,503,731], faces:[[265,95]]},
  track169: {src:'assets/ref/cast/yumemita-0.png', crop:[0,0,503,731], faces:[[265,95]]},
  track170: {src:'assets/ref/cast/yumemita-0.png', crop:[0,0,503,731], faces:[[265,95]]},
  track171: {src:'assets/ref/cast/yumemita-0.png', crop:[0,0,503,731], faces:[[265,95]]},
  track172: {src:'assets/ref/cast/yumemita-0.png', crop:[0,0,503,731], faces:[[265,95]]},
  track173: {src:'assets/ref/cast/sugar-0.png', crop:[0,0,420,836], faces:[[235,80]]},
  track174: {src:'assets/ref/cast/bluelock-0-full.png', crop:[0,0,240,713], faces:[[114,84]]},
  track175: {src:'assets/ref/cast/bluelock-0-full.png', crop:[0,0,240,713], faces:[[114,84]]},
  track176: {src:'assets/ref/cast/tsubasa-0.png', crop:[0,0,171,361], faces:[[76,38]]},
  track177: {src:'assets/ref/cast/tsubasa-0.png', crop:[0,0,171,361], faces:[[76,38]]},
  track178: {src:'assets/ref/cast/tsubasa-23.png', crop:[0,0,576,865], faces:[[116,281]]},
  track179: {src:'assets/ref/cast/tsubasa-0.png', crop:[0,0,171,361], faces:[[76,38]]},
  track180: {src:'assets/ref/cast/arale-0.png', crop:[0,0,341,727], faces:[[181,96]]},
  track181: {src:'assets/ref/cast/arale-1.png', crop:[0,0,409,732], faces:[[189,107]]},
  track182: {src:'assets/ref/cast/arale-2.png', crop:[0,0,409,733], faces:[[202,110]]},
  track183: {src:'assets/ref/cast/howto-0.png', crop:[0,0,275,724], faces:[[146,79]]},
  track184: {src:'assets/ref/cast/cider-0.png', crop:[0,0,334,708], faces:[[172,71]]},
  track185: {src:'assets/ref/cast/pyoco-0.png', crop:[0,0,324,407], faces:[[169,157]]},
  track186: {src:'assets/ref/cast/bishonen-0.png', crop:[0,0,231,811], faces:[[104,97]]},
  track187: {src:'assets/ref/cast/haru-0.png', crop:[0,0,351,879], faces:[[179,102]]},
  track189: {src:'assets/ref/cast/ririsa-0.png', crop:[0,0,226,708], faces:[[115,85]]},
  track190: {src:'assets/ref/cast/ririsa-0.png', crop:[0,0,226,708], faces:[[115,85]]},
  track191: {src:'assets/ref/cast/bleach-0.png', crop:[0,0,429,1044], faces:[[219,93]]},
  track192: {src:'assets/ref/cast/oraf-0.png', crop:[0,0,377,714], faces:[[146,73]]},
  track193: {src:'assets/ref/cast/kiseki-3.png', crop:[0,0,198,653], faces:[[95,71]]},
  track194: {src:'assets/ref/cast/umm-1.png', crop:[0,0,245,715], faces:[[107,81]]},
  track195: {src:'assets/ref/cast/puniru-0.png', crop:[0,0,424,690], faces:[[235,203]]},
  track196: {src:'assets/ref/cast/puniru-0.png', crop:[0,0,424,690], faces:[[235,203]]},
  track197: {src:'assets/ref/cast/puniru-0.png', crop:[0,0,424,690], faces:[[235,203]]},
  track198: {src:'assets/ref/cast/puniru-0.png', crop:[0,0,424,690], faces:[[235,203]]},
  track199: {src:'assets/ref/cast/puniru-0.png', crop:[0,0,424,690], faces:[[235,203]]},
  track200: {src:'assets/ref/cast/hanamaru-0.png', crop:[0,0,296,681], faces:[[168,86]]},
  track201: {src:'assets/ref/cast/jikan-0.png', crop:[0,0,1076,1500], faces:[[580,357]]},
  track202: {src:'assets/ref/cast/jikan-0.png', crop:[0,0,1076,1500], faces:[[580,357]]},
  track203: {src:'assets/ref/cast/jikan-0.png', crop:[0,0,1076,1500], faces:[[580,357]]},
  track204: {src:'assets/ref/cast/jikan-0.png', crop:[0,0,1076,1500], faces:[[580,357]]},
  track205: {src:'assets/ref/cast/jikan-0.png', crop:[0,0,1076,1500], faces:[[580,357]]},
  track206: {src:'assets/ref/cast/hamehura-0.png', crop:[0,0,352,658], faces:[[164,65]]},
  track207: {src:'assets/ref/cast/hamehura-1.png', crop:[0,0,345,717], faces:[[116,66]]},
  track208: {src:'assets/ref/cast/hamehura-0.png', crop:[0,0,352,658], faces:[[164,65]]},
  track209: {src:'assets/ref/cast/hamehura-0.png', crop:[0,0,352,658], faces:[[164,65]]},
  track210: {src:'assets/ref/cast/hamehura-0.png', crop:[0,0,352,658], faces:[[164,65]]},
  track211: {src:'assets/ref/cast/hamehura-1.png', crop:[0,0,345,717], faces:[[116,66]]},
  track212: {src:'assets/ref/cast/level99-0.png', crop:[0,0,579,1044], faces:[[299,108]]},
  track213: {src:'assets/ref/cast/level99-0.png', crop:[0,0,579,1044], faces:[[299,108]]},
  track214: {src:'assets/ref/cast/level99-6.png', crop:[0,0,638,1044], faces:[[309,112]]},
  track215: {src:'assets/ref/cast/magnet-0.png', crop:[0,0,429,695], faces:[[217,177]]},
  track216: {src:'assets/ref/cast/kuranika-0.png', crop:[0,0,341,1044], faces:[[161,98]]},
  track217: {src:'assets/ref/cast/kuranika-1.png', crop:[0,0,284,1044], faces:[[113,98]]},
  track218: {src:'assets/ref/cast/koresawa-0.png', crop:[0,0,238,361], faces:[[113,109]]},
  track219: {src:'assets/ref/cast/danjoru-1.png', crop:[0,0,419,1044], faces:[[190,98]]},
  track220: {src:'assets/ref/cast/danjoru-1.png', crop:[0,0,419,1044], faces:[[190,98]]},
  track221: {src:'assets/ref/cast/bakuman-1.png', crop:[0,0,219,706], faces:[[98,77]]},
  track222: {src:'assets/ref/cast/bakuman-1.png', crop:[0,0,219,706], faces:[[98,77]]},
  track223: {src:'assets/ref/cast/haru-0.png', crop:[0,0,351,879], faces:[[179,102]]},
  track224: {src:'assets/ref/cast/haru-0.png', crop:[0,0,351,879], faces:[[179,102]]},
  track225: {src:'assets/ref/cast/yakitate-0.png', crop:[0,0,363,731], faces:[[242,91]]},
  track226: {src:'assets/ref/cast/yakitate-2.png', crop:[0,0,303,714], faces:[[167,75]]},
  track227: {src:'assets/ref/cast/yakitate-7.png', crop:[0,0,287,696], faces:[[135,73]]},
  track228: {src:'assets/ref/cast/yakitate-1.png', crop:[0,0,276,734], faces:[[143,76]]},
  track229: {src:'assets/ref/cast/yakitate-5.png', crop:[0,0,354,728], faces:[[154,71]]},
  track230: {src:'assets/ref/cast/yakitate-8.png', crop:[0,0,272,706], faces:[[150,80]]},
  track231: {src:'assets/ref/cast/yakitate-3.png', crop:[0,0,256,736], faces:[[141,75]]},
  track232: {src:'assets/ref/cast/yakitate-2.png', crop:[0,0,303,714], faces:[[167,75]]},
  track233: {src:'assets/ref/cast/yakitate-0.png', crop:[0,0,363,731], faces:[[242,91]]},
  track234: {src:'assets/ref/atashinchi/kv.png', crop:[0,0,1500,906], faces:[[249,472],[626,541],[963,550],[1298,460]]},
  hachinai: {src:'assets/ref/hachinai/cover.png', crop:[0,0,720,720], faces:[[179,51],[532,51],[190,411],[553,411]]},
  revue: {src:'assets/ref/revue/cover.png', crop:[0,0,1920,1080], faces:[[100,699],[330,674],[547,700],[728,565],[951,710],[1199,673],[1413,716],[1591,729],[1780,719],[107,407],[389,503],[559,453],[843,388],[1120,388],[1328,470],[1527,446],[1805,520],[130,312],[348,297],[597,311],[807,333],[1071,287],[1359,307],[1534,287],[1805,287],[132,196],[358,197],[610,196],[838,196],[1072,196],[1336,196],[1593,197],[1806,197]]},
  aparank: {src:'assets/ref/aparank/cover.png', crop:[0,0,1920,1080], faces:[[156,218],[480,218],[802,218],[1129,218],[1447,218],[138,364],[1750,218],[416,365],[685,364],[944,364],[136,517],[410,517],[1774,365],[672,603],[954,517],[1261,517],[1485,517],[1244,541],[1509,576],[1782,677]]},
  ameagari: {src:'assets/ref/ameagari/kv.png', crop:[0,0,1280,720], faces:[[140,144],[480,227],[776,260],[1036,143]]},
  forger: {src:'assets/ref/forger/cover.png', crop:[0,0,720,720], faces:[[163,38],[546,70],[189,425],[449,440]]},
  spyfamily: {src:'assets/ref/spyfamily/cover.png', crop:[0,0,720,720], faces:[[171,51],[550,51],[194,411],[543,411]]},
  mobseka: {src:'assets/ref/mobseka/cover.png', crop:[0,0,1080,1080], faces:[[191,49],[536,49],[908,49],[180,408],[529,409],[903,409],[190,769],[538,768],[898,769]]},
  goddess: {src:'assets/ref/goddess-cafe/cover.png', crop:[0,0,1920,1080], faces:[[163,58],[476,58],[820,58],[1138,58],[1436,58],[1778,57],[174,598],[488,597],[818,598],[1127,597],[1445,597],[1777,597]]},
  osamake: {src:'assets/ref/osamake/cover.png', crop:[0,0,1600,720], faces:[[163,95],[503,94],[806,94],[1124,94],[1455,94]]},
  osamakeED: {src:'assets/ref/osamake/ed-cover.png', crop:[0,0,720,720], faces:[[192,49],[543,49],[182,408],[542,409]]},
  osamakeSOS: {src:'assets/ref/osamake/paradise-sos-cover.png', crop:[0,0,960,720], faces:[[164,97],[486,98],[824,98]]},
  twincrew: {src:'assets/ref/hachinai/twincrew-cover.png', crop:[0,0,720,720], faces:[[182,97],[553,97]]},
  blitzwing: {src:'assets/ref/blitzwing/group.png', crop:[0,0,1920,1080], faces:[[959,652],[319,652],[959,113],[1600,652],[320,112],[1600,113]]},
  baka: {src:'assets/ref/cast/baka-0.png', crop:[0,0,142,372], faces:[[69,23]]},
  keiken: {src:'assets/ref/cast/yumemita-3.png', crop:[0,0,455,725], faces:[[246,90]]},
  mikansei: {src:'assets/ref/cast/riot-11.png', crop:[0,0,765,2204], faces:[[409,220]]},
  oneforeverything: {src:'assets/ref/cast/riotem-0.png', crop:[0,0,1463,2159], faces:[[789,87]]},
  identity: {src:'assets/ref/cast/nagase-0.png', crop:[0,0,208,604], faces:[[104,65]]},
  climaxjump: {src:'assets/ref/cast/blitzwing-2-full.png', crop:[0,0,326,715], faces:[[152,84]]},
  unmei: {src:'assets/ref/unmei/cover.webp', crop:[0,0,1600,900], faces:[[800,205],[425,203],[1175,270]]},
  ace: {src:'assets/ref/ace/cover.webp', crop:[0,0,1600,900], faces:[[800,166],[478,257],[190,172],[1405,191],[1110,397]]},
  kokoroe: {src:'assets/ref/kokoroe/cover.webp', crop:[0,0,1231,693], faces:[[828,251]]},
  major: {src:'assets/ref/kokoroe/major.webp', crop:[0,0,750,421], faces:[[374,213],[74,76],[196,32],[594,34],[147,325],[642,293]]},
  since: {src:'assets/ref/since/cover.webp', crop:[0,0,750,421], faces:[[76,100],[222,100],[370,98],[522,95],[676,99]]},
  vwest: {src:'assets/ref/vwest/group.png', crop:[0,0,1920,1080], faces:[]},
  breakshoot: {src: 'assets/ref/breakshoot-cover.png', crop: [0, 0, 720, 720],
    faces: [[142, 145], [288, 145], [433, 145], [579, 145], [142, 338], [288, 338], [433, 338], [579, 338], [142, 531], [288, 531], [433, 531], [579, 531]]},
  growup: {src: 'assets/ref/growup/group.png', crop: [0, 0, 1920, 1080],
    faces: [[190, 89], [571, 89], [935, 89], [1340, 89], [1706, 89], [193, 629], [565, 629], [958, 629], [1342, 629], [1726, 629]]},
  best4u: {src: 'assets/best4u-cover.webp', crop: [0, 38, 673, 537],
    faces: [[118, 110], [195, 160], [272, 124], [372, 127], [455, 157], [533, 102], [238, 234], [305, 242], [385, 224]]},
  rooftop: {src: 'assets/ref/rooftop6.webp', crop: [0, 0, 1536, 1024],
    faces: [[195, 195], [400, 190], [680, 140], [925, 250], [1165, 225], [1385, 250]]},
  stage: {src: 'assets/ref/stage9.webp', crop: [0, 0, 1774, 887],
    faces: [[195, 165], [345, 200], [510, 195], [690, 195], [860, 215], [1060, 205], [1235, 215], [1400, 205], [1580, 190]]},
  anaru: {src: 'assets/ref/anaru6.png', crop: [0, 0, 1920, 1080],
    faces: [[181, 369], [588, 377], [919, 402], [1216, 372], [1486, 367], [1726, 380]]},
  // 風の中は走るっきゃないっ！：使用者提供的單曲封面（©むちまろ／講談社・アニプレックス）
  kaze: {src: 'assets/ref/kaze-cover.jpg', crop: [0, 0, 1279, 720],
    faces: [[375, 170]]},
  // 招財喵布布八人：由 tools/build-group.mjs 把 tools/cutout-solo.mjs 的切圖拼成群像
  lucky8: {src: 'assets/ref/lucky8.png', crop: [0, 0, 1920, 1080],
    faces: [[234, 111], [720, 104], [718, 644], [1195, 644], [1198, 104], [1679, 105], [244, 644], [1674, 644]]},
  aiura: {src: 'assets/ref/aiura-group.png', crop: [0, 0, 1920, 1080],
    faces: [[976, 285], [425, 287], [1469, 294]]},
  // 超かぐや姫！：畫面取自歌詞影片，再由 imagegen 重畫成有手有腳的全身立繪並拼成群像
  kaguya: {src: 'assets/ref/kaguya-group.png', crop: [0, 0, 1920, 1080],
    faces: [[960, 297], [420, 436], [1520, 454]]},
  // メモリーズオフ 双想：使用者提供的 Forever＆ever 單曲封面
  forever: {src: 'assets/ref/forever/cover.png', crop: [0, 0, 727, 720],
    faces: [[250, 115], [500, 120], [195, 360], [400, 310], [360, 500], [165, 590]]},
  // 月に向かって撃て：使用者提供的官方 MV 截圖，已裁掉底部播放器 UI
  tsuki: {src: 'assets/ref/tsuki-cover.jpg', crop: [0, 0, 1279, 600],
    faces: [[640, 285]]},
  // 十二人制服群像。声の軌跡已改用真夜中ハートチューン的 tsuki 主視覺，這張不再掛在任何一首歌上。
  casual: {src: 'assets/ref/casual-remade/group.png', crop: [0, 0, 1920, 1080],
    faces: []},
  // 才女のお世話：八張官方立繪由 tools/build-osewa.mjs 去背並拼成學院禮堂群像
  osewa: {src: 'assets/ref/osewa/group.png', crop: [0, 0, 1920, 1080],
    faces: [[957, 371], [629, 373], [1285, 373], [411, 196], [259, 393], [972, 165], [1499, 196], [1698, 393]]},
  // FX戦士くるみちゃん：四張官方透明立繪，由 tools/cutout-fx.py 裁切並拼成 K 線走勢群像
  fx: {src: 'assets/ref/fx-group.png', crop: [0, 0, 1920, 1080],
    faces: [[281, 423], [704, 370], [1197, 423], [1620, 439]]},
  // 人にやさしく：四張官方立繪由 tools/cutout-rolling.py 去背並拼成夜景街道群像
  rolling: {src: 'assets/ref/rolling-group.png', crop: [0, 0, 1920, 1080],
    faces: [[324, 188], [693, 188], [1129, 187], [1549, 187]]},
  // 未来は僕等の手の中：官方九人合圖（©ろくでなしBLUES）由 tools/cutout-mirai.py 去背
  mirai: {src: 'assets/ref/mirai-group.png', crop: [0, 0, 1920, 1080],
    faces: [[930, 189]]},
  // 逆境無頼カイジ：白底八人立繪由 tools/cutout-kaiji.py 去背並拼成群像
  kaiji: {src: 'assets/ref/kaiji-group.png', crop: [0, 0, 1920, 1080],
    faces: [[114, 282], [332, 284], [535, 287], [762, 287], [990, 291], [1212, 290], [1434, 285], [1733, 291]]},
  // INSIDE IDENTITY：使用者提供的封面（紅底撕紙邊），四人立繪由 tools/cutout-inside.py 從透明人物圖切出
  inside: {src: 'assets/ref/inside-identity/cover.jpg', crop: [0, 0, 1279, 720],
    faces: [[293, 147], [521, 146], [758, 79], [1013, 130]]},
  // soldier game：rufome（五十嵐梨花・倉持みると・ソフィア・ヴァレンタイン）三人官方立繪並排
  rufome: {src: 'assets/ref/rufome/cover.png', crop: [0, 0, 960, 720],
    faces: [[156, 103], [497, 103], [790, 114]]},
  // 龍ヶ嬢七々々の埋蔵金：官方角色頁的十五張角色卡切出全身立繪，排成兩排合圖
  nanana: {src: 'assets/ref/nanana/group.png', crop: [0, 0, 1920, 1080],
    faces: [[123, 116], [361, 134], [595, 117], [842, 116], [1082, 116], [1323, 116], [1555, 116], [1783, 130], [151, 449], [431, 448], [648, 509], [939, 677], [1234, 448], [1509, 450], [1774, 448]]},
  // 上を向いて歩こう：夜空與粉紅髮女孩（tools/build-nemu-group.mjs 合成）
  nemu: {src: 'assets/ref/nemu-group.png', crop: [0, 0, 1920, 1080],
    faces: [[868, 310]]},
  // 恋愛フロップス：五位女主角的官方全身立繪，合成紫→粉→金的閃電背景（tools/cutout-loveflops.py）
  loveflops: {src: 'assets/ref/loveflops/group.png', crop: [0, 0, 1920, 1080],
    faces: [[280, 301], [1058, 249], [1675, 311], [1335, 285], [641, 302]]},
  // lost in the white／With You：同一組立繪的雪白版本
  loveflopsWhite: {src: 'assets/ref/loveflops/group-white.png', crop: [0, 0, 1920, 1080],
    faces: [[280, 301], [1058, 249], [1675, 311], [1335, 285], [641, 302]]},
  // ガールフレンド（仮）：五位女主角的官方全身立繪，合成粉紅波點與貼紙背景（tools/cutout-girlfriend.py）
  girlfriend: {src: 'assets/ref/girlfriend/group.png', crop: [0, 0, 1920, 1080],
    faces: [[285, 286], [672, 303], [993, 266], [1381, 281], [1666, 291]]},
  // 進化系Girl：單曲封面（五位少女的樂團演出）
  girlfriendShinka: {src: 'assets/ref/girlfriend/cover-shinka.jpg', crop: [0, 0, 750, 421],
    faces: [[150, 192], [255, 182], [378, 160], [505, 162], [650, 182]]},
  // 死んだ！／泥棒建設：五位成員的官方全身立繪，合成深夜紫→洋紅的萬聖夜舞台（tools/cutout-shinda.py）
  shinda: {src: 'assets/ref/shinda/group.png', crop: [0, 0, 1920, 1080],
    faces: [[199, 387], [593, 313], [963, 294], [1332, 298], [1683, 326]]},
  // Shape My Story／やのあんな：單曲封面上的大和ゆら與鹿島そのら
  shapeMyStory: {src: 'assets/ref/shape-my-story/cover.jpg', crop: [0, 0, 730, 720],
    faces: [[190, 325], [585, 115]]},
  // おいでよ亀有／両津勘吉とこち亀うぃ～ん少年合唱団：四位巡查的夏日海灘合圖
  oideyoKameari: {src: 'assets/ref/nagisa/group.png', crop: [0, 0, 1920, 1080],
    faces: [[200, 240], [698, 225], [1130, 212], [1620, 268]]},
  // Everybody Can Do!／TOKIO：四位巡查的晴空高架公路合圖（tools/build-everybody-can-do-art.py）
  everybodyCanDo: {src: 'assets/ref/everybody-can-do/group.png', crop: [0, 0, 1920, 1080],
    faces: [[200, 329], [694, 313], [1145, 303], [1626, 361]]},
  // 淑女の夢は万華鏡／奥菜恵：單曲封面上的両津勘吉、中川圭一與秋本麗子
  ladyKaleidoscope: {src: 'assets/ref/lady-kaleidoscope/cover.jpg', crop: [0, 0, 300, 581],
    faces: [[187, 122], [55, 125], [120, 212]]},
  // いいことあるさ／THE COLLECTORS：四位巡查的晴朗藍天與亀有公園前草地（tools/build-ii-koto-aru-sa-group.py）
  iiKotoAruSa: {src: 'assets/ref/ii-koto-aru-sa/group.png', crop: [0, 0, 1920, 1080],
    faces: [[227, 241], [1609, 274], [1150, 285], [697, 319]]},
  // 渚の女王様／8cm lover 〜男性 VOCAL〜：四位巡查的盛夏海灘合圖（tools/cutout-kochikame.py）
  nagisa: {src: 'assets/ref/nagisa/group.png', crop: [0, 0, 1920, 1080],
    faces: [[200, 270], [698, 253], [1127, 243], [1617, 303]]},
  // ブウェーのビヤビヤ／所ジョージ：四位巡查的漫畫爆走風放射線合圖（tools/build-buwee-no-biyabiya-art.py）
  buweeNoBiyabiya: {src: 'assets/ref/buwee-no-biyabiya/group.png', crop: [0, 0, 1920, 1080],
    faces: [[470, 258], [905, 304], [1290, 298], [1655, 324]]},
  // ジュゲム（こち亀バージョン）／両津勘吉and大江戸台風族：四位巡查的大江戶夜祭與兩津颱風（tools/build-jugeum-art.py）
  jugeum: {src: 'assets/ref/jugeum/group.png', crop: [0, 0, 1920, 1080],
    faces: [[198, 348], [698, 349], [1102, 344], [1593, 351]]},
  // ナイスな心意気／嵐：四位巡查的夏日海灘合圖（こちら葛飾区亀有公園前派出所 ED9）
  naisuNaKokoroiki: {src: 'assets/ref/naisu-na-kokoroiki/group.png', crop: [0, 0, 1920, 1080],
    faces: [[200, 270], [698, 253], [1127, 243], [1617, 303]]},
  // ダイヤモンドハッピー／乙宗 梢、夕霧 綴理、藤島 慈：官方影片封面（粉紅邊框與三人偶像服）
  diamondHappy: {src: 'assets/ref/diamond-happy/cover.jpg', crop: [0, 0, 1280, 720],
    faces: [[640, 205], [180, 290], [1010, 280]]},
  // 常夏☆サンシャイン／みらくらぱーく！：盛夏海灘的三人全身立繪（大沢瑠璃乃置中）
  manatsuSunshine: {src: 'assets/ref/manatsu-sunshine/group.png', crop: [0, 0, 1920, 1080],
    faces: [[864, 336], [1603, 339], [304, 344]]},
  // 夏色えがおで1,2,Jump!／蓮ノ空女学院スクールアイドルクラブ：盛夏海灘的九人合圖（tools/build-natsuiro-egao-art.py）
  natsuiroEgao: {src: 'assets/ref/natsuiro-egao/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1013, 382], [455, 234], [250, 384], [717, 235], [1189, 219], [1495, 249], [524, 434], [1328, 389], [1613, 427]]},
  // 僕らのLIVE 君とのLIFE／蓮ノ空女学院スクールアイドルクラブ：春日校園舞台的六人合圖（tools/build-bokura-no-live-art.py）
  bokuraNoLive: {src: 'assets/ref/bokura-no-live/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1013, 377], [436, 224], [1486, 217], [991, 187], [242, 423], [1598, 393]]},
  // Welcome!／乙宗 梢：金澤 GAMERS 書店看板娘的官方主視覺（橘色圍裙、書架與 Welcome! 標誌）
  welcome: {src: 'assets/ref/welcome/cover.jpg', crop: [0, 0, 1280, 720],
    faces: [[552, 148]]},
  // 浅草Guilty Girlの歌／高橋ポルカ：淺草雷門與五重塔剪影的檸檬黃斜紋主視覺（tools/build-asakusa-guilty-girl-art.py）
  asakusaGuiltyGirl: {src: 'assets/ref/asakusa-guilty-girl/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1003, 214]]},
  // What is my LIFE?／いきづらい部！：晴空放射光芒舞台上十位成員的兩排全身合圖（tools/build-what-is-my-life-art.py）
  whatIsMyLife: {src: 'assets/ref/what-is-my-life/group.png', crop: [0, 0, 1920, 1080],
    faces: [[332, 270], [658, 254], [931, 236], [1269, 248], [1630, 242], [164, 354], [596, 351], [937, 365], [1331, 307], [1718, 312]]},
  // Dou-Da？ DOING！／いきづらい部！：藍天金框二階舞台上十位成員的兩排全身合圖（tools/cutout-ikizurai.py）
  douDaDoing: {src: 'assets/ref/dou-da-doing/group.png', crop: [0, 0, 1920, 1080],
    faces: [[984, 608], [244, 611], [577, 132], [587, 606], [1333, 607], [1675, 130], [239, 119], [947, 142], [1685, 578], [1317, 106]]},
  // 君じゃなきゃダメみたい／Plumina（いきづらい部！）：水藍格紋、粉彩「会いたい」泡泡與三人的官方 Lyric Video 風格主視覺（tools/build-kimi-ja-nakya-art.py）
  kimiJaNakya: {src: 'assets/ref/kimi-ja-nakya/group.png', crop: [0, 0, 1920, 1080],
    faces: [[468, 314], [934, 293], [1460, 280]]},
  koiSuruFortuneCookie: {src: 'assets/ref/koi-suru-fortune-cookie/group.png', crop: [0, 0, 1920, 1080],
    faces: [[839, 309], [1232, 305], [259, 333], [1627, 310]]},
  // 大胆! Party time!／Plumina（いきづらい部！）：粉黃斜紋、水玉、三角旗與氣球的派對舞台三人合圖（tools/build-daitan-party-time-art.py）
  daitanPartyTime: {src: 'assets/ref/daitan-party-time/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1578, 294], [934, 308], [351, 226]]},
  // REGAIN AGAIN LLLLOVE／いきづらい部！：霓虹靛紫與洋紅舞台、發光愛心與十位成員的雙排站位（tools/build-regain-again-art.py）
  regainAgain: {src: 'assets/ref/regain-again/group.png', crop: [0, 0, 1920, 1080],
    faces: [[340, 295], [667, 272], [931, 245], [1259, 265], [1620, 269], [165, 380], [595, 369], [937, 381], [1332, 326], [1717, 339]]},
  // Silent Stella／SH1ON from いきづらい部！（佐々木翔音）：午夜藍星空、軌道環與月牙行星的個人曲主視覺（tools/build-silent-stella-art.py）
  silentStella: {src: 'assets/ref/silent-stella/group.png', crop: [0, 0, 1920, 1080],
    faces: [[624, 176]]},
  // それゆけ！学級委員長／月ノ美兎（にじさんじ）：黑板粉筆字、音符與木框的教室主視覺（tools/build-gakkyu-iinchou-art.py）
  gakkyuIinchou: {src: 'assets/ref/gakkyu-iinchou/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1400, 157]]},
  // 大大大大大好きな君へ♡／にじさんじ五人（月ノ美兎×星川サラ×文野環×周央サンゴ×ソフィア・ヴァレンタイン）：紅粉格紋、水玉與愛心的五人合圖（tools/cutout-nijisanji5.py）
  daisukiNaKimiHe: {src: 'assets/ref/daisuki-na-kimi-he/group.png', crop: [0, 0, 1920, 1080],
    faces: [[959, 191], [1365, 259], [1683, 232], [237, 245], [534, 221]]},
  // キラッとアイズ／根羽清ココロ（ロート製薬公式Vtuber）：亮青蜂巢格、檸檬黃與粉紅、藍框字卡的官方 MV 風格主視覺（tools/build-kiratto-eyes-art.py）
  kirattoEyes: {src: 'assets/ref/kiratto-eyes/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1410, 156]]},
  // I LOVE MEでいられるように／ナナヲアカリ feat. 湊あくあ：粉紅格紋、放射光芒與「I LOVE ME!」大字，兩位角色立繪（tools/build-ilove-me-art.py）
  iloveMe: {src: 'assets/ref/ilove-me/group.png', crop: [0, 0, 1920, 1080],
    faces: [[530, 600], [1349, 575]]},
  // これからのSomeday／μ's：天空藍放射、校園格紋與標題，九位成員學生服立繪（tools/build-korekara-no-someday-art.py）
  korekaraSomeday: {src: 'assets/ref/korekara-no-someday/group.png', crop: [0, 0, 1920, 1080],
    faces: [[737, 514], [297, 439], [379, 560], [1169, 548], [1561, 542], [927, 384], [627, 429], [1240, 412], [1630, 439]]},
  // Music S.T.A.R.T!!／μ's：晴空放射光芒、九色三角旗與彩虹標題，九位成員圍繞中央的西木野真姫（tools/cutout-muse.py）
  muse: {src: 'assets/ref/music-start/group.png', crop: [0, 0, 1920, 1080],
    faces: [[434, 582], [1418, 581], [166, 603], [1751, 592], [311, 526], [963, 469], [697, 517], [1571, 535], [1223, 512]]},
  // Drive Your Heart：使用者提供的單曲封面（720×720，五位團員）；立繪由 tools/register-drive-heart-cast.py 從封面切出
  driveHeart: {src: 'assets/ref/drive-your-heart/cover.jpg', crop: [0, 0, 720, 720],
    faces: [[68, 178], [222, 200], [370, 168], [505, 142], [648, 188]]},
  // 恋するMODE／Rin'ca：使用者提供的 D.C.4 Vocalsongs 封面（354×363）；立繪由 tools/register-koisuru-mode-cast.py 從封面切出
  koisuruMode: {src: 'assets/ref/koisuru-mode/cover.jpg', crop: [0, 0, 354, 363],
    faces: [[160, 186], [190, 62], [60, 262], [283, 275], [45, 38]]},
  // メグリメグル世界／yozuca*：使用者提供的 D.C.5 單曲封面（720×720 單人特寫）；立繪由 tools/register-megurimeguru-cast.py 做成圓角卡片
  meguri: {src: 'assets/ref/megurimeguru/cover.jpg', crop: [0, 0, 720, 720],
    faces: [[110, 240]]},
  // 影響力∞アイドル／MARUMOCHI from HoneyWorks × ハコニワリリィ：使用者提供的單曲封面（567×567 魔女半身）；立繪由 tools/register-influence-idol-cast.py 以 Vision 去背
  influenceIdol: {src: 'assets/ref/influence-idol/cover.jpg', crop: [0, 0, 567, 567],
    faces: [[360, 195]]},
  // ケロッ!とマーチ／るる＆フリモメン（SynthV）：使用者提供的翻唱 MV 縮圖（750×376，已去掉時長標籤）；立繪由 tools/register-kerotto-march-cast.py 做成圓角卡片
  kerotto: {src: 'assets/ref/kerotto-march/art.jpg', crop: [0, 0, 750, 376],
    faces: [[85, 95], [620, 90]]},
  // 恋はア・ラ・モード／尾丸ポルカ（cover）：官方 MV 封面（1280×720，尾丸ポルカ與馬戲團小狗、黑膠唱片）；立繪由 tools/register-koi-wa-a-la-mode-cast.py 裁成圓角卡片
  alaMode: {src: 'assets/ref/koi-wa-a-la-mode/art.jpg', crop: [0, 0, 1280, 720],
    faces: [[440, 230]]},
  // D.C.4 ～新しい世界～／Rin'ca：官方 OP 主視覺（1264×711 五人）；立繪由 tools/register-atarashii-sekai-cast.py 裁成圓角卡片
  atarashii: {src: 'assets/ref/atarashii-sekai/cover.jpg', crop: [0, 0, 1264, 711],
    faces: [[68, 70], [406, 64], [440, 292], [318, 570], [848, 350]]},
  // PARTY☆NIGHT (D-POP Version)／真田アサミ・沢城みゆき・氷上恭子・明坂聡美・伊藤彩沙：官方 720×720 五人封面；立繪由 tools/register-party-night-cast.py 裁成圓角卡片
  partyNight: {src: 'assets/ref/party-night/cover.jpg', crop: [0, 0, 720, 720],
    faces: [[300, 468], [205, 160], [110, 362], [450, 165], [580, 372]]},
  // 雨ときどき晴れのち虹／風男塾：使用者提供的 354×445 イナズマイレブン 雷門中八人封面；立繪由 tools/register-ame-nochi-niji-cast.py 裁成圓角卡片
  ameNiji: {src: 'assets/ref/ame-nochi-niji/cover.jpg', crop: [0, 0, 354, 445],
    faces: [[170, 45], [87, 100], [250, 95], [140, 145], [212, 175], [285, 235], [85, 255], [170, 285]]},
  // 人生わははっ！／風男塾：使用者提供的 354×445 イナズマイレブン 雷門中八人封面（ED2 形象）；立繪沿用 ameNiji 群組
  wahaha: {src: 'assets/ref/jinsei-wahaha/cover.jpg', crop: [0, 0, 354, 445],
    faces: [[170, 45], [87, 100], [250, 95], [140, 145], [212, 175], [285, 235], [85, 255], [170, 285]]},
  // Across my world／knotlamp：銀河へキックオフ!! 3 完結編 354×565 九人封面；立繪由 tools/register-across-my-world-cast.py 裁成圓角卡片
  galaxyKickoff: {src: 'assets/ref/across-my-world/cover.jpg', crop: [0, 0, 354, 565],
    faces: [[56, 158], [125, 200], [225, 203], [315, 168], [32, 258], [300, 255], [92, 330], [180, 275], [288, 330]]},
  // Winners／G・GRIP：新世紀GPXサイバーフォーミュラ11 354×513 九人封面；立繪由 tools/register-winners-cast.py 裁成圓角卡片
  cyberFormula: {src: 'assets/ref/winners/cover.jpg', crop: [0, 0, 354, 513],
    faces: [[202, 110], [155, 320], [75, 108], [288, 125], [35, 300], [275, 330], [28, 187], [62, 238], [116, 262]]},
  // identity crisis／CaYOCO：新世紀GPXサイバーフォーミュラ SAGA 354×513 九人封面（與 Winners 同圖）；立繪沿用 cyberFormula 群組
  identityCrisis: {src: 'assets/ref/identity-crisis/cover.jpg', crop: [0, 0, 354, 513],
    faces: [[202, 110], [155, 320], [75, 108], [288, 125], [35, 300], [275, 330], [28, 187], [62, 238], [116, 262]]},
  // I'll Come／G・GRIP：新世紀GPXサイバーフォーミュラ OP 354×513 八人封面（與 Pray 同圖）；立繪沿用 cyberFormula 群組
  illCome: {src: 'assets/ref/ill-come/cover.jpg', crop: [0, 0, 354, 513],
    faces: [[195, 105], [155, 310], [75, 100], [275, 118], [45, 285], [268, 320], [25, 185], [70, 220], [118, 250]]},
  // Get Up!／木下ゆみ：新世紀GPXサイバーフォーミュラ ZERO 354×513 九人封面（與 Winners／identity crisis 同圖）；立繪沿用 cyberFormula 群組
  getUp: {src: 'assets/ref/get-up/cover.jpg', crop: [0, 0, 354, 513],
    faces: [[202, 110], [155, 320], [75, 108], [288, 125], [35, 300], [275, 330], [28, 187], [62, 238], [116, 262]]},
  // DISCOTHEQUE／七瀬すず菜 カバー（原唱：水樹奈々）：公式 MV 封面（1280×720）；立繪由 tools/register-discotheque-cast.py 裁成圓角卡片
  discotheque: {src: 'assets/ref/discotheque/cover.jpg', crop: [0, 0, 1280, 720],
    faces: [[530, 260]]},
  // 鏡の中から／まねきケチャ：TVアニメ「ゲゲゲの鬼太郎」第6期 ED 354×513 主視覺；立繪由 tools/register-kagami-cast.py 裁成 9 張圓角卡片
  gegegeKitaro: {src: 'assets/ref/kagami-no-naka-kara/cover.jpg', crop: [0, 0, 354, 513],
    faces: [[175, 290], [174, 70], [302, 195], [88, 250], [172, 138], [92, 148], [250, 140], [238, 60], [80, 62]]},
  // ぱーてぃー☆はっぴー大混線／よついろ放課後：公式 1280×720 封面；4 人 Q 版透明立繪由 rembg 去背
  yotsuiroHoukago: {src: 'assets/ref/party-happy-daikonsen/cover.jpg', crop: [0, 0, 1280, 720],
    faces: [[225, 285], [475, 295], [730, 305], [1025, 295]]},
  // 3年目の浮気／かなえ先生＆犬山たまき：960×720 封面
  sannenmeUwaki: {src: 'assets/ref/sannenme-no-uwaki/cover.jpg', crop: [0, 0, 960, 720],
    faces: [[250, 180], [720, 290]]},
  // Wishing Umbrella／しぐれうい：公式 1280×720 封面；立繪由 tools/register-wishing-umbrella-cast.py 裁成圓角卡片
  shigureUi: {src: 'assets/ref/wishing-umbrella/cover.jpg', crop: [0, 0, 1280, 720],
    faces: [[410, 430]]},
  // 誓いはキュンと。／HoneyWorks feat. 鈴木愛理：500×500 單曲封面；立繪由 tools/register-chikai-wa-kyun-cast.py 裁成圓角卡片
  chikaiKyun: {src: 'assets/ref/chikai-wa-kyun/cover.jpg', crop: [0, 0, 500, 500],
    faces: [[255, 170]]},
  // Everyday、カチューシャ／かしこまり（AKB48 カバー）：公式 1280×720 封面；立繪由 tools/register-everyday-kachusha-cast.py 裁成圓角卡片
  kashikomari: {src: 'assets/ref/everyday-kachusha/cover.jpg', crop: [0, 0, 1280, 720],
    faces: [[1060, 235]]},
  // 放課後革命／放課後楽園部（ミカグラ学園組曲 OP）：公式封面；立繪由整張封面裁成圓角卡片
  houkagoKakumei: {src: 'assets/ref/houkago-kakumei/cover.jpg', crop: [0, 0, 726, 720],
    faces: [[175, 185], [368, 70], [640, 345]]},
  // 放課後ストライド／放課後楽園部（同單曲 C/W）：同一張封面 726×720；三張圓角立繪卡由 tools/register-houkago-stride-cast.py 裁出
  houkagoStride: {src: 'assets/ref/houkago-stride/cover.jpg', crop: [0, 0, 726, 720],
    faces: [[215, 180], [390, 95], [645, 360]]},
  // 赤裸々キャンディ／藤白おとね（CV.小澤亜李）：1920×1080 主視覺（「楽園ファンファーレ」單曲封面合成，tools/build-sekirara-candy-art.py）；立繪由 tools/register-sekirara-candy-cast.py 裁成圓角卡片
  sekiraraCandy: {src: 'assets/ref/sekirara-candy/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1268, 236], [1709, 375], [1207, 602]]},
  // My Way／TEMPEST（TVアニメ『ブサメンガチファイター』OP）：1920×1080 主視覺（tools/make-cover 合成，16 張官方透明立繪）；立繪由 tools/register-tempest-myway-cast.py 登錄
  tempestMyWay: {src: 'assets/ref/tempest-myway/cover.jpg', crop: [0, 0, 1920, 1080],
    faces: [[898, 542], [163, 611], [383, 627], [618, 627], [1185, 603], [1368, 616], [1614, 660], [1794, 669], [86, 446], [334, 427], [595, 428], [838, 423], [1046, 420], [1313, 437], [1553, 434], [1796, 431]]},
  // 絵空事スパイラル／御神楽星鎖（CV：大西沙織）：726×720 單曲封面；圓角立繪卡由 tools/register-esoragoto-spiral-cast.py 裁出
  esoragotoSpiral: {src: 'assets/ref/esoragoto-spiral/cover.jpg', crop: [0, 0, 726, 720],
    faces: [[190, 108]]},
  // 絆創膏／金子みゆ（TVアニメ『ブサメンガチファイター』ED）：1920×1080 主視覺（tools/build-kizugusuri-art.py 以官方影片截圖合成）；立繪由 tools/register-kizugusuri-cast.py 裁成圓角卡片
  kizugusuri: {src: 'assets/ref/kizugusuri/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1180, 535]]},
  // スポーツ！スポーツ！スポーツ！／高坂海美（CV：上田麗奈）：1920×1080 主視覺（tools/build-sports-sports-sports-art.py 以官方單曲封面「M@STER SPARKLE 04」合成）；立繪由 tools/register-sports-sports-sports-cast.py 裁成圓角卡片
  sportsSports: {src: 'assets/ref/sports-sports-sports/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1610, 401]]},
  // 不器用に 君のとなり／前島亜美（TVアニメ『不器用な先輩。』ED）：1920×1080 主視覺（tools/build-kimi-no-tonari-art.py 以官方主視覺合成）；四人官方立繪由 tools/register-bukiyou-senpai-cast.py 登錄
  bukiyouSenpai: {src: 'assets/ref/bukiyou-senpai/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1562, 508]]},
  // 不器用なI love you／angela（TVアニメ『不器用な先輩。』OP）：1920×1080 主視覺（tools/build-bukiyou-iloveyou-art.py 以官方封面合成）；立繪由 tools/register-bukiyou-iloveyou-cast.py 裁成圓角卡片
  bukiyouIloveyou: {src: 'assets/ref/bukiyou-iloveyou/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1383, 371], [1480, 266]]},
  // セ・キララ／橋本みゆき（PCゲーム『se・きらら』OP）：1920×1080 主視覺（tools/build-se-kirara-art.py 以官方封面合成）；五位女主角由 tools/register-se-kirara-cast.py 裁成圓角卡片
  seKirara: {src: 'assets/ref/se-kirara/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1256, 367], [1454, 394], [1627, 365], [1233, 651], [1593, 663]]},
  // 暁のサラリーマン／福山芳樹（TVアニメ『異世界美少女受肉おじさんと』OP）：1920×1080 主視覺（tools/build-akatsuki-sarariiman-art.py 以官方封面合成）；橘日向與神宮寺司由 tools/register-akatsuki-sarariiman-cast.py 裁成圓角卡片
  fabiniku: {src: 'assets/ref/akatsuki-sarariiman/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1487, 597], [1674, 413]]},
  // "FA"NTASYと!／Luce Twinkle Wink☆（TVアニメ『異世界美少女受肉おじさんと』ED）：1920×1080 主視覺（tools/build-fantasy-to-art.py 以官方封面合成）；橘日向與神宮寺司沿用 fabiniku 立繪卡
  fantasyTo: {src: 'assets/ref/fantasy-to/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1470, 520], [1572, 560]]},
  // 葛藤Tomorrow／Lezel（TVアニメ『嘆きの亡霊は引退したい』OP）：1920×1080 主視覺（tools/build-kattou-tomorrow-art.py 以官方單曲封面合成）；クライ・アンドリヒ等六人立繪卡由 tools/register-nageki-bourei-cast.py 登錄
  kattouTomorrow: {src: 'assets/ref/kattou-tomorrow/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1553, 535], [1413, 686]]},
  // すくりぃむ！／P丸様。（TVアニメ『嘆きの亡霊は引退したい』ED）：1920×1080 主視覺（tools/build-sukuriimu-art.py 以官方單曲封面合成）；クライ・アンドリヒ等六人沿用 nagekiBourei 立繪卡
  sukurimu: {src: 'assets/ref/sukuriimu/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1567, 459]]},
  // Heart To Heart／朝倉杏子（原唱 中山愛梨沙，PS2ゲーム『ToHeart2』OP）：1920×1080 主視覺（tools/build-heart-to-heart-art.py 以使用者提供的封面圖合成）；四位女主角由 tools/register-toheart2-cast.py 裁成圓角卡片
  heartToHeart: {src: 'assets/ref/heart-to-heart/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1477, 437]]},
  // ラブホイッスル／Kotoha×めぐ（原曲 CHiCO with HoneyWorks）：1920×1080 主視覺（tools/build-love-whistle-art.py 以使用者提供的封面圖合成）；兩位歌手由 tools/register-love-whistle-cast.py 裁成圓角卡片
  loveWhistle: {src: 'assets/ref/love-whistle/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1283, 444], [1647, 470]]},
  // 好き！雪！本気マジック／Kotoha（原曲 Mitchie M feat. 初音ミク，SNOW MIKU 2014 テーマソング）：1920×1080 主視覺（tools/build-suki-yuki-maji-magic-art.py 以 Kotoha 翻唱 MV 封面與使用者提供的 MV 截圖合成）；雪ミク由 tools/register-snow-miku-cast.py 裁成圓角卡片
  sukiYukiMagic: {src: 'assets/ref/suki-yuki-maji-magic/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1620, 317], [1607, 742]]},
  // ありがとう／朱名（原曲 いきものがかり，NHK 連續電視小說『ゲゲゲの女房』主題歌）：1920×1080 主視覺（tools/build-arigatou-art.py 以使用者提供的朱名翻唱封面縮圖合成）；朱名沿用 riot 群立繪（lead 6）
  arigatou: {src: 'assets/ref/arigatou/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1276, 244]]},
  // ラブホイッスル Alert！／CHiCO with HoneyWorks（原創 MV，Lines by 下野紘）：1920×1080 主視覺（tools/build-love-whistle-alert-art.py 以使用者提供的 MV 截圖合成）；僕／琴音／男友達由 tools/register-love-whistle-alert-cast.py 裁成圓角卡片
  loveWhistleAlert: {src: 'assets/ref/love-whistle-alert/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1291, 241], [1574, 392]]},
  // ガラクタロード／初星学園（HATSUBOSHI GAKUEN，藤田ことね）：1920×1080 主視覺（tools/build-garakuta-art.py 以使用者提供的 MV 截圖合成）；藤田ことね由 tools/register-garakuta-cast.py 裁成圓角卡片
  garakuta: {src: 'assets/ref/garakuta/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1457, 337]]},
  // ジハンキズム／ビバラッシュ（VIVARUSH，TVアニメ『自動販売機に生まれ変わった俺は迷宮を彷徨う』第3期 OP）：1920×1080 主視覺（tools/build-jihankism-art.py 以官方 MV 縮圖合成）；角色沿用 vending 群的官方立繪
  jihankism: {src: 'assets/ref/jihankism/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1240, 334]]},
  // Dream in the sky／中山愛梨沙（PSP『こみっくパーティーPortable』OP）：1920×1080 主視覺（tools/build-dream-in-the-sky-art.py 以官方專輯封面合成黎明天空與彩虹）；高瀬瑞希由 tools/register-dream-in-the-sky-cast.py 從封面裁成圓角卡片
  dreamInTheSky: {src: 'assets/ref/dream-in-the-sky/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1193, 548]]},
  // 君のままで／元田恵美（TVアニメ「こみっくパーティー」OP）：1920×1080 主視覺（tools/build-kimi-no-mama-de-art.py 以使用者提供的卡拉 OK 影片截圖與標題橫幅合成）；高瀬瑞希等 8 人由 tools/register-kimi-no-mama-de-cast.py 裁成圓角卡片
  kimiNoMamaDe: {src: 'assets/ref/kimi-no-mama-de/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1358, 479], [1606, 326], [1407, 264], [1027, 303], [1045, 459], [1292, 152], [1086, 158], [1550, 219]]},
  // BROKEN GAMES／FZMZ（TVアニメ『シャングリラ・フロンティア〜クソゲーハンター、神ゲーに挑まんとす〜』第1シーズン第1クール OP）：1920×1080 主視覺（tools/build-brokengames-art.py 以官方 NCOP 縮圖與角色立繪合成）
  brokengames: {src: 'assets/ref/brokengames/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1237, 386], [1443, 471]]},
  // 恋わずらい／美崎しのぶ（PCゲーム『こみっくパーティー』ED）：1920×1080 主視覺（tools/build-koiwazurai-art.py 以標題橫幅與官方立繪合成）；高瀬瑞希等 8 人由 tools/register-koiwazurai-cast.py 灌成圓角卡片
  koiwazurai: {src: 'assets/ref/koiwazurai/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1133, 153], [1300, 174], [1130, 368], [1309, 424], [210, 628], [470, 678], [720, 662]]},
  // Shuffle／奥井雅美 covered by 羽竜メイ（TVアニメ『遊☆戯☆王デュエルモンスターズ』2nd OP）：1920×1080 主視覺（tools/build-shuffle-art.py）。羽竜メイ由 tools/register-shuffle-cast.py 從翻唱縮圖裁成卡片
  shuffle: {src: 'assets/ref/shuffle/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1390, 210], [1610, 800]]},
  // 形の無い街を目指して／Kaya（TVアニメ「こみっくパーティー」ED）：1920×1080 主視覺沿用使用者提供的標題橫幅。高瀬瑞希等 8 人沿用君のままで的卡司
  katachiNoNaiMachi: {src: 'assets/ref/katachi-no-nai-machi/group.png', crop: [0, 0, 1920, 1080],
    faces: [[173, 117], [408, 132], [600, 147], [203, 458], [108, 772], [308, 758], [593, 712]]},
  // 好き、お願い／FRUITS ZIPPER covered by 小清水透・倉持めると・栞葉るり・綺沙良・司賀りこ・珠乃井ナナ・早乙女ベリー（にじさんじ）：1920×1080 主視覺（tools/build-suki-onegai-art.py，合圖去掉黑邊與中央英文字幕）。七人由 tools/register-suki-onegai-cast.py 從合圖裁成全身卡片
  sukiOnegai: {src: 'assets/ref/suki-onegai/group.png', crop: [0, 0, 1920, 1080],
    faces: [[143, 217], [402, 232], [646, 262], [886, 232], [1133, 251], [1396, 262], [1734, 247]]},
  // ダ・カーポ ～第2ボタンの誓い～／加藤恵（CV.安野希世乃）翻唱 yozuca*：1920×1080《冴えない彼女の育てかた》軟木板主視覺（tools/build-dai2-button-art.py，保留 Blessing Software 標誌與標題）。五人由 tools/register-dai2-button-cast.py 從合圖裁成卡片
  dai2Button: {src: 'assets/ref/dai2-button/group.png', crop: [0, 0, 1920, 1080],
    faces: [[162, 207], [643, 612], [961, 150], [1378, 458], [1759, 207], [1744, 750]]},
  // Rumbling hearts／霞ヶ丘詩羽（CV.茅野愛衣）翻唱 栗林みな実：沿用第2ボタンの誓い的《冴えない彼女の育てかた》軟木板（assets/ref/dai2-button/group.png）。主唱是霞ヶ丘詩羽
  rumblingHearts: {src: 'assets/ref/dai2-button/group.png', crop: [0, 0, 1920, 1080],
    faces: [[162, 207], [643, 612], [961, 150], [1378, 458], [1759, 207], [1744, 750]]},
  // 季節を抱きしめて／加藤恵（CV.安野希世乃）翻唱 大藤史：沿用第2ボタンの誓い的《冴えない彼女の育てかた》軟木板（assets/ref/dai2-button/group.png）。主唱是加藤恵
  kisetsuDakishimete: {src: 'assets/ref/dai2-button/group.png', crop: [0, 0, 1920, 1080],
    faces: [[162, 207], [643, 612], [961, 150], [1378, 458], [1759, 207], [1744, 750]]},
  // Fly／中山愛梨沙（TVアニメ こみっくパーティーRevolution OP）：1920×1080 使用者提供的拼圖（tools/build-fly-art.py，標誌留在右側）。七人由 tools/register-fly-cast.py 裁成卡片
  flyRevolution: {src: 'assets/ref/fly/group.png', crop: [0, 0, 1920, 1080],
    faces: [[173, 173], [428, 108], [706, 188], [203, 480], [113, 833], [323, 735], [706, 735]]},
  // 一緒に暮らそう／元田恵美（TVアニメ こみっくパーティーRevolution ED）：沿用 Fly 的拼圖與七人卡片（assets/ref/fly/group.png）
  isshoNiKurasou: {src: 'assets/ref/fly/group.png', crop: [0, 0, 1920, 1080],
    faces: [[173, 173], [428, 108], [706, 188], [203, 480], [113, 833], [323, 735], [706, 735]]},
  // スクランブル／堀江由衣 with UNSCANDAL（TVアニメ スクールランブル OP）：使用者提供的主視覺，右側標題留在畫面上
  scramble: {src: 'assets/ref/scramble/group.png', crop: [0, 0, 1920, 1080],
    faces: [[225, 600], [233, 315], [510, 405], [706, 705], [405, 195], [578, 113], [623, 63], [698, 158]]},
  // オンナのコ♡オトコのコ／小倉優子（TVアニメ スクールランブル ED）：沿用スクランブル的主視覺與八人卡片
  onnaOtoko: {src: 'assets/ref/scramble/group.png', crop: [0, 0, 1920, 1080],
    faces: [[225, 600], [233, 315], [510, 405], [706, 705], [405, 195], [578, 113], [623, 63], [698, 158]]},
  // せんちめんたる じぇねれ〜しょん／時東ぁみ（TVアニメ スクールランブル 二学期 OP）：二學期主視覺，右側標題與黑板留在畫面上
  senchimental: {src: 'assets/ref/nigakki/group.png', crop: [0, 0, 1920, 1080],
    faces: [[495, 420], [173, 615], [721, 585], [383, 150], [203, 75], [525, 72], [706, 285], [646, 98]]},
  // ？でわっしょい／ひだまりスケッチ×365 OP：使用者提供的主視覺，右側標題留在畫面上
  wasshoi: {src: 'assets/ref/wasshoi/group.png', crop: [0, 0, 1920, 1080],
    faces: [[495, 750], [195, 690], [420, 435], [525, 172], [683, 510], [673, 252], [225, 270], [83, 180], [390, 180]]},
  // さくらさくら咲く／marble（TVアニメ ひだまりスケッチ×☆☆☆ ED）：ほしみつ主視覺，右側標題留在畫面上
  sakuraSaku: {src: 'assets/ref/sakura-saku/group.png', crop: [0, 0, 1920, 1080],
    faces: [[233, 338], [623, 450]]},
  // できるかなって☆☆☆／ひだまりスケッチ×☆☆☆ OP：ほしみつ主視覺，右側標題留在畫面上
  dekiruKanatte: {src: 'assets/ref/dekirukanatte/group.png', crop: [0, 0, 1920, 1080],
    faces: [[233, 338], [623, 450]]},
  // おーぷん☆きゃんばす／ひだまりスケッチ×ハニカム OP：ハニカム主視覺，右側標題留在畫面上
  openCanvas: {src: 'assets/ref/opencanvas/group.png', crop: [0, 0, 1920, 1080],
    faces: [[348, 449], [159, 183], [502, 193], [323, 172], [527, 470], [200, 600]]},
  // インフィニット／岡咲美保
  infinite: {src: 'assets/ref/infinite/group.png', crop: [0, 0, 1920, 1080],
    faces: [[900, 420], [700, 430], [1100, 430]]},
  // 全力Challenger／RISE
  zenryokuChallenger: {src: 'assets/ref/zenryoku-challenger/group.png', crop: [0, 0, 1920, 1080],
    faces: [[960, 420], [760, 430], [1160, 430]]},
  // Happy Shiny Stories／RISE
  happyShiny: {src: 'assets/ref/happy-shiny-stories/group.png', crop: [0, 0, 1920, 1080],
    faces: [[528, 417], [741, 447], [999, 414], [1173, 402], [1368, 417]]},
  // 無限大の魔法／ミシェル・イェーガー（CV.市ノ瀬加那）
  mugendai: {src: 'assets/ref/mugendai-mahou/group.png', crop: [0, 0, 1920, 1080],
    faces: [[854, 465], [634, 180], [854, 180], [634, 465]]},
  // Hydrangea／Snow Wolf
  hydrangea: {src: 'assets/ref/hydrangea/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1122, 672], [792, 252]]},
  // Buzz Everyday／May-Bee
  buzzEveryday: {src: 'assets/ref/buzz-everyday/group.png', crop: [0, 0, 1920, 1080],
    faces: [[630, 645], [975, 420], [1260, 600], [645, 210], [1260, 180]]},
  // スイートマジック (Original Version)／ろん
  sweetMagic: {src: 'assets/ref/sweet-magic/group.png', crop: [0, 0, 1920, 1080],
    faces: [[870, 270]]},
  // Rise up Dream／RISE
  riseUpDream: {src: 'assets/ref/rise-up-dream/group.png', crop: [0, 0, 1920, 1080],
    faces: [[960, 375], [585, 420], [1335, 420]]},
  // Dreaming Soda／LINK@Doll
  linkDoll: {src: 'assets/ref/dreaming-soda/group.png', crop: [0, 0, 1920, 1080],
    faces: [[525, 315], [682, 315], [840, 330], [982, 360], [1125, 330], [1320, 315]]},
  // 青空に逢えるよ／葉山陽和（CV.野口瑠璃子）
  aozora: {src: 'assets/ref/aozora/group.png', crop: [0, 0, 1920, 1080],
    faces: [[1005, 225]]},
  // 名もなき花／葉山陽和（CV.野口瑠璃子）
  nanimonaki: {src: 'assets/ref/nanimonaki-hana/group.png', crop: [0, 0, 1920, 1080],
    faces: [[795, 240]]},
  // 好き、以外の言葉で／小糸侑（CV.高田憂希）・七海燈子（CV.寿美菜子）
  yagakimi: {src: 'assets/ref/suki-igai/group.png', crop: [0, 0, 1920, 1080],
    faces: [[765, 270], [1125, 255]]}
};
const SONGS = [
  {title: '大好きだよって叫ぶんだ', ver: '小日向理瀬 ver.', file: '大好きだよって叫ぶんだ [小日向理瀬ver.]',
   subs: 'Subtitle_この想いは止められないよ いつだって眩...も_1790793102916.srt', fill:'assets/ref/timings/C3G_fAPgQNk.json', theme: 'summer', art: 'best4u',
   cast: [['idol', 0, '理瀬', '#f6a531'], ['idol', 1, '純華', '#2ba6e1'], ['idol', 2, '陽和', '#ee5b97'], ['idol', 3, '咲希', '#3cc39a'], ['idol', 4, '雪乃', '#8d6ad6']]},
  {title: 'SUNRISE', ver: '小日向理瀬 ver.', file: 'SUNRISE [小日向理瀬ver.]',
   subs: 'Subtitle_《SUN RISE…》手をとっては競い...…_1790794218236.srt', fill:'assets/ref/timings/UkGtRu6X72E.json', theme: 'sunrise', art: 'rooftop',
   cast: [['casual', 4, '理瀬', '#f6a531'], ['casual', 1, '陽和', '#ee5b97'], ['casual', 0, '純華', '#2ba6e1'], ['casual', 2, '咲希', '#3cc39a'], ['casual', 3, '雪乃', '#8d6ad6'], ['casual', 8, '智', '#f0c23a']]},
  {title: 'HELLO HERO', ver: '御社 智 ver.', file: 'HELLO HERO [御社 智ver.]',
   subs: 'Subtitle_これまでもこれからも　変わらずいるよヨ...る_1790795207681.srt', fill:'assets/ref/timings/1BV6fsfu7ZU.json', theme: 'twilight', art: 'stage',
   cast: [['casual', 8, '智', '#f0c23a'], ['casual', 7, '羽月', '#e0524f'], ['casual', 11, 'ティーナ', '#79c5a3'], ['casual', 9, '祐里子', '#f4a6b8'], ['casual', 10, '千尋', '#2ba6e1']]},
  {title: '風の中は走るっきゃないっ！', ver: '三月のパンタシア', file: '風の中は走るっきゃないっ！ [三月のパンタシア]',
   subs: '風の中は走るっきゃないっ！.srt', fill:'assets/ref/timings/rNbXIeLdU0M.json', theme: 'wind', art: 'kaze', lead: 0,
   series: '三月のパンタシア', tv: '生徒会にも穴はある', kicker: 'OP',
   cast: [['kaze', 0, '梅', '#e07a45'], ['kaze', 1, '寿子', '#e0893a'], ['kaze', 2, 'こころ', '#f08aaa'], ['kaze', 3, 'たん', '#6ecf9a'], ['kaze', 4, '有栖', '#7aa2ff'], ['kaze', 5, '敏深', '#d7c4a8'], ['kaze', 6, '封面少女', '#f2a3c0']]},
  {title: 'ぴ', ver: 'ナナヲアカリ', file: 'ぴ [ナナヲアカリ]',
   subs: 'ぴ.srt', fill:'assets/ref/timings/BFSmN6fQ_04.json', theme: 'pit', art: 'anaru',
   series: 'ナナヲアカリ', tv: '生徒会にも穴はある', kicker: 'ED',
   cast: [['anaru', 0, '梅', '#e07a45'], ['anaru', 1, '寿子', '#e0893a'], ['anaru', 2, 'こころ', '#f08aaa'], ['anaru', 3, 'たん', '#6ecf9a'], ['anaru', 4, '有栖', '#7aa2ff'], ['anaru', 5, '敏深', '#d7c4a8']]},
  {title: '統一發票頭獎得主鋒兄威力彩頭獎得主塗哥', ver: 'Suno v6', file: '統一發票頭獎得主鋒兄威力彩頭獎得主塗哥',
   subs: '統一發票頭獎得主鋒兄威力彩頭獎得主塗哥.srt', fill:'assets/ref/timings/suno-e093a932.json', theme: 'lucky', art: 'lucky8', lead: 2,
   series: '招財喵布布', kicker: '鋒兄生日祝福曲',
   cast: [['lucky', 0, '鯨魚娘', '#3f7fd0'], ['lucky', 1, '咕咕嘎嘎', '#3a4250'], ['lucky', 2, '鋒兄', '#b08a4a'], ['lucky', 3, '塗哥', '#7b8794'],
          ['lucky', 4, '喵布布', '#d9822b'], ['lucky', 5, '喵白白', '#8d97a3'], ['lucky', 6, 'Claude 娘', '#d9874e'], ['lucky', 7, 'GPT 娘', '#c2b9e9']]},
  {title: '私は、わたしの事が好き。', ver: 'かぐや(cv.夏吉ゆうこ)', file: '私は、わたしの事が好き。 [かぐや(cv.夏吉ゆうこ)]',
   subs: '私は、わたしの事が好き。.srt', fill:'assets/ref/timings/hw-watashi.json', theme: 'kaguya', art: 'kaguya',
   series: 'HoneyWorks', kicker: '映画「超かぐや姫！」',
   cast: [['kaguya', 0, 'かぐや', '#f2a7c3'], ['kaguya', 1, '彩葉', '#7fd8bb'], ['kaguya', 2, 'ツキ', '#e9a94f']]},
  {title: 'カニ☆Do-Luck!', ver: 'あいうらぶ', file: 'カニ☆Do-Luck!',
   subs: 'カニ☆Do-Luck!.srt', fill:'assets/ref/timings/lk7NsqwWiA0.json', theme: 'summer', art: 'aiura',
   series: 'あいうらぶ', tv: 'あいうら', kicker: 'OP',
   cast: [['aiura', 0, '天谷奏香', '#d58761'], ['aiura', 1, '岩沢彩生', '#c7b75e'], ['aiura', 2, '上原歩子', '#6ea8ac']]},
  {title: 'ユラリユレル', ver: 'NOMELON NOLEMON', file: 'yurariyureru',
   subs: 'yurariyureru.srt', fill:'assets/ref/timings/2SHNY5v6DnM.json', theme: 'growup', art: 'growup', lead: 0,
   series: 'グロウアップショウ', tv: 'グロウアップショウ ～ひまわりのサーカス団～', kicker: 'OP',
   cast: [['growup', 0, '鶴巻瑞佳', '#c72d48'], ['growup', 1, '川澄桜翔', '#368fc4'], ['growup', 2, '吾野伊万里', '#73a34b'],
          ['growup', 3, '五十土五十鈴', '#e99038'], ['growup', 4, '由良 葵', '#a28ac4'], ['growup', 5, '由良 茜', '#c74360'],
          ['growup', 6, '酒匂 雫', '#7786ba'], ['growup', 7, 'スヴェトラーナ', '#d7d3c9'], ['growup', 8, '間宮 凛', '#bd8b4c'], ['growup', 9, '麻利亜', '#f1bc3e']]},
  {title: '明日へのBreakShoot', ver: '葉山陽和 ver.', file: '明日へのBreakShoot [葉山陽和ver.]',
   subs: '明日へのBreakShoot.srt', fill:'assets/ref/timings/ZrRHLwP2_fI.json', theme: 'wind', art: 'breakshoot', lead: 1, photoAspect: 16/9,
   series: 'Extreme Hearts', tv: 'Extreme Hearts', kicker: 'キャラクターソング · 葉山陽和',
   cast: [['casual', 0, '前原純華', '#2ba6e1'], ['casual', 1, '葉山陽和', '#ee5b97'], ['casual', 2, '小鷹咲希', '#3cc39a'], ['casual', 3, '橘雪乃', '#8d6ad6'],
          ['casual', 4, '小日向理瀬', '#f6a531'], ['casual', 5, 'ミシェル・イェーガー', '#d2c8cf'], ['casual', 6, 'アシュリー・ヴァンクロフト', '#9b85ce'],
          ['casual', 7, '桜井羽月', '#ebbd48'], ['casual', 8, '御社智', '#e9819d'], ['casual', 9, '末宗祐里子', '#e5b8b9'], ['casual', 10, '本田千尋', '#54bed5'], ['casual', 11, 'ティーナ・メルキース', '#74c4a5']]},
  {title: '統一發票頭獎得主鋒兄威力彩頭獎得主塗哥(英文歌詞)', ver: 'Suno v6', file: '統一發票頭獎得主鋒兄威力彩頭獎得主塗哥(英文歌詞)',
   subs: '統一發票頭獎得主鋒兄威力彩頭獎得主塗哥(英文歌詞).srt', fill:'assets/ref/timings/suno-96beab8e.json', theme: 'lucky', art: 'lucky8', lead: 2,
   series: '招財喵布布', kicker: '鋒兄生日祝福曲 · ENGLISH VERSION',
   cast: [['lucky', 0, '鯨魚娘', '#3f7fd0'], ['lucky', 1, '咕咕嘎嘎', '#3a4250'], ['lucky', 2, '鋒兄', '#b08a4a'], ['lucky', 3, '塗哥', '#7b8794'],
          ['lucky', 4, '喵布布', '#d9822b'], ['lucky', 5, '喵白白', '#8d97a3'], ['lucky', 6, 'Claude 娘', '#d9874e'], ['lucky', 7, 'GPT 娘', '#c2b9e9']]},
  {title: '統一發票頭獎得主鋒兄威力彩頭獎得主塗哥(日文歌詞)', ver: 'Suno v6', file: '統一發票頭獎得主鋒兄威力彩頭獎得主塗哥(日文歌詞)',
   subs: '統一發票頭獎得主鋒兄威力彩頭獎得主塗哥(日文歌詞).srt', fill:'assets/ref/timings/suno-3878c260.json', theme: 'lucky', art: 'lucky8', lead: 2,
   series: '招財喵布布', kicker: '鋒兄生日祝福曲 · 日本語版',
   cast: [['lucky', 0, '鯨魚娘', '#3f7fd0'], ['lucky', 1, '咕咕嘎嘎', '#3a4250'], ['lucky', 2, '鋒兄', '#b08a4a'], ['lucky', 3, '塗哥', '#7b8794'],
          ['lucky', 4, '喵布布', '#d9822b'], ['lucky', 5, '喵白白', '#8d97a3'], ['lucky', 6, 'Claude 娘', '#d9874e'], ['lucky', 7, 'GPT 娘', '#c2b9e9']]},
  {title: '統一發票頭獎得主鋒兄威力彩頭獎得主塗哥(粵文歌詞)', ver: 'Suno v6', file: '統一發票頭獎得主鋒兄威力彩頭獎得主塗哥(粵文歌詞)',
   subs: '統一發票頭獎得主鋒兄威力彩頭獎得主塗哥(粵文歌詞).srt', fill:'assets/ref/timings/suno-497ce6b7.json', theme: 'lucky', art: 'lucky8', lead: 2,
   series: '招財喵布布', kicker: '鋒兄生日祝福曲 · 粵語版',
   cast: [['lucky', 0, '鯨魚娘', '#3f7fd0'], ['lucky', 1, '咕咕嘎嘎', '#3a4250'], ['lucky', 2, '鋒兄', '#b08a4a'], ['lucky', 3, '塗哥', '#7b8794'],
          ['lucky', 4, '喵布布', '#d9822b'], ['lucky', 5, '喵白白', '#8d97a3'], ['lucky', 6, 'Claude 娘', '#d9874e'], ['lucky', 7, 'GPT 娘', '#c2b9e9']]},
  {title:'さらば碧き面影', originalArtist:'ロードオブメジャー', ver:'V西2025 カバー', file:'さらば碧き面影', audio:'後はやるだけ！.mp3', subs:'後はやるだけ！.srt', fill:'assets/ref/timings/GGWhqMmOC3E.json', theme:'baseball', art:'vwest', lead:0,
   series:'にじさんじ · V西2025', tv:'メジャー', kicker:'第2シリーズ OP',
   cast:[['vwest',0,'壱百満天原サロメ','#b89be4'],['vwest',1,'家長むぎ','#ddb65a'],['vwest',2,'Zeal Ginjoka','#5b9e7b'],['vwest',3,'小野町春香','#51c9e2'],
         ['vwest',4,'矢車りね','#a4c98f'],['vwest',5,'ハユン','#bd5262'],['vwest',6,'早瀬走','#8a75b8'],['vwest',7,'Etna Crimson','#e76443'],
         ['vwest',8,'渋谷ハジメ','#9dc06f'],['vwest',9,'戌亥とこ','#579b76'],['vwest',10,'狂蘭メロコ','#a177bd'],['vwest',11,'本間ひまわり','#f0ac3d'],
         ['vwest',12,'Nagisa Arcinia','#b34e79'],['vwest',13,'ラトナ・プティ','#bd8e5d'],['vwest',14,'エリー・コニファー','#79bdd7'],['vwest',15,'緋八マナ','#e3cc74'],['vwest',16,'樋口楓（監督）','#b7c7ed']]},
  {title:'最瞎結婚理由', ver:'Suno v6-mini', file:'最瞎結婚理由', subs:'最瞎結婚理由.srt', fill:'assets/ref/timings/suno-a5f4dd34.json', theme:'lucky', art:'lucky8', lead:2,
   series:'鋒兄 · 小塗', kicker:'今彩五三九牽紅線',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'最瞎結婚理由(英文歌詞)', ver:'Suno v6-mini', file:'最瞎結婚理由(英文歌詞)', subs:'最瞎結婚理由(英文歌詞).srt', fill:'assets/ref/timings/suno-c7446110.json', theme:'lucky', art:'lucky8', lead:2,
   series:'鋒兄 · 小塗', kicker:'THE CRAZIEST WEDDING REASON · ENGLISH VERSION',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'最瞎結婚理由(粵文歌詞)', ver:'Suno v6-mini', file:'最瞎結婚理由(粵文歌詞)', subs:'最瞎結婚理由(粵文歌詞).srt', fill:'assets/ref/timings/suno-06d8d042.json', theme:'lucky', art:'lucky8', lead:2,
   series:'鋒兄 · 小塗', kicker:'今彩五三九牽紅線 · 粵語版',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'最瞎結婚理由(日文歌詞)', ver:'Suno v6-mini', file:'最瞎結婚理由(日文歌詞)', subs:'最瞎結婚理由(日文歌詞).srt', fill:'assets/ref/timings/suno-1989dbe7.json', theme:'lucky', art:'lucky8', lead:2,
   series:'鋒兄 · 小塗', kicker:'今彩五三九牽紅線 · 日本語版',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'鋒兄進化 Show！🔥', ver:'Suno', file:'鋒兄進化 Show！🔥', subs:'鋒兄進化 Show！🔥.srt', fill:'assets/ref/timings/suno-7de58b39.json', theme:'sunrise', art:'lucky8', lead:2,
   series:'鋒兄 · 塗哥', kicker:'台北有鋒兄真好 · EVOLUTION SHOW',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'鋒兄進化 Show！🔥(英文歌詞)', ver:'Suno v6-mini', file:'鋒兄進化 Show！🔥(英文歌詞)', subs:'鋒兄進化 Show！🔥(英文歌詞).srt', fill:'assets/ref/timings/suno-a0ea92df.json', theme:'sunrise', art:'lucky8', lead:2,
   series:'鋒兄 · 塗哥', kicker:"BROTHER FENG'S EVOLUTION SHOW · ENGLISH VERSION",
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'鋒兄進化 Show！🔥(粵文歌詞)', ver:'Suno v6-mini', file:'鋒兄進化 Show！🔥(粵文歌詞)', subs:'鋒兄進化 Show！🔥(粵文歌詞).srt', fill:'assets/ref/timings/suno-65f9a881.json', theme:'sunrise', art:'lucky8', lead:2,
   series:'鋒兄 · 塗哥', kicker:'台北有鋒兄真係好 · 粵語版',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'鋒兄進化 Show！🔥(日文歌詞)', ver:'Suno v6-mini', file:'鋒兄進化 Show！🔥(日文歌詞)', subs:'鋒兄進化 Show！🔥(日文歌詞).srt', fill:'assets/ref/timings/suno-a470ebe2.json', theme:'sunrise', art:'lucky8', lead:2,
   series:'鋒兄 · 塗哥', kicker:'台北有鋒兄真好 · 日本語版',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'喵布布本喵掉的毛', ver:'Suno', file:'喵布布本喵掉的毛', subs:'喵布布本喵掉的毛.srt', fill:'assets/ref/timings/suno-97dbe1cd.json', theme:'lucky', art:'lucky8', lead:4, centers:[4],
   series:'喵布布', kicker:'本喵原廠 · 傲嬌出場',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'喵布布本喵掉的毛(英文歌詞)', ver:'Suno v6-mini', file:'喵布布本喵掉的毛(英文歌詞)', subs:'喵布布本喵掉的毛(英文歌詞).srt', fill:'assets/ref/timings/suno-ed4509a7.json', theme:'lucky', art:'lucky8', lead:4, centers:[4],
   series:'喵布布', kicker:"BUBU'S ROYAL SHEDDING FUR · ENGLISH VERSION",
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'喵布布本喵掉的毛(日文歌詞)', ver:'Suno v6-mini', file:'喵布布本喵掉的毛(日文歌詞)', subs:'喵布布本喵掉的毛(日文歌詞).srt', fill:'assets/ref/timings/suno-76d45ad5.json', theme:'lucky', art:'lucky8', lead:4, centers:[4],
   series:'喵布布', kicker:'本喵原廠 · 日本語版',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'喵布布本喵掉的毛(粵文歌詞)', ver:'Suno v6-mini', file:'喵布布本喵掉的毛(粵文歌詞)', subs:'喵布布本喵掉的毛(粵文歌詞).srt', fill:'assets/ref/timings/suno-1d7ad0c1.json', theme:'lucky', art:'lucky8', lead:4, centers:[4],
   series:'喵布布', kicker:'本喵原廠 · 粵語版',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'水電進化 Show', ver:'Suno', file:'水電進化 Show', subs:'水電進化 Show.srt', fill:'assets/ref/timings/suno-f6f5d51c.json', theme:'sunrise', art:'lucky8', lead:2,
   series:'水電進化 Show', kicker:'從水電進化到樂團',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'水電進化 Show(英文歌詞)', ver:'Suno v6-mini', file:'水電進化 Show(英文歌詞)', subs:'水電進化 Show(英文歌詞).srt', fill:'assets/ref/timings/suno-3ff3b89a.json', theme:'sunrise', art:'lucky8', lead:2,
   series:'水電進化 Show', kicker:'PLUMBING EVOLUTION SHOW · ENGLISH VERSION',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'水電進化 Show(日文歌詞)', ver:'Suno v6-mini', file:'水電進化 Show(日文歌詞)', subs:'水電進化 Show(日文歌詞).srt', fill:'assets/ref/timings/suno-8fd67acc.json', theme:'sunrise', art:'lucky8', lead:2,
   series:'水電進化 Show', kicker:'從水電進化到樂團 · 日本語版',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'水電進化 Show(粵文歌詞)', ver:'Suno v6-mini', file:'水電進化 Show(粵文歌詞)', subs:'水電進化 Show(粵文歌詞).srt', fill:'assets/ref/timings/suno-8d63d0a5.json', theme:'sunrise', art:'lucky8', lead:2,
   series:'水電進化 Show', kicker:'由水電進化到樂隊 · 粵語版',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'鋒塗力百年夢', ver:'Suno', file:'鋒塗力百年夢', subs:'鋒塗力百年夢.srt', fill:'assets/ref/timings/suno-eba8ff1a.json', theme:'sunrise', art:'lucky8', lead:2,
   series:'鋒塗力', kicker:'資訊 · 文化 · 水電科技',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'鋒塗力百年夢(英文歌詞)', ver:'Suno v6-mini', file:'鋒塗力百年夢(英文歌詞)', subs:'鋒塗力百年夢(英文歌詞).srt', fill:'assets/ref/timings/suno-db86dddf.json', theme:'sunrise', art:'lucky8', lead:2,
   series:'鋒塗力', kicker:'FENG TU POWER · A HUNDRED-YEAR DREAM',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'鋒塗力百年夢(日文歌詞)', ver:'Suno v6-mini', file:'鋒塗力百年夢(日文歌詞)', subs:'鋒塗力百年夢(日文歌詞).srt', fill:'assets/ref/timings/suno-ba267a2c.json', theme:'sunrise', art:'lucky8', lead:2,
   series:'鋒塗力', kicker:'資訊 · 文化 · 水電科技 · 日本語版',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'鋒塗力百年夢(粵文歌詞)', ver:'Suno v6-mini', file:'鋒塗力百年夢(粵文歌詞)', subs:'鋒塗力百年夢(粵文歌詞).srt', fill:'assets/ref/timings/suno-2a090234.json', theme:'sunrise', art:'lucky8', lead:2,
   series:'鋒塗力', kicker:'資訊 · 文化 · 水電科技 · 粵語版',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'我與國中畢業紀念冊的對話', ver:'Suno', file:'我與國中畢業紀念冊的對話', subs:'我與國中畢業紀念冊的對話.srt', fill:'assets/ref/timings/suno-790c9c71.json', theme:'yearbook', art:'lucky8', lead:2,
   series:'鋒兄 × 畢業紀念冊', kicker:'排列組合 · 一場神秘對話',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'我與國中畢業紀念冊的對話(英文歌詞)', ver:'Suno v6-mini', file:'我與國中畢業紀念冊的對話(英文歌詞)', subs:'我與國中畢業紀念冊的對話(英文歌詞).srt', fill:'assets/ref/timings/suno-de68c226.json', theme:'yearbook', art:'lucky8', lead:2,
   series:'鋒兄 × 畢業紀念冊', kicker:'A YEARBOOK CONVERSATION · ENGLISH VERSION',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'我與國中畢業紀念冊的對話(日文歌詞)', ver:'Suno v6-mini', file:'我與國中畢業紀念冊的對話(日文歌詞)', subs:'我與國中畢業紀念冊的對話(日文歌詞).srt', fill:'assets/ref/timings/suno-ca32a0f1.json', theme:'yearbook', art:'lucky8', lead:2,
   series:'鋒兄 × 畢業紀念冊', kicker:'排列組合 · 畢業紀念冊 · 日本語版',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'我與國中畢業紀念冊的對話(粵文歌詞)', ver:'Suno v6-mini', file:'我與國中畢業紀念冊的對話(粵文歌詞)', subs:'我與國中畢業紀念冊的對話(粵文歌詞).srt', fill:'assets/ref/timings/suno-9bd33601.json', theme:'yearbook', art:'lucky8', lead:2,
   series:'鋒兄 × 畢業紀念冊', kicker:'數字 · 回憶 · 夢想 · 粵語版',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'塗哥水電王子爆紅', ver:'Suno', file:'塗哥水電王子爆紅', subs:'塗哥水電王子爆紅.srt', fill:'assets/ref/timings/suno-0b6562bf.json', theme:'sunrise', art:'lucky8', lead:3,
   series:'塗哥水電王子', kicker:'人物故事 · 鋒兄歷史小學堂',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'塗哥水電王子爆紅(英文歌詞)', ver:'Suno v6-mini', file:'塗哥水電王子爆紅(英文歌詞)', subs:'塗哥水電王子爆紅(英文歌詞).srt', fill:'assets/ref/timings/suno-e9b18cf3.json', theme:'sunrise', art:'lucky8', lead:3,
   series:'塗哥水電王子', kicker:'THE PLUMBING PRINCE · ENGLISH VERSION',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'塗哥水電王子爆紅(日文歌詞)', ver:'Suno v6-mini', file:'塗哥水電王子爆紅(日文歌詞)', subs:'塗哥水電王子爆紅(日文歌詞).srt', fill:'assets/ref/timings/suno-d1fe6b53.json', theme:'sunrise', art:'lucky8', lead:3,
   series:'塗哥水電王子', kicker:'水電王子 · 人物故事 · 日本語版',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'塗哥水電王子爆紅(粵文歌詞)', ver:'Suno v6-mini', file:'塗哥水電王子爆紅(粵文歌詞)', subs:'塗哥水電王子爆紅(粵文歌詞).srt', fill:'assets/ref/timings/suno-270af8c4.json', theme:'sunrise', art:'lucky8', lead:3,
   series:'塗哥水電王子', kicker:'水電王子 · 人物故事 · 粵語版',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'鋒兄的傳奇人生', ver:'Suno', file:'鋒兄的傳奇人生', subs:'鋒兄的傳奇人生.srt', fill:'assets/ref/timings/suno-f49e34e1.json', theme:'sunrise', art:'lucky8', lead:2,
   series:'鋒兄的傳奇人生', kicker:'從頭獎到榜首 · 從榜首到總統',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'鋒兄的傳奇人生(英文歌詞)', ver:'Suno v6-mini', file:'鋒兄的傳奇人生(英文歌詞)', subs:'鋒兄的傳奇人生(英文歌詞).srt', fill:'assets/ref/timings/suno-e60578c6.json', theme:'sunrise', art:'lucky8', lead:2,
   series:'鋒兄的傳奇人生', kicker:'FROM JACKPOT TO PRESIDENT · ENGLISH VERSION',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'鋒兄的傳奇人生(日文歌詞)', ver:'Suno v6-mini', file:'鋒兄的傳奇人生(日文歌詞)', subs:'鋒兄的傳奇人生(日文歌詞).srt', fill:'assets/ref/timings/suno-8e033846.json', theme:'sunrise', art:'lucky8', lead:2,
   series:'鋒兄的傳奇人生', kicker:'頭獎から首席へ · 首席から大統領へ · 日本語版',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'鋒兄的傳奇人生(粵文歌詞)', ver:'Suno v6-mini', file:'鋒兄的傳奇人生(粵文歌詞)', subs:'鋒兄的傳奇人生(粵文歌詞).srt', fill:'assets/ref/timings/suno-34fc1d29.json', theme:'sunrise', art:'lucky8', lead:2,
   series:'鋒兄的傳奇人生', kicker:'由頭獎去到榜首 · 由榜首去到總統 · 粵語版',
   cast:[['lucky',0,'鯨魚娘','#3f7fd0'],['lucky',1,'咕咕嘎嘎','#3a4250'],['lucky',2,'鋒兄','#b08a4a'],['lucky',3,'塗哥','#7b8794'],
         ['lucky',4,'喵布布','#d9822b'],['lucky',5,'喵白白','#8d97a3'],['lucky',6,'Claude 娘','#d9874e'],['lucky',7,'GPT 娘','#c2b9e9']]},
  {title:'Forever＆ever', ver:'彩音', file:'Forever＆ever', subs:'Forever＆ever.srt', fill:'assets/ref/forever/fill-ja.json', theme:'summer', art:'forever', lead:3,
   series:'メモリーズオフ 双想', kicker:'ゲーム「メモリーズオフ 双想 Break out of my shell」オープニングテーマ',
   cast:[['forever',0,'フェルスター・マリー・暁空','#4aa3e8'],['forever',1,'田中結','#e23b6a'],['forever',2,'北方和音','#e0a020'],
         ['forever',3,'洲宮紗絵','#6d5bd0'],['forever',4,'天羽ねね','#ef6a3a'],['forever',5,'中森雪加','#f0a24a']]},
  {title:'月に向かって撃て', ver:'星街すいせい', file:'月に向かって撃て [星街すいせい]', subs:'月に向かって撃て.srt', fill:'assets/ref/timings/tsuki-sniper.json', theme:'tsuki', art:'tsuki', lead:0, noBike:true,
   series:'星街すいせい', tv:'真夜中ハートチューン', kicker:'OPテーマ',
   cast:[['tsuki',0,'山吹有栖','#e8e4d8'],['tsuki',1,'井ノ華六花','#b97a4a'],['tsuki',2,'日芽川寧々','#f2a7c3'],
         ['tsuki',3,'霧乃イコ','#d8d8e8'],['tsuki',4,'雨月しのぶ','#d94a5a'],['tsuki',5,'安藤檸檬','#e8d36a'],
         ['tsuki',6,'アイコ','#3f6fd0'],['tsuki',7,'百歳あお','#d94a6a'],['tsuki',8,'ヒズミ','#8fd14f'],
         ['tsuki',9,'山吹りいな','#8d6ad6'],['tsuki',10,'山吹美兎','#f0c23a']]},
  {title:'声の軌跡', ver:'Soala', file:'声の軌跡 [Soala]', subs:'声の軌跡.srt', fill:'assets/ref/timings/soala-koe.json', theme:'voice', art:'tsuki', lead:0, noBike:true,
   series:'真夜中ハートチューン', tv:'真夜中ハートチューン', kicker:'EDテーマ',
   cast:[['tsuki',0,'山吹有栖','#e8e4d8'],['tsuki',1,'井ノ華六花','#b97a4a'],['tsuki',2,'日芽川寧々','#f2a7c3'],
         ['tsuki',3,'霧乃イコ','#d8d8e8'],['tsuki',4,'雨月しのぶ','#d94a5a'],['tsuki',5,'安藤檸檬','#e8d36a'],
         ['tsuki',6,'アイコ','#3f6fd0'],['tsuki',7,'百歳あお','#d94a6a'],['tsuki',8,'ヒズミ','#8fd14f'],
         ['tsuki',9,'山吹りいな','#8d6ad6'],['tsuki',10,'山吹美兎','#f0c23a']]},
  {title:'$・¥・€', ver:'ドル・円・ユーロ', file:'$・¥・€', subs:'$・¥・€.srt', fill:'assets/ref/timings/money-song.json', theme:'lucky', art:'fx', lead:0,
   series:'マネーソング', kicker:'ドル・円・ユーロ',
   // 這首是 FX 動畫的 ED，卡司與主視覺都用久留美四人的動畫人物，不用招財喵布布的真人照片
   cast:[['fx',0,'福賀くるみ','#f2a0c0'],['fx',1,'小金萌智子','#b06ad6'],['fx',2,'山師芽吹','#f0c24a'],['fx',3,'高根やす子','#5b6bb5']]},
  {title:'完璧じゃないわたし', ver:'前島亜美', file:'完璧じゃないわたし [前島亜美]', subs:'完璧じゃないわたし.srt', fill:'assets/ref/perfect/fill-ja.json', theme:'perfect', art:'osewa', lead:0, noBike:true,
   series:'前島亜美', tv:'才女のお世話', kicker:'EDテーマ',
   cast:[['osewa',0,'友成伊月','#4a5a78'],['osewa',1,'此花雛子','#e8913f'],['osewa',2,'天王寺美麗','#e8c44a'],
         ['osewa',3,'都島成香','#8a6ad6'],['osewa',4,'鶴見静音','#4b3f5e'],['osewa',5,'大将勝也','#3f6f4a'],
         ['osewa',6,'朝日花蓮','#d4674f'],['osewa',7,'此花華玄','#7d2f3c']]},
  {title:'最最最高級のお世話して', ver:'angela', file:'最最最高級のお世話して [angela]', subs:'最最最高級のお世話して.srt', fill:'assets/ref/timings/osewa-op.json', theme:'osewa', art:'osewa', lead:0, noBike:true,
   series:'才女のお世話', tv:'才女のお世話', kicker:'OPテーマ',
   cast:[['osewa',0,'友成伊月','#4a5a78'],['osewa',1,'此花雛子','#e8913f'],['osewa',2,'天王寺美麗','#e8c44a'],
         ['osewa',3,'都島成香','#8a6ad6'],['osewa',4,'鶴見静音','#4b3f5e'],['osewa',5,'大将勝也','#3f6f4a'],
         ['osewa',6,'朝日花蓮','#d4674f'],['osewa',7,'此花華玄','#7d2f3c']]},
  {title:'DAYS!', ver:'Aooo', file:'DAYS!', subs:'DAYS!.srt', fill:'assets/ref/timings/aooo-days.json', theme:'days', art:'growup', lead:0,
   series:'グロウアップショウ', tv:'グロウアップショウ', kicker:'EDテーマ',
   cast:[['growup',0,'鶴巻瑞佳','#c72d48'],['growup',1,'川澄桜翔','#368fc4'],['growup',2,'吾野伊万里','#73a34b'],
         ['growup',3,'五十土五十鈴','#e99038'],['growup',4,'由良 葵','#a28ac4'],['growup',5,'由良 茜','#c74360'],
         ['growup',6,'酒匂 雫','#7786ba'],['growup',7,'スヴェトラーナ','#d7d3c9'],['growup',8,'間宮 凛','#bd8b4c'],['growup',9,'麻利亜','#f1bc3e']]},
  {title:'FX戦士くるみちゃん', ver:'福賀くるみ(CV.鈴木愛奈)', file:'FX戦士くるみちゃん', subs:'FX戦士くるみちゃん.srt', fill:'assets/ref/fx/fill-ja.json', theme:'fx', art:'fx', lead:0, noBike:true, fillEnergy:.3,
   series:'福賀くるみ', tv:'FX戦士くるみちゃん', kicker:'OPテーマ',
   cast:[['fx',0,'福賀くるみ','#f2a0c0'],['fx',1,'小金萌智子','#b06ad6'],['fx',2,'山師芽吹','#f0c24a'],['fx',3,'高根やす子','#5b6bb5']]},
  {title:'人にやさしく', ver:'THE ROLLING GIRLS', file:'人にやさしく', subs:'人にやさしく.srt', fill:'assets/ref/timings/rolling-girls-friendly.json', theme:'rolling', art:'rolling', lead:0, noBike:true,
   series:'ローリング☆ガールズ', tv:'ローリング☆ガールズ', kicker:'EDテーマ',
   cast:[['rolling',0,'森友望未','#9db06a'],['rolling',3,'御園千綾','#f0a8c0'],['rolling',2,'響逢衣','#e08a5a'],['rolling',1,'小坂結季奈','#9fb8c8']]},
  {title:'未来は僕等の手の中', ver:'逆境無頼カイジ', file:'未来は僕等の手の中', subs:'未来は僕等の手の中.srt', fill:'assets/ref/timings/mirai-bokura.json', theme:'mirai', art:'kaiji', lead:0, noBike:true,
   series:'逆境無頼カイジ', tv:'逆境無頼カイジ', kicker:'OPテーマ',
   cast:[['kaiji',4,'伊藤開司','#5c8fd6'],['kaiji',0,'船井','#7a8ab0'],['kaiji',1,'遠藤勇次','#8a8070'],['kaiji',2,'古畑','#3f5fa0'],['kaiji',3,'北見','#5a8a4a'],['kaiji',5,'石田','#b04a4a'],['kaiji',6,'大槻','#8a4a8a'],['kaiji',7,'兵藤和尊','#2a5aa8']]},
  {title:'負け犬たちのレクイエム', ver:'逆境無頼カイジ', file:'負け犬たちのレクイエム', subs:'負け犬たちのレクイエム.srt', fill:'assets/ref/timings/makeinu-requiem.json', theme:'makeinu', art:'kaiji', lead:0, noBike:true,
   series:'逆境無頼カイジ', tv:'逆境無頼カイジ', kicker:'EDテーマ',
   cast:[['kaiji',4,'伊藤開司','#5c8fd6'],['kaiji',0,'船井','#7a8ab0'],['kaiji',1,'遠藤勇次','#8a8070'],['kaiji',2,'古畑','#3f5fa0'],['kaiji',3,'北見','#5a8a4a'],['kaiji',5,'石田','#b04a4a'],['kaiji',6,'大槻','#8a4a8a'],['kaiji',7,'兵藤和尊','#2a5aa8']]},
  {title:'Chase the Light!', ver:'Fear, and Loathing in Las Vegas', file:'Chase the Light!', subs:'Chase the Light!.srt', fill:'assets/ref/timings/chase-the-light.json', theme:'chase', art:'kaiji', lead:0, noBike:true,
   series:'Fear, and Loathing in Las Vegas',
   cast:[['kaiji',4,'伊藤開司','#5c8fd6'],['kaiji',0,'船井','#7a8ab0'],['kaiji',1,'遠藤勇次','#8a8070'],['kaiji',2,'古畑','#3f5fa0'],['kaiji',3,'北見','#5a8a4a'],['kaiji',5,'石田','#b04a4a'],['kaiji',6,'大槻','#8a4a8a'],['kaiji',7,'兵藤和尊','#2a5aa8']]},
  {title:'CからはじまるABC', ver:'忘れらんねえよ', file:'CからはじまるABC', subs:'CからはじまるABC.srt', fill:'assets/ref/timings/c-kara-hajimaru-abc.json', theme:'abc', art:'kaiji', lead:0, noBike:true,
   series:'忘れらんねえよ',
   cast:[['kaiji',4,'伊藤開司','#5c8fd6'],['kaiji',0,'船井','#7a8ab0'],['kaiji',1,'遠藤勇次','#8a8070'],['kaiji',2,'古畑','#3f5fa0'],['kaiji',3,'北見','#5a8a4a'],['kaiji',5,'石田','#b04a4a'],['kaiji',6,'大槻','#8a4a8a'],['kaiji',7,'兵藤和尊','#2a5aa8']]},
  {title:'月の爆撃機', ver:'THE ROLLING GIRLS', file:'月の爆撃機', subs:'月の爆撃機.srt', fill:'assets/ref/timings/tsuki-bakugeki.json', theme:'bakugeki', art:'rolling', lead:0, noBike:true,
   series:'ローリング☆ガールズ', tv:'ローリング☆ガールズ', kicker:'挿入歌',
   cast:[['rolling',0,'森友望未','#9db06a'],['rolling',3,'御園千綾','#f0a8c0'],['rolling',2,'響逢衣','#e08a5a'],['rolling',1,'小坂結季奈','#9fb8c8']]},
  {title:'英雄にあこがれて', ver:'THE ROLLING GIRLS', file:'英雄にあこがれて', subs:'英雄にあこがれて.srt', fill:'assets/ref/timings/eiyuu-akogare.json', theme:'eiyuu', art:'rolling', lead:0, noBike:true,
   series:'ローリング☆ガールズ', tv:'ローリング☆ガールズ', kicker:'挿入歌',
   cast:[['rolling',0,'森友望未','#9db06a'],['rolling',3,'御園千綾','#f0a8c0'],['rolling',2,'響逢衣','#e08a5a'],['rolling',1,'小坂結季奈','#9fb8c8']]},
  {title:'1000のバイオリン', ver:'THE ROLLING GIRLS', file:'1000のバイオリン', subs:'1000のバイオリン.srt', fill:'assets/ref/timings/sen-no-violin.json', theme:'violin', art:'rolling', lead:0, noBike:true,
   series:'ローリング☆ガールズ', tv:'ローリング☆ガールズ', kicker:'挿入歌',
   cast:[['rolling',0,'森友望未','#9db06a'],['rolling',3,'御園千綾','#f0a8c0'],['rolling',2,'響逢衣','#e08a5a'],['rolling',1,'小坂結季奈','#9fb8c8']]},
  {title:'脳天気', ver:'THE ROLLING GIRLS', file:'脳天気', subs:'脳天気.srt', fill:'assets/ref/timings/notenki.json', theme:'notenki', art:'rolling', lead:0, noBike:true,
   series:'ローリング☆ガールズ', tv:'ローリング☆ガールズ', kicker:'挿入歌',
   cast:[['rolling',0,'森友望未','#9db06a'],['rolling',3,'御園千綾','#f0a8c0'],['rolling',2,'響逢衣','#e08a5a'],['rolling',1,'小坂結季奈','#9fb8c8']]},
  {title:'TRAIN-TRAIN', ver:'THE ROLLING GIRLS', file:'TRAIN-TRAIN', subs:'TRAIN-TRAIN.srt', fill:'assets/ref/timings/train-train.json', theme:'traintrain', art:'rolling', lead:0, noBike:true,
   series:'ローリング☆ガールズ', tv:'ローリング☆ガールズ', kicker:'挿入歌',
   cast:[['rolling',0,'森友望未','#9db06a'],['rolling',3,'御園千綾','#f0a8c0'],['rolling',2,'響逢衣','#e08a5a'],['rolling',1,'小坂結季奈','#9fb8c8']]},
  {title:'シャララ', ver:'THE ROLLING GIRLS', file:'シャララ', subs:'シャララ.srt', fill:'assets/ref/timings/sharara.json', theme:'sharara', art:'rolling', lead:0, noBike:true,
   series:'ローリング☆ガールズ', tv:'ローリング☆ガールズ', kicker:'挿入歌',
   cast:[['rolling',0,'森友望未','#9db06a'],['rolling',3,'御園千綾','#f0a8c0'],['rolling',2,'響逢衣','#e08a5a'],['rolling',1,'小坂結季奈','#9fb8c8']]},
  {title:'STONES', ver:'THE ROLLING GIRLS', file:'STONES', subs:'STONES.srt', fill:'assets/ref/timings/stones.json', theme:'stones', art:'rolling', lead:0, noBike:true,
   series:'ローリング☆ガールズ', tv:'ローリング☆ガールズ', kicker:'挿入歌',
   cast:[['rolling',0,'森友望未','#9db06a'],['rolling',3,'御園千綾','#f0a8c0'],['rolling',2,'響逢衣','#e08a5a'],['rolling',1,'小坂結季奈','#9fb8c8']]},
  {title:'夕暮れ', ver:'THE ROLLING GIRLS', file:'夕暮れ', subs:'夕暮れ.srt', fill:'assets/ref/timings/yuugure.json', theme:'yuugure', art:'rolling', lead:0, noBike:true,
   series:'ローリング☆ガールズ', tv:'ローリング☆ガールズ', kicker:'挿入歌',
   cast:[['rolling',0,'森友望未','#9db06a'],['rolling',3,'御園千綾','#f0a8c0'],['rolling',2,'響逢衣','#e08a5a'],['rolling',1,'小坂結季奈','#9fb8c8']]},
  {title:'終わらない歌', ver:'THE ROLLING GIRLS', file:'終わらない歌', subs:'終わらない歌.srt', fill:'assets/ref/timings/owaranai-uta.json', theme:'owaranai', art:'rolling', lead:0, noBike:true,
   series:'ローリング☆ガールズ', tv:'ローリング☆ガールズ', kicker:'挿入歌',
   cast:[['rolling',0,'森友望未','#9db06a'],['rolling',3,'御園千綾','#f0a8c0'],['rolling',2,'響逢衣','#e08a5a'],['rolling',1,'小坂結季奈','#9fb8c8']]},
  {title:'INSIDE IDENTITY', ver:'Black Raison d’être', file:'INSIDE IDENTITY', subs:'INSIDE IDENTITY.srt', fill:'assets/ref/inside-identity/fill-ja.json', theme:'inside', art:'inside', lead:0,
   series:'中二病でも恋がしたい！', tv:'中二病でも恋がしたい！', kicker:'EDテーマ',
   cast:[['inside',0,'白河しらせ','#d9a05b'],['inside',1,'ももしき','#c9c9d6'],['inside',2,'綿宮あひる','#f07a9a'],['inside',3,'すいみゃ','#f0c95a']]},
  {title:'心絵', ver:'鳴海星來 カバー', originalArtist:'ロードオブメジャー', file:'心絵', subs:'心絵.srt', fill:'assets/ref/timings/tw1ixVZD6lM.json', theme:'baseball', art:'kokoroe', lead:6, compactIntro:true,
   series:'メジャー', tv:'メジャー', kicker:'第1シリーズ OP',
   cast:[['major',0,'茂野吾郎','#5795df'], ['major',1,'ジェフ・キーン','#8279a8'], ['major',2,'清水薫','#51b8d2'], ['major',3,'陣内アリス','#d76b9c'], ['major',4,'サンダース','#9a795c'], ['major',5,'佐藤寿也','#ac586d'], ['major',6,'鳴海星來','#54bfd8']]},
  {title:'PLAY THE GAME', ver:'ロードオブメジャー', file:'PLAY THE GAME', subs:'PLAY THE GAME.srt', fill:'assets/ref/timings/g16paOtpuS4.json', theme:'baseball', art:'major', lead:0,
   series:'メジャー', tv:'メジャー', kicker:'第3シリーズ OP',
   cast:[['major',0,'茂野吾郎','#5795df'], ['major',1,'ジェフ・キーン','#8279a8'], ['major',2,'清水薫','#51b8d2'], ['major',3,'陣内アリス','#d76b9c'], ['major',4,'サンダース','#9a795c'], ['major',5,'佐藤寿也','#ac586d']]},
  {title:'光と影のラプラス', ver:'亜咲花', file:'光と影のラプラス', subs:'光と影のラプラス.srt', fill:'assets/ref/timings/Q6C6n0fLkUA.json', theme:'twilight', art:'since', lead:0,
   series:'SINce Memories', kicker:'ゲーム「シンスメモリーズ 星天の下で」オープニングテーマ',
   cast:[['since',0,'大山優梨子','#805974'], ['since',1,'北條ちはや','#5380b5'], ['since',2,'里美英','#8697ad'], ['since',3,'伊勢陽詩','#b9799a'], ['since',4,'黄春玉','#606eac']]},
  {title:'逆転Winner', ver:'WEST.', file:'逆転Winner', subs:'逆転Winner.srt', fill:'assets/ref/timings/FG5AQv41Nss.json', theme:'court', art:'ace', lead:0,
   series:'逆転裁判', tv:'逆転裁判', kicker:'第1期 OP1', cast:[['ace',0,'成歩堂龍一','#6593cd'], ['ace',1,'綾里真宵','#bf83bc'], ['ace',2,'糸鋸圭介','#93a66c'],['ace',3,'矢張政志','#6eacc7'], ['ace',4,'綾里春美','#df9eb4']]},
  {title:'人生は素晴らしい', ver:'WEST.', file:'人生は素晴らしい', subs:'人生は素晴らしい.srt', fill:'assets/ref/timings/Zn8ot7SSsjs.json', theme:'court', art:'ace', lead:1,
   series:'逆転裁判', tv:'逆転裁判', kicker:'第1期 OP2', cast:[['ace',0,'成歩堂龍一','#6593cd'], ['ace',1,'綾里真宵','#bf83bc'], ['ace',2,'糸鋸圭介','#93a66c'],['ace',3,'矢張政志','#6eacc7'], ['ace',4,'綾里春美','#df9eb4']]},
  {title:'U・N・M・E・Iライブ', ver:'春日未来・最上静香・箱崎星梨花', file:'U・N・M・E・Iライブ', subs:'U・N・M・E・Iライブ.srt', fill:'assets/ref/timings/NhLbMsll6Aw.json', theme:'summer', art:'unmei', lead:0, compactIntro:true,
   series:'アイドルマスター ミリオンライブ！', kicker:'ラジオ「アイドルマスター ミリオンラジオ！」テーマソング',
   cast:[['unmei',0,'春日未来','#eb6e88'],['unmei',1,'最上静香','#648bdc'],['unmei',2,'箱崎星梨花','#dfaf59']]},
  {title:'葛飾ラプソディー', ver:'音ノ乃のの＆セレナーデ・オックスブラッド', file:'葛飾ラプソディー', subs:'葛飾ラプソディー.srt', fill:'assets/ref/gnosina/katsushika.json',
   theme:'sunrise', art:'gnosina', photoAspect:1.36, featureVocals:true, lead:2, centers:[2,1], series:'gnosinA -ODYSSEY-', tv:'こちら葛飾区亀有公園前派出所', kicker:'OP カバー',
   cast:[['gnosina',0,'巫てんり','#a35740'],['gnosina',1,'セレナーデ・オックスブラッド','#a02c46'],['gnosina',2,'音ノ乃のの','#7861bb'],['gnosina',3,'松永依織','#646a47'],['gnosina',4,'涼海ネモ','#307ca4'],['gnosina',5,'千代浦蝶美','#ca4374']]},
  {title:'おはよう。', ver:'千代浦蝶美', file:'おはよう。', subs:'おはよう。.srt', fill:'assets/ref/gnosina/ohayo.json',
   theme:'summer', art:'gnosina', photoAspect:1.36, featureVocals:true, outroMontage:true, lead:5, series:'gnosinA -ODYSSEY-', tv:'HUNTER×HUNTER', kicker:'OP カバー',
   cast:[['gnosina',0,'巫てんり','#a35740'],['gnosina',1,'セレナーデ・オックスブラッド','#a02c46'],['gnosina',2,'音ノ乃のの','#7861bb'],['gnosina',3,'松永依織','#646a47'],['gnosina',4,'涼海ネモ','#307ca4'],['gnosina',5,'千代浦蝶美','#ca4374']]},
  {title:'そばかす', ver:'セレナーデ・オックスブラッド', file:'そばかす', subs:'そばかす.srt', fill:'assets/ref/gnosina/sobakasu.json',
   theme:'sunrise', art:'gnosina', photoAspect:1.36, featureVocals:true, outroMontage:true, lead:1, series:'gnosinA -ODYSSEY-', tv:'るろうに剣心 -明治剣客浪漫譚-', kicker:'OP カバー',
   cast:[['gnosina',0,'巫てんり','#a35740'],['gnosina',1,'セレナーデ・オックスブラッド','#a02c46'],['gnosina',2,'音ノ乃のの','#7861bb'],['gnosina',3,'松永依織','#646a47'],['gnosina',4,'涼海ネモ','#307ca4'],['gnosina',5,'千代浦蝶美','#ca4374']]},
  {title:'ヒカリへ', ver:'巫てんり', file:'ヒカリへ', subs:'ヒカリへ.srt', fill:'assets/ref/gnosina/hikari.json',
   theme:'summer', art:'gnosina', photoAspect:1.36, featureVocals:true, outroMontage:true, lead:0, series:'gnosinA -ODYSSEY-', tv:'ONE PIECE', kicker:'OP カバー',
   cast:[['gnosina',0,'巫てんり','#a35740'],['gnosina',1,'セレナーデ・オックスブラッド','#a02c46'],['gnosina',2,'音ノ乃のの','#7861bb'],['gnosina',3,'松永依織','#646a47'],['gnosina',4,'涼海ネモ','#307ca4'],['gnosina',5,'千代浦蝶美','#ca4374']]},
  {title:'青い栞', ver:'YuNi＆ChumuNote', file:'青い栞', subs:'青い栞.srt', fill:'assets/ref/gnosina1/aoi.json',
   theme:'summer', art:'gnosina1', photoAspect:1.36, featureVocals:true, outroMontage:true, lead:2, centers:[2,6], series:'gnosinA', tv:'あの日見た花の名前を僕達はまだ知らない。', kicker:'OP カバー',
   cast:[['gnosina1',0,'久遠たま','#8952af'],['gnosina1',1,'獅子神レオナ','#b35c27'],['gnosina1',2,'YuNi','#388c84'],['gnosina1',3,'KMNZ LITA','#b43644'],['gnosina1',4,'KMNZ LIZ','#9c4778'],['gnosina1',5,'朝ノ瑠璃','#6b4aaa'],['gnosina1',6,'ChumuNote','#417ab0']]},
  {title:'嘘の火花', ver:'朝ノ瑠璃＆久遠たま', file:'嘘の火花', subs:'嘘の火花.srt', fill:'assets/ref/gnosina1/uso.json',
   theme:'twilight', art:'gnosina1', photoAspect:1.36, featureVocals:true, outroMontage:true, lead:5, centers:[5,0], series:'gnosinA', tv:'クズの本懐', kicker:'OP カバー',
   cast:[['gnosina1',0,'久遠たま','#8952af'],['gnosina1',1,'獅子神レオナ','#b35c27'],['gnosina1',2,'YuNi','#388c84'],['gnosina1',3,'KMNZ LITA','#b43644'],['gnosina1',4,'KMNZ LIZ','#9c4778'],['gnosina1',5,'朝ノ瑠璃','#6b4aaa'],['gnosina1',6,'ChumuNote','#417ab0']]},
  {title:'平行線', ver:'松永依織', file:'平行線', subs:'平行線.srt', fill:'assets/ref/gnosinaBeyond/heikousen.json',
   theme:'twilight', art:'gnosinaBeyond', photoAspect:1.36, featureVocals:true, outroMontage:true, lead:2, series:'gnosinA -Beyond-', tv:'クズの本懐', kicker:'ED カバー',
   cast:[['gnosinaBeyond',0,'久遠たま','#8557b9'],['gnosinaBeyond',1,'詩趣ミンゴス','#5769b2'],['gnosinaBeyond',2,'松永依織','#597446'],['gnosinaBeyond',3,'千代浦蝶美','#b06542'],['gnosinaBeyond',4,'よしか⁂','#bc457e'],['gnosinaBeyond',5,'天羽しろっぷ','#2a79a1']]},
  {title:'君色シグナル', ver:'久遠たま', file:'君色シグナル', subs:'君色シグナル.srt', fill:'assets/ref/gnosinaBeyond/kimiiro.json',
   theme:'wind', art:'gnosinaBeyond', photoAspect:1.36, featureVocals:true, outroMontage:true, lead:0, series:'gnosinA -Beyond-', tv:'冴えない彼女の育てかた', kicker:'OP カバー',
   cast:[['gnosinaBeyond',0,'久遠たま','#8557b9'],['gnosinaBeyond',1,'詩趣ミンゴス','#5769b2'],['gnosinaBeyond',2,'松永依織','#597446'],['gnosinaBeyond',3,'千代浦蝶美','#b06542'],['gnosinaBeyond',4,'よしか⁂','#bc457e'],['gnosinaBeyond',5,'天羽しろっぷ','#2a79a1']]},
  {title:'光るなら', ver:'よしか⁂', file:'光るなら', subs:'光るなら.srt', fill:'assets/ref/gnosinaBeyond/hikaru.json',
   theme:'sunrise', art:'gnosinaBeyond', photoAspect:1.36, featureVocals:true, outroMontage:true, lead:4, series:'gnosinA -Beyond-', tv:'四月は君の嘘', kicker:'OP1 カバー',
   cast:[['gnosinaBeyond',0,'久遠たま','#8557b9'],['gnosinaBeyond',1,'詩趣ミンゴス','#5769b2'],['gnosinaBeyond',2,'松永依織','#597446'],['gnosinaBeyond',3,'千代浦蝶美','#b06542'],['gnosinaBeyond',4,'よしか⁂','#bc457e'],['gnosinaBeyond',5,'天羽しろっぷ','#2a79a1']]},
  {title:'七色シンフォニー', ver:'天羽しろっぷ', file:'七色シンフォニー', subs:'七色シンフォニー.srt', fill:'assets/ref/gnosinaBeyond/nanairo.json',
   theme:'summer', art:'gnosinaBeyond', photoAspect:1.36, featureVocals:true, outroMontage:true, lead:5, series:'gnosinA -Beyond-', tv:'四月は君の嘘', kicker:'OP2 カバー',
   cast:[['gnosinaBeyond',0,'久遠たま','#8557b9'],['gnosinaBeyond',1,'詩趣ミンゴス','#5769b2'],['gnosinaBeyond',2,'松永依織','#597446'],['gnosinaBeyond',3,'千代浦蝶美','#b06542'],['gnosinaBeyond',4,'よしか⁂','#bc457e'],['gnosinaBeyond',5,'天羽しろっぷ','#2a79a1']]},
  {title:'フィクション', ver:'天羽しろっぷ＆よしか⁂', file:'フィクション', subs:'フィクション.srt', fill:'assets/ref/gnosinaBeyond/fiction.json',
   theme:'wind', art:'gnosinaBeyond', photoAspect:1.36, featureVocals:true, outroMontage:true, lead:5, centers:[5,4], series:'gnosinA -Beyond-', tv:'ヲタクに恋は難しい', kicker:'OP カバー',
   cast:[['gnosinaBeyond',0,'久遠たま','#8557b9'],['gnosinaBeyond',1,'詩趣ミンゴス','#5769b2'],['gnosinaBeyond',2,'松永依織','#597446'],['gnosinaBeyond',3,'千代浦蝶美','#b06542'],['gnosinaBeyond',4,'よしか⁂','#bc457e'],['gnosinaBeyond',5,'天羽しろっぷ','#2a79a1']]},
  {title:'LIKE YOU o (ᐳᐸ = ᐳᐸ) o LOVE YOU?', ver:'紫雲寺家の子供たち', file:'like-you-love-you', subs:'like-you-love-you.srt', fill:'assets/ref/shiunji/like.json',
   theme:'summer', art:'shiunji', photoAspect:1.36, featureVocals:true, outroMontage:true, lead:3, series:'紫雲寺家の子供たち', tv:'紫雲寺家の子供たち', kicker:'ED',
   cast:[['shiunji',0,'紫雲寺清葉','#397daa'],['shiunji',1,'紫雲寺ことの','#9b7826'],['shiunji',2,'紫雲寺南','#19786c'],['shiunji',3,'紫雲寺謳華','#c34a77'],['shiunji',4,'紫雲寺万里','#bf6b3c']]},
  {title:'ハニーレモン', ver:'NACHERRY', file:'ハニーレモン', subs:'ハニーレモン.srt', fill:'assets/ref/lemon/lemon.json',
   theme:'sunrise', art:'lemon', photoAspect:1.36, featureVocals:true, outroMontage:true, lead:2, series:'紫雲寺家の子供たち', tv:'紫雲寺家の子供たち', kicker:'OP',
   cast:[['lemon',0,'紫雲寺清葉','#397daa'],['lemon',1,'紫雲寺ことの','#9b7826'],['lemon',2,'紫雲寺南','#19786c'],['lemon',3,'紫雲寺謳華','#c34a77'],['lemon',4,'紫雲寺万里','#bf6b3c']]},
  {title:'ヒャクニチソウ', ver:'長野県一刻館高校ボウリング部', file:'ヒャクニチソウ', subs:'ヒャクニチソウ.srt', fill:'assets/ref/turkey/hyaku.json',
   theme:'wind', art:'turkey', photoAspect:1.36, featureVocals:true, outroMontage:true, lead:0, series:'Turkey!', tv:'Turkey!', kicker:'OP',
   cast:[['turkey',0,'音無麻衣','#bc4976'],['turkey',1,'五代利奈','#2e6990'],['turkey',2,'一ノ瀬さゆり','#59704d'],['turkey',3,'三鷹希','#a96b1c'],['turkey',4,'二階堂七瀬','#725287']]},
  {title:'もしも', ver:'太陽と踊れ月夜に唄え', file:'もしも', subs:'もしも.srt', fill:'assets/ref/turkey/moshi.json',
   theme:'twilight', art:'moshimo', photoAspect:1.36, featureVocals:true, outroMontage:true, lead:1, series:'Turkey!', tv:'Turkey!', kicker:'ED',
   cast:[['turkey',0,'音無麻衣','#bc4976'],['turkey',1,'五代利奈','#2e6990'],['turkey',2,'一ノ瀬さゆり','#59704d'],['turkey',3,'三鷹希','#a96b1c'],['turkey',4,'二階堂七瀬','#725287']]},
  {title:'Don’t think, スマイル!!', ver:'KiRaRe', file:'dont-think-smile', subs:'dont-think-smile.srt', fill:'assets/ref/kirare/smile.json',
   theme:'summer', art:'kirare', photoAspect:1.36, featureVocals:true, outroMontage:true, lead:0, series:'Re:ステージ! ドリームデイズ♪', tv:'Re:ステージ! ドリームデイズ♪', kicker:'OP',
   cast:[['kirare',0,'式宮舞菜','#b75a20'],['kirare',1,'市杵島瑞葉','#784e96'],['kirare',2,'長谷川みい','#4d8b54'],['kirare',3,'柊かえ','#c95685'],['kirare',4,'月坂紗由','#ae4d95'],['kirare',5,'本城香澄','#486bb3']]},
  {title:'憧れFuture Sign', ver:'KiRaRe', file:'憧れFuture Sign', subs:'憧れFuture Sign.srt', fill:'assets/ref/kirare/future.json',
   theme:'wind', art:'future', photoAspect:1.36, featureVocals:true, outroMontage:true, lead:4, series:'Re:ステージ! ドリームデイズ♪', tv:'Re:ステージ! ドリームデイズ♪', kicker:'ED',
   cast:[['kirare',0,'式宮舞菜','#b75a20'],['kirare',1,'市杵島瑞葉','#784e96'],['kirare',2,'長谷川みい','#4d8b54'],['kirare',3,'柊かえ','#c95685'],['kirare',4,'月坂紗由','#ae4d95'],['kirare',5,'本城香澄','#486bb3']]},
  {title:'キライキライCЯY', ver:'市杵島瑞葉＆長谷川みい', file:'キライキライCЯY', subs:'キライキライCЯY.srt', fill:'assets/ref/kirare/cry.json',
   theme:'twilight', art:'cry', photoAspect:1.36, featureVocals:true, outroMontage:true, lead:1, centers:[1,2], series:'Re:ステージ! ドリームデイズ♪', tv:'Re:ステージ! ドリームデイズ♪', kicker:'KiRaRe',
   cast:[['kirare',0,'式宮舞菜','#b75a20'],['kirare',1,'市杵島瑞葉','#784e96'],['kirare',2,'長谷川みい','#4d8b54'],['kirare',3,'柊かえ','#c95685'],['kirare',4,'月坂紗由','#ae4d95'],['kirare',5,'本城香澄','#486bb3']]},
  {title:'キラメキFuture', ver:'KiRaRe', file:'キラメキFuture', subs:'キラメキFuture.srt', fill:'assets/ref/kirare/kira.json',
   theme:'sunrise', art:'kira', photoAspect:1.36, featureVocals:true, outroMontage:true, lead:0, series:'Re:ステージ! ドリームデイズ♪', tv:'Re:ステージ! ドリームデイズ♪', kicker:'KiRaRe',
   cast:[['kirare',0,'式宮舞菜','#b75a20'],['kirare',1,'市杵島瑞葉','#784e96'],['kirare',2,'長谷川みい','#4d8b54'],['kirare',3,'柊かえ','#c95685'],['kirare',4,'月坂紗由','#ae4d95'],['kirare',5,'本城香澄','#486bb3']]},
  {title:'Yes, We Are!!!', ver:'オルタンシア', file:'yes-we-are', subs:'yes-we-are.srt', fill:'assets/ref/ortensia/yes.json',
   theme:'summer', art:'ortensia', photoAspect:1.36, featureVocals:true, outroMontage:true, lead:0, centers:[0,1], series:'Re:ステージ! ドリームデイズ♪', tv:'Re:ステージ! ドリームデイズ♪', kicker:'オルタンシア',
   cast:[['ortensia',0,'伊津村陽花','#bd7432'],['ortensia',1,'伊津村紫','#7056b2'],['ortensia',2,'一条瑠夏','#2b81b2'],['ortensia',3,'式宮碧音','#b8476b'],['ortensia',4,'岬珊瑚','#4d8253']]},
  {title:'ファンファーレ', ver:'BRADIO', file:'ファンファーレ', subs:'ファンファーレ.srt', fill:'assets/ref/vending/fanfare.json',
   theme:'sunrise', art:'fanfare', noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, compactIntro:true, lead:0, centers:[0,1],
   series:'自動販売機に生まれ変わった俺は迷宮を彷徨う', tv:'自動販売機に生まれ変わった俺は迷宮を彷徨う', kicker:'第1期 OP',
   cast:[['vending',0,'ハッコン','#e98731'],['vending',1,'ラッミス','#df903b'],['vending',2,'ヒュールミ','#a15787'],['vending',3,'シュイ','#508459'],['vending',4,'ケリオイル','#946147'],['vending',5,'フィルミナ','#416ba6'],['vending',6,'熊会長','#406451'],['vending',7,'赤','#bb4c55'],['vending',8,'白','#7984a6'],['vending',9,'ミシュエル','#ab801c'],['vending',10,'ヘブイ','#756491'],['vending',11,'キコユ','#5f9bc3'],['vending',12,'スルリィム','#8b76af'],['vending',13,'ピティー','#739445'],['vending',14,'灰','#527fa5']]},
  {title:'いつものスープ', ver:'Peel the Apple', file:'いつものスープ', subs:'いつものスープ.srt', fill:'assets/ref/vending/soup.json',
   theme:'twilight', art:'soup', noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, lead:1, centers:[1,0],
   series:'自動販売機に生まれ変わった俺は迷宮を彷徨う', tv:'自動販売機に生まれ変わった俺は迷宮を彷徨う', kicker:'第1期 ED',
   cast:[['vending',0,'ハッコン','#e98731'],['vending',1,'ラッミス','#df903b'],['vending',2,'ヒュールミ','#a15787'],['vending',3,'シュイ','#508459'],['vending',4,'ケリオイル','#946147'],['vending',5,'フィルミナ','#416ba6'],['vending',6,'熊会長','#406451'],['vending',7,'赤','#bb4c55'],['vending',8,'白','#7984a6'],['vending',9,'ミシュエル','#ab801c'],['vending',10,'ヘブイ','#756491'],['vending',11,'キコユ','#5f9bc3'],['vending',12,'スルリィム','#8b76af'],['vending',13,'ピティー','#739445'],['vending',14,'灰','#527fa5']]},
  {title:'未来サイダー', ver:'BRADIO', file:'未来サイダー', subs:'未来サイダー.srt', fill:'assets/ref/vending/cider.json',
   theme:'summer', art:'cider', noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, lead:0, centers:[0,1],
   series:'自動販売機に生まれ変わった俺は迷宮を彷徨う', tv:'自動販売機に生まれ変わった俺は迷宮を彷徨う', kicker:'第2期 OP',
   cast:[['vending',0,'ハッコン','#e98731'],['vending',1,'ラッミス','#df903b'],['vending',2,'ヒュールミ','#a15787'],['vending',3,'シュイ','#508459'],['vending',4,'ケリオイル','#946147'],['vending',5,'フィルミナ','#416ba6'],['vending',6,'熊会長','#406451'],['vending',7,'赤','#bb4c55'],['vending',8,'白','#7984a6'],['vending',9,'ミシュエル','#ab801c'],['vending',10,'ヘブイ','#756491'],['vending',11,'キコユ','#5f9bc3'],['vending',12,'スルリィム','#8b76af'],['vending',13,'ピティー','#739445'],['vending',14,'灰','#527fa5']]},
  ...[
    {title:'メタモルフォーゼ', ver:'氷渡香名江', file:'メタモルフォーゼ', subs:'メタモルフォーゼ.srt', fill:'assets/ref/hatsuboshi/meta.json',
     theme:'wind', art:'meta', lead:13, centers:[13]},
    {title:'自己肯定感爆上げ↑↑しゅきしゅきソング', ver:'藤田ことね', file:'自己肯定感爆上げ↑↑しゅきしゅきソング', subs:'自己肯定感爆上げ↑↑しゅきしゅきソング.srt', fill:'assets/ref/hatsuboshi/shuki.json',
     theme:'sunrise', art:'shuki', lead:2, centers:[2]},
    {title:'Agitato', ver:'花海咲季・葛城リーリヤ・花海佑芽', file:'Agitato', subs:'Agitato.srt', fill:'assets/ref/hatsuboshi/agitato.json',
     theme:'twilight', art:'agitato', lead:0, centers:[0, 4, 9]},
    {title:'世界一可愛い私', ver:'藤田ことね', file:'世界一可愛い私', subs:'世界一可愛い私.srt', fill:'assets/ref/hatsuboshi/kawaii.json',
     theme:'summer', art:'kawaii', lead:2, centers:[2]},
    {title:'Love & Joy', ver:'紫雲清夏', file:'Love & Joy', subs:'Love & Joy.srt', fill:'assets/ref/hatsuboshi/love.json',
     theme:'twilight', art:'love', lead:6, centers:[6]}
  ].map(track=>({...track, series:'学園アイドルマスター', kicker:'初星学園', noBike:true,
    cast:[['hatsuboshi',0,'花海咲季','#d64c55'],['hatsuboshi',1,'月村手毬','#3177a9'],['hatsuboshi',2,'藤田ことね','#dc9334'],['hatsuboshi',3,'有村麻央','#9a6986'],['hatsuboshi',4,'葛城リーリヤ','#8d89cc'],['hatsuboshi',5,'倉本千奈','#ce7543'],['hatsuboshi',6,'紫雲清夏','#307d65'],['hatsuboshi',7,'篠澤広','#74898b'],['hatsuboshi',8,'姫崎莉波','#cc7d8b'],['hatsuboshi',9,'花海佑芽','#c75728'],['hatsuboshi',10,'秦谷美鈴','#524573'],['hatsuboshi',11,'十王星南','#b78c3b'],['hatsuboshi',12,'雨夜燕','#4b567a'],['hatsuboshi',13,'氷渡香名江','#2e7981'],['hatsuboshi',14,'根緒亜紗里','#88678a']]})),
  {title:'プラネタリウム', ver:'LiGHTs', file:'planetarium', subs:'planetarium.srt', fill:'assets/ref/lights/planet.json',
   theme:'twilight', art:'lights', lead:2, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'Lapis Re:LiGHTs', series:'Lapis Re:LiGHTs', kicker:'ED',
   cast:[['lights',0,'ラヴィ','#efaf19'],['lights',1,'ロゼッタ','#4154af'],['lights',2,'ティアラ','#e56456'],['lights',3,'アシュレイ','#a172b0'],['lights',4,'リネット','#57a665']]},
  {title:'私たちのSTARTRAIL', ver:'ラピスリライツ・スターズ', file:'our-startrail', subs:'our-startrail.srt', fill:'assets/ref/lights/trail.json',
   theme:'wind', art:'lights', lead:2, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'Lapis Re:LiGHTs', series:'Lapis Re:LiGHTs', kicker:'OP',
   cast:[['lights',0,'ラヴィ','#efaf19'],['lights',1,'ロゼッタ','#4154af'],['lights',2,'ティアラ','#e56456'],['lights',3,'アシュレイ','#a172b0'],['lights',4,'リネット','#57a665']]},
  {title:'700,000,000,000,000,000,000,000の空で', ver:'LiGHTs', file:'sky-full-of-magic', subs:'sky-full-of-magic.srt', fill:'assets/ref/lights/sky.json',
   theme:'summer', art:'lights', lead:1, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'Lapis Re:LiGHTs', series:'Lapis Re:LiGHTs', kicker:'LiGHTs',
   cast:[['lights',0,'ラヴィ','#efaf19'],['lights',1,'ロゼッタ','#4154af'],['lights',2,'ティアラ','#e56456'],['lights',3,'アシュレイ','#a172b0'],['lights',4,'リネット','#57a665']]},
  {title:'BAD SURPRISE', ver:'天狼群', file:'bad-surprise', subs:'bad-surprise.srt', fill:'assets/ref/tenro/bad.json',
   theme:'sunrise', art:'tenro', lead:2, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'ばっどがーる', series:'ばっどがーる', kicker:'ED',
   cast:[['tenro',0,'水鳥亜鳥','#d84555'],['tenro',1,'瑠璃葉るら','#09745f'],['tenro',2,'優谷優','#773569'],['tenro',3,'涼風涼','#54abdc']]},
  {title:'すーぱーびっぐらぶ！', ver:'天狼群', file:'super-big-love', subs:'super-big-love.srt', fill:'assets/ref/tenro/big.json',
   theme:'summer', art:'tenro', lead:2, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'ばっどがーる', series:'ばっどがーる', kicker:'OP',
   cast:[['tenro',0,'水鳥亜鳥','#d84555'],['tenro',1,'瑠璃葉るら','#09745f'],['tenro',2,'優谷優','#773569'],['tenro',3,'涼風涼','#54abdc']]},
  {title:'Another World', ver:'A応P', file:'another-world', subs:'another-world.srt', fill:'assets/ref/isesuma/world.json',
   theme:'wind', art:'isesuma', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'異世界はスマートフォンとともに。', series:'異世界はスマートフォンとともに。', kicker:'OP',
   cast:[['isesuma',0,'望月冬夜','#324881'],['isesuma',1,'ユミナ・エルネア・ベルファスト','#d49529'],['isesuma',2,'スゥシィ・エルネア・オルトリンデ','#f4818a'],['isesuma',3,'エルゼ・シルエスカ','#997acd'],['isesuma',4,'リンゼ・シルエスカ','#629ed2'],['isesuma',5,'九重八重','#df4e65'],['isesuma',6,'リーン','#8495b1']]},
  {title:'純情エモーショナル', ver:'全員歌唱ver.', file:'junjou-emotional', subs:'junjou-emotional.srt', fill:'assets/ref/isesuma/jun.json',
   theme:'sunrise', art:'isesuma', lead:1, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'異世界はスマートフォンとともに。', series:'異世界はスマートフォンとともに。', kicker:'ED',
   cast:[['isesuma',0,'望月冬夜','#324881'],['isesuma',1,'ユミナ・エルネア・ベルファスト','#d49529'],['isesuma',2,'スゥシィ・エルネア・オルトリンデ','#f4818a'],['isesuma',3,'エルゼ・シルエスカ','#997acd'],['isesuma',4,'リンゼ・シルエスカ','#629ed2'],['isesuma',5,'九重八重','#df4e65'],['isesuma',6,'リーン','#8495b1']]},
  {title:'恥ずかしいか青春は', ver:'ゆう。', file:'hazukashiika-seishunwa', subs:'hazukashiika-seishunwa.srt', fill:'assets/ref/mil/rako.json',
   theme:'summer', art:'yu', lead:12, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:'ミリプロ', kicker:'COVER',
   cast:[['mil',0,'甘狼このみ','#4c60ae'],['mil',1,'音ノ乃のの','#dd5375'],['mil',2,'あくび・でもんすぺーど','#307183'],['mil',3,'音ノ瀬らこ','#b8822c'],['mil',4,'ゆらぎゆら','#4c60ae'],['mil',5,'小廻こま','#dd5375'],['mil',6,'眠雲ツクリ','#307183'],['mil',7,'雨夜リズ','#b8822c'],['mil',8,'虹深°ぬふ','#4c60ae'],['mil',9,'夕霧レイ','#dd5375'],['mil',10,'鹿乃まほろ','#307183'],['mil',11,'海琳あおい','#b8822c'],['mil',12,'ゆう。','#e87fa5']]},
  {title:'キミに100パーセント', ver:'虹深°ぬふ', file:'kimi-ni-100-percent', subs:'kimi-ni-100-percent.srt', fill:'assets/ref/mil/nufu.json',
   theme:'sunrise', art:'nufu', lead:8, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:'ミリプロ', kicker:'COVER',
   cast:[['mil',0,'甘狼このみ','#4c60ae'],['mil',1,'音ノ乃のの','#dd5375'],['mil',2,'あくび・でもんすぺーど','#307183'],['mil',3,'音ノ瀬らこ','#b8822c'],['mil',4,'ゆらぎゆら','#4c60ae'],['mil',5,'小廻こま','#dd5375'],['mil',6,'眠雲ツクリ','#307183'],['mil',7,'雨夜リズ','#b8822c'],['mil',8,'虹深°ぬふ','#4c60ae'],['mil',9,'夕霧レイ','#dd5375'],['mil',10,'鹿乃まほろ','#307183'],['mil',11,'海琳あおい','#b8822c']]},
  {title:'Zzz', ver:'虹深°ぬふ', file:'zzz', subs:'zzz.srt', fill:'assets/ref/mil/zzz.json',
   theme:'twilight', art:'zzz', lead:8, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:'ミリプロ', kicker:'COVER',
   cast:[['mil',0,'甘狼このみ','#4c60ae'],['mil',1,'音ノ乃のの','#dd5375'],['mil',2,'あくび・でもんすぺーど','#307183'],['mil',3,'音ノ瀬らこ','#b8822c'],['mil',4,'ゆらぎゆら','#4c60ae'],['mil',5,'小廻こま','#dd5375'],['mil',6,'眠雲ツクリ','#307183'],['mil',7,'雨夜リズ','#b8822c'],['mil',8,'虹深°ぬふ','#4c60ae'],['mil',9,'夕霧レイ','#dd5375'],['mil',10,'鹿乃まほろ','#307183'],['mil',11,'海琳あおい','#b8822c']]},
  {title:'ミカヅキ', ver:'ゆらぎゆら', file:'mikazuki', subs:'mikazuki.srt', fill:'assets/ref/mil/moon.json',
   theme:'wind', art:'moon', lead:4, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:'ミリプロ', kicker:'COVER',
   cast:[['mil',0,'甘狼このみ','#4c60ae'],['mil',1,'音ノ乃のの','#dd5375'],['mil',2,'あくび・でもんすぺーど','#307183'],['mil',3,'音ノ瀬らこ','#b8822c'],['mil',4,'ゆらぎゆら','#4c60ae'],['mil',5,'小廻こま','#dd5375'],['mil',6,'眠雲ツクリ','#307183'],['mil',7,'雨夜リズ','#b8822c'],['mil',8,'虹深°ぬふ','#4c60ae'],['mil',9,'夕霧レイ','#dd5375'],['mil',10,'鹿乃まほろ','#307183'],['mil',11,'海琳あおい','#b8822c']]},
  {title:'ロックンロールは鳴り止まないっ', ver:'メーメントヴァニタス', file:'rock-and-roll', subs:'rock-and-roll.srt', fill:'assets/ref/riot/rock.json',
   theme:'twilight', art:'rock', lead:7, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:'RIOT MUSIC', kicker:'COVER',
   cast:[['riot',0,'朝倉杏子','#4c60ae'],['riot',1,'皇美緒奈','#dd5375'],['riot',2,'伊月知世','#307183'],['riot',3,'白河しらせ','#b8822c'],['riot',4,'時庭らんぜ','#4c60ae'],['riot',5,'ミナミイズミ','#dd5375'],['riot',6,'朱名','#307183'],['riot',7,'メーメントヴァニタス','#b8822c'],['riot',8,'電信柱ちゃん','#4c60ae'],['riot',9,'宮島ルシェル','#dd5375'],['riot',10,'傘屋くぐる','#307183'],['riot',11,'凪原涼菜','#b8822c'],['riot',12,'道明寺ここあ','#4c60ae']]},
  {title:'チェリー', ver:'朱名', file:'cherry', subs:'cherry.srt', fill:'assets/ref/riot/cherry.json',
   theme:'summer', art:'cherry', lead:6, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:'RIOT MUSIC', kicker:'COVER',
   cast:[['riot',0,'朝倉杏子','#4c60ae'],['riot',1,'皇美緒奈','#dd5375'],['riot',2,'伊月知世','#307183'],['riot',3,'白河しらせ','#b8822c'],['riot',4,'時庭らんぜ','#4c60ae'],['riot',5,'ミナミイズミ','#dd5375'],['riot',6,'朱名','#307183'],['riot',7,'メーメントヴァニタス','#b8822c'],['riot',8,'電信柱ちゃん','#4c60ae'],['riot',9,'宮島ルシェル','#dd5375'],['riot',10,'傘屋くぐる','#307183'],['riot',11,'凪原涼菜','#b8822c'],['riot',12,'道明寺ここあ','#4c60ae']]},
  {title:'だから僕は音楽を辞めた', ver:'朱名', file:'quit-music', subs:'quit-music.srt', fill:'assets/ref/riot/music.json',
   theme:'wind', art:'music', lead:6, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:'RIOT MUSIC', kicker:'COVER',
   cast:[['riot',0,'朝倉杏子','#4c60ae'],['riot',1,'皇美緒奈','#dd5375'],['riot',2,'伊月知世','#307183'],['riot',3,'白河しらせ','#b8822c'],['riot',4,'時庭らんぜ','#4c60ae'],['riot',5,'ミナミイズミ','#dd5375'],['riot',6,'朱名','#307183'],['riot',7,'メーメントヴァニタス','#b8822c'],['riot',8,'電信柱ちゃん','#4c60ae'],['riot',9,'宮島ルシェル','#dd5375'],['riot',10,'傘屋くぐる','#307183'],['riot',11,'凪原涼菜','#b8822c'],['riot',12,'道明寺ここあ','#4c60ae']]},
  {title:'POP STAR', ver:'白河しらせ', file:'pop-star', subs:'pop-star.srt', fill:'assets/ref/riot/pop.json',
   theme:'sunrise', art:'pop', lead:3, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:'RIOT MUSIC', kicker:'COVER',
   cast:[['riot',0,'朝倉杏子','#4c60ae'],['riot',1,'皇美緒奈','#dd5375'],['riot',2,'伊月知世','#307183'],['riot',3,'白河しらせ','#b8822c'],['riot',4,'時庭らんぜ','#4c60ae'],['riot',5,'ミナミイズミ','#dd5375'],['riot',6,'朱名','#307183'],['riot',7,'メーメントヴァニタス','#b8822c'],['riot',8,'電信柱ちゃん','#4c60ae'],['riot',9,'宮島ルシェル','#dd5375'],['riot',10,'傘屋くぐる','#307183'],['riot',11,'凪原涼菜','#b8822c'],['riot',12,'道明寺ここあ','#4c60ae']]},
  {title:'奏', ver:'白河しらせ', file:'kanade', subs:'kanade.srt', fill:'assets/ref/riot/kanade.json',
   theme:'twilight', art:'kanade', lead:3, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:'RIOT MUSIC', kicker:'COVER',
   cast:[['riot',0,'朝倉杏子','#4c60ae'],['riot',1,'皇美緒奈','#dd5375'],['riot',2,'伊月知世','#307183'],['riot',3,'白河しらせ','#b8822c'],['riot',4,'時庭らんぜ','#4c60ae'],['riot',5,'ミナミイズミ','#dd5375'],['riot',6,'朱名','#307183'],['riot',7,'メーメントヴァニタス','#b8822c'],['riot',8,'電信柱ちゃん','#4c60ae'],['riot',9,'宮島ルシェル','#dd5375'],['riot',10,'傘屋くぐる','#307183'],['riot',11,'凪原涼菜','#b8822c'],['riot',12,'道明寺ここあ','#4c60ae']]},
  {title:'アイマイモコ', ver:'白河しらせ', file:'aimai-moko', subs:'aimai-moko.srt', fill:'assets/ref/riot/aimai.json',
   theme:'summer', art:'aimai', lead:3, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:'RIOT MUSIC', kicker:'COVER',
   cast:[['riot',0,'朝倉杏子','#4c60ae'],['riot',1,'皇美緒奈','#dd5375'],['riot',2,'伊月知世','#307183'],['riot',3,'白河しらせ','#b8822c'],['riot',4,'時庭らんぜ','#4c60ae'],['riot',5,'ミナミイズミ','#dd5375'],['riot',6,'朱名','#307183'],['riot',7,'メーメントヴァニタス','#b8822c'],['riot',8,'電信柱ちゃん','#4c60ae'],['riot',9,'宮島ルシェル','#dd5375'],['riot',10,'傘屋くぐる','#307183'],['riot',11,'凪原涼菜','#b8822c'],['riot',12,'道明寺ここあ','#4c60ae']]},
  {title:'明日の私に幸あれ', ver:'白河しらせ', file:'ashita-ni-sachiare', subs:'ashita-ni-sachiare.srt', fill:'assets/ref/riot/ashita.json',
   theme:'sunrise', art:'ashita', lead:3, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:'RIOT MUSIC', kicker:'COVER',
   cast:[['riot',0,'朝倉杏子','#4c60ae'],['riot',1,'皇美緒奈','#dd5375'],['riot',2,'伊月知世','#307183'],['riot',3,'白河しらせ','#b8822c'],['riot',4,'時庭らんぜ','#4c60ae'],['riot',5,'ミナミイズミ','#dd5375'],['riot',6,'朱名','#307183'],['riot',7,'メーメントヴァニタス','#b8822c'],['riot',8,'電信柱ちゃん','#4c60ae'],['riot',9,'宮島ルシェル','#dd5375'],['riot',10,'傘屋くぐる','#307183'],['riot',11,'凪原涼菜','#b8822c'],['riot',12,'道明寺ここあ','#4c60ae']]},
  {title:'ハッピー☆マテリアル', ver:'松永依織・道明寺ここあ・芦澤サキ', file:'happy-material', subs:'happy-material.srt', fill:'assets/ref/riot/happy-material.json',
   theme:'sunrise', art:'material', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:'RIOT MUSIC', kicker:'COVER',
   cast:[['blitzwing',0,'松永依織','#4c60ae'],['blitzwing',1,'蜜乃木ジル','#dd5375'],['blitzwing',2,'道明寺ここあ','#307183'],['blitzwing',3,'髑髏てにす','#b8822c'],['blitzwing',4,'山ン本のぶり','#4c60ae'],['blitzwing',5,'玉藻なすこ','#dd5375']]},
  {title:'宇宙的MYSTERY', ver:'最終未来少女', file:'space-mystery', subs:'space-mystery.srt', fill:'assets/ref/seika/mystery.json',
   theme:'kaguya', art:'mystery', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'俺は星間国家の悪徳領主！', series:'俺は星間国家の悪徳領主！', kicker:'OP',
   cast:[['seika',0,'リアム・セラ・バンフィールド（青年期）','#4c60ae'],['seika',2,'天城','#307183'],['seika',3,'ニアス・カーリン','#b8822c'],['seika',4,'クリスティアナ・レタ・ローズブレイア','#4c60ae'],['seika',5,'案内人','#dd5375'],['seika',6,'安士','#307183'],['seika',7,'ブライアン・ボーモント','#b8822c'],['seika',8,'ゴアズ','#4c60ae']]},
  {title:'なんとなく', ver:'藤咲凪', file:'nantonaku', subs:'nantonaku.srt', fill:'assets/ref/seika/nagi.json',
   theme:'twilight', art:'nagi', lead:1, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'俺は星間国家の悪徳領主！', series:'俺は星間国家の悪徳領主！', kicker:'ED',
   cast:[['seika',1,'リアム・セラ・バンフィールド（幼少期）','#dd5375'],['seika',2,'天城','#307183'],['seika',3,'ニアス・カーリン','#b8822c'],['seika',4,'クリスティアナ・レタ・ローズブレイア','#4c60ae'],['seika',5,'案内人','#dd5375'],['seika',6,'安士','#307183'],['seika',7,'ブライアン・ボーモント','#b8822c'],['seika',8,'ゴアズ','#4c60ae']]},
  {title:'ふしぎなきみ', ver:'サバシスター', file:'fushigi-na-kimi', subs:'fushigi-na-kimi.srt', fill:'assets/ref/mumu/fushi.json',
   theme:'summer', art:'fushi', lead:1, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'宇宙人ムームー', series:'宇宙人ムームー', kicker:'OP 1',
   cast:[['mumu',0,'ムームー','#4c60ae'],['mumu',1,'梅屋敷桜子','#dd5375'],['mumu',2,'デシマル','#307183'],['mumu',3,'鶴見アキヒロ','#b8822c'],['mumu',4,'鮫洲美輪','#4c60ae'],['mumu',5,'天空橋わたる','#dd5375'],['mumu',6,'六郷保','#307183'],['mumu',7,'花月園子','#b8822c'],['mumu',8,'シベリア','#4c60ae'],['mumu',9,'穴守順一郎','#dd5375']]},
  {title:'MOVE MOVE', ver:'a子', file:'move-move', subs:'move-move.srt', fill:'assets/ref/mumu/move.json',
   theme:'kaguya', art:'move', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'宇宙人ムームー', series:'宇宙人ムームー', kicker:'OP 2',
   cast:[['mumu',0,'ムームー','#4c60ae'],['mumu',1,'梅屋敷桜子','#dd5375'],['mumu',2,'デシマル','#307183'],['mumu',3,'鶴見アキヒロ','#b8822c'],['mumu',4,'鮫洲美輪','#4c60ae'],['mumu',5,'天空橋わたる','#dd5375'],['mumu',6,'六郷保','#307183'],['mumu',7,'花月園子','#b8822c'],['mumu',8,'シベリア','#4c60ae'],['mumu',9,'穴守順一郎','#dd5375']]},
  {title:'さよなら人類', ver:'さくらこ＆ムームー', file:'sayonara-jinrui', subs:'sayonara-jinrui.srt', fill:'assets/ref/mumu/fare.json',
   theme:'twilight', art:'fare', lead:0, centers:[1,0], noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'宇宙人ムームー', series:'宇宙人ムームー', kicker:'ED 1',
   cast:[['mumu',0,'ムームー','#4c60ae'],['mumu',1,'梅屋敷桜子','#dd5375'],['mumu',2,'デシマル','#307183'],['mumu',3,'鶴見アキヒロ','#b8822c'],['mumu',4,'鮫洲美輪','#4c60ae'],['mumu',5,'天空橋わたる','#dd5375'],['mumu',6,'六郷保','#307183'],['mumu',7,'花月園子','#b8822c'],['mumu',8,'シベリア','#4c60ae'],['mumu',9,'穴守順一郎','#dd5375']]},
  {title:'すばらしい日々', ver:'さくらこ＆ムームー', file:'subarashii-hibi', subs:'subarashii-hibi.srt', fill:'assets/ref/mumu/wonderful.json',
   theme:'sunrise', art:'wonderful', lead:1, centers:[1,0], noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'宇宙人ムームー', series:'宇宙人ムームー', kicker:'ED 2',
   cast:[['mumu',0,'ムームー','#4c60ae'],['mumu',1,'梅屋敷桜子','#dd5375'],['mumu',2,'デシマル','#307183'],['mumu',3,'鶴見アキヒロ','#b8822c'],['mumu',4,'鮫洲美輪','#4c60ae'],['mumu',5,'天空橋わたる','#dd5375'],['mumu',6,'六郷保','#307183'],['mumu',7,'花月園子','#b8822c'],['mumu',8,'シベリア','#4c60ae'],['mumu',9,'穴守順一郎','#dd5375']]},
  {title:'ファイオー・ファイト！', ver:'SMILE PRINCESS', file:'fai-o-fight', subs:'fai-o-fight.srt', fill:'assets/ref/puraore/hockey.json',
   theme:'days', art:'track130', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'プラオレ！～PRIDE OF ORANGE～', series:'プラオレ！～PRIDE OF ORANGE～', kicker:'OP',
   cast:[['puraore',0,'水沢愛佳','#4c60ae'],['puraore',1,'水沢彩佳','#dd5375'],['puraore',2,'清瀬優','#307183'],['puraore',3,'鷺沼梨子','#b8822c'],['puraore',4,'高木尚実','#4c60ae'],['puraore',5,'柳田薫子','#dd5375'],['puraore',6,'小野真美','#307183']]},
  {title:'グロウアップ', ver:'織夢りちぇ', file:'grow-up', subs:'grow-up.srt', fill:'assets/ref/kaidan/riche.json',
   theme:'pit', art:'track131', lead:5, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'学校の怪談', series:'学校の怪談', kicker:'OP · COVER',
   cast:[['kaidan',0,'宮ノ下さつき','#4c60ae'],['kaidan',1,'恋ヶ窪桃子','#dd5375'],['kaidan',2,'青山ハジメ','#307183'],['kaidan',3,'柿ノ木レオ','#b8822c'],['kaidan',4,'宮ノ下敬一郎','#4c60ae'],['kaidan',5,'織夢りちぇ','#dd5375']]},
  {title:'Sexy Sexy', ver:'CASCADE', file:'sexy-sexy', subs:'sexy-sexy.srt', fill:'assets/ref/kaidan/ghost.json',
   theme:'twilight', art:'track132', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'学校の怪談', series:'学校の怪談', kicker:'ED',
   cast:[['kaidan',0,'宮ノ下さつき','#4c60ae'],['kaidan',1,'恋ヶ窪桃子','#dd5375'],['kaidan',2,'青山ハジメ','#307183'],['kaidan',3,'柿ノ木レオ','#b8822c'],['kaidan',4,'宮ノ下敬一郎','#4c60ae']]},
  {title:'バリバリ最強No.1', ver:'FEEL SO BAD', file:'bari-bari-no1', subs:'bari-bari-no1.srt', fill:'assets/ref/nube/bari-bari-no1.json',
   theme:'sunrise', art:'track133', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'地獄先生ぬ〜べ〜', series:'地獄先生ぬ〜べ〜', kicker:'1996 · OP',
   cast:[['nube',0,'鵺野鳴介','#4c60ae'],['nube',1,'立野広','#dd5375'],['nube',2,'稲葉郷子','#307183'],['nube',3,'細川美樹','#b8822c'],['nube',4,'木村克也','#4c60ae'],['nube',5,'栗田まこと','#dd5375'],['nube',6,'高橋律子','#307183'],['nube',7,'ゆきめ','#b8822c'],['nube',8,'玉藻京介','#4c60ae'],['nube',9,'山口晶','#dd5375'],['nube',10,'白戸秀一','#307183'],['nube',11,'中島法子','#b8822c'],['nube',12,'菊池静','#4c60ae'],['nube',13,'金田勝','#dd5375'],['nube',14,'木村愛美','#307183']]},
  {title:'ミエナイチカラ ～INVISIBLE ONE～', ver:'B\'z（High Pitch）', file:'mienai-chikara', subs:'mienai-chikara.srt', fill:'assets/ref/nube/mienai-chikara.json',
   theme:'voice', art:'track134', lead:7, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'地獄先生ぬ〜べ〜', series:'地獄先生ぬ〜べ〜', kicker:'1996 · ED 1',
   cast:[['nube',0,'鵺野鳴介','#4c60ae'],['nube',1,'立野広','#dd5375'],['nube',2,'稲葉郷子','#307183'],['nube',3,'細川美樹','#b8822c'],['nube',4,'木村克也','#4c60ae'],['nube',5,'栗田まこと','#dd5375'],['nube',6,'高橋律子','#307183'],['nube',7,'ゆきめ','#b8822c'],['nube',8,'玉藻京介','#4c60ae'],['nube',9,'山口晶','#dd5375'],['nube',10,'白戸秀一','#307183'],['nube',11,'中島法子','#b8822c'],['nube',12,'菊池静','#4c60ae'],['nube',13,'金田勝','#dd5375'],['nube',14,'木村愛美','#307183']]},
  {title:'SPIRIT', ver:'PAMELAH', file:'spirit', subs:'spirit.srt', fill:'assets/ref/nube/spirit.json',
   theme:'summer', art:'track135', lead:3, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'地獄先生ぬ〜べ〜', series:'地獄先生ぬ〜べ〜', kicker:'1996 · ED 2',
   cast:[['nube',0,'鵺野鳴介','#4c60ae'],['nube',1,'立野広','#dd5375'],['nube',2,'稲葉郷子','#307183'],['nube',3,'細川美樹','#b8822c'],['nube',4,'木村克也','#4c60ae'],['nube',5,'栗田まこと','#dd5375'],['nube',6,'高橋律子','#307183'],['nube',7,'ゆきめ','#b8822c'],['nube',8,'玉藻京介','#4c60ae'],['nube',9,'山口晶','#dd5375'],['nube',10,'白戸秀一','#307183'],['nube',11,'中島法子','#b8822c'],['nube',12,'菊池静','#4c60ae'],['nube',13,'金田勝','#dd5375'],['nube',14,'木村愛美','#307183']]},
  {title:'P0WER-悪霊退散-', ver:'-真天地開闢集団-ジグザグ', file:'power-akuryo', subs:'power-akuryo.srt', fill:'assets/ref/nube/power-akuryo.json',
   theme:'twilight', art:'track136', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'地獄先生ぬ〜べ〜', series:'地獄先生ぬ〜べ〜', kicker:'2025 · OP',
   cast:[['nube',0,'鵺野鳴介','#4c60ae'],['nube',1,'立野広','#dd5375'],['nube',2,'稲葉郷子','#307183'],['nube',3,'細川美樹','#b8822c'],['nube',4,'木村克也','#4c60ae'],['nube',5,'栗田まこと','#dd5375'],['nube',6,'高橋律子','#307183'],['nube',7,'ゆきめ','#b8822c'],['nube',8,'玉藻京介','#4c60ae'],['nube',9,'山口晶','#dd5375'],['nube',10,'白戸秀一','#307183'],['nube',11,'中島法子','#b8822c'],['nube',12,'菊池静','#4c60ae'],['nube',13,'金田勝','#dd5375'],['nube',14,'木村愛美','#307183']]},
  {title:'ひまわり', ver:'Chilli Beans.', file:'himawari', subs:'himawari.srt', fill:'assets/ref/nube/himawari.json',
   theme:'days', art:'track137', lead:2, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'地獄先生ぬ〜べ〜', series:'地獄先生ぬ〜べ〜', kicker:'2025 · ED',
   cast:[['nube',0,'鵺野鳴介','#4c60ae'],['nube',1,'立野広','#dd5375'],['nube',2,'稲葉郷子','#307183'],['nube',3,'細川美樹','#b8822c'],['nube',4,'木村克也','#4c60ae'],['nube',5,'栗田まこと','#dd5375'],['nube',6,'高橋律子','#307183'],['nube',7,'ゆきめ','#b8822c'],['nube',8,'玉藻京介','#4c60ae'],['nube',9,'山口晶','#dd5375'],['nube',10,'白戸秀一','#307183'],['nube',11,'中島法子','#b8822c'],['nube',12,'菊池静','#4c60ae'],['nube',13,'金田勝','#dd5375'],['nube',14,'木村愛美','#307183']]},
  {title:'65535', ver:'中川翔子', file:'65535', subs:'65535.srt', fill:'assets/ref/bit/65535.json',
   theme:'pit', art:'track138', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'16bitセンセーション ANOTHER LAYER', series:'16bitセンセーション ANOTHER LAYER', kicker:'OP',
   cast:[['bit',0,'秋里コノハ','#4c60ae'],['bit',1,'六田守','#dd5375'],['bit',2,'上原メイ子','#307183'],['bit',3,'下田かおり','#b8822c'],['bit',4,'六田勝','#4c60ae'],['bit',5,'五味川清','#dd5375'],['bit',6,'山田冬夜','#307183']]},
  {title:'リンク～past and future～', ver:'秋里コノハ（CV.古賀葵）', file:'link-past-and-future', subs:'link-past-and-future.srt', fill:'assets/ref/bit/link-past-and-future.json',
   theme:'voice', art:'track139', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'16bitセンセーション ANOTHER LAYER', series:'16bitセンセーション ANOTHER LAYER', kicker:'ED',
   cast:[['bit',0,'秋里コノハ','#4c60ae'],['bit',1,'六田守','#dd5375'],['bit',2,'上原メイ子','#307183'],['bit',3,'下田かおり','#b8822c'],['bit',4,'六田勝','#4c60ae'],['bit',5,'五味川清','#dd5375'],['bit',6,'山田冬夜','#307183']]},
  {title:'コイノシルシ', ver:'神のみぞ知り隊', file:'koi-no-shirushi', subs:'koi-no-shirushi.srt', fill:'assets/ref/kami/koi-no-shirushi.json',
   theme:'days', art:'track140', lead:1, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'神のみぞ知るセカイ', series:'神のみぞ知るセカイ', kicker:'1期 ED',
   cast:[['kami',0,'桂木桂馬','#4c60ae'],['kami',1,'エルシィ','#dd5375'],['kami',2,'ハクア','#307183'],['kami',3,'鮎川天理','#b8822c'],['kami',4,'中川かのん','#4c60ae'],['kami',5,'高原歩美','#dd5375'],['kami',6,'青山美生','#307183'],['kami',7,'汐宮栞','#b8822c'],['kami',8,'小阪ちひろ','#4c60ae'],['kami',9,'春日楠','#dd5375'],['kami',10,'長瀬純','#307183'],['kami',11,'飛鳥空','#b8822c'],['kami',12,'九条月夜','#4c60ae'],['kami',13,'五位堂結','#dd5375'],['kami',14,'リューネ','#307183'],['kami',15,'ノーラ','#b8822c']]},
  {title:'たった一度の奇跡', ver:'飛鳥空（CV.櫻井智）', file:'tatta-ichido-no-kiseki', subs:'tatta-ichido-no-kiseki.srt', fill:'assets/ref/kami/tatta-ichido-no-kiseki.json',
   theme:'voice', art:'track141', lead:11, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'神のみぞ知るセカイ', series:'神のみぞ知るセカイ', kicker:'キャラクターソング',
   cast:[['kami',0,'桂木桂馬','#4c60ae'],['kami',1,'エルシィ','#dd5375'],['kami',2,'ハクア','#307183'],['kami',3,'鮎川天理','#b8822c'],['kami',4,'中川かのん','#4c60ae'],['kami',5,'高原歩美','#dd5375'],['kami',6,'青山美生','#307183'],['kami',7,'汐宮栞','#b8822c'],['kami',8,'小阪ちひろ','#4c60ae'],['kami',9,'春日楠','#dd5375'],['kami',10,'長瀬純','#307183'],['kami',11,'飛鳥空','#b8822c'],['kami',12,'九条月夜','#4c60ae'],['kami',13,'五位堂結','#dd5375'],['kami',14,'リューネ','#307183'],['kami',15,'ノーラ','#b8822c']]},
  {title:'ハッピークレセント', ver:'中川かのん（CV.東山奈央）', file:'happy-crescent', subs:'happy-crescent.srt', fill:'assets/ref/kami/happy-crescent.json',
   theme:'summer', art:'track142', lead:4, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'神のみぞ知るセカイ', series:'神のみぞ知るセカイ', kicker:'キャラクターソング',
   cast:[['kami',0,'桂木桂馬','#4c60ae'],['kami',1,'エルシィ','#dd5375'],['kami',2,'ハクア','#307183'],['kami',3,'鮎川天理','#b8822c'],['kami',4,'中川かのん','#4c60ae'],['kami',5,'高原歩美','#dd5375'],['kami',6,'青山美生','#307183'],['kami',7,'汐宮栞','#b8822c'],['kami',8,'小阪ちひろ','#4c60ae'],['kami',9,'春日楠','#dd5375'],['kami',10,'長瀬純','#307183'],['kami',11,'飛鳥空','#b8822c'],['kami',12,'九条月夜','#4c60ae'],['kami',13,'五位堂結','#dd5375'],['kami',14,'リューネ','#307183'],['kami',15,'ノーラ','#b8822c']]},
  {title:'初めて恋をした記憶', ver:'2B PENCILS＆中川かのん', file:'hajimete-koi', subs:'hajimete-koi.srt', fill:'assets/ref/pencils/hajimete-koi.json',
   theme:'twilight', art:'track143', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'神のみぞ知るセカイ', series:'神のみぞ知るセカイ', kicker:'女神篇 ED',
   cast:[['pencils',0,'小阪ちひろ','#4c60ae'],['pencils',1,'高原歩美','#dd5375'],['pencils',2,'寺田京','#307183'],['pencils',3,'エルシィ','#b8822c'],['pencils',4,'五位堂結','#4c60ae']]},
  {title:'すいみん不足', ver:'小阪ちひろ（CV.阿澄佳奈）', file:'suimin', subs:'suimin.srt', fill:'assets/ref/kami/suimin.json',
   theme:'pit', art:'track144', lead:8, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'神のみぞ知るセカイ', series:'神のみぞ知るセカイ', kicker:'COVER',
   cast:[['kami',0,'桂木桂馬','#4c60ae'],['kami',1,'エルシィ','#dd5375'],['kami',2,'ハクア','#307183'],['kami',3,'鮎川天理','#b8822c'],['kami',4,'中川かのん','#4c60ae'],['kami',5,'高原歩美','#dd5375'],['kami',6,'青山美生','#307183'],['kami',7,'汐宮栞','#b8822c'],['kami',8,'小阪ちひろ','#4c60ae'],['kami',9,'春日楠','#dd5375'],['kami',10,'長瀬純','#307183'],['kami',11,'飛鳥空','#b8822c'],['kami',12,'九条月夜','#4c60ae'],['kami',13,'五位堂結','#dd5375'],['kami',14,'リューネ','#307183'],['kami',15,'ノーラ','#b8822c']]},
  {title:'キズナノユクエ', ver:'ユピテルの姉妹', file:'kizuna', subs:'kizuna.srt', fill:'assets/ref/kami/kizuna.json',
   theme:'wind', art:'track145', lead:3, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'神のみぞ知るセカイ', series:'神のみぞ知るセカイ', kicker:'女神篇 ED',
   cast:[['kami',0,'桂木桂馬','#4c60ae'],['kami',1,'エルシィ','#dd5375'],['kami',2,'ハクア','#307183'],['kami',3,'鮎川天理','#b8822c'],['kami',4,'中川かのん','#4c60ae'],['kami',5,'高原歩美','#dd5375'],['kami',6,'青山美生','#307183'],['kami',7,'汐宮栞','#b8822c'],['kami',8,'小阪ちひろ','#4c60ae'],['kami',9,'春日楠','#dd5375'],['kami',10,'長瀬純','#307183'],['kami',11,'飛鳥空','#b8822c'],['kami',12,'九条月夜','#4c60ae'],['kami',13,'五位堂結','#dd5375'],['kami',14,'リューネ','#307183'],['kami',15,'ノーラ','#b8822c']]},
  {title:'アイノヨカン', ver:'神のみぞ知り隊', file:'ai-no-yokan', subs:'ai-no-yokan.srt', fill:'assets/ref/kami/ai-no-yokan.json',
   theme:'sunrise', art:'track146', lead:2, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'神のみぞ知るセカイ', series:'神のみぞ知るセカイ', kicker:'2期 ED',
   cast:[['kami',0,'桂木桂馬','#4c60ae'],['kami',1,'エルシィ','#dd5375'],['kami',2,'ハクア','#307183'],['kami',3,'鮎川天理','#b8822c'],['kami',4,'中川かのん','#4c60ae'],['kami',5,'高原歩美','#dd5375'],['kami',6,'青山美生','#307183'],['kami',7,'汐宮栞','#b8822c'],['kami',8,'小阪ちひろ','#4c60ae'],['kami',9,'春日楠','#dd5375'],['kami',10,'長瀬純','#307183'],['kami',11,'飛鳥空','#b8822c'],['kami',12,'九条月夜','#4c60ae'],['kami',13,'五位堂結','#dd5375'],['kami',14,'リューネ','#307183'],['kami',15,'ノーラ','#b8822c']]},
  {title:'かのん100%', ver:'中川かのん（CV.東山奈央）', file:'kanon100', subs:'kanon100.srt', fill:'assets/ref/kami/kanon100.json',
   theme:'summer', art:'track147', lead:4, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'神のみぞ知るセカイ', series:'神のみぞ知るセカイ', kicker:'OVA OP',
   cast:[['kami',0,'桂木桂馬','#4c60ae'],['kami',1,'エルシィ','#dd5375'],['kami',2,'ハクア','#307183'],['kami',3,'鮎川天理','#b8822c'],['kami',4,'中川かのん','#4c60ae'],['kami',5,'高原歩美','#dd5375'],['kami',6,'青山美生','#307183'],['kami',7,'汐宮栞','#b8822c'],['kami',8,'小阪ちひろ','#4c60ae'],['kami',9,'春日楠','#dd5375'],['kami',10,'長瀬純','#307183'],['kami',11,'飛鳥空','#b8822c'],['kami',12,'九条月夜','#4c60ae'],['kami',13,'五位堂結','#dd5375'],['kami',14,'リューネ','#307183'],['kami',15,'ノーラ','#b8822c']]},
  {title:'夏色サプライズ', ver:'中川かのん（CV.東山奈央）', file:'natsu-surprise', subs:'natsu-surprise.srt', fill:'assets/ref/kami/natsu-surprise.json',
   theme:'summer', art:'track148', lead:4, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'神のみぞ知るセカイ', series:'神のみぞ知るセカイ', kicker:'OVA OP',
   cast:[['kami',0,'桂木桂馬','#4c60ae'],['kami',1,'エルシィ','#dd5375'],['kami',2,'ハクア','#307183'],['kami',3,'鮎川天理','#b8822c'],['kami',4,'中川かのん','#4c60ae'],['kami',5,'高原歩美','#dd5375'],['kami',6,'青山美生','#307183'],['kami',7,'汐宮栞','#b8822c'],['kami',8,'小阪ちひろ','#4c60ae'],['kami',9,'春日楠','#dd5375'],['kami',10,'長瀬純','#307183'],['kami',11,'飛鳥空','#b8822c'],['kami',12,'九条月夜','#4c60ae'],['kami',13,'五位堂結','#dd5375'],['kami',14,'リューネ','#307183'],['kami',15,'ノーラ','#b8822c']]},
  {title:'Oh! My☆God!!', ver:'エルシィ（CV.伊藤かな恵）', file:'oh-my-god', subs:'oh-my-god.srt', fill:'assets/ref/kami/oh-my-god.json',
   theme:'days', art:'track149', lead:1, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'神のみぞ知るセカイ', series:'神のみぞ知るセカイ', kicker:'キャラクターソング',
   cast:[['kami',0,'桂木桂馬','#4c60ae'],['kami',1,'エルシィ','#dd5375'],['kami',2,'ハクア','#307183'],['kami',3,'鮎川天理','#b8822c'],['kami',4,'中川かのん','#4c60ae'],['kami',5,'高原歩美','#dd5375'],['kami',6,'青山美生','#307183'],['kami',7,'汐宮栞','#b8822c'],['kami',8,'小阪ちひろ','#4c60ae'],['kami',9,'春日楠','#dd5375'],['kami',10,'長瀬純','#307183'],['kami',11,'飛鳥空','#b8822c'],['kami',12,'九条月夜','#4c60ae'],['kami',13,'五位堂結','#dd5375'],['kami',14,'リューネ','#307183'],['kami',15,'ノーラ','#b8822c']]},
  {title:'ALL 4 YOU', ver:'中川かのん（CV.東山奈央）', file:'all-4-you', subs:'all-4-you.srt', fill:'assets/ref/kami/all-4-you.json',
   theme:'summer', art:'track150', lead:4, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'神のみぞ知るセカイ', series:'神のみぞ知るセカイ', kicker:'キャラクターソング',
   cast:[['kami',0,'桂木桂馬','#4c60ae'],['kami',1,'エルシィ','#dd5375'],['kami',2,'ハクア','#307183'],['kami',3,'鮎川天理','#b8822c'],['kami',4,'中川かのん','#4c60ae'],['kami',5,'高原歩美','#dd5375'],['kami',6,'青山美生','#307183'],['kami',7,'汐宮栞','#b8822c'],['kami',8,'小阪ちひろ','#4c60ae'],['kami',9,'春日楠','#dd5375'],['kami',10,'長瀬純','#307183'],['kami',11,'飛鳥空','#b8822c'],['kami',12,'九条月夜','#4c60ae'],['kami',13,'五位堂結','#dd5375'],['kami',14,'リューネ','#307183'],['kami',15,'ノーラ','#b8822c']]},
  {title:'LOVE KANON', ver:'中川かのん（CV.東山奈央）', file:'love-kanon', subs:'love-kanon.srt', fill:'assets/ref/kami/love-kanon.json',
   theme:'sunrise', art:'track151', lead:4, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'神のみぞ知るセカイ', series:'神のみぞ知るセカイ', kicker:'キャラクターソング',
   cast:[['kami',0,'桂木桂馬','#4c60ae'],['kami',1,'エルシィ','#dd5375'],['kami',2,'ハクア','#307183'],['kami',3,'鮎川天理','#b8822c'],['kami',4,'中川かのん','#4c60ae'],['kami',5,'高原歩美','#dd5375'],['kami',6,'青山美生','#307183'],['kami',7,'汐宮栞','#b8822c'],['kami',8,'小阪ちひろ','#4c60ae'],['kami',9,'春日楠','#dd5375'],['kami',10,'長瀬純','#307183'],['kami',11,'飛鳥空','#b8822c'],['kami',12,'九条月夜','#4c60ae'],['kami',13,'五位堂結','#dd5375'],['kami',14,'リューネ','#307183'],['kami',15,'ノーラ','#b8822c']]},
  {title:'Dangerholic', ver:'Snow Man', file:'dangerholic', subs:'dangerholic.srt', fill:'assets/ref/trillion/dangerholic.json',
   theme:'twilight', art:'track152', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'トリリオンゲーム', series:'トリリオンゲーム', kicker:'ドラマ主題歌',
   cast:[['trillion',0,'天王寺陽','#4c60ae'],['trillion',1,'平学','#dd5375'],['trillion',2,'黒龍キリカ','#307183'],['trillion',3,'祁答院一輝','#b8822c'],['trillion',4,'高橋凜々','#4c60ae'],['trillion',5,'黒龍一真','#dd5375'],['trillion',6,'長瀬','#307183'],['trillion',7,'水樹','#b8822c'],['trillion',8,'桜','#4c60ae'],['trillion',9,'二葉','#dd5375'],['trillion',10,'斜森','#307183'],['trillion',11,'巨椋','#b8822c'],['trillion',12,'蛇島透','#4c60ae'],['trillion',13,'皇','#dd5375'],['trillion',14,'白虎あかり','#307183'],['trillion',15,'功刀','#b8822c']]},
  {title:'Beat the odds', ver:'&TEAM', file:'beat-the-odds', subs:'beat-the-odds.srt', fill:'assets/ref/trillion/beat-the-odds.json',
   theme:'pit', art:'track153', lead:1, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'トリリオンゲーム', series:'トリリオンゲーム', kicker:'OP 1',
   cast:[['trillion',0,'天王寺陽','#4c60ae'],['trillion',1,'平学','#dd5375'],['trillion',2,'黒龍キリカ','#307183'],['trillion',3,'祁答院一輝','#b8822c'],['trillion',4,'高橋凜々','#4c60ae'],['trillion',5,'黒龍一真','#dd5375'],['trillion',6,'長瀬','#307183'],['trillion',7,'水樹','#b8822c'],['trillion',8,'桜','#4c60ae'],['trillion',9,'二葉','#dd5375'],['trillion',10,'斜森','#307183'],['trillion',11,'巨椋','#b8822c'],['trillion',12,'蛇島透','#4c60ae'],['trillion',13,'皇','#dd5375'],['trillion',14,'白虎あかり','#307183'],['trillion',15,'功刀','#b8822c']]},
  {title:'over the top', ver:'宮本浩次', file:'over-the-top', subs:'over-the-top.srt', fill:'assets/ref/trillion/over-the-top.json',
   theme:'sunrise', art:'track154', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'トリリオンゲーム', series:'トリリオンゲーム', kicker:'OP 2',
   cast:[['trillion',0,'天王寺陽','#4c60ae'],['trillion',1,'平学','#dd5375'],['trillion',2,'黒龍キリカ','#307183'],['trillion',3,'祁答院一輝','#b8822c'],['trillion',4,'高橋凜々','#4c60ae'],['trillion',5,'黒龍一真','#dd5375'],['trillion',6,'長瀬','#307183'],['trillion',7,'水樹','#b8822c'],['trillion',8,'桜','#4c60ae'],['trillion',9,'二葉','#dd5375'],['trillion',10,'斜森','#307183'],['trillion',11,'巨椋','#b8822c'],['trillion',12,'蛇島透','#4c60ae'],['trillion',13,'皇','#dd5375'],['trillion',14,'白虎あかり','#307183'],['trillion',15,'功刀','#b8822c']]},
  {title:'アンビリーバブル', ver:'Klang Ruler', file:'unbelievable', subs:'unbelievable.srt', fill:'assets/ref/trillion/unbelievable.json',
   theme:'days', art:'track155', lead:2, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'トリリオンゲーム', series:'トリリオンゲーム', kicker:'ED 1',
   cast:[['trillion',0,'天王寺陽','#4c60ae'],['trillion',1,'平学','#dd5375'],['trillion',2,'黒龍キリカ','#307183'],['trillion',3,'祁答院一輝','#b8822c'],['trillion',4,'高橋凜々','#4c60ae'],['trillion',5,'黒龍一真','#dd5375'],['trillion',6,'長瀬','#307183'],['trillion',7,'水樹','#b8822c'],['trillion',8,'桜','#4c60ae'],['trillion',9,'二葉','#dd5375'],['trillion',10,'斜森','#307183'],['trillion',11,'巨椋','#b8822c'],['trillion',12,'蛇島透','#4c60ae'],['trillion',13,'皇','#dd5375'],['trillion',14,'白虎あかり','#307183'],['trillion',15,'功刀','#b8822c']]},
  {title:'EGOIST', ver:'imase', file:'egoist', subs:'egoist.srt', fill:'assets/ref/trillion/egoist.json',
   theme:'voice', art:'track156', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'トリリオンゲーム', series:'トリリオンゲーム', kicker:'ED 2',
   cast:[['trillion',0,'天王寺陽','#4c60ae'],['trillion',1,'平学','#dd5375'],['trillion',2,'黒龍キリカ','#307183'],['trillion',3,'祁答院一輝','#b8822c'],['trillion',4,'高橋凜々','#4c60ae'],['trillion',5,'黒龍一真','#dd5375'],['trillion',6,'長瀬','#307183'],['trillion',7,'水樹','#b8822c'],['trillion',8,'桜','#4c60ae'],['trillion',9,'二葉','#dd5375'],['trillion',10,'斜森','#307183'],['trillion',11,'巨椋','#b8822c'],['trillion',12,'蛇島透','#4c60ae'],['trillion',13,'皇','#dd5375'],['trillion',14,'白虎あかり','#307183'],['trillion',15,'功刀','#b8822c']]},
  {title:'あぶく', ver:'ヨルシカ', file:'abuku', subs:'abuku.srt', fill:'assets/ref/liar/abuku.json',
   theme:'twilight', art:'track157', lead:1, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'LIAR GAME', series:'LIAR GAME', kicker:'OP',
   cast:[['liar',0,'カンザキナオ','#4c60ae'],['liar',1,'アキヤマシンイチ','#dd5375'],['liar',2,'フクナガユウジ','#307183'],['liar',3,'ヨコヤノリヒコ','#b8822c'],['liar',4,'フジサワカズオ','#4c60ae'],['liar',5,'エダテルユキ','#dd5375'],['liar',6,'キクザワタカヒロ','#307183'],['liar',7,'キタムラヒロト','#b8822c'],['liar',8,'サトウテツゾウ','#4c60ae'],['liar',9,'タムラマキコ','#dd5375'],['liar',10,'ダンノダイスケ','#307183'],['liar',11,'ツノダコウスケ','#b8822c'],['liar',12,'ニシハラレイナ','#4c60ae'],['liar',13,'フジタシンゴ','#dd5375'],['liar',14,'ホソエジュン','#307183'],['liar',15,'マキハラユキ','#b8822c'],['liar',16,'マツバラフミオ','#4c60ae'],['liar',17,'ミウラタカヨシ','#dd5375'],['liar',18,'ミヤハラヒトミ','#307183'],['liar',19,'アカギコウタ','#b8822c'],['liar',20,'イケゾエケンジ','#4c60ae'],['liar',21,'シバヤマユウスケ','#dd5375'],['liar',22,'タジマカケル','#307183'],['liar',23,'ツムラアキラ','#b8822c'],['liar',24,'ハセガワヒロシ','#4c60ae'],['liar',25,'ムラタマコト','#dd5375'],['liar',26,'ワダタツジ','#307183'],['liar',27,'キクチショウ','#b8822c'],['liar',28,'コサカタダコ','#4c60ae'],['liar',29,'ニシダユウイチ','#dd5375'],['liar',30,'レロニラ','#307183'],['liar',31,'ネアルコ','#b8822c'],['liar',32,'ソラリオ','#4c60ae'],['liar',33,'谷村光男','#dd5375']]},
  {title:'Merry Go Round', ver:'NOA', file:'merry-go-round', subs:'merry-go-round.srt', fill:'assets/ref/hotel/merry-go-round.json',
   theme:'voice', art:'track158', lead:0, centers:[0,1], noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'ホテル・インヒューマンズ', series:'ホテル・インヒューマンズ', kicker:'ED',
   cast:[['hotel',0,'星生朗','#4c60ae'],['hotel',1,'灰咲沙羅','#dd5375'],['hotel',2,'桐原シバ','#307183'],['hotel',3,'ドクター','#b8822c'],['hotel',4,'ロイ・マードック','#4c60ae'],['hotel',5,'泉子','#dd5375'],['hotel',6,'シャオ','#307183'],['hotel',7,'加瀬俊哉','#b8822c'],['hotel',8,'ニナ','#4c60ae'],['hotel',9,'長谷川伊織','#dd5375'],['hotel',10,'リンゴ・アデール','#307183'],['hotel',11,'門脇善典','#b8822c'],['hotel',12,'鈴村篤彦','#4c60ae'],['hotel',13,'ダニカ','#dd5375'],['hotel',14,'チェタナ','#307183'],['hotel',15,'与田昴','#b8822c'],['hotel',16,'ヒューズ','#4c60ae'],['hotel',17,'岸','#dd5375'],['hotel',18,'関谷','#307183'],['hotel',19,'浅見','#b8822c'],['hotel',20,'松来光留','#4c60ae'],['hotel',21,'松来満留','#dd5375'],['hotel',22,'空島実歌','#307183']]},
  {title:'黄昏ラビリンス', ver:'不破湊', file:'tasogare-labyrinth', subs:'tasogare-labyrinth.srt', fill:'assets/ref/taso/tasogare-labyrinth.json',
   theme:'pit', art:'track159', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'誰ソ彼ホテル', series:'誰ソ彼ホテル', kicker:'蕾 · 主題歌',
   cast:[['taso',0,'塚原音子','#4c60ae'],['taso',1,'阿鳥遥斗','#dd5375'],['taso',2,'大外聖生','#307183'],['taso',3,'支配人','#b8822c'],['taso',4,'ルリ','#4c60ae'],['taso',5,'瑪瑙','#dd5375'],['taso',6,'切子','#307183']]},
  {title:'たそかれ', ver:'吉澤嘉代子', file:'tasokare', subs:'tasokare.srt', fill:'assets/ref/taso/tasokare.json',
   theme:'twilight', art:'track160', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'誰ソ彼ホテル', series:'誰ソ彼ホテル', kicker:'OP',
   cast:[['taso',0,'塚原音子','#4c60ae'],['taso',1,'阿鳥遥斗','#dd5375'],['taso',2,'大外聖生','#307183'],['taso',3,'支配人','#b8822c'],['taso',4,'ルリ','#4c60ae'],['taso',5,'瑪瑙','#dd5375'],['taso',6,'切子','#307183']]},
  {title:'Twilight', ver:'りぶ', file:'twilight-rib', subs:'twilight-rib.srt', fill:'assets/ref/taso/twilight-rib.json',
   theme:'wind', art:'track161', lead:1, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'誰ソ彼ホテル', series:'誰ソ彼ホテル', kicker:'ED',
   cast:[['taso',0,'塚原音子','#4c60ae'],['taso',1,'阿鳥遥斗','#dd5375'],['taso',2,'大外聖生','#307183'],['taso',3,'支配人','#b8822c'],['taso',4,'ルリ','#4c60ae'],['taso',5,'瑪瑙','#dd5375'],['taso',6,'切子','#307183']]},
  {title:'誰ソ彼パピヨン回廊', ver:'ALI PROJECT', file:'papillon', subs:'papillon.srt', fill:'assets/ref/taso/papillon.json',
   theme:'twilight', art:'track162', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, tv:'誰ソ彼ホテル', series:'誰ソ彼ホテル', kicker:'主題歌',
   cast:[['taso',0,'塚原音子','#4c60ae'],['taso',1,'阿鳥遥斗','#dd5375'],['taso',2,'大外聖生','#307183'],['taso',3,'支配人','#b8822c'],['taso',4,'ルリ','#4c60ae'],['taso',5,'瑪瑙','#dd5375'],['taso',6,'切子','#307183']]},
  {title:'未完成婚姻論', ver:'Dannie May', file:'mikansei-koninron', subs:'mikansei-koninron.srt', fill:'assets/ref/konin/mikansei-koninron.json',
   theme:'voice', art:'track163', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:'MERAKI', kicker:'未完成婚姻論', compactIntro:true,
   cast:[['konin',0,'司賀りこ','#b57915'],['konin',1,'轟はじめ','#7d6db1'],['konin',2,'渚トラウト','#24748b'],['konin',3,'ロボ子さん','#c74369'],['konin',4,'水宮枢','#297dba'],['konin',5,'白髪・サングラス','#92364c'],['konin',6,'赤髪・お団子','#c32d50']]},
  {title:"倍倍FIGHT!", ver:"ふぃことりすた", file:'baibai-fight', subs:'baibai-fight.srt', fill:'assets/ref/ficotorista/baibai-fight.json',
   theme:'summer', art:'track164', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"ふぃことりすた", kicker:"にじさんじ", compactIntro:true, originalArtist:"CANDY TUNE",
   category:{"kind":"artist","label":"ふぃことりすた"}, cast:[["ficotorista",0,"ソフィア・ヴァレンタイン","#4c60ae"],["ficotorista",1,"立伝都々","#dd5375"],["ficotorista",2,"梢桃音","#307183"],["ficotorista",3,"七瀬すず菜","#b8822c"],["ficotorista",4,"雲母たまこ","#775fa3"],["ficotorista",5,"司賀りこ","#c84456"]]},
  {title:"ダンスホール", ver:"おんりー", file:'dancehall-only', subs:'dancehall-only.srt', fill:'assets/ref/dozleDance/dancehall-only.json',
   theme:'twilight', art:'track165', lead:2, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"ドズル社", kicker:"COVER", compactIntro:true, originalArtist:"Mrs. GREEN APPLE",
   category:{"kind":"artist","label":"ドズル社"}, cast:[["dozleDance",0,"ドズル","#4c60ae"],["dozleDance",1,"ぼんじゅうる","#dd5375"],["dozleDance",2,"おんりー","#307183"],["dozleDance",3,"おらふくん","#b8822c"],["dozleDance",4,"おおはらMEN","#775fa3"]]},
  {title:"ミックスナッツ", ver:"おんりー", file:'mixed-nuts-only', subs:'mixed-nuts-only.srt', fill:'assets/ref/dozle/mixed-nuts-only.json',
   theme:'sunrise', art:'track166', lead:2, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"ドズル社", kicker:"COVER", originalArtist:"Official髭男dism",
   category:{"kind":"artist","label":"ドズル社"}, cast:[["dozle",0,"ドズル","#4c60ae"],["dozle",1,"ぼんじゅうる","#dd5375"],["dozle",2,"おんりー","#307183"],["dozle",3,"おらふくん","#b8822c"],["dozle",4,"おおはらMEN","#775fa3"]]},
  {title:"地球最後の告白を", ver:"仲町あられ", file:'chikyu-kokuhaku', subs:'chikyu-kokuhaku.srt', fill:'assets/ref/yumemita/chikyu-kokuhaku.json',
   theme:'twilight', art:'track167', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"夢限大みゅーたいぷ", kicker:"COVER", compactIntro:true, originalArtist:"kemu",
   category:{"kind":"artist","label":"夢限大みゅーたいぷ"}, cast:[["yumemita",0,"仲町あられ","#4c60ae"],["yumemita",1,"宮永ののか","#dd5375"],["yumemita",2,"峰月律","#307183"],["yumemita",3,"藤都子","#b8822c"],["yumemita",4,"千石ユノ","#775fa3"],["yumemita",5,"マネージャー","#c84456"],["yumemita",6,"ビオラ","#4c60ae"],["yumemita",7,"ベル","#dd5375"],["yumemita",8,"ポポ","#307183"]]},
  {title:"これはぼくたちの生存のあらすじ", ver:"夢限大みゅーたいぷ", file:'seizon', subs:'seizon.srt', fill:'assets/ref/yumemita/seizon.json',
   theme:'pit', art:'track168', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"夢限大みゅーたいぷ", kicker:"OP",
   category:{"kind":"artist","label":"夢限大みゅーたいぷ"}, cast:[["yumemita",0,"仲町あられ","#4c60ae"],["yumemita",1,"宮永ののか","#dd5375"],["yumemita",2,"峰月律","#307183"],["yumemita",3,"藤都子","#b8822c"],["yumemita",4,"千石ユノ","#775fa3"],["yumemita",5,"マネージャー","#c84456"],["yumemita",6,"ビオラ","#4c60ae"],["yumemita",7,"ベル","#dd5375"],["yumemita",8,"ポポ","#307183"]]},
  {title:"うちゅうのふしぎ", ver:"夢限大みゅーたいぷ", file:'uchu-fushigi', subs:'uchu-fushigi.srt', fill:'assets/ref/yumemita/uchu-fushigi.json',
   theme:'wind', art:'track169', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"夢限大みゅーたいぷ", kicker:"ED", compactIntro:true,
   category:{"kind":"artist","label":"夢限大みゅーたいぷ"}, cast:[["yumemita",0,"仲町あられ","#4c60ae"],["yumemita",1,"宮永ののか","#dd5375"],["yumemita",2,"峰月律","#307183"],["yumemita",3,"藤都子","#b8822c"],["yumemita",4,"千石ユノ","#775fa3"],["yumemita",5,"マネージャー","#c84456"],["yumemita",6,"ビオラ","#4c60ae"],["yumemita",7,"ベル","#dd5375"],["yumemita",8,"ポポ","#307183"]]},
  {title:"夢現妄想世界", ver:"夢限大みゅーたいぷ", file:'mugen-moso', subs:'mugen-moso.srt', fill:'assets/ref/yumemita/mugen-moso.json',
   theme:'sunrise', art:'track170', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"夢限大みゅーたいぷ", kicker:"夢限大みゅーたいぷ", compactIntro:true,
   category:{"kind":"artist","label":"夢限大みゅーたいぷ"}, cast:[["yumemita",0,"仲町あられ","#4c60ae"],["yumemita",1,"宮永ののか","#dd5375"],["yumemita",2,"峰月律","#307183"],["yumemita",3,"藤都子","#b8822c"],["yumemita",4,"千石ユノ","#775fa3"],["yumemita",5,"マネージャー","#c84456"],["yumemita",6,"ビオラ","#4c60ae"],["yumemita",7,"ベル","#dd5375"],["yumemita",8,"ポポ","#307183"]]},
  {title:"超惑星Xへの旅", ver:"夢限大みゅーたいぷ", file:'planet-x', subs:'planet-x.srt', fill:'assets/ref/yumemita/planet-x.json',
   theme:'twilight', art:'track171', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"夢限大みゅーたいぷ", kicker:"夢限大みゅーたいぷ", compactIntro:true,
   category:{"kind":"artist","label":"夢限大みゅーたいぷ"}, cast:[["yumemita",0,"仲町あられ","#4c60ae"],["yumemita",1,"宮永ののか","#dd5375"],["yumemita",2,"峰月律","#307183"],["yumemita",3,"藤都子","#b8822c"],["yumemita",4,"千石ユノ","#775fa3"],["yumemita",5,"マネージャー","#c84456"],["yumemita",6,"ビオラ","#4c60ae"],["yumemita",7,"ベル","#dd5375"],["yumemita",8,"ポポ","#307183"]]},
  {title:"オリオンをなぞる", ver:"夢限大みゅーたいぷ", file:'orion-yumemita', subs:'orion-yumemita.srt', fill:'assets/ref/yumemita/orion-yumemita.json',
   theme:'voice', art:'track172', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"夢限大みゅーたいぷ", kicker:"COVER", originalArtist:"UNISON SQUARE GARDEN",
   category:{"kind":"artist","label":"夢限大みゅーたいぷ"}, cast:[["yumemita",0,"仲町あられ","#4c60ae"],["yumemita",1,"宮永ののか","#dd5375"],["yumemita",2,"峰月律","#307183"],["yumemita",3,"藤都子","#b8822c"],["yumemita",4,"千石ユノ","#775fa3"],["yumemita",5,"マネージャー","#c84456"],["yumemita",6,"ビオラ","#4c60ae"],["yumemita",7,"ベル","#dd5375"],["yumemita",8,"ポポ","#307183"]]},
  {title:"シュガーソングとビターステップ", ver:"宇佐美リト・佐伯イッテツ・周央サンゴ・東堂コハク", file:'sugar-bitter', subs:'sugar-bitter.srt', fill:'assets/ref/sugar/sugar-bitter.json',
   theme:'pit', art:'track173', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"にじさんじ", kicker:"COVER", originalArtist:"UNISON SQUARE GARDEN",
   category:{"kind":"artist","label":"にじさんじ"}, cast:[["sugar",0,"宇佐美リト","#4c60ae"],["sugar",1,"佐伯イッテツ","#dd5375"],["sugar",2,"周央サンゴ","#307183"],["sugar",3,"東堂コハク","#b8822c"]]},
  {title:"カオスが極まる", ver:"UNISON SQUARE GARDEN", file:'chaos-kiwamaru', subs:'chaos-kiwamaru.srt', fill:'assets/ref/bluelock/chaos-kiwamaru.json',
   theme:'court', art:'track174', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"ブルーロック", kicker:"OP 1", tv:"ブルーロック",
   category:{"kind":"anime","label":"ブルーロック"}, cast:[["bluelock",0,"潔世一","#4c60ae"],["bluelock",1,"蜂楽廻","#dd5375"],["bluelock",2,"國神錬介","#307183"],["bluelock",3,"千切豹馬","#b8822c"],["bluelock",4,"久遠渉","#775fa3"],["bluelock",5,"雷市陣吾","#c84456"],["bluelock",6,"今村遊大","#4c60ae"],["bluelock",7,"我牙丸吟","#dd5375"],["bluelock",8,"成早朝日","#307183"],["bluelock",9,"伊右衛門送人","#b8822c"],["bluelock",10,"五十嵐栗夢","#775fa3"],["bluelock",11,"吉良涼介","#c84456"],["bluelock",12,"絵心甚八","#4c60ae"],["bluelock",13,"帝襟アンリ","#dd5375"],["bluelock",14,"馬狼照英","#307183"],["bluelock",15,"二子一揮","#b8822c"],["bluelock",16,"鰐間淳壱","#775fa3"],["bluelock",17,"鰐間計助","#c84456"],["bluelock",18,"凪誠士郎","#4c60ae"],["bluelock",19,"御影玲王","#dd5375"],["bluelock",20,"剣城斬鉄","#307183"],["bluelock",21,"糸師凛","#b8822c"],["bluelock",22,"蟻生十兵衛","#775fa3"],["bluelock",23,"時光青志","#c84456"],["bluelock",24,"糸師冴","#4c60ae"],["bluelock",25,"ミヒャエル・カイザー","#dd5375"]]},
  {title:"Judgement", ver:"ASH DA HERO", file:'judgement', subs:'judgement.srt', fill:'assets/ref/bluelock/judgement.json',
   theme:'twilight', art:'track175', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"ブルーロック", kicker:"OP 2", tv:"ブルーロック", compactIntro:true,
   category:{"kind":"anime","label":"ブルーロック"}, cast:[["bluelock",0,"潔世一","#4c60ae"],["bluelock",1,"蜂楽廻","#dd5375"],["bluelock",2,"國神錬介","#307183"],["bluelock",3,"千切豹馬","#b8822c"],["bluelock",4,"久遠渉","#775fa3"],["bluelock",5,"雷市陣吾","#c84456"],["bluelock",6,"今村遊大","#4c60ae"],["bluelock",7,"我牙丸吟","#dd5375"],["bluelock",8,"成早朝日","#307183"],["bluelock",9,"伊右衛門送人","#b8822c"],["bluelock",10,"五十嵐栗夢","#775fa3"],["bluelock",11,"吉良涼介","#c84456"],["bluelock",12,"絵心甚八","#4c60ae"],["bluelock",13,"帝襟アンリ","#dd5375"],["bluelock",14,"馬狼照英","#307183"],["bluelock",15,"二子一揮","#b8822c"],["bluelock",16,"鰐間淳壱","#775fa3"],["bluelock",17,"鰐間計助","#c84456"],["bluelock",18,"凪誠士郎","#4c60ae"],["bluelock",19,"御影玲王","#dd5375"],["bluelock",20,"剣城斬鉄","#307183"],["bluelock",21,"糸師凛","#b8822c"],["bluelock",22,"蟻生十兵衛","#775fa3"],["bluelock",23,"時光青志","#c84456"],["bluelock",24,"糸師冴","#4c60ae"],["bluelock",25,"ミヒャエル・カイザー","#dd5375"]]},
  {title:"スタートダッシュ!", ver:"WEST.", file:'start-dash', subs:'start-dash.srt', fill:'assets/ref/tsubasa/start-dash.json',
   theme:'wind', art:'track176', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"キャプテン翼", kicker:"2018 · OP 1", tv:"キャプテン翼",
   category:{"kind":"anime","label":"キャプテン翼"}, cast:[["tsubasa",0,"大空翼","#4c60ae"],["tsubasa",1,"日向小次郎","#dd5375"],["tsubasa",2,"石崎了","#307183"],["tsubasa",3,"井沢守","#b8822c"],["tsubasa",4,"来生哲兵","#775fa3"],["tsubasa",5,"滝一","#c84456"],["tsubasa",6,"高杉真吾","#4c60ae"],["tsubasa",7,"森崎有三","#dd5375"],["tsubasa",8,"新田瞬","#307183"],["tsubasa",9,"早田誠","#b8822c"],["tsubasa",10,"次藤洋","#775fa3"],["tsubasa",11,"佐野満","#c84456"],["tsubasa",12,"三杉淳","#4c60ae"],["tsubasa",13,"立花政夫・和夫","#dd5375"],["tsubasa",14,"松山光","#307183"],["tsubasa",15,"若島津健","#b8822c"],["tsubasa",16,"沢田タケシ","#775fa3"],["tsubasa",17,"片桐宗正","#c84456"],["tsubasa",18,"北詰誠","#4c60ae"],["tsubasa",19,"若林源三","#dd5375"],["tsubasa",20,"岬太郎","#307183"],["tsubasa",21,"ロベルト本郷","#b8822c"],["tsubasa",22,"中沢早苗","#775fa3"],["tsubasa",23,"赤の8番","#c84456"]]},
  {title:"傷だらけの愛", ver:"WEST.", file:'kizudarake', subs:'kizudarake.srt', fill:'assets/ref/tsubasa/kizudarake.json',
   theme:'sunrise', art:'track177', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"キャプテン翼", kicker:"2018 · OP 2", tv:"キャプテン翼",
   category:{"kind":"anime","label":"キャプテン翼"}, cast:[["tsubasa",0,"大空翼","#4c60ae"],["tsubasa",1,"日向小次郎","#dd5375"],["tsubasa",2,"石崎了","#307183"],["tsubasa",3,"井沢守","#b8822c"],["tsubasa",4,"来生哲兵","#775fa3"],["tsubasa",5,"滝一","#c84456"],["tsubasa",6,"高杉真吾","#4c60ae"],["tsubasa",7,"森崎有三","#dd5375"],["tsubasa",8,"新田瞬","#307183"],["tsubasa",9,"早田誠","#b8822c"],["tsubasa",10,"次藤洋","#775fa3"],["tsubasa",11,"佐野満","#c84456"],["tsubasa",12,"三杉淳","#4c60ae"],["tsubasa",13,"立花政夫・和夫","#dd5375"],["tsubasa",14,"松山光","#307183"],["tsubasa",15,"若島津健","#b8822c"],["tsubasa",16,"沢田タケシ","#775fa3"],["tsubasa",17,"片桐宗正","#c84456"],["tsubasa",18,"北詰誠","#4c60ae"],["tsubasa",19,"若林源三","#dd5375"],["tsubasa",20,"岬太郎","#307183"],["tsubasa",21,"ロベルト本郷","#b8822c"],["tsubasa",22,"中沢早苗","#775fa3"],["tsubasa",23,"赤の8番","#c84456"]]},
  {title:"燃えてヒーロー", ver:"はなまるレコード", file:'moete-hero', subs:'moete-hero.srt', fill:'assets/ref/tsubasa/moete-hero.json',
   theme:'summer', art:'track178', lead:23, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"キャプテン翼", kicker:"COVER", tv:"キャプテン翼", originalArtist:"沖田浩之",
   category:{"kind":"anime","label":"キャプテン翼"}, cast:[["tsubasa",0,"大空翼","#4c60ae"],["tsubasa",1,"日向小次郎","#dd5375"],["tsubasa",2,"石崎了","#307183"],["tsubasa",3,"井沢守","#b8822c"],["tsubasa",4,"来生哲兵","#775fa3"],["tsubasa",5,"滝一","#c84456"],["tsubasa",6,"高杉真吾","#4c60ae"],["tsubasa",7,"森崎有三","#dd5375"],["tsubasa",8,"新田瞬","#307183"],["tsubasa",9,"早田誠","#b8822c"],["tsubasa",10,"次藤洋","#775fa3"],["tsubasa",11,"佐野満","#c84456"],["tsubasa",12,"三杉淳","#4c60ae"],["tsubasa",13,"立花政夫・和夫","#dd5375"],["tsubasa",14,"松山光","#307183"],["tsubasa",15,"若島津健","#b8822c"],["tsubasa",16,"沢田タケシ","#775fa3"],["tsubasa",17,"片桐宗正","#c84456"],["tsubasa",18,"北詰誠","#4c60ae"],["tsubasa",19,"若林源三","#dd5375"],["tsubasa",20,"岬太郎","#307183"],["tsubasa",21,"ロベルト本郷","#b8822c"],["tsubasa",22,"中沢早苗","#775fa3"],["tsubasa",23,"赤の8番","#c84456"]]},
  {title:"AS ONE", ver:"WEST.", file:'as-one', subs:'as-one.srt', fill:'assets/ref/tsubasa/as-one.json',
   theme:'court', art:'track179', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"キャプテン翼", kicker:"ジュニアユース編 OP", tv:"キャプテン翼", compactIntro:true,
   category:{"kind":"anime","label":"キャプテン翼"}, cast:[["tsubasa",0,"大空翼","#4c60ae"],["tsubasa",1,"日向小次郎","#dd5375"],["tsubasa",2,"石崎了","#307183"],["tsubasa",3,"井沢守","#b8822c"],["tsubasa",4,"来生哲兵","#775fa3"],["tsubasa",5,"滝一","#c84456"],["tsubasa",6,"高杉真吾","#4c60ae"],["tsubasa",7,"森崎有三","#dd5375"],["tsubasa",8,"新田瞬","#307183"],["tsubasa",9,"早田誠","#b8822c"],["tsubasa",10,"次藤洋","#775fa3"],["tsubasa",11,"佐野満","#c84456"],["tsubasa",12,"三杉淳","#4c60ae"],["tsubasa",13,"立花政夫・和夫","#dd5375"],["tsubasa",14,"松山光","#307183"],["tsubasa",15,"若島津健","#b8822c"],["tsubasa",16,"沢田タケシ","#775fa3"],["tsubasa",17,"片桐宗正","#c84456"],["tsubasa",18,"北詰誠","#4c60ae"],["tsubasa",19,"若林源三","#dd5375"],["tsubasa",20,"岬太郎","#307183"],["tsubasa",21,"ロベルト本郷","#b8822c"],["tsubasa",22,"中沢早苗","#775fa3"],["tsubasa",23,"赤の8番","#c84456"]]},
  {title:"夜もすがら君想ふ", ver:"仲町あられ", file:'yomosugara', subs:'yomosugara.srt', fill:'assets/ref/arale/yomosugara.json',
   theme:'twilight', art:'track180', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"仲町あられ", kicker:"COVER", originalArtist:"TOKOTOKO（西沢さんP）",
   category:{"kind":"artist","label":"仲町あられ"}, cast:[["arale",0,"仲町あられ","#4c60ae"]]},
  {title:"パラレルラルラ", ver:"仲町あられ", file:'parallel-rarura', subs:'parallel-rarura.srt', fill:'assets/ref/arale/parallel-rarura.json',
   theme:'summer', art:'track181', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"仲町あられ", kicker:"COVER", compactIntro:true, originalArtist:"夏代孝明",
   category:{"kind":"artist","label":"仲町あられ"}, cast:[["arale",1,"仲町あられ","#dd5375"]]},
  {title:"メンタルチェンソー", ver:"仲町あられ", file:'mental-chainsaw', subs:'mental-chainsaw.srt', fill:'assets/ref/arale/mental-chainsaw.json',
   theme:'pit', art:'track182', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"仲町あられ", kicker:"COVER", originalArtist:"かいりきベア",
   category:{"kind":"artist","label":"仲町あられ"}, cast:[["arale",2,"仲町あられ","#307183"]]},
  {title:"ハウトゥー世界征服", ver:"棗いつき×仲町あられ", file:'howto-sekai', subs:'howto-sekai.srt', fill:'assets/ref/howto/howto-sekai.json',
   theme:'voice', art:'track183', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"仲町あられ", kicker:"COVER", originalArtist:"Neru",
   category:{"kind":"artist","label":"仲町あられ"}, cast:[["howto",0,"棗いつき","#4c60ae"],["howto",1,"仲町あられ","#dd5375"]]},
  {title:"初恋サイダー", ver:"YuNi × 巫てんり × 花鋏キョウ", file:'hatsukoi-cider', subs:'hatsukoi-cider.srt', fill:'assets/ref/cider/hatsukoi-cider.json',
   theme:'summer', art:'track184', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"YuNi × 巫てんり × 花鋏キョウ", kicker:"7周年コラボ", compactIntro:true, originalArtist:"Buono!",
   category:{"kind":"artist","label":"YuNi × 巫てんり × 花鋏キョウ"}, cast:[["cider",0,"YuNi","#4c60ae"],["cider",1,"巫てんり","#dd5375"],["cider",2,"花鋏キョウ","#307183"]]},
  {title:"ピョコピョコ ウルトラ", ver:"モーニング娘。", file:'pyoco-ultra', subs:'pyoco-ultra.srt', fill:'assets/ref/pyoco/pyoco-ultra.json',
   theme:'sunrise', art:'track185', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"モーニング娘。", kicker:"モーニング娘。",
   category:{"kind":"artist","label":"モーニング娘。"}, cast:[["pyoco",0,"たまご","#4c60ae"],["pyoco",1,"ヘッドホン","#dd5375"],["pyoco",2,"ベレー帽","#307183"]]},
  {title:"Shake & Shake", ver:"一二三剣司", file:'shake-shake', subs:'shake-shake.srt', fill:'assets/ref/bishonen/shake-shake.json',
   theme:'twilight', art:'track186', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"美少年探偵団", kicker:"OP COVER", tv:"美少年探偵団", originalArtist:"sumika",
   category:{"kind":"anime","label":"美少年探偵団"}, cast:[["bishonen",0,"瞳島眉美","#4c60ae"],["bishonen",1,"双頭院学","#dd5375"],["bishonen",2,"咲口長広","#307183"],["bishonen",3,"袋井満","#b8822c"],["bishonen",4,"足利飆太","#775fa3"],["bishonen",5,"指輪創作","#c84456"],["bishonen",6,"麗","#4c60ae"],["bishonen",7,"札槻嘘","#dd5375"],["bishonen",8,"永久井こわ子","#307183"],["bishonen",9,"川池湖滝","#b8822c"],["bishonen",10,"沃野禁止郎","#775fa3"],["bishonen",11,"長縄和菜","#c84456"]]},
  {title:"カタオモイ", ver:"菊花はる", file:'kataomoi-haru', subs:'kataomoi-haru.srt', fill:'assets/ref/haru/kataomoi-haru.json',
   theme:'wind', art:'track187', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"菊花はる", kicker:"COVER", compactIntro:true, originalArtist:"Aimer",
   category:{"kind":"artist","label":"菊花はる"}, cast:[["haru",0,"菊花はる","#4c60ae"]]},
  {title:"シャッターチャンス", ver:"めいちゃん", file:'shutter-chance', subs:'shutter-chance.srt', fill:'assets/ref/ririsa/shutter-chance.json',
   theme:'pit', art:'track189', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"2.5次元の誘惑", kicker:"OP", tv:"2.5次元の誘惑",
   category:{"kind":"anime","label":"2.5次元の誘惑"}, cast:[["ririsa",0,"天乃リリサ","#4c60ae"],["ririsa",1,"橘美花莉","#dd5375"],["ririsa",2,"喜咲アリア","#307183"],["ririsa",3,"乃愛","#b8822c"]]},
  {title:"Watch Me", ver:"天乃リリサ（前田佳織里）・橘美花莉（鬼頭明里）", file:'watch-me-ririsa', subs:'watch-me-ririsa.srt', fill:'assets/ref/ririsa/watch-me-ririsa.json',
   theme:'summer', art:'track190', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"2.5次元の誘惑", kicker:"ED", tv:"2.5次元の誘惑",
   category:{"kind":"anime","label":"2.5次元の誘惑"}, cast:[["ririsa",0,"天乃リリサ","#4c60ae"],["ririsa",1,"橘美花莉","#dd5375"],["ririsa",2,"喜咲アリア","#307183"],["ririsa",3,"乃愛","#b8822c"]]},
  {title:"乱舞のメロディ", ver:"シド", file:'ranbu', subs:'ranbu.srt', fill:'assets/ref/bleach/ranbu.json',
   theme:'twilight', art:'track191', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"BLEACH", kicker:"OP", tv:"BLEACH",
   category:{"kind":"anime","label":"BLEACH"}, cast:[["bleach",0,"黒崎一護","#4c60ae"],["bleach",1,"石田雨竜","#dd5375"],["bleach",2,"井上織姫","#307183"],["bleach",3,"茶渡泰虎","#b8822c"],["bleach",4,"浦原喜助","#775fa3"],["bleach",5,"四楓院夜一","#c84456"],["bleach",6,"黒崎一心","#4c60ae"],["bleach",7,"石田竜弦","#dd5375"],["bleach",8,"黒崎真咲","#307183"],["bleach",9,"片桐叶絵","#b8822c"],["bleach",10,"黒崎一勇","#775fa3"],["bleach",11,"京楽春水","#c84456"],["bleach",12,"伊勢七緒","#4c60ae"],["bleach",13,"砕蜂","#dd5375"],["bleach",14,"大前田希千代","#307183"],["bleach",15,"鳳橋楼十郎","#b8822c"],["bleach",16,"吉良イヅル","#775fa3"],["bleach",17,"虎徹勇音","#c84456"],["bleach",18,"平子真子","#4c60ae"],["bleach",19,"雛森桃","#dd5375"],["bleach",20,"朽木白哉","#307183"],["bleach",21,"阿散井恋次","#b8822c"],["bleach",22,"狛村左陣","#775fa3"],["bleach",23,"射場鉄左衛門","#c84456"],["bleach",24,"六車拳西","#4c60ae"],["bleach",25,"檜佐木修兵","#dd5375"],["bleach",26,"久南白","#307183"],["bleach",27,"日番谷冬獅郎","#b8822c"],["bleach",28,"松本乱菊","#775fa3"],["bleach",29,"更木剣八","#c84456"],["bleach",30,"草鹿やちる","#4c60ae"],["bleach",31,"斑目一角","#dd5375"],["bleach",32,"綾瀬川弓親","#307183"],["bleach",33,"涅マユリ","#b8822c"],["bleach",34,"阿近","#775fa3"],["bleach",35,"鵯州","#c84456"],["bleach",36,"朽木ルキア","#4c60ae"],["bleach",37,"行木竜ノ介","#dd5375"],["bleach",38,"斑目志乃","#307183"],["bleach",39,"志波岩鷲","#b8822c"],["bleach",40,"四楓院夕四郎咲宗","#775fa3"],["bleach",41,"阿散井苺花","#c84456"],["bleach",42,"藍染惣右介","#4c60ae"],["bleach",43,"山本元柳斎重國","#dd5375"],["bleach",44,"雀部長次郎忠息","#307183"],["bleach",45,"卯ノ花烈","#b8822c"],["bleach",46,"涅ネム","#775fa3"],["bleach",47,"浮竹十四郎","#c84456"],["bleach",48,"兵主部一兵衛","#4c60ae"],["bleach",49,"二枚屋王悦","#dd5375"],["bleach",50,"麒麟寺天示郎","#307183"],["bleach",51,"修多羅千手丸","#b8822c"],["bleach",52,"曳舟桐生","#775fa3"],["bleach",53,"ユーハバッハ","#c84456"],["bleach",54,"ユーグラム・ハッシュヴァルト","#4c60ae"],["bleach",55,"ペルニダ・パルンカジャス","#dd5375"],["bleach",56,"アスキン・ナックルヴァール","#307183"],["bleach",57,"ジェラルド・ヴァルキリー","#b8822c"],["bleach",58,"リジェ・バロ","#775fa3"],["bleach",59,"バンビエッタ・バスターバイン","#c84456"],["bleach",60,"エス・ノト","#4c60ae"],["bleach",61,"リルトット・ランパード","#dd5375"],["bleach",62,"バズビー","#307183"],["bleach",63,"蒼都","#b8822c"],["bleach",64,"キルゲ・オピー","#775fa3"],["bleach",65,"BG9","#c84456"],["bleach",66,"ペペ・ワキャブラーダ","#4c60ae"],["bleach",67,"ロバート・アキュトロン","#dd5375"],["bleach",68,"ドリスコール・ベルチ","#307183"],["bleach",69,"ミニーニャ・マカロン","#b8822c"],["bleach",70,"ベレニケ・ガブリエリ","#775fa3"],["bleach",71,"ジェローム・ギズバット","#c84456"],["bleach",72,"マスク・ド・マスキュリン","#4c60ae"],["bleach",73,"ジェイムズ","#dd5375"],["bleach",74,"キャンディス・キャットニップ","#307183"],["bleach",75,"ナナナ・ナジャークープ","#b8822c"],["bleach",76,"グレミィ・トゥミュー","#775fa3"],["bleach",77,"グエナエル・リー","#c84456"],["bleach",78,"ニャンゾル・ワイゾル","#4c60ae"],["bleach",79,"ロイド・ロイド","#dd5375"],["bleach",80,"ジゼル・ジュエル","#307183"],["bleach",81,"アズギアロ・イーバーン","#b8822c"],["bleach",82,"リューダース・フリーゲン","#775fa3"],["bleach",83,"ネル・トゥ","#c84456"],["bleach",84,"グリムジョー・ジャガージャック","#4c60ae"],["bleach",85,"ティア・ハリベル","#dd5375"],["bleach",86,"ドルドーニ・アレッサンドロ・デル・ソカッチオ","#307183"],["bleach",87,"チルッチ・サンダーウィッチ","#b8822c"],["bleach",88,"シャルロッテ・クールホーン","#775fa3"],["bleach",89,"ルピ・アンテノール","#c84456"],["bleach",90,"猿柿ひよ里","#4c60ae"],["bleach",91,"愛川羅武","#dd5375"],["bleach",92,"矢胴丸リサ","#307183"],["bleach",93,"有昭田鉢玄","#b8822c"],["bleach",94,"銀城空吾","#775fa3"],["bleach",95,"月島秀九郎","#c84456"],["bleach",96,"雪緒・ハンス・フォラルルベルナ","#4c60ae"],["bleach",97,"毒ヶ峰リルカ","#dd5375"]]},
  {title:"明日はきっといい日になる", ver:"おらふくん", file:'ashita-oraf', subs:'ashita-oraf.srt', fill:'assets/ref/oraf/ashita-oraf.json',
   theme:'sunrise', art:'track192', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"おらふくん", kicker:"COVER", compactIntro:true, originalArtist:"高橋優",
   category:{"kind":"artist","label":"おらふくん"}, cast:[["oraf",0,"おらふくん","#4c60ae"]]},
  {title:"キセキ", ver:"UMM.com × しるぐりしゃけんがん", file:'kiseki-umm', subs:'kiseki-umm.srt', fill:'assets/ref/kiseki/kiseki-umm.json',
   theme:'sunrise', art:'track193', lead:3, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"UMM.com × しるぐりしゃけんがん", kicker:"COVER", originalArtist:"GReeeeN",
   category:{"kind":"artist","label":"UMM.com × しるぐりしゃけんがん"}, cast:[["kiseki",0,"しゃけみー","#4c60ae"],["kiseki",1,"スタンガン","#dd5375"],["kiseki",2,"まるぐり","#307183"],["kiseki",3,"SILVANA","#b8822c"],["kiseki",4,"ゆとり","#775fa3"],["kiseki",5,"無音","#c84456"],["kiseki",6,"もるでお","#4c60ae"]]},
  {title:"ライラック", ver:"UMM.com", file:'lilac-umm', subs:'lilac-umm.srt', fill:'assets/ref/umm/lilac-umm.json',
   theme:'wind', art:'track194', lead:1, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"UMM.com", kicker:"COVER", originalArtist:"Mrs. GREEN APPLE",
   category:{"kind":"artist","label":"UMM.com"}, cast:[["umm",0,"もるでお","#4c60ae"],["umm",1,"ゆとり","#dd5375"],["umm",2,"無音","#307183"]]},
  {title:"ぎゅむ！", ver:"ぷにる（篠原侑）", file:'gyumu', subs:'gyumu.srt', fill:'assets/ref/puniru/gyumu.json',
   theme:'summer', art:'track195', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"ぷにるはかわいいスライム", kicker:"OP", tv:"ぷにるはかわいいスライム", compactIntro:true,
   category:{"kind":"anime","label":"ぷにるはかわいいスライム"}, cast:[["puniru",0,"ぷにる","#4c60ae"]]},
  {title:"唱", ver:"ぷにる（篠原侑）", file:'show-puniru', subs:'show-puniru.srt', fill:'assets/ref/puniru/show-puniru.json',
   theme:'pit', art:'track196', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"ぷにるはかわいいスライム", kicker:"ED", tv:"ぷにるはかわいいスライム", compactIntro:true, originalArtist:"Ado",
   category:{"kind":"anime","label":"ぷにるはかわいいスライム"}, cast:[["puniru",0,"ぷにる","#4c60ae"]]},
  {title:"青と夏", ver:"ぷにる（篠原侑）", file:'ao-natsu', subs:'ao-natsu.srt', fill:'assets/ref/puniru/ao-natsu.json',
   theme:'wind', art:'track197', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"ぷにるはかわいいスライム", kicker:"COVER", tv:"ぷにるはかわいいスライム", originalArtist:"Mrs. GREEN APPLE",
   category:{"kind":"anime","label":"ぷにるはかわいいスライム"}, cast:[["puniru",0,"ぷにる","#4c60ae"]]},
  {title:"Brun-Brun", ver:"ぷにる（篠原侑）", file:'brun-brun', subs:'brun-brun.srt', fill:'assets/ref/puniru/brun-brun.json',
   theme:'sunrise', art:'track198', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"ぷにるはかわいいスライム", kicker:"第2期 OP", tv:"ぷにるはかわいいスライム", compactIntro:true,
   category:{"kind":"anime","label":"ぷにるはかわいいスライム"}, cast:[["puniru",0,"ぷにる","#4c60ae"]]},
  {title:"メルト", ver:"ぷにる（篠原侑）", file:'melt-puniru', subs:'melt-puniru.srt', fill:'assets/ref/puniru/melt-puniru.json',
   theme:'twilight', art:'track199', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"ぷにるはかわいいスライム", kicker:"COVER", tv:"ぷにるはかわいいスライム", originalArtist:"ryo",
   category:{"kind":"anime","label":"ぷにるはかわいいスライム"}, cast:[["puniru",0,"ぷにる","#4c60ae"]]},
  {title:"ハナマル☆センセイション", ver:"犬山たまき×稲荷いろは×レグルシュ・ライオンハート", file:'hanamaru', subs:'hanamaru.srt', fill:'assets/ref/hanamaru/hanamaru.json',
   theme:'summer', art:'track200', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"こどものじかん", kicker:"ED COVER", tv:"こどものじかん", compactIntro:true, originalArtist:"Little Non",
   category:{"kind":"anime","label":"こどものじかん"}, cast:[["hanamaru",0,"犬山たまき","#4c60ae"],["hanamaru",1,"稲荷いろは","#dd5375"],["hanamaru",2,"レグルシュ・ライオンハート","#307183"]]},
  {title:"オトメチック初心者でーす", ver:"九重りん・鏡黒・宇佐美々", file:'otomechic', subs:'otomechic.srt', fill:'assets/ref/jikan/otomechic.json',
   theme:'wind', art:'track201', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"こどものじかん", kicker:"ED", tv:"こどものじかん", compactIntro:true,
   category:{"kind":"anime","label":"こどものじかん"}, cast:[["jikan",0,"九重りん","#4c60ae"],["jikan",1,"鏡黒","#dd5375"],["jikan",2,"宇佐美々","#307183"]]},
  {title:"愛情◎エデュケイション", ver:"Little Non", file:'aijou', subs:'aijou.srt', fill:'assets/ref/jikan/aijou.json',
   theme:'twilight', art:'track202', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"こどものじかん", kicker:"OVA ED", tv:"こどものじかん",
   category:{"kind":"anime","label":"こどものじかん"}, cast:[["jikan",0,"九重りん","#4c60ae"],["jikan",1,"鏡黒","#dd5375"],["jikan",2,"宇佐美々","#307183"]]},
  {title:"れっつ！おひめさまだっこ", ver:"九重りん・鏡黒・宇佐美々", file:'ohime', subs:'ohime.srt', fill:'assets/ref/jikan/ohime.json',
   theme:'summer', art:'track203', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"こどものじかん", kicker:"OP", tv:"こどものじかん",
   category:{"kind":"anime","label":"こどものじかん"}, cast:[["jikan",0,"九重りん","#4c60ae"],["jikan",1,"鏡黒","#dd5375"],["jikan",2,"宇佐美々","#307183"]]},
  {title:"Guilty Future", ver:"喜多村英梨", file:'guilty-future', subs:'guilty-future.srt', fill:'assets/ref/jikan/guilty-future.json',
   theme:'pit', art:'track204', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"こどものじかん", kicker:"2学期 OP", tv:"こどものじかん",
   category:{"kind":"anime","label":"こどものじかん"}, cast:[["jikan",0,"九重りん","#4c60ae"],["jikan",1,"鏡黒","#dd5375"],["jikan",2,"宇佐美々","#307183"]]},
  {title:"1, 2, 3 Day", ver:"Little Non", file:'one-two', subs:'one-two.srt', fill:'assets/ref/jikan/one-two.json',
   theme:'sunrise', art:'track205', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"こどものじかん", kicker:"Little Non", tv:"こどものじかん",
   category:{"kind":"anime","label":"こどものじかん"}, cast:[["jikan",0,"九重りん","#4c60ae"],["jikan",1,"鏡黒","#dd5375"],["jikan",2,"宇佐美々","#307183"]]},
  {title:"乙女のルートはひとつじゃない！", ver:"ななひら", file:'otome-route', subs:'otome-route.srt', fill:'assets/ref/hamehura/otome-route.json',
   theme:'summer', art:'track206', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"乙女ゲームの破滅フラグしかない悪役令嬢に転生してしまった…", kicker:"OP COVER", tv:"乙女ゲームの破滅フラグしかない悪役令嬢に転生してしまった…", originalArtist:"angela",
   category:{"kind":"anime","label":"乙女ゲームの破滅フラグしかない悪役令嬢に転生してしまった…"}, cast:[["hamehura",0,"カタリナ・クラエス","#4c60ae"],["hamehura",1,"ジオルド・スティアート","#dd5375"],["hamehura",2,"キース・クラエス","#307183"],["hamehura",3,"アラン・スティアート","#b8822c"],["hamehura",4,"ニコル・アスカルト","#775fa3"],["hamehura",5,"メアリ・ハント","#c84456"],["hamehura",6,"ソフィア・アスカルト","#4c60ae"],["hamehura",7,"マリア・キャンベル","#dd5375"],["hamehura",8,"シリウス・ディーク","#307183"],["hamehura",9,"アン・シェリー","#b8822c"]]},
  {title:"BAD END", ver:"蒼井翔太", file:'bad-end', subs:'bad-end.srt', fill:'assets/ref/hamehura/bad-end.json',
   theme:'pit', art:'track207', lead:1, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"乙女ゲームの破滅フラグしかない悪役令嬢に転生してしまった…", kicker:"ED", tv:"乙女ゲームの破滅フラグしかない悪役令嬢に転生してしまった…",
   category:{"kind":"anime","label":"乙女ゲームの破滅フラグしかない悪役令嬢に転生してしまった…"}, cast:[["hamehura",0,"カタリナ・クラエス","#4c60ae"],["hamehura",1,"ジオルド・スティアート","#dd5375"],["hamehura",2,"キース・クラエス","#307183"],["hamehura",3,"アラン・スティアート","#b8822c"],["hamehura",4,"ニコル・アスカルト","#775fa3"],["hamehura",5,"メアリ・ハント","#c84456"],["hamehura",6,"ソフィア・アスカルト","#4c60ae"],["hamehura",7,"マリア・キャンベル","#dd5375"],["hamehura",8,"シリウス・ディーク","#307183"],["hamehura",9,"アン・シェリー","#b8822c"]]},
  {title:"君の影、オレンジの空", ver:"angela", file:'orange-sky', subs:'orange-sky.srt', fill:'assets/ref/hamehura/orange-sky.json',
   theme:'sunrise', art:'track208', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"乙女ゲームの破滅フラグしかない悪役令嬢に転生してしまった…", kicker:"angela", tv:"乙女ゲームの破滅フラグしかない悪役令嬢に転生してしまった…",
   category:{"kind":"anime","label":"乙女ゲームの破滅フラグしかない悪役令嬢に転生してしまった…"}, cast:[["hamehura",0,"カタリナ・クラエス","#4c60ae"],["hamehura",1,"ジオルド・スティアート","#dd5375"],["hamehura",2,"キース・クラエス","#307183"],["hamehura",3,"アラン・スティアート","#b8822c"],["hamehura",4,"ニコル・アスカルト","#775fa3"],["hamehura",5,"メアリ・ハント","#c84456"],["hamehura",6,"ソフィア・アスカルト","#4c60ae"],["hamehura",7,"マリア・キャンベル","#dd5375"],["hamehura",8,"シリウス・ディーク","#307183"],["hamehura",9,"アン・シェリー","#b8822c"]]},
  {title:"アンダンテに恋をして！", ver:"angela", file:'andante', subs:'andante.srt', fill:'assets/ref/hamehura/andante.json',
   theme:'wind', art:'track209', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"乙女ゲームの破滅フラグしかない悪役令嬢に転生してしまった…", kicker:"X OP", tv:"乙女ゲームの破滅フラグしかない悪役令嬢に転生してしまった…",
   category:{"kind":"anime","label":"乙女ゲームの破滅フラグしかない悪役令嬢に転生してしまった…"}, cast:[["hamehura",0,"カタリナ・クラエス","#4c60ae"],["hamehura",1,"ジオルド・スティアート","#dd5375"],["hamehura",2,"キース・クラエス","#307183"],["hamehura",3,"アラン・スティアート","#b8822c"],["hamehura",4,"ニコル・アスカルト","#775fa3"],["hamehura",5,"メアリ・ハント","#c84456"],["hamehura",6,"ソフィア・アスカルト","#4c60ae"],["hamehura",7,"マリア・キャンベル","#dd5375"],["hamehura",8,"シリウス・ディーク","#307183"],["hamehura",9,"アン・シェリー","#b8822c"]]},
  {title:"あなたがくれたヒカリ", ver:"angela", file:'anata-hikari', subs:'anata-hikari.srt', fill:'assets/ref/hamehura/anata-hikari.json',
   theme:'twilight', art:'track210', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"乙女ゲームの破滅フラグしかない悪役令嬢に転生してしまった…", kicker:"angela", tv:"乙女ゲームの破滅フラグしかない悪役令嬢に転生してしまった…",
   category:{"kind":"anime","label":"乙女ゲームの破滅フラグしかない悪役令嬢に転生してしまった…"}, cast:[["hamehura",0,"カタリナ・クラエス","#4c60ae"],["hamehura",1,"ジオルド・スティアート","#dd5375"],["hamehura",2,"キース・クラエス","#307183"],["hamehura",3,"アラン・スティアート","#b8822c"],["hamehura",4,"ニコル・アスカルト","#775fa3"],["hamehura",5,"メアリ・ハント","#c84456"],["hamehura",6,"ソフィア・アスカルト","#4c60ae"],["hamehura",7,"マリア・キャンベル","#dd5375"],["hamehura",8,"シリウス・ディーク","#307183"],["hamehura",9,"アン・シェリー","#b8822c"]]},
  {title:"give me ♡ me", ver:"蒼井翔太", file:'give-me', subs:'give-me.srt', fill:'assets/ref/hamehura/give-me.json',
   theme:'voice', art:'track211', lead:1, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"乙女ゲームの破滅フラグしかない悪役令嬢に転生してしまった…", kicker:"X ED", tv:"乙女ゲームの破滅フラグしかない悪役令嬢に転生してしまった…",
   category:{"kind":"anime","label":"乙女ゲームの破滅フラグしかない悪役令嬢に転生してしまった…"}, cast:[["hamehura",0,"カタリナ・クラエス","#4c60ae"],["hamehura",1,"ジオルド・スティアート","#dd5375"],["hamehura",2,"キース・クラエス","#307183"],["hamehura",3,"アラン・スティアート","#b8822c"],["hamehura",4,"ニコル・アスカルト","#775fa3"],["hamehura",5,"メアリ・ハント","#c84456"],["hamehura",6,"ソフィア・アスカルト","#4c60ae"],["hamehura",7,"マリア・キャンベル","#dd5375"],["hamehura",8,"シリウス・ディーク","#307183"],["hamehura",9,"アン・シェリー","#b8822c"]]},
  {title:"Ray of Light", ver:"花たん", file:'ray-light', subs:'ray-light.srt', fill:'assets/ref/level99/ray-light.json',
   theme:'wind', art:'track212', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"悪役令嬢レベル99 ～私は裏ボスですが魔王ではありません～", kicker:"挿入歌", tv:"悪役令嬢レベル99 ～私は裏ボスですが魔王ではありません～",
   category:{"kind":"anime","label":"悪役令嬢レベル99 ～私は裏ボスですが魔王ではありません～"}, cast:[["level99",0,"ユミエラ・ドルクネス","#4c60ae"],["level99",1,"パトリック・アッシュバトン","#dd5375"],["level99",2,"アリシア・エンライト","#307183"],["level99",3,"エドウィン・バルシャイン","#b8822c"],["level99",4,"ウィリアム・アレス","#775fa3"],["level99",5,"オズワルド・グリムザード","#c84456"],["level99",6,"エレノーラ・ヒルローズ","#4c60ae"]]},
  {title:"LOVE or HATE?", ver:"前島麻由", file:'love-hate', subs:'love-hate.srt', fill:'assets/ref/level99/love-hate.json',
   theme:'pit', art:'track213', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"悪役令嬢レベル99 ～私は裏ボスですが魔王ではありません～", kicker:"OP", tv:"悪役令嬢レベル99 ～私は裏ボスですが魔王ではありません～",
   category:{"kind":"anime","label":"悪役令嬢レベル99 ～私は裏ボスですが魔王ではありません～"}, cast:[["level99",0,"ユミエラ・ドルクネス","#4c60ae"],["level99",1,"パトリック・アッシュバトン","#dd5375"],["level99",2,"アリシア・エンライト","#307183"],["level99",3,"エドウィン・バルシャイン","#b8822c"],["level99",4,"ウィリアム・アレス","#775fa3"],["level99",5,"オズワルド・グリムザード","#c84456"],["level99",6,"エレノーラ・ヒルローズ","#4c60ae"]]},
  {title:"好きがレベチ", ver:"エレノーラ・ヒルローズ（日高里菜）・ユミエラ・ドルクネス（ファイルーズあい）", file:'suki-level', subs:'suki-level.srt', fill:'assets/ref/level99/suki-level.json',
   theme:'summer', art:'track214', lead:6, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"悪役令嬢レベル99 ～私は裏ボスですが魔王ではありません～", kicker:"ED", tv:"悪役令嬢レベル99 ～私は裏ボスですが魔王ではありません～",
   category:{"kind":"anime","label":"悪役令嬢レベル99 ～私は裏ボスですが魔王ではありません～"}, cast:[["level99",0,"ユミエラ・ドルクネス","#4c60ae"],["level99",1,"パトリック・アッシュバトン","#dd5375"],["level99",2,"アリシア・エンライト","#307183"],["level99",3,"エドウィン・バルシャイン","#b8822c"],["level99",4,"ウィリアム・アレス","#775fa3"],["level99",5,"オズワルド・グリムザード","#c84456"],["level99",6,"エレノーラ・ヒルローズ","#4c60ae"]]},
  {title:"にっこり^^調査隊のテーマ", ver:"まぐねっと部（宝鐘マリン・火威青・しぐれうい・ルンルン）", file:'nikkori', subs:'nikkori.srt', fill:'assets/ref/magnet/nikkori.json',
   theme:'summer', art:'track215', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"まぐねっと部", kicker:"COVER", compactIntro:true, originalArtist:"ワンダフル☆オポチュニティ！",
   category:{"kind":"artist","label":"まぐねっと部"}, cast:[["magnet",0,"宝鐘マリン","#4c60ae"],["magnet",1,"火威青","#dd5375"],["magnet",2,"しぐれうい","#307183"],["magnet",3,"ルンルン","#b8822c"]]},
  {title:"サブマリンユース", ver:"reGretGirl", file:'submarine', subs:'submarine.srt', fill:'assets/ref/kuranika/submarine.json',
   theme:'wind', art:'track216', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"クラスで２番目に可愛い女の子と友だちになった", kicker:"OP", tv:"クラスで２番目に可愛い女の子と友だちになった",
   category:{"kind":"anime","label":"クラスで２番目に可愛い女の子と友だちになった"}, cast:[["kuranika",0,"前原真樹","#4c60ae"],["kuranika",1,"朝凪海","#dd5375"],["kuranika",2,"天海夕","#307183"],["kuranika",3,"新田新奈","#b8822c"]]},
  {title:"ずっと1番にしてね", ver:"コレサワ", file:'zutto', subs:'zutto.srt', fill:'assets/ref/kuranika/zutto.json',
   theme:'summer', art:'track217', lead:1, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"クラスで２番目に可愛い女の子と友だちになった", kicker:"ED", tv:"クラスで２番目に可愛い女の子と友だちになった",
   category:{"kind":"anime","label":"クラスで２番目に可愛い女の子と友だちになった"}, cast:[["kuranika",0,"前原真樹","#4c60ae"],["kuranika",1,"朝凪海","#dd5375"],["kuranika",2,"天海夕","#307183"],["kuranika",3,"新田新奈","#b8822c"]]},
  {title:"浮気したらあかんで", ver:"コレサワ", file:'uwaki', subs:'uwaki.srt', fill:'assets/ref/koresawa/uwaki.json',
   theme:'summer', art:'track218', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"コレサワ", kicker:"コレサワ", compactIntro:true,
   category:{"kind":"artist","label":"コレサワ"}, cast:[["koresawa",0,"れ子ちゃん","#4c60ae"],["koresawa",1,"猫の男の子","#dd5375"]]},
  {title:"質問、恋って何でしょうか？", ver:"HoneyWorks feat. ハコニワリリィ", file:'shitsumon', subs:'shitsumon.srt', fill:'assets/ref/danjoru/shitsumon.json',
   theme:'summer', art:'track219', lead:1, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"男女の友情は成立する？（いや、しないっ!!）", kicker:"OP", tv:"男女の友情は成立する？（いや、しないっ!!）",
   category:{"kind":"anime","label":"男女の友情は成立する？（いや、しないっ!!）"}, cast:[["danjoru",0,"夏目悠宇","#4c60ae"],["danjoru",1,"犬塚日葵","#dd5375"],["danjoru",2,"榎本凛音","#307183"],["danjoru",3,"真木島慎司","#b8822c"],["danjoru",4,"犬塚雲雀","#775fa3"],["danjoru",5,"夏目咲良","#c84456"]]},
  {title:"Dear my Soleil", ver:"立花日菜", file:'soleil', subs:'soleil.srt', fill:'assets/ref/danjoru/soleil.json',
   theme:'sunrise', art:'track220', lead:1, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"男女の友情は成立する？（いや、しないっ!!）", kicker:"ED", tv:"男女の友情は成立する？（いや、しないっ!!）", compactIntro:true,
   category:{"kind":"anime","label":"男女の友情は成立する？（いや、しないっ!!）"}, cast:[["danjoru",0,"夏目悠宇","#4c60ae"],["danjoru",1,"犬塚日葵","#dd5375"],["danjoru",2,"榎本凛音","#307183"],["danjoru",3,"真木島慎司","#b8822c"],["danjoru",4,"犬塚雲雀","#775fa3"],["danjoru",5,"夏目咲良","#c84456"]]},
  {title:"現実という名の怪物と戦う者たち", ver:"高橋優", file:'genjitsu', subs:'genjitsu.srt', fill:'assets/ref/bakuman/genjitsu.json',
   theme:'wind', art:'track221', lead:1, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"バクマン。", kicker:"ED", tv:"バクマン。",
   category:{"kind":"anime","label":"バクマン。"}, cast:[["bakuman",0,"亜豆美保","#4c60ae"],["bakuman",1,"真城最高","#dd5375"],["bakuman",2,"高木秋人","#307183"],["bakuman",3,"見吉香耶","#b8822c"]]},
  {title:"Blue Bird", ver:"コブクロ", file:'blue-bird', subs:'blue-bird.srt', fill:'assets/ref/bakuman/blue-bird.json',
   theme:'wind', art:'track222', lead:1, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"バクマン。", kicker:"OP", tv:"バクマン。",
   category:{"kind":"anime","label":"バクマン。"}, cast:[["bakuman",0,"亜豆美保","#4c60ae"],["bakuman",1,"真城最高","#dd5375"],["bakuman",2,"高木秋人","#307183"],["bakuman",3,"見吉香耶","#b8822c"]]},
  {title:"100V→V☆伝説", ver:"菊花はる", file:'100vv', subs:'100vv.srt', fill:'assets/ref/haru/100vv.json',
   theme:'sunrise', art:'track223', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"Moi Records", kicker:"Moi Records", compactIntro:true,
   category:{"kind":"artist","label":"Moi Records"}, cast:[["haru",0,"菊花はる","#4c60ae"]]},
  {title:"シゲキ＠インストール", ver:"Moi Records feat. 菊花はる", file:'shigeki', subs:'shigeki.srt', fill:'assets/ref/haru/shigeki.json',
   theme:'summer', art:'track224', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"Moi Records", kicker:"Moi Records", compactIntro:true,
   category:{"kind":"artist","label":"Moi Records"}, cast:[["haru",0,"菊花はる","#4c60ae"]]},
  {title:"ホウキ雲", ver:"RYTHEM", file:'houkigumo', subs:'houkigumo.srt', fill:'assets/ref/yakitate/houkigumo.json',
   theme:'sunrise', art:'track225', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"焼きたて!!ジャぱん", kicker:"OP", tv:"焼きたて!!ジャぱん",
   category:{"kind":"anime","label":"焼きたて!!ジャぱん"}, cast:[["yakitate",0,"東和馬","#4c60ae"],["yakitate",1,"河内恭介","#dd5375"],["yakitate",2,"梓川月乃","#307183"],["yakitate",3,"諏訪原戒","#b8822c"],["yakitate",4,"黒柳亮","#775fa3"],["yakitate",5,"松代健","#c84456"],["yakitate",6,"木下陰人","#4c60ae"],["yakitate",7,"冠茂","#dd5375"],["yakitate",8,"梓川水乃","#307183"],["yakitate",9,"梓川雪乃","#b8822c"],["yakitate",10,"マイスター霧崎","#775fa3"]]},
  {title:"Promise", ver:"TiA", file:'promise-tia', subs:'promise-tia.srt', fill:'assets/ref/yakitate/promise-tia.json',
   theme:'wind', art:'track226', lead:2, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"焼きたて!!ジャぱん", kicker:"OP", tv:"焼きたて!!ジャぱん",
   category:{"kind":"anime","label":"焼きたて!!ジャぱん"}, cast:[["yakitate",0,"東和馬","#4c60ae"],["yakitate",1,"河内恭介","#dd5375"],["yakitate",2,"梓川月乃","#307183"],["yakitate",3,"諏訪原戒","#b8822c"],["yakitate",4,"黒柳亮","#775fa3"],["yakitate",5,"松代健","#c84456"],["yakitate",6,"木下陰人","#4c60ae"],["yakitate",7,"冠茂","#dd5375"],["yakitate",8,"梓川水乃","#307183"],["yakitate",9,"梓川雪乃","#b8822c"],["yakitate",10,"マイスター霧崎","#775fa3"]]},
  {title:"小さな詩", ver:"MARIA", file:'chiisana-uta', subs:'chiisana-uta.srt', fill:'assets/ref/yakitate/chiisana-uta.json',
   theme:'summer', art:'track227', lead:7, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"焼きたて!!ジャぱん", kicker:"OP", tv:"焼きたて!!ジャぱん",
   category:{"kind":"anime","label":"焼きたて!!ジャぱん"}, cast:[["yakitate",0,"東和馬","#4c60ae"],["yakitate",1,"河内恭介","#dd5375"],["yakitate",2,"梓川月乃","#307183"],["yakitate",3,"諏訪原戒","#b8822c"],["yakitate",4,"黒柳亮","#775fa3"],["yakitate",5,"松代健","#c84456"],["yakitate",6,"木下陰人","#4c60ae"],["yakitate",7,"冠茂","#dd5375"],["yakitate",8,"梓川水乃","#307183"],["yakitate",9,"梓川雪乃","#b8822c"],["yakitate",10,"マイスター霧崎","#775fa3"]]},
  {title:"SUNDAY", ver:"ザ・ベイビースターズ", file:'sunday', subs:'sunday.srt', fill:'assets/ref/yakitate/sunday.json',
   theme:'sunrise', art:'track228', lead:1, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"焼きたて!!ジャぱん", kicker:"ED", tv:"焼きたて!!ジャぱん",
   category:{"kind":"anime","label":"焼きたて!!ジャぱん"}, cast:[["yakitate",0,"東和馬","#4c60ae"],["yakitate",1,"河内恭介","#dd5375"],["yakitate",2,"梓川月乃","#307183"],["yakitate",3,"諏訪原戒","#b8822c"],["yakitate",4,"黒柳亮","#775fa3"],["yakitate",5,"松代健","#c84456"],["yakitate",6,"木下陰人","#4c60ae"],["yakitate",7,"冠茂","#dd5375"],["yakitate",8,"梓川水乃","#307183"],["yakitate",9,"梓川雪乃","#b8822c"],["yakitate",10,"マイスター霧崎","#775fa3"]]},
  {title:"To All Tha Dreamers", ver:"SOUL'd OUT", file:'dreamers', subs:'dreamers.srt', fill:'assets/ref/yakitate/dreamers.json',
   theme:'twilight', art:'track229', lead:5, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"焼きたて!!ジャぱん", kicker:"ED", tv:"焼きたて!!ジャぱん",
   category:{"kind":"anime","label":"焼きたて!!ジャぱん"}, cast:[["yakitate",0,"東和馬","#4c60ae"],["yakitate",1,"河内恭介","#dd5375"],["yakitate",2,"梓川月乃","#307183"],["yakitate",3,"諏訪原戒","#b8822c"],["yakitate",4,"黒柳亮","#775fa3"],["yakitate",5,"松代健","#c84456"],["yakitate",6,"木下陰人","#4c60ae"],["yakitate",7,"冠茂","#dd5375"],["yakitate",8,"梓川水乃","#307183"],["yakitate",9,"梓川雪乃","#b8822c"],["yakitate",10,"マイスター霧崎","#775fa3"]]},
  {title:"ハミングバード", ver:"little by little", file:'humming-bird', subs:'humming-bird.srt', fill:'assets/ref/yakitate/humming-bird.json',
   theme:'wind', art:'track230', lead:8, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"焼きたて!!ジャぱん", kicker:"ED", tv:"焼きたて!!ジャぱん", compactIntro:true,
   category:{"kind":"anime","label":"焼きたて!!ジャぱん"}, cast:[["yakitate",0,"東和馬","#4c60ae"],["yakitate",1,"河内恭介","#dd5375"],["yakitate",2,"梓川月乃","#307183"],["yakitate",3,"諏訪原戒","#b8822c"],["yakitate",4,"黒柳亮","#775fa3"],["yakitate",5,"松代健","#c84456"],["yakitate",6,"木下陰人","#4c60ae"],["yakitate",7,"冠茂","#dd5375"],["yakitate",8,"梓川水乃","#307183"],["yakitate",9,"梓川雪乃","#b8822c"],["yakitate",10,"マイスター霧崎","#775fa3"]]},
  {title:"Re:START", ver:"surface", file:'restart', subs:'restart.srt', fill:'assets/ref/yakitate/restart.json',
   theme:'summer', art:'track231', lead:3, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"焼きたて!!ジャぱん", kicker:"ED", tv:"焼きたて!!ジャぱん", compactIntro:true,
   category:{"kind":"anime","label":"焼きたて!!ジャぱん"}, cast:[["yakitate",0,"東和馬","#4c60ae"],["yakitate",1,"河内恭介","#dd5375"],["yakitate",2,"梓川月乃","#307183"],["yakitate",3,"諏訪原戒","#b8822c"],["yakitate",4,"黒柳亮","#775fa3"],["yakitate",5,"松代健","#c84456"],["yakitate",6,"木下陰人","#4c60ae"],["yakitate",7,"冠茂","#dd5375"],["yakitate",8,"梓川水乃","#307183"],["yakitate",9,"梓川雪乃","#b8822c"],["yakitate",10,"マイスター霧崎","#775fa3"]]},
  {title:"Merry Go Round", ver:"星村麻衣", file:'merry-go-round-mai', subs:'merry-go-round-mai.srt', fill:'assets/ref/yakitate/merry-go-round-mai.json',
   theme:'twilight', art:'track232', lead:2, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"焼きたて!!ジャぱん", kicker:"ED", tv:"焼きたて!!ジャぱん",
   category:{"kind":"anime","label":"焼きたて!!ジャぱん"}, cast:[["yakitate",0,"東和馬","#4c60ae"],["yakitate",1,"河内恭介","#dd5375"],["yakitate",2,"梓川月乃","#307183"],["yakitate",3,"諏訪原戒","#b8822c"],["yakitate",4,"黒柳亮","#775fa3"],["yakitate",5,"松代健","#c84456"],["yakitate",6,"木下陰人","#4c60ae"],["yakitate",7,"冠茂","#dd5375"],["yakitate",8,"梓川水乃","#307183"],["yakitate",9,"梓川雪乃","#b8822c"],["yakitate",10,"マイスター霧崎","#775fa3"]]},
  {title:"ココロビーダマ", ver:"RYTHEM", file:'kokoro-bidama', subs:'kokoro-bidama.srt', fill:'assets/ref/yakitate/kokoro-bidama.json',
   theme:'sunrise', art:'track233', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"焼きたて!!ジャぱん", kicker:"ED", tv:"焼きたて!!ジャぱん",
   category:{"kind":"anime","label":"焼きたて!!ジャぱん"}, cast:[["yakitate",0,"東和馬","#4c60ae"],["yakitate",1,"河内恭介","#dd5375"],["yakitate",2,"梓川月乃","#307183"],["yakitate",3,"諏訪原戒","#b8822c"],["yakitate",4,"黒柳亮","#775fa3"],["yakitate",5,"松代健","#c84456"],["yakitate",6,"木下陰人","#4c60ae"],["yakitate",7,"冠茂","#dd5375"],["yakitate",8,"梓川水乃","#307183"],["yakitate",9,"梓川雪乃","#b8822c"],["yakitate",10,"マイスター霧崎","#775fa3"]]},
  {title:"未完成 (incomplete)", originalArtist:"家入レオ", ver:"凪原涼菜", file:'mikansei', subs:'mikansei.srt', fill:'assets/ref/riot/mikansei.json',
   theme:'twilight', art:'mikansei', lead:11, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"RIOT MUSIC", kicker:"COVER",
   cast:[["riot",0,"朝倉杏子","#4c60ae"],["riot",1,"皇美緒奈","#dd5375"],["riot",2,"伊月知世","#307183"],["riot",3,"白河しらせ","#b8822c"],["riot",4,"時庭らんぜ","#4c60ae"],["riot",5,"ミナミイズミ","#dd5375"],["riot",6,"朱名","#307183"],["riot",7,"メーメントヴァニタス","#b8822c"],["riot",8,"電信柱ちゃん","#4c60ae"],["riot",9,"宮島ルシェル","#dd5375"],["riot",10,"傘屋くぐる","#307183"],["riot",11,"凪原涼菜","#b8822c"],["riot",12,"道明寺ここあ","#4c60ae"]]},
  {title:"One for Everything", ver:"道明寺ここあ・芦澤サキ・松永依織・長瀬有花・凪原涼菜", file:'one-for-everything', subs:'one-for-everything.srt', fill:'assets/ref/riot/riot-of-emotions/fill-ja.json',
   theme:'sunrise', art:'oneforeverything', lead:0, centers:[0,1,2,3,4], noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"RIOT MUSIC", kicker:"專輯「RIOT OF EMOTIONS」集合曲",
   cast:[["riotemotions",0,"道明寺ここあ","#4c60ae"],["riotemotions",1,"芦澤サキ","#dd5375"],["riotemotions",2,"松永依織","#307183"],["riotemotions",3,"長瀬有花","#b8822c"],["riotemotions",4,"凪原涼菜","#4c60ae"]]},
  {title:"スターチス", ver:"道明寺ここあ", file:'statice', subs:'statice.srt', fill:'assets/ref/riot/statice.json',
   theme:'sunrise', art:'statice', lead:12, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"RIOT MUSIC", kicker:"ORIGINAL",
   cast:[["riot",0,"朝倉杏子","#4c60ae"],["riot",1,"皇美緒奈","#dd5375"],["riot",2,"伊月知世","#307183"],["riot",3,"白河しらせ","#b8822c"],["riot",4,"時庭らんぜ","#4c60ae"],["riot",5,"ミナミイズミ","#dd5375"],["riot",6,"朱名","#307183"],["riot",7,"メーメントヴァニタス","#b8822c"],["riot",8,"電信柱ちゃん","#4c60ae"],["riot",9,"宮島ルシェル","#dd5375"],["riot",10,"傘屋くぐる","#307183"],["riot",11,"凪原涼菜","#b8822c"],["riot",12,"道明寺ここあ","#4c60ae"]]},
  {title:"経験値上昇中☆", ver:"藤都子", originalArtist:"みなみけ3姉妹", file:'keiken-shojo', subs:'keiken-shojo.srt', fill:'assets/ref/yumemita/keiken-shojo.json',
   theme:'sunrise', art:'keiken', lead:3, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"夢限大みゅーたいぷ", kicker:"COVER", compactIntro:true,
   category:{"kind":"artist","label":"夢限大みゅーたいぷ"}, cast:[["yumemita",0,"仲町あられ","#4c60ae"],["yumemita",1,"宮永ののか","#dd5375"],["yumemita",2,"峰月律","#307183"],["yumemita",3,"藤都子","#b8822c"],["yumemita",4,"千石ユノ","#775fa3"],["yumemita",5,"マネージャー","#c84456"],["yumemita",6,"ビオラ","#4c60ae"],["yumemita",7,"ベル","#dd5375"],["yumemita",8,"ポポ","#307183"]]},
  {title:"Perfect-area complete!", ver:"松永依織", originalArtist:"麻生夏子", file:'perfect-area-complete', subs:'perfect-area-complete.srt', fill:'assets/ref/baka/perfect-area-complete.json',
   theme:'sunrise', art:'baka', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"バカとテストと召喚獣", kicker:"OP", tv:"バカとテストと召喚獣",
   category:{"kind":"anime","label":"バカとテストと召喚獣"}, cast:[["baka",0,"吉井明久","#4c60ae"],["baka",1,"姫路瑞希","#dd5375"],["baka",2,"島田美波","#307183"],["baka",3,"坂本雄二","#b8822c"],["baka",4,"木下秀吉","#4c60ae"],["baka",5,"土屋康太","#dd5375"],["baka",6,"霧島翔子","#307183"],["baka",7,"清水美春","#b8822c"],["baka",8,"木下優子","#4c60ae"],["baka",9,"島田葉月","#dd5375"]]},
  {title:"世界に一つだけの花", originalArtist:"SMAP", ver:"松永依織 カバー", file:'世界に一つだけの花', subs:'世界に一つだけの花.srt', fill:'assets/ref/blitzwing/fill-ja.json',
   theme:'hana', art:'blitzwing', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"RIOT MUSIC", kicker:"COVER",
   category:{"kind":"artist","label":"RIOT MUSIC"}, cast:[["blitzwing",0,"松永依織","#4c60ae"],["blitzwing",1,"蜜乃木ジル","#dd5375"],["blitzwing",2,"道明寺ここあ","#307183"],["blitzwing",3,"髑髏てにす","#b8822c"],["blitzwing",4,"山ン本のぶり","#775fa3"],["blitzwing",5,"玉藻なすこ","#c84456"]]},
  {title:"さらば", originalArtist:"キンモクセイ", ver:"長瀬有花 カバー", file:'saraba', subs:'saraba.srt', fill:'assets/ref/atashinchi/saraba.json',
   theme:'summer', art:'track234', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"あたしンち", tv:"あたしンち", kicker:"OP COVER",
   category:{"kind":"anime","label":"あたしンち"}, cast:[["atashinchi",0,"母","#4c60ae"],["atashinchi",1,"みかん","#dd5375"],["atashinchi",2,"ユズヒコ","#307183"],["atashinchi",3,"父","#b8822c"]]},
  {title:"アイデンティティ", originalArtist:"サカナクション", ver:"長瀬有花 カバー", file:'identity', subs:'identity.srt', fill:'assets/ref/riot/identity.json',
   theme:'twilight', art:'identity', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"RIOT MUSIC", kicker:"COVER",
   category:{"kind":"artist","label":"RIOT MUSIC"}, cast:[["nagase",0,"長瀬有花","#b8822c"]]},
  {title:"Climax Jump", originalArtist:"AAA DEN-O form", ver:"道明寺ここあ カバー", file:'climax-jump', subs:'climax-jump.srt', fill:'assets/ref/riot/climax-jump.json',
   theme:'sunrise', art:'climaxjump', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"RIOT MUSIC", kicker:"COVER",
   category:{"kind":"artist","label":"RIOT MUSIC"}, cast:[["blitzwing",2,"道明寺ここあ","#307183"]]},
  {title:"世界でいちばん熱い夏", originalArtist:"PRINCESS PRINCESS", ver:"八月のシンデレラナイン", file:'sekai-de-ichiban-atsui-natsu', subs:'sekai-de-ichiban-atsui-natsu.srt', fill:'assets/ref/hachinai/sekai-de-ichiban-atsui-natsu.json',
   theme:'summer', art:'hachinai', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"八月のシンデレラナイン", tv:"八月のシンデレラナイン", kicker:"OP",
   sectionFix:[{from:0,to:1,label:'CHORUS'},{from:22,to:23,label:'CHORUS'}],
   category:{"kind":"game","label":"八月のシンデレラナイン"}, cast:[["hachinai",0,"有原翼","#4c60ae"],["hachinai",1,"東雲龍","#dd5375"],["hachinai",2,"野崎夕姫","#307183"],["hachinai",3,"河北智恵","#b8822c"]]},
  {title:"星のダイアローグ", ver:"スタァライト九九組", file:'星のダイアローグ', subs:'星のダイアローグ.srt', fill:'assets/ref/revue/hoshi-no-dialogue.json',
   theme:'revue', art:'revue', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"少女☆歌劇 レヴュースタァライト", tv:"少女☆歌劇 レヴュースタァライト", kicker:"OP",
   category:{"kind":"anime","label":"少女☆歌劇 レヴュースタァライト"}, cast:[["revue",0,"愛城華恋","#c8202f"],["revue",1,"神楽ひかり","#e24a52"],["revue",2,"露崎まひる","#a31726"],["revue",3,"西條クロディーヌ","#ef6f72"],["revue",4,"天堂真矢","#8d1220"],["revue",5,"星見純那","#c8202f"],["revue",6,"大場なな","#e24a52"],["revue",7,"石動双葉","#a31726"],["revue",8,"花柳香子","#ef6f72"],["revue",9,"巴珠緒","#2f5fa8"],["revue",10,"音無いちえ","#4b86d8"],["revue",11,"夢大路文","#1d3c70"],["revue",12,"秋風塁","#6fa3e0"],["revue",13,"田中ゆゆ子","#16305c"],["revue",14,"大月あるる","#3f9e6a"],["revue",15,"叶美空","#63c48c"],["revue",16,"野々宮ララフィン","#256a46"],["revue",17,"恵比寿つかさ","#7fd6a8"],["revue",18,"胡蝶静羽","#1c5237"],["revue",19,"雪代晶","#8a5cd6"],["revue",20,"鳳ミチル","#b48ae8"],["revue",21,"リュウ・メイファン","#5d3aa0"],["revue",22,"夢大路栞","#d4b24a"],["revue",23,"鶴姫やちよ","#6f45b8"],["revue",24,"高千穂ステラ","#e8b84a"],["revue",25,"大賀美詩呂","#2f9fa8"],["revue",26,"小鳩良子","#5fd0d8"],["revue",27,"海辺みんく","#1c6b72"],["revue",28,"森保クイナ","#f0d060"],["revue",29,"柳小春","#2f9fa8"],["revue",30,"南風涼","#5fd0d8"],["revue",31,"穂波氷雨","#1c6b72"],["revue",32,"える","#e8b84a"]]},
  {title:"Fly Me to the Star", ver:"スタァライト九九組", file:'Fly Me to the Star', subs:'Fly Me to the Star.srt', fill:'assets/ref/revue/fly-me-to-the-star.json',
   theme:'revue', art:'revue', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"少女☆歌劇 レヴュースタァライト", tv:"少女☆歌劇 レヴュースタァライト", kicker:"ED",
   category:{"kind":"anime","label":"少女☆歌劇 レヴュースタァライト"}, cast:[["revue",0,"愛城華恋","#c8202f"],["revue",1,"神楽ひかり","#e24a52"],["revue",2,"露崎まひる","#a31726"],["revue",3,"西條クロディーヌ","#ef6f72"],["revue",4,"天堂真矢","#8d1220"],["revue",5,"星見純那","#c8202f"],["revue",6,"大場なな","#e24a52"],["revue",7,"石動双葉","#a31726"],["revue",8,"花柳香子","#ef6f72"],["revue",9,"巴珠緒","#2f5fa8"],["revue",10,"音無いちえ","#4b86d8"],["revue",11,"夢大路文","#1d3c70"],["revue",12,"秋風塁","#6fa3e0"],["revue",13,"田中ゆゆ子","#16305c"],["revue",14,"大月あるる","#3f9e6a"],["revue",15,"叶美空","#63c48c"],["revue",16,"野々宮ララフィン","#256a46"],["revue",17,"恵比寿つかさ","#7fd6a8"],["revue",18,"胡蝶静羽","#1c5237"],["revue",19,"雪代晶","#8a5cd6"],["revue",20,"鳳ミチル","#b48ae8"],["revue",21,"リュウ・メイファン","#5d3aa0"],["revue",22,"夢大路栞","#d4b24a"],["revue",23,"鶴姫やちよ","#6f45b8"],["revue",24,"高千穂ステラ","#e8b84a"],["revue",25,"大賀美詩呂","#2f9fa8"],["revue",26,"小鳩良子","#5fd0d8"],["revue",27,"海辺みんく","#1c6b72"],["revue",28,"森保クイナ","#f0d060"],["revue",29,"柳小春","#2f9fa8"],["revue",30,"南風涼","#5fd0d8"],["revue",31,"穂波氷雨","#1c6b72"],["revue",32,"える","#e8b84a"]]},
  {title:"-Star Divine- フィナーレ", ver:"愛城華恋・神楽ひかり・天堂真矢・西條クロディーヌ", file:'star-divine-finale', subs:'star-divine-finale.srt', fill:'assets/ref/revue/star-divine.json',
   theme:'revue', art:'revue', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"少女☆歌劇 レヴュースタァライト", tv:"少女☆歌劇 レヴュースタァライト", kicker:"第10話挿入歌",
   category:{"kind":"anime","label":"少女☆歌劇 レヴュースタァライト"}, cast:[["revue",0,"愛城華恋","#c8202f"],["revue",1,"神楽ひかり","#e24a52"],["revue",4,"天堂真矢","#8d1220"],["revue",3,"西條クロディーヌ","#ef6f72"]]},
  {title:"全力少年", originalArtist:"スキマスイッチ", ver:"TwinCrew", file:'全力少年', subs:'全力少年.srt', fill:'assets/ref/hachinai/zenryokushonen.json',
   theme:'sunrise', art:'twincrew', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"八月のシンデレラナイン", tv:"八月のシンデレラナイン", kicker:"專輯「ground no koe」",
   sectionFix:[{from:20,to:24,label:'CHORUS'}],
   category:{"kind":"game","label":"八月のシンデレラナイン"}, cast:[["twincrew",0,"神宮寺小也香","#4c60ae"],["twincrew",1,"牧野花","#dd5375"]]},
  {title:"Chance! & Revenge!", originalArtist:"安月名莉子", ver:"安月名莉子", file:'chance-revenge', subs:'chance-revenge.srt', fill:'assets/ref/osamake/chance-revenge.json',
   theme:'osamake', art:'osamake', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"幼なじみが絶対に負けないラブコメ", tv:"幼なじみが絶対に負けないラブコメ", kicker:"OP",
   sectionFix:[{from:54,to:60,label:'A-MELO'},{from:71,to:74,label:'CHORUS'}],
   category:{"kind":"anime","label":"幼なじみが絶対に負けないラブコメ"}, cast:[["osamake",0,"丸末晴","#4c60ae"],["osamake",1,"志田黒羽","#dd5375"],["osamake",2,"可知白草","#307183"],["osamake",3,"桃坂真理愛","#b8822c"],["osamake",4,"甲斐哲彦","#775fa3"]]},
  {title:"スプリングルズ・サワークリーム", originalArtist:"伊東歌詞太郎", ver:"伊東歌詞太郎", file:'スプリングルズ・サワークリーム', subs:'スプリングルズ・サワークリーム.srt', fill:'assets/ref/osamake/springrings.json',
   theme:'osamake', art:'osamake', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"幼なじみが絶対に負けないラブコメ", tv:"幼なじみが絶対に負けないラブコメ", kicker:"挿入歌",
   sectionFix:[{from:7,to:15,label:'CHORUS'}],
   category:{"kind":"anime","label":"幼なじみが絶対に負けないラブコメ"}, cast:[["osamake",0,"丸末晴","#4c60ae"],["osamake",1,"志田黒羽","#dd5375"],["osamake",2,"可知白草","#307183"],["osamake",3,"桃坂真理愛","#b8822c"],["osamake",4,"甲斐哲彦","#775fa3"]]},
  {title:"戦略的で予測不能なラブコメディのエンディング曲", ver:"志田黒羽（水瀬いのり）・可知白草（佐倉綾音）", file:'osamake-ed', subs:'osamake-ed.srt', fill:'assets/ref/osamake/osamake-ed.json',
   theme:'osamakeED', art:'osamakeED', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"幼なじみが絶対に負けないラブコメ", tv:"幼なじみが絶対に負けないラブコメ", kicker:"ED",
   category:{"kind":"anime","label":"幼なじみが絶対に負けないラブコメ"}, cast:[["osamake",1,"志田黒羽","#4c60ae"],["osamake",2,"可知白草","#dd5375"],["osamake",3,"桃坂真理愛","#307183"],["osamake",0,"丸末晴","#b8825c"]]},
  {title:"パラダイスSOS", ver:"志田黒羽（水瀬いのり）・可知白草（佐倉綾音）・桃坂真理愛（大西沙織）", file:'パラダイスSOS', subs:'パラダイスSOS.srt', fill:'assets/ref/osamake/paradise-sos.json',
   theme:'osamakeSOS', art:'osamakeSOS', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"幼なじみが絶対に負けないラブコメ", tv:"幼なじみが絶対に負けないラブコメ", kicker:"第9話挿入歌",
   sectionFix:[{from:13,to:14,label:'CHORUS'}],
   category:{"kind":"anime","label":"幼なじみが絶対に負けないラブコメ"}, cast:[["osamake",1,"志田黒羽","#4c60ae"],["osamake",2,"可知白草","#dd5375"],["osamake",3,"桃坂真理愛","#307183"]]},
  {title:"selfish", originalArtist:"安月名莉子", ver:"安月名莉子", file:'selfish', subs:'selfish.srt', fill:'assets/ref/mobseka/selfish.json',
   theme:'mobseka', art:'mobseka', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"乙女ゲー世界はモブに厳しい世界です", tv:"乙女ゲー世界はモブに厳しい世界です", kicker:"ED",
   sectionFix:[{from:9,to:15,label:'CHORUS'},{from:31,to:31,label:'CHORUS'}],
   category:{"kind":"anime","label":"乙女ゲー世界はモブに厳しい世界です"}, cast:[["mobseka",0,"リオン・フォウ・バルトファルト","#4c60ae"],["mobseka",1,"オリヴィア","#c9a26a"],["mobseka",2,"アンジェリカ・ラファ・レッドグレイブ","#d9b45a"],["mobseka",3,"マリエ・フォウ・ラーファン","#dd5375"],["mobseka",4,"ユリウス・ラファ・ホルファート","#6f8fd0"],["mobseka",5,"ジルク・フィア・マーモリア","#4e9a6a"],["mobseka",6,"ブラッド・フォウ・フィールド","#8a5aa8"],["mobseka",7,"ルクシオン","#9fb6c8"],["mobseka",8,"クリス・フィア・アークライト","#b8823c"]]},
  {title:"喜劇", originalArtist:"星野源", ver:"星野源", file:'kigeki', subs:'kigeki.srt', fill:'assets/ref/forger/kigeki.json',
   theme:'kigeki', art:'forger', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"SPY×FAMILY", tv:"SPY×FAMILY", kicker:"ED",
   sectionFix:[{from:17,to:21,label:'CHORUS'},{from:61,to:61,label:'CHORUS'}],
   category:{"kind":"anime","label":"SPY×FAMILY"}, cast:[["forger",0,"ロイド・フォージャー","#4c60ae"],["forger",1,"ヨル・フォージャー","#dd5375"],["forger",2,"アーニャ・フォージャー","#307183"],["forger",3,"ボンド・フォージャー","#b8822c"]]},
  {title:"色彩", originalArtist:"yama", ver:"yama", file:'shikisai', subs:'shikisai.srt', fill:'assets/ref/spyfamily/shikisai.json',
   theme:'shikisai', art:'spyfamily', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"SPY×FAMILY", tv:"SPY×FAMILY", kicker:"第2クール ED",
   category:{"kind":"anime","label":"SPY×FAMILY"}, cast:[["spyfamily",0,"ロイド・フォージャー","#4c60ae"],["spyfamily",1,"アーニャ・フォージャー","#dd5375"],["spyfamily",2,"ヨル・フォージャー","#307183"],["spyfamily",3,"ユーリ・ブライア","#b8822c"]]},
  {title:"ドラマチック", originalArtist:"佐藤ミキ", ver:"佐藤ミキ", file:'dramatic', subs:'dramatic.srt', fill:'assets/ref/goddess-cafe/dramatic.json',
   theme:'goddess', art:'goddess', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"女神のカフェテラス", tv:"女神のカフェテラス", kicker:"ED",
   category:{"kind":"anime","label":"女神のカフェテラス"}, cast:[["goddess",0,"粕壁隼","#4c60ae"],["goddess",1,"小野白菊","#dd5375"],["goddess",2,"月島流星","#307183"],["goddess",3,"鶴河秋水","#b8822c"],["goddess",4,"鳳凰寺紅葉","#775fa3"],["goddess",5,"幕澤桜花","#c84456"],["goddess",6,"粕壁幸子","#4c60ae"],["goddess",7,"高崎舞乙","#dd5375"],["goddess",8,"千代田莉々歌","#307183"],["goddess",9,"宗谷萌美","#b8822c"],["goddess",10,"吉野碧流","#775fa3"],["goddess",11,"ヴァレンティーナ吾妻","#c84456"]]},
  {title:"なっちゃった！", originalArtist:"アーリオ・オーリオ・エ・ペペロンチーノ", ver:"アーリオ・オーリオ・エ・ペペロンチーノ", file:'natchatta', subs:'natchatta.srt', fill:'assets/ref/goddess-cafe/natchatta.json',
   theme:'goddess', art:'goddess', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"女神のカフェテラス", tv:"女神のカフェテラス", kicker:"第2期 ED",
   category:{"kind":"anime","label":"女神のカフェテラス"}, cast:[["goddess",0,"粕壁隼","#4c60ae"],["goddess",1,"小野白菊","#dd5375"],["goddess",2,"月島流星","#307183"],["goddess",3,"鶴河秋水","#b8822c"],["goddess",4,"鳳凰寺紅葉","#775fa3"],["goddess",5,"幕澤桜花","#c84456"],["goddess",6,"粕壁幸子","#4c60ae"],["goddess",7,"高崎舞乙","#dd5375"],["goddess",8,"千代田莉々歌","#307183"],["goddess",9,"宗谷萌美","#b8822c"],["goddess",10,"吉野碧流","#775fa3"],["goddess",11,"ヴァレンティーナ吾妻","#c84456"]]},
  {title:"soldier game", originalArtist:"西木野真姫・園田海未・絢瀬絵里", ver:"rufome（にじさんじ）", file:'soldier-game', subs:'soldier-game.srt', fill:'assets/ref/rufome/soldier-game.json',
   theme:'soldier', art:'rufome', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"ラブライブ！", kicker:"歌ってみた",
   category:{"kind":"anime","label":"ラブライブ！"}, cast:[["rufome",0,"五十嵐梨花","#4c60ae"],["rufome",1,"倉持みると","#dd5375"],["rufome",2,"ソフィア・ヴァレンタイン","#307183"]]},
  {title:"雨上がりのミライ", originalArtist:"百瑠璃せいらん＆夢羽ヒメ＆庭咲ぴよ＆千鳥ひな", ver:"百瑠璃せいらん＆夢羽ヒメ＆庭咲ぴよ＆千鳥ひな", file:'ameagari', subs:'ameagari.srt', fill:'assets/ref/ameagari/ameagari.json',
   theme:'wind', art:'ameagari', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"百瑠璃せいらん＆夢羽ヒメ＆庭咲ぴよ＆千鳥ひな", kicker:"オリジナルMV",
   sectionFix:[{from:0,to:3,label:'CHORUS'},{from:18,to:20,label:'CHORUS'}],
   category:{"kind":"artist","label":"百瑠璃せいらん＆夢羽ヒメ＆庭咲ぴよ＆千鳥ひな"}, cast:[["ameagari",0,"百瑠璃せいらん","#4c60ae"],["ameagari",1,"千鳥ひな","#dd5375"],["ameagari",2,"庭咲ぴよ","#b8822c"],["ameagari",3,"夢羽ヒメ","#307183"]]},
  {title:"舞台少女心得", ver:"スタァライト九九組", file:'舞台少女心得', subs:'舞台少女心得.srt', fill:'assets/ref/revue/shoujo-kokoroe.json',
   theme:'revue', art:'revue', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"少女☆歌劇 レヴュースタァライト", tv:"少女☆歌劇 レヴュースタァライト", kicker:"第11話幕間",
   category:{"kind":"anime","label":"少女☆歌劇 レヴュースタァライト"}, cast:[["revue",0,"愛城華恋","#c8202f"],["revue",1,"神楽ひかり","#e24a52"],["revue",2,"露崎まひる","#a31726"],["revue",3,"西條クロディーヌ","#ef6f72"],["revue",4,"天堂真矢","#8d1220"],["revue",5,"星見純那","#c8202f"],["revue",6,"大場なな","#e24a52"],["revue",7,"石動双葉","#a31726"],["revue",8,"花柳香子","#ef6f72"],["revue",9,"巴珠緒","#2f5fa8"],["revue",10,"音無いちえ","#4b86d8"],["revue",11,"夢大路文","#1d3c70"],["revue",12,"秋風塁","#6fa3e0"],["revue",13,"田中ゆゆ子","#16305c"],["revue",14,"大月あるる","#3f9e6a"],["revue",15,"叶美空","#63c48c"],["revue",16,"野々宮ララフィン","#256a46"],["revue",17,"恵比寿つかさ","#7fd6a8"],["revue",18,"胡蝶静羽","#1c5237"],["revue",19,"雪代晶","#8a5cd6"],["revue",20,"鳳ミチル","#b48ae8"],["revue",21,"リュウ・メイファン","#5d3aa0"],["revue",22,"夢大路栞","#d4b24a"],["revue",23,"鶴姫やちよ","#6f45b8"],["revue",24,"高千穂ステラ","#e8b84a"],["revue",25,"大賀美詩呂","#2f9fa8"],["revue",26,"小鳩良子","#5fd0d8"],["revue",27,"海辺みんく","#1c6b72"],["revue",28,"森保クイナ","#f0d060"],["revue",29,"柳小春","#2f9fa8"],["revue",30,"南風涼","#5fd0d8"],["revue",31,"穂波氷雨","#1c6b72"],["revue",32,"える","#e8b84a"]]},
  {title:"Enter", originalArtist:"零", ver:"零", file:'Enter', subs:'Enter.srt', fill:'assets/ref/aparank/enter.json',
   theme:'aparank', art:'aparank', lead:0, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"Aランクパーティを離脱した俺は、元教え子たちと迷宮深部を目指す。", tv:"Aランクパーティを離脱した俺は、元教え子たちと迷宮深部を目指す。", kicker:"OP",
   category:{"kind":"anime","label":"Aランクパーティを離脱した俺は、元教え子たちと迷宮深部を目指す。"}, cast:[["aparank",0,"ユーク","#3f9e6a"],["aparank",1,"マリナ","#63c48c"],["aparank",2,"シルク","#256a46"],["aparank",3,"レイン","#7fd6a8"],["aparank",4,"ネネ","#1c5237"],["aparank",5,"ジェミー","#c84456"],["aparank",6,"ニーベルン","#e8b84a"],["aparank",7,"サイモン","#4c6070"],["aparank",8,"バリー","#6f8598"],["aparank",9,"カミラ","#38434f"],["aparank",10,"ベンウッド","#7f5fa3"],["aparank",11,"ママル","#9d84bd"],["aparank",12,"サーガ","#8fa3b3"],["aparank",13,"ロゥゲ","#5d4276"],["aparank",14,"マニエラ","#b9a3d1"],["aparank",15,"マストマ","#c8963c"],["aparank",16,"ビンセント五世","#e0b45f"],["aparank",17,"キャメラット君","#e07fa8"],["aparank",18,"セルフィーちゃん","#f2a3c3"],["aparank",19,"レディ・ペルセポネ","#8b5fbf"]]},
  {title:"Treasure Chest", originalArtist:"田中有紀", ver:"ニーベルン（田中有紀）", file:'Treasure Chest', subs:'Treasure Chest.srt', fill:'assets/ref/aparank/treasure-chest.json',
   theme:'aparank', art:'aparank', lead:6, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"Aランクパーティを離脱した俺は、元教え子たちと迷宮深部を目指す。", tv:"Aランクパーティを離脱した俺は、元教え子たちと迷宮深部を目指す。", kicker:"第1部ED",
   category:{"kind":"anime","label":"Aランクパーティを離脱した俺は、元教え子たちと迷宮深部を目指す。"}, cast:[["aparank",0,"ユーク","#3f9e6a"],["aparank",1,"マリナ","#63c48c"],["aparank",2,"シルク","#256a46"],["aparank",3,"レイン","#7fd6a8"],["aparank",4,"ネネ","#1c5237"],["aparank",5,"ジェミー","#c84456"],["aparank",6,"ニーベルン","#e8b84a"],["aparank",7,"サイモン","#4c6070"],["aparank",8,"バリー","#6f8598"],["aparank",9,"カミラ","#38434f"],["aparank",10,"ベンウッド","#7f5fa3"],["aparank",11,"ママル","#9d84bd"],["aparank",12,"サーガ","#8fa3b3"],["aparank",13,"ロゥゲ","#5d4276"],["aparank",14,"マニエラ","#b9a3d1"],["aparank",15,"マストマ","#c8963c"],["aparank",16,"ビンセント五世","#e0b45f"],["aparank",17,"キャメラット君","#e07fa8"],["aparank",18,"セルフィーちゃん","#f2a3c3"],["aparank",19,"レディ・ペルセポネ","#8b5fbf"]]},
  {title:"MIRROR", originalArtist:"田中有紀", ver:"ニーベルン（田中有紀）", file:'MIRROR', subs:'MIRROR.srt', fill:'assets/ref/aparank/mirror.json',
   theme:'aparank', art:'aparank', lead:6, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"Aランクパーティを離脱した俺は、元教え子たちと迷宮深部を目指す。", tv:"Aランクパーティを離脱した俺は、元教え子たちと迷宮深部を目指す。", kicker:"第2部ED",
   category:{"kind":"anime","label":"Aランクパーティを離脱した俺は、元教え子たちと迷宮深部を目指す。"}, cast:[["aparank",0,"ユーク","#3f9e6a"],["aparank",1,"マリナ","#63c48c"],["aparank",2,"シルク","#256a46"],["aparank",3,"レイン","#7fd6a8"],["aparank",4,"ネネ","#1c5237"],["aparank",5,"ジェミー","#c84456"],["aparank",6,"ニーベルン","#e8b84a"],["aparank",7,"サイモン","#4c6070"],["aparank",8,"バリー","#6f8598"],["aparank",9,"カミラ","#38434f"],["aparank",10,"ベンウッド","#7f5fa3"],["aparank",11,"ママル","#9d84bd"],["aparank",12,"サーガ","#8fa3b3"],["aparank",13,"ロゥゲ","#5d4276"],["aparank",14,"マニエラ","#b9a3d1"],["aparank",15,"マストマ","#c8963c"],["aparank",16,"ビンセント五世","#e0b45f"],["aparank",17,"キャメラット君","#e07fa8"],["aparank",18,"セルフィーちゃん","#f2a3c3"],["aparank",19,"レディ・ペルセポネ","#8b5fbf"]]},
  {title:"Tapestry", originalArtist:"田中有紀", ver:"ニーベルン（田中有紀）", file:'Tapestry', subs:'Tapestry.srt', fill:'assets/ref/aparank/tapestry.json',
   theme:'aparank', art:'aparank', lead:6, noBike:true, photoAspect:1.36, featureVocals:true, outroMontage:true, series:"Aランクパーティを離脱した俺は、元教え子たちと迷宮深部を目指す。", tv:"Aランクパーティを離脱した俺は、元教え子たちと迷宮深部を目指す。", kicker:"第3部ED",
   category:{"kind":"anime","label":"Aランクパーティを離脱した俺は、元教え子たちと迷宮深部を目指す。"}, cast:[["aparank",0,"ユーク","#3f9e6a"],["aparank",1,"マリナ","#63c48c"],["aparank",2,"シルク","#256a46"],["aparank",3,"レイン","#7fd6a8"],["aparank",4,"ネネ","#1c5237"],["aparank",5,"ジェミー","#c84456"],["aparank",6,"ニーベルン","#e8b84a"],["aparank",7,"サイモン","#4c6070"],["aparank",8,"バリー","#6f8598"],["aparank",9,"カミラ","#38434f"],["aparank",10,"ベンウッド","#7f5fa3"],["aparank",11,"ママル","#9d84bd"],["aparank",12,"サーガ","#8fa3b3"],["aparank",13,"ロゥゲ","#5d4276"],["aparank",14,"マニエラ","#b9a3d1"],["aparank",15,"マストマ","#c8963c"],["aparank",16,"ビンセント五世","#e0b45f"],["aparank",17,"キャメラット君","#e07fa8"],["aparank",18,"セルフィーちゃん","#f2a3c3"],["aparank",19,"レディ・ペルセポネ","#8b5fbf"]]},
  {"title":"星の鼓動","originalArtist":"こはならむ","ver":"こはならむ","file":"hoshi-no-kodo","subs":"hoshi-no-kodo.srt","fill":"assets/ref/imouza/hoshi-no-kodo.json","theme":"wind","art":"imouza","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"友達の妹が俺にだけウザい","tv":"友達の妹が俺にだけウザい","kicker":"ED","category":{"kind":"anime","label":"友達の妹が俺にだけウザい"},"cast":[["imouza",0,"小日向彩羽","#4c60ae"],["imouza",1,"大星明照","#dd5375"],["imouza",2,"月ノ森真白","#307183"],["imouza",3,"小日向乙馬","#b8822c"],["imouza",4,"影石菫","#9250b4"]]},
  {"title":"浪漫飛行","originalArtist":"米米CLUB","ver":"八月のシンデレラナイン","file":"romantic-flight","subs":"romantic-flight.srt","fill":"assets/ref/romantic/romantic-flight.json","theme":"romantic","art":"hachinai","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"八月のシンデレラナイン","kicker":"Summer record","category":{"kind":"game","label":"八月のシンデレラナイン"},"cast":[["hachinai",0,"有原翼","#4c60ae"],["hachinai",1,"東雲龍","#dd5375"],["hachinai",2,"野崎夕姫","#307183"],["hachinai",3,"河北智恵","#b8822c"]]},
  {"title":"青春ライン","originalArtist":"いきものがかり","ver":"八月のシンデレラナイン","file":"seishun-line","subs":"seishun-line.srt","fill":"assets/ref/hachinai/seishun/seishun-line.json","theme":"summer","art":"hachinai","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"八月のシンデレラナイン","kicker":"Summer record","category":{"kind":"game","label":"八月のシンデレラナイン"},"cast":[["hachinai",0,"有原翼","#4c60ae"],["hachinai",1,"東雲龍","#dd5375"],["hachinai",2,"野崎夕姫","#307183"],["hachinai",3,"河北智恵","#b8822c"]]},
  {"title":"Thankful","originalArtist":"Sizuk feat.やなぎなぎ","ver":"Sizuk feat.やなぎなぎ","file":"egatae","subs":"egatae.srt","fill":"assets/ref/timings/Mii4tXPTwlI.json","theme":"sunrise","art":"egatae","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"笑顔のたえない職場です。","tv":"笑顔のたえない職場です。","kicker":"ED","category":{"kind":"anime","label":"笑顔のたえない職場です。"},"cast":[["egatae",0,"双見奈々","#4c60ae"],["egatae",1,"佐藤楓","#dd5375"],["egatae",2,"間瑞希","#307183"],["egatae",3,"梨田ありさ","#b8822c"],["egatae",4,"角館塔子","#9250b4"],["egatae",5,"浅倉栞","#47755d"],["egatae",6,"ねこのて","#4c60ae"],["egatae",7,"滝沢蓮","#dd5375"],["egatae",8,"立浪和歌子","#307183"],["egatae",9,"間柚希","#b8822c"],["egatae",10,"早池峰和","#9250b4"]]},
  {"title":"SOUVENIR","originalArtist":"BUMP OF CHICKEN","ver":"松永依織 カバー","file":"souvenir","subs":"souvenir.srt","fill":"assets/ref/timings/9PQOp_K30Ek.json","theme":"sunrise","art":"forger","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"SPY×FAMILY","tv":"SPY×FAMILY","kicker":"第2クール OP","category":{"kind":"anime","label":"SPY×FAMILY"},"cast":[["forger",0,"ロイド・フォージャー","#4c60ae"],["forger",1,"ヨル・フォージャー","#dd5375"],["forger",2,"アーニャ・フォージャー","#307183"],["forger",3,"ボンド・フォージャー","#b8822c"]]},
  {"title":"あいらびゅ♡","originalArtist":"HoneyWorks meets 水萌汐・火威灯・月見るな・日向春","ver":"水萌汐・火威灯・月見るな・日向春","file":"airabyu","subs":"airabyu.srt","fill":"assets/ref/osalove/airabyu.json","theme":"romantic","art":"osalove","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"幼馴染とはラブコメにならない","tv":"幼馴染とはラブコメにならない","kicker":"OP","category":{"kind":"anime","label":"幼馴染とはラブコメにならない"},"cast":[["osalove",0,"界世之介","#4c60ae"]]},
  {"title":"あまのじゃく","originalArtist":"小玉ひかり","ver":"小玉ひかり","file":"amanojaku","subs":"amanojaku.srt","fill":"assets/ref/osalove/amanojaku.json","theme":"wind","art":"osalove","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"幼馴染とはラブコメにならない","tv":"幼馴染とはラブコメにならない","kicker":"ED","category":{"kind":"anime","label":"幼馴染とはラブコメにならない"},"cast":[["osalove",0,"界世之介","#4c60ae"]]},
  {"title":"Paraglider","originalArtist":"石原夏織","ver":"石原夏織","file":"paraglider","subs":"paraglider.srt","fill":"assets/ref/yumemiru/paraglider.json","theme":"wind","art":"yumemiru","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"夢見る男子は現実主義者","tv":"夢見る男子は現実主義者","kicker":"OP","category":{"kind":"anime","label":"夢見る男子は現実主義者"},"cast":[["yumemiru",0,"佐城渉","#4c60ae"]]},
  {"title":"#夢は短し恋せよ乙女","originalArtist":"夏川愛華（CV：涼本あきほ）","ver":"夏川愛華（CV：涼本あきほ）","file":"yume-wa-mijikashi","subs":"yume-wa-mijikashi.srt","fill":"assets/ref/yumemiru/yume-wa-mijikashi.json","theme":"sunrise","art":"yumemiru","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"夢見る男子は現実主義者","tv":"夢見る男子は現実主義者","kicker":"ED","category":{"kind":"anime","label":"夢見る男子は現実主義者"},"cast":[["yumemiru",0,"佐城渉","#4c60ae"]]},
  {"title":"バタフライエフェクト","originalArtist":"私立恵比寿中学","ver":"私立恵比寿中学","file":"butterfly-effect","subs":"butterfly-effect.srt","fill":"assets/ref/nanana/butterfly-effect.json","theme":"butterfly","art":"nanana","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"龍ヶ嬢七々々の埋蔵金","tv":"龍ヶ嬢七々々の埋蔵金","kicker":"OP","category":{"kind":"anime","label":"龍ヶ嬢七々々の埋蔵金"},"cast":[["nanana",1,"龍ヶ嬢七々々","#e04a6a"],["nanana",0,"八真重護","#4c60ae"],["nanana",2,"壱級天災","#dd5375"],["nanana",3,"星埜ダルク","#307183"],["nanana",4,"唯我一心","#b8822c"],["nanana",5,"茨夕","#9250b4"],["nanana",6,"徒然影虎","#47755d"],["nanana",7,"不義雪姫","#4c60ae"],["nanana",8,"椴松鷲","#dd5375"],["nanana",9,"真幌肆季","#307183"],["nanana",10,"夢路百合香","#b8822c"],["nanana",11,"黒須参差","#9250b4"],["nanana",12,"辻深鉄之進","#47755d"],["nanana",13,"吉野咲希","#4c60ae"],["nanana",14,"戰場緋夜","#dd5375"]]},
  {"title":"微かな密かな確かなミライ","originalArtist":"スフィア","ver":"スフィア","file":"mokuka-michika-tashikana-mirai","subs":"mokuka-michika-tashikana-mirai.srt","fill":"assets/ref/nanana/mokuka-michika-tashikana-mirai.json","theme":"mirai","art":"nanana","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"龍ヶ嬢七々々の埋蔵金","tv":"龍ヶ嬢七々々の埋蔵金","kicker":"ED","category":{"kind":"anime","label":"龍ヶ嬢七々々の埋蔵金"},"cast":[["nanana",1,"龍ヶ嬢七々々","#e04a6a"],["nanana",0,"八真重護","#4c60ae"],["nanana",2,"壱級天災","#dd5375"],["nanana",3,"星埜ダルク","#307183"],["nanana",4,"唯我一心","#b8822c"],["nanana",7,"不義雪姫","#9250b4"]]},
  {"title":"夢を手に、戻れる場所もない日々を","originalArtist":"フランシュシュ","ver":"フランシュシュ","file":"yume-o-te-ni","subs":"yume-o-te-ni.srt","fill":"assets/ref/zls/yume-o-te-ni.json","theme":"twilight","art":"zls","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"ゾンビランドサガ リベンジ","tv":"ゾンビランドサガ リベンジ","kicker":"ED","category":{"kind":"anime","label":"ゾンビランドサガ リベンジ"},"cast":[["zls",0,"源さくら","#e05a7d"],["zls",1,"巽幸太郎","#8f8fa6"],["zls",2,"水野愛","#3b6ea8"],["zls",3,"二階堂サキ","#e0a13c"],["zls",4,"紺野純子","#7fa8c9"],["zls",5,"ゆうぎり","#c76a52"],["zls",6,"星川リリィ","#7f6ad6"]]},
  {"title":"アツクナレ","originalArtist":"フランシュシュ","ver":"フランシュシュ","file":"atsuku-nare","subs":"atsuku-nare.srt","fill":"assets/ref/zls/atsuku-nare.json","theme":"twilight","art":"zls","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"ゾンビランドサガ","tv":"ゾンビランドサガ","kicker":"挿入歌","category":{"kind":"anime","label":"ゾンビランドサガ"},"cast":[["zls",0,"源さくら","#e05a7d"],["zls",2,"水野愛","#3b6ea8"],["zls",3,"二階堂サキ","#e0a13c"],["zls",4,"紺野純子","#7fa8c9"],["zls",5,"ゆうぎり","#c76a52"],["zls",6,"星川リリィ","#7f6ad6"]]},
  {"title":"光へ","originalArtist":"フランシュシュ","ver":"フランシュシュ","file":"hikarie","subs":"hikarie.srt","fill":"assets/ref/zls/hikarie.json","theme":"sunrise","art":"zls","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"ゾンビランドサガ","tv":"ゾンビランドサガ","kicker":"ED","category":{"kind":"anime","label":"ゾンビランドサガ"},"cast":[["zls",0,"源さくら","#e05a7d"],["zls",3,"二階堂サキ","#e0a13c"],["zls",2,"水野愛","#3b6ea8"],["zls",4,"紺野純子","#7fa8c9"],["zls",5,"ゆうぎり","#c76a52"],["zls",6,"星川リリィ","#7f6ad6"]]},
  {"title":"目覚めRETURNER","originalArtist":"フランシュシュ","ver":"フランシュシュ","file":"mezame-returner","subs":"mezame-returner.srt","fill":"assets/ref/zls/mezame-returner.json","theme":"awaken","art":"zls","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"ゾンビランドサガ","tv":"ゾンビランドサガ","kicker":"第3話 挿入歌","category":{"kind":"anime","label":"ゾンビランドサガ"},"cast":[["zls",0,"源さくら","#e05a7d"],["zls",1,"巽幸太郎","#8f8fa6"],["zls",2,"水野愛","#3b6ea8"],["zls",3,"二階堂サキ","#e0a13c"],["zls",4,"紺野純子","#7fa8c9"],["zls",5,"ゆうぎり","#c76a52"],["zls",6,"星川リリィ","#7f6ad6"]]},
  {"title":"FANTASTIC LOVERS","originalArtist":"アイアンフリル","ver":"アイアンフリル","file":"fantastic-lovers","subs":"fantastic-lovers.srt","fill":"assets/ref/zls/fantastic-lovers.json","theme":"sunrise","art":"zls","lead":2,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"ゾンビランドサガ","tv":"ゾンビランドサガ","kicker":"第1話 挿入歌","category":{"kind":"anime","label":"ゾンビランドサガ"},"cast":[["zls",0,"源さくら","#e05a7d"],["zls",1,"巽幸太郎","#8f8fa6"],["zls",2,"水野愛","#3b6ea8"],["zls",3,"二階堂サキ","#e0a13c"],["zls",4,"紺野純子","#7fa8c9"],["zls",5,"ゆうぎり","#c76a52"],["zls",6,"星川リリィ","#7f6ad6"]]},
  {"title":"ゼリーフィッシュ","originalArtist":"アイアンフリル","ver":"アイアンフリル","file":"jellyfish","subs":"jellyfish.srt","fill":"assets/ref/zls/jellyfish.json","theme":"jelly","art":"zls","lead":2,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"ゾンビランドサガ","tv":"ゾンビランドサガ","kicker":"第7話 挿入歌","category":{"kind":"anime","label":"ゾンビランドサガ"},"cast":[["zls",2,"水野愛","#3b6ea8"],["zls",0,"源さくら","#e05a7d"],["zls",1,"巽幸太郎","#8f8fa6"],["zls",3,"二階堂サキ","#e0a13c"],["zls",4,"紺野純子","#7fa8c9"],["zls",5,"ゆうぎり","#c76a52"],["zls",6,"星川リリィ","#7f6ad6"]]},
  {"title":"特攻DANCE ～DAWN OF THE BAD～","originalArtist":"フランシュシュ","ver":"フランシュシュ","file":"tokkou-dance","subs":"tokkou-dance.srt","fill":"assets/ref/zls/tokkou-dance.json","theme":"tokkou","art":"zls","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"ゾンビランドサガ","tv":"ゾンビランドサガ","kicker":"第9話 挿入歌","category":{"kind":"anime","label":"ゾンビランドサガ"},"cast":[["zls",3,"二階堂サキ","#e0a13c"],["zls",0,"源さくら","#e05a7d"],["zls",1,"巽幸太郎","#8f8fa6"],["zls",2,"水野愛","#3b6ea8"],["zls",4,"紺野純子","#7fa8c9"],["zls",5,"ゆうぎり","#c76a52"],["zls",6,"星川リリィ","#7f6ad6"]]},
  {"title":"すきっちゃん！からチュッ","originalArtist":"フランシュシュ","ver":"フランシュシュ（佐賀県唐津市コラボ）","file":"sukitchan-karatsu","subs":"sukitchan-karatsu.srt","fill":"assets/ref/zls/sukitchan-karatsu.json","theme":"karatsu","art":"zls10","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"ゾンビランドサガ","tv":"ゾンビランドサガ","kicker":"佐賀県唐津市 スペシャルコラボソング","category":{"kind":"anime","label":"ゾンビランドサガ"},"cast":[["zls",0,"源さくら","#e05a7d"],["zls",1,"巽幸太郎","#8f8fa6"],["zls",2,"水野愛","#3b6ea8"],["zls",3,"二階堂サキ","#e0a13c"],["zls",4,"紺野純子","#7fa8c9"],["zls",5,"ゆうぎり","#c76a52"],["zls",6,"星川リリィ","#7f6ad6"],["zls",7,"山田たえ","#9d6bc0"],["zls",8,"警察官A","#6b7a8f"],["zls",9,"ロメロ","#4fa3a8"]]},
  {"title":"FLAGをはためかせろ","originalArtist":"フランシュシュ","ver":"フランシュシュ","file":"flag-wo-hatamekasero","subs":"flag-wo-hatamekasero.srt","fill":"assets/ref/zls/flag-wo-hatamekasero.json","theme":"flag","art":"zls","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"ゾンビランドサガ","tv":"ゾンビランドサガ","kicker":"第12話 挿入歌","category":{"kind":"anime","label":"ゾンビランドサガ"},"cast":[["zls",0,"源さくら","#e05a7d"],["zls",3,"二階堂サキ","#e0a13c"],["zls",1,"巽幸太郎","#8f8fa6"],["zls",2,"水野愛","#3b6ea8"],["zls",4,"紺野純子","#7fa8c9"],["zls",5,"ゆうぎり","#c76a52"],["zls",6,"星川リリィ","#7f6ad6"]]},
  {"title":"青春…サツバツ論！","originalArtist":"3年E組うた担","ver":"3年E組うた担（渚&茅野&業&磯貝&前原）","file":"satsubatsu-ron","subs":"satsubatsu-ron.srt","fill":"assets/ref/ansatsu/satsubatsu-ron.json","theme":"satsubatsu","art":"ansatsuOp","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"暗殺教室","tv":"暗殺教室 第1期","kicker":"OP","category":{"kind":"anime","label":"暗殺教室"},"cast":[["ansatsuOp",0,"潮田渚","#4c60ae"],["ansatsuOp",1,"茅野カエデ","#dd5375"],["ansatsuOp",2,"赤羽業","#307183"],["ansatsuOp",3,"磯貝悠馬","#b8822c"],["ansatsuOp",4,"前原陽斗","#9250b4"],["ansatsuOp",5,"殺せんせー","#f2c744"]]},
  {"title":"バイバイYESTERDAY","originalArtist":"3年E組うた担","ver":"3年E組うた担（渚&茅野&業&磯貝&前原）","file":"bye-bye-yesterday","subs":"bye-bye-yesterday.srt","fill":"assets/ref/ansatsu/bye-bye-yesterday.json","theme":"ansatsu","art":"ansatsu","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"暗殺教室","tv":"暗殺教室 第2期","kicker":"新OP","category":{"kind":"anime","label":"暗殺教室"},"cast":[["ansatsu",0,"潮田渚","#4c60ae"],["ansatsu",1,"茅野カエデ","#dd5375"],["ansatsu",2,"赤羽業","#307183"],["ansatsu",3,"磯貝悠馬","#b8822c"],["ansatsu",4,"前原陽斗","#9250b4"]]},
  {"title":"LOVE 2000","originalArtist":"八奈見杏菜（CV：遠野ひかる）","ver":"八奈見杏菜（CV：遠野ひかる）","file":"love2000","audio":"LOVE 2000.mp3","subs":"LOVE 2000.srt","fill":"assets/ref/makeine/love2000.json","theme":"makeine","art":"love2000","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"負けヒロインが多すぎる！","tv":"負けヒロインが多すぎる！","kicker":"ED1","category":{"kind":"anime","label":"負けヒロインが多すぎる！"},"cast":[["makeine",0,"八奈見杏菜","#4c60ae"]]},
  {"title":"CRAZY FOR YOU","originalArtist":"焼塩檸檬（CV：若山詩音）","ver":"焼塩檸檬（CV：若山詩音）","file":"crazy-for-you","subs":"crazy-for-you.srt","fill":"assets/ref/makeine/crazy-for-you.json","theme":"makeine","art":"makeine","lead":1,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"負けヒロインが多すぎる！","tv":"負けヒロインが多すぎる！","kicker":"ED2","category":{"kind":"anime","label":"負けヒロインが多すぎる！"},"cast":[["makeine",0,"八奈見杏菜","#4c60ae"],["makeine",1,"焼塩檸檬","#dd5375"],["makeine",2,"小鞠知花","#307183"]]},
  {"title":"feel my soul","originalArtist":"YUI","ver":"小鞠知花（CV：寺澤百花）","file":"feel-my-soul","subs":"feel-my-soul.srt","fill":"assets/ref/makeine/feel-my-soul.json","theme":"makeineSoul","art":"makeineSoul","lead":2,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"負けヒロインが多すぎる！","tv":"負けヒロインが多すぎる！","kicker":"ED3","category":{"kind":"anime","label":"負けヒロインが多すぎる！"},"cast":[["makeine",0,"八奈見杏菜","#4c60ae"],["makeine",1,"焼塩檸檬","#dd5375"],["makeine",2,"小鞠知花","#307183"]]},
  {"title":"優しさの理由","originalArtist":"ChouCho","ver":"ChouCho","file":"yasashisa-no-riyuu","subs":"yasashisa-no-riyuu.srt","fill":"assets/ref/kotenbu/yasashisa.json","theme":"notenki","art":"kotenbu","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"氷菓","tv":"氷菓","kicker":"OP","category":{"kind":"anime","label":"氷菓"},"cast":[["kotenbu",0,"折木奉太郎","#4c60ae"],["kotenbu",1,"千反田える","#dd5375"],["kotenbu",2,"福部里志","#b8822c"],["kotenbu",3,"伊原摩耶花","#307183"]]},
  {"title":"明日も","originalArtist":"SHISHAMO","ver":"小鞠知花（CV：寺澤百花）","file":"ashitamo","subs":"ashitamo.srt","fill":"assets/ref/makeine/ashitamo.json","theme":"makeine","art":"makeine","lead":2,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"負けヒロインが多すぎる！","tv":"負けヒロインが多すぎる！","kicker":"カバーソング","category":{"kind":"anime","label":"負けヒロインが多すぎる！"},"cast":[["makeine",0,"八奈見杏菜","#4c60ae"],["makeine",1,"焼塩檸檬","#dd5375"],["makeine",2,"小鞠知花","#307183"]]},
  {"title":"リルラ リルハ","originalArtist":"木村カエラ","ver":"八奈見杏菜（CV：遠野ひかる）","file":"rirura-riruha","subs":"rirura-riruha.srt","fill":"assets/ref/makeine/rirura-riruha.json","theme":"makeine","art":"makeine","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"負けヒロインが多すぎる！","tv":"負けヒロインが多すぎる！","kicker":"カバーソング","category":{"kind":"anime","label":"負けヒロインが多すぎる！"},"cast":[["makeine",0,"八奈見杏菜","#4c60ae"],["makeine",1,"焼塩檸檬","#dd5375"],["makeine",2,"小鞠知花","#307183"]]},
  {"title":"最上級にかわいいの！","originalArtist":"超ときめき♡宣伝部","ver":"八奈見杏菜・焼塩檸檬・小鞠知花","file":"saijoukyuuni-kawaiino","subs":"saijoukyuuni-kawaiino.srt","fill":"assets/ref/makeine/saijoukyuuni-kawaiino.json","theme":"makeine","art":"makeine","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"負けヒロインが多すぎる！","tv":"負けヒロインが多すぎる！","kicker":"カバーソング","category":{"kind":"anime","label":"負けヒロインが多すぎる！"},"cast":[["makeine",0,"八奈見杏菜","#4c60ae"],["makeine",1,"焼塩檸檬","#dd5375"],["makeine",2,"小鞠知花","#307183"]]},
  {"title":"BREEEEZE GIRL","originalArtist":"Base Ball Bear","ver":"焼塩檸檬（CV：若山詩音）","file":"breeeeze-girl","subs":"breeeeze-girl.srt","fill":"assets/ref/makeine/breeeeze-girl.json","theme":"makeine","art":"makeine","lead":1,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"負けヒロインが多すぎる！","tv":"負けヒロインが多すぎる！","kicker":"カバーソング","category":{"kind":"anime","label":"負けヒロインが多すぎる！"},"cast":[["makeine",0,"八奈見杏菜","#4c60ae"],["makeine",1,"焼塩檸檬","#dd5375"],["makeine",2,"小鞠知花","#307183"]]},
  // 上を向いて歩こう：坂本九 1961 年的原曲，午前二時のねむ 的 AI 伴奏封面。
  // MV 的插畫是 MidJourney 畫的粉紅髮女孩，切圖後當成封面少女。
  {"title":"上を向いて歩こう","originalArtist":"坂本九","ver":"午前二時のねむ ver.","file":"上を向いて歩こう","audio":"上を向いて歩こう covered by 午前二時のねむ.mp3","subs":"上を向いて歩こう covered by 午前二時のねむ.srt","fill":"assets/ref/timings/nemu-sukiyaki.json","theme":"sukiyaki","art":"nemu","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"午前二時のねむ","tv":"坂本九 原曲（1961）","kicker":"AI COVER · 昭和歌謡 名曲","category":{"kind":"artist","label":"午前二時のねむ"},"cast":[["nemu",0,"封面少女","#f2a3c0"]]},

  {"title":"Love? Reason why!!","originalArtist":"鈴木このみ","ver":"鈴木このみ","file":"love-reason-why","subs":"love-reason-why.srt","fill":"assets/ref/loveflops/love-reason-why.json","theme":"loveflops","art":"loveflops","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"恋愛フロップス","tv":"恋愛フロップス","kicker":"OP","category":{"kind":"anime","label":"恋愛フロップス"},"cast":[["loveflops",0,"和泉沢愛生","#7a5bb5"],["loveflops",1,"アメリア・アーヴィング","#e8457a"],["loveflops",2,"イリーナ・イリューヒナ","#b9b6dc"],["loveflops",3,"バイ・モンファ","#2f9e63"],["loveflops",4,"カリン・イステル","#e9a23b"]]},
  {"title":"Flop Around","originalArtist":"和泉沢愛生・アメリア・アーヴィング・イリーナ・イリューヒナ・バイ・モンファ・カリン・イステル","ver":"和泉沢愛生（CV：伊藤美来）・アメリア・アーヴィング（CV：竹達彩奈）・イリーナ・イリューヒナ（CV：高橋李依）・バイ・モンファ（CV：金元寿子）・カリン・イステル（CV：高野麻里佳）","file":"flop-around","subs":"flop-around.srt","fill":"assets/ref/loveflops/flop-around.json","theme":"loveflops","art":"loveflops","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"恋愛フロップス","tv":"恋愛フロップス","kicker":"ED","category":{"kind":"anime","label":"恋愛フロップス"},"cast":[["loveflops",0,"和泉沢愛生","#7a5bb5"],["loveflops",1,"アメリア・アーヴィング","#e8457a"],["loveflops",2,"イリーナ・イリューヒナ","#b9b6dc"],["loveflops",3,"バイ・モンファ","#2f9e63"],["loveflops",4,"カリン・イステル","#e9a23b"]]},
  {"title":"lost in the white","originalArtist":"井澤愛（CV：伊藤美来）","ver":"井澤愛（CV：伊藤美来）","file":"lost-in-the-white","subs":"lost-in-the-white.srt","fill":"assets/ref/loveflops/lost-in-the-white.json","theme":"loveflopsWhite","art":"loveflopsWhite","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"恋愛フロップス","tv":"恋愛フロップス","kicker":"ED2","category":{"kind":"anime","label":"恋愛フロップス"},"cast":[["loveflops",0,"和泉沢愛生","#7a5bb5"],["loveflops",1,"アメリア・アーヴィング","#e8457a"],["loveflops",2,"イリーナ・イリューヒナ","#b9b6dc"],["loveflops",3,"バイ・モンファ","#2f9e63"],["loveflops",4,"カリン・イステル","#e9a23b"]]},
  {"title":"With You","originalArtist":"井澤愛（CV：伊藤美来）","ver":"井澤愛（CV：伊藤美来）","file":"with-you","subs":"with-you.srt","fill":"assets/ref/loveflops/with-you.json","theme":"loveflopsWhite","art":"loveflopsWhite","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"恋愛フロップス","tv":"恋愛フロップス","kicker":"第12話挿入歌","category":{"kind":"anime","label":"恋愛フロップス"},"cast":[["loveflops",0,"和泉沢愛生","#7a5bb5"],["loveflops",1,"アメリア・アーヴィング","#e8457a"],["loveflops",2,"イリーナ・イリューヒナ","#b9b6dc"],["loveflops",3,"バイ・モンファ","#2f9e63"],["loveflops",4,"カリン・イステル","#e9a23b"]]},
  {"title":"楽しきトキメキ","originalArtist":"にゅーろん★くりぃむそふと","ver":"にゅーろん★くりぃむそふと","file":"tanoshiki-tokimeki","subs":"tanoshiki-tokimeki.srt","fill":"assets/ref/girlfriend/tanoshiki-tokimeki.json","theme":"girlfriend","art":"girlfriend","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"ガールフレンド（仮）","tv":"ガールフレンド（仮）","kicker":"OP","category":{"kind":"anime","label":"ガールフレンド（仮）"},"cast":[["girlfriend",0,"椎名心実","#b5623c"],["girlfriend",1,"櫻井明音","#e2732f"],["girlfriend",2,"村上文緒","#8f86c9"],["girlfriend",3,"クロエ・ルメール","#e8b23a"],["girlfriend",4,"望月エレナ","#e86a9a"]]},
  {"title":"進化系Girl","originalArtist":"にゅーろん★くりぃむそふと","ver":"にゅーろん★くりぃむそふと","file":"shinka-kei-girl","subs":"shinka-kei-girl.srt","fill":"assets/ref/girlfriend/shinka-kei-girl.json","theme":"girlfriendShinka","art":"girlfriendShinka","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"ガールフレンド（仮）","tv":"ガールフレンド（仮）","kicker":"第9話ED","category":{"kind":"anime","label":"ガールフレンド（仮）"},"cast":[["girlfriend",0,"椎名心実","#b5623c"],["girlfriend",1,"櫻井明音","#e2732f"],["girlfriend",2,"村上文緒","#8f86c9"],["girlfriend",3,"クロエ・ルメール","#e8b23a"],["girlfriend",4,"望月エレナ","#e86a9a"]]},
  {"title":"はれるかなぁ","originalArtist":"椎名心実（CV：佐藤聡美）","ver":"椎名心実（CV：佐藤聡美）","file":"hareru-kanaa","subs":"hareru-kanaa.srt","fill":"assets/ref/girlfriend/hareru-kanaa.json","theme":"girlfriendHare","art":"girlfriend","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"ガールフレンド（仮）","tv":"ガールフレンド（仮）","kicker":"ED","category":{"kind":"anime","label":"ガールフレンド（仮）"},"cast":[["girlfriend",0,"椎名心実","#b5623c"],["girlfriend",1,"櫻井明音","#e2732f"],["girlfriend",2,"村上文緒","#8f86c9"],["girlfriend",3,"クロエ・ルメール","#e8b23a"],["girlfriend",4,"望月エレナ","#e86a9a"]]},
  {"title":"爆竜戦隊アバレンジャー","originalArtist":"遠藤正明","ver":"初瀬川岬×神代銀河","file":"abaranger","audio":"abaranger.mp3","subs":"abaranger.srt","fill":"assets/ref/abaranger/abaranger.json","theme":"rpg","art":"dinoRock","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"爆竜戦隊アバレンジャー","tv":"爆竜戦隊アバレンジャー","kicker":"OP カバー","category":{"kind":"anime","label":"爆竜戦隊アバレンジャー"},"cast":[["dinoRock",0,"爆竜ギタリスト","#c23b2b"]]},
  {"title":"明日でいいから","originalArtist":"Happy Clover","ver":"Happy Clover","file":"ashitadeiikara-happy-clover","audio":"ashitadeiikara-happy-clover.mp3","subs":"ashitadeiikara-happy-clover.srt","fill":"assets/ref/timings/ashitadeiikara-happy-clover.json","theme":"sunrise","art":"clover","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"あんハピ♪","tv":"あんハピ♪","kicker":"ED","category":{"kind":"anime","label":"あんハピ♪"},"cast":[["clover",0,"クローバーの歌姫","#388954"]]},
  {"title":"CHANGE!!!!","originalArtist":"765PRO ALLSTARS","ver":"蓮ノ空女学院スクールアイドルクラブ","file":"change-hasunosora","audio":"change-hasunosora.mp3","subs":"change-hasunosora.srt","fill":"assets/ref/timings/change-hasunosora.json","theme":"summer","art":"hasunosora","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"蓮ノ空女学院スクールアイドルクラブ","kicker":"カバー","category":{"kind":"game","label":"蓮ノ空女学院スクールアイドルクラブ"},"cast":[["hasunosora",0,"日野下花帆","#4c60ae"],["hasunosora",1,"乙宗梢","#dd5375"],["hasunosora",2,"百生吟子","#307183"],["hasunosora",3,"村野さやか","#b8822c"],["hasunosora",4,"夕霧綴理","#9250b4"],["hasunosora",5,"徒町小鈴","#47755d"],["hasunosora",6,"大沢瑠璃乃","#4c60ae"],["hasunosora",7,"藤島慈","#dd5375"],["hasunosora",8,"安養寺姫芽","#307183"]]},
  {"title":"changes","originalArtist":"Base Ball Bear","ver":"Base Ball Bear","file":"changes","audio":"changes.mp3","subs":"changes.srt","fill":"assets/ref/timings/changes.json","theme":"wind","art":"toshokan","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"図書館戦争","tv":"図書館戦争","kicker":"ED","category":{"kind":"anime","label":"図書館戦争"},"cast":[["toshokan",0,"笠原郁","#4c60ae"],["toshokan",1,"柴崎麻子","#dd5375"],["toshokan",2,"玄田竜助","#307183"],["toshokan",3,"小牧幹久","#b8822c"],["toshokan",4,"堂上篤","#9250b4"],["toshokan",5,"手塚光","#47755d"]]},
  {"title":"ムリムリ進化論","originalArtist":"ナナヲアカリ","ver":"ナナヲアカリ","file":"muri-muri-evolution","audio":"flirtflirt.mp3","subs":"muri-muri-evolution.srt","fill":"assets/ref/timings/muri-muri-evolution.json","theme":"romantic","art":"watanare","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"わたしが恋人になれるわけないじゃん、ムリムリ！","tv":"わたしが恋人になれるわけないじゃん、ムリムリ！","kicker":"OP","category":{"kind":"anime","label":"わたしが恋人になれるわけないじゃん、ムリムリ！"},"cast":[["watanare",0,"甘織れな子","#4c60ae"],["watanare",1,"王塚真唯","#dd5375"],["watanare",2,"瀬名紫陽花","#307183"],["watanare",3,"琴紗月","#b8822c"],["watanare",4,"小柳香穂","#9250b4"]]},
  {"title":"不完全燃焼","originalArtist":"石川智晶","ver":"凪原涼菜 カバー","file":"fukanzen-nensho","audio":"fukanzen-nensho.mp3","subs":"fukanzen-nensho.srt","fill":"assets/ref/timings/fukanzen-nensho.json","theme":"twilight","art":"kamisama","lead":1,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"神様ドォルズ","tv":"神様ドォルズ","kicker":"OP カバー","category":{"kind":"anime","label":"神様ドォルズ"},"cast":[["kamisama",0,"枸雅匡平","#4c60ae"],["kamisama",1,"枸雅詩緒","#dd5375"],["kamisama",2,"史場日々乃","#307183"],["kamisama",3,"枸雅阿幾","#b8822c"],["kamisama",4,"日向勾司朗","#9250b4"],["kamisama",5,"桐生","#47755d"],["kamisama",6,"空張久羽子","#4c60ae"],["kamisama",7,"日向まひる","#dd5375"]]},
  {"title":"ぐろーりーぐろーいん☆DAYS","originalArtist":"ミルキィホームズ","ver":"ミルキィホームズ","file":"guroori-gurooin-days","audio":"guroori-gurooin-days.mp3","subs":"guroori-gurooin-days.srt","fill":"assets/ref/milky/guroori-gurooin-days.json","theme":"sharara","art":"milky","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"探偵オペラ ミルキィホームズ","tv":"探偵オペラ ミルキィホームズ","kicker":"ふたりはミルキィホームズ OP","category":{"kind":"anime","label":"探偵オペラ ミルキィホームズ"},"cast":[["milky",0,"シャーロック・シェリンフォード","#c94087"],["milky",1,"エルキュール・バートン","#42884d"],["milky",2,"譲崎ネロ","#d78925"],["milky",3,"コーデリア・グラウカ","#4c78ae"]]},
  {"title":"はかりたい好感度","originalArtist":"千歳茉莉花（CV：内田真礼）","ver":"千歳茉莉花（CV：内田真礼）","file":"hakari-tai-koufido","audio":"hakari-tai-koufido.mp3","subs":"hakari-tai-koufido.srt","fill":"assets/ref/timings/hakari-tai-koufido.json","theme":"romantic","art":"marikowa","lead":1,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"茉莉花ちゃんの好感度はぶっ壊れている","tv":"茉莉花ちゃんの好感度はぶっ壊れている","kicker":"主題歌","category":{"kind":"anime","label":"茉莉花ちゃんの好感度はぶっ壊れている"},"cast":[["marikowa",0,"北見彼方","#4c60ae"],["marikowa",1,"千歳茉莉花","#dd5375"],["marikowa",2,"豊富紗雪","#307183"],["marikowa",3,"三笠心菜","#b8822c"],["marikowa",4,"日高新乃","#9250b4"]]},
  {"title":"ハッピーシンセサイザ","originalArtist":"EasyPop feat.巡音ルカ・GUMI","ver":"スリーズブーケ","file":"happy-synthesizer","audio":"happy-synthesizer.mp3","subs":"happy-synthesizer.srt","fill":"assets/ref/timings/happy-synthesizer.json","theme":"sunrise","art":"bouquet","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"蓮ノ空女学院スクールアイドルクラブ","kicker":"カバー","category":{"kind":"game","label":"蓮ノ空女学院スクールアイドルクラブ"},"cast":[["hasunosora",0,"日野下花帆","#4c60ae"],["hasunosora",1,"乙宗梢","#dd5375"],["hasunosora",2,"百生吟子","#307183"]]},
  {"title":"恋の魔法","originalArtist":"Orange blossom（青柳柑奈・藁園文花）","ver":"Orange blossom（青柳柑奈・藁園文花）","file":"koi-no-mahou","audio":"koi-no-mahou.mp3","subs":"koi-no-mahou.srt","fill":"assets/ref/koegoto/koi-no-mahou.json","theme":"romantic","art":"koe","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"こえでおしごと！","tv":"こえでおしごと！","kicker":"OP","category":{"kind":"anime","label":"こえでおしごと！"},"cast":[["koe",0,"青柳柑奈","#4c60ae"],["koe",1,"牧野小鳥","#dd5375"],["koe",2,"能家葉月","#307183"]]},
  {"title":"コンビニバイト feat.かぴ","originalArtist":"かぴ","ver":"かぴ","file":"konbini-baito","audio":"konbini-baito.mp3","subs":"konbini-baito.srt","fill":"assets/ref/konbini/konbini-baito.json","theme":"tsuki","art":"konbini","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"HoneyWorks","kicker":"HoneyWorks","category":{"kind":"artist","label":"HoneyWorks"},"cast":[["konbini",0,"コンビニ店員","#307183"]]},
  {"title":"ミチノチモシーキミノキモチ","originalArtist":"チモシー（CV：森永千才）","ver":"チモシー（CV：森永千才）","file":"michi-no-timothy-kimino-kimochi","audio":"michi-no-timothy-kimino-kimochi.mp3","subs":"michi-no-timothy-kimino-kimochi.srt","fill":"assets/ref/timings/michi-no-timothy-kimino-kimochi.json","theme":"rpg","art":"robotBunny","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"あんハピ♪","tv":"あんハピ♪","kicker":"キャラクターソング","category":{"kind":"anime","label":"あんハピ♪"},"cast":[["robotBunny",0,"ロボットうさぎ","#45769a"]]},
  {"title":"ミギヒダリ","originalArtist":"長瀬有花","ver":"長瀬有花","file":"migi-hidari","audio":"migi-hidari.mp3","subs":"migi-hidari.srt","fill":"assets/ref/timings/migi-hidari.json","theme":"shikisai","art":"nagase","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"長瀬有花","kicker":"長瀬有花","category":{"kind":"artist","label":"長瀬有花"},"cast":[["nagase",0,"長瀬有花","#4c60ae"]]},
  {"title":"ミルキィ A GO GO","originalArtist":"ミルキィホームズ","ver":"ミルキィホームズ","file":"milky-a-go-go","audio":"milky-a-go-go.mp3","subs":"milky-a-go-go.srt","fill":"assets/ref/timings/milky-a-go-go.json","theme":"romantic","art":"milky","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"探偵オペラ ミルキィホームズ","tv":"探偵オペラ ミルキィホームズ","kicker":"探偵歌劇 ミルキィホームズ TD OP","category":{"kind":"anime","label":"探偵オペラ ミルキィホームズ"},"cast":[["milky",0,"シャーロック・シェリンフォード","#c94087"],["milky",1,"エルキュール・バートン","#42884d"],["milky",2,"譲崎ネロ","#d78925"],["milky",3,"コーデリア・グラウカ","#4c78ae"]]},
  {"title":"ミラクルショッピング ～ドン・キホーテのテーマ～","originalArtist":"田中マイミ","ver":"みらくらぱーく！","file":"miracle-shopping","audio":"miracle-shopping.mp3","subs":"miracle-shopping.srt","fill":"assets/ref/timings/miracle-shopping.json","theme":"sharara","art":"mirapa","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"蓮ノ空女学院スクールアイドルクラブ","kicker":"カバー","category":{"kind":"game","label":"蓮ノ空女学院スクールアイドルクラブ"},"cast":[["hasunosora",6,"大沢瑠璃乃","#4c60ae"],["hasunosora",7,"藤島慈","#dd5375"],["hasunosora",8,"安養寺姫芽","#307183"]]},
  {"title":"ぴてぃぱてぃサバイバード","originalArtist":"ゲスかわ☆ガールズ","ver":"ゲスかわ☆ガールズ","file":"pitipati-survivor","audio":"pitipati-survivor.mp3","subs":"pitipati-survivor.srt","fill":"assets/ref/timings/pitipati-survivor.json","theme":"summer","art":"sabagebu","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"さばげぶっ！","tv":"さばげぶっ！","kicker":"ED","category":{"kind":"anime","label":"さばげぶっ！"},"cast":[["sabagebu",0,"園川モモカ","#4c60ae"],["sabagebu",1,"鳳美煌","#dd5375"],["sabagebu",2,"春日野うらら","#307183"],["sabagebu",3,"経堂麻耶","#b8822c"],["sabagebu",4,"豪徳寺かよ","#9250b4"],["sabagebu",5,"カモ","#47755d"],["sabagebu",6,"園川かず江","#4c60ae"],["sabagebu",7,"佐倉江那","#dd5375"],["sabagebu",8,"羽黒露世理亜","#307183"],["sabagebu",9,"石動やよい","#b8822c"],["sabagebu",10,"からあげ☆レモン","#9250b4"],["sabagebu",11,"ヤミー","#47755d"]]},
  {"title":"PUNCH☆MIND☆HAPPINESS","originalArtist":"Happy Clover","ver":"Happy Clover","file":"punch-mind-happiness","audio":"punch-mind-happiness.mp3","subs":"punch-mind-happiness.srt","fill":"assets/ref/timings/punch-mind-happiness.json","theme":"summer","art":"clover","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"あんハピ♪","tv":"あんハピ♪","kicker":"OP","category":{"kind":"anime","label":"あんハピ♪"},"cast":[["clover",0,"クローバーの歌姫","#388954"]]},
  {"title":"セイシュンビギナー！","originalArtist":"フェザーズ","ver":"フェザーズ","file":"seishun-beginner","audio":"seishun-beginner.mp3","subs":"seishun-beginner.srt","fill":"assets/ref/timings/seishun-beginner.json","theme":"wind","art":"feathers","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"探偵オペラ ミルキィホームズ","tv":"探偵オペラ ミルキィホームズ","kicker":"ふたりはミルキィホームズ ED","category":{"kind":"anime","label":"探偵オペラ ミルキィホームズ"},"cast":[["feathers",0,"常盤カズミ","#3475b7"],["feathers",1,"明神川アリス","#c64079"]],"centers":[0,1]},
  {"title":"Snow halation","originalArtist":"μ's","ver":"蓮ノ空女学院スクールアイドルクラブ","file":"snow-halation","audio":"snow-halation.mp3","subs":"snow-halation.srt","fill":"assets/ref/timings/snow-halation.json","theme":"sukiyaki","art":"hasunosora","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"蓮ノ空女学院スクールアイドルクラブ","kicker":"カバー","category":{"kind":"game","label":"蓮ノ空女学院スクールアイドルクラブ"},"cast":[["hasunosora",0,"日野下花帆","#4c60ae"],["hasunosora",1,"乙宗梢","#dd5375"],["hasunosora",2,"百生吟子","#307183"],["hasunosora",3,"村野さやか","#b8822c"],["hasunosora",4,"夕霧綴理","#9250b4"],["hasunosora",5,"徒町小鈴","#47755d"],["hasunosora",6,"大沢瑠璃乃","#4c60ae"],["hasunosora",7,"藤島慈","#dd5375"],["hasunosora",8,"安養寺姫芽","#307183"]]},
  {"title":"添い遂げYO-YO!!","originalArtist":"正蔵（CV：三木眞一郎）＆イネ（CV：能登麻美子）","ver":"正蔵（CV：三木眞一郎）＆イネ（CV：能登麻美子）","file":"soi-tosuge-yoyo","audio":"soi-tosuge-yoyo.mp3","subs":"soi-tosuge-yoyo.srt","fill":"assets/ref/timings/soi-tosuge-yoyo.json","theme":"sunrise","art":"orchard","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"じいさんばあさん若返る","tv":"じいさんばあさん若返る","kicker":"ED","category":{"kind":"anime","label":"じいさんばあさん若返る"},"cast":[["orchard",0,"りんご農家の夫","#416a8b"],["orchard",1,"りんご農家の妻","#ba5148"]],"centers":[0,1]},
  {"title":"大河よ共に泣いてくれ","originalArtist":"フランシュシュ","ver":"Poppin'Party カバー","file":"taiga-tomo-ni-naite-kure","audio":"taiga-tomo-ni-naite-kure.mp3","subs":"taiga-tomo-ni-naite-kure.srt","fill":"assets/ref/timings/taiga-tomo-ni-naite-kure.json","theme":"saga","art":"zls","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"ゾンビランドサガ リベンジ","tv":"ゾンビランドサガ リベンジ","kicker":"OP カバー","category":{"kind":"anime","label":"ゾンビランドサガ リベンジ"},"cast":[["zls",0,"源さくら","#4c60ae"],["zls",1,"巽幸太郎","#dd5375"],["zls",2,"水野愛","#307183"],["zls",3,"二階堂サキ","#b8822c"],["zls",4,"紺野純子","#9250b4"],["zls",5,"ゆうぎり","#47755d"],["zls",6,"星川リリィ","#4c60ae"]]},
  {"title":"トリセツ","originalArtist":"西野カナ","ver":"桜沢花音 カバー","file":"torisetsu","audio":"torisetsu.mp3","subs":"torisetsu.srt","fill":"assets/ref/torisetsu/torisetsu.json","theme":"romantic","art":"diary","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"桜沢花音","kicker":"カバー","category":{"kind":"artist","label":"桜沢花音"},"cast":[["diary",0,"日記の歌姫","#89538d"]]},
  {"title":"魚心くんソング","originalArtist":"ゆきのかばん","ver":"ゆきのかばん","file":"uogokoro-kun-song","audio":"uogokoro-kun-song.mp3","subs":"uogokoro-kun-song.srt","fill":"assets/ref/timings/uogokoro-kun-song.json","theme":"summer","art":"fishFest","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"普通の女子校生が【ろこどる】やってみた。","tv":"普通の女子校生が【ろこどる】やってみた。","kicker":"挿入歌","category":{"kind":"anime","label":"普通の女子校生が【ろこどる】やってみた。"},"cast":[["fishFest",0,"お魚まつりの歌姫","#168397"]]},
  {"title":"Whodunit night","originalArtist":"ミルキィホームズ","ver":"ミルキィホームズ","file":"whodunit-night","audio":"whodunit-night.mp3","subs":"whodunit-night.srt","fill":"assets/ref/timings/whodunit-night.json","theme":"twilight","art":"milky","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"探偵オペラ ミルキィホームズ","tv":"探偵オペラ ミルキィホームズ","kicker":"Alternative ONE","category":{"kind":"anime","label":"探偵オペラ ミルキィホームズ"},"cast":[["milky",0,"シャーロック・シェリンフォード","#c94087"],["milky",1,"エルキュール・バートン","#42884d"],["milky",2,"譲崎ネロ","#d78925"],["milky",3,"コーデリア・グラウカ","#4c78ae"]]},
  {"title":"まどろみの約束","originalArtist":"千反田える・伊原摩耶花","ver":"凪砂＆魅音モモキュ カバー","file":"madoromi-no-yakusoku","audio":"まどろみの約束 ⧸ 氷菓 cover by【凪砂 NAGISA、魅音モモキュ】.mp3","subs":"madoromi-no-yakusoku.srt","fill":"assets/ref/timings/madoromi-no-yakusoku.json","theme":"tsuki","art":"kotenbu","lead":1,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"氷菓","tv":"氷菓","kicker":"ED カバー","category":{"kind":"anime","label":"氷菓"},"cast":[["kotenbu",0,"折木奉太郎","#4c60ae"],["kotenbu",1,"千反田える","#dd5375"],["kotenbu",2,"福部里志","#307183"],["kotenbu",3,"伊原摩耶花","#b8822c"]]},
  {"title":"オー・シャンゼリゼ","originalArtist":"ジョー・ダッサン","ver":"午前二時のねむ ver.","file":"champs-elysees","audio":"オー・シャンゼリゼ covered by 午前二時のねむ.mp3","subs":"champs-elysees.srt","fill":"assets/ref/timings/champs-elysees.json","theme":"sukiyaki","art":"nemu","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"午前二時のねむ","kicker":"カバー","category":{"kind":"artist","label":"午前二時のねむ"},"cast":[["nemu",0,"封面少女","#4c60ae"]]},
  {"title":"始まりは君の空","originalArtist":"Liella!","ver":"DOLLCHESTRA","file":"hajimari-kimi-no-sora","audio":"始まりは君の空.mp3","subs":"hajimari-kimi-no-sora.srt","fill":"assets/ref/timings/hajimari-kimi-no-sora.json","theme":"wind","art":"dollchestra","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"蓮ノ空女学院スクールアイドルクラブ","kicker":"カバー","category":{"kind":"game","label":"蓮ノ空女学院スクールアイドルクラブ"},"cast":[["hasunosora",3,"村野さやか","#4c60ae"],["hasunosora",4,"夕霧綴理","#dd5375"],["hasunosora",5,"徒町小鈴","#307183"]]},
  {"title":"弾けろ！しーきゅーぶ！","originalArtist":"ステラ女学院高等科C3部","ver":"ステラ女学院高等科C3部","file":"hajikero-shikyubu","audio":"弾けろ!しーきゅーぶ!.mp3","subs":"hajikero-shikyubu.srt","fill":"assets/ref/timings/hajikero-shikyubu.json","theme":"summer","art":"c3bu","lead":4,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"ステラ女学院高等科C3部","tv":"ステラ女学院高等科C3部","kicker":"ED","category":{"kind":"anime","label":"ステラ女学院高等科C3部"},"cast":[["c3bu",0,"初瀬カリラ","#4c60ae"],["c3bu",1,"陸奥ほのか","#dd5375"],["c3bu",2,"霧島れんと","#307183"],["c3bu",3,"鹿島そのら","#b8822c"],["c3bu",4,"大和ゆら","#9250b4"],["c3bu",5,"日向八千代","#47755d"]]},
  {"title":"全部ホントで全部ウソ","originalArtist":"ナナヲアカリ","ver":"シルフィー カバー","file":"zenbu-honto-sylphy","audio":"zenbu-honto-sylphy.mp3","subs":"zenbu-honto-sylphy.srt","fill":"assets/ref/timings/zenbu-honto-sylphy.json","theme":"shikisai","art":"sylphy","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"シルフィー","kicker":"歌ってみた","category":{"kind":"artist","label":"シルフィー"},"cast":[["sylphy",0,"シルフィー","#4c60ae"],["sylphy",1,"ツインテール","#dd5375"],["sylphy",2,"ミントパーカー","#307183"],["sylphy",3,"お団子ヘア","#b8822c"],["sylphy",4,"ゴーグル犬","#9250b4"],["sylphy",5,"袴スタイル","#47755d"],["sylphy",6,"リボン制服","#4c60ae"]]},
  {"title":"恋愛脳","originalArtist":"ナナヲアカリ","ver":"ナナヲアカリ","file":"renai-nou","audio":"renai-nou.mp3","subs":"renai-nou.srt","fill":"assets/ref/timings/renai-nou.json","theme":"romantic","art":"engageKiss","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"Engage Kiss","tv":"Engage Kiss","kicker":"ED","category":{"kind":"anime","label":"Engage Kiss"},"cast":[["engageKiss",0,"キサラ","#4c60ae"],["engageKiss",1,"緒方シュウ","#dd5375"],["engageKiss",2,"夕桐アヤノ","#307183"],["engageKiss",3,"シャロン・ホーリーグレイル","#b8822c"]]},
  {"title":"誰彼スクランブル","originalArtist":"halca","ver":"halca","file":"darekare-scramble","audio":"darekare-scramble.mp3","subs":"darekare-scramble.srt","fill":"assets/ref/timings/darekare-scramble.json","theme":"rpg","art":"engageKiss","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"Engage Kiss","tv":"Engage Kiss","kicker":"OP","category":{"kind":"anime","label":"Engage Kiss"},"cast":[["engageKiss",0,"キサラ","#4c60ae"],["engageKiss",1,"緒方シュウ","#dd5375"],["engageKiss",2,"夕桐アヤノ","#307183"],["engageKiss",3,"シャロン・ホーリーグレイル","#b8822c"]]},
  {"title":"恋愛したいっ!","originalArtist":"藤女生徒会執行部","ver":"藤女生徒会執行部","file":"love-shitai","audio":"love-shitai.mp3","subs":"love-shitai.srt","fill":"assets/ref/timings/love-shitai.json","theme":"romantic","art":"loveLab","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"恋愛ラボ","tv":"恋愛ラボ","kicker":"OP","category":{"kind":"anime","label":"恋愛ラボ"},"cast":[["loveLab",0,"倉橋莉子","#ce653f"],["loveLab",1,"真木夏緒","#42548a"],["loveLab",2,"棚橋鈴音","#996449"],["loveLab",3,"榎本結子","#bc375a"],["loveLab",4,"水嶋沙依里","#247469"]]},
  {"title":"Best FriendS","originalArtist":"藤女生徒会執行部","ver":"藤女生徒会執行部","file":"best-friends","audio":"best-friends.mp3","subs":"best-friends.srt","fill":"assets/ref/timings/best-friends.json","theme":"sharara","art":"loveLab","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"恋愛ラボ","tv":"恋愛ラボ","kicker":"ED","category":{"kind":"anime","label":"恋愛ラボ"},"cast":[["loveLab",0,"倉橋莉子","#ce653f"],["loveLab",1,"真木夏緒","#42548a"],["loveLab",2,"棚橋鈴音","#996449"],["loveLab",3,"榎本結子","#bc375a"],["loveLab",4,"水嶋沙依里","#247469"]]},
  {"title":"ジューク・イン・ザ・ボックス！","originalArtist":"みらくらぱーく！","ver":"みらくらぱーく！","file":"juke-in-the-box","audio":"juke-in-the-box.mp3","subs":"juke-in-the-box.srt","fill":"assets/ref/timings/juke-in-the-box.json","theme":"sharara","art":"mirapa","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"蓮ノ空女学院スクールアイドルクラブ","kicker":"みらくらぱーく！","category":{"kind":"game","label":"蓮ノ空女学院スクールアイドルクラブ"},"cast":[["hasunosora",6,"大沢瑠璃乃","#4c60ae"],["hasunosora",7,"藤島慈","#dd5375"],["hasunosora",8,"安養寺姫芽","#307183"]]},
  {"title":"Daydream Mermaid","ver":"近江彼方（CV：鬼頭明里）","file":"daydream-mermaid","audio":"daydream-mermaid.mp3","subs":"daydream-mermaid.srt","fill":"assets/ref/timings/daydream-mermaid.json","theme":"jelly","art":"kanataMermaid","lead":5,"centers":[5],"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"ラブライブ！虹ヶ咲学園スクールアイドル同好会","kicker":"映画「ラブライブ！虹ヶ咲学園スクールアイドル同好会 完結編 第1章」挿入歌","category":{"kind":"anime","label":"ラブライブ！虹ヶ咲学園スクールアイドル同好会"},"cast":[["nijigasaki",0,"上原歩夢","#f4a6c0"],["nijigasaki",1,"中須かすみ","#f6c453"],["nijigasaki",2,"桜坂しずく","#8fb8e8"],["nijigasaki",3,"朝香果林","#5b7fd4"],["nijigasaki",4,"宮下愛","#f29a4b"],["nijigasaki",5,"近江彼方","#b58ed6"],["nijigasaki",6,"優木せつ菜","#e05a6a"],["nijigasaki",7,"エマ・ヴェルデ","#7fbf8a"],["nijigasaki",8,"天王寺璃奈","#f2a0b8"],["nijigasaki",9,"三船栞子","#4fae8c"],["nijigasaki",10,"鐘嵐珠","#e8a0b8"],["nijigasaki",11,"ミア・テイラー","#c0c6d4"]]},
  {"title":"死んだ！","originalArtist":"オーイシマサヨシ","ver":"泥棒建設 カバー","file":"shinda","audio":"shinda.mp3","subs":"shinda.srt","fill":"assets/ref/timings/shinda.json","theme":"shinda","art":"shinda","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"泥棒建設","kicker":"歌ってみた","category":{"kind":"artist","label":"泥棒建設"},"cast":[["shinda",0,"ラプラス・ダークネス","#a56bff"],["shinda",1,"白上フブキ","#54d6e8"],["shinda",2,"猫又おかゆ","#b878e6"],["shinda",3,"鷹嶺ルイ","#ff6b9e"],["shinda",4,"大神ミオ","#e8485c"]]},
  {"title":"Shape My Story","originalArtist":"やのあんな","ver":"やのあんな","file":"shape-my-story","audio":"shape-my-story.mp3","subs":"shape-my-story.srt","fill":"assets/ref/timings/shape-my-story.json","theme":"shapeMyStory","art":"shapeMyStory","lead":4,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"ステラ女学院高等科C3部","tv":"ステラ女学院高等科C3部","kicker":"ED","category":{"kind":"anime","label":"ステラ女学院高等科C3部"},"cast":[["c3bu",0,"初瀬カリラ","#4c60ae"],["c3bu",1,"陸奥ほのか","#dd5375"],["c3bu",2,"霧島れんと","#307183"],["c3bu",3,"鹿島そのら","#b8822c"],["c3bu",4,"大和ゆら","#9250b4"],["c3bu",5,"日向八千代","#47755d"]]},
  {"title":"おいでよ亀有","originalArtist":"両津勘吉とこち亀うぃ～ん少年合唱団","ver":"両津勘吉とこち亀うぃ～ん少年合唱団","file":"oideyo-kameari","audio":"oideyo-kameari.mp3","subs":"oideyo-kameari.srt","fill":"assets/ref/timings/oideyo-kameari.json","theme":"oideyoKameari","art":"oideyoKameari","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"こちら葛飾区亀有公園前派出所","tv":"こちら葛飾区亀有公園前派出所","kicker":"イメージソング","category":{"kind":"anime","label":"こちら葛飾区亀有公園前派出所"},"cast":[["kochikame",0,"両津勘吉","#2b62b8"],["kochikame",1,"中川圭一","#e5a11f"],["kochikame",2,"秋本・カトリーヌ・麗子","#e84f8c"],["kochikame",3,"大原大次郎","#2c4f9e"]]},
  {"title":"Everybody Can Do!","originalArtist":"TOKIO","ver":"TOKIO","file":"everybody-can-do","audio":"everybody-can-do.mp3","subs":"everybody-can-do.srt","fill":"assets/ref/timings/everybody-can-do.json","theme":"everybodyCanDo","art":"everybodyCanDo","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"こちら葛飾区亀有公園前派出所","tv":"こちら葛飾区亀有公園前派出所","kicker":"OP2","category":{"kind":"anime","label":"こちら葛飾区亀有公園前派出所"},"cast":[["kochikame",0,"両津勘吉","#2b62b8"],["kochikame",1,"中川圭一","#e5a11f"],["kochikame",2,"秋本・カトリーヌ・麗子","#e84f8c"],["kochikame",3,"大原大次郎","#2c4f9e"]]},
  {"title":"淑女の夢は万華鏡","originalArtist":"奥菜恵","ver":"奥菜恵","file":"lady-kaleidoscope","audio":"lady-kaleidoscope.mp3","subs":"lady-kaleidoscope.srt","fill":"assets/ref/timings/lady-kaleidoscope.json","theme":"ladyKaleidoscope","art":"ladyKaleidoscope","lead":2,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"こちら葛飾区亀有公園前派出所","tv":"こちら葛飾区亀有公園前派出所","kicker":"ED3","category":{"kind":"anime","label":"こちら葛飾区亀有公園前派出所"},"cast":[["kochikame",0,"両津勘吉","#2b62b8"],["kochikame",1,"中川圭一","#e5a11f"],["kochikame",2,"秋本・カトリーヌ・麗子","#e84f8c"],["kochikame",3,"大原大次郎","#2c4f9e"]]},
  {"title":"スマイル","originalArtist":"ホフディラン","ver":"森七菜","file":"smile","audio":"smile.mp3","subs":"smile.srt","fill":"assets/ref/timings/smile.json","theme":"smile","art":"oideyoKameari","lead":2,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"森七菜","kicker":"カバー","category":{"kind":"artist","label":"森七菜"},"cast":[["kochikame",0,"両津勘吉","#2b62b8"],["kochikame",1,"中川圭一","#e5a11f"],["kochikame",2,"秋本・カトリーヌ・麗子","#e84f8c"],["kochikame",3,"大原大次郎","#2c4f9e"]]},
  {"title":"いいことあるさ","originalArtist":"THE COLLECTORS","ver":"THE COLLECTORS","file":"ii-koto-aru-sa","audio":"ii-koto-aru-sa.mp3","subs":"ii-koto-aru-sa.srt","fill":"assets/ref/timings/ii-koto-aru-sa.json","theme":"iiKotoAruSa","art":"iiKotoAruSa","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"こちら葛飾区亀有公園前派出所","tv":"こちら葛飾区亀有公園前派出所","kicker":"ED2","category":{"kind":"anime","label":"こちら葛飾区亀有公園前派出所"},"cast":[["kochikame",0,"両津勘吉","#2b62b8"],["kochikame",1,"中川圭一","#e5a11f"],["kochikame",2,"秋本・カトリーヌ・麗子","#e84f8c"],["kochikame",3,"大原大次郎","#2c4f9e"]]},
  {"title":"渚の女王様","originalArtist":"8cm lover 〜男性 VOCAL〜","ver":"8cm lover 〜男性 VOCAL〜","file":"nagisa","audio":"nagisa-no-joousama.mp3","subs":"nagisa.srt","fill":"assets/ref/timings/nagisa.json","theme":"nagisa","art":"nagisa","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"こちら葛飾区亀有公園前派出所","tv":"こちら葛飾区亀有公園前派出所","kicker":"OP","category":{"kind":"artist","label":"8cm lover 〜男性 VOCAL〜"},"cast":[["kochikame",0,"両津勘吉","#2b62b8"],["kochikame",1,"中川圭一","#e5a11f"],["kochikame",2,"秋本・カトリーヌ・麗子","#e84f8c"],["kochikame",3,"大原大次郎","#2c4f9e"]]},
  {"title":"ブウェーのビヤビヤ","originalArtist":"所ジョージ","ver":"所ジョージ","file":"buwee-no-biyabiya","audio":"buwee-no-biyabiya.mp3","subs":"buwee-no-biyabiya.srt","fill":"assets/ref/timings/buwee-no-biyabiya.json","theme":"buweeNoBiyabiya","art":"buweeNoBiyabiya","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"こちら葛飾区亀有公園前派出所","tv":"こちら葛飾区亀有公園前派出所","kicker":"OP","category":{"kind":"anime","label":"こちら葛飾区亀有公園前派出所"},"cast":[["kochikame",0,"両津勘吉","#2b62b8"],["kochikame",1,"中川圭一","#e5a11f"],["kochikame",2,"秋本・カトリーヌ・麗子","#e84f8c"],["kochikame",3,"大原大次郎","#2c4f9e"]]},
  {"title":"ジュゲム（こち亀バージョン）","originalArtist":"両津勘吉and大江戸台風族","ver":"両津勘吉and大江戸台風族","file":"jugeum","audio":"jugeum.mp3","subs":"jugeum.srt","fill":"assets/ref/timings/jugeum.json","theme":"jugeum","art":"jugeum","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"こちら葛飾区亀有公園前派出所","tv":"こちら葛飾区亀有公園前派出所","kicker":"ED","category":{"kind":"anime","label":"こちら葛飾区亀有公園前派出所"},"cast":[["kochikame",0,"両津勘吉","#2b62b8"],["kochikame",1,"中川圭一","#e5a11f"],["kochikame",2,"秋本・カトリーヌ・麗子","#e84f8c"],["kochikame",3,"大原大次郎","#2c4f9e"]]},
  {"title":"ナイスな心意気","originalArtist":"嵐","ver":"嵐","file":"naisu-na-kokoroiki","audio":"naisu-na-kokoroiki.mp3","subs":"naisu-na-kokoroiki.srt","fill":"assets/ref/timings/naisu-na-kokoroiki.json","theme":"naisuNaKokoroiki","art":"naisuNaKokoroiki","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"こちら葛飾区亀有公園前派出所","tv":"こちら葛飾区亀有公園前派出所","kicker":"ED9","category":{"kind":"anime","label":"こちら葛飾区亀有公園前派出所"},"cast":[["kochikame",0,"両津勘吉","#2b62b8"],["kochikame",1,"中川圭一","#e5a11f"],["kochikame",2,"秋本・カトリーヌ・麗子","#e84f8c"],["kochikame",3,"大原大次郎","#2c4f9e"]]},
  {"title":"ダイヤモンドハッピー","originalArtist":"わか・ふうり・すなお from STAR☆ANIS","ver":"乙宗 梢・夕霧 綴理・藤島 慈（蓮ノ空女学院スクールアイドルクラブ）","file":"diamond-happy","audio":"diamond-happy.mp3","subs":"diamond-happy.srt","fill":"assets/ref/timings/diamond-happy.json","theme":"diamondHappy","art":"diamondHappy","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"蓮ノ空女学院スクールアイドルクラブ","kicker":"カバー","category":{"kind":"game","label":"蓮ノ空女学院スクールアイドルクラブ"},"cast":[["hasunosora",1,"乙宗梢","#4c60ae"],["hasunosora",4,"夕霧綴理","#dd5375"],["hasunosora",7,"藤島慈","#307183"]]},
  {"title":"常夏☆サンシャイン","originalArtist":"澁谷かのん、唐 可可、嵐 千砂都、平安名すみれ","ver":"みらくらぱーく！","file":"manatsu-sunshine","audio":"manatsu-sunshine.mp3","subs":"manatsu-sunshine.srt","fill":"assets/ref/timings/manatsu-sunshine.json","theme":"manatsuSunshine","art":"manatsuSunshine","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"蓮ノ空女学院スクールアイドルクラブ","kicker":"カバー","category":{"kind":"game","label":"蓮ノ空女学院スクールアイドルクラブ"},"cast":[["hasunosora",6,"大沢瑠璃乃","#4c60ae"],["hasunosora",7,"藤島慈","#dd5375"],["hasunosora",8,"安養寺姫芽","#307183"]]},
  {"title":"夏色えがおで1,2,Jump!","originalArtist":"μ's","ver":"蓮ノ空女学院スクールアイドルクラブ","file":"natsuiro-egao","audio":"natsuiro-egao.mp3","subs":"natsuiro-egao.srt","fill":"assets/ref/timings/natsuiro-egao.json","theme":"natsuiroEgao","art":"natsuiroEgao","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"蓮ノ空女学院スクールアイドルクラブ","kicker":"カバー","category":{"kind":"game","label":"蓮ノ空女学院スクールアイドルクラブ"},"cast":[["hasunosora",0,"日野下花帆","#4c60ae"],["hasunosora",1,"乙宗梢","#dd5375"],["hasunosora",2,"百生吟子","#307183"],["hasunosora",3,"村野さやか","#b8822c"],["hasunosora",4,"夕霧綴理","#9250b4"],["hasunosora",5,"徒町小鈴","#47755d"],["hasunosora",6,"大沢瑠璃乃","#4c60ae"],["hasunosora",7,"藤島慈","#dd5375"],["hasunosora",8,"安養寺姫芽","#307183"]]},
  {"title":"僕らのLIVE 君とのLIFE","originalArtist":"μ's","ver":"蓮ノ空女学院スクールアイドルクラブ","file":"bokura-no-live","audio":"bokura-no-live.mp3","subs":"bokura-no-live.srt","fill":"assets/ref/timings/bokura-no-live.json","theme":"bokuraNoLive","art":"bokuraNoLive","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"蓮ノ空女学院スクールアイドルクラブ","kicker":"カバー","category":{"kind":"game","label":"蓮ノ空女学院スクールアイドルクラブ"},"cast":[["hasunosora",0,"日野下花帆","#4c60ae"],["hasunosora",1,"乙宗梢","#dd5375"],["hasunosora",3,"村野さやか","#b8822c"],["hasunosora",4,"夕霧綴理","#9250b4"],["hasunosora",6,"大沢瑠璃乃","#4c60ae"],["hasunosora",7,"藤島慈","#dd5375"]]},
  {"title":"Welcome!","originalArtist":"真田アサミ&かとうひろこ","ver":"乙宗 梢（蓮ノ空女学院スクールアイドルクラブ）","file":"welcome","audio":"welcome.mp3","subs":"welcome.srt","fill":"assets/ref/timings/welcome.json","theme":"welcome","art":"welcome","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"蓮ノ空女学院スクールアイドルクラブ","kicker":"ゲーマーズCMソング","category":{"kind":"game","label":"蓮ノ空女学院スクールアイドルクラブ"},"cast":[["hasunosora",1,"乙宗梢","#dd5375"]]},
  {"title":"浅草Guilty Girlの歌","originalArtist":"高橋ポルカ(CV.綾咲穂音) from いきづらい部！","ver":"高橋ポルカ（CV.綾咲穂音）","file":"asakusa-guilty-girl","audio":"asakusa-guilty-girl.mp3","subs":"asakusa-guilty-girl.srt","fill":"assets/ref/timings/asakusa-guilty-girl.json","theme":"asakusaGuiltyGirl","art":"asakusaGuiltyGirl","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"イキヅライブ！ LOVELIVE! BLUEBIRD","kicker":"ソロ曲","category":{"kind":"anime","label":"イキヅライブ！ LOVELIVE! BLUEBIRD"},"cast":[["ikizurai",0,"高橋ポルカ","#f58b3c"]]},
  {"title":"What is my LIFE?","originalArtist":"いきづらい部！","ver":"いきづらい部！","file":"what-is-my-life","audio":"what-is-my-life.mp3","subs":"what-is-my-life.srt","fill":"assets/ref/timings/what-is-my-life.json","theme":"whatIsMyLife","art":"whatIsMyLife","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"イキヅライブ！ LOVELIVE! BLUEBIRD","kicker":"1st Single","category":{"kind":"anime","label":"イキヅライブ！ LOVELIVE! BLUEBIRD"},"cast":[["ikizurai",0,"高橋ポルカ","#f58b3c"],["ikizurai",1,"麻布麻衣","#3a4f9a"],["ikizurai",2,"五桐 玲","#b8446a"],["ikizurai",3,"駒形花火","#2f3b78"],["ikizurai",4,"金澤奇跡","#f06fa4"],["ikizurai",5,"調布のりこ","#7a5bb5"],["ikizurai",6,"春宮ゆくり","#c98a5a"],["ikizurai",7,"此花輝夜","#e8b93c"],["ikizurai",8,"山田真緑","#2f9a6e"],["ikizurai",9,"佐々木翔音","#d76a86"]]},
  {"title":"Dou-Da？ DOING！","originalArtist":"いきづらい部！","ver":"いきづらい部！","file":"dou-da-doing","audio":"dou-da-doing.mp3","subs":"dou-da-doing.srt","fill":"assets/ref/timings/dou-da-doing.json","theme":"douDaDoing","art":"douDaDoing","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"イキヅライブ！ LOVELIVE! BLUEBIRD","kicker":"2nd Single","category":{"kind":"anime","label":"イキヅライブ！ LOVELIVE! BLUEBIRD"},"cast":[["ikizurai",0,"高橋ポルカ","#f58b3c"],["ikizurai",1,"麻布麻衣","#3a4f9a"],["ikizurai",2,"五桐 玲","#b8446a"],["ikizurai",3,"駒形花火","#2f3b78"],["ikizurai",4,"金澤奇跡","#f06fa4"],["ikizurai",5,"調布のりこ","#7a5bb5"],["ikizurai",6,"春宮ゆくり","#c98a5a"],["ikizurai",7,"此花輝夜","#e8b93c"],["ikizurai",8,"山田真緑","#2f9a6e"],["ikizurai",9,"佐々木翔音","#d76a86"]]},
  {"title":"君じゃなきゃダメみたい","originalArtist":"オーイシマサヨシ","ver":"Plumina（いきづらい部！）","file":"kimi-ja-nakya","audio":"kimi-ja-nakya-dame-mitai.mp3","subs":"kimi-ja-nakya.srt","fill":"assets/ref/timings/kimi-ja-nakya.json","theme":"kimiJaNakya","art":"kimiJaNakya","lead":1,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"イキヅライブ！ LOVELIVE! BLUEBIRD","kicker":"カバー","category":{"kind":"anime","label":"イキヅライブ！ LOVELIVE! BLUEBIRD"},"cast":[["ikizurai",6,"春宮ゆくり","#c98a5a"],["ikizurai",7,"此花輝夜","#e8b93c"],["ikizurai",8,"山田真緑","#2f9a6e"]]},
  {"title":"恋するフォーチュンクッキー","originalArtist":"AKB48","ver":"いきづらい部！","file":"koi-suru-fortune-cookie","audio":"koi-suru-fortune-cookie.mp3","subs":"koi-suru-fortune-cookie.srt","fill":"assets/ref/timings/koi-suru-fortune-cookie.json","theme":"koiSuruFortuneCookie","art":"koiSuruFortuneCookie","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"イキヅライブ！ LOVELIVE! BLUEBIRD","kicker":"カバー","category":{"kind":"anime","label":"イキヅライブ！ LOVELIVE! BLUEBIRD"},"cast":[["ikizurai",0,"高橋ポルカ","#f58b3c"],["ikizurai",1,"麻布麻衣","#3a4f9a"],["ikizurai",2,"五桐 玲","#b8446a"],["ikizurai",3,"駒形花火","#2f3b78"]]},
  {"title":"大胆! Party time!","originalArtist":"Plumina（春宮ゆくり・此花輝夜・山田真緑）from いきづらい部！","ver":"Plumina（いきづらい部！）","file":"daitan-party-time","audio":"daitan-party-time.mp3","subs":"daitan-party-time.srt","fill":"assets/ref/timings/daitan-party-time.json","theme":"daitanPartyTime","art":"daitanPartyTime","lead":1,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"イキヅライブ！ LOVELIVE! BLUEBIRD","kicker":"ユニット曲","category":{"kind":"anime","label":"イキヅライブ！ LOVELIVE! BLUEBIRD"},"cast":[["ikizurai",6,"春宮ゆくり","#c98a5a"],["ikizurai",7,"此花輝夜","#e8b93c"],["ikizurai",8,"山田真緑","#2f9a6e"]]},
  {"title":"REGAIN AGAIN LLLLOVE","originalArtist":"いきづらい部！","ver":"いきづらい部！","file":"regain-again","audio":"regain-again.mp3","subs":"regain-again.srt","fill":"assets/ref/timings/regain-again.json","theme":"regainAgain","art":"regainAgain","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"イキヅライブ！ LOVELIVE! BLUEBIRD","kicker":"2nd Single","category":{"kind":"anime","label":"イキヅライブ！ LOVELIVE! BLUEBIRD"},"cast":[["ikizurai",0,"高橋ポルカ","#f58b3c"],["ikizurai",1,"麻布麻衣","#3a4f9a"],["ikizurai",2,"五桐 玲","#b8446a"],["ikizurai",3,"駒形花火","#2f3b78"],["ikizurai",4,"金澤奇跡","#f06fa4"],["ikizurai",5,"調布のりこ","#7a5bb5"],["ikizurai",6,"春宮ゆくり","#c98a5a"],["ikizurai",7,"此花輝夜","#e8b93c"],["ikizurai",8,"山田真緑","#2f9a6e"],["ikizurai",9,"佐々木翔音","#d76a86"]]},
  {"title":"Silent Stella","originalArtist":"SH1ON from いきづらい部！（佐々木翔音）","ver":"SH1ON（佐々木翔音）","file":"silent-stella","audio":"silent-stella.mp3","subs":"silent-stella.srt","fill":"assets/ref/timings/silent-stella.json","theme":"silentStella","art":"silentStella","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"イキヅライブ！ LOVELIVE! BLUEBIRD","kicker":"ソロ曲","category":{"kind":"anime","label":"イキヅライブ！ LOVELIVE! BLUEBIRD"},"cast":[["ikizurai",9,"佐々木翔音","#d76a86"]]},
  {"title":"大大大大大好きな君へ♡","originalArtist":"本渡楓・富田美憂・長縄まりあ・瀬戸麻沙美・朝井彩加","ver":"月ノ美兎×星川サラ×文野環×周央サンゴ×ソフィア・ヴァレンタイン","file":"daisuki-na-kimi-he","audio":"daisuki-na-kimi-he.mp3","subs":"daisuki-na-kimi-he.srt","fill":"assets/ref/timings/daisuki-na-kimi-he.json","theme":"daisukiNaKimiHe","art":"daisukiNaKimiHe","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"君のことが大大大大大好きな100人の彼女","kicker":"カバー","category":{"kind":"anime","label":"君のことが大大大大大好きな100人の彼女"},"cast":[["nijisanji5",0,"月ノ美兎","#7b4fd6"],["nijisanji5",1,"星川サラ","#f0a93c"],["nijisanji5",2,"文野環","#3f8f6b"],["nijisanji5",3,"周央サンゴ","#f0709e"],["nijisanji5",4,"ソフィア・ヴァレンタイン","#9a8fd0"]]},
  {"title":"それゆけ！学級委員長","originalArtist":"月ノ美兎","ver":"月ノ美兎","file":"gakkyu-iinchou","audio":"gakkyu-iinchou.mp3","subs":"gakkyu-iinchou.srt","fill":"assets/ref/timings/gakkyu-iinchou.json","theme":"gakkyuIinchou","art":"gakkyuIinchou","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"にじさんじ","kicker":"1st Single","category":{"kind":"artist","label":"にじさんじ"},"cast":[["tsukino",0,"月ノ美兎","#d94f7e"]]},
  {"title":"キラッとアイズ","originalArtist":"根羽清ココロ（ロート製薬公式Vtuber）","ver":"根羽清ココロ","file":"kiratto-eyes","audio":"kiratto-eyes.mp3","subs":"kiratto-eyes.srt","fill":"assets/ref/timings/kiratto-eyes.json","theme":"kirattoEyes","art":"kirattoEyes","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"根羽清ココロ（ロート製薬公式Vtuber）","kicker":"1stオリジナル曲","category":{"kind":"artist","label":"根羽清ココロ"},"cast":[["nebasei",0,"根羽清ココロ","#2f7fd8"]]},
  {"title":"I LOVE MEでいられるように","originalArtist":"ナナヲアカリ","ver":"ナナヲアカリ feat. 湊あくあ","file":"ilove-me","audio":"ilove-me.mp3","subs":"ilove-me.srt","fill":"assets/ref/timings/ilove-me.json","theme":"iloveMe","art":"iloveMe","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"ナナヲアカリ","kicker":"feat. 湊あくあ","category":{"kind":"artist","label":"ナナヲアカリ"},"cast":[["nanoraAqua",0,"ナナヲアカリ","#ff5f9e"],["nanoraAqua",1,"湊あくあ","#6f8cf5"]]},
  {"title":"これからのSomeday","originalArtist":"μ's","ver":"μ's","file":"korekara-no-someday","audio":"korekara-no-someday.mp3","subs":"korekara-no-someday.srt","fill":"assets/ref/timings/korekara-no-someday.json","theme":"korekaraSomeday","art":"korekaraSomeday","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"ラブライブ！","kicker":"シングル「Wonder zone」カップリング","category":{"kind":"anime","label":"ラブライブ！"},"cast":[["mus",0,"高坂穂乃果","#f08300"],["mus",1,"絢瀬絵里","#6fc3e8"],["mus",2,"南ことり","#a9b0b8"],["mus",3,"園田海未","#1f4e9c"],["mus",4,"星空凛","#f5c400"],["mus",5,"西木野真姫","#d71940"],["mus",6,"東條希","#7e3f9e"],["mus",7,"小泉花陽","#22a35a"],["mus",8,"矢澤にこ","#f05a9e"]]},
  {"title":"Music S.T.A.R.T!!","originalArtist":"μ's","ver":"μ's","file":"music-start","audio":"music-start.mp3","subs":"music-start.srt","fill":"assets/ref/timings/music-start.json","theme":"muse","art":"muse","lead":5,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"ラブライブ！","kicker":"6th Single","category":{"kind":"artist","label":"μ's"},"cast":[["mus",0,"高坂穂乃果","#f08300"],["mus",1,"絢瀬絵里","#6fc3e8"],["mus",2,"南ことり","#a9b0b8"],["mus",3,"園田海未","#1f4e9c"],["mus",4,"星空凛","#f5c400"],["mus",5,"西木野真姫","#d71940"],["mus",6,"東條希","#7e3f9e"],["mus",7,"小泉花陽","#22a35a"],["mus",8,"矢澤にこ","#f05a9e"]]},
  {"title":"Drive Your Heart","originalArtist":"Poppin'Party","ver":"Poppin'Party","file":"drive-your-heart","audio":"drive-your-heart.mp3","subs":"drive-your-heart.srt","fill":"assets/ref/timings/drive-your-heart.json","theme":"growup","art":"driveHeart","lead":2,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"Poppin'Party","kicker":"21st Single","category":{"kind":"artist","label":"Poppin'Party"},"cast":[["driveHeart",0,"花園たえ","#8f93a8"],["driveHeart",1,"牛込りみ","#f08ab0"],["driveHeart",2,"戸山香澄","#e8455a"],["driveHeart",3,"市ヶ谷有咲","#e8b23a"],["driveHeart",4,"山吹沙綾","#c98a4b"]]},
  {"title":"恋するMODE","originalArtist":"Rin'ca","ver":"Rin'ca","file":"koisuru-mode","audio":"koisuru-mode.mp3","subs":"koisuru-mode.srt","fill":"assets/ref/timings/koisuru-mode.json","theme":"romantic","art":"koisuruMode","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"D.C.4 ～ダ・カーポ4～","kicker":"Plus Harmony OP2","category":{"kind":"game","label":"D.C.4 ～ダ・カーポ4～"},"cast":[["koisuruMode",0,"","#f4a6c0"],["koisuruMode",1,"","#f6c453"],["koisuruMode",2,"","#f29a4b"],["koisuruMode",3,"","#8f7fd8"]]},
  {"title":"メグリメグル世界","originalArtist":"yozuca*","ver":"yozuca*","file":"megurimeguru","audio":"megurimeguru.mp3","subs":"megurimeguru.srt","fill":"assets/ref/timings/megurimeguru.json","theme":"hana","art":"meguri","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"D.C.5 〜ダ・カーポ5〜","tv":"D.C.5 〜ダ・カーポ5〜","kicker":"OP","category":{"kind":"game","label":"D.C.5 〜ダ・カーポ5〜"},"cast":[["meguri",0,"","#f4a6c0"]]},
  {"title":"影響力∞アイドル","originalArtist":"MARUMOCHI from HoneyWorks × ハコニワリリィ","ver":"MARUMOCHI from HoneyWorks × ハコニワリリィ","file":"influence-idol","audio":"influence-idol.mp3","subs":"influence-idol.srt","fill":"assets/ref/timings/influence-idol.json","theme":"pit","art":"influenceIdol","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"世界最強の魔女、始めました","tv":"世界最強の魔女、始めました","kicker":"OP","category":{"kind":"anime","label":"世界最強の魔女、始めました"},"cast":[["influenceIdol",0,"ローナ","#f4a6c0"]]},
  {"title":"ケロッ!とマーチ","originalArtist":"ケロロ小隊","ver":"るる＆フリモメン（SynthV）","file":"kerotto-march","audio":"kerotto-march.mp3","subs":"kerotto-march.srt","fill":"assets/ref/timings/kerotto-march.json","theme":"makeine","art":"kerotto","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"ケロロ軍曹","kicker":"OP カバー","category":{"kind":"anime","label":"ケロロ軍曹"},"cast":[["kerotto",0,"るる","#b0a4e8"],["kerotto",1,"フリモメン","#6a6a7a"]]},
  {"title":"恋はア・ラ・モード","originalArtist":"東京ミュウミュウ","ver":"尾丸ポルカ カバー","file":"koi-wa-a-la-mode","audio":"koi-wa-a-la-mode.mp3","subs":"koi-wa-a-la-mode.srt","fill":"assets/ref/timings/koi-wa-a-la-mode.json","theme":"alaMode","art":"alaMode","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"東京ミュウミュウ","kicker":"ED カバー","category":{"kind":"anime","label":"東京ミュウミュウ"},"cast":[["alaMode",0,"尾丸ポルカ","#e8455a"]]},
  {"title":"D.C.4 ～新しい世界～","originalArtist":"Rin'ca","ver":"Rin'ca","file":"atarashii-sekai","audio":"atarashii-sekai.mp3","subs":"atarashii-sekai.srt","fill":"assets/ref/timings/atarashii-sekai.json","theme":"atarashii","art":"atarashii","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"D.C.4 ～ダ・カーポ4～","kicker":"OP","category":{"kind":"game","label":"D.C.4 ～ダ・カーポ4～"},"cast":[["atarashii",0,"","#b9c6e8"],["atarashii",1,"","#f28fc0"],["atarashii",2,"","#b79cf0"],["atarashii",3,"","#f2905e"],["atarashii",4,"","#7a5fb0"]]},
  {"title":"PARTY☆NIGHT","originalArtist":"真田アサミ・沢城みゆき・氷上恭子・明坂聡美・伊藤彩沙","ver":"D-POP version","file":"party-night","audio":"party-night.mp3","subs":"party-night.srt","fill":"assets/ref/timings/party-night.json","theme":"partyNight","art":"partyNight","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"デ・ジ・キャラット","kicker":"D-POP version","category":{"kind":"anime","label":"デ・ジ・キャラット"},"cast":[["partyNight",0,"でじこ","#4be08c"],["partyNight",1,"ぷちこ","#63e6ff"],["partyNight",2,"うさだ","#ffa64d"],["partyNight",3,"","#b9c6e8"],["partyNight",4,"","#ffb8d0"]]},
  {"title":"雨ときどき晴れのち虹","originalArtist":"風男塾","ver":"風男塾","file":"ame-nochi-niji","audio":"ame-nochi-niji.mp3","subs":"ame-nochi-niji.srt","fill":"assets/ref/timings/ame-nochi-niji.json","theme":"ameNiji","art":"ameNiji","lead":7,"noBike":true,"photoAspect":0.796,"featureVocals":true,"outroMontage":true,"series":"風男塾","kicker":"シングル","category":{"kind":"artist","label":"風男塾"},"cast":[["ameNiji",0,"","#ffd166"],["ameNiji",1,"","#9fd8ff"],["ameNiji",2,"","#ff8fb8"],["ameNiji",3,"","#7fe0c4"],["ameNiji",4,"","#b79cf0"],["ameNiji",5,"","#ffe07a"],["ameNiji",6,"","#ff9f7a"],["ameNiji",7,"","#7fd8ff"]]},
  {"title":"人生わははっ！","originalArtist":"風男塾","ver":"風男塾","file":"jinsei-wahaha","audio":"jinsei-wahaha.mp3","subs":"jinsei-wahaha.srt","fill":"assets/ref/timings/jinsei-wahaha.json","theme":"wahaha","art":"wahaha","lead":7,"noBike":true,"photoAspect":0.796,"featureVocals":true,"outroMontage":true,"series":"風男塾","kicker":"ED2","category":{"kind":"artist","label":"風男塾"},"cast":[["ameNiji",0,"","#ffd166"],["ameNiji",1,"","#9fd8ff"],["ameNiji",2,"","#ff8fb8"],["ameNiji",3,"","#7fe0c4"],["ameNiji",4,"","#b79cf0"],["ameNiji",5,"","#ffe07a"],["ameNiji",6,"","#ff9f7a"],["ameNiji",7,"","#7fd8ff"]]},
  {"title":"Across my world","originalArtist":"knotlamp","ver":"knotlamp","file":"across-my-world","audio":"across-my-world.mp3","subs":"across-my-world.srt","fill":"assets/ref/timings/across-my-world.json","theme":"galaxyKickoff","art":"galaxyKickoff","lead":0,"noBike":true,"photoAspect":0.627,"featureVocals":true,"outroMontage":true,"series":"銀河へキックオフ!!","kicker":"OP","category":{"kind":"anime","label":"銀河へキックオフ!!"},"cast":[["galaxyKickoff",0,"","#ffd166"],["galaxyKickoff",1,"","#38bdf8"],["galaxyKickoff",2,"","#ff8a3d"],["galaxyKickoff",3,"","#4be08c"],["galaxyKickoff",4,"","#a78bfa"],["galaxyKickoff",5,"","#f472b6"],["galaxyKickoff",6,"","#fb923c"],["galaxyKickoff",7,"","#22d3ee"],["galaxyKickoff",8,"","#fde047"]]},
  {"title":"Winners","originalArtist":"G・GRIP","ver":"G・GRIP","file":"winners","audio":"winners.mp3","subs":"winners.srt","fill":"assets/ref/timings/winners.json","theme":"cyberFormula","art":"cyberFormula","lead":0,"noBike":true,"photoAspect":0.69,"featureVocals":true,"outroMontage":true,"series":"新世紀GPXサイバーフォーミュラ11","kicker":"ED","category":{"kind":"anime","label":"新世紀GPXサイバーフォーミュラ11"},"cast":[["cyberFormula",0,"","#ffd15c"],["cyberFormula",1,"","#ff8fb8"],["cyberFormula",2,"","#ffe08a"],["cyberFormula",3,"","#ff4d3d"],["cyberFormula",4,"","#ff9f43"],["cyberFormula",5,"","#35d6ff"],["cyberFormula",6,"","#7fe0c4"],["cyberFormula",7,"","#b79cf0"]]},
  {"title":"Pray","originalArtist":"LAZY","ver":"LAZY","file":"pray","audio":"pray.mp3","subs":"pray.srt","fill":"assets/ref/timings/pray.json","theme":"cyberFormulaSin","art":"cyberFormula","lead":0,"noBike":true,"photoAspect":0.69,"featureVocals":true,"outroMontage":true,"series":"新世紀GPXサイバーフォーミュラ SIN","kicker":"OP","category":{"kind":"anime","label":"新世紀GPXサイバーフォーミュラ SIN"},"cast":[["cyberFormula",0,"","#6ea8ff"],["cyberFormula",1,"","#35e0c2"],["cyberFormula",2,"","#ffc857"],["cyberFormula",3,"","#ff4d6d"],["cyberFormula",4,"","#58dcff"],["cyberFormula",5,"","#ff9a4d"],["cyberFormula",6,"","#7c8cff"],["cyberFormula",7,"","#b9c6e8"]]},
  {"title":"identity crisis","originalArtist":"CaYOCO","ver":"CaYOCO","file":"identity-crisis","audio":"identity-crisis.mp3","subs":"identity-crisis.srt","fill":"assets/ref/timings/identity-crisis.json","theme":"cyberFormula","art":"identityCrisis","lead":0,"noBike":true,"photoAspect":0.69,"featureVocals":true,"outroMontage":true,"series":"新世紀GPXサイバーフォーミュラ SAGA","kicker":"OP","category":{"kind":"anime","label":"新世紀GPXサイバーフォーミュラ SAGA"},"cast":[["cyberFormula",0,"","#ffd15c"],["cyberFormula",1,"","#ff8fb8"],["cyberFormula",2,"","#ffe08a"],["cyberFormula",3,"","#ff4d3d"],["cyberFormula",4,"","#ff9f43"],["cyberFormula",5,"","#35d6ff"],["cyberFormula",6,"","#7fe0c4"],["cyberFormula",7,"","#b79cf0"]]},
  {"title":"I'll Come","originalArtist":"G・GRIP","ver":"G・GRIP","file":"ill-come","audio":"ill-come.mp3","subs":"ill-come.srt","fill":"assets/ref/timings/ill-come.json","theme":"cyberFormula","art":"illCome","lead":0,"noBike":true,"photoAspect":0.69,"featureVocals":true,"outroMontage":true,"series":"新世紀GPXサイバーフォーミュラ","kicker":"OP","category":{"kind":"anime","label":"新世紀GPXサイバーフォーミュラ"},"cast":[["cyberFormula",0,"","#ffd15c"],["cyberFormula",1,"","#ff8fb8"],["cyberFormula",2,"","#ffe08a"],["cyberFormula",3,"","#ff4d3d"],["cyberFormula",4,"","#ff9f43"],["cyberFormula",5,"","#35d6ff"],["cyberFormula",6,"","#7fe0c4"],["cyberFormula",7,"","#b79cf0"]]},
  {"title":"Get Up!","originalArtist":"木下ゆみ","ver":"木下ゆみ","file":"get-up","audio":"get-up.mp3","subs":"get-up.srt","fill":"assets/ref/timings/get-up.json","theme":"getUp","art":"getUp","lead":0,"noBike":true,"photoAspect":0.69,"featureVocals":true,"outroMontage":true,"series":"新世紀GPXサイバーフォーミュラ ZERO","kicker":"ED","category":{"kind":"anime","label":"新世紀GPXサイバーフォーミュラ ZERO"},"cast":[["cyberFormula",0,"","#ffd15c"],["cyberFormula",1,"","#ff8fb8"],["cyberFormula",2,"","#ffe08a"],["cyberFormula",3,"","#ff4d3d"],["cyberFormula",4,"","#ff9f43"],["cyberFormula",5,"","#35d6ff"],["cyberFormula",6,"","#7fe0c4"],["cyberFormula",7,"","#b79cf0"]]},
  {"title":"DISCOTHEQUE","originalArtist":"水樹奈々","ver":"七瀬すず菜 カバー","file":"discotheque","audio":"discotheque.mp3","subs":"discotheque.srt","fill":"assets/ref/timings/discotheque.json","theme":"discotheque","art":"discotheque","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"ロザリオとバンパイア CAPU2","kicker":"OP カバー","category":{"kind":"anime","label":"ロザリオとバンパイア CAPU2"},"cast":[["discotheque",0,"七瀬すず菜","#9dd9b9"]]},
  {"title":"鏡の中から","originalArtist":"まねきケチャ","ver":"まねきケチャ","file":"kagami-no-naka-kara","audio":"kagami-no-naka-kara.mp3","subs":"kagami-no-naka-kara.srt","fill":"assets/ref/timings/kagami-no-naka-kara.json","theme":"gegegeKitaro","art":"gegegeKitaro","lead":0,"noBike":true,"photoAspect":0.69,"featureVocals":true,"outroMontage":true,"series":"ゲゲゲの鬼太郎（第6期）","kicker":"ED","category":{"kind":"anime","label":"ゲゲゲの鬼太郎（第6期）"},"cast":[["gegegeKitaro",0,"鬼太郎","#f5c542"],["gegegeKitaro",1,"目玉おやじ","#e8455a"],["gegegeKitaro",2,"ねこ娘","#d84a6f"],["gegegeKitaro",3,"ねずみ男","#8b9a9c"],["gegegeKitaro",4,"犬山まな","#7ad0b8"],["gegegeKitaro",5,"砂かけばばあ","#9f86c0"],["gegegeKitaro",6,"子泣きじじい","#d4a359"],["gegegeKitaro",7,"一反もめん","#dce8f0"],["gegegeKitaro",8,"ぬりかべ","#7a8b94"]]},
  {"title":"あるわけないのその奥に","originalArtist":"まねきケチャ","ver":"まねきケチャ","file":"aruwakenai-no-sono-oku-ni","audio":"aruwakenai-no-sono-oku-ni.mp3","subs":"aruwakenai-no-sono-oku-ni.srt","fill":"assets/ref/timings/aruwakenai-no-sono-oku-ni.json","theme":"gegegeKitaro","art":"gegegeKitaro","lead":0,"noBike":true,"photoAspect":0.69,"featureVocals":true,"outroMontage":true,"series":"ゲゲゲの鬼太郎（第6期）","kicker":"ED","category":{"kind":"anime","label":"ゲゲゲの鬼太郎（第6期）"},"cast":[["gegegeKitaro",0,"鬼太郎","#f5c542"],["gegegeKitaro",1,"目玉おやじ","#e8455a"],["gegegeKitaro",2,"ねこ娘","#d84a6f"],["gegegeKitaro",3,"ねずみ男","#8b9a9c"],["gegegeKitaro",4,"犬山まな","#7ad0b8"],["gegegeKitaro",5,"砂かけばばあ","#9f86c0"],["gegegeKitaro",6,"子泣きじじい","#d4a359"],["gegegeKitaro",7,"一反もめん","#dce8f0"],["gegegeKitaro",8,"ぬりかべ","#7a8b94"]]},
  {"title":"ゲゲゲの鬼太郎","originalArtist":"氷川きよし","ver":"氷川きよし","file":"gegege-no-kitaro","audio":"gegege-no-kitaro.mp3","subs":"gegege-no-kitaro.srt","fill":"assets/ref/timings/gegege-no-kitaro.json","theme":"gegegeKitaro","art":"gegegeKitaro","lead":0,"noBike":true,"photoAspect":0.69,"featureVocals":true,"outroMontage":true,"series":"ゲゲゲの鬼太郎（第6期）","kicker":"OP","category":{"kind":"anime","label":"ゲゲゲの鬼太郎（第6期）"},"cast":[["gegegeKitaro",0,"鬼太郎","#f5c542"],["gegegeKitaro",1,"目玉おやじ","#e8455a"],["gegegeKitaro",2,"ねこ娘","#d84a6f"],["gegegeKitaro",3,"ねずみ男","#8b9a9c"],["gegegeKitaro",4,"犬山まな","#7ad0b8"],["gegegeKitaro",5,"砂かけばばあ","#9f86c0"],["gegegeKitaro",6,"子泣きじじい","#d4a359"],["gegegeKitaro",7,"一反もめん","#dce8f0"],["gegegeKitaro",8,"ぬりかべ","#7a8b94"]]},
  {"title":"ぱーてぃー☆はっぴー大混線","originalArtist":"よついろ放課後","ver":"よついろ放課後","file":"party-happy-daikonsen","audio":"party-happy-daikonsen.mp3","subs":"party-happy-daikonsen.srt","fill":"assets/ref/timings/party-happy-daikonsen.json","theme":"partyHappy","art":"yotsuiroHoukago","lead":0,"noBike":true,"photoAspect":1.78,"featureVocals":true,"outroMontage":true,"series":"よついろ放課後","kicker":"MV","category":{"kind":"artist","label":"よついろ放課後"},"cast":[["yotsuiroHoukago",0,"こはる","#f5c542"],["yotsuiroHoukago",1,"ひより","#ff6b8a"],["yotsuiroHoukago",2,"こむぎ","#5ec8f2"],["yotsuiroHoukago",3,"しずく","#a78bfa"]]},
  {"title":"3年目の浮気","originalArtist":"ヒロシ＆キーボー","ver":"かなえ先生＆犬山たまき","file":"sannenme-no-uwaki","audio":"sannenme-no-uwaki.mp3","subs":"sannenme-no-uwaki.srt","fill":"assets/ref/timings/sannenme-no-uwaki.json","theme":"sannenmeUwaki","art":"sannenmeUwaki","lead":0,"noBike":true,"photoAspect":1.33,"featureVocals":true,"series":"かなえ先生＆犬山たまき","kicker":"DUET COVER","category":{"kind":"artist","label":"かなえ先生＆犬山たまき"},"cast":[["sannenmeUwaki",0,"かなえ先生","#4d7cff"],["sannenmeUwaki",1,"犬山たまき","#f04f6b"]]},
  {"title":"Wishing Umbrella","originalArtist":"しぐれうい","ver":"しぐれうい","file":"wishing-umbrella","audio":"wishing-umbrella.mp3","subs":"wishing-umbrella.srt","fill":"assets/ref/timings/wishing-umbrella.json","theme":"wishingUmbrella","art":"shigureUi","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"しぐれうい","kicker":"オリジナル楽曲","category":{"kind":"artist","label":"しぐれうい"},"cast":[["shigureUi",0,"しぐれうい","#ff5474"]]},
  {"title":"誓いはキュンと。","originalArtist":"HoneyWorks feat. 鈴木愛理","ver":"HoneyWorks feat. 鈴木愛理","file":"chikai-wa-kyun","audio":"chikai-wa-kyun.mp3","subs":"chikai-wa-kyun.srt","fill":"assets/ref/timings/chikai-wa-kyun.json","theme":"chikaiKyun","art":"chikaiKyun","lead":0,"noBike":true,"photoAspect":1,"featureVocals":true,"outroMontage":true,"series":"逃がした魚は大きかったが釣りあげた魚が大きすぎた件","kicker":"OP","category":{"kind":"anime","label":"逃がした魚は大きかったが釣りあげた魚が大きすぎた件"},"cast":[["chikaiKyun",0,"マリーア","#9bd8ff"]]},
  {"title":"Everyday、カチューシャ","originalArtist":"AKB48","ver":"かしこまり","file":"everyday-kachusha","audio":"everyday-kachusha.mp3","subs":"everyday-kachusha.srt","fill":"assets/ref/timings/everyday-kachusha.json","theme":"everydayKachusha","art":"kashikomari","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"かしこまり","kicker":"COVER","category":{"kind":"artist","label":"かしこまり"},"cast":[["kashikomari",0,"かしこまり","#ff4f7d"]]},
  {"title":"放課後革命","originalArtist":"放課後楽園部","ver":"放課後楽園部","file":"houkago-kakumei","audio":"houkago-kakumei.mp3","subs":"houkago-kakumei.srt","fill":"assets/ref/timings/houkago-kakumei.json","theme":"houkagoKakumei","art":"houkagoKakumei","lead":0,"noBike":true,"photoAspect":1.36,"featureVocals":true,"outroMontage":true,"series":"ミカグラ学園組曲","tv":"ミカグラ学園組曲","kicker":"OP","category":{"kind":"anime","label":"ミカグラ学園組曲"},"cast":[["houkagoKakumei",0,"放課後楽園部","#ff5a2e"]]},
  {"title":"放課後ストライド","originalArtist":"Last Note.","ver":"放課後楽園部","file":"houkago-stride","audio":"houkago-stride.mp3","subs":"houkago-stride.srt","fill":"assets/ref/timings/houkago-stride.json","theme":"houkagoStride","art":"houkagoStride","lead":0,"noBike":true,"photoAspect":1.01,"featureVocals":true,"outroMontage":true,"series":"ミカグラ学園組曲","kicker":"OP盤 C/W","category":{"kind":"anime","label":"ミカグラ学園組曲"},"cast":[["houkagoStride",0,"一宮エルナ","#ff9a3c"],["houkagoStride",1,"御神楽星鎖","#b9a7ff"],["houkagoStride",2,"藤白おとね","#ff6f91"]]},
  {"title":"赤裸々キャンディ","originalArtist":"藤白おとね（CV.小澤亜李）","ver":"藤白おとね（CV.小澤亜李）","file":"sekirara-candy","audio":"sekirara-candy.mp3","subs":"sekirara-candy.srt","fill":"assets/ref/timings/sekirara-candy.json","theme":"sekiraraCandy","art":"sekiraraCandy","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"tv":"ミカグラ学園組曲","series":"ミカグラ学園組曲","kicker":"キャラクターソング","category":{"kind":"anime","label":"ミカグラ学園組曲"},"cast":[["sekiraraCandy",0,"藤白おとね","#ff4f9a"]]},
  {"title":"My Way","originalArtist":"TEMPEST","ver":"TEMPEST","file":"tempest-myway","audio":"tempest-myway.mp3","subs":"tempest-myway.srt","fill":"assets/ref/timings/tempest-myway.json","theme":"tempestMyWay","art":"tempestMyWay","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"ブサメンガチファイター","tv":"ブサメンガチファイター","kicker":"OP","category":{"kind":"anime","label":"ブサメンガチファイター"},"cast":[["busamenGachi",0,"しげる","#ffd23f"],["busamenGachi",1,"さまよえる月影 ジーク・シュナイダー","#8b5cf6"],["busamenGachi",2,"聖華","#38bdf8"],["busamenGachi",3,"太陽の聖女 エルカローネ","#f5f3ff"],["busamenGachi",4,"誠司","#ff8a1e"],["busamenGachi",5,"不屈の勇者 アルディーン","#ff4f6d"],["busamenGachi",6,"リーズ","#ff6f91"],["busamenGachi",7,"悪魔っ子さん","#c084fc"],["busamenGachi",8,"恭志郎","#7dd3fc"],["busamenGachi",9,"伶亜","#f9a8d4"],["busamenGachi",10,"梶田","#facc15"],["busamenGachi",11,"加藤","#60a5fa"],["busamenGachi",12,"カリナ","#fb7185"],["busamenGachi",13,"桜井平蔵","#34d399"],["busamenGachi",14,"甲斐よしお","#f97316"],["busamenGachi",15,"菊名リア","#a78bfa"]]},
  {"title":"絵空事スパイラル","originalArtist":"御神楽星鎖（CV：大西沙織）","ver":"御神楽星鎖（CV：大西沙織）","file":"esoragoto-spiral","audio":"esoragoto-spiral.mp3","subs":"esoragoto-spiral.srt","fill":"assets/ref/timings/esoragoto-spiral.json","theme":"esoragotoSpiral","art":"esoragotoSpiral","lead":0,"noBike":true,"photoAspect":1.01,"featureVocals":true,"outroMontage":true,"series":"ミカグラ学園組曲","tv":"ミカグラ学園組曲","kicker":"ED2","category":{"kind":"anime","label":"ミカグラ学園組曲"},"cast":[["esoragotoSpiral",0,"御神楽星鎖","#b9a7ff"]]},
  {"title":"絆創膏","originalArtist":"金子みゆ","ver":"金子みゆ","file":"kizugusuri","audio":"kizugusuri.mp3","subs":"kizugusuri.srt","fill":"assets/ref/timings/kizugusuri.json","theme":"kizugusuri","art":"kizugusuri","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"ブサメンガチファイター","tv":"ブサメンガチファイター","kicker":"ED","category":{"kind":"anime","label":"ブサメンガチファイター"},"cast":[["kizugusuri",0,"ヒロイン","#c084fc"]]},
  {"title":"スポーツ！スポーツ！スポーツ！","originalArtist":"高坂海美（CV：上田麗奈）","ver":"高坂海美（CV：上田麗奈）","file":"sports-sports-sports","audio":"sports-sports-sports.mp3","subs":"sports-sports-sports.srt","fill":"assets/ref/timings/sports-sports-sports.json","theme":"sportsSports","art":"sportsSports","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"アイドルマスター ミリオンライブ！ シアターデイズ","kicker":"キャラクターソング","category":{"kind":"game","label":"アイドルマスター ミリオンライブ！ シアターデイズ"},"cast":[["sportsSports",0,"高坂海美","#ff8a1e"]]},
  {"title":"不器用に 君のとなり","originalArtist":"前島亜美","ver":"前島亜美","file":"kimi-no-tonari","audio":"kimi-no-tonari.mp3","subs":"kimi-no-tonari.srt","fill":"assets/ref/timings/kimi-no-tonari.json","theme":"bukiyouSenpai","art":"bukiyouSenpai","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"不器用な先輩。","tv":"不器用な先輩。","kicker":"ED","category":{"kind":"anime","label":"不器用な先輩。"},"cast":[["bukiyouSenpai",0,"鉄輪梓","#b06cf0"],["bukiyouSenpai",1,"亀川侑","#7fc8f0"],["bukiyouSenpai",2,"堀田美緒","#8fe3d6"],["bukiyouSenpai",3,"観海寺律","#7c8fd6"]]},
  {"title":"不器用なI love you","originalArtist":"angela","ver":"angela","file":"bukiyou-iloveyou","audio":"bukiyou-iloveyou.mp3","subs":"bukiyou-iloveyou.srt","fill":"assets/ref/timings/bukiyou-iloveyou.json","theme":"bukiyouIloveyou","art":"bukiyouIloveyou","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"不器用な先輩。","tv":"不器用な先輩。","kicker":"OP","category":{"kind":"anime","label":"不器用な先輩。"},"cast":[["bukiyouIloveyou",0,"鉄輪梓","#ffd75e"],["bukiyouIloveyou",1,"亀川侑","#8fd3ff"]]},
  {"title":"セ・キララ","originalArtist":"橋本みゆき","ver":"橋本みゆき","file":"se-kirara","audio":"se-kirara.mp3","subs":"se-kirara.srt","fill":"assets/ref/timings/se-kirara.json","theme":"seKirara","art":"seKirara","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"se・きらら","kicker":"OP","category":{"kind":"game","label":"se・きらら"},"cast":[["seKirara",0,"深雪真奈","#c98a5a"],["seKirara",1,"河村優","#ff8fb3"],["seKirara",2,"神楽亜矢","#ffd75e"],["seKirara",3,"秋山望美","#6fd6c0"],["seKirara",4,"志津野泉","#7fa8ff"]]},
  {"title":"暁のサラリーマン","originalArtist":"福山芳樹","ver":"福山芳樹","file":"akatsuki-sarariiman","audio":"akatsuki-sarariiman.mp3","subs":"akatsuki-sarariiman.srt","fill":"assets/ref/timings/akatsuki-sarariiman.json","theme":"fabiniku","art":"fabiniku","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"異世界美少女受肉おじさんと","tv":"異世界美少女受肉おじさんと","kicker":"OP","category":{"kind":"anime","label":"異世界美少女受肉おじさんと"},"cast":[["fabiniku",0,"橘日向","#ff7aa8"],["fabiniku",1,"神宮寺司","#7fb8ff"]]},
  {"title":"\"FA\"NTASYと!","originalArtist":"Luce Twinkle Wink☆","ver":"Luce Twinkle Wink☆","file":"fantasy-to","audio":"fantasy-to.mp3","subs":"fantasy-to.srt","fill":"assets/ref/timings/fantasy-to.json","theme":"fantasyTo","art":"fantasyTo","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"異世界美少女受肉おじさんと","tv":"異世界美少女受肉おじさんと","kicker":"ED","category":{"kind":"anime","label":"異世界美少女受肉おじさんと"},"cast":[["fabiniku",0,"橘日向","#ff7aa8"],["fabiniku",1,"神宮寺司","#7fb8ff"]]},
  {"title":"葛藤Tomorrow","originalArtist":"Lezel","ver":"Lezel","file":"kattou-tomorrow","audio":"kattou-tomorrow.mp3","subs":"kattou-tomorrow.srt","fill":"assets/ref/timings/kattou-tomorrow.json","theme":"kattouTomorrow","art":"kattouTomorrow","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"嘆きの亡霊は引退したい","tv":"嘆きの亡霊は引退したい","kicker":"OP","category":{"kind":"anime","label":"嘆きの亡霊は引退したい"},"cast":[["nagekiBourei",0,"クライ・アンドリヒ","#7d8cff"],["nagekiBourei",1,"リィズ･スマート","#ff7fb0"],["nagekiBourei",2,"シトリー・スマート","#ffb3c9"],["nagekiBourei",3,"ルーク・サイコル","#ff5a4d"],["nagekiBourei",4,"アンセム・スマート","#c9a26b"],["nagekiBourei",5,"ティノ・シェイド","#9fd8ff"]]},
  {"title":"すくりぃむ！","originalArtist":"P丸様。","ver":"P丸様。","file":"sukuriimu","audio":"sukuriimu.mp3","subs":"sukuriimu.srt","fill":"assets/ref/timings/sukuriimu.json","theme":"sukurimu","art":"sukurimu","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"嘆きの亡霊は引退したい","tv":"嘆きの亡霊は引退したい","kicker":"ED","category":{"kind":"anime","label":"嘆きの亡霊は引退したい"},"cast":[["nagekiBourei",0,"クライ・アンドリヒ","#7d8cff"],["nagekiBourei",1,"リィズ･スマート","#ff7fb0"],["nagekiBourei",2,"シトリー・スマート","#ffb3c9"],["nagekiBourei",3,"ルーク・サイコル","#ff5a4d"],["nagekiBourei",4,"アンセム・スマート","#c9a26b"],["nagekiBourei",5,"ティノ・シェイド","#9fd8ff"]]},
  {"title":"Heart To Heart","originalArtist":"中山愛梨沙","ver":"朝倉杏子","file":"heart-to-heart","audio":"heart-to-heart.mp3","subs":"heart-to-heart.srt","fill":"assets/ref/timings/heart-to-heart.json","theme":"heartToHeart","art":"heartToHeart","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"ToHeart2","kicker":"OP","category":{"kind":"game","label":"ToHeart2"},"cast":[["toheart2",0,"柚原このみ","#ffcf6b"],["toheart2",1,"姫百合珊瑚","#b79cff"],["toheart2",2,"小牧愛佳","#f29a5c"],["toheart2",3,"向坂環","#ff6fa5"]]},
  {"title":"ラブホイッスル","originalArtist":"CHiCO with HoneyWorks","ver":"Kotoha×めぐ","file":"love-whistle","audio":"love-whistle.mp3","subs":"love-whistle.srt","fill":"assets/ref/timings/love-whistle.json","theme":"loveWhistle","art":"loveWhistle","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"CHiCO with HoneyWorks","kicker":"CHiCO with HoneyWorks","category":{"kind":"artist","label":"CHiCO with HoneyWorks"},"cast":[["loveWhistle",0,"Kotoha","#3cc98a"],["loveWhistle",1,"めぐ","#ff8fa3"]]},
  {"title":"好き！雪！本気マジック","originalArtist":"Mitchie M","ver":"Kotoha","file":"suki-yuki-maji-magic","audio":"suki-yuki-maji-magic.mp3","subs":"suki-yuki-maji-magic.srt","fill":"assets/ref/timings/suki-yuki-maji-magic.json","theme":"sukiYukiMagic","art":"sukiYukiMagic","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"SNOW MIKU 2014","kicker":"SNOW MIKU 2014 テーマソング","category":{"kind":"artist","label":"Mitchie M"},"cast":[["snowMiku",0,"雪ミク","#5fe0c8"]]},
  {"title":"ありがとう","originalArtist":"いきものがかり","ver":"朱名","file":"arigatou","audio":"arigatou.mp3","subs":"arigatou.srt","fill":"assets/ref/timings/arigatou.json","theme":"arigatou","art":"arigatou","lead":6,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"RIOT MUSIC","kicker":"COVER","category":{"kind":"artist","label":"いきものがかり"},"cast":[['riot',0,'朝倉杏子','#4c60ae'],['riot',1,'皇美緒奈','#dd5375'],['riot',2,'伊月知世','#307183'],['riot',3,'白河しらせ','#b8822c'],['riot',4,'時庭らんぜ','#4c60ae'],['riot',5,'ミナミイズミ','#dd5375'],['riot',6,'朱名','#307183'],['riot',7,'メーメントヴァニタス','#b8822c'],['riot',8,'電信柱ちゃん','#4c60ae'],['riot',9,'宮島ルシェル','#dd5375'],['riot',10,'傘屋くぐる','#307183'],['riot',11,'凪原涼菜','#b8822c'],['riot',12,'道明寺ここあ','#4c60ae']]},
  {"title":"ラブホイッスル Alert！","originalArtist":"CHiCO with HoneyWorks","ver":"下野紘","file":"love-whistle-alert","audio":"love-whistle-alert.mp3","subs":"love-whistle-alert.srt","fill":"assets/ref/timings/love-whistle-alert.json","theme":"loveWhistleAlert","art":"loveWhistleAlert","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"CHiCO with HoneyWorks","kicker":"CHiCO with HoneyWorks","category":{"kind":"artist","label":"下野紘"},"cast":[["loveWhistleAlert",0,"僕","#5b8def"],["loveWhistleAlert",1,"琴音","#7fb6e8"],["loveWhistleAlert",2,"男友達","#f29ac2"]]},
  {"title":"ガラクタロード","originalArtist":"初星学園","ver":"藤田ことね","file":"garakuta","audio":"garakuta.mp3","subs":"garakuta.srt","fill":"assets/ref/timings/garakuta.json","theme":"garakuta","art":"garakuta","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"初星学園","kicker":"HATSUBOSHI GAKUEN","category":{"kind":"artist","label":"初星学園"},"cast":[["garakuta",0,"藤田ことね","#ffb13b"]]},
  {"title":"ジハンキズム","originalArtist":"ビバラッシュ","ver":"ビバラッシュ","file":"jihankism","audio":"jihankism.mp3","subs":"jihankism.srt","fill":"assets/ref/timings/jihankism.json","theme":"jihankism","art":"jihankism","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"自動販売機に生まれ変わった俺は迷宮を彷徨う","tv":"自動販売機に生まれ変わった俺は迷宮を彷徨う","kicker":"第3期 OP","category":{"kind":"artist","label":"ビバラッシュ"},"cast":[["vending",0,"ハッコン","#e98731"],["vending",1,"ラッミス","#df903b"],["vending",2,"ヒュールミ","#a15787"],["vending",3,"シュイ","#508459"],["vending",4,"ケリオイル","#946147"],["vending",5,"フィルミナ","#416ba6"],["vending",6,"熊会長","#406451"],["vending",7,"赤","#bb4c55"],["vending",8,"白","#7984a6"],["vending",9,"ミシュエル","#ab801c"],["vending",10,"ヘブイ","#756491"],["vending",11,"キコユ","#5f9bc3"],["vending",12,"スルリィム","#8b76af"],["vending",13,"ピティー","#739445"],["vending",14,"灰","#527fa5"]]},
  {"title":"Dream in the sky","originalArtist":"中山愛梨沙","ver":"中山愛梨沙","file":"dream-in-the-sky","audio":"dream-in-the-sky.mp3","subs":"dream-in-the-sky.srt","fill":"assets/ref/timings/dream-in-the-sky.json","theme":"dreamInTheSky","art":"dreamInTheSky","lead":0,"noBike":true,"photoAspect":1,"featureVocals":true,"outroMontage":true,"series":"こみっくパーティーPortable","kicker":"PSP OP","category":{"kind":"game","label":"こみっくパーティーPortable"},"cast":[["dreamInTheSky",0,"高瀬瑞希","#ff5c6c"]]},
  {"title":"君のままで","originalArtist":"元田恵美","ver":"元田恵美","file":"kimi-no-mama-de","audio":"kimi-no-mama-de.mp3","subs":"kimi-no-mama-de.srt","fill":"assets/ref/timings/kimi-no-mama-de.json","theme":"kimiNoMamaDe","art":"kimiNoMamaDe","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"こみっくパーティー","tv":"こみっくパーティー","kicker":"OP","category":{"kind":"anime","label":"こみっくパーティー"},"cast":[["kimiNoMamaDe",0,"高瀬瑞希","#d8304a"],["kimiNoMamaDe",1,"御影すばる","#7a4a2a"],["kimiNoMamaDe",2,"大庭詠美","#3fae4a"],["kimiNoMamaDe",3,"芳賀玲子","#8a5ad8"],["kimiNoMamaDe",4,"長谷部彩","#2a3a6a"],["kimiNoMamaDe",5,"塚本千紗","#f0c040"],["kimiNoMamaDe",6,"猪名川由宇","#d06020"],["kimiNoMamaDe",7,"牧村南","#8a6a4a"]]},
  {"title":"BROKEN GAMES","originalArtist":"FZMZ","ver":"FZMZ","file":"brokengames","audio":"brokengames.mp3","subs":"brokengames.srt","fill":"assets/ref/timings/brokengames.json","theme":"shanfro","art":"brokengames","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"シャングリラ・フロンティア〜クソゲーハンター、神ゲーに挑まんとす〜","tv":"シャングリラ・フロンティア〜クソゲーハンター、神ゲーに挑まんとす〜","kicker":"第1クール OP","category":{"kind":"anime","label":"シャングリラ・フロンティア"},"cast":[["shanfro",0,"サンラク","#f2c14e"],["shanfro",1,"エムル","#5aa8e0"],["shanfro",2,"サイガ-0","#e05a8a"],["shanfro",3,"アーサー・ペンシルゴン","#9a6ad9"],["shanfro",4,"オイカッツォ","#4caf50"],["shanfro",5,"ヴァイスアッシュ","#c9a34c"],["shanfro",6,"サイガ-100","#e0508a"],["shanfro",7,"Animalia","#45b8ad"],["shanfro",8,"キョージュ","#cc8833"],["shanfro",9,"ビィラック","#7f8fa6"],["shanfro",10,"夜襲のリュカオーン","#8b3a62"],["shanfro",11,"墓守のウェザエモン","#6c7a95"]]},
  {"title":"恋わずらい","originalArtist":"美崎しのぶ","ver":"美崎しのぶ","file":"koiwazurai","audio":"koiwazurai.mp3","subs":"koiwazurai.srt","fill":"assets/ref/timings/koiwazurai.json","theme":"koiwazurai","art":"koiwazurai","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"こみっくパーティー","kicker":"ED","category":{"kind":"game","label":"こみっくパーティー"},"cast":[["koiwazurai",0,"高瀬瑞希","#d8304a"],["koiwazurai",1,"御影すばる","#7a4a2a"],["koiwazurai",2,"大庭詠美","#3fae4a"],["koiwazurai",3,"芳賀玲子","#8a5ad8"],["koiwazurai",4,"長谷部彩","#2a3a6a"],["koiwazurai",5,"塚本千紗","#e8a030"],["koiwazurai",6,"猪名川由宇","#d06020"],["koiwazurai",7,"牧村南","#e090b0"]]},
  {"title":"Shuffle","originalArtist":"奥井雅美","ver":"羽竜メイ","file":"shuffle","audio":"shuffle.mp3","subs":"shuffle.srt","fill":"assets/ref/timings/shuffle.json","theme":"shuffle","art":"shuffle","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"遊☆戯☆王デュエルモンスターズ","tv":"遊☆戯☆王デュエルモンスターズ","kicker":"OP","category":{"kind":"anime","label":"遊☆戯☆王デュエルモンスターズ"},"cast":[["shuffle",0,"羽竜メイ","#ff4d8d"]]},
  {"title":"形の無い街を目指して","originalArtist":"Kaya","ver":"Kaya","file":"katachi-no-nai-machi","audio":"katachi-no-nai-machi.mp3","subs":"katachi-no-nai-machi.srt","fill":"assets/ref/timings/katachi-no-nai-machi.json","theme":"katachiNoNaiMachi","art":"katachiNoNaiMachi","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"こみっくパーティー","tv":"こみっくパーティー","kicker":"ED","category":{"kind":"anime","label":"こみっくパーティー"},"cast":[["kimiNoMamaDe",0,"高瀬瑞希","#d8304a"],["kimiNoMamaDe",1,"御影すばる","#7a4a2a"],["kimiNoMamaDe",2,"大庭詠美","#3fae4a"],["kimiNoMamaDe",3,"芳賀玲子","#8a5ad8"],["kimiNoMamaDe",4,"長谷部彩","#2a3a6a"],["kimiNoMamaDe",5,"塚本千紗","#f0c040"],["kimiNoMamaDe",6,"猪名川由宇","#d06020"],["kimiNoMamaDe",7,"牧村南","#8a6a4a"]]},
  {"title":"好き、お願い","originalArtist":"FRUITS ZIPPER","ver":"小清水透・倉持めると・栞葉るり・綺沙良・司賀りこ・珠乃井ナナ・早乙女ベリー","file":"suki-onegai","audio":"suki-onegai.mp3","subs":"suki-onegai.srt","fill":"assets/ref/timings/suki-onegai.json","theme":"sukiOnegai","art":"sukiOnegai","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"にじさんじ","kicker":"歌ってみた","category":{"kind":"artist","label":"にじさんじ"},"cast":[["sukiOnegai",0,"小清水透","#3dba8c"],["sukiOnegai",1,"倉持めると","#e6b325"],["sukiOnegai",2,"栞葉るり","#ff5c8a"],["sukiOnegai",3,"綺沙良","#8b6ad6"],["sukiOnegai",4,"司賀りこ","#ff8eb8"],["sukiOnegai",5,"珠乃井ナナ","#5ec8ea"],["sukiOnegai",6,"早乙女ベリー","#6aa4ff"]]},
  {"title":"ダ・カーポ ～第2ボタンの誓い～","originalArtist":"yozuca*","ver":"加藤恵（CV.安野希世乃）","file":"dai2-button","audio":"dai2-button.mp3","subs":"dai2-button.srt","fill":"assets/ref/timings/dai2-button.json","theme":"dai2Button","art":"dai2Button","lead":2,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"D.C.～ダ・カーポ～","kicker":"OP カバー","category":{"kind":"game","label":"D.C.～ダ・カーポ～"},"cast":[["dai2Button",0,"氷堂美智留","#7a62c4"],["dai2Button",1,"波島出海","#d06078"],["dai2Button",2,"加藤恵","#e23d4a"],["dai2Button",3,"霞ヶ丘詩羽","#c45a88"],["dai2Button",4,"安芸倫也","#4a7eb5"]]},
  {"title":"Rumbling hearts","originalArtist":"栗林みな実","ver":"霞ヶ丘詩羽（CV.茅野愛衣）","file":"rumbling-hearts","audio":"rumbling-hearts.mp3","subs":"rumbling-hearts.srt","fill":"assets/ref/timings/rumbling-hearts.json","theme":"rumblingHearts","art":"rumblingHearts","lead":3,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"君が望む永遠","kicker":"OP カバー","category":{"kind":"game","label":"君が望む永遠"},"cast":[["dai2Button",0,"氷堂美智留","#7a62c4"],["dai2Button",1,"波島出海","#d06078"],["dai2Button",2,"加藤恵","#e23d4a"],["dai2Button",3,"霞ヶ丘詩羽","#c45a88"],["dai2Button",4,"安芸倫也","#4a7eb5"]]},
  {"title":"季節を抱きしめて","originalArtist":"大藤史","ver":"加藤恵（CV.安野希世乃）","file":"kisetsu-wo-dakishimete","audio":"kisetsu-wo-dakishimete.mp3","subs":"kisetsu-wo-dakishimete.srt","fill":"assets/ref/timings/kisetsu-wo-dakishimete.json","theme":"kisetsuDakishimete","art":"kisetsuDakishimete","lead":2,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"季節を抱きしめて","kicker":"ED カバー","category":{"kind":"game","label":"季節を抱きしめて"},"cast":[["dai2Button",0,"氷堂美智留","#7a62c4"],["dai2Button",1,"波島出海","#d06078"],["dai2Button",2,"加藤恵","#e23d4a"],["dai2Button",3,"霞ヶ丘詩羽","#c45a88"],["dai2Button",4,"安芸倫也","#4a7eb5"]]},
  {"title":"Fly","originalArtist":"中山愛梨沙","ver":"中山愛梨沙","file":"fly-revolution","audio":"fly-revolution.mp3","subs":"fly-revolution.srt","fill":"assets/ref/timings/fly-revolution.json","theme":"flyRevolution","art":"flyRevolution","lead":3,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"こみっくパーティーRevolution","tv":"こみっくパーティーRevolution","kicker":"OP","category":{"kind":"anime","label":"こみっくパーティー"},"cast":[["fly",0,"猪名川由宇","#5a78c8"],["fly",1,"御影すばる","#f0c040"],["fly",2,"大庭詠美","#3fae4a"],["fly",3,"高瀬瑞希","#c45a78"],["fly",4,"長谷部彩","#3a4a6a"],["fly",5,"塚本千紗","#8a5ad8"],["fly",6,"牧村南","#e05040"]]},
  {"title":"一緒に暮らそう","originalArtist":"元田恵美","ver":"元田恵美","file":"issho-ni-kurasou","audio":"issho-ni-kurasou.mp3","subs":"issho-ni-kurasou.srt","fill":"assets/ref/timings/issho-ni-kurasou.json","theme":"isshoNiKurasou","art":"isshoNiKurasou","lead":3,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"こみっくパーティーRevolution","tv":"こみっくパーティーRevolution","kicker":"ED","category":{"kind":"anime","label":"こみっくパーティー"},"cast":[["fly",0,"猪名川由宇","#5a78c8"],["fly",1,"御影すばる","#f0c040"],["fly",2,"大庭詠美","#3fae4a"],["fly",3,"高瀬瑞希","#c45a78"],["fly",4,"長谷部彩","#3a4a6a"],["fly",5,"塚本千紗","#8a5ad8"],["fly",6,"牧村南","#e05040"]]},
  {"title":"スクランブル","originalArtist":"堀江由衣 with UNSCANDAL","ver":"堀江由衣 with UNSCANDAL","file":"scramble","audio":"scramble.mp3","subs":"scramble.srt","fill":"assets/ref/timings/scramble.json","theme":"scramble","art":"scramble","lead":3,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"スクールランブル","tv":"スクールランブル","kicker":"OP","category":{"kind":"anime","label":"スクールランブル"},"cast":[["scramble",0,"塚本天満","#e23a4a"],["scramble",1,"烏丸大路","#4a6a9a"],["scramble",2,"周防美琴","#3a4a9a"],["scramble",3,"沢近愛理","#e8a030"],["scramble",4,"塚本八雲","#6a6a8a"],["scramble",5,"花井春樹","#c8d060"],["scramble",6,"高野晶","#3a8a4a"],["scramble",7,"播磨拳児","#1a1a1a"]]},
  {"title":"オンナのコ♡オトコのコ","originalArtist":"小倉優子","ver":"小倉優子","file":"onna-otoko","audio":"onna-otoko.mp3","subs":"onna-otoko.srt","fill":"assets/ref/timings/onna-otoko.json","theme":"onnaOtoko","art":"onnaOtoko","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"スクールランブル","tv":"スクールランブル","kicker":"ED","category":{"kind":"anime","label":"スクールランブル"},"cast":[["scramble",0,"塚本天満","#e23a4a"],["scramble",1,"烏丸大路","#4a6a9a"],["scramble",2,"周防美琴","#3a4a9a"],["scramble",3,"沢近愛理","#e8a030"],["scramble",4,"塚本八雲","#6a6a8a"],["scramble",5,"花井春樹","#c8d060"],["scramble",6,"高野晶","#3a8a4a"],["scramble",7,"播磨拳児","#1a1a1a"]]},
  {"title":"せんちめんたる じぇねれ〜しょん","originalArtist":"時東ぁみ","ver":"時東ぁみ","file":"senchimental","audio":"senchimental.mp3","subs":"senchimental.srt","fill":"assets/ref/timings/senchimental.json","theme":"senchimental","art":"senchimental","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"スクールランブル 二学期","tv":"スクールランブル 二学期","kicker":"OP","category":{"kind":"anime","label":"スクールランブル"},"cast":[["nigakki",0,"塚本天満","#e23a4a"],["nigakki",1,"沢近愛理","#e8a030"],["nigakki",2,"周防美琴","#3a4a9a"],["nigakki",3,"播磨拳児","#1a1a1a"],["nigakki",4,"烏丸大路","#4a6a9a"],["nigakki",5,"花井春樹","#c8d060"],["nigakki",6,"高野晶","#3a8a4a"],["nigakki",7,"塚本八雲","#6a6a8a"]]},
  {"title":"？でわっしょい","originalArtist":"ゆの（阿澄佳奈）・宮子（水橋かおり）・ヒロ（後藤邑子）・沙英（新谷良子）","ver":"ゆの（阿澄佳奈）・宮子（水橋かおり）・ヒロ（後藤邑子）・沙英（新谷良子）","file":"wasshoi","audio":"wasshoi.mp3","subs":"wasshoi.srt","fill":"assets/ref/timings/wasshoi.json","theme":"wasshoi","art":"wasshoi","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"ひだまりスケッチ×365","tv":"ひだまりスケッチ×365","kicker":"OP","category":{"kind":"anime","label":"ひだまりスケッチ"},"cast":[["wasshoi",0,"ゆの","#e8b45a"],["wasshoi",1,"宮子","#f0d24a"],["wasshoi",2,"ヒロ","#4a4a9a"],["wasshoi",3,"沙英","#3ec0c8"],["wasshoi",4,"なずな","#f0a0b8"],["wasshoi",5,"夏目","#4060c0"],["wasshoi",6,"吉野屋先生","#1a8a4a"],["wasshoi",7,"校長先生","#d0c0a0"],["wasshoi",8,"大家さん","#a08060"]]},
  {"title":"さくらさくら咲く ～あの日君を待つ 空と同じで～","originalArtist":"marble","ver":"marble","file":"sakura-saku","audio":"sakura-saku.mp3","subs":"sakura-saku.srt","fill":"assets/ref/timings/sakura-saku.json","theme":"sakuraSaku","art":"sakuraSaku","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"ひだまりスケッチ×☆☆☆","tv":"ひだまりスケッチ×☆☆☆","kicker":"ED","category":{"kind":"anime","label":"ひだまりスケッチ"},"cast":[["sakuraSaku",0,"ゆの","#e8b45a"],["sakuraSaku",1,"宮子","#f0d24a"]]},
  {"title":"できるかなって☆☆☆","originalArtist":"ゆの（阿澄佳奈）・宮子（水橋かおり）・ヒロ（後藤邑子）・沙英（新谷良子）","ver":"ゆの（阿澄佳奈）・宮子（水橋かおり）・ヒロ（後藤邑子）・沙英（新谷良子）","file":"dekirukanatte","audio":"dekirukanatte.mp3","subs":"dekirukanatte.srt","fill":"assets/ref/timings/dekirukanatte.json","theme":"dekiruKanatte","art":"dekiruKanatte","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"ひだまりスケッチ×☆☆☆","tv":"ひだまりスケッチ×☆☆☆","kicker":"OP","category":{"kind":"anime","label":"ひだまりスケッチ"},"cast":[["dekiruKanatte",0,"ゆの","#e8b45a"],["dekiruKanatte",1,"宮子","#f0d24a"]]},
  {"title":"おーぷん☆きゃんばす","originalArtist":"ゆの（阿澄佳奈）・宮子（水橋かおり）・ヒロ（後藤邑子）・沙英（新谷良子）・乃莉（原田ひとみ）・なずな（小見川千明）","ver":"ゆの（阿澄佳奈）・宮子（水橋かおり）・ヒロ（後藤邑子）・沙英（新谷良子）・乃莉（原田ひとみ）・なずな（小見川千明）","file":"opencanvas","audio":"opencanvas.mp3","subs":"opencanvas.srt","fill":"assets/ref/timings/opencanvas.json","theme":"openCanvas","art":"openCanvas","lead":0,"noBike":true,"photoAspect":16/9,"featureVocals":true,"outroMontage":true,"series":"ひだまりスケッチ×ハニカム","tv":"ひだまりスケッチ×ハニカム","kicker":"OP","category":{"kind":"anime","label":"ひだまりスケッチ"},"cast":[["openCanvas",0,"ゆの","#e8b45a"],["openCanvas",1,"宮子","#f0d24a"],["openCanvas",2,"ヒロ","#e07090"],["openCanvas",3,"沙英","#6a5a9a"],["openCanvas",4,"乃莉","#4a90c8"],["openCanvas",5,"なずな","#d8c8b0"]]},
  {"title":"インフィニット","originalArtist":"岡咲美保","ver":"岡咲美保","file":"infinite","audio":"infinite.mp3","subs":"infinite.srt","fill":"assets/ref/timings/infinite.json","theme":"infinite","art":"infinite","lead":0,"noBike":true,"photoAspect":1.7777777777777777,"featureVocals":true,"outroMontage":true,"series":"Extreme Hearts","tv":"Extreme Hearts","kicker":"OP","category":{"kind":"anime","label":"Extreme Hearts"},"cast":[["casual",2,"小鷹咲希","#3cc39a"],["casual",1,"葉山陽和","#ee5b97"],["casual",0,"前原純華","#2ba6e1"],["casual",3,"橘雪乃","#8d6ad6"],["casual",4,"小日向理瀬","#f6a531"]]},
  {"title":"全力Challenger","originalArtist":"RISE","ver":"RISE","file":"zenryoku-challenger","audio":"zenryoku-challenger.mp3","subs":"zenryoku-challenger.srt","fill":"assets/ref/timings/zenryoku-challenger.json","theme":"zenryokuChallenger","art":"zenryokuChallenger","lead":2,"noBike":true,"photoAspect":1.7777777777777777,"featureVocals":true,"outroMontage":true,"series":"Extreme Hearts","tv":"Extreme Hearts","kicker":"キャラクターソング","category":{"kind":"anime","label":"Extreme Hearts"},"cast":[["idol",0,"小日向理瀬","#f6a531"],["idol",1,"前原純華","#2ba6e1"],["idol",2,"葉山陽和","#ee5b97"],["idol",3,"小鷹咲希","#3cc39a"],["idol",4,"橘雪乃","#8d6ad6"]]},
  {"title":"Happy Shiny Stories","originalArtist":"RISE","ver":"RISE","file":"happy-shiny-stories","audio":"happy-shiny-stories.mp3","subs":"happy-shiny-stories.srt","fill":"assets/ref/timings/happy-shiny-stories.json","theme":"happyShiny","art":"happyShiny","lead":0,"noBike":true,"photoAspect":1.7777777777777777,"featureVocals":true,"outroMontage":true,"series":"Extreme Hearts","tv":"Extreme Hearts","kicker":"キャラクターソング","category":{"kind":"anime","label":"Extreme Hearts"},"cast":[["happyShiny",0,"葉山陽和","#ee5b97"],["happyShiny",1,"小鷹咲希","#3cc39a"],["happyShiny",2,"前原純華","#2ba6e1"],["happyShiny",3,"橘雪乃","#8d6ad6"],["happyShiny",4,"小日向理瀬","#f6a531"]]},
  {"title":"無限大の魔法","originalArtist":"ミシェル・イェーガー（CV.市ノ瀬加那）","ver":"ミシェル・イェーガー（CV.市ノ瀬加那）","file":"mugendai-mahou","audio":"mugendai-mahou.mp3","subs":"mugendai-mahou.srt","fill":"assets/ref/timings/mugendai-mahou.json","theme":"mugendai","art":"mugendai","lead":0,"noBike":true,"photoAspect":1.7777777777777777,"featureVocals":true,"outroMontage":true,"series":"Extreme Hearts","tv":"Extreme Hearts","kicker":"キャラクターソング ソロver.","category":{"kind":"anime","label":"Extreme Hearts"},"cast":[["mugendai",5,"ミシェル・イェーガー","#d2c8cf"],["mugendai",0,"前原純華","#2ba6e1"],["mugendai",1,"葉山陽和","#ee5b97"],["mugendai",4,"小鷹咲希","#3cc39a"]]},
  {"title":"Hydrangea","originalArtist":"Snow Wolf","ver":"Snow Wolf","file":"hydrangea","audio":"hydrangea.mp3","subs":"hydrangea.srt","fill":"assets/ref/timings/hydrangea.json","theme":"hydrangea","art":"hydrangea","lead":0,"noBike":true,"photoAspect":1.7777777777777777,"featureVocals":true,"outroMontage":true,"series":"Extreme Hearts","tv":"Extreme Hearts","kicker":"キャラクターソング","category":{"kind":"anime","label":"Extreme Hearts"},"cast":[["hydrangea",0,"ミシェル・イェーガー","#d2c8cf"],["hydrangea",1,"アシュリー・ヴァンクロフト","#9b85ce"]]},
  {"title":"Buzz Everyday","originalArtist":"May-Bee","ver":"May-Bee","file":"buzz-everyday","audio":"buzz-everyday.mp3","subs":"buzz-everyday.srt","fill":"assets/ref/timings/buzz-everyday.json","theme":"buzzEveryday","art":"buzzEveryday","lead":0,"noBike":true,"photoAspect":1.7777777777777777,"featureVocals":true,"outroMontage":true,"series":"Extreme Hearts","tv":"Extreme Hearts","kicker":"キャラクターソング","category":{"kind":"anime","label":"Extreme Hearts"},"cast":[["buzzEveryday",0,"桜井羽月","#e0524f"],["buzzEveryday",1,"御社智","#f0c23a"],["buzzEveryday",2,"末宗祐里子","#f4a6b8"],["buzzEveryday",3,"本田千尋","#2ba6e1"],["buzzEveryday",4,"ティーナ・メルキース","#79c5a3"]]},
  {"title":"スイートマジック (Original Version)","originalArtist":"ろん","ver":"ろん","file":"sweet-magic","audio":"sweet-magic.mp3","subs":"sweet-magic.srt","fill":"assets/ref/timings/sweet-magic.json","theme":"sweetMagic","art":"sweetMagic","lead":0,"noBike":true,"photoAspect":1.7777777777777777,"featureVocals":true,"outroMontage":true,"series":"ろん","tv":"ろん","kicker":"Original Version","category":{"kind":"artist","label":"ろん"},"cast":[["sweetMagic",0,"ろん","#f0a0b8"]]},
  {"title":"Rise up Dream","originalArtist":"RISE","ver":"RISE","file":"rise-up-dream","audio":"rise-up-dream.mp3","subs":"rise-up-dream.srt","fill":"assets/ref/timings/rise-up-dream.json","theme":"riseUpDream","art":"riseUpDream","lead":0,"noBike":true,"photoAspect":1.7777777777777777,"featureVocals":true,"outroMontage":true,"series":"Extreme Hearts","tv":"Extreme Hearts","kicker":"挿入歌","category":{"kind":"anime","label":"Extreme Hearts"},"cast":[["riseUpDream",1,"葉山陽和","#ee5b97"],["riseUpDream",0,"小鷹咲希","#3cc39a"],["riseUpDream",2,"前原純華","#2ba6e1"]]},
  {"title":"Dreaming Soda","originalArtist":"LINK@Doll","ver":"LINK@Doll","file":"dreaming-soda","audio":"dreaming-soda.mp3","subs":"dreaming-soda.srt","fill":"assets/ref/timings/dreaming-soda.json","theme":"linkDoll","art":"linkDoll","lead":0,"noBike":true,"photoAspect":1.7777777777777777,"featureVocals":true,"outroMontage":true,"series":"Extreme Hearts","tv":"Extreme Hearts","kicker":"挿入歌","category":{"kind":"anime","label":"Extreme Hearts"},"cast":[["linkDoll",0,"綾辻舞花","#f0a0c0"],["linkDoll",1,"宮本椎奈","#7a8ad0"],["linkDoll",2,"内海雫","#e0b070"],["linkDoll",3,"相庭琴音","#d08090"],["linkDoll",4,"エマ・ベイリー","#f0a070"],["linkDoll",5,"花見沢杏奈","#f0d060"]]},
  {"title":"青空に逢えるよ","originalArtist":"葉山陽和（CV.野口瑠璃子）","ver":"葉山陽和（CV.野口瑠璃子）","file":"aozora","audio":"aozora.mp3","subs":"aozora.srt","fill":"assets/ref/timings/aozora.json","theme":"aozora","art":"aozora","lead":0,"noBike":true,"photoAspect":1.7777777777777777,"featureVocals":true,"outroMontage":true,"series":"Extreme Hearts","tv":"Extreme Hearts","kicker":"ソロ","category":{"kind":"anime","label":"Extreme Hearts"},"cast":[["aozora",0,"葉山陽和","#ee5b97"]]},
  {"title":"名もなき花","originalArtist":"葉山陽和（CV.野口瑠璃子）","ver":"葉山陽和（CV.野口瑠璃子）","file":"nanimonaki-hana","audio":"nanimonaki-hana.mp3","subs":"nanimonaki-hana.srt","fill":"assets/ref/timings/nanimonaki-hana.json","theme":"nanimonaki","art":"nanimonaki","lead":0,"noBike":true,"photoAspect":1.7777777777777777,"featureVocals":true,"outroMontage":true,"series":"Extreme Hearts","tv":"Extreme Hearts","kicker":"ソロ","category":{"kind":"anime","label":"Extreme Hearts"},"cast":[["nanimonaki",0,"葉山陽和","#ee5b97"]]},
  {"title":"好き、以外の言葉で","originalArtist":"小糸侑（CV.高田憂希）・七海燈子（CV.寿美菜子）","ver":"小糸侑（CV.高田憂希）・七海燈子（CV.寿美菜子）","file":"suki-igai","audio":"suki-igai.mp3","subs":"suki-igai.srt","fill":"assets/ref/timings/suki-igai.json","theme":"yagakimi","art":"yagakimi","lead":0,"noBike":true,"photoAspect":1.7777777777777777,"featureVocals":true,"outroMontage":true,"series":"やがて君になる","tv":"やがて君になる","kicker":"挿入歌","category":{"kind":"anime","label":"やがて君になる"},"cast":[["yagakimi",0,"小糸侑","#f0a0b8"],["yagakimi",1,"七海燈子","#d07090"]]},
  {"title":"hectopascal","originalArtist":"小糸侑（CV.高田憂希）・七海燈子（CV.寿美菜子）","ver":"小糸侑（CV.高田憂希）・七海燈子（CV.寿美菜子）","file":"hectopascal","audio":"hectopascal.mp3","subs":"hectopascal.srt","fill":"assets/ref/timings/hectopascal.json","theme":"yagakimi","art":"yagakimi","lead":0,"noBike":true,"photoAspect":1.7777777777777777,"featureVocals":true,"outroMontage":true,"series":"やがて君になる","tv":"やがて君になる","kicker":"ED","category":{"kind":"anime","label":"やがて君になる"},"cast":[["yagakimi",0,"小糸侑","#f0a0b8"],["yagakimi",1,"七海燈子","#d07090"]]},
];

// 每首歌一組配色：夏日向日葵、日出、黃昏星空、晴空疾風
const THEMES = {
  court: {sky:['#10203a','#41668b','#d5ad79'],pastel:['#eef5ff','#fff0dc'],accent:'#ffcf6e',accent2:'#ed6968',cool:'#94d6f5',deep:'#162d49',particle:'spark'},
  baseball: {sky:['#06374d','#237ca4','#c0e9f4'],pastel:['#fff8da','#e7f4fb'],accent:'#ffcc43',accent2:'#f49c36',cool:'#55cee4',deep:'#09283d',particle:'star'},
  growup:   {sky: ['#351429', '#b84b3b', '#ffcb42'], pastel: ['#fff8df', '#ffebbb'], accent: '#ffd64c', accent2: '#dd4058', cool: '#69c7c3', deep: '#301326', particle: 'spark'},
  summer:   {sky: ['#0b3d74', '#2f8fe0', '#bfeaff'], pastel: ['#fff8dc', '#d6f0ff'], accent: '#ffd23f', accent2: '#ff7b54', cool: '#5fd0ff', deep: '#0b2d55', particle: 'petal'},
  sunrise:  {sky: ['#22164a', '#b8487d', '#ffbf7a'], pastel: ['#fff1e6', '#ffe0ef'], accent: '#ffc35c', accent2: '#ff5f93', cool: '#a99bff', deep: '#2a1640', particle: 'spark'},
  twilight: {sky: ['#050820', '#2b2366', '#d0677a'], pastel: ['#eef0ff', '#ffe6ea'], accent: '#ffd56b', accent2: '#9c7bff', cool: '#62d4ff', deep: '#14123a', particle: 'star'},
  // 我與國中畢業紀念冊的對話：畢業冊的牛皮紙與午後陽光，整首走暖黃，連暗部也不帶紫
  yearbook: {sky: ['#4a2e06', '#d99b1d', '#ffeaa8'], pastel: ['#fffdf1', '#ffedbe'], accent: '#ffd63c', accent2: '#ff9227', cool: '#ffc247', deep: '#33210a', particle: 'star',
             film: ['28,18,4', '48,30,8', '20,12,2'], screen: ['32,20,4', '58,34,8', '44,26,4'],
             floor: ['26,18,4', '12,8,2'], road: ['46,32,14', '22,15,7'],
             ink: '34,22,6', shade: '22,14,2', starInk: '#ffe9a8', bkInk: '#ffe3a0', paperDots: '150,110,50',
             charTint: '40,26,6', charFloor: '46,30,6',
             pop: ['#ffd23f', '#ff9227', '#fff0b8', '#e8a11c', '#ffb703', '#f7d98a']},
  wind:     {sky: ['#0e3a66', '#49b4ef', '#e8f8ff'], pastel: ['#f3fbff', '#e5fff6'], accent: '#ffe14a', accent2: '#3ec6ff', cool: '#d7f6ff', deep: '#0c2748', particle: 'wind'},
  pit:      {sky: ['#431a6b', '#ff79b8', '#ffe9a8'], pastel: ['#fff3fb', '#eafaff'], accent: '#ff4f9a', accent2: '#31d3c6', cool: '#ffd166', deep: '#2a1146', particle: 'dot'},
  lucky:    {sky: ['#4a0a16', '#c8202f', '#ffd98a'], pastel: ['#fff6e2', '#ffe4e6'], accent: '#ffd23f', accent2: '#ff4d6d', cool: '#ffb703', deep: '#33070f', particle: 'coin'},
  // 超かぐや姫！：祭典夜的紫藍到燈籠橘，配上升的燈籠光點
  kaguya:   {sky: ['#120e34', '#5a2472', '#ffb45e'], pastel: ['#fff2f8', '#ffe9d2'], accent: '#ffcf6a', accent2: '#ff7fae', cool: '#9ad7ff', deep: '#1a0f33', particle: 'lantern'},
  // 月に向かって撃て：深夜藍到月面紫，配瞄準鏡的冷白與擊發紅
  tsuki:    {sky: ['#040a22', '#1b2a68', '#6d5aa6'], pastel: ['#eef3ff', '#ffe7ef'], accent: '#8fd8ff', accent2: '#ff5f7a', cool: '#ffe9a8', deep: '#060a1e', particle: 'star'},
  // 声の軌跡：深夜藍到霧青，配聲音的冷白與一點粉
  voice:    {sky: ['#040b26', '#153a68', '#6d9bc0'], pastel: ['#eef7ff', '#e6f3ff'], accent: '#7fe3ff', accent2: '#ff9bb5', cool: '#cfe9ff', deep: '#050a1e', particle: 'star'},
  // DAYS!：放學後的晴空到向日葵黃，白日版的馬戲團，花瓣一路往上飄
  days:     {sky: ['#0c4a86', '#48b2e8', '#ffe7ad'], pastel: ['#fffdf2', '#e9f8ff'], accent: '#ffd23f', accent2: '#ff8a3d', cool: '#8fe4ff', deep: '#0a2c52', particle: 'petal'},
  // 完璧じゃないわたし：薔薇色的聚光燈配金邊，假面底下才是真心
  perfect:  {sky: ['#2a0b24', '#a33a63', '#ffd9e2'], pastel: ['#fff6f2', '#ffe3ec'], accent: '#ffd36e', accent2: '#ff6f9c', cool: '#a9e8ff', deep: '#230a1e', particle: 'spark'},
  // 最最最高級のお世話して：貴皇學院的深夜藍到金色午後，白制服在暗底上最亮
  osewa:    {sky: ['#0a1330', '#2b3f7d', '#ffd7a1'], pastel: ['#fffaf0', '#ffe8cf'], accent: '#ffd166', accent2: '#ff7a9c', cool: '#bfe3ff', deep: '#0a1024', particle: 'spark'},
  // FX戦士くるみちゃん：交易畫面的深夜藍到洋紅，配 K 線的紅綠與告警橘
  fx:       {sky: ['#05081c', '#231a5e', '#8e1f5e'], pastel: ['#eef1ff', '#ffe6f0'], accent: '#ff4d6d', accent2: '#3ee0a0', cool: '#ffd166', deep: '#05061a', particle: 'spark'},
  // 人にやさしく：旅途小鎮的黃昏到夜色，路燈的暖橘與天空的藍紫
  rolling:  {sky: ['#0d1430', '#2d4a7a', '#e8c48a'], pastel: ['#fdf6e6', '#ffe6c4'], accent: '#ffb545', accent2: '#ff6f8e', cool: '#6fc8f0', deep: '#0a0f24', particle: 'spark'},
  // 未来は僕等の手の中：不良漫畫的夕陽與鐵鏽紅，配制服深藍
  mirai:    {sky: ['#120c1c', '#7a2f2a', '#f0a94a'], pastel: ['#fff3dd', '#ffd7a8'], accent: '#ffb03a', accent2: '#e0452f', cool: '#5aa8d8', deep: '#0d0a16', particle: 'spark'},
  // 負け犬たちのレクイエム：同一組人物的黑暗版，深紫黑到血紅，配灰白餘燼
  makeinu:  {sky: ['#07060c', '#2a0d1c', '#8e1b22'], pastel: ['#efe6e4', '#d8bfc0'], accent: '#e03a3a', accent2: '#9b6bd6', cool: '#7f8fa8', deep: '#050409', particle: 'star'},
  // Chase the Light!：高速電子金屬，深夜藍到電光青，配洋紅脈衝
  chase:    {sky: ['#03040e', '#102a63', '#41d8ff'], pastel: ['#eaf8ff', '#c9e6ff'], accent: '#41e0ff', accent2: '#ff3d9a', cool: '#8b6bff', deep: '#02030a', particle: 'spark'},
  // CからはじまるABC：日式搖滾的晴天色，奶油黃到橙紅，配青綠點綴
  abc:      {sky: ['#1d2a52', '#f0a03a', '#ffe9a8'], pastel: ['#fffdf3', '#ffe6b8'], accent: '#ff8a2b', accent2: '#e8402f', cool: '#3fc7b4', deep: '#231a12', particle: 'spark'},
  // 遊戲畫面的深藍到霓虹青，配洋紅的箭頭與血條
  rpg:      {sky: ['#050a1e', '#123a6e', '#5ff0e0'], pastel: ['#eafcff', '#c8e8ff'], accent: '#3ff0c8', accent2: '#ff4fa8', cool: '#7d8cff', deep: '#03061a', particle: 'spark'},
  // 月の爆撃機：深夜的鈷藍與銀白月光，配警示紅
  bakugeki: {sky: ['#03040f', '#12244a', '#cfd8ea'], pastel: ['#eef2fa', '#cfd8e8'], accent: '#dfe8f5', accent2: '#d8323a', cool: '#6f8fd8', deep: '#02030a', particle: 'star'},
  // 英雄にあこがれて：鏽紅與鐵灰的少年叛逆，配警示黃
  eiyuu:    {sky: ['#140a0a', '#6a2418', '#e8a441'], pastel: ['#fff1e0', '#ffd9b0'], accent: '#ffb02e', accent2: '#c9302c', cool: '#6a8ab0', deep: '#0e0706', particle: 'spark'},
  // 1000のバイオリン：冒險的晴空藍與草原綠，配金色琴弦
  violin:   {sky: ['#0a2a4a', '#2f86c8', '#bfe8b0'], pastel: ['#f2fff4', '#d8f0ff'], accent: '#ffd24a', accent2: '#3fb87a', cool: '#5fd0e8', deep: '#08203a', particle: 'petal'},
  // 脳天気：正午的晴空與白雲，配檸檬黃
  notenki:  {sky: ['#1a5fa8', '#6fc0ee', '#fff6cc'], pastel: ['#ffffff', '#fff2c4'], accent: '#ffd93a', accent2: '#ff8a3a', cool: '#7fe0d0', deep: '#0f3a66', particle: 'spark'},
  // TRAIN-TRAIN：夜行列車的深藍與前燈的琥珀
  traintrain:{sky: ['#050a18', '#16305c', '#e8b45a'], pastel: ['#fdf3e2', '#ffe0b0'], accent: '#ffc247', accent2: '#d84a3a', cool: '#6fa8e0', deep: '#04060f', particle: 'spark'},
  // シャララ：童話感的粉紫與奶油黃
  sharara:  {sky: ['#2a1840', '#a45a9e', '#ffd9a8'], pastel: ['#fff2fa', '#ffe4f0'], accent: '#ffb0d8', accent2: '#ffd166', cool: '#a88ce0', deep: '#1c0f2c', particle: 'star'},
  // STONES：苔綠與石灰，溪谷的石頭
  stones:   {sky: ['#0e1a12', '#3d6a4a', '#cfd8b8'], pastel: ['#f4f8ea', '#dce8c8'], accent: '#9ed06a', accent2: '#d8a24a', cool: '#7fc8b8', deep: '#08120c', particle: 'petal'},
  // 夕暮れ：晚霞的橘紅到紫
  yuugure:  {sky: ['#2a1030', '#c2452f', '#ffcf7a'], pastel: ['#fff3e0', '#ffd8c0'], accent: '#ff8a3a', accent2: '#c9305a', cool: '#8f6bd6', deep: '#1c0a1e', particle: 'spark'},
  // 終わらない歌：深夜的紅與黑，配白色標語
  owaranai: {sky: ['#0a0508', '#4a0f18', '#c8302a'], pastel: ['#f6eeee', '#e0c8c8'], accent: '#e83a32', accent2: '#ffd24a', cool: '#8a8a9a', deep: '#060304', particle: 'star'},
  // INSIDE IDENTITY：封面的紅底與黑色撕紙邊，舞台走暗紅到緋紅，配白色手寫字
  inside:   {sky: ['#1a0207', '#8c0f1c', '#ff5f74'], pastel: ['#fff0f2', '#ffd3da'], accent: '#ffd166', accent2: '#ff3f5f', cool: '#ff9fb0', deep: '#140208', particle: 'spark'},
  // 世界に一つだけの花：花店的清晨青綠到淡粉，花瓣一路往下飄，每朵都不一樣
  hana:     {sky: ['#12362f', '#2f7f6b', '#ffd9e4'], pastel: ['#fffaf3', '#ffe9f0'], accent: '#ffd23f', accent2: '#ff7b9c', cool: '#a8e6cf', deep: '#0d2622', particle: 'petal'},
  // 浪漫飛行：JAL 旺季的青空到地平線的暖金，風從畫面兩側掠過
  romantic: {sky: ['#0a3d78', '#38a9dd', '#ffe7b0'], pastel: ['#f2fbff', '#ffeccb'], accent: '#ffd24a', accent2: '#ff6b4a', cool: '#9fe8ff', deep: '#08284e', particle: 'wind'},
  // 喜劇：SPY×FAMILY 的黃昏街燈，深紫夜色轉暖橘，字幕帶一點玫瑰色
  kigeki:   {sky: ['#1b1030', '#7a3b5c', '#ffc48a'], pastel: ['#fff4e8', '#ffe0d2'], accent: '#ffc861', accent2: '#ff7a6b', cool: '#8fd3ff', deep: '#170c26', particle: 'petal'},
  // 色彩：像插圖一樣的日常，晴空藍綠轉到暖砂金，感性是混在一起的顏料
  shikisai: {sky: ['#0e2a4a', '#2f8f96', '#ffd9a8'], pastel: ['#fffdf2', '#e6f7ff'], accent: '#ffd23f', accent2: '#ff5f9e', cool: '#6fe0d0', deep: '#0a1e36', particle: 'petal'},
  // 幼なじみが絶対に負けないラブコメ：復讐的深藍轉成幸運草的嫩綠，配橘色領帶與緞帶
  osamake:  {sky: ['#14213d', '#2a6b7c', '#ffd6a5'], pastel: ['#fdf7ef', '#ffe8d2'], accent: '#ff8c42', accent2: '#2fb380', cool: '#7ad4e8', deep: '#0d1526', particle: 'spark'},
  // ED〈戦略的で予測不能なラブコメディのエンディング曲〉：兩位主角的戀愛作戰，
  // 從紫紅打到暖橘，粉紅與青綠是兩邊各自的代表色
  osamakeED:{sky: ['#2b1055', '#7b2d8e', '#ffd6a5'], pastel: ['#fff3fb', '#ffe8f2'], accent: '#ff5f9e', accent2: '#2fc9b8', cool: '#8fd8ff', deep: '#1b0a33', particle: 'spark'},
  // 第9話挿入歌〈パラダイスSOS〉：海邊真夏的亮藍到珊瑚橘，
  // 三位少女的夏日約會，陽光粒一路往上跳
  osamakeSOS:{sky: ['#0a4f7a', '#3fb8d8', '#ffd9a0'], pastel: ['#fff6ea', '#dff3ff'], accent: '#ffd23f', accent2: '#ff7a5c', cool: '#8fe8ff', deep: '#08303f', particle: 'spark'},
  // 乙女ゲー世界はモブに厳しい世界です：官方版的紅與金，深夜的貴族學院藍當底
  mobseka:  {sky: ['#0a1026', '#1d3f7a', '#f2d3a8'], pastel: ['#fff6ea', '#ffe3d4'], accent: '#e60716', accent2: '#c6b87c', cool: '#7fb2e8', deep: '#080c1a', particle: 'spark'},
  // 女神のカフェテラス：海邊喫茶店「Familia」的奶油與琥珀，深棕的室內與海水的青綠
  goddess:  {sky: ['#3a2418', '#8c5a34', '#ffd9a0'], pastel: ['#fff6e8', '#ffe9cf'], accent: '#ffc65c', accent2: '#e2725b', cool: '#7fd6d0', deep: '#241409', particle: 'spark',
             film: ['30,20,12', '52,34,18', '22,14,8'], screen: ['34,22,12', '62,38,20', '44,26,12'],
             floor: ['28,18,10', '14,9,5'], road: ['46,32,14', '22,15,7'],
             ink: '34,22,12', shade: '22,14,6', starInk: '#ffe9b8', bkInk: '#ffe3a0', paperDots: '170,130,70',
             charTint: '44,28,12', charFloor: '50,32,14',
             pop: ['#ffc65c', '#e2725b', '#fff0c8', '#f0a93c', '#ffb703', '#f7d98a']},
  // soldier game：軍裝與儀式的緞紅與金，配合單曲封面的紅色菱格底
  soldier:  {sky: ['#1d0a2a', '#8f1338', '#ffd98a'], pastel: ['#fff2e6', '#ffe0e0'], accent: '#ffd23f', accent2: '#e8455f', cool: '#8fb8ff', deep: '#140620', particle: 'spark'},
  // 星のダイアローグ：星夜 → 紅幕 → 舞台地板，星屑一路往上掉，整首帶劇場的重量
  revue:    {sky: ['#120a2e', '#5c1233', '#d9a05a'], pastel: ['#fff7f0', '#ffe1e8'], accent: '#ffd166', accent2: '#ff4d6d', cool: '#9ad9ff', deep: '#070a1c', particle: 'star'},
  // Aランクパーティ：迷宮的石板藍轉到四葉草的綠，遠處王都的黃金光
  aparank:   {sky: ['#07122a', '#1d4a58', '#e8b45a'], pastel: ['#f2fff4', '#ffeacb'], accent: '#ffd166', accent2: '#4fbf8f', cool: '#7fd6e8', deep: '#040a16', particle: 'spark'},
  // バタフライエフェクト：龍ヶ嬢七々々の埋蔵金的夜與蝶。深藍夜色轉成紅蝶的翼色，
  // 翅膀一樣的碎片一路往上飄
  butterfly:{sky: ['#070a1c', '#2b2358', '#a8395e'], pastel: ['#f1effd', '#ffe1ea'], accent: '#ffc65c', accent2: '#e04a6a', cool: '#7fe3ff', deep: '#04050e', particle: 'petal'},
  // 微かな密かな確かなミライ：最深夜色裡的一點光。深藍轉成暮色的玫瑰金，
  // 星屑一路往上飄，像那首歌往前跑的衝動
  mirai:    {sky: ['#080c22', '#252a5c', '#d39a86'], pastel: ['#f4f1ff', '#ffe9e2'], accent: '#ffd79a', accent2: '#c76fa8', cool: '#8fd4ff', deep: '#05071a', particle: 'star'},
  // 目覚めRETURNER：夜が明け都不用，天亮要自己叫醒。深紫的皮肉底色翻上紅蓮的
  // 舞台光，火星一路往上燒，像那句「目覚めていいんだ」
  awaken:   {sky: ['#160a22', '#4d1140', '#cf4a6e'], pastel: ['#f8edff', '#ffe4ef'], accent: '#ffcf5c', accent2: '#ff5f7e', cool: '#7ce0ff', deep: '#0c0513', particle: 'spark'},
  // ドライブイン鳥：佐賀縣公路旁的黃昏。深紫的夜色翻上烤雞攤的暖橘，
  // 招牌的紅與霓虹的藍一起亮，紙屑般的火星一路往上飄
  saga:     {sky: ['#1c1030', '#5a2a4e', '#d97a4e'], pastel: ['#fff6e8', '#ffe6cf'], accent: '#ffd166', accent2: '#ff6b4a', cool: '#7fd8ff', deep: '#120a20', particle: 'spark'},
  // すきっちゃん！からチュッ：唐津的玄界灘藍轉成唐津くんち的祭典紅，
  // 山車的金與唐津燒的藍一起亮，提燈一路往上飄
  karatsu:  {sky: ['#061a3a', '#1f5f96', '#e8a14e'], pastel: ['#f4faff', '#ffe8d0'], accent: '#ffd166', accent2: '#ff5f6d', cool: '#6fd8ff', deep: '#04101f', particle: 'lantern'},
  // DEAD or RAP！！！：第2話的 rap battle。深紫夜色翻上喪屍偶像的霓虹紅，
  // 螢光一道一道閃過，像台上的兩個偶像互相嗆聲
  deadrap:  {sky: ['#1a0b26', '#4a1540', '#e0436f'], pastel: ['#fff0f4', '#ffe2ea'], accent: '#ff7ba8', accent2: '#ffd166', cool: '#6fe6ff', deep: '#0d0514', particle: 'spark'},
  // 特攻DANCE：夜露死苦的喊聲。深夜紫翻上血紅的破曉，
  // 骨白的和聲與冷鐵藍一起亮，火星一路往上飄
  tokkou:   {sky: ['#0b0512', '#4d0f22', '#b02a2a'], pastel: ['#f7efe8', '#ffe0cf'], accent: '#ff6b3d', accent2: '#ffd166', cool: '#8fb8ff', deep: '#07030b', particle: 'spark'},
  // ゼリーフィッシュ：夏天的海。深海藍翻上透光的淺青，
  // 水母的半透明粉橘與珊瑚礁的暖橘，水泡一路往上飄
  jelly:    {sky: ['#05203a', '#0d6b8c', '#8fe6d6'], pastel: ['#f0fbff', '#ffe4ef'], accent: '#ffd166', accent2: '#ff7fae', cool: '#7fe3ff', deep: '#04141f', particle: 'dot'},
  // FLAGをはためかせろ：第12話的應援歌。白天藍天翻上旗幟的金，
  // 風從畫面裡一路吹過，把「FLAGをはためかせろ」喊出來
  flag:     {sky: ['#0b3a70', '#3f9ede', '#e6f6ff'], pastel: ['#f8fdff', '#fff3d6'], accent: '#ffd23f', accent2: '#ff5f6d', cool: '#bfe9ff', deep: '#06203f', particle: 'wind'},
  // 小島食品工場社歌：曬魷魚的工場與夕陽。深紅轉成烤魷魚的金黃，
  // 乾物的碎片隨節拍灑下來
  sakana:   {sky: ['#2b0a18', '#8c1f3f', '#f0b45a'], pastel: ['#fff5e8', '#ffe4e2'], accent: '#ffd166', accent2: '#e04a6a', cool: '#8fd4ff', deep: '#1a0510', particle: 'spark'},
  // 暗殺教室：粉紅教室與白色愛心，配制服的深藍與木頭桌的暖褐
  ansatsu:  {sky: ['#3a1636', '#d9709a', '#ffd9e4'], pastel: ['#fff4f8', '#ffe0ec'], accent: '#ffd166', accent2: '#ff6f9c', cool: '#9fd8ff', deep: '#2a0f28', particle: 'petal'},
  // 青春…サツバツ論！：暗殺教室第一期 OP。唱片封面的黃黑配色，
  // 炭黑的底往上翻成夕陽黃，殺せんせー的亮黃配著攻擊的橘紅
  satsubatsu:{sky: ['#1c1405', '#8a6410', '#ffd83d'], pastel: ['#fff8e2', '#ffeab4'], accent: '#ffd83d', accent2: '#ff5f3d', cool: '#7fd8ff', deep: '#120e05', particle: 'spark'},
  // 負けヒロインが多すぎる！：放學後操場的晴空往下轉成加油應援的青草，配專輯的青綠
  makeine:  {sky: ['#0c4a86', '#4fb2ea', '#f2fbe8'], pastel: ['#fbfff2', '#e6f6ff'], accent: '#9ed64a', accent2: '#ff7b54', cool: '#8fe4ff', deep: '#0a2c52', particle: 'spark'},
  // feel my soul：單曲封面的紅框與夕照的書庫，深紅往上翻成奶油色的光
  makeineSoul: {sky: ['#2b0710', '#8f1f2c', '#ffe3c6'], pastel: ['#fff6ec', '#ffe0d4'], accent: '#ff7b54', accent2: '#ffc857', cool: '#9fd8ff', deep: '#190409', particle: 'petal'},
  // 上を向いて歩こう：MV 的白紙夜空。深藍往上翻成月色，配 MV 裡那顆黃色月牙
  sukiyaki: {sky: ['#080c24', '#243063', '#6b6391'], pastel: ['#f4f7ff', '#ffeef2'], accent: '#ffd98a', accent2: '#ff9fb0', cool: '#9fd0ff', deep: '#070c22', particle: 'star'},
  // 恋愛フロップス OP／ED：紫羅蘭往上翻成粉紅與金色的閃電
  loveflops: {sky: ['#241046', '#7a3fb0', '#ffb86b'], pastel: ['#f7f0ff', '#ffe6ef'], accent: '#ffd166', accent2: '#ff5fa2', cool: '#b79bff', deep: '#1a0b33', particle: 'spark'},
  // lost in the white／With You：雪白世界與冰藍天光
  loveflopsWhite: {sky: ['#0b1a3a', '#6f8fc4', '#f4f8ff'], pastel: ['#f7fbff', '#e6f0ff'], accent: '#bfe0ff', accent2: '#ff9ec4', cool: '#d8ecff', deep: '#0a1730', particle: 'star'},
  // ガールフレンド（仮）：粉紅波點與奶油黃，像貼滿貼紙的筆記本
  girlfriend: {sky: ['#6a1f4a', '#ff7fb8', '#fff0c8'], pastel: ['#fff5fb', '#ffe9f2'], accent: '#ffd166', accent2: '#ff6fa8', cool: '#9fe0ff', deep: '#3d1229', particle: 'spark'},
  // 進化系Girl：舞台的洋紅與鈷藍燈光
  girlfriendShinka: {sky: ['#120a2e', '#7a2a8f', '#ff8fc0'], pastel: ['#fff3fb', '#e6f2ff'], accent: '#ffd166', accent2: '#4fd6ff', cool: '#9fe0ff', deep: '#0d0820', particle: 'star'},
  // はれるかなぁ：晴天午後的粉藍與奶油黃
  girlfriendHare: {sky: ['#3a6fb0', '#9fd8ff', '#fff4d6'], pastel: ['#f6fbff', '#fff1f6'], accent: '#ffd166', accent2: '#ff8fb8', cool: '#9fe0ff', deep: '#17335c', particle: 'petal'}
,
  // 死んだ！／泥棒建設：深夜紫到洋紅的萬聖夜舞台，滿月金黃與霓虹粉
  shinda: {sky: ['#0a0722', '#3b1560', '#c42f6c'], pastel: ['#fff2fb', '#ffe3ef'], accent: '#ffd447', accent2: '#ff3d81', cool: '#7ef0ff', deep: '#120826', particle: 'star'},
  // Shape My Story／ステラ女学院高等科C3部：森林迷霧的深綠與天光，搭配 Pink × Blue 的青春色彩
  shapeMyStory: {sky: ['#0e1f1d', '#33554c', '#c9dbd2'], pastel: ['#f2f7f4', '#e8f1fb'], accent: '#f28fa8', accent2: '#5aa6e8', cool: '#a8e0cf', deep: '#0b1715', particle: 'wind'},
  // スマイル／森七菜：晴空藍、草地新綠與向日葵金，輕快的午後微風
  smile: {sky: ['#3f8fc9', '#9fd8f5', '#fff3cf'], pastel: ['#f7fcff', '#fff9e6'], accent: '#ffd23f', accent2: '#ff8a5c', cool: '#8fe0b8', deep: '#17415e', particle: 'petal'},
  // おいでよ亀有／こちら葛飾区亀有公園前派出所：雨後午後與商店街的晴空、海風和金色夕照
  oideyoKameari: {sky: ['#185a9e', '#4daee8', '#ffe6ad'], pastel: ['#f4fbff', '#fff2dc'], accent: '#ffd166', accent2: '#ff7f6b', cool: '#8de0e0', deep: '#123a63', particle: 'spark'},
  // Everybody Can Do!／こちら葛飾区亀有公園前派出所：晴空藍、太陽金與疾走紅，對應高架公路上的夏日疾馳
  everybodyCanDo: {sky: ['#0f4fb8', '#3fa9f5', '#ffe08a'], pastel: ['#f5fbff', '#fff3d6'], accent: '#ffd23f', accent2: '#ff5f5f', cool: '#7fe3ff', deep: '#0f2f63', particle: 'spark'},
  // 淑女の夢は万華鏡／奥菜恵：萬華鏡般轉動的洋紅、靛紫與土耳其藍，配上金色星芒
  ladyKaleidoscope: {sky: ['#2a0f4a', '#a82a8f', '#ffd3a6'], pastel: ['#fff4fb', '#e8f7ff'], accent: '#ffd166', accent2: '#ff4f9a', cool: '#5fe0d0', deep: '#1e0b3a', particle: 'spark'},
  // いいことあるさ／THE COLLECTORS：雨過天晴的天空、暖陽金與草地新綠
  iiKotoAruSa: {sky: ['#266cb4', '#5ea8e8', '#fff2cf'], pastel: ['#f5fbff', '#fff9e8'], accent: '#ffd166', accent2: '#ff8a5c', cool: '#8fe0b8', deep: '#123a63', particle: 'petal'},
  // 渚の女王様／8cm lover 〜男性 VOCAL〜：盛夏晴空、碧海、沙灘與太陽金
  nagisa: {sky: ['#0f6fc0', '#48b6f0', '#fff0c2'], pastel: ['#f4fbff', '#fff6e0'], accent: '#ffd23f', accent2: '#ff5f8a', cool: '#7fe7e0', deep: '#0d3a63', particle: 'spark'},
  // ブウェーのビヤビヤ／所ジョージ：蔚藍天空、爆發的奶油黃速度線與朱紅動作星芒
  buweeNoBiyabiya: {sky: ['#0b3d8c', '#2f8fe0', '#ffe27a'], pastel: ['#fffbe8', '#e6f4ff'], accent: '#ffd23f', accent2: '#ff5a4f', cool: '#7ef0ff', deep: '#0a2a5e', particle: 'spark'},
  // ジュゲム（こち亀バージョン）：大江戶夜祭的深靛夜空翻成朱紅夕照，燈籠金與落雷黃
  jugeum: {sky: ['#120a2e', '#5b1e5e', '#ff8a4c'], pastel: ['#fff3e6', '#ffe1ef'], accent: '#ffd166', accent2: '#ff5a4f', cool: '#9fd8ff', deep: '#140a26', particle: 'spark'},
  // ナイスな心意気／嵐：盛夏晴空、檸檬黃與朱橙的元氣配色，呼應單曲封面的明亮黃底
  naisuNaKokoroiki: {sky: ['#1b78c8', '#5fc4f2', '#ffe98a'], pastel: ['#fffdf2', '#eef9ff'], accent: '#ffd23f', accent2: '#ff6b4a', cool: '#7fe7e0', deep: '#123a63', particle: 'spark'},
  // ダイヤモンドハッピー／蓮ノ空女学院スクールアイドルクラブ：粉紅偶像舞台、薄荷綠與檸檬金，閃耀鑽石光
  diamondHappy: {sky: ['#c2185b', '#ff7eb0', '#ffe9b0'], pastel: ['#fff5fa', '#eefcf6'], accent: '#ffd23f', accent2: '#ff5f9e', cool: '#6fe6c8', deep: '#4a1030', particle: 'spark'},
  // 常夏☆サンシャイン／みらくらぱーく！：盛夏晴空、碧海與沙灘的亮藍金黃，陽光粒一路閃耀
  manatsuSunshine: {sky: ['#0a4f9a', '#3fb0ee', '#ffe9a8'], pastel: ['#fffdf2', '#e6f7ff'], accent: '#ffd23f', accent2: '#ff6b6b', cool: '#7fe7e0', deep: '#08305f', particle: 'spark'},
  // 夏色えがおで1,2,Jump!／蓮ノ空女学院スクールアイドルクラブ：盛夏晴空、碧海沙灘與夏色粉黃
  natsuiroEgao: {sky: ['#0a6fd0', '#48bdf5', '#fff2c0'], pastel: ['#f5fcff', '#fff9e6'], accent: '#ffd23f', accent2: '#ff5f8a', cool: '#7fe7e0', deep: '#0d3a66', particle: 'spark'},
  // 僕らのLIVE 君とのLIFE／蓮ノ空女学院スクールアイドルクラブ：封面六色格紋的粉紅、檸檬黃與晴空春日配色
  bokuraNoLive: {sky: ['#ff9ecb', '#ffd98a', '#bfe8ff'], pastel: ['#fff7fb', '#fffbea'], accent: '#ffd23f', accent2: '#ff6fa8', cool: '#7fe0e6', deep: '#7a2b52', particle: 'spark'},
  // Welcome!／乙宗 梢：GAMERS 書店的薰衣草紫書架、薄荷綠 Welcome! 字樣、檸檬黃與橘色圍裙
  welcome: {sky: ['#6c5bc9', '#b8a6f0', '#ffe9a8'], pastel: ['#fffaf0', '#eefbf0'], accent: '#ffd23f', accent2: '#ff8a3c', cool: '#9be88a', deep: '#2e2460', particle: 'spark'},
  // 浅草Guilty Girlの歌／高橋ポルカ：歌詞影片縮圖的檸檬黃斜紋、青綠水玉與淺草朱紅
  asakusaGuiltyGirl: {sky: ['#ffb300', '#ffe066', '#fff6c2'], pastel: ['#fffbe6', '#e6fbff'], accent: '#ffd23f', accent2: '#ff4f6d', cool: '#22c3e6', deep: '#7a3a00', particle: 'spark'},
  // What is my LIFE?／いきづらい部！：晴空放射光芒、檸檬黃舞台與粉紅紙吹雪，呼應歌詞影片縮圖的亮藍外框
  whatIsMyLife: {sky: ['#1c78d8', '#7fd0ff', '#fff3a8'], pastel: ['#f7fcff', '#fffbe8'], accent: '#ffd23f', accent2: '#ff5f8a', cool: '#7fe7e0', deep: '#0d3a66', particle: 'spark'},
  // Dou-Da？ DOING！／いきづらい部！：湛藍晴空、金色拱框舞台與粉黃彩紙，呼應 MV 的金色舞台
  douDaDoing: {sky: ['#0a5fc4', '#3ea8ee', '#fff2c8'], pastel: ['#fffdf2', '#e6f5ff'], accent: '#f5b942', accent2: '#ff7fa8', cool: '#5fd4f0', deep: '#08306b', particle: 'spark'},
  // 君じゃなきゃダメみたい／Plumina（いきづらい部！）：水藍晴空、粉彩粉紅泡泡與檸檬黃，呼應官方 Lyric Video 的亮藍外框
  kimiJaNakya: {sky: ['#1ba8e0', '#8fe3f5', '#fff6c8'], pastel: ['#f4fdff', '#fff9e6'], accent: '#ffd23f', accent2: '#ff7fb0', cool: '#7fe7e0', deep: '#0b4a6e', particle: 'spark'},
  koiSuruFortuneCookie: {sky: ['#ffb2d0', '#ffe8aa', '#cef4d6'], pastel: ['#fff5f9', '#f4fff6'], accent: '#ff5c80', accent2: '#ffcc40', cool: '#8fd8f4', deep: '#7a2b4a', particle: 'spark'},
  // 大胆! Party time!／Plumina（いきづらい部！）：亮藍外框、粉紅與檸檬黃斜紋、薄荷綠水玉，呼應官方 Lyric Video 的派對配色
  daitanPartyTime: {sky: ['#1a8ee0', '#7fd4ff', '#ffe08a'], pastel: ['#fff5fb', '#fffbe6'], accent: '#ffd23f', accent2: '#ff6fa8', cool: '#7fe7c4', deep: '#7a2b52', particle: 'spark'},
  // REGAIN AGAIN LLLLOVE／いきづらい部！：霓虹靛紫夜空、洋紅與青色光框，呼應舞台主視覺
  regainAgain: {sky: ['#24145c', '#6a2aa8', '#ff5fa8'], pastel: ['#fff0f8', '#e9dcff'], accent: '#ff5fa8', accent2: '#48e0e8', cool: '#48e0e8', deep: '#1a0b45', particle: 'spark'},
  // Silent Stella／SH1ON from いきづらい部！（佐々木翔音）：午夜藍（#191970）星空、淡藍星光與翔音粉，呼應官方 Lyric Video 的深夜色調
  silentStella: {sky: ['#08082a', '#191970', '#3f3fa0'], pastel: ['#eef0ff', '#dfe3ff'], accent: '#a9c6ff', accent2: '#ff9fc4', cool: '#8fe0ff', deep: '#0a0a2e', particle: 'star',
             ink: '10,10,44', shade: '5,5,22', starInk: '#dfe6ff', bkInk: '#e6ecff', charTint: '10,12,44', charFloor: '12,16,56'},
  // 大大大大大好きな君へ♡／にじさんじ五人：深紅到草莓粉的格紋舞台、水玉與愛心，呼應官方翻唱縮圖
  daisukiNaKimiHe: {sky: ['#c41e42', '#e23660', '#f76c92'], pastel: ['#fff0f5', '#ffe0ea'], accent: '#ff4d7d', accent2: '#ffd0dd', cool: '#ff8fb0', deep: '#7a1030', particle: 'spark'},
  // それゆけ！学級委員長／月ノ美兎（にじさんじ）：黑板墨綠、粉筆白與粉紅蝴蝶結，粒子 spark
  gakkyuIinchou: {sky: ['#1c4a3a', '#2f7a5e', '#f5e6b8'], pastel: ['#f7f4e8', '#e3f3ea'], accent: '#ffd23f', accent2: '#ff7fb0', cool: '#7fe7c4', deep: '#14382c', particle: 'spark'},
  // キラッとアイズ／根羽清ココロ（ロート製薬公式Vtuber）：亮青、檸檬黃與粉紅，呼應官方 MV 的蜂巢格與藍框
  kirattoEyes: {sky: ['#38b6ff', '#9fe8ff', '#fff3a8'], pastel: ['#f2fdff', '#fffbe0'], accent: '#ffd23f', accent2: '#ff6fa8', cool: '#7fe7e0', deep: '#0b4a8e', particle: 'spark'},
  // I LOVE MEでいられるように／ナナヲアカリ feat. 湊あくあ：桃紅到粉白的放射舞台、桃紅與藍紫點綴，粒子 spark
  iloveMe: {sky: ['#ff4d94', '#ff8fc0', '#ffd3e8'], pastel: ['#fff4fa', '#ffe1ee'], accent: '#ff2d8a', accent2: '#8f7bff', cool: '#7fd6ff', deep: '#a3105a', particle: 'spark'},
  // これからのSomeday／μ's：天空藍到暖白的晴天放射、制服深藍與檸檬黃點綴，粒子 spark
  korekaraSomeday: {sky: ['#7ec8f6', '#b6e2fc', '#fff3d6'], pastel: ['#f4fbff', '#fff9e8'], accent: '#ffd23f', accent2: '#f05a9e', cool: '#6fc3e8', deep: '#1f3d8c', particle: 'spark'},
  // Music S.T.A.R.T!!／μ's：晴空藍到檸檬黃的放射舞台、桃紅與星芒，呼應主視覺的彩旗與彩虹標題
  muse: {sky: ['#2f9fe8', '#7fd2ff', '#ffe27a'], pastel: ['#fffbe8', '#ffe3f1'], accent: '#ff5f9e', accent2: '#ffd23f', cool: '#3fb6f0', deep: '#1b4f9c', particle: 'star'},
  // 恋はア・ラ・モード／尾丸ポルカ（cover）：草莓鮮奶油與馬戲團紅白的甜點粉，配黑膠的深莓色
  alaMode: {sky: ['#ff9ec4', '#ffd3e2', '#fff3d6'], pastel: ['#fff7fb', '#ffeef4'], accent: '#ff4f7d', accent2: '#ffc247', cool: '#8fe0d0', deep: '#7a1f3d', particle: 'spark'},
  // D.C.4 ～新しい世界～／Rin'ca：初音島的晴空藍與櫻花粉，新世界的嫩芽綠點綴
  atarashii: {sky: ['#2f8fe0', '#8fd3ff', '#ffd9ec'], pastel: ['#f2fbff', '#fff0f7'], accent: '#ff7fb0', accent2: '#7fe0c4', cool: '#6fc8f0', deep: '#1b3f8c', particle: 'petal'},
  // PARTY☆NIGHT (D-POP Version)：午夜派對的霓虹桃紅、電光青與跑馬燈金，呼應封面的粉彩角色與霓虹標題
  partyNight: {sky: ['#ff5fa2', '#4fe3ff', '#ffd166'], pastel: ['#fff2fa', '#fff8e6'], accent: '#ff5fa2', accent2: '#4fe3ff', cool: '#9d7bff', deep: '#2a1260', particle: 'spark'},
  // 雨ときどき晴れのち虹／風男塾：雨雲藍轉為晴空與陽光金，雨滴點點落下後綻放彩虹
  ameNiji: {sky: ['#1a4a7a', '#6fc3ee', '#ffe6a8'], pastel: ['#f2faff', '#fff4e2'], accent: '#ffb84d', accent2: '#ff7aa8', cool: '#7fd8ff', deep: '#0e2b52', particle: 'dot'},
  // 人生わははっ！／風男塾：球場草坪綠、晴空藍與陽光金，呼應「步いてゆこうぜ」的明亮節奏
  wahaha: {sky: ['#1d6c9e', '#5ce1ff', '#ffd166'], pastel: ['#f2fbff', '#fff8e6'], accent: '#ffb84d', accent2: '#4be08c', cool: '#5ce1ff', deep: '#0b2b4a', particle: 'spark'},
  // Across my world／knotlamp：銀河へキックオフ!! 夜間球場的草坪綠、晴空藍與封面橙金
  galaxyKickoff: {sky: ['#0b3d5c', '#38bdf8', '#ffd166'], pastel: ['#effbff', '#fff7e6'], accent: '#ff8a3d', accent2: '#4be08c', cool: '#38bdf8', deep: '#06223b', particle: 'spark'},
  // Winners／G・GRIP：新世紀GPXサイバーフォーミュラ11 的深海軍藍、賽車紅、閃電青與冠軍金
  cyberFormula: {sky: ['#071633', '#1b4b9c', '#ff4d3d'], pastel: ['#f2f8ff', '#fff3e0'], accent: '#ffd15c', accent2: '#35d6ff', cool: '#35d6ff', deep: '#07142e', particle: 'spark'},
  // Pray／LAZY：新世紀GPXサイバーフォーミュラ SIN 的星海深夜藍、赤紅疾速、電光青與祈願金
  cyberFormulaSin: {sky: ['#081430', '#1b4b9c', '#ff4d6d'], pastel: ['#f2f8ff', '#fff3e0'], accent: '#ffc857', accent2: '#58dcff', cool: '#58dcff', deep: '#030712', particle: 'spark'},
  // Get Up!／木下ゆみ：新世紀GPXサイバーフォーミュラ ZERO 的暗夜賽車紅、冠軍金與電光青
  getUp: {sky: ['#1b0710', '#ff2e4c', '#ffd23f'], pastel: ['#fff4f0', '#fff8e2'], accent: '#ffd23f', accent2: '#22e6ff', cool: '#22e6ff', deep: '#12060c', particle: 'spark'},
  // DISCOTHEQUE／七瀬すず菜 カバー：翡翠鏡球綠（官方主色 #9DD9B9）、珊瑚粉（#EA6969）與迪斯可粉紫霓虹
  discotheque: {sky: ['#07191a', '#165f44', '#d13d95'], pastel: ['#effff7', '#fff0fa'], accent: '#9dd9b9', accent2: '#ea6969', cool: '#ff52a8', deep: '#060c11', particle: 'spark'},
  // 鏡の中から／まねきケチャ：ゲゲゲの鬼太郎（第6期）月夜霧青、滿月金黃與ねこ娘緋紅
  gegegeKitaro: {sky: ['#061116', '#215450', '#f5c542'], pastel: ['#f3faf7', '#fff6d8'], accent: '#f5c542', accent2: '#84d9c8', cool: '#e8455a', deep: '#04090d', particle: 'dot'},
  // ぱーてぃー☆はっぴー大混線／よついろ放課後：糖果天空藍、舞台緞布紅與四色放課後馬卡龍
  partyHappy: {sky: ['#1e3a5f', '#ff6b8a', '#f5c542'], pastel: ['#fff9f0', '#eef8ff'], accent: '#f5c542', accent2: '#ff6b8a', cool: '#5ec8f2', deep: '#17152e', particle: 'spark'},
  // 3年目の浮気／かなえ先生＆犬山たまき：皇家藍舞台西裝、聚光燈金黃與緋紅領帶
  sannenmeUwaki: {sky: ['#070c1b', '#1d2e68', '#f6c453'], pastel: ['#f7f8fc', '#fff6df'], accent: '#f6c453', accent2: '#f04f6b', cool: '#4d7cff', deep: '#03060f', particle: 'spark'},
  // Wishing Umbrella／しぐれうい：天鵝絨紫紅夜空、櫻桃紅、藍色緞帶與蜜桃金星光
  wishingUmbrella: {sky: ['#120a1c', '#2a122e', '#ff8aa1'], pastel: ['#fff7f2', '#eef6ff'], accent: '#ff5474', accent2: '#5ea3ff', cool: '#ffd966', deep: '#0c1430', particle: 'dot'},
  // 誓いはキュンと。／HoneyWorks feat. 鈴木愛理：皇家藍玻璃花房、香檳金與玫瑰粉
  chikaiKyun: {sky: ['#071226', '#1b4da3', '#ffd98a'], pastel: ['#fffaf2', '#eaf6ff'], accent: '#ffd98a', accent2: '#ff8fb0', cool: '#9bd8ff', deep: '#030915', particle: 'spark'},
  // Everyday、カチューシャ／かしこまり：夏日晴空藍、向日葵黃、珊瑚橙與發箍莓紅
  everydayKachusha: {sky: ['#0e5ea6', '#5fbdf5', '#ffc93c'], pastel: ['#f6fcff', '#fff8e1'], accent: '#ffc93c', accent2: '#ff4f7d', cool: '#1f9be0', deep: '#0b3f78', particle: 'dot'},
  // 放課後革命／放課後楽園部：向日葵黃、珊瑚橙、葡萄紫與晴空藍
  houkagoKakumei: {sky: ['#2a1b4a', '#8b5cf6', '#ffd93b'], pastel: ['#fffbe6', '#ffe9b8'], accent: '#ff5a2e', accent2: '#38bdf8', cool: '#ffd93b', deep: '#2a1b4a', particle: 'star'},
  // 放課後ストライド／放課後楽園部：封面上的檸檬黃格紋、天空藍、珊瑚粉與制服深海藍
  houkagoStride: {sky: ['#ffcf3f', '#ffd93b', '#ffe98a'], pastel: ['#fffbe8', '#eaf6ff'], accent: '#ff6f91', accent2: '#5aa9e6', cool: '#5aa9e6', deep: '#2a1b4a', particle: 'star'},
  // 赤裸々キャンディ／藤白おとね：糖果黃格紋、草莓粉、蘇打水藍與深紫墨線
  sekiraraCandy: {sky: ['#2a0f4d', '#e23f8e', '#ffd23f'], pastel: ['#fff8e6', '#ffe4f1'], accent: '#ffd91a', accent2: '#ff4f9a', cool: '#35d6e8', deep: '#2b1747', particle: 'star'},
  // My Way／TEMPEST：主視覺的深紫夜空、放射金黃、珊瑚粉與速度感彩虹緞帶
  tempestMyWay: {sky: ['#150a36', '#3b1680', '#ff4f6d'], pastel: ['#fff4e6', '#ffe3ea'], accent: '#ffe14a', accent2: '#ff4f6d', cool: '#27d7ff', deep: '#150a36', particle: 'spark'},
  // 絵空事スパイラル／御神楽星鎖：封面的葡萄紫雙馬尾、檸檬黃格紋與草莓粉緞帶
  esoragotoSpiral: {sky: ['#1e1145', '#7c3aed', '#ff8fb0'], pastel: ['#fffbe6', '#ffe9f2'], accent: '#ffe14a', accent2: '#ff7fb0', cool: '#5ad1e8', deep: '#22124a', particle: 'spark'},
  // 絆創膏／金子みゆ：梅紫夜空、玫瑰粉與蜜桃橘的溫柔暮色
  kizugusuri: {sky: ['#260e34', '#7c285c', '#ffbe96'], pastel: ['#fff2ea', '#ffe0e8'], accent: '#ff5f96', accent2: '#ffd6a8', cool: '#c084fc', deep: '#260e34', particle: 'spark'},
  // スポーツ！スポーツ！スポーツ！／高坂海美：主視覺的晴空藍、向日葵黃、活力橘與桃紅，啞鈴與星星
  sportsSports: {sky: ['#0d4fb0', '#2aa7ea', '#ffd94a'], pastel: ['#fffbe6', '#e6f7ff'], accent: '#ff7a1e', accent2: '#ff4f8b', cool: '#3ec6ff', deep: '#0d3f8f', particle: 'star'},
  // 不器用に 君のとなり／前島亜美：ED 主視覺的深夜褐、暖琥珀光斑、金色星星與蜜桃粉
  bukiyouSenpai: {sky: ['#120a10', '#4a1e1c', '#e08a55'], pastel: ['#fff3e8', '#ffe1d6'], accent: '#ff8a5c', accent2: '#ffd27a', cool: '#ffb27a', deep: '#140a10', particle: 'spark'},
  // 不器用なI love you／angela：主視覺的梅紫夜空、玫瑰粉、蜜桃杏與奶油黃，孔雀羽與星星
  bukiyouIloveyou: {sky: ['#28104a', '#b04c8a', '#ffcfa4'], pastel: ['#fff6ee', '#ffe3ec'], accent: '#ff68a6', accent2: '#ffe066', cool: '#ffb38a', deep: '#28104a', particle: 'petal'},
  // セ・キララ／橋本みゆき：主視覺的晴空藍、水藍、玫瑰粉與奶油黃，氣泡與愛心
  seKirara: {sky: ['#1868d0', '#4aacf0', '#ffe6ee'], pastel: ['#f4fbff', '#ffe9f2'], accent: '#ff609c', accent2: '#ffe066', cool: '#8fe4ff', deep: '#12407e', particle: 'spark'},
  // 暁のサラリーマン／福山芳樹：拂曉紫、玫瑰粉、朝陽杏與城市燈光，晨星與光斑
  fabiniku: {sky: ['#2a1a4a', '#844074', '#ffbaa0'], pastel: ['#fff3ec', '#ffe2ea'], accent: '#ff7098', accent2: '#ffde84', cool: '#9fc2ff', deep: '#2a1a4a', particle: 'spark'},
  // "FA"NTASYと!／Luce Twinkle Wink☆：主視覺的桃紅、紫、晴空藍、薄荷與奶油黃，紙花與星星
  fantasyTo: {sky: ['#ff5ca4', '#9660f0', '#ffec96'], pastel: ['#fff4fa', '#eaf8ff'], accent: '#ff4f9a', accent2: '#ffe066', cool: '#5ad6ff', deep: '#4c1a6e', particle: 'spark'},
  // 葛藤Tomorrow／Lezel：主視覺的深藍夜空、電光藍、青與琥珀橘，星芒與魔法陣
  kattouTomorrow: {sky: ['#04091e', '#1436b0', '#6fe0ff'], pastel: ['#eef8ff', '#d8f2ff'], accent: '#ff9a3c', accent2: '#6fe8ff', cool: '#9fe8ff', deep: '#03081c', particle: 'spark'},
  // すくりぃむ！／P丸様。：主視覺的深紅、橘紅、琥珀黃與奶油黃，星芒與冰淇淋甜筒
  sukurimu: {sky: ['#960816', '#e82a18', '#ffc43e'], pastel: ['#fff7e6', '#ffe9c8'], accent: '#ff9a1e', accent2: '#ffe066', cool: '#ffd24a', deep: '#7a0a12', particle: 'spark'},
  // Heart To Heart／朝倉杏子：主視覺的櫻花粉、蜜桃與晴空藍，櫻花花瓣
  heartToHeart: {sky: ['#ff9ec4', '#ffd9e8', '#bfe6ff'], pastel: ['#fff4f8', '#eef9ff'], accent: '#ff6fa5', accent2: '#6fb8f0', cool: '#9fe0ff', deep: '#7a2a5a', particle: 'petal'},
  // ラブホイッスル／Kotoha×めぐ：主視覺的夜空紫、粉紫、薄荷綠與珊瑚粉，星芒
  loveWhistle: {sky: ['#1e145c', '#4c30aa', '#e292dc'], pastel: ['#f4f0ff', '#ffe4f4'], accent: '#5fe0a8', accent2: '#ff7fa8', cool: '#b8a8ff', deep: '#1a1048', particle: 'spark'},
  // 好き！雪！本気マジック／Kotoha：主視覺的冬夜深藍、寶石藍、極光青與雪白，薄荷綠與粉紅，飄雪
  sukiYukiMagic: {sky: ['#081242', '#122e84', '#78d0ec'], pastel: ['#eef9ff', '#d8f2ff'], accent: '#7ef0c8', accent2: '#ff8fc8', cool: '#9fe8ff', deep: '#060e36', particle: 'dot'},
  // ありがとう／朱名：主視覺的暖酒紅、深紅、琥珀金與奶油白，玫瑰紅與暖金，星芒
  arigatou: {sky: ['#1e0810', '#7a1626', '#f2a45c'], pastel: ['#fff4e6', '#ffe0cc'], accent: '#ff5566', accent2: '#ffc24a', cool: '#ffd9a0', deep: '#240810', particle: 'spark'},
  // ラブホイッスル Alert！／CHiCO with HoneyWorks：主視覺的晴空藍、粉紅、蜜桃奶油與柔白，玫瑰粉與天空藍，星芒
  loveWhistleAlert: {sky: ['#2f6fb8', '#f08fb8', '#ffd9a8'], pastel: ['#f4fbff', '#ffe6f0'], accent: '#ff5c96', accent2: '#5bb8f0', cool: '#a8d4ff', deep: '#2a3f7a', particle: 'spark'},
  // ガラクタロード／初星学園：主視覺的深夜藍紫、紫、洋紅與霓虹粉，亮黃與霓虹青，星芒
  garakuta: {sky: ['#1a0c3e', '#6a2a8a', '#ee60a4'], pastel: ['#fff4fb', '#ffe0f0'], accent: '#ffe14a', accent2: '#6ee2ff', cool: '#c8a8ff', deep: '#1a0c3e', particle: 'spark'},
  // ジハンキズム／ビバラッシュ：主視覺的深青、亮青、金屬金與深藍，白色與淡青，閃電與氣泡圓點
  jihankism: {sky: ['#032434', '#22b2ca', '#0c7696'], pastel: ['#f2fdff', '#dff6fa'], accent: '#f6b642', accent2: '#1c4696', cool: '#7fe3f2', deep: '#032434', particle: 'dot'},
  // Dream in the sky／中山愛梨沙：主視覺的黎明靛藍、薰衣草紫、珊瑚橘與金黃，朝陽金與彩虹珊瑚，星芒
  dreamInTheSky: {sky: ['#18205c', '#6070d0', '#ffd670'], pastel: ['#fff8f0', '#ffe4d6'], accent: '#ff7078', accent2: '#ffd670', cool: '#78b4ff', deep: '#18205c', particle: 'spark'},
  // 君のままで／元田恵美：主視覺的湖水藍、天空藍、粉紅與奶油白（こみっくパーティー標誌的配色），湖水藍與粉紅，星芒
  kimiNoMamaDe: {sky: ['#3f8fd4', '#8fd6ee', '#ffc6dc'], pastel: ['#ffffff', '#eef8ff'], accent: '#2aa7c9', accent2: '#ff7fb0', cool: '#9fe4ff', deep: '#1c4f86', particle: 'spark'},
  // BROKEN GAMES／FZMZ：シャンフロ遊戲世界的夜空藍、天空藍與湖水綠，橘金與珊瑚紅，星芒
  shanfro: {sky: ['#04223c', '#1878d8', '#2ec4a0'], pastel: ['#f0fbff', '#dcf7ef'], accent: '#ff9e3c', accent2: '#e8455f', cool: '#7fe3f2', deep: '#04223c', particle: 'spark'},
  // 恋わずらい／美崎しのぶ：春日腮紅粉、蒲公英金與湖水藍（こみっくパーティー標誌的配色），花瓣
  koiwazurai: {sky: ['#fff6f8', '#ffd6e4', '#ffe8c8'], pastel: ['#fff8fb', '#ffe4ee'], accent: '#e05078', accent2: '#2aa7c9', cool: '#ffd0a8', deep: '#782440', particle: 'petal'},
  // Shuffle／羽竜メイ：決鬥火焰的暗赤、餘燼橙與金，粉紅與卡片青
  shuffle: {sky: ['#120610', '#c43a12', '#ffb03a'], pastel: ['#fff4ea', '#ffe0c4'], accent: '#ffb03a', accent2: '#ff4d8d', cool: '#7ec8ff', deep: '#120610', particle: 'spark'},
  // 形の無い街を目指して／Kaya：黎明從靛藍亮到奶油白，標誌的湖水藍、粉紅與黃
  katachiNoNaiMachi: {sky: ['#1a3358', '#7eb6e0', '#ffe7c2'], pastel: ['#fff8ef', '#e7f4ff'], accent: '#ffb03a', accent2: '#2ec8d6', cool: '#ff8ec4', deep: '#14243f', particle: 'spark'},
  // 好き、お願い／小清水透ら：情人節的粉紫夢境、湖水藍與奶油白，星芒
  sukiOnegai: {sky: ['#fff4fb', '#f6d0ff', '#c9e7ff'], pastel: ['#fffafd', '#ffe4f6'], accent: '#ff7eb3', accent2: '#7ec8ff', cool: '#ffe14a', deep: '#6a3d86', particle: 'spark'},
  // 第2ボタンの誓い／加藤恵：櫻花滿開的奶油粉與校服紅，花瓣
  dai2Button: {sky: ['#ffd0e4', '#fff6f8', '#d4ecff'], pastel: ['#fffafc', '#ffe6f1'], accent: '#ff7aa8', accent2: '#7eb6f0', cool: '#ffe08a', deep: '#6a3058', particle: 'petal'},
  // Rumbling hearts／霞ヶ丘詩羽：夏日記憶的青空、餘溫與小小花火
  rumblingHearts: {sky: ['#16325c', '#6eb0e8', '#ffe1b0'], pastel: ['#fff8ef', '#e5f3ff'], accent: '#ffb03a', accent2: '#7ec8ff', cool: '#ff8eb8', deep: '#12243f', particle: 'spark'},
  // 季節を抱きしめて／加藤恵：四月的淡櫻、新風與離別前的青空
  kisetsuDakishimete: {sky: ['#d4ecff', '#fff6f8', '#ffe0ea'], pastel: ['#fffafc', '#e8f6ff'], accent: '#ff8eb0', accent2: '#7ec8a0', cool: '#ffd6e4', deep: '#3a4a68', particle: 'petal'},
  // Fly／中山愛梨沙：標誌的湖水藍、粉紅與橙黃，星芒
  flyRevolution: {sky: ['#fff6ea', '#b7f0ff', '#ffe0f2'], pastel: ['#fffef8', '#e7fbff'], accent: '#3ec8e0', accent2: '#ff9a3c', cool: '#ff7eb3', deep: '#2a6a9a', particle: 'spark'},
  // 一緒に暮らそう／元田恵美：暖桌的橙與標誌的湖水藍
  isshoNiKurasou: {sky: ['#fff3e4', '#ffd8b0', '#c8f2ff'], pastel: ['#fffaf4', '#ffe8d4'], accent: '#ff9a3c', accent2: '#3ec8e0', cool: '#ffb0c8', deep: '#6a4030', particle: 'spark'},
  // スクランブル／堀江由衣 with UNSCANDAL：標誌的紅與藍
  scramble: {sky: ['#e8f6ff', '#fff6f2', '#ffd0d8'], pastel: ['#fffaf8', '#ffe8ec'], accent: '#e10600', accent2: '#2f7fe0', cool: '#ffd23a', deep: '#6a2030', particle: 'spark'},
  // オンナのコ♡オトコのコ／小倉優子：心形的粉與標誌的藍
  onnaOtoko: {sky: ['#fff0f6', '#ffe0ec', '#e7f3ff'], pastel: ['#fffafc', '#ffe8f2'], accent: '#ff4d8d', accent2: '#3a86e0', cool: '#ffd23a', deep: '#6a3058', particle: 'petal'},
  // せんちめんたる じぇねれ〜しょん／時東ぁみ：標誌的紅藍與二學期黑板的綠
  senchimental: {sky: ['#e8f6ff', '#fff8f4', '#e5f6df'], pastel: ['#fffaf8', '#eef8e8'], accent: '#e10600', accent2: '#2f7fe0', cool: '#3c9a48', deep: '#1e4030', particle: 'spark'},
  // ？でわっしょい：向陽的黃、草坪的綠與天空的藍
  wasshoi: {sky: ['#b7e4ff', '#fff6d8', '#e7f6c8'], pastel: ['#fffdf6', '#eef8d8'], accent: '#e07020', accent2: '#f0c040', cool: '#7ec8f0', deep: '#3a6a30', particle: 'spark'},
  // さくらさくら咲く／marble：櫻花的粉與春空的藍
  sakuraSaku: {sky: ['#d4ecff', '#fff0f4', '#ffe4ee'], pastel: ['#fffafc', '#ffe8f0'], accent: '#ff7aa8', accent2: '#f0c040', cool: '#7ec8f0', deep: '#6a3058', particle: 'petal'},
  // できるかなって☆☆☆：早晨淋浴的天藍、向日葵黃與畫布的暖白
  dekiruKanatte: {sky: ['#c8ecff', '#fff6d0', '#ffe8a8'], pastel: ['#fffdf6', '#eef8ff'], accent: '#f0a020', accent2: '#ff7aa8', cool: '#7ec8f0', deep: '#3a5a78', particle: 'spark'},
  // おーぷん☆きゃんばす：晴空的藍、制服的紅與畫布的暖白
  openCanvas: {sky: ['#b7e4ff', '#fff8f0', '#ffe4d0'], pastel: ['#fffdf8', '#eef8ff'], accent: '#e07030', accent2: '#e05060', cool: '#7ec8f0', deep: '#3a5a40', particle: 'spark'},
  // インフィニット：跑道的藍與起飛前的金
  infinite: {sky:['#163a6b','#3d7ec4','#f2c56b'], pastel:['#f4f8ff','#fff4d8'], accent:'#f0b429', accent2:'#4aa3e0', cool:'#8fd0ff', deep:'#12243f', particle:'spark'},
  // 全力Challenger：跑道藍與挑戰的橙
  zenryokuChallenger: {sky:['#12325c','#2f78c0','#f0a24a'], pastel:['#f3f8ff','#fff1dc'], accent:'#f08a2a', accent2:'#3d8fd6', cool:'#8fd0ff', deep:'#10243f', particle:'spark'},
  // Happy Shiny Stories：舞台藍與偶像粉
  happyShiny: {sky:['#1a3f8a','#3d78d8','#f0c0d8'], pastel:['#f7fbff','#ffeaf2'], accent:'#ff7aa8', accent2:'#4a86e0', cool:'#9ad4ff', deep:'#14284f', particle:'spark'},
  // 無限大の魔法：角色卡的藍與白
  mugendai: {sky:['#4a78b8','#8eb4e0','#f4f7ff'], pastel:['#f8fbff','#eef4ff'], accent:'#6a90d0', accent2:'#e07090', cool:'#b7d4f4', deep:'#243656', particle:'spark'},
  // Hydrangea：雨後的灰與白
  hydrangea: {sky:['#2a3038','#6a7380','#d8dde4'], pastel:['#f7f8fa','#eef1f4'], accent:'#c8d0d8', accent2:'#8a94a4', cool:'#b8c4d0', deep:'#1c2228', particle:'spark'},
  // Buzz Everyday：蜂色的黃與晴空
  buzzEveryday: {sky:['#f0a020','#f0d24a','#7ad0f0'], pastel:['#fff8e8','#eef8ff'], accent:'#f0a020', accent2:'#3cb4e0', cool:'#8fd8f4', deep:'#3a3018', particle:'spark'},
  // スイートマジック：菓子的粉與奶油黃
  sweetMagic: {sky:['#f4c0d4','#f8d8e4','#fff6e8'], pastel:['#fffafc','#fff4e8'], accent:'#f07098', accent2:'#f0c040', cool:'#f4d0dc', deep:'#6a3048', particle:'spark'},
  // Rise up Dream：斜紋的藍與粉
  riseUpDream: {sky:['#d8ecff','#f4f7ff','#ffe8f0'], pastel:['#ffffff','#f4f8ff'], accent:'#4a86e0', accent2:'#f0a0c0', cool:'#9ad4ff', deep:'#243656', particle:'spark'},
  // Dreaming Soda：汽水粉與天藍
  linkDoll: {sky:['#f4b8d0','#f8d0e0','#fff4f8'], pastel:['#fffafc','#ffeef4'], accent:'#f06098', accent2:'#5ab0e0', cool:'#f4c0d8', deep:'#6a3050', particle:'spark'},
  // 青空に逢えるよ：森林的綠與晴空藍
  aozora: {sky:['#1f6a38','#4aa05a','#d8f0c8'], pastel:['#f4fff0','#e8f8e0'], accent:'#3d8fd6', accent2:'#f0c040', cool:'#8fd0ff', deep:'#163820', particle:'spark'},
  // 名もなき花：晴空藍與制服的深色
  nanimonaki: {sky:['#4a90d0','#8ec4f0','#f4fbff'], pastel:['#f8fcff','#eef6ff'], accent:'#3d78c0', accent2:'#f0c040', cool:'#b7dcff', deep:'#1c3a5c', particle:'petal'},
  // 好き、以外の言葉で：夜空的藍與月光黃
  yagakimi: {sky:['#1a2458','#3a4a98','#f0c0d0'], pastel:['#f8f6ff','#ffeef4'], accent:'#f0c040', accent2:'#f080a8', cool:'#8aa0e0', deep:'#14183a', particle:'star'}
};
const LOGO = [['B', '#2ba6e1'], ['E', '#f6a531'], ['S', '#ee5b97'], ['T', '#2ba6e1'], [' ', ''], ['4', '#f6a531'], ['U', '#8d6ad6']];
const POP = ['#ee5b97', '#2ba6e1', '#f6a531', '#8d6ad6', '#3cc39a', '#f08a4b'];
const FONT = {
  jp: '"Hiragino Sans","Hiragino Kaku Gothic ProN",sans-serif',
  mincho: '"Hiragino Mincho ProN",serif',
  maru: '"Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif',
  zh: '"PingFang TC","Heiti TC",sans-serif',
  mono: 'Menlo,monospace',
  cond: '"Avenir Next Condensed","Avenir Next",sans-serif',
  logo: '"Avenir Next",sans-serif'
};

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, u) => a + (b - a)*u;
const smooth = u => { u = clamp(u); return u*u*(3 - 2*u); };
const easeOut = u => 1 - Math.pow(1 - clamp(u), 3);
const easeBack = u => { u = clamp(u); const c = 1.9; return 1 + (c + 1)*Math.pow(u - 1, 3) + c*Math.pow(u - 1, 2); };
const hash = n => { const s = Math.sin(n*127.1 + 311.7)*43758.5453; return s - Math.floor(s); };
const frac = x => x - Math.floor(x);
const pad = (n, l = 2) => String(Math.max(0, n)).padStart(l, '0');
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// 網址指定的歌曲優先；首次造訪依播放順序選曲，回訪時接續上次選曲。
const LAST_SONG_KEY = 'pv-last-song';
const songGroups = SongOrder.categories(SONGS.map((s,index)=>({...s,index})));
const playback = songGroups.flatMap(group=>group.items);
function savedSong(){
  try{
    const stored = localStorage.getItem(LAST_SONG_KEY);
    if(/^\d+$/.test(stored) && Number(stored) < SONGS.length) return Number(stored);
  }catch{}
  return playback[0].index;
}
function rememberSong(i){
  try{ localStorage.setItem(LAST_SONG_KEY, String(i)); }catch{}
}
// track 是選單曲號；舊網址的 song 和本機播放紀錄使用固定的收錄索引。
const trackParam = params.get('track');
function initialSongIndex(){
  const track = /^\d+$/.test(trackParam) ? playback[Number(trackParam)-1] : undefined;
  if(track) return track.index;
  // Gallery links follow the playlist when its order changes.
  const sheet=params.get('cast');
  if(sheet){
    const match=playback.filter(s=>s.cast.some(([key])=>key===sheet))
      .sort((a,b)=>b.cast.length-a.cast.length)[0];
    if(match) return match.index;
    if(sheet==='rooftop'||sheet==='stage') return playback.find(s=>s.art==='rooftop').index;
  }
  if(params.has('song')) return clamp(+params.get('song') | 0, 0, SONGS.length - 1);
  return savedSong();
}
const songIndex = initialSongIndex();
if(!RENDER){
  const position = playback.findIndex(s=>s.index===songIndex);
  rememberSong(songIndex);
  if(trackParam!==String(position+1) || params.has('song')){
    try{
      const q = new URLSearchParams(location.search);
      q.delete('song');
      q.set('track', String(position+1));
      history.replaceState(null, '', `${location.pathname}?${q}${location.hash}`);
    }catch{}
  }
}

const msg = s => { $('#msg').textContent = s; };
function post(path, body){ return fetch(`/__pv/${path}?job=${encodeURIComponent(JOB)}`, {method: 'POST', body}); }
window.addEventListener('error', e => { if(RENDER) post('error', String(e.message || e)); });
window.addEventListener('unhandledrejection', e => { if(RENDER) post('error', String(e.reason?.stack || e.reason)); });

// 連按換曲時，下一首還沒解碼完也要保留播放或暫停的選擇。
let wantsPlayback = false;
// 單曲循環開關（loop.js）：開啟時播完從 0 秒重播，畫面也重跑一次片頭。
let loopControl = null;
// 自動下一首開關（loop.js）：開啟時播完直接換到清單的下一首並自動播放。
let autoNextControl = null;
function pvQuery(index, characterMode){
  const query = new URLSearchParams({track:String(playback.findIndex(s=>s.index===index)+1)});
  if(characterMode) query.set('mode','characters');
  const speed = $('#speed').value;
  if(speed !== '1') query.set('speed', speed);
  return query;
}
let audioContext, trackController, selectQueueRow, castData;
let navigating = false;
function changeSong(index, autoplay, queueCategory){
  if(navigating) return;
  const query = pvQuery(index, CHARACTER_PV);
  const list = queueCategory ?? $('#queueCategory').value;
  if(list) query.set('list',list);
  if(autoplay ?? wantsPlayback) query.set('autoplay','1');
  // 整頁跳轉會移除全螢幕中的 .deck。保留同一份文件和已啟用的音訊環境。
  if(document.fullscreenElement || $('.deck').classList.contains('full-window')){
    history.replaceState(null, '', '?' + query);
    rememberSong(index);
    startTrack(index, query);
    return;
  }
  navigating = true;
  location.search = query.toString();
}
addEventListener('pagehide', event => {
  navigating = false;
  if(event.persisted) return;
  trackController?.abort();
  audioContext?.close();
});

// 一首歌一份分鏡、字幕、音源與事件。換曲時連同未完成的載入一起取消。
function startTrack(songIndex, params){
trackController?.abort();
trackController = new AbortController();
const {signal} = trackController;
wantsPlayback = params.get('autoplay') === '1';
const position = playback.findIndex(s=>s.index===songIndex);
// 插播（upnext.js）：輪到的插播歌開始播放就從佇列移除；自己改播別的歌則取消整段插播。
if(!RENDER) globalThis.PlayerUpNext?.consume(songIndex);
const song = SONGS[songIndex];
song.audio ??= song.file + '.mp3';
// 大型卡司也要在曲終前至少輪完一遍。
function characterShotLength(){
  return Math.min(15, A.dur/CHARACTER_GROUPS.length);
}
const T = THEMES[song.theme];
// 鏡頭裡的深色底（膠卷窗、LED 螢幕、地板、歌詞描邊）預設是原本的深藍紫；
// 主題沒特別寫就沿用，其他歌的畫面不會跟著動。
const INK = T.ink || '12,10,32';
const SHADE = T.shade || '6,6,20';
const FILM = T.film || ['10,12,26', '26,16,40', '8,8,18'];
const SCREEN = T.screen || ['16,10,34', '38,18,48', '18,8,38'];
const FLOOR = T.floor || ['10,8,30', '4,4,14'];
const ROAD = T.road || ['28,32,48', '14,16,26'];
const STAR_INK = T.starInk || '#cfe3ff';
const BK_INK = T.bkInk || '#cfe8ff';
const PAPER_DOTS = T.paperDots || '80,90,140';
const CHAR_TINT = T.charTint || '7,12,34';
const CHAR_FLOOR = T.charFloor || '8,14,40';
const POP_T = T.pop || POP;
const ART = ARTS[song.art], AW = ART.crop[2], AH = ART.crop[3], FACES = ART.faces.slice();
// 成員：song.lead 是主唱（預設第一位）；名字未知的成員以編號標示
const MEMBERS = song.cast.map(([sheet, idx, name, color], i) => ({sheet, idx, name: name || `No.${pad(i + 1)}`, color, img: null, meta: null}));
const LEAD = clamp(+(song.lead ?? 0) | 0, 0, MEMBERS.length - 1);
const OTHERS = MEMBERS.map((_, i) => i).filter(i => i !== LEAD);
const CENTERS = song.centers || (song.cast[0][0] === 'lucky' ? [2,3] : [LEAD]);
const SUPPORTING = MEMBERS.map((_,i)=>i).filter(i=>!CENTERS.includes(i));
const BASE_CHARACTER_GROUPS = [
  {sheet:'casual',title:'十二人 · 制服與便服',src:'assets/ref/casual-remade/group.png',colors:['#11bbde','#ff86b1'],count:12,solo:true},
  {sheet:'rooftop',title:'屋頂六人 · SUNRISE',src:'assets/ref/rooftop6.webp',colors:['#70ccff','#bdf1bc'],count:6,solo:true,lineup:true},
  {sheet:'idol',title:'RISE 五人 · 演出服',src:'assets/ref/rise5.webp',colors:['#284b92','#f1c265'],count:5,solo:true,lineup:true},
  {sheet:'stage',title:'舞台九人 · 黃昏演出',src:'assets/ref/stage9.webp',colors:['#918be8','#f9b38e'],count:9,solo:true,lineup:true}
];
// 每組最多六人，先把主唱排在第一組中央，其餘角色平均分配。
function splitLineup(){
  const count=Math.ceil(MEMBERS.length/6), rest=SUPPORTING.slice();
  const groups=Array.from({length:count},(_,i)=>{
    const size=Math.floor(MEMBERS.length/count)+(i<MEMBERS.length%count ? 1 : 0);
    const group=rest.splice(0,i===0 ? size-CENTERS.length : size);
    if(i===0) group.splice(Math.floor(group.length/2),0,...CENTERS);
    return group;
  });
  return groups.map(group=>({
    sheet:song.cast[0][0], title:song.series, src:ART.src, colors:[T.accent,T.cool],
    count:group.length, indices:group.map(i=>MEMBERS[i].idx), solo:true, lineup:true
  }));
}
// 一～兩人的個人曲：全曲人物動畫直接讓主唱（們）輪流出場，不套用多人分組。
function tinyCastGroups(){
  const sheets=[...new Set(MEMBERS.map(m=>m.sheet))];
  if(MEMBERS.length>2) return null;
  if(sheets.length===1) return [{sheet:sheets[0], title:song.series||song.title, src:ART.src, colors:[T.accent,T.cool], count:MEMBERS.length, indices:MEMBERS.map(m=>m.idx), solo:true, lineup:true}];
  return sheets.map(sheet=>{
    const list=MEMBERS.filter(m=>m.sheet===sheet);
    return {sheet, title:song.series||song.title, src:ART.src, colors:[T.accent,T.cool], count:list.length, indices:list.map(m=>m.idx), solo:true, lineup:true};
  });
}
const CHARACTER_GROUPS = tinyCastGroups() || (song.cast[0][0] === 'anaru'
  ? [{sheet:'anaru', title:'生徒会六人', src:'assets/ref/anaru6.png', colors:['#49b4ef','#ffe14a'], count:6, solo:true, lineup:true}]
  : song.cast[0][0] === 'kaze'
  // 風の中は走るっきゃないっ！：官方 OP 立繪六人＋單曲封面少女的跑步造型
  ? [{sheet:'kaze', title:'風の中 · 七人（含封面少女）', src:'assets/ref/kaze/group.png', colors:['#3fd0d8','#f7a9c0'], count:7, solo:true}]
  : song.cast[0][0] === 'lucky'
  ? [{sheet:'lucky', title:'招財喵布布 · 幸運八人', src:'assets/ref/lucky8.png', colors:['#c8202f','#ffd98a'], count:8, solo:true}]
  : song.cast[0][0] === 'kaguya'
  ? [{sheet:'kaguya', title:'かぐや · 彩葉 · ツキ', src:'assets/ref/kaguya-group.png', colors:['#3a1d63','#ffb45e'], count:3, solo:true}]
  : song.cast[0][0] === 'aiura'
  ? [{sheet:'aiura', title:'あいうら · 奏香・彩生・歩子', src:'assets/ref/aiura-group.png', colors:['#7fbfba','#ffe3b2'], count:3, solo:true}]
  : song.file === '上を向いて歩こう'
  // 上を向いて歩こう：MV 插畫的粉紅髮封面少女，只有她一位
  ? [{sheet:'nemu', title:'上を向いて歩こう · 封面少女', src:'assets/ref/nemu-group.png', colors:['#ffd98a','#ff9fb0'], count:1, solo:true, lineup:true}]
  : song.cast[0][0] === 'growup'
  ? [{sheet:'growup', title:'ひまわりサーカス · 十人', src:'assets/ref/growup/group.png', colors:['#e8a72f','#ffd968'], count:10, solo:true}]
  : song.cast[0][0] === 'ansatsu'
  // 暗殺教室：3年E組うた担五人的官方立繪
  ? [{sheet:'ansatsu', title:'暗殺教室 · 3年E組うた担 五人', src:'assets/ref/ansatsu/group.png', colors:['#ff6f9c','#ffd166'], count:5, indices:[0,1,2,3,4], solo:true, lineup:true}]
  : song.cast[0][0] === 'ansatsuOp'
  // 青春…サツバツ論！：五位演唱者加上殺せんせー，主視覺用黃黑群像
  ? [{sheet:'ansatsuOp', title:'暗殺教室 · 3年E組うた担 五人＋殺せんせー', src:'assets/ref/ansatsu/group-op.png', colors:['#ffd166','#ff5f3d'], count:6, indices:[0,1,2,3,4,5], solo:true, lineup:true}]
  : song.cast[0][0] === 'loveflops'
  // 恋愛フロップス：五位女主角的官方全身立繪
  ? [{sheet:'loveflops', title:'恋愛フロップス · 五位女主角', src:'assets/ref/loveflops/group.png', colors:[T.accent,T.cool], count:5, indices:[0,1,2,3,4], solo:true, lineup:true}]
  : song.cast[0][0] === 'girlfriend'
  // ガールフレンド（仮）：五位女主角的官方全身立繪
  ? [{sheet:'girlfriend', title:'ガールフレンド（仮） · 五位女主角', src:'assets/ref/girlfriend/group.png', colors:[T.accent,T.cool], count:5, indices:[0,1,2,3,4], solo:true, lineup:true}]
  : song.category || ['hatsuboshi','mil','riot','riotemotions','blitzwing','seika','mumu','nube','kami','trillion','liar','hotel'].includes(song.cast[0][0])
  ? splitLineup()
  : ['major','since','ace','unmei','gnosina','gnosina1','gnosinaBeyond','shiunji','lemon','turkey','kirare','ortensia','lights','tenro','isesuma','puraore','kaidan','bit','pencils','taso','konin'].includes(song.cast[0][0])
  ? [{sheet:song.cast[0][0], title:song.series, src:ART.src, colors:[T.accent,T.cool], count:MEMBERS.length, indices:MEMBERS.map(m=>m.idx), solo:true, lineup:true}]
  : song.cast[0][0] === 'vending'
  // 15 位角色分三組輪替，保留全身與原圖比例。
  ? [[2,1,0,3,6],[7,4,5,8,9],[13,10,11,12,14]].map(indices=>({
      sheet:'vending', title:song.title, src:ART.src, colors:[T.accent,T.cool],
      count:indices.length, indices, solo:true, lineup:true
    }))
  : song.cast[0][0] === 'vwest'
  ? [{sheet:'vwest',title:'V西2025 · 選手16人＋監督',src:'assets/ref/vwest/group.png',colors:['#ffcc43','#55cee4'],count:17,solo:true}]
  : song.cast[0][0] === 'forever'
  ? [{sheet:'forever', title:'メモリーズオフ 双想 · 六人', src:'assets/ref/forever/cover.png', colors:['#49b4ef','#ffe9a8'], count:6, solo:true}]
  : song.cast[0][0] === 'tsuki'
  ? [{sheet:'tsuki', title:'真夜中ハートチューン · 十一人', src:'assets/ref/tsuki-group.png', colors:['#1b2a68','#8fd8ff'], count:11, solo:true}]
  : song.cast[0][0] === 'osewa'
  // 才女のお世話：OP 與 ED 共用同一組八位官方立繪
  ? [{sheet:'osewa', title:'才女のお世話 · 八人', src:'assets/ref/osewa/group.png', colors:['#2b3f7d','#ffd7a1'], count:8, solo:true}]
  : song.cast[0][0] === 'fx'
  // FX戦士くるみちゃん：くるみ・萌智子・芽吹・やす子 四人
  ? [{sheet:'fx', title:'FX戦士くるみちゃん · 四人', src:'assets/ref/fx-group.png', colors:['#231a5e','#ff4d6d'], count:4, solo:true}]
  : song.cast[0][0] === 'rolling'
  // ローリング☆ガールズ：望未・結季奈・逢衣・千綾 四人
  ? [{sheet:'rolling', title:'ローリング☆ガールズ · 四人', src:'assets/ref/rolling-group.png', colors:['#1b2a68','#ffd8a8'], count:4, solo:true, lineup:true}]
  : song.cast[0][0] === 'mirai'
  // Chase the Light!／CからはじまるABC：原本沿用那張九人合圖，人物在圖裡本來就互相重疊，
  // 人物 PV 只看得到中間擠成一團（還被標成 1 MEMBERS）。改用カイジ那組已切好的八張精靈排排站。
  ? [{sheet:'kaiji', title:'逆境無頼カイジ · 八人', src:'assets/ref/kaiji-group.png', colors:['#1a1a22','#e8b45a'], count:8, solo:true, lineup:true}]
  : song.cast[0][0] === 'kaiji'
  // 逆境無頼カイジ：OP/ED 共用同一組八人官方立繪
  ? [{sheet:'kaiji', title:'逆境無頼カイジ · 八人', src:'assets/ref/kaiji-group.png', colors:['#1a1a22','#e8b45a'], count:8, solo:true, lineup:true}]
  : song.cast[0][0] === 'inside'
  // INSIDE IDENTITY：封面四人（紅底撕紙邊）由 tools/cutout-inside.py 切出
  ? [{sheet:'inside', title:'INSIDE IDENTITY · 四人', src:'assets/ref/inside-identity/cover.jpg', colors:['#8c0f1c','#ff8a9e'], count:4, solo:true, lineup:true}]
  : song.art === 'breakshoot'
  ? [{sheet:'casual', title:'Extreme Hearts · 十二人', src:'assets/ref/casual-remade/group.png', colors:['#5cabe0','#f3afd3'], count:12,solo:true}]
  : BASE_CHARACTER_GROUPS);
let A = null, cues = [], sections = [], shots = [], TJ = [], TZ = [], C = {}, songScript = 'cjk';
// 預覽停在 0 秒、還沒按播放時，片頭淡入會把整個畫面蓋成黑的，看起來像沒有畫面。
// 這種時候直接畫第一格；按播放後仍照原本的淡入。
let PREVIEW_IDLE = false;

/* ---------------- 音訊分析：節拍、低中頻能量 ---------------- */
async function analyse(buf){
  const SR = 22050;
  // Decoding may detach the input buffer; retain the original for preview audio.
  const ab = await new OfflineAudioContext(1, 1, SR).decodeAudioData(buf.slice(0));
  const filtered = async chain => {
    const oc = new OfflineAudioContext(1, ab.length, SR);
    const src = oc.createBufferSource(); src.buffer = ab;
    let node = src;
    for(const [type, f, q] of chain){ const b = oc.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; node.connect(b); node = b; }
    node.connect(oc.destination); src.start();
    return (await oc.startRendering()).getChannelData(0);
  };
  const full = await filtered([]);
  const low = await filtered([['lowpass', 150, .7], ['lowpass', 150, .7]]);
  const mid = await filtered([['highpass', 300, .7], ['lowpass', 3400, .7]]);
  const dur = ab.duration;
  const rms = (x, rate) => {
    const n = Math.ceil(dur*rate), out = new Float32Array(n);
    for(let f = 0; f < n; f++){
      const a = Math.floor(f*SR/rate), b = Math.min(x.length, Math.floor((f + 1)*SR/rate));
      let s = 0; for(let i = a; i < b; i++) s += x[i]*x[i];
      out[f] = Math.sqrt(s/Math.max(1, b - a));
    }
    return out;
  };
  const norm = a => { const s = Float32Array.from(a).sort(); const p = s[Math.floor(s.length*.98)] || 1; for(let i = 0; i < a.length; i++) a[i] = Math.min(1.3, a[i]/p); return a; };
  const out = {dur, rms: norm(rms(full, FPS)), low: norm(rms(low, FPS)), mid: norm(rms(mid, FPS))};
  out.cumMid = new Float32Array(out.mid.length + 1);
  for(let i = 0; i < out.mid.length; i++) out.cumMid[i + 1] = out.cumMid[i] + out.mid[i]*out.mid[i];

  // 節拍：低頻＋全頻起音包絡 → 自相關取 BPM → 細掃 BPM 與相位
  const R = 100, l100 = rms(low, R), f100 = rms(full, R), n = l100.length;
  const on = new Float32Array(n);
  for(let i = 1; i < n; i++)
    on[i] = Math.max(0, Math.log1p(80*l100[i]) - Math.log1p(80*l100[i - 1])) + .5*Math.max(0, Math.log1p(80*f100[i]) - Math.log1p(80*f100[i - 1]));
  const pre = new Float32Array(n + 1); for(let i = 0; i < n; i++) pre[i + 1] = pre[i] + on[i];
  const flat = new Float32Array(n);
  for(let i = 0; i < n; i++){ const a = Math.max(0, i - 25), b = Math.min(n, i + 25); flat[i] = Math.max(0, on[i] - (pre[b] - pre[a])/(b - a)); }
  let best = -1, lag0 = 50;
  for(let lag = 28; lag <= 90; lag++){
    let s = 0; for(let i = 0; i + lag < n; i++) s += flat[i]*flat[i + lag];
    s *= Math.exp(-.5*Math.pow(Math.log2(6000/lag/128)/.55, 2));
    if(s > best){ best = s; lag0 = lag; }
  }
  const B = 64; let score = -1, bpm = 6000/lag0, phase = 0;
  for(let c = 6000/lag0 - 3; c <= 6000/lag0 + 3; c += .01){
    const P = 6000/c, bins = new Float32Array(B);
    for(let i = 0; i < n; i++) bins[Math.floor((i % P)/P*B)] += flat[i];
    for(let k = 0; k < B; k++){
      const v = bins[(k + B - 1) % B]*.5 + bins[k] + bins[(k + 1) % B]*.5;
      if(v > score){ score = v; bpm = c; phase = (k + .5)/B*P/R; }
    }
  }
  out.bpm = bpm; out.spb = 60/bpm; out.beat0 = phase;
  // 小節起點：四個拍位裡低頻起音最強者
  const sums = [0, 0, 0, 0];
  for(let j = 0; phase + j*out.spb < dur; j++){ const i = Math.round((phase + j*out.spb)*R); sums[j % 4] += flat[i] || 0; }
  out.barOff = sums.indexOf(Math.max(...sums));
  return out;
}
const sample = (arr, t) => arr[clamp(Math.round(t*FPS), 0, arr.length - 1)] || 0;
const cumMid = t => { const x = clamp(t*FPS, 0, A.mid.length), i = Math.floor(x), f = x - i; return A.cumMid[i] + (A.cumMid[Math.min(A.mid.length, i + 1)] - A.cumMid[i])*f; };
const beatPos = t => (t - A.beat0)/A.spb;
const pulse = t => Math.exp(-frac(beatPos(t))*6);
const energy = t => .55 + .6*sample(A.rms, t);

/* ---------------- 歌詞：SRT、斷詞、演唱進度 ---------------- */
function parseSrt(text){
  const tt = s => { const m = s.match(/(\d+):(\d+):(\d+)[,.](\d+)/); return m ? +m[1]*3600 + +m[2]*60 + +m[3] + +('0.' + m[4]) : null; };
  const out = [];
  for(const block of text.replace(/\r/g, '').split(/\n\s*\n/)){
    const ls = block.split('\n').filter(x => x.trim());
    const i = ls.findIndex(x => x.includes('-->')); if(i < 0) continue;
    const [start, end] = ls[i].split('-->').map(tt); if(start == null) continue;
    const body = ls.slice(i + 1).map(x => x.replace(/<[^>]+>/g, '').trim()).filter(Boolean);
    let zh = '';
    // 雙語字幕一律是「日文一行、中文翻譯一行」，有第二行就當成翻譯。
    // 不能用「有沒有假名」判斷：翻譯只要引用了日文（魔法的暗號是「ぱっぱっぱのぱっ！」），
    // 整行就會被當成日文併進主歌詞，畫面上變成兩行疊在一起，翻譯也跟著消失。
    if(body.length > 1) zh = body.pop();
    const jp = LyricText.clean(body.join(' '));
    zh=LyricText.clean(zh);
    // 短促的應答可能不到半秒，只有缺少有效結尾時才補長。
    if(jp) out.push({start, end: end > start ? end : start + .5, jp, zh});
  }
  return out.sort((a, b) => a.start - b.start);
}
const PUNCT = '、。・「」『』…,.';
// 逐字填色時間只記「唱出來的字」：空白、標點與符號（\p{P}\p{S}）都沒有時間。
// v2.html 的歌詞先用 LyricText.clean 去掉 \p{P}\p{S}，這條讓 pv.js 的原始字幕跟它對齊。
const SKIP_FILL = /[\s\p{P}\p{S}]/u;
function tokenize(text){
  const out = []; let bk = false;
  const re = /([一-鿿々〆ヶ]+|[A-Za-z]+(?: +[A-Za-z]+)*)[(（]([ぁ-ゟ゠-ヿ]+)[)）]|(?<![一-鿿々〆ヶぁ-ゟァ-ヺー])([ァ-ヺー]+)[(（]([ぁ-ゟ][ぁ-ゟ一-鿿々〆ヶ]*)[)）]|[A-Za-z0-9'’!?！？\-_~]+|./gsu;
  for(const m of text.matchAll(re)){
    const c = m[0];
    const base = m[1] || m[3];
    if(base){ out.push({t: base, ruby: m[2] || m[4], bk, w: base.length + .3}); continue; }
    if(c==='(' && text.startsWith('o(＞＜ = ＞＜)o',m.index-1) || c===')' && text.slice(0,m.index+2).endsWith('o(＞＜ = ＞＜)o')){
      out.push({t:c,bk,w:.4});
      continue;
    }
    if('［《[(（'.includes(c)){ bk = true; continue; }
    if('］》])）'.includes(c)){ bk = false; continue; }
    if(/^\s$/u.test(c)) out.push({t: ' ', sp: true, bk, w: .5});
    else if(/^[A-Za-z0-9]/.test(c)) out.push({t: c, latin: true, bk, w: Math.max(1, c.length*.45)});
    else if(PUNCT.includes(c) || /^[!?！？\-_~]+$/.test(c)) out.push({t: c, bk, w: .3, punct: true});
    else out.push({t: c, bk, w: 1});
  }
  let cw = 0; for(const u of out){ u.cw = cw; cw += u.w; }
  return out;
}
// 片頭膠卷用：每格一個字（漢字詞拆字、英文整字）
function tapeUnits(units){
  const out = [];
  for(const u of units){
    if(u.sp || (u.punct && PUNCT.includes(u.t))) continue;
    if(u.latin || u.punct) out.push({t: u.t, bk: u.bk, latin: u.latin});
    else for(const ch of u.t) out.push({t: ch, bk: u.bk});
  }
  return out;
}
// 演唱進度：沒有逐字時間時，線性時間與中頻能量各佔一部分。
// 逐字時間的字與字之間是停頓，寬度停在那裡等下一個字起唱。
function fillProg(fill, total, t){
  let prevW = 0;
  for(const m of fill){
    if(t < m.s) return clamp(prevW/total);
    if(t < m.e){
      const u = (t - m.s)/Math.max(.001, m.e - m.s);
      return clamp((prevW + (m.w - prevW)*u)/total);
    }
    prevW = m.w;
  }
  return 1;
}
function prog(c, t){
  if(t <= c.start) return 0;
  // 有逐字時間時，填色跟那個字走，不用整句的音量。鼓和伴奏會把後面的字提前填完。
  if(c.fill) return fillProg(c.fill, c.jW, t);
  const e = c.sungEnd ?? (c.start + (c.end - c.start)*.93);
  if(t >= e) return 1;
  const lin = (t - c.start)/(e - c.start);
  const m0 = cumMid(c.start), m1 = cumMid(e);
  const en = m1 - m0 > 1e-6 ? clamp((cumMid(t) - m0)/(m1 - m0)) : lin;
  // 句首如果接在前一句的長音後面，能量項會在一瞬間吃滿，整句剛出現就亮掉一半。
  // 填色最多只准領先線性時間 15%，其他情況（能量落後）照舊。
  // song.fillEnergy 是能量項的比重：對時準的歌（人工核對過的 SRT）調低，
  // 填色才會跟著時間穩定往前走，不會卡在句首等鼓聲。
  const w = clamp(song.fillEnergy ?? .55, 0, 1);
  return clamp(Math.min((1 - w)*lin + w*en, lin + .15));
}
function lastStarted(t){ let r = null; for(const c of cues){ if(c.start <= t) r = c; else break; } return r; }
function cueEntrance(i){
  const start = cues[i].start;
  return Math.min(start, Math.max(cues[i-1]?.end ?? 0, start - .25));
}
function activeCue(t){
  const current = lastStarted(t);
  // 上一句還在唱時保留它。只有空檔才讓下一句提前進場。
  if(current && t < current.end) return current;
  const next = cues[current ? current.i + 1 : 0];
  if(next && t >= cueEntrance(next.i)) return next;
  return current && t < current.end + .35 ? current : null;
}

function buildSections(){
  const lv = cues.map(c => { let s = 0, n = 0; for(let x = c.start; x < c.end; x += 1/FPS){ s += sample(A.rms, x); n++; } return s/Math.max(1, n); });
  const thr = [...lv].sort((a, b) => a - b)[Math.floor(lv.length*.58)];
  const lab = lv.map(v => v >= thr ? 'C' : 'V');
  for(let i = 1; i < lab.length - 1; i++){
    if(lab[i] === 'V' && lab[i - 1] === 'C' && lab[i + 1] === 'C') lab[i] = 'C';
    else if(lab[i] === 'C' && lab[i - 1] !== 'C' && lab[i + 1] !== 'C') lab[i] = 'V';
  }
  // 開頭這句人聲較短、音量較高，會被算進後面的副歌。一算進去，開場就不再是膠卷，後面每段舞台的景別也會整段錯一位。
  if(song.file === 'Forever＆ever' && lab[0] === 'C') lab[0] = 'V';
  const blocks = [];
  lab.forEach((l, i) => { const b = blocks[blocks.length - 1]; if(b && b.l === l) b.cues.push(cues[i]); else blocks.push({l, cues: [cues[i]]}); });
  let secs = [{start: 0, label: 'INTRO'}];
  blocks.forEach((b, k) => {
    if(b.l === 'C'){ secs.push({start: b.cues[0].start, label: 'CHORUS', cues: b.cues}); return; }
    if(b.cues.length >= 4){
      const h = Math.ceil(b.cues.length/2);
      secs.push({start: b.cues[0].start, label: 'A-MELO', cues: b.cues.slice(0, h)});
      secs.push({start: b.cues[h].start, label: 'B-MELO', cues: b.cues.slice(h)});
    } else secs.push({start: b.cues[0].start, label: blocks[k + 1]?.l === 'C' && k > 0 ? 'B-MELO' : 'A-MELO', cues: b.cues});
  });
  // 個別歌曲的段落覆寫：只有列了 sectionFix 的歌會受影響，舊歌完全不變。
  // from/to 是 0 起算的歌詞句索引（含两端），label 用 CHORUS / A-MELO / B-MELO。
  // 先套用人工指定的段落，再按實際順序分組。間奏與指定副歌都會切開原本的主歌。
  const labels = secs.flatMap(s => (s.cues || []).map(() => s.label));
  for(const f of song.sectionFix || []) labels.fill(f.label, f.from, f.to + 1);
  secs = [secs[0]];
  cues.forEach((c,i) => {
    const prev = cues[i-1];
    if(prev && c.start - prev.end > 3) secs.push({start: prev.end, label: 'INTERLUDE'});
    if(secs.at(-1).label !== labels[i]) secs.push({start: c.start, label: labels[i], cues: []});
    c.sec = secs.at(-1);
    c.sec.cues.push(c);
  });
  secs.push({start: cues[cues.length - 1].end, label: 'OUTRO'});
  secs.sort((a, b) => a.start - b.start).forEach((s, i) => s.no = i + 1);
  return secs;
}
const sectionAt = t => { let r = sections[0]; for(const s of sections){ if(s.start <= t) r = s; else break; } return r; };

function buildShots(){
  if(CHARACTER_PV){
    const out=[];
    const span=characterShotLength();
    for(let start=0,i=0;start<A.dur;start+=span,i++){
      const end=Math.min(start+span,A.dur);
      // Keep a short song tail in the preceding shot instead of flashing a new group.
      if(end-start<2 && out.length>=CHARACTER_GROUPS.length){out[out.length-1].end=end;break;}
      out.push({type:'characters',group:i%CHARACTER_GROUPS.length,start,end,seed:i+1});
    }
    return out;
  }
  const out = [], snap = t => A.beat0 + Math.round((t - A.beat0)/A.spb)*A.spb;
  const add = (type, start, end, o = {}) => { if(end - start > .05) out.push({type, start, end, seed: out.length + 1, ...o}); };
  const n = {film: 0, typo: 0, stage: 0, windows: 0, verse: 0, bike: 0};
  const first = cues[0], last = cues[cues.length - 1];
  // 尾奏太短就停在最後一個演唱鏡頭，避免合照蓋過末句。
  const outroStart = A.dur - last.end >= 2.5 ? last.end : A.dur;
  const introEnd = first.start > 1.2 ? cueEntrance(0) : 0;
  if(introEnd > 0){
    if(introEnd > 20){
      // 四十幾秒的前奏不要同一個舞台撐到底，拆成舞台／膠卷輪替
      const chunks = Math.max(2, Math.ceil(introEnd / 10));
      for(let k = 0; k < chunks; k++){
        const s = introEnd*k/chunks, e = introEnd*(k + 1)/chunks;
        if(k % 2 === 0) add('stage', s, e, {variant: ['intro', 'wide', 'close', 'screen'][k % 4]});
        else add('film', s, e, {rotationOffset: k*2});
      }
    } else add('stage', 0, introEnd, {variant: 'intro'});
  }
  cues.forEach((c, i) => {
    const next = cues[i + 1];
    const vis = i ? cueEntrance(i) : introEnd;
    const nextVis = next ? cueEntrance(i+1) : outroStart;
    const cueEnd = Math.min(c.end, nextVis);
    // 短暫換氣時保留景別，長空檔才另排間奏。
    const gap = next ? nextVis - cueEnd : 0;
    const end = gap > 1.25 ? cueEnd : nextVis;
    if(end <= vis) return;
    const label = c.sec?.label || 'A-MELO';
    const v = n.verse++;
    // 三窗分鏡要三個人才有意義；卡司不足三人時重複同一張圖會很怪，改用單人膠卷。
    const canWin = MEMBERS.length >= 3;
    let type = label === 'CHORUS' ? 'stage' : label === 'B-MELO' ? 'typo' : song.noBike ? (canWin && Math.floor(v/2) % 2 ? 'windows' : 'film') : (v % 3 === 2 ? 'bike' : (canWin && Math.floor(v/2) % 2 ? 'windows' : 'film'));
    const parts = Math.max(1, Math.round((Math.max(0, cueEnd - c.start))/6.5));
    for(let p = 0; p < parts; p++){
      const s = p ? snap(vis + (end - vis)*p/parts) : vis;
      const e = p < parts - 1 ? snap(vis + (end - vis)*(p + 1)/parts) : end;
      const k = n[type]++;
      const o = {cue: c};
      if(type === 'stage') o.variant = ['wide', 'close', 'screen', 'close2'][k % 4];
      if(type === 'typo'){
        o.member = song.featureVocals ? CENTERS[k % CENTERS.length] : k % 2 && OTHERS.length ? OTHERS[(k >> 1) % OTHERS.length] : LEAD;
        o.side = k % 2;
      }
      if(type === 'film'){
        o.rotationOffset=k*2;
        o.pair = Array.from({length:Math.min(2,MEMBERS.length)},(_,i)=>(k*2+i)%MEMBERS.length);
      }
      if(type === 'windows'){ o.rotationOffset=k*3; o.members=Array.from({length:Math.min(3,MEMBERS.length)},(_,i)=>(k*3+i)%MEMBERS.length); o.layout = k % 2; }
      add(type, s, e, o);
    }
    if(gap > 1.25){
      const gapEnd = nextVis;
      const prevShot = out[out.length - 1];
      // 兩句 B-MELO 之間約 1.5–2.5 秒是節奏，人聲還沒進下一句。
      // 一秒出頭的空檔仍維持原來的舞台休息。沿用上一個字卡的人物，不插 DANCE BREAK，也不把上一句的填色拉長。
      // 空檔收到下一句字幕出現為止，字幕和畫面一起換。
      if(gap <= 2.25 && prevShot?.type === 'typo' && next.sec?.label === 'B-MELO'){
        prevShot.end = gapEnd;
      } else if(gap > 20){
        // 長間奏不要同一個鏡頭撐 50 秒：拆成 10 秒左右的舞台／膠卷輪替
        const chunks = Math.max(2, Math.ceil(gap / 10));
        for(let k = 0; k < chunks; k++){
          const s = c.end + gap*k/chunks, e = k === chunks-1 ? gapEnd : c.end + gap*(k + 1)/chunks;
          if(k % 2 === 0) add('stage', s, e, {variant: ['wide', 'close', 'screen', 'close2'][k % 4]});
          else add('film', s, e, {rotationOffset: k*2});
        }
      } else if(gap > 4) add(song.noBike ? 'stage' : 'bike', c.end, gapEnd, song.noBike ? {variant: 'wide'} : {});
      else add('stage', c.end, gapEnd, {variant: 'break'});
    }
  });
  // 長尾奏讓全員輪流登場，最後一段才收進合照。
  if(A.dur - outroStart > 20){
    const photo = A.dur - 10, count = Math.ceil((photo - outroStart)/9);
    const step = (photo - outroStart)/count;
    for(let i = 0; i < count; i++){
      const start = outroStart + i*step, end = i === count - 1 ? photo : outroStart + (i + 1)*step;
      if(i%2) add('film', start, end, {rotationOffset:i*2});
      else add('stage', start, end, {variant:i ? 'close' : 'wide'});
    }
    add('outro', photo, A.dur);
  } else add('outro', outroStart, A.dur);
  return out;
}
function shotAt(t){
  let lo = 0, hi = shots.length - 1;
  while(lo < hi){ const m = (lo + hi + 1) >> 1; if(shots[m].start <= t) lo = m; else hi = m - 1; }
  return shots[lo];
}

/* ---------------- 預先繪製的素材 ---------------- */
function prepare(cover){
  const art = mk(AW, AH), ctx = art.getContext('2d');
  if(cover) ctx.drawImage(cover, ART.crop[0], ART.crop[1], AW, AH, 0, 0, AW, AH);
  else {
    ctx.fillStyle=T.sky[1]; ctx.fillRect(0,0,AW,AH);
    const members=MEMBERS.filter(m=>m.img), cell=AW/Math.max(1,members.length);
    members.forEach(({img},i)=>{
      const scale=Math.min(cell*.94/img.width,AH*.82/img.height);
      ctx.drawImage(img,(i+.5)*cell-img.width*scale/2,AH*.91-img.height*scale,img.width*scale,img.height*scale);
    });
  }
  const blurred = (scale, px) => { const c = mk(Math.round(AW*scale), Math.round(AH*scale)), x = c.getContext('2d'); x.filter = `blur(${px}px)`; x.drawImage(art, -AW*scale*.05, -AH*scale*.05, AW*scale*1.1, AH*scale*1.1); return c; };
  // C.blur 是各鏡頭共用的背景底：模糊要夠重，否則人物會在半透明底圖上留下像殘影的重影，
  // 所以這裡只留大塊的色塊分布（看得出主題色），看不出角色輪廓。
  C.art = art; C.bloom = blurred(.5, 5); C.blur = blurred(.5, 30);
  const sky = mk(W, H), sx = sky.getContext('2d'), gr = sx.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, T.sky[0]); gr.addColorStop(.55, T.sky[1]); gr.addColorStop(1, T.sky[2]);
  sx.fillStyle = gr; sx.fillRect(0, 0, W, H); C.sky = sky;
  const pastel = mk(W, H), px = pastel.getContext('2d'), pg = px.createLinearGradient(0, 0, W, H);
  pg.addColorStop(0, T.pastel[0]); pg.addColorStop(1, T.pastel[1]); px.fillStyle = pg; px.fillRect(0, 0, W, H);
  px.fillStyle = `rgba(${PAPER_DOTS},.10)`;
  for(let y = 20; y < H; y += 36) for(let x = 20 + (y/36 % 2)*18; x < W; x += 36){ px.beginPath(); px.arc(x, y, 2.2, 0, Math.PI*2); px.fill(); }
  C.pastel = pastel;
  const vig = mk(W, H), vx = vig.getContext('2d'), vg = vx.createRadialGradient(W/2, H/2, H*.35, W/2, H/2, H*1.05);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); vx.fillStyle = vg; vx.fillRect(0, 0, W, H); C.vig = vig;
  const noise = mk(256, 256), nx = noise.getContext('2d'), id = nx.createImageData(256, 256);
  for(let i = 0; i < id.data.length; i += 4){ const v = hash(i*.37)*255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  nx.putImageData(id, 0, 0); C.noise = g.createPattern(noise, 'repeat');
  const beam = mk(360, 1300), bx = beam.getContext('2d'), bg = bx.createLinearGradient(0, 0, 0, 1300);
  bg.addColorStop(0, 'rgba(255,255,255,.9)'); bg.addColorStop(.6, 'rgba(255,255,255,.18)'); bg.addColorStop(1, 'rgba(255,255,255,0)');
  bx.fillStyle = bg; bx.beginPath(); bx.moveTo(165, 0); bx.lineTo(195, 0); bx.lineTo(360, 1300); bx.lineTo(0, 1300); bx.closePath(); bx.filter = 'blur(6px)'; bx.fill();
  C.beam = beam;
  const floor = mk(W, 420), fx = floor.getContext('2d'), fg = fx.createLinearGradient(0, 0, 0, 420);
  fg.addColorStop(0, `rgba(${FLOOR[0]},.55)`); fg.addColorStop(1, `rgba(${FLOOR[1]},.96)`); fx.fillStyle = fg; fx.fillRect(0, 0, W, 420);
  fx.strokeStyle = 'rgba(255,255,255,.08)'; fx.lineWidth = 2;
  for(let i = -14; i <= 14; i++){ fx.beginPath(); fx.moveTo(W/2 + i*40, 0); fx.lineTo(W/2 + i*260, 420); fx.stroke(); }
  for(let k = 1; k < 9; k++){ const y = 420*Math.pow(k/9, 1.7); fx.beginPath(); fx.moveTo(0, y); fx.lineTo(W, y); fx.stroke(); }
  C.floor = floor;
  C.glow = {};
}
function glowSprite(color){
  if(C.glow[color]) return C.glow[color];
  const c = mk(128, 128), x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(.18, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  return C.glow[color] = c;
}
const glow = (x, y, r, color, a = 1) => { g.globalAlpha = a; g.drawImage(glowSprite(color), x - r, y - r, r*2, r*2); g.globalAlpha = 1; };

/* ---------------- 共用畫面元件 ---------------- */
function backdrop(t, o = {}){
  g.drawImage(C.sky, 0, 0);
  const s = 1.22 + .04*Math.sin(t*.07), w = W*s, h = w*AH/AW;
  g.globalAlpha = o.art ?? .5;
  g.drawImage(C.blur, (W - w)/2 + Math.sin(t*.05)*50, (H - h)/2 + Math.cos(t*.04)*40, w, h);
  g.globalAlpha = o.tint ?? .5; g.drawImage(C.sky, 0, 0); g.globalAlpha = 1;
  if(o.dim){ g.fillStyle = `rgba(0,0,0,${o.dim})`; g.fillRect(0, 0, W, H); }
}
function particles(t, n, layer = 0, kind = T.particle){
  g.save();
  for(let i = 0; i < n; i++){
    const h1 = hash(i + layer*97), h2 = hash(i*3.1 + 7 + layer), h3 = hash(i*7.7 + 1), h4 = hash(i*1.3 + 5);
    if(kind === 'star'){
      const tw = .5 + .5*Math.sin(t*(1 + h3*3) + h4*6), x = h1*W, y = h2*H*.8, r = 3 + h3*7;
      g.globalCompositeOperation = 'lighter';
      glow(x, y, r*3, h4 > .7 ? T.accent : STAR_INK, .25 + .6*tw);
      if(h3 > .8){ g.strokeStyle = `rgba(255,255,255,${.5*tw})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - r*2.5, y); g.lineTo(x + r*2.5, y); g.moveTo(x, y - r*2.5); g.lineTo(x, y + r*2.5); g.stroke(); }
    } else if(kind === 'spark'){
      const life = 5 + h3*5, age = frac(t/life + h1), x = h2*W + Math.sin(t*.6 + i)*30, y = H*(1.05 - age*1.25);
      g.globalCompositeOperation = 'lighter';
      glow(x, y, 6 + h4*16, h4 > .5 ? T.accent : T.accent2, Math.sin(age*Math.PI)*.8);
    } else if(kind === 'wind'){
      const life = 2.2 + h3*1.6, age = frac(t/life + h1);
      const y = 40 + h2*H*.85, x = -80 + age*(W + 220);
      g.globalAlpha = .5*Math.sin(age*Math.PI); g.strokeStyle = h4 > .55 ? '#ffffff' : T.cool; g.lineWidth = 2 + h3*3;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - 26 - h4*46, y + (h3 - .5)*14); g.stroke();
    } else if(kind === 'dot'){
      // 「ぴ」＝點點與小穴：圓點與空心圓環交錯飄落
      const life = 6 + h3*5, age = frac(t/life + h1), x = h2*W + Math.sin(t*.9 + i)*36, y = -60 + age*(H + 120), r = 9 + h3*24;
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = .8*Math.sin(age*Math.PI);
      if(h4 > .45){
        g.strokeStyle = h4 > .72 ? T.accent : T.accent2; g.lineWidth = 3 + h3*5;
        g.beginPath(); g.arc(x, y, r, 0, Math.PI*2); g.stroke();
      } else {
        g.fillStyle = h4 > .2 ? '#ffffff' : T.accent2;
        g.beginPath(); g.arc(x, y, r*.55, 0, Math.PI*2); g.fill();
      }
    } else if(kind === 'coin'){
      // 招財金幣：外圓內方的古錢，一邊翻面一邊落下
      const life = 5 + h3*4, age = frac(t/life + h1), x = h2*W + Math.sin(t*.7 + i)*26, y = -70 + age*(H + 140);
      const r = 12 + h3*16, face = Math.abs(Math.cos(t*1.6 + i*1.7));
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = .85*Math.sin(age*Math.PI);
      g.save(); g.translate(x, y); g.scale(.3 + .7*face, 1);
      g.fillStyle = h4 > .5 ? T.accent : T.accent2;
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI*2); g.fill();
      g.strokeStyle = 'rgba(140,74,8,.5)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = 'rgba(120,58,6,.7)'; g.fillRect(-r*.27, -r*.27, r*.54, r*.54);
      g.restore();
    } else if(kind === 'lantern'){
      // 祭典燈籠：暖色小燈籠緩緩上升，邊飄邊搖，中心留一點燭火
      const life = 9 + h3*6, age = frac(t/life + h1);
      const x = h2*W + Math.sin(t*.5 + i*2)*42 + age*40, y = H*1.12 - age*(H*1.3);
      const r = 9 + h3*11, a = Math.sin(age*Math.PI);
      g.globalCompositeOperation = 'lighter';
      glow(x, y, r*3.4, h4 > .6 ? T.accent2 : T.accent, .3*a);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = .92*a; g.fillStyle = h4 > .5 ? T.accent : T.accent2;
      roundRect(x - r*.62, y - r*.85, r*1.24, r*1.7, r*.34); g.fill();
      g.fillStyle = 'rgba(255,246,214,.85)'; g.fillRect(x - r*.16, y - r*.42, r*.32, r*.84);
      g.globalAlpha = .5*a; g.strokeStyle = 'rgba(255,214,150,.9)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x, y - r*.85); g.lineTo(x, y - r*1.35); g.stroke();
    } else {
      const life = 7 + h3*6, age = frac(t/life + h1), x = h2*W*1.2 - age*320 + Math.sin(t*1.3 + i)*25, y = -60 + age*(H + 120);
      g.globalCompositeOperation = 'source-over';
      g.save(); g.translate(x, y); g.rotate(t*(h4 - .5)*3 + i); g.scale(1, .45 + .4*Math.abs(Math.sin(t*2 + i)));
      g.globalAlpha = .85*Math.sin(age*Math.PI); g.fillStyle = h4 > .35 ? T.accent : T.accent2;
      g.beginPath(); g.ellipse(0, 0, 9 + h3*9, 5 + h3*4, 0, 0, Math.PI*2); g.fill(); g.restore();
    }
  }
  g.restore();
}
// 二次元風格：四角星閃光與集中線
let sparkleFade = 1;
function sparkle(x, y, r, color, a = 1, rot = 0){
  a *= sparkleFade;
  if(a <= 0) return;
  g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = a;
  g.globalCompositeOperation = 'lighter'; glow(0, 0, r*1.6, color, a*.6); g.globalCompositeOperation = 'source-over';
  g.globalAlpha = a; g.fillStyle = '#ffffff';
  g.beginPath(); g.moveTo(0, -r);
  for(let k = 0; k < 4; k++){ const a0 = k*Math.PI/2; g.quadraticCurveTo(0, 0, Math.sin(a0 + Math.PI/2)*r, -Math.cos(a0 + Math.PI/2)*r); }
  g.closePath(); g.fill(); g.restore();
}
function sparkles(t, n, layer = 0, area = [0, 0, W, H]){
  for(let i = 0; i < n; i++){
    const h1 = hash(i*6.1 + layer*13), h2 = hash(i*2.3 + layer*7 + 1), h3 = hash(i*4.7 + 3), per = 1.6 + h3*2.2;
    const ph = frac(t/per + h1), a = Math.sin(ph*Math.PI);
    sparkle(area[0] + h2*area[2], area[1] + h1*area[3], (10 + h3*22)*(.6 + .4*a), [T.accent, T.cool, '#ffffff', T.accent2][i % 4], a*.95, ph*.8);
  }
}
function focusLines(t, a, cx = W/2, cy = H/2, inner = 360, color = '255,255,255'){
  if(a <= 0) return;
  const seed = Math.floor(t*12);
  g.save(); g.fillStyle = `rgba(${color},${.55*a})`;
  for(let i = 0; i < 90; i++){
    const h1 = hash(i*3.3 + seed*.71), h2 = hash(i*7.9 + seed*.37);
    const ang = (i + h1*.8)/90*Math.PI*2, w = .004 + h2*.01, r0 = inner*(1 + h1*.5), r1 = 1500;
    g.beginPath();
    g.moveTo(cx + Math.cos(ang - w)*r1, cy + Math.sin(ang - w)*r1);
    g.lineTo(cx + Math.cos(ang)*r0, cy + Math.sin(ang)*r0);
    g.lineTo(cx + Math.cos(ang + w)*r1, cy + Math.sin(ang + w)*r1);
    g.closePath(); g.fill();
  }
  g.restore();
}
function bokeh(t, n, layer = 0){
  g.save(); g.globalCompositeOperation = 'lighter';
  for(let i = 0; i < n; i++){
    const h1 = hash(i*9.1 + layer), h2 = hash(i*4.3 + 2 + layer), h3 = hash(i*2.9 + 4);
    glow(frac(h1 + t*.006*(h3 + .2))*W*1.2 - W*.1, h2*H + Math.sin(t*.3 + i)*30, 60 + h3*110, [T.accent, T.cool, T.accent2][i % 3], .09 + .06*Math.sin(t*.5 + i));
  }
  g.restore();
}
function confetti(t, n, amount = 1){
  for(let i = 0; i < n; i++){
    const h1 = hash(i*5.3 + 11), h2 = hash(i*8.1 + 3), h3 = hash(i*2.2 + 9), life = 3.5 + h3*2.5, age = frac(t/life + h1);
    const x = h2*W + Math.sin(t*2 + i)*40, y = -40 + age*(H + 80);
    g.save(); g.translate(x, y); g.rotate(t*(2 + h3*4) + i); g.scale(1, Math.cos(t*(3 + h1*4) + i));
    g.globalAlpha = amount*Math.min(1, (1 - age)*4); g.fillStyle = POP_T[i % POP_T.length];
    g.fillRect(-7, -4, 14, 8); g.restore();
  }
  g.globalAlpha = 1;
}
function artView(x, y, w, h, fa, fb, z0, z1, u, t, focusY = .42){
  const z = lerp(z0, z1, smooth(u)), f = [lerp(fa[0], fb[0], smooth(u)), lerp(fa[1], fb[1], smooth(u))];
  const sc = Math.max(w/AW, h/AH)*z*(1 + .01*pulse(t)), sw = w/sc, sh = h/sc;
  const sx = clamp(f[0] - sw/2, 0, AW - sw), sy = clamp(f[1] - sh*focusY, 0, AH - sh);
  g.drawImage(C.art, sx, sy, sw, sh, x, y, w, h);
  const k = C.bloom.width/AW;
  g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = .28;
  g.drawImage(C.bloom, sx*k + C.bloom.width*.05/1.1, sy*k + C.bloom.height*.05/1.1, sw*k/1.1, sh*k/1.1, x, y, w, h);
  g.restore();
}
function roundRect(x, y, w, h, r){ g.beginPath(); g.roundRect(x, y, w, h, r); }

/* 舞者：沿用 dance-sprites.js 的網格變形，依拍點切換舞步 */
function danceState(i, t, o = {}){
  // 前奏、間奏等安靜段落音量很低，這裡設下限，動作才不會縮到幾乎不動
  const b = beatPos(t), en = Math.max(energy(t), .62)*(o.e ?? 1);
  const move = (Math.floor(b/8) + (o.alt ? i % 2 : 0)) % 4;
  const p = b - i*(move === 2 ? .25 : .075), fr = frac(p);
  let wave, hop;
  if(move === 0){ wave = Math.sin(Math.PI*p); hop = Math.abs(Math.sin(Math.PI*p))*14; }
  else if(move === 1){ wave = Math.sin(Math.PI*p/2); hop = Math.abs(Math.sin(Math.PI*p))*8; }
  else if(move === 2){ wave = 1.15*Math.sin(Math.PI*p); hop = Math.abs(Math.sin(Math.PI*p))*24; }
  else { wave = (Math.floor(p) % 2 ? 1 : -1)*(.55 + .45*Math.cos(Math.PI*fr)); hop = Math.pow(1 - fr, 2)*18; }
  return {wave, energy: en, hop: hop*en, squash: Math.max(0, 1 - fr*6)*.035*en, tilt: .075*Math.sin(Math.PI*p/2), mouth: o.mouth || 0, lead: !!o.lead};
}
// 去背角色的舞動：手臂／腿／身體分層的傀儡動畫（見 dance-rig.js），加上跳躍、壓縮與傾斜
function drawDancer(i, x, y, h, st){
  const m = st.actor || MEMBERS[i]; if(!m?.img) return;
  const img = m.img, iw = img.width, ih = img.height, w = iw*h/ih;
  if(m.meta?.intact) x += (st.wave || 0)*h*.018;
  const hop = st.hop*h/420;
  g.save();
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(x, y, w*.32*(1 - Math.min(.35, hop/h*3)), h*.02, 0, 0, Math.PI*2); g.fill();
  g.restore();
  // st 可以帶 armA/armB/legA/legB 直接指定關節角度（例如合照要一個固定的舞姿）
  // halo 是背後柔光強度：深色服裝在深色舞台上要靠它才看得出輪廓，cast.json 可逐人調整。
  SpriteRig.draw(g, img, x, y, h, {wave: st.wave, energy: st.energy, hop, tilt: st.tilt, squash: st.squash*4,
    armA: st.armA, armB: st.armB, legA: st.legA, legB: st.legB, armScale: m.meta?.armScale, legScale: m.meta?.legScale,
    intact: !!m.meta?.intact, halo: m.meta?.halo ?? .18});
}
// 立繪的 h 就是整張圖的高度，腳的錨點在圖的底邊。
// 手抬起來會高出頭頂，踏步會讓鞋底低於錨點，落地壓縮會把身體再撐寬約一成。
// 這些餘裕跟身高成比例，窄的立繪就不會被多留一圈空白。
function dancerPad(img){
  const aspect = img && img.height ? img.width/img.height : .45;
  return {aspect, top: .18, bot: .04, side: .10};
}
// 把一個人放進矩形。align 決定餘裕算進去之後靠上、置中或靠下。回傳的 y 仍是腳的錨點。
function fitDancer(img, box, align){
  const p = dancerPad(img);
  const bw = Math.max(8, box.r - box.l), bh = Math.max(8, box.b - box.t);
  let h = bh/(1 + p.top + p.bot);
  const span = Math.max(.05, p.aspect)*(1 + p.side);
  if(h*span > bw) h = bw/span;
  const used = h*(1 + p.top + p.bot), slack = Math.max(0, bh - used);
  const sole = align === 'top' ? box.t + used : align === 'center' ? box.t + used + slack/2 : box.b;
  return {x: (box.l + box.r)/2, y: sole - h*p.bot, h};
}
let T0 = 0;

/* 文字排版：依寬度斷行，必要時縮小字級 */
const layoutCache = new Map();
function layout(units, font, size, maxW, maxRows = 2, minSize = 30){
  const key = units.map(u => u.t).join('') + font + size + maxW + maxRows + minSize;
  if(layoutCache.has(key)) return layoutCache.get(key);
  let s = size, rows;
  for(;;){
    rows = [[]]; let x = 0, lastSp = -1;
    const items = units.map(u => { g.font = font(u.bk ? s*.72 : s); return {u, w: u.sp ? s*.38 : g.measureText(u.t).width}; });
    for(const it of items){
      const row = rows[rows.length - 1];
      if(x + it.w > maxW && row.length){
        const cut = lastSp >= 0 ? lastSp + 1 : row.length;
        const moved = row.splice(cut);
        while(row.length && row[row.length - 1].u.sp) row.pop();
        rows.push(moved); x = moved.reduce((a, m) => a + m.w, 0); lastSp = -1;
      }
      const r = rows[rows.length - 1];
      if(it.u.sp && !r.length) continue;
      if(it.u.sp) lastSp = r.length;
      r.push(it); x += it.w;
    }
    // 最後一行只剩一個字時，字會被放大般掛在句尾。還縮得動就再縮，讓「変動」留在同一行。
    const tail = rows[rows.length - 1] || [];
    const orphan = rows.length > 1 && tail.filter(it => !it.u.sp && !it.u.punct).length < 2;
    if((rows.length <= maxRows && !orphan) || s <= minSize) break;
    s = Math.max(minSize, s * .9);
  }
  const res = {size: s, rows: rows.filter(r => r.length).map(r => { let x = 0; for(const it of r){ it.x = x; x += it.w; } return {items: r, w: x}; })};
  layoutCache.set(key, res);
  return res;
}
const jpFont = s => `600 ${s}px ${FONT.jp}`;
const zhFont = s => `600 ${s}px ${FONT.zh}`;

function fitFont(text, fontFn, size, maxW){
  g.font = fontFn(size); const w = g.measureText(text).width;
  return w > maxW ? size*maxW/w : size;
}
// 卡拉OK 歌詞：白字深邊，已唱部分以主題色漸層填滿
function karaokeCue(c, t, o, alpha = 1, dy = 0){
  if(alpha <= 0) return;
  const L = layout(c.ju, jpFont, o.size, o.maxW, 2), s = L.size, rowH = s*1.5;
  const sung = prog(c, t)*c.jW;
  // 依實際翻譯寬度排版，預留鏡頭跟拍放大和底部節拍指示的空間。
  g.save();
  const requested = LyricText.mainIsEnOrJa(c.jp) ? s : o.zhSize;
  const zs = c.zh && o.zhSize ? fitFont(c.zh, zhFont, LyricText.translationSize(c.jp, s, requested), o.maxW) : 0;
  const gap = zs ? s*.3 + zs*1.03 : 0;
  const baseline = Math.min(o.y, H - 50 - gap) + dy;
  const y0 = baseline - (L.rows.length - 1)*rowH;
  const appear = t - c.start + .25;
  g.lineJoin = 'round'; g.textBaseline = 'alphabetic';
  let k = 0;
  L.rows.forEach((row, ri) => {
    const rx = o.cx - row.w/2, ry = y0 + ri*rowH;
    for(const it of row.items){
      const u = it.u; k++;
      if(u.sp) continue;
      const delay = Math.min(k*.015, .15);
      const e = easeOut((appear - delay)/(.25 - delay));
      const a = alpha*e; if(a <= 0) continue;
      const fs = u.bk ? s*.72 : s, x = rx + it.x, y = ry + (1 - e)*s*.3;
      g.globalAlpha = a; g.font = jpFont(fs);
      g.lineWidth = fs*.17; g.strokeStyle = `rgba(${INK},.8)`; g.strokeText(u.t, x, y);
      g.fillStyle = u.bk ? BK_INK : '#ffffff'; g.fillText(u.t, x, y);
      const f = clamp((sung - u.cw)/u.w);
      if(f > 0){
        g.save(); g.beginPath(); g.rect(x - 4, y - fs*1.6, (it.w + 8)*f, fs*2); g.clip();
        const gr = g.createLinearGradient(0, y - fs, 0, y);
        gr.addColorStop(0, u.bk ? T.cool : T.accent); gr.addColorStop(1, u.bk ? '#ffffff' : T.accent2);
        g.fillStyle = gr; g.fillText(u.t, x, y); g.restore();
      }
      if(u.ruby){
        const rs = fs*.36; g.font = jpFont(rs);
        const rw = g.measureText(u.ruby).width, rxx = x + it.w/2 - rw/2, ryy = y - fs*.92;
        g.lineWidth = rs*.25; g.strokeText(u.ruby, rxx, ryy);
        g.fillStyle = f > .5 ? T.accent : '#ffffff'; g.fillText(u.ruby, rxx, ryy);
      }
    }
  });
  if(zs){
    g.font = zhFont(zs); const zw = g.measureText(c.zh).width, zx = o.cx - zw/2, zy = baseline + gap;
    g.globalAlpha = alpha*easeOut(appear/.25);
    g.lineWidth = zs*.18; g.strokeStyle = `rgba(${INK},.75)`; g.strokeText(c.zh, zx, zy);
    g.fillStyle = 'rgba(255,255,255,.72)'; g.fillText(c.zh, zx, zy);
    const zhP = c.fillZh ? fillProg(c.fillZh, c.zW, t) : prog(c, t);
    g.save(); g.beginPath(); g.rect(zx - 2, zy - zs*1.2, (zw + 4)*zhP, zs*1.6); g.clip(); g.fillStyle = '#ffffff'; g.fillText(c.zh, zx, zy); g.restore();
  }
  g.restore();
}
function karaoke(t, o){
  const c = activeCue(t); if(!c) return;
  const fadeOut = clamp((t - c.end)/.35);
  karaokeCue(c, t, o, 1 - fadeOut, -fadeOut*o.size*.5);
}
function lyricShade(y0, a = .6){
  const gr = g.createLinearGradient(0, y0, 0, H);
  gr.addColorStop(0, `rgba(${SHADE},0)`); gr.addColorStop(.55, `rgba(${SHADE},${a})`); gr.addColorStop(1, `rgba(${SHADE},${a})`);
  g.fillStyle = gr; g.fillRect(0, y0, W, H - y0);
}

/* 立體貼紙字：白色粗外框＋深色立體側邊＋主題色填色（參考泡泡字標題） */
function stickerText(str, cx, cy, size, colors, t0, t, o = {}){
  const chars = [...str], fnt = o.font || (s => `${s}px ${FONT.maru}`);
  g.save(); g.font = fnt(size); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const ws = chars.map(ch => g.measureText(ch).width*(o.track ?? .96));
  const total = ws.reduce((a, b) => a + b, 0);
  let x = cx - total/2;
  const pos = chars.map((ch, i) => { const p = {ch, x: x + ws[i]/2, i}; x += ws[i]; return p; });
  const depth = size*.08;
  const st = p => {
    const e = easeBack((t - t0 - p.i*.06)/.5), a = clamp((t - t0 - p.i*.06)/.15);
    const bob = Math.sin(t*3 + p.i*.8)*size*.025*(o.bob ?? 1);
    return {e, a, y: cy + (1 - e)*size*.6 + bob, r: (hash(p.i*3 + str.length) - .5)*.16};
  };
  for(const pass of [0, 1, 2, 3]){
    for(const p of pos){
      if(p.ch === ' ') continue;
      const s = st(p); if(s.a <= 0) continue;
      const col = colors[p.i % colors.length];
      g.save(); g.globalAlpha = s.a*(o.alpha ?? 1); g.translate(p.x, s.y); g.rotate(s.r); g.scale(s.e, s.e);
      if(pass === 0){ g.lineWidth = size*.3; g.strokeStyle = o.shadow || 'rgba(40,20,60,.35)'; g.strokeText(p.ch, depth*.6, depth*1.6); }
      if(pass === 1){ g.lineWidth = size*.3; g.strokeStyle = '#ffffff'; g.strokeText(p.ch, 0, 0); }
      if(pass === 2){ g.lineWidth = size*.07; g.strokeStyle = shade(col, -.45); g.fillStyle = shade(col, -.45); g.strokeText(p.ch, 0, depth); g.fillText(p.ch, 0, depth); }
      if(pass === 3){ g.lineWidth = size*.06; g.strokeStyle = col; g.fillStyle = col; g.strokeText(p.ch, 0, 0); g.fillText(p.ch, 0, 0);
        g.globalAlpha *= .35; g.fillStyle = '#ffffff'; g.save(); g.beginPath(); g.rect(-size, -size, size*2, size*.62); g.clip(); g.fillText(p.ch, 0, 0); g.restore(); }
      g.restore();
    }
  }
  g.restore();
}
function shade(hex, k){
  const n = parseInt(hex.slice(1), 16), f = c => Math.round(k < 0 ? c*(1 + k) : c + (255 - c)*k);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function logo(cx, cy, size, t0, t, alpha = 1){
  g.save(); g.font = `italic 800 ${size}px ${FONT.logo}`; g.textBaseline = 'middle'; g.textAlign = 'center'; g.lineJoin = 'round';
  const ws = LOGO.map(([c]) => c === ' ' ? size*.28 : g.measureText(c).width*.94), total = ws.reduce((a, b) => a + b, 0);
  let x = cx - total/2;
  LOGO.forEach(([c, col], i) => {
    const w = ws[i], e = easeBack((t - t0 - i*.07)/.45), a = clamp((t - t0 - i*.07)/.12)*alpha;
    if(c !== ' ' && a > 0){
      g.save(); g.globalAlpha = a; g.translate(x + w/2, cy + (1 - e)*size*.5); g.transform(1, 0, -.12, 1, 0, 0);
      g.lineWidth = size*.16; g.strokeStyle = '#ffffff'; g.strokeText(c, 0, 0);
      g.fillStyle = col; g.fillText(c, 0, 0); g.restore();
    }
    x += w;
  });
  g.restore();
}

/* ---------------- 鏡頭 ---------------- */
// 膠卷：左為日文、右為中文，一格一字隨演唱捲動（參考膠卷歌詞 PV）
// 有逐字時間時，膠卷停在正在唱的那一格。線性進度會把拉長的第一個字一下子捲過去。
function sungCell(c, t, kind){
  const units = kind === 'jp' ? c.ju : c.zu;
  const fill = kind === 'jp' ? c.fill : c.fillZh;
  const total = kind === 'jp' ? c.jW : c.zW;
  const target = (fill ? fillProg(fill, total, t) : prog(c, t)) * total;
  let w = 0, i = 0;
  for(const u of units){
    const skip = u.sp || (u.punct && PUNCT.includes(u.t));
    if(skip){ w += u.w; if(target < w) return i; continue; }
    const cells = u.latin || u.punct ? 1 : [...u.t].length;
    const next = w + u.w;
    if(target < next) return i + clamp((target - w)/Math.max(u.w, 1e-6)) * cells;
    w = next; i += cells;
  }
  return i;
}
function tapePos(t, kind){
  const c = lastStarted(t);
  if(!c) return -3 + 3*smooth(t/Math.max(.5, cues[0].start));
  const off = kind === 'jp' ? c.jo : c.zo, n = kind === 'jp' ? c.jn : c.zn;
  const intro = easeOut((t - c.start)/.4);
  if(kind === 'jp' ? c.fill : c.fillZh){
    const cell = sungCell(c, t, kind);
    return off + (cell <= 0 ? intro : 1 + Math.min(cell, n));
  }
  return off + intro + prog(c, t)*n;
}
function strip(x, w, tape, pos, t, kind){
  const fh = 190, cy = H/2;
  g.fillStyle = 'rgba(8,8,14,.9)'; g.fillRect(x, 0, w, H);
  g.fillStyle = 'rgba(236,232,222,.85)';
  const off = frac(pos*fh/44)*44;
  for(let y = -44 - off + 10; y < H + 44; y += 44){ roundRect(x + 8, y, 16, 24, 4); g.fill(); roundRect(x + w - 24, y, 16, 24, 4); g.fill(); }
  const k0 = Math.floor(pos - cy/fh) - 2, k1 = Math.ceil(pos + cy/fh) + 2;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for(let k = k0; k <= k1; k++){
    const item = tape[k]; if(!item) continue;
    const y = cy + (k + .5 - pos)*fh, fx = x + 36, fw = w - 72, fy = y - fh/2 + 12, fhh = fh - 24;
    const d = pos - k, active = d >= 0 && d < 1;
    g.fillStyle = active ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.55)'; g.fillRect(fx, fy, fw, fhh);
    g.strokeStyle = active ? T.accent : 'rgba(255,255,255,.3)'; g.lineWidth = active ? 3 : 1.5; g.strokeRect(fx, fy, fw, fhh);
    g.font = `10px ${FONT.mono}`; g.fillStyle = 'rgba(255,255,255,.35)'; g.fillText(`${kind === 'jp' ? 'J' : 'Z'}${pad(k, 3)}`, fx + 22, fy + 10);
    if(item.sep){
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.beginPath(); g.arc(x + w/2, y, 40, 0, Math.PI*2); g.stroke();
      g.font = `300 44px ${FONT.mincho}`; g.fillStyle = 'rgba(255,255,255,.75)'; g.fillText(item.sep, x + w/2, y + 2);
      continue;
    }
    let fs = item.latin || item.t.length > 1 ? Math.min(64, (fw - 20)/Math.max(1, item.t.length*.55)) : 104;
    // 右欄中文只比左欄主句略小：英文單字最大 64，日文單字 104。
    if(kind==='zh' && songScript==='en') fs = Math.min(fs, 64*.9);
    if(kind==='zh' && songScript==='ja') fs = Math.min(fs, 104*.9);
    if(item.bk) fs *= .78;
    g.font = item.latin ? `italic 600 ${fs}px ${FONT.cond}` : kind === 'jp' ? `600 ${fs}px ${FONT.mincho}` : `500 ${fs}px ${FONT.zh}`;
    if(active){
      const pop = 1 + .12*Math.exp(-d*5);
      g.save(); g.translate(x + w/2, y); g.scale(pop, pop);
      g.shadowColor = T.accent; g.shadowBlur = 28; g.fillStyle = item.bk ? T.cool : T.accent; g.fillText(item.t, 0, 4); g.restore();
    } else {
      g.fillStyle = d >= 1 ? (item.bk ? 'rgba(180,215,255,.9)' : 'rgba(255,255,255,.92)') : 'rgba(255,255,255,.22)';
      g.fillText(item.t, x + w/2, y + 4);
    }
  }
  const sg = g.createLinearGradient(0, 0, 0, H);
  sg.addColorStop(0, 'rgba(0,0,0,.85)'); sg.addColorStop(.18, 'rgba(0,0,0,0)'); sg.addColorStop(.82, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,.85)');
  g.fillStyle = sg; g.fillRect(x, 0, w, H);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
}
// Advance through the whole cast within each shot and across successive shots.
function rotatingMembers(t,sh,count){
  const offset=sh.rotationOffset ?? 0;
  const turn=Math.floor(Math.max(0,t-sh.start)/2.4);
  if(song.featureVocals && sh.cue){
    const lineup = CENTERS.slice(0,count);
    while(lineup.length<Math.min(count,MEMBERS.length)){
      lineup.push(SUPPORTING[(offset+turn+lineup.length)%SUPPORTING.length]);
    }
    if(lineup.length===3) lineup.unshift(lineup.pop());
    return lineup;
  }
  return Array.from({length:Math.min(count,MEMBERS.length)},(_,i)=>(offset+turn*count+i)%MEMBERS.length);
}
function shotFilm(t, sh, u){
  backdrop(t, {dim: .55});
  bokeh(t, 8, 1);
  const px = 540, pw = 840;
  // 中央視窗放實際在跳舞的成員（而不是靜態主視覺）
  const pair = rotatingMembers(t,sh,2).filter(m => MEMBERS[m]?.img);
  g.save();
  g.beginPath(); g.rect(px, 0, pw, H); g.clip();
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, `rgba(${FILM[0]},.92)`); bg.addColorStop(.55, `rgba(${FILM[1]},.9)`); bg.addColorStop(1, `rgba(${FILM[2]},.96)`);
  g.fillStyle = bg; g.fillRect(px, 0, pw, H);
  const fl = g.createLinearGradient(0, 830, 0, H);
  fl.addColorStop(0, 'rgba(255,255,255,0)'); fl.addColorStop(1, 'rgba(255,255,255,.12)');
  g.fillStyle = fl; g.fillRect(px, 830, pw, H - 830);
  g.save(); g.globalCompositeOperation = 'lighter';
  glow(px + pw*.28, 620, 520, T.accent, .1 + .08*pulse(t));
  glow(px + pw*.74, 640, 520, T.cool, .09 + .07*pulse(t));
  g.restore();
  const enter = easeOut((t - sh.start)/.55);
  // 膠卷窗是這兩個人的畫面。手張開會碰到左右膠片，腳又會沉進歌詞裡，所以各佔半格、整身收在窗內。
  const gateT = 196, gateB = 888, gateL = px + 28, gateR = px + pw - 28, mid = (gateL + gateR)/2;
  const slots = pair.length === 1
    ? [{l: gateL, t: gateT, r: gateR, b: gateB}]
    : [{l: gateL, t: gateT, r: mid - 10, b: gateB}, {l: mid + 10, t: gateT, r: gateR, b: gateB}];
  pair.forEach((m, i) => {
    const fit = fitDancer(MEMBERS[m].img, slots[i], 'center'), cx = fit.x;
    const st = danceState(m, t, {alt: true, e: .9});
    g.save(); g.globalAlpha = enter;
    drawDancer(m, cx, fit.y, fit.h, st);
    g.restore();
    g.save(); g.globalAlpha = enter; g.font = `700 26px ${FONT.jp}`; g.textAlign = 'center';
    const tag = MEMBERS[m].name, tw = g.measureText(tag).width;
    roundRect(cx - tw/2 - 18, 132, tw + 36, 44, 22); g.fillStyle = MEMBERS[m].color; g.fill();
    g.fillStyle = '#fff'; g.fillText(tag, cx, 162); g.restore();
  });
  g.restore();
  for(const [x0, dir] of [[px, 1], [px + pw, -1]]){
    const gr = g.createLinearGradient(x0, 0, x0 + dir*90, 0); gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(dir > 0 ? x0 : x0 - 90, 0, 90, H);
  }
  g.save(); g.globalCompositeOperation = 'lighter'; particles(t, 24, 2); g.restore();
  sparkles(t, 8, 2, [px, 0, pw, 760]);
  strip(270, 230, TJ, tapePos(t, 'jp'), t, 'jp');
  strip(1420, 230, TZ, tapePos(t, 'zh'), t, 'zh');
  g.save(); g.beginPath(); g.rect(px, 0, pw, H); g.clip();
  lyricShade(780, .55);
  karaoke(t, {cx: 960, y: 960, size: 48, maxW: 760, zhSize: 28});
  g.restore();
}
// 大字動態排版：成員特寫＋逐字蹦出
function shotTypo(t, sh, u){
  backdrop(t, {dim: .3, art: .35});
  const c = sh.cue, left = sh.side === 0;
  // 斜向色帶與大號段落數字
  g.save(); g.globalAlpha = .14;
  for(let i = 0; i < 3; i++){
    g.fillStyle = [T.accent, T.accent2, T.cool][i];
    const x = ((t*60 + i*700) % (W + 1200)) - 600;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 220, 0); g.lineTo(x - 260, H); g.lineTo(x - 480, H); g.closePath(); g.fill();
  }
  g.restore();
  g.save(); g.font = `800 520px ${FONT.logo}`; g.textAlign = left ? 'right' : 'left'; g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.1)';
  g.strokeText(pad(c.i + 1), left ? W - 40 : 40, H - 80); g.restore();
  // 背景漂浮的直排殘影字（參考星空散字）
  g.save(); g.font = `500 54px ${FONT.mincho}`; g.textAlign = 'center';
  for(let i = 0; i < 18; i++){
    const it = TJ[(c.jo + 3 + i*5) % TJ.length]; if(!it || it.sep || it.latin) continue;
    const x = hash(i*4.1 + c.i)*W, y = frac(hash(i*7.3) - t*.012*(1 + hash(i)))*H*1.2 - H*.1;
    g.fillStyle = `rgba(255,255,255,${.08 + .1*hash(i*2.7)})`; g.fillText(it.t, x, y);
  }
  g.restore();
  particles(t, 30, 3);
  focusLines(t, .35*(1 - clamp((t - c.start)/.8)) + .12*pulse(t)*energy(t), left ? 1270 : 650, H*.45, 520);
  sparkles(t, 10, 9 + c.i, [left ? 800 : 160, 140, 940, 700]);
  const m = sh.member, mem = MEMBERS[m];
  // 以前腳錨在畫面下方四百像素，膝蓋以下和外側的手都在畫面外。
  // 進場的位移也算在矩形裡，滑進來的途中手不會先被切掉。名牌留在腳的下面。
  const slide = 100, enter = easeOut((t - sh.start)/.5);
  let mx = left ? 470 : W - 470;
  if(mem?.img){
    const box = left
      ? {l: 36 + slide, t: 64, r: 860, b: H - 172}
      : {l: W - 860, t: 64, r: W - 36 - slide, b: H - 172};
    const fit = fitDancer(mem.img, box);
    mx = fit.x + (left ? -1 : 1)*(1 - enter)*slide;
    g.save(); g.globalCompositeOperation = 'lighter'; glow(mx, fit.y - fit.h*.62, 280, mem.color, .16); g.restore();
    drawDancer(m, mx, fit.y, fit.h, danceState(m, t, {e: .6}));
  }
  // 成員名牌
  if(mem){
    g.save(); g.globalAlpha = enter; g.font = `700 30px ${FONT.jp}`;
    const tag = `${mem.name}`, tx = left ? 70 : W - 70 - g.measureText(tag).width - 40;
    roundRect(tx, H - 150, g.measureText(tag).width + 40, 52, 26); g.fillStyle = mem.color; g.fill();
    g.fillStyle = '#fff'; g.fillText(tag, tx + 20, H - 113); g.restore();
  }
  // 逐字蹦出
  const cx = left ? 1270 : 650, maxW = 980;
  const L = layout(c.ju, jpFont, 150, maxW, 3, 60), s = L.size, rowH = s*1.45;
  const sung = prog(c, t)*c.jW;
  const y0 = H*.45 - (L.rows.length - 1)*rowH/2;
  // 字卡被延到下一句才切時，上一句在自己的結束時間淡出，不在節奏空檔繼續掛著。
  const lyricA = 1 - clamp((t - c.end)/.35);
  if(lyricA <= 0) return;
  g.save(); g.lineJoin = 'round'; g.textBaseline = 'middle';
  let k = 0;
  L.rows.forEach((row, ri) => {
    const rx = cx - row.w/2, ry = y0 + ri*rowH;
    for(const it of row.items){
      const un = it.u;
      if(un.sp) continue;
      // 英文整詞以前一下跳完：Forever 才唱到前半，ever 已經整詞浮出來。
      // 依這個字自己的寬度逐字填，下一個字要輪到才畫淡影。
      const chars = un.latin && [...un.t].length > 1 ? [...un.t] : [un.t];
      const split = chars.length > 1;
      chars.forEach((ch, ci) => {
        k++;
        const cw0 = un.cw + un.w*ci/chars.length, slice = un.w/chars.length;
        const an = clamp((sung - cw0)/Math.max(slice, .2));
        const x = rx + it.x + it.w*(ci + .5)/chars.length;
        const fs = un.bk ? s*.72 : s;
        g.font = jpFont(fs); g.textAlign = 'center';
        if(an <= 0){
          if(split && sung < cw0 - .2) return;
          g.save(); g.globalAlpha = lyricA;
          g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.18)'; g.strokeText(ch, x, ry); g.restore(); return;
        }
        const sc = lerp(1.9, 1, easeBack(an)), rot = (hash(k*3.3 + c.i) - .5)*.35*(1 - easeOut(an));
        g.save(); g.translate(x, ry); g.rotate(rot); g.scale(sc, sc); g.globalAlpha = clamp(an*3)*lyricA;
        // 以前把色塊往右下錯開再蓋一層。二、に這種細筆畫會露出一塊對不齊的橙邊，看起來像破圖。
        g.lineJoin = 'round'; g.miterLimit = 2;
        g.lineWidth = fs*.12; g.strokeStyle = un.bk ? T.cool : T.accent2; g.strokeText(ch, 0, 0);
        g.lineWidth = fs*.045; g.strokeStyle = 'rgba(8,8,24,.8)'; g.strokeText(ch, 0, 0);
        g.fillStyle = an < 1 ? T.accent : '#ffffff'; g.fillText(ch, 0, 0);
        if(ci === 0 && un.ruby){ g.font = jpFont(fs*.32); g.fillStyle = T.accent; g.fillText(un.ruby, 0, -fs*.72); }
        g.restore();
      });
    }
  });
  if(c.zh){
    const zy = y0 + (L.rows.length - 1)*rowH + s*.75 + 40, zs = fitFont(c.zh, zhFont, LyricText.translationSize(c.jp, s, 46), maxW);
    g.globalAlpha = easeOut(clamp((sung/c.jW - .28)/.4))*lyricA; g.font = zhFont(zs); g.textAlign = 'center';
    const zw = g.measureText(c.zh).width;
    g.fillStyle = T.accent; g.fillRect(cx - zw/2 - 30, zy - 4, 12, 12);
    g.fillStyle = 'rgba(255,255,255,.9)'; g.fillText(c.zh, cx + 6, zy);
  }
  g.restore();
}
// 視窗特寫：成員在彈出的應用程式視窗裡跳舞，歌詞打進搜尋列（參考桌寵 PV）
// 三扇窗並排、彼此留一點空隙。疊在一起時，前面那扇會把後面的人的手和身體擋住。
const WIN_LAYOUTS = [
  [[330, 440, 560, 600, -.018], [960, 420, 580, 600, .01], [1590, 440, 560, 600, -.012]],
  [[360, 460, 540, 580, .02], [960, 430, 580, 600, -.01], [1560, 460, 540, 580, .016]]
];
function shotWindows(t, sh, u){
  const members=rotatingMembers(t,sh,3);
  g.drawImage(C.pastel, 0, 0);
  g.save(); g.globalAlpha = .5; bokeh(t, 6, 4); g.restore();
  for(let i = 0; i < 14; i++){
    const x = hash(i*3.7 + 1)*W, y = hash(i*5.9 + 2)*H*.85, tw = .5 + .5*Math.sin(t*2 + i), col = [T.accent2, T.cool, T.accent][i % 3];
    g.save(); g.translate(x, y); g.rotate(t*.3 + i); g.globalAlpha = .45 + .5*tw; g.fillStyle = col;
    const r = 8 + 10*tw; g.beginPath(); g.moveTo(0, -r);
    for(let k = 0; k < 4; k++){ const a0 = (k + 1)*Math.PI/2; g.quadraticCurveTo(0, 0, Math.sin(a0)*r, -Math.cos(a0)*r); }
    g.fill(); g.restore();
  }
  const windows = members.length === 1 ? [[960,420,660,600,.01]]
    : members.length === 2 ? [[630,430,590,600,-.012],[1290,430,590,600,.012]] : WIN_LAYOUTS[sh.layout];
  windows.forEach(([cx, cy, w, h, rot], i) => {
    const m = members[i], mem = MEMBERS[m], ap = easeBack((t - sh.start - i*.12)/.45);
    if(ap <= 0) return;
    g.save(); g.translate(cx, cy + Math.sin(t*1.4 + i*2)*8); g.rotate(rot); g.scale(ap, ap);
    const x = -w/2, y = -h/2, bar = 54;
    roundRect(x + 12, y + 16, w, h, 18); g.fillStyle = 'rgba(40,30,80,.18)'; g.fill();
    roundRect(x, y, w, h, 18); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 5; g.strokeStyle = T.deep; g.stroke();
    g.save(); roundRect(x, y, w, h, 18); g.clip();
    g.fillStyle = mem.color; g.fillRect(x, y, w, bar);
    const cg = g.createLinearGradient(0, y + bar, 0, y + h); cg.addColorStop(0, shade(mem.color, .82)); cg.addColorStop(1, shade(mem.color, .55));
    g.fillStyle = cg; g.fillRect(x, y + bar, w, h - bar);
    g.save(); g.beginPath(); g.rect(x, y + bar, w, h - bar); g.clip();
    g.globalCompositeOperation = 'lighter'; glow(0, y + bar + 80, 160, '#ffffff', .22); g.globalCompositeOperation = 'source-over';
    // 視窗內容區才是這個人的畫面。人比視窗高時，下半身和兩側的手會被窗框切掉。
    const fit = fitDancer(mem.img, {l: x + 18, t: y + bar + 12, r: x + w - 18, b: y + h - 16}, 'center');
    drawDancer(m, fit.x, fit.y, fit.h, danceState(m, t, {e: .8, alt: true}));
    g.restore();
    g.fillStyle = T.deep; g.fillRect(x, y + bar - 3, w, 3);
    g.restore();
    g.font = `800 26px ${FONT.jp}`; g.fillStyle = '#ffffff'; g.textBaseline = 'middle';
    g.beginPath(); g.arc(x + 30, y + bar/2, 13, 0, Math.PI*2); g.fill();
    g.fillStyle = mem.color; g.beginPath(); g.arc(x + 30, y + bar/2, 6, 0, Math.PI*2); g.fill();
    g.fillStyle = '#ffffff'; g.fillText(mem.name, x + 54, y + bar/2 + 1, w - 284);
    g.font = `700 15px ${FONT.cond}`; g.letterSpacing = '4px'; g.textAlign = 'right';
    g.fillText(`MEMBER ${pad(m + 1)}`, x + w - 120, y + bar/2 + 1); g.letterSpacing = '0px'; g.textAlign = 'left';
    for(let b = 0; b < 3; b++){ g.beginPath(); g.arc(x + w - 84 + b*28, y + bar/2, 10, 0, Math.PI*2); g.lineWidth = 3; g.strokeStyle = T.deep; g.fillStyle = '#ffffff'; g.fill(); g.stroke(); }
    g.restore();
  });
  // 搜尋列歌詞
  const c = activeCue(t);
  const bw = 1360, bh = 104, bx = W/2 - bw/2, by = 880;
  // 鏡頭已經對齊字幕出現。搜尋列跟這句一起在，不再多等 0.25 秒。
  const ap = c ? 1 : easeBack((t - sh.start)/.45);
  g.save(); g.translate(W/2, by + bh/2); g.scale(ap, ap); g.translate(-W/2, -(by + bh/2));
  roundRect(bx + 8, by + 10, bw, bh, bh/2); g.fillStyle = 'rgba(40,30,80,.2)'; g.fill();
  roundRect(bx, by, bw, bh, bh/2); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 6; g.strokeStyle = T.deep; g.stroke();
  g.beginPath(); g.arc(bx + bh/2 + 4, by + bh/2, 36, 0, Math.PI*2); g.fillStyle = T.accent2; g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(bx + bh/2, by + bh/2 - 4, 13, 0, Math.PI*2); g.stroke();
  g.beginPath(); g.moveTo(bx + bh/2 + 9, by + bh/2 + 5); g.lineTo(bx + bh/2 + 19, by + bh/2 + 15); g.stroke();
  roundRect(bx + bw - 180, by + 20, 150, 64, 14); g.lineWidth = 4; g.strokeStyle = T.deep; g.stroke();
  g.font = `800 26px ${FONT.cond}`; g.fillStyle = T.deep; g.textBaseline = 'middle'; g.letterSpacing = '2px'; g.fillText('ENTER ↵', bx + bw - 160, by + 53); g.letterSpacing = '0px';
  if(c){
    const sung = prog(c, t)*c.jW;
    const text = c.ju.map(un => {
      const letters = [...un.t];
      const shown = Math.ceil(clamp((sung - un.cw)/un.w)*letters.length);
      return letters.slice(0,shown).join('');
    }).join('');
    const fs = fitFont(c.jp.replace(/[(（][^)）]*[)）]/g, ''), jpFont, 50, bw - 340);
    g.font = jpFont(fs); g.fillStyle = T.deep; g.fillText(text, bx + bh + 30, by + bh/2 + 2);
    const tw = g.measureText(text).width;
    if(frac(t*2) < .6){ g.fillStyle = T.accent2; g.fillRect(bx + bh + 36 + tw, by + 26, 5, bh - 52); }
    if(c.zh){
      const zs = fitFont(c.zh, zhFont, LyricText.translationSize(c.jp, fs, 32), 1100); g.font = zhFont(zs); g.letterSpacing = '2px';
      const zw = g.measureText(c.zh).width + 70, zx = W/2 - zw/2, zy = by - 82;
      g.globalAlpha = easeOut((t - c.start)/.4);
      roundRect(zx, zy, zw, 58, 29); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 4; g.strokeStyle = T.deep; g.stroke();
      g.beginPath(); g.arc(zx + 30, zy + 29, 9, 0, Math.PI*2); g.fillStyle = T.accent2; g.fill();
      g.fillStyle = T.deep; g.fillText(c.zh, zx + 52, zy + 30); g.letterSpacing = '0px';
    }
  } else {
    g.font = jpFont(40); g.fillStyle = 'rgba(40,40,80,.35)'; g.fillText('♪ ・・・', bx + bh + 30, by + bh/2 + 2);
  }
  g.restore();
}
// 舞台：LED 大螢幕播放封面，六人在聚光燈下跳舞
// render() 還會再跟著拍點放大約 2%，所以安全框比畫面再往內一圈。
// 底邊停在歌詞上面，鞋才不會埋進字幕。
const STAGE_SAFE = {l: 48, t: 86, r: W - 48, b: 892};
function duetWing(i,count){
  const left=Math.ceil(count/2);
  if(count===4) return [.10,.27,.73,.90][i];
  if(count===6) return [.07,.20,.32,.68,.80,.93][i];
  return i<left ? .36*(i+.5)/left : .64+.36*(i-left+.5)/(count-left);
}
// 主唱保留在前排。大型陣容每八拍輪換，無尾數不足時的重複站位。
function supportingAt(t, limit){
  if(SUPPORTING.length <= limit) return SUPPORTING.slice();
  const start = Math.floor(Math.max(0,beatPos(t))/8)*limit;
  return Array.from({length:limit},(_,i)=>SUPPORTING[(start+i)%SUPPORTING.length]);
}
function stageCam(variant, u){
  // 特寫若放到 1.5 倍，手會衝出左右、腳會掉出畫面。縮到人還站得進去的範圍，靠近的感覺靠把人排大。
  if(variant === 'close' || variant === 'close2') return {fx: variant === 'close2' ? 780 : 960, fy: 620, z: lerp(1.12, 1.22, u)};
  // 螢幕景別只輕輕推近。推太多時，兩側的人和螢幕上排的頭會一起被切掉。
  if(variant === 'screen') return {fx: 960, fy: 460, z: lerp(1.06, 1.02, smooth(u))};
  return {fx: 960, fy: 560, z: lerp(1, 1.035, u)};
}
function shotStage(t, sh, u){
  const close = sh.variant === 'close' || sh.variant === 'close2', screen = sh.variant === 'screen';
  const cam = stageCam(sh.variant, u);
  // 人的站位用這段鏡頭最大的縮放來算，才不會在推近的那一幀被擠出畫面，也不會跟著焦距滑動。
  const camFit = stageCam(sh.variant, stageCam(sh.variant, 1).z >= stageCam(sh.variant, 0).z ? 1 : 0);
  g.save();
  g.translate(cam.fx, cam.fy); g.scale(cam.z, cam.z); g.translate(-cam.fx, -cam.fy);
  backdrop(t, {dim: .45, art: .35});
  const b = beatPos(t), pl = pulse(t), en = energy(t);
  // LED 螢幕
  const sx = 410, sy = 60, sw = 1100, shh = 540;
  g.save(); g.shadowColor = T.accent2; g.shadowBlur = 40; roundRect(sx - 14, sy - 14, sw + 28, shh + 28, 16); g.fillStyle = '#0a0a16'; g.fill(); g.restore();
  g.save(); g.beginPath(); g.rect(sx, sy, sw, shh); g.clip();
  // LED 只顯示音樂頻譜，每位角色只在台上出現一次。
  const sg = g.createLinearGradient(0, sy, 0, sy + shh);
  sg.addColorStop(0, `rgba(${SCREEN[0]},.96)`); sg.addColorStop(1, `rgba(${SCREEN[1]},.96)`);
  g.fillStyle = sg; g.fillRect(sx, sy, sw, shh);
  if(!close){
    g.fillStyle = T.cool;
    g.globalAlpha = .24;
    for(let i=0;i<55;i++){
      const h = 6 + 88*sample(A.mid,t-i*.018)*(.4+.6*hash(i));
      g.fillRect(sx+i*20+4,sy+146-h/2,12,h);
    }
    g.globalAlpha = 1;
  }
  g.fillStyle = `rgba(${SCREEN[2]},.28)`; g.fillRect(sx, sy, sw, shh);      // 螢幕色調
  g.fillStyle = 'rgba(0,0,0,.2)';                                      // 掃描線
  for(let y = sy; y < sy + shh; y += 7) g.fillRect(sx, y, sw, 3);
  g.font = `600 20px ${FONT.mono}`; g.fillStyle = 'rgba(255,255,255,.55)';
  g.fillText(`LIVE · ${song.series || song.title}`, sx + 24, sy + 36);
  g.beginPath(); g.arc(sx + sw - 40, sy + 30, 7, 0, Math.PI*2);
  g.fillStyle = frac(t) < .5 ? '#ff4d6d' : 'rgba(255,77,109,.25)'; g.fill();
  const edge = g.createLinearGradient(0, sy, 0, sy + shh);
  edge.addColorStop(0, 'rgba(0,0,0,.55)'); edge.addColorStop(.22, 'rgba(0,0,0,0)');
  edge.addColorStop(.78, 'rgba(0,0,0,0)'); edge.addColorStop(1, 'rgba(0,0,0,.55)');
  g.fillStyle = edge; g.fillRect(sx, sy, sw, shh);
  const sheen = g.createLinearGradient(sx, sy, sx + sw, sy + shh);
  sheen.addColorStop(0, 'rgba(255,255,255,.16)'); sheen.addColorStop(.45, 'rgba(255,255,255,0)'); sheen.addColorStop(1, 'rgba(255,255,255,.06)');
  g.fillStyle = sheen; g.fillRect(sx, sy, sw, shh);
  g.globalAlpha = .04*pl; g.fillStyle = '#fff'; g.fillRect(sx, sy, sw, shh); g.globalAlpha = 1;
  g.restore();
  // 兩側燈柱：只要看得出在跳，不要亮到把旁邊的人吃掉
  for(const lx of [250, 1670]){
    for(let r = 0; r < 12; r++){
      const on = (Math.floor(b) + r + (lx > 900 ? 2 : 0)) % 4 === 0;
      g.globalCompositeOperation = 'lighter';
      glow(lx, 100 + r*48, on ? 18 : 10, r % 2 ? T.accent : T.cool, on ? .42 : .16);
      g.globalCompositeOperation = 'source-over';
    }
  }
  // 地板
  g.drawImage(C.floor, 0, 700);
  g.fillStyle = T.accent; g.globalAlpha = .55 + .4*pl; g.fillRect(0, 698, W, 4); g.globalAlpha = 1;
  // 聚光燈：六道加色疊在主唱身上會把衣服打成白斑，所以亮度壓低
  g.save(); g.globalCompositeOperation = 'lighter';
  for(let i = 0; i < 6; i++){
    const bx0 = 200 + i*304, ang = .38*Math.sin(b*Math.PI/4 + i*1.1) + (i < 3 ? .12 : -.12);
    g.save(); g.translate(bx0, -40); g.rotate(ang); g.globalAlpha = .05 + .06*pl*en;
    g.drawImage(C.beam, -180, 0); g.restore();
  }
  g.restore();
  if(sh.variant === 'break' || sh.variant === 'intro'){
    for(let i = 0; i < 48; i++){
      const lvl = clamp(sample(A.low, t)*.6 + sample(A.mid, t - i*.01)*.5*(.5 + hash(i + Math.floor(t*8)*.01)), .05, 1.2);
      g.fillStyle = POP_T[i % POP_T.length]; g.globalAlpha = .45;
      g.fillRect(40 + i*39.5, 700 - lvl*120, 28, lvl*120);
    }
    g.globalAlpha = 1;
  }
  // 舞者：依卡司人數排成後排／中排／前排，中央是主唱。
  // nx、ny 是安全框裡的位置（ny 是把抬手和鞋底的餘裕算進去之後的腳底），nh 是希望的身高占比。
  const duo = CENTERS.length > 1;
  const side = supportingAt(t,10);
  const rear = side.length > 6 ? Math.ceil(side.length/2) : side.length;
  const spots = side.map((m,i)=>{
    const back = i < rear, count = back ? rear : side.length-rear, col = back ? i : i-rear;
    const nx = count===1 ? .22 : duetWing(col,count);
    if(side.length<=6) return {m,nx,ny: .80,nh: count>4 ? .40 : .48};
    return {m,nx,ny:back ? .52 : .93,nh:back ? .31 : .35};
  });
  CENTERS.forEach((m,i)=>spots.push({
    m,nx:.5+(i-(CENTERS.length-1)/2)*.17,ny:1,nh:duo ? .55 : side.length ? .63 : .78
  }));
  const intro = sh.variant === 'intro' ? clamp((t - .5)/1.5) : 1;
  const inv = (cam2, x, y) => [cam2.fx + (x - cam2.fx)/cam2.z, cam2.fy + (y - cam2.fy)/cam2.z];
  const corners = [[STAGE_SAFE.l, STAGE_SAFE.t], [STAGE_SAFE.r, STAGE_SAFE.t], [STAGE_SAFE.l, STAGE_SAFE.b], [STAGE_SAFE.r, STAGE_SAFE.b]].map(([x, y]) => inv(camFit, x, y));
  const box = {
    l: Math.min(...corners.map(p => p[0])), t: Math.min(...corners.map(p => p[1])),
    r: Math.max(...corners.map(p => p[0])), b: Math.max(...corners.map(p => p[1]))
  };
  const bw = box.r - box.l, bh = box.b - box.t;
  const cast = spots;
  // 先照希望的身高排，有人的頭會超出安全框就全體縮小。左右超出的人往內拉，不把主唱一起縮小。
  let fitK = 1;
  for(const s of cast){
    const p = dancerPad(MEMBERS[s.m]?.img), h = bh*s.nh, need = h*(1 + p.top + p.bot);
    const sole = box.t + bh*s.ny;
    if(sole - need < box.t) fitK = Math.min(fitK, (sole - box.t)/need);
    if(h*p.aspect*(1 + p.side) > bw) fitK = Math.min(fitK, bw/(h*p.aspect*(1 + p.side)));
  }
  const placed = cast.map(s => {
    const p = dancerPad(MEMBERS[s.m]?.img), h = bh*s.nh*fitK, half = h*p.aspect*(1 + p.side)/2;
    let x = box.l + bw*s.nx;
    x = Math.max(box.l + half, Math.min(box.r - half, x));
    const y = box.t + bh*s.ny - h*p.bot;
    return {m: s.m, x, y, h};
  });
  placed.forEach(({m, x, y, h}, k) => {
    const delay = k*.08*Math.min(1,11/Math.max(1,placed.length-1)), st = danceState(m, t, {alt: true, e: m === LEAD ? 1 : .9});
    g.save(); g.globalAlpha = easeOut((intro - delay)/.5 + (intro >= 1 ? 1 : 0));
    // 光暈放在頭後方、收小，白色核心才不會從肩膀兩側爆出來
    g.globalCompositeOperation = 'lighter'; glow(x, y - h*.72, h*.32, MEMBERS[m].color, .06 + .05*pl); g.globalCompositeOperation = 'source-over';
    drawDancer(m, x, y, h, st);
    g.restore();
  });
  if(sh.cue?.sec?.label === 'CHORUS' || sh.variant === 'break') confetti(t, 70, sh.variant === 'break' ? .7 : 1);
  sparkles(t, 16, 8, [0, 40, W, 700]);
  const secStart = sh.cue?.sec?.label === 'CHORUS' ? sh.cue.sec.start : -99;
  focusLines(t, (1 - clamp((t - secStart)/1.4))*.9, W/2, 560, 420);
  g.save(); g.globalCompositeOperation = 'lighter'; particles(t, 30, 5); g.restore();
  g.restore();
  if(sh.variant === 'break'){
    g.save(); g.font = `italic 800 150px ${FONT.logo}`; g.textAlign = 'center'; g.lineWidth = 3;
    g.strokeStyle = `rgba(255,255,255,${.35 + .3*pl})`; g.letterSpacing = '18px'; g.strokeText('DANCE BREAK', W/2, 540); g.restore();
  }
  lyricShade(760, .7);
  karaoke(t, {cx: W/2, y: 985, size: 66, maxW: 1560, zhSize: 36});
}
/* ---------------- 騎自行車：個別角色騎車的段落 ---------------- */
// 側面的城市車：輪胎、輪圈、輪輻、菱形車架、前叉、座墊、齒盤與鏈條。
// 輪子比人矮一截，車架才不會被兩顆大圓吞掉。part='back' 在角色後方、'front' 在前方。
function drawBicycle(cx, cy, R, spin, pedal, o = {}){
  const back = o.part !== 'front';
  const rv = R*.74;
  const hubY = cy + (R - rv);
  const rear = [cx - R*1.32, hubY], front = [cx + R*1.32, hubY];
  const crank = [cx - R*.14, cy + R*.16], seat = [cx - R*.78, cy - R*.92];
  const cluster = [cx - R*.42, cy - R*.34];
  const crown = [cx + R*.86, hubY - rv - R*.1];
  const head = [cx + R*.78, cy - R*1.02];
  const frame = o.frame || '#2faf9c';
  const tubeW = Math.max(4, R*.09);
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  const tube = (a, b, w = tubeW) => {
    g.strokeStyle = '#102028'; g.lineWidth = w + Math.max(2, w*.38);
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    g.strokeStyle = frame; g.lineWidth = w;
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
  };
  const wheel = p => {
    g.save(); g.translate(p[0], p[1]);
    g.beginPath(); g.arc(0, 0, rv, 0, Math.PI*2);
    g.strokeStyle = '#141820'; g.lineWidth = rv*.22; g.stroke();
    g.beginPath(); g.arc(0, 0, rv*.9, 0, Math.PI*2);
    g.strokeStyle = '#c5ceda'; g.lineWidth = Math.max(1.5, rv*.045); g.stroke();
    g.strokeStyle = 'rgba(214,222,232,.82)'; g.lineWidth = Math.max(1, rv*.022);
    g.rotate(spin);
    for(let i = 0; i < 12; i++){
      const a = i/12*Math.PI*2;
      g.beginPath();
      g.moveTo(Math.cos(a)*rv*.18, Math.sin(a)*rv*.18);
      g.lineTo(Math.cos(a)*rv*.84, Math.sin(a)*rv*.84);
      g.stroke();
    }
    g.fillStyle = '#2a3144'; g.beginPath(); g.arc(0, 0, rv*.13, 0, Math.PI*2); g.fill();
    g.restore();
  };
  const fender = p => {
    g.save(); g.translate(p[0], p[1]);
    const rad = rv*1.22, a0 = Math.PI*1.08, a1 = Math.PI*1.92;
    g.beginPath(); g.arc(0, 0, rad, a0, a1);
    g.strokeStyle = '#102028'; g.lineWidth = rv*.1; g.stroke();
    g.beginPath(); g.arc(0, 0, rad, a0, a1);
    g.strokeStyle = frame; g.lineWidth = rv*.055; g.stroke();
    g.restore();
  };
  if(back){
    wheel(rear); fender(rear);
    tube(crank, rear, tubeW*.72);
    tube(cluster, rear, tubeW*.62);
    tube(crank, cluster);
    tube(cluster, head, tubeW*.78);
    tube(crank, crown);
    tube(crown, head, tubeW*.7);
    tube(cluster, seat, tubeW*.48);
    const ring = rv*.4, cog = rv*.26;
    const dx = rear[0] - crank[0], dy = rear[1] - crank[1], len = Math.hypot(dx, dy) || 1;
    const px = -dy/len, py = dx/len;
    g.strokeStyle = '#1a1e28'; g.lineWidth = Math.max(1.5, rv*.035);
    g.beginPath();
    g.moveTo(crank[0] + px*ring, crank[1] + py*ring);
    g.lineTo(rear[0] + px*cog, rear[1] + py*cog);
    g.moveTo(crank[0] - px*ring, crank[1] - py*ring);
    g.lineTo(rear[0] - px*cog, rear[1] - py*cog);
    g.stroke();
    g.beginPath(); g.arc(crank[0], crank[1], ring, 0, Math.PI*2);
    g.strokeStyle = '#102028'; g.lineWidth = rv*.09; g.stroke();
    g.strokeStyle = frame; g.lineWidth = rv*.045; g.stroke();
    g.beginPath(); g.arc(rear[0], rear[1], cog, 0, Math.PI*2);
    g.strokeStyle = '#1a1e28'; g.lineWidth = rv*.07; g.stroke();
    g.fillStyle = '#2c3138';
    g.beginPath(); g.ellipse(seat[0] + R*.08, seat[1] - R*.05, R*.38, R*.075, -.2, 0, Math.PI*2); g.fill();
  } else {
    wheel(front); fender(front);
    tube(crown, front, tubeW*.78);
    const stem = [head[0] - R*.02, head[1] - R*.18];
    const grip = [stem[0] - R*.36, stem[1] + R*.03];
    tube(head, stem, tubeW*.62);
    tube(grip, [stem[0] + R*.18, stem[1] - R*.02], tubeW*.55);
    // 只留一支手煞車。煞車線、夾器交叉和圓點會在輪冠上變成一點一線。
    g.strokeStyle = '#e8eef8'; g.lineWidth = tubeW*.42;
    g.beginPath();
    g.moveTo(grip[0] + R*.1, grip[1]);
    g.quadraticCurveTo(grip[0] + R*.02, grip[1] + R*.14, grip[0] + R*.16, grip[1] + R*.2);
    g.stroke();
    // 踏板畫在角色前面，但只露出鞋底以下的那一段，鞋子才不會被黃色蓋住，
    // 也不會在腳跟下面空出一截。sy 是鞋底；沒有腳的位置就繞著曲柄轉。
    const rx = R*.16, ry = R*.07;
    const step = (sx, sy) => {
      const py = sy + ry*.35;
      g.strokeStyle = '#2a2f3a'; g.lineWidth = tubeW*.55;
      g.beginPath(); g.moveTo(crank[0], crank[1]); g.lineTo(sx, py); g.stroke();
      g.save();
      g.beginPath(); g.rect(sx - rx - 1, sy - 1, rx*2 + 2, ry*3); g.clip();
      g.fillStyle = T.accent; g.beginPath(); g.ellipse(sx, py, rx, ry, 0, 0, Math.PI*2); g.fill();
      g.restore();
    };
    if(o.feet) o.feet.forEach(([sx, sy]) => step(sx, sy));
    else for(const off of [0, Math.PI]){
      const a = pedal + off;
      step(crank[0] + Math.cos(a)*R*.44, crank[1] + Math.sin(a)*R*.44 - ry*.35);
    }
    // 曲柄軸用深色。塗成跟踏板一樣的黃色時，會在小腿旁邊多一顆沒被踩到的圓點。
    g.fillStyle = '#2a3144'; g.beginPath(); g.arc(crank[0], crank[1], R*.08, 0, Math.PI*2); g.fill();
  }
  g.restore();
}
// 路面：中央虛線往左捲動，遠處加幾道速度線
function drawRoad(t, horizon, speed){
  const road = g.createLinearGradient(0, horizon, 0, H);
  road.addColorStop(0, `rgba(${ROAD[0]},.92)`); road.addColorStop(1, `rgba(${ROAD[1]},.98)`);
  g.fillStyle = road; g.fillRect(0, horizon, W, H - horizon);
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 9;
  const off = (t*speed) % 260;
  for(let x = -off; x < W + 260; x += 260){
    g.beginPath(); g.moveTo(x, horizon + (H - horizon)*.62); g.lineTo(x + 130, horizon + (H - horizon)*.62); g.stroke();
  }
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 4;
  for(let i = 0; i < 3; i++){
    const y = horizon + (H - horizon)*(.16 + i*.3), o2 = (t*speed*(1 + i*.5)) % 420;
    g.beginPath(); g.moveTo(-o2, y); g.lineTo(-o2 + 420, y); g.stroke();
  }
}
// 一位角色騎一台車：車架後半 → 角色 → 前輪與踏板，腿自然被車身擋住
// 有些立繪的兩腿併在一起，骨架切不出腿層，量不到鞋底（騎車時踏板就會留在曲柄上）。
// 這時直接看輪廓：取最底下幾列不透明像素，以中心線分左右，各取重心當鞋底。
const soleCache = new WeakMap();
function silhouetteSoles(img){
  if(soleCache.has(img)) return soleCache.get(img);
  const W = img.width, H = img.height, cv = mk(W, H), ctx = cv.getContext('2d', {willReadFrequently: true});
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, W, H).data, A = 24;
  let bot = -1;
  for(let y = H - 1; y >= 0 && bot < 0; y--)
    for(let x = 0; x < W; x++) if(d[(y*W + x)*4 + 3] > A){ bot = y; break; }
  const out = [];
  if(bot >= 0){
    const top = Math.max(0, bot - Math.max(3, Math.round(H*.012)));
    for(const left of [true, false]){
      let n = 0, sx = 0;
      for(let y = top; y <= bot; y++) for(let x = 0; x < W; x++){
        if(left ? x >= W/2 : x < W/2) continue;
        if(d[(y*W + x)*4 + 3] > A){ n++; sx += x; }
      }
      out.push(n ? [sx/n, bot] : null);
    }
  }
  const res = out.filter(Boolean);
  soleCache.set(img, res);
  return res;
}
function drawRider(m, cx, cy, R, t, opts = {}){
  const pedal = t*opts.cadence, spin = -t*opts.speed/R;
  const bob = Math.sin(pedal*2)*R*.025;
  const img = MEMBERS[m]?.img;
  // 踏板對準圖層量到的鞋底。以前用整條腿的外框底邊再往下偏，黃色橢圓會懸在褲腳下面。
  // 兩腿一前一後擺（正面立繪在側面視角下讀起來就是踩踏）。
  const intact = !!MEMBERS[m]?.meta?.intact;
  const swing = Math.sin(pedal), amp = (opts.legAmp ?? .30)*(MEMBERS[m]?.meta?.legScale ?? 1);
  const angL = intact ? 0 : amp*swing, angR = intact ? 0 : -amp*swing;
  // SpriteRig.draw 會把傳入的 tilt 再乘 0.6，鞋底的點要一起轉，踏板才跟得上鞋子。
  const tilt = .07*.6;
  let feet = null, h = 0, fx = cx - R*.06, feetY = 0;
  if(img){
    const r = SpriteRig.measure(img), rig = SpriteRig.bake(img);
    h = R*2.9;
    const k = h/img.height, w = img.width*k;
    const hipFrac = r.ok ? r.hipY/r.H : .6;
    feetY = (cy - R*.92) + h*(1 - hipFrac);                 // 髖部落到座墊高度
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    const foot = (key, ang) => {
      const L = rig?.layers?.[key]; if(!L?.sole) return null;
      const piv = key === 'legL' ? rig.pivotL : rig.pivotR;
      const jx = piv ? piv.x : r.legSplit, jy = piv ? piv.y : r.hipY;
      const [px0, py0] = SpriteRig.chainPoint(jx, jy, 'y', L.y0 + L.h, ang, rig.thighW || r.hh*.04, L.sole.x, L.sole.y);
      // 鞋底轉出圖外會被切掉，踏板要留在還看得到的鞋底上。
      const px = Math.max(0, Math.min(r.W - 1, px0)), py = Math.max(0, Math.min(r.H - 1, py0));
      const lx = -w/2 + px*k, ly = -h + py*k;
      return [fx + lx*ct - ly*st, feetY + lx*st + ly*ct];
    };
    feet = [foot('legL', angL), foot('legR', angR)].filter(Boolean);
    // 沒有腿層（兩腿併在一起）時，用輪廓底部的左右重心當鞋底，踏板才會踩在鞋子下面。
    if(feet.length < 2){
      const soles = silhouetteSoles(img);
      if(soles.length === 2) feet = soles.map(([px, py]) => {
        const lx = -w/2 + px*k, ly = -h + py*k;
        return [fx + lx*ct - ly*st, feetY + lx*st + ly*ct];
      });
    }
  }
  g.save(); g.translate(0, bob);
  drawBicycle(cx, cy, R, spin, pedal, {frame: opts.frame, part: 'back'});
  if(img) SpriteRig.draw(g, img, fx, feetY, h, {
    energy: 0, wave: 0, hop: 0, tilt: .07,
    armA: -.78 + .07*Math.sin(pedal), armB: -.78 + .07*Math.sin(pedal + 1.6),
    legA: angL, legB: angR, armScale: MEMBERS[m]?.meta?.armScale, intact
  });
  drawBicycle(cx, cy, R, spin, pedal, {frame: opts.frame, part: 'front', feet: feet?.length ? feet : null});
  g.restore();
}
function shotBike(t, sh, u){
  const horizon = 430;
  const R = 100;
  // 前景輪子縮放後會再往下約一個輪半徑。整排一起上移，輪底停在歌詞遮罩之上。
  const lyricTop = 800;
  const frontScale = 1.05;
  const frontY = lyricTop - (R + R*.03)*frontScale;
  backdrop(t, {dim: .25, art: .22});
  g.save(); g.globalAlpha = .5;                          // 遠山視差
  for(let k = 0; k < 2; k++){
    const y = horizon - 40 - k*70, sp = 14 + k*22, off = (t*sp) % 900;
    g.fillStyle = k ? 'rgba(28,22,52,.75)' : 'rgba(52,40,86,.7)';
    g.beginPath(); g.moveTo(-off - 200, y);
    for(let x = -off - 200; x < W + 900; x += 300){ g.lineTo(x + 150, y - 90 - (k ? 40 : 0)); g.lineTo(x + 300, y); }
    g.lineTo(W + 900, H); g.lineTo(-off - 200, H); g.closePath(); g.fill();
  }
  g.restore();
  drawRoad(t, horizon, 380);
  // Every cast member gets a bicycle; the featured pair share the foreground.
  const ride = (m, cx, cy, sc, o) => { g.save(); g.translate(cx, cy); g.scale(sc, sc); drawRider(m, 0, 0, R, t, o); g.restore(); };
  const others=SUPPORTING;
  const rows=Math.ceil(others.length/6),cols=Math.ceil(others.length/Math.max(1,rows));
  const oldTop = horizon + (rows === 1 ? 170 : 70), oldFront = horizon + 420;
  const topY = Math.min(oldTop - 40, horizon + 80);
  const placeY = y => topY + (y - oldTop) / (oldFront - oldTop) * (frontY - topY);
  const plan=others.map((m,i)=>{
    const row=Math.floor(i/cols),count=Math.min(cols,others.length-row*cols),col=i%cols;
    return [m,W*(col+.5)/count,placeY(horizon+(rows===1?170:70+row*100)),rows===1?.62:.38+row*.05,
      {speed:290+row*20,cadence:3.1+m*.04,frame:'rgba(47,175,156,.78)'}];
  });
  CENTERS.forEach((m,i)=>plan.push([m,W*(CENTERS.length===2?[.36,.64][i]:.5),placeY(oldFront),frontScale,
    {speed:430,cadence:4.2,frame:'#2faf9c'}]));
  plan.forEach(([m, cx, cy, sc, o]) => { if(m !== undefined) ride(m, cx, cy, sc, o); });
  g.save(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3;    // 速度線
  for(let i = 0; i < 16; i++){
    const y = horizon + 40 + hash(i*3.3)*(lyricTop - horizon - 70), len = 90 + hash(i*7.1)*220;
    const x = W - ((t*(620 + hash(i)*420) + i*160) % (W + 400));
    g.globalAlpha = .12 + .22*hash(i*5.7);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y); g.stroke();
  }
  g.restore();
  const tag = CENTERS.map(m=>MEMBERS[m].name).join(' · ');
  g.save(); g.font = `700 30px ${FONT.jp}`;
  const tw = g.measureText(tag).width;
  roundRect(W - 70 - tw - 40, H - 250, tw + 40, 52, 26); g.fillStyle = MEMBERS[LEAD].color; g.fill();
  g.fillStyle = '#fff'; g.fillText(tag, W - 70 - tw - 20, H - 213); g.restore();
  g.save(); g.globalCompositeOperation = 'lighter'; particles(t, 26, 6); g.restore();
  lyricShade(830, .72);
  karaoke(t, {cx: W/2, y: 968, size: 60, maxW: 1560, zhSize: 34});
}
// 拍立得裡的合照：全員用 SpriteRig 現場跳舞，而不是貼上靜態立繪的 T-pose。
// 依人數排成一～三排、主唱放前排正中央；舞姿手腳都在動（手臂大擺、雙腿開合踏步）。
function groupPhoto(t, lt, cw, ch){
  const order = supportingAt(t,12-CENTERS.length);
  const N = order.length+CENTERS.length, rows = N <= 4 ? 1 : 2, cols = Math.ceil(N/rows);
  const front = (rows-1)*cols, count = N-front;
  const center = front + Math.floor((count-CENTERS.length+1)/2);
  order.splice(Math.min(center,order.length),0,...CENTERS);
  const cellW = cw/cols, cellH = ch/rows, pl = pulse(t), en = Math.max(energy(t), .7);
  order.forEach((m, k) => {
    const mem = MEMBERS[m]; if(!mem?.img) return;
    const row = Math.floor(k/cols), inRow = k % cols, count = Math.min(cols, N - row*cols);
    const cx = -cw/2 + (cols - count)/2*cellW + (inRow + .5)*cellW;
    // 拍立得的白框會把抬過頭頂的手切掉，格子要留出手和鞋的餘裕。
    const pad = dancerPad(mem.img);
    let h = cellH*.98/(1 + pad.top + pad.bot);
    if(h*pad.aspect*(1 + pad.side) > cellW*.96) h = cellW*.96/(pad.aspect*(1 + pad.side));
    const cellTop = -ch/2 + row*cellH, sole = cellTop + (cellH + h*(1 + pad.top + pad.bot))/2;
    const baseY = sole - h*pad.bot;
    const entry = easeOut((lt - k*.05)/.6);
    // 每個人錯開一點拍點，合照才不會像整排一起做體操；雙腿用「開合」而不是左右同擺。
    // 擺幅刻意保守：立繪的腿是切圖拼的，擺太大會在髖部留下一條沒跟上的細縫。
    const p = beatPos(t) + m*.17, sw = Math.sin(Math.PI*p), open = Math.max(0, sw);
    const st = {wave: sw, energy: en, hop: Math.abs(sw)*20*en, tilt: .09*sw,
      squash: Math.max(0, 1 - frac(p)*6)*.05*en,
      legA: (.05 + .13*open)*en, legB: -(.05 + .13*open)*en};
    if(m === LEAD){
      g.save(); g.globalCompositeOperation = 'lighter';
      glow(cx, baseY - h*.5, h*.5, mem.color, (.16 + .12*pl)*entry); g.restore();
    }
    const room = Math.max(0, cw/2 - Math.abs(cx) - h*pad.aspect*(1 + pad.side)/2 - 8);
    g.save(); g.globalAlpha = entry;
    drawDancer(m, cx + (1 - entry)*(inRow % 2 ? 1 : -1)*Math.min(36, room), baseY, h, st);
    g.restore();
  });
}
// 尾聲：拍立得合照＋LOGO，最後淡出
function shotOutro(t, sh, u){
  // 這裡刻意不用主視覺的柔焦底（模糊的人物會在背景留下像殘影的重影），
  // 改成主題色漸層＋一盞打亮合照的柔光，乾淨但仍有聚光感。
  g.drawImage(C.sky, 0, 0);
  g.fillStyle = 'rgba(6,4,16,.5)'; g.fillRect(0, 0, W, H);
  bokeh(t, 12, 6);
  particles(t, 40, 7);
  const lt = t - sh.start, cw = 980, ch = song.photoAspect ? cw/song.photoAspect : cw*AH/AW, rot = -.025 + Math.sin(t*.5)*.01;
  const e = easeBack(lt/.9);
  g.save(); g.translate(W/2, 470 + (1 - e)*200 + Math.sin(t*.8)*6); g.rotate(rot); g.scale(.85 + .15*e, .85 + .15*e); g.globalAlpha = clamp(lt/.4);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-cw/2 - 4, -ch/2 + 4, cw + 36, ch + 36);
  g.fillStyle = '#fff'; g.fillRect(-cw/2 - 18, -ch/2 - 18, cw + 36, ch + 36);
  g.save(); roundRect(-cw/2, -ch/2, cw, ch, 2); g.clip();
  const bg = g.createLinearGradient(0, -ch/2, 0, ch/2);
  bg.addColorStop(0, T.sky[0]); bg.addColorStop(.5, T.sky[1]); bg.addColorStop(1, T.sky[2]);
  g.fillStyle = bg; g.fillRect(-cw/2, -ch/2, cw, ch);
  g.save(); g.globalCompositeOperation = 'lighter';
  const spot = g.createRadialGradient(0, -ch*.08, 0, 0, -ch*.08, Math.max(cw, ch)*.62);
  spot.addColorStop(0, 'rgba(255,255,255,.34)'); spot.addColorStop(.55, 'rgba(255,255,255,.09)'); spot.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = spot; g.fillRect(-cw/2, -ch/2, cw, ch);
  g.restore();
  g.fillStyle = 'rgba(8,6,24,.3)'; g.fillRect(-cw/2, -ch/2, cw, ch);
  groupPhoto(t, lt, cw, ch);
  g.restore();
  g.restore();
  sparkles(t, 14, 11);
  if(song.series) stickerText(song.series, W/2, 900, Math.min(78,1680/[...song.series].length), [T.accent, '#ffffff', T.cool, T.accent2], sh.start + .6, t);
  else logo(W/2, 900, 150, sh.start + .6, t);
  g.save(); g.globalAlpha = clamp((lt - 1.4)/.6); g.textAlign = 'center';
  g.font = `600 34px ${FONT.jp}`; g.fillStyle = '#fff'; g.fillText(`${song.title}  ／  ${song.ver}`, W/2, 1010);
  g.restore();
  karaoke(t, {cx: W/2, y: 120, size: 52, maxW: 1500, zhSize: 30});
}
// A common baseline and height keep a whole cast in one row. Reserve room
// for the small animated tilt, rather than allowing neighboring sprites to overlap.
function characterLineup(actors){
  const left=80,right=W-80,gap=18,pad=.06;
  const ratios=actors.map(a=>a.meta.w/a.meta.h);
  const height=Math.min(660,(right-left-gap*(actors.length-1))/ratios.reduce((s,r)=>s+r+pad,0));
  const width=ratios.reduce((s,r)=>s+(r+pad)*height,0)+gap*(actors.length-1);
  let x=(W-width)/2;
  return ratios.map(r=>{
    const cell=(r+pad)*height;
    const slot={x:x+cell/2,y:860,h:height,left:x,right:x+cell};
    x+=cell+gap;
    return slot;
  });
}
// 每組保留全身，輪替至整首歌曲結束。
function characterEntries(group,cast){
  const sheet=cast[group.sheet]||[];
  return group.indices ? group.indices.map(index=>sheet[index]).filter(Boolean) : sheet;
}
function shotCharacters(t,sh,u){
  const group=CHARACTER_GROUPS[sh.group], local=t-sh.start, actors=group.members;
  g.drawImage(group.backdrop,0,0);
  const pl=pulse(t), floor=g.createLinearGradient(0,600,0,H);
  floor.addColorStop(0,'rgba(255,255,255,0)');floor.addColorStop(1,`rgba(${CHAR_FLOOR},.8)`);
  g.fillStyle=floor;g.fillRect(0,450,W,H-450);
  for(let i=0;i<5;i++){
    const x=W*(i+.5)/5, sway=Math.sin(t*.6+i)*240;
    const light=g.createLinearGradient(x,0,x+sway,880);
    light.addColorStop(0,'rgba(255,255,255,.16)');light.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=light;g.beginPath();g.moveTo(x-6,0);g.lineTo(x+6,0);g.lineTo(x+sway+130,900);g.lineTo(x+sway-130,900);g.closePath();g.fill();
  }
  const sizes={casual:[1920,1080],rooftop:[1536,1024],idol:[1536,1024],stage:[1774,887],anaru:[1920,1080],lucky:[1920,1080],kaguya:[1920,1080],aiura:[1920,1080],growup:[1920,1080],vwest:[1920,1080],forever:[1920,1080],tsuki:[1920,1080],kaze:[1920,1080],fx:[1920,1080]};
  const [sourceW,sourceH]=sizes[group.sheet] || [1920,1080],scale=Math.min((W-160)/sourceW,740/sourceH);
  const originX=(W-sourceW*scale)/2,originY=150;
  if(group.fallbackArt){
    const art=group.fallbackArt, fit=Math.min((W-160)/art.width,740/art.height);
    g.drawImage(art,(W-art.width*fit)/2,originY+(740-art.height*fit)/2,art.width*fit,art.height*fit);
  }
  const focus=Math.floor(Math.max(0,local-2)/2)%actors.length;
  // solo 組的切圖來自各自獨立的立繪，沒有群像座標，改用網格平均排列（人數少時一列排開、每列置中）
  const solo=!!group.solo,n=actors.length,gw=sourceW*scale,gh=sourceH*scale;
  const cols=solo?(n>12?6:n===12?6:n===11?6:n===10?5:Math.min(4,Math.max(1,n))):1,rows=solo?Math.ceil(n/cols):1;
  const cw=solo?gw/cols:0,chh=solo?gh/rows:0;
  const lineup=group.lineup?characterLineup(actors):null;
  actors.forEach((actor,i)=>{
    if(group.fallbackArt) return;
    const slot=group.sheet==='lucky'?[0,1,5,6,2,3,4,7][i]:i;
    const col=solo?slot%cols:i,row=solo?Math.floor(slot/cols):0;
    const inRow=solo?Math.min(cols,n-row*cols):1;
    const h=lineup?lineup[i].h:solo?Math.min(chh*.9,cw*.95*actor.meta.h/actor.meta.w):actor.meta.h*scale;
    const x=lineup?lineup[i].x:solo?originX+(gw-inRow*cw)/2+(col+.5)*cw:originX+(actor.meta.source[0]+actor.meta.w/2)*scale;
    const y=lineup?lineup[i].y:solo?originY+(row+1)*chh-6:originY+(actor.meta.source[1]+actor.meta.h)*scale;
    const entry=easeOut((local-i*.045)/.65);
    const state=danceState(i,t,{e:.23,alt:true});state.actor=actor;
    state.hop=Math.min(state.hop,8);
    g.save();g.globalAlpha=entry;
    if(i===focus){g.globalCompositeOperation='lighter';glow(x,y-h*.5,h*.48,group.colors[0],.18+.12*pl);g.globalCompositeOperation='source-over';}
    drawDancer(i,x+(lineup?0:(1-entry)*(i%2 ? 100 : -100)),y,h*entry,state);
    g.restore();
    g.save();g.textAlign='center';g.font=`600 16px ${FONT.mono}`;g.fillStyle='rgba(255,255,255,.65)';
    g.globalAlpha=entry;g.fillText(pad(i+1),x,y+24);g.restore();
  });
  g.save();g.fillStyle=`rgba(${CHAR_TINT},.5)`;roundRect(42,30,620,96,18);g.fill();
  g.fillStyle='#fff';g.font=`700 34px ${FONT.zh}`;g.fillText(group.title,66,76,570);
  g.font=`500 18px ${FONT.mono}`;g.fillStyle=group.colors[1];g.fillText(`CHARACTER PV  ·  ${pad(sh.group+1)} / ${pad(CHARACTER_GROUPS.length)}`,68,106);
  g.textAlign='right';g.font=`600 24px ${FONT.mono}`;g.fillStyle='#fff';g.fillText(`${group.count} MEMBERS`,W-60,74);g.restore();
  sparkles(t,20,sh.group+20,[40,110,W-80,740]);
  lyricShade(908,.78);
  karaoke(t,{cx:W/2,y:989,size:48,maxW:1700,zhSize:28});
}
const SHOTS = {film: shotFilm, typo: shotTypo, windows: shotWindows, stage: shotStage, bike: shotBike, outro: shotOutro, characters:shotCharacters};

/* ---------------- 覆蓋層：片頭標題、轉場、HUD ---------------- */
// 片頭最上方那行來源標注：來源是 TV 動畫的曲子一律標「TVアニメ「作品名」」再接 OP／ED／角色歌；
// 電影、原創曲等照 kicker 原樣。新增歌曲時只要填 tv，片頭就會自動標上 TVアニメ。
function kickerOf(s){
  if(s.tv){
    const theme = `TVアニメ「${s.tv}」${s.kicker || ''}`;
    return s.originalArtist ? `${theme} · 原唱：${s.originalArtist}` : theme;
  }
  if(s.originalArtist) return `原唱：${s.originalArtist}`;
  return s.kicker || 'EXH KANAGAWA TOURNAMENT 2048 · TOP-4 TEAM COMPILATION ALBUM';
}
// Give the new Extreme Hearts performance sprites a solo close-up before the
// first lyric. The same beat clock and artwork are used for playback and export.
function liveCover(t,alpha){
  const m=MEMBERS[LEAD], img=m.img, cx=606;
  g.save();
  const sky=g.createLinearGradient(150,0,1720,1120);
  sky.addColorStop(0,'#282059');sky.addColorStop(.38,'#663b99');
  sky.addColorStop(.73,'#ef739f');sky.addColorStop(1,'#ffb76d');
  g.globalAlpha=alpha;g.fillStyle=sky;g.fillRect(0,0,W,H);
  const sun=g.createLinearGradient(0,120,0,1000);
  sun.addColorStop(0,'#ffefad');sun.addColorStop(.62,'#ffb171');sun.addColorStop(1,'#ff7799');
  g.fillStyle=sun;g.beginPath();g.arc(1490,604,490,0,Math.PI*2);g.fill();
  g.strokeStyle='#fff4ce85';
  for(const r of [507,519,583,660]){
    g.lineWidth=r===519?4:2;
    g.beginPath();g.arc(1490,604,r,0,Math.PI*2);g.stroke();
  }
  g.fillStyle='#ffe3f138';
  for(let i=0;i<66;i++){
    const h=(45+hash(i)*115)*(1+.35*Math.sin(beatPos(t)*Math.PI+i*.4));
    g.fillRect(i*30,H-h,18,h);
  }
  g.fillStyle='#ffffffb8';
  for(let i=0;i<130;i++){
    const x=hash(i+11)*W,y=hash(8*i+500)*H;
    g.beginPath();g.arc(x,y,hash(i*3.2)*2.4+.6,0,Math.PI*2);g.fill();
  }
  sparkleFade=alpha;sparkles(t,22,31);
  sparkle(166,383,36,'#ffe8a7',1);sparkle(938,223,50,'#ffbddc',.86);
  sparkle(985,281,20,'#ffffff',1);sparkleFade=1;
  // The portrait and the title occupy separate columns, even on a wide pose.
  const w=810,h=img.height*w/img.width;
  g.save();g.globalAlpha=alpha;
  g.shadowColor='#37196355';g.shadowOffsetX=-10;g.shadowBlur=32;
  g.drawImage(img,1092+140*(1-easeOut(t/.75)),36+Math.sin(t*2)*7,w,h);g.restore();
  g.globalAlpha=alpha;g.textAlign='center';
  g.font='700 30px '+FONT.cond;g.letterSpacing='9px';g.fillStyle='#ffe7f6';
  g.fillText('E X T R E M E   H E A R T S',cx,200);g.letterSpacing='0px';
  logo(cx,345,118,.15,t,alpha);
  g.font='160px '+FONT.maru;
  const size=Math.min(193,160*966/g.measureText(song.title).width);
  stickerText(song.title,cx,560,size,POP_T,.6,t,{alpha});
  const label='♪  '+song.ver;
  g.font='800 38px '+FONT.jp;g.letterSpacing='4px';
  const bw=g.measureText(label).width+90;
  g.translate(cx,784);const a=easeBack((t-1.55)/.45);g.scale(a,a);
  roundRect(-bw/2,-45,bw,90,45);g.fillStyle='#fff9f7';g.fill();
  g.fillStyle='#382452';g.textBaseline='middle';g.fillText(label,0,0);
  g.restore();
}

function titleCard(t){
  if(song.compactIntro){
    if(t>4.7) return;
    g.save();
    g.globalAlpha=clamp((4.7-t)/.7);
    g.textAlign='center'; g.font=`600 24px ${FONT.jp}`;
    g.fillStyle='#fff'; g.shadowColor='#132238'; g.shadowBlur=6;
    g.fillText(kickerOf(song)+' · '+song.ver,W/2,104,W-160);
    g.restore();
    return;
  }
  if(!PREVIEW_IDLE && (cueEntrance(0) < 1.2 || t >= cueEntrance(0))) return;
  let end = Math.min(8, cueEntrance(0) - .7);
  // 第一句人聲比鼓點晚。標題若跟著字幕走，節奏段仍會蓋著 Forever。
  if(song.file === 'Forever＆ever') end = Math.min(end, 4.4);
  if(t > end + .7) return;
  const out = clamp((t - end)/.7), a = 1 - out;
  if(['casual','idol'].includes(MEMBERS[LEAD].sheet) && MEMBERS[LEAD].img){
    // Tracks with no instrumental intro need the full lyric frame right away.
    if(PREVIEW_IDLE) return liveCover(t,1);
    if(cues[0].start<2.5 || t>=cues[0].start) return;
    if(a===1 && t<=cues[0].start-.7) return liveCover(t,1);
  }
  g.save();
  g.fillStyle = `rgba(8,6,24,${.45*a})`; g.fillRect(0, 0, W, H);
  g.globalAlpha = a; g.translate(0, -out*60);
  g.textAlign = 'center'; g.font = `600 24px ${FONT.cond}`; g.letterSpacing = '8px'; g.fillStyle = 'rgba(255,255,255,.85)';
  g.globalAlpha = a*clamp((t - .3)/.6); g.fillText(kickerOf(song), W/2, 250, W-140); g.letterSpacing = '0px';
  g.globalAlpha = a;
  sparkleFade = a; sparkles(t, 12, 12, [200, 180, 1520, 700]); sparkleFade = 1;
  if(song.series) stickerText(song.series, W/2, 360, Math.min(72,1680/[...song.series].length), [T.accent, '#ffffff', T.cool, T.accent2], .5, t);
  else logo(W/2, 360, 120, .5, t);
  const size = Math.min(200, 1600/[...song.title].length/.96);
  stickerText(song.title, W/2, 590, size, POP_T, 1.1, t);
  const pa = easeBack((t - 1.9)/.5);
  if(pa > 0){
    g.font = `800 34px ${FONT.jp}`; g.letterSpacing = '6px';
    const label = `♪  ${song.ver}`, w = g.measureText(label).width + 80;
    g.save(); g.translate(W/2, 790); g.scale(pa, pa);
    roundRect(-w/2 + 6, -38, w, 76, 38); g.fillStyle = 'rgba(30,20,60,.35)'; g.fill();
    roundRect(-w/2, -44, w, 76, 38); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 5; g.strokeStyle = T.deep; g.stroke();
    g.fillStyle = T.deep; g.textBaseline = 'middle'; g.fillText(label, 0, -5); g.restore();
    g.letterSpacing = '0px';
  }
  g.restore();
}
function transition(t){
  for(const sh of shots){
    if(!sh.start) continue;
    const d = t - sh.start; if(d < -.22 || d > .22) continue;
    const prev = shots[shots.indexOf(sh) - 1];
    // 密接的兩句直接切換，彩帶和閃白只留在有空拍的地方。
    if(sh.cue && prev?.cue && sh.cue.start - prev.cue.end < .7) return;
    if(prev && prev.type === sh.type && sh.type !== 'stage'){ if(d > 0){ g.fillStyle = `rgba(255,255,255,${.35*(1 - d/.22)})`; g.fillRect(0, 0, W, H); } return; }
    const u = (d + .22)/.44, cols = [LOGO[0][1], LOGO[2][1], LOGO[1][1], LOGO[6][1]];
    g.save();
    cols.forEach((col, i) => {
      const x = lerp(-1100, W + 500, smooth(u - i*.04)) + i*150;
      g.fillStyle = col; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 260, 0); g.lineTo(x - 140, H); g.lineTo(x - 400, H); g.closePath(); g.fill();
    });
    if(d > 0 && sh.type === 'stage'){ g.fillStyle = `rgba(255,255,255,${.5*(1 - d/.22)})`; g.fillRect(0, 0, W, H); }
    g.restore();
    return;
  }
}
function hud(t, sh){
  const dark = sh.type === 'windows';
  const ink = dark ? 'rgba(20,20,60,.75)' : 'rgba(255,255,255,.82)';
  g.save(); g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = 2; g.textBaseline = 'alphabetic';
  for(const [x, y, dx, dy] of [[34, 34, 1, 1], [W - 34, 34, -1, 1], [34, H - 34, 1, -1], [W - 34, H - 34, -1, -1]]){
    g.beginPath(); g.moveTo(x, y + dy*26); g.lineTo(x, y); g.lineTo(x + dx*26, y); g.stroke();
  }
  const sec = sectionAt(t), b = beatPos(t), bar = Math.max(1, Math.floor((b - A.barOff)/4) + 1), total = Math.floor((beatPos(A.dur) - A.barOff)/4) + 1;
  g.font = `600 22px ${FONT.cond}`; g.letterSpacing = '3px';
  const credit = song.originalArtist ? `原唱：${song.originalArtist}` : song.series || 'BEST 4U';
  g.fillText(`${credit}  /  ${song.title}`, 60, 70);
  g.font = `15px ${FONT.mono}`; g.letterSpacing = '1px';
  g.fillText(`SEC.${pad(sec.no)}  ${sec.label}`, 60, 96);
  g.textAlign = 'right';
  const f = Math.floor(t*FPS), tc = `${pad(Math.floor(t/3600))}:${pad(Math.floor(t/60) % 60)}:${pad(Math.floor(t) % 60)}:${pad(f % FPS)}`;
  g.font = `18px ${FONT.mono}`; g.fillText(tc, W - 60, 70);
  g.font = `15px ${FONT.mono}`; g.fillText(`BAR ${pad(bar, 3)} / ${pad(total, 3)}`, W - 60, 96);
  g.textAlign = 'left';
  g.fillText(`♩=${A.bpm.toFixed(1)}`, 60, H - 24);
  [['LO', A.low], ['MI', A.mid], ['AL', A.rms]].forEach(([n, arr], i) => {
    const v = clamp(sample(arr, t)/1.1);
    g.fillText(n, 160 + i*96, H - 24); g.globalAlpha = .3; g.fillRect(186 + i*96, H - 34, 50, 8); g.globalAlpha = 1; g.fillRect(186 + i*96, H - 34, 50*v, 8);
  });
  const beatInBar = ((Math.floor(b - A.barOff) % 4) + 4) % 4;
  for(let i = 0; i < 4; i++){ g.globalAlpha = i === beatInBar ? 1 : .3; g.beginPath(); g.arc(W - 150 + i*26, H - 30, 7, 0, Math.PI*2); g.fill(); }
  g.globalAlpha = 1;
  g.fillStyle = dark ? 'rgba(20,20,60,.2)' : 'rgba(255,255,255,.2)'; g.fillRect(60, 34, W - 120, 3);
  g.fillStyle = T.accent; g.fillRect(60, 34, (W - 120)*clamp(t/A.dur), 3);
  g.letterSpacing = '0px';
  g.restore();
}

function render(t){
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none';
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.letterSpacing = '0px'; g.shadowBlur = 0;
  T0 = t;
  const sh = shotAt(t), u = clamp((t - sh.start)/(sh.end - sh.start));
  const z = 1 + (sh.type === 'stage' ? .016 : .006)*pulse(t)*energy(t);
  g.save(); g.translate(W/2, H/2); g.scale(z, z); g.translate(-W/2, -H/2);
  SHOTS[sh.type](t, sh, u);
  g.restore();
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if(!CHARACTER_PV) titleCard(t);
  transition(t);
  const poster=PREVIEW_IDLE && !CHARACTER_PV;
  if(!poster) g.drawImage(C.vig, 0, 0);
  g.save(); g.globalAlpha = .045; g.translate(-Math.floor(hash(Math.floor(t*FPS))*256), -Math.floor(hash(Math.floor(t*FPS) + .5)*256));
  g.fillStyle = C.noise; g.fillRect(0, 0, W + 256, H + 256); g.restore();
  if(!CHARACTER_PV && !poster) hud(t, sh);
  const fadeIn = Math.min(.8, cueEntrance(0));
  const fadeOut = Math.min(2.5, A.dur - cues.at(-1).end);
  const fade = PREVIEW_IDLE ? 0 : Math.max(fadeIn > 0 ? 1 - clamp(t/fadeIn) : 0,
    fadeOut > 0 ? clamp((t - (A.dur - fadeOut))/fadeOut) : 0);
  if(fade > 0){ g.fillStyle = `rgba(0,0,0,${fade})`; g.fillRect(0, 0, W, H); }
}

/* ---------------- 載入、預覽與逐格輸出 ---------------- */
function updateModeLink(){
  $('#modeLink').href = `pv.html?${pvQuery(songIndex, !CHARACTER_PV)}`;
}
// 自動下一首要跳的那一首：跟「下一首」按鈕用同一份排序。
// 有插播時先播插播的歌，播完再回到插播前的原本下一首。
function nextSongIndex(){
  const planned = globalThis.PlayerUpNext?.upcoming?.();
  if(planned != null && planned !== songIndex && planned < SONGS.length) return planned;
  return playback[(position+1) % playback.length].index;
}
async function init(){
  // 播放模式開關先綁好，不用等音訊解碼完才能按
  loopControl ??= window.PlayerLoop?.bind($('#loopSingle'));
  autoNextControl ??= window.PlayerLoop?.bindNext($('#autoNext'));
  window.SpriteRig?.setCacheLimit?.(Math.max(MEMBERS.length,...(CHARACTER_PV?CHARACTER_GROUPS.map(g=>g.count):[])));
  if(RENDER) document.body.classList.add('render');
  if(!RENDER){
    PVControls.drawProfiles(song);
    PVControls.setPlaying(false);
    $('#ui').classList.remove('idle');
    for(const id of ['#play','#seek','#rewind5','#forward5','#speed']) $(id).disabled = true;
    $('#time').textContent = $('#duration').textContent = '0:00';
    $('#seek').value = 0;
    $('#seek').removeAttribute('aria-valuetext');
    PVControls.trackFill($('#seek'));
  }
  const theaterLink = $('#musicTheater');
  if (theaterLink && [46,50,54,58,62,66,70,74].includes(position+1)) {
    theaterLink.href = 'theater.html?track=' + (position+1);
    theaterLink.title = '觀看《' + song.title + '》劇情版';
  }else if(theaterLink){
    theaterLink.href = 'theater.html#music';
    theaterLink.removeAttribute('title');
  }
  const sel = $('#song');
  const category=$('#category');
  function syncPickerText(){
    $('#categoryText').textContent=category.selectedOptions[0]?.text ?? '';
    $('#songText').textContent=sel.selectedOptions[0]?.text ?? '';
  }
  category.oninput=sel.oninput=syncPickerText;
  const currentGroup=songGroups.find(g=>g.items.some(s=>s.index===songIndex));
  if(!category.options.length) songGroups.forEach(g=>category.add(new Option(SongOrder.categoryLabel(g),g.id)));
  category.value = currentGroup.id;
  const showSongs=(group,selected)=>{
    sel.innerHTML='';
    if(group?.items.length){
      group.items.forEach((s,i)=>sel.add(new Option(SongOrder.numberedOption(group,i),s.index,false,s.index===selected)));
    }else{
      sel.add(new Option('沒有歌曲','',true,true));
    }
    syncPickerText();
  };
  showSongs(currentGroup,songIndex);
  // 換分類時直接選第一首（正在播的那首若屬於這個分類就留著），不要停在「請選擇」；
  // 選到的不是正在播的那首就跟著切過去，免得下拉顯示的歌和畫面上播的不一樣。
  category.onchange=()=>{
    const group=songGroups.find(g=>g.id===category.value);
    if(!group?.items.length) return;
    const keep=group.items.some(s=>s.index===songIndex);
    const target=keep?songIndex:group.items[0].index;
    showSongs(group,target);
    if(target!==songIndex) changeSong(target);
  };
  sel.onchange = () => {if(sel.value!=='')changeSong(+sel.value);};
  const prevItem=playback[(position-1+playback.length)%playback.length],nextItem=playback[(position+1)%playback.length];
  const upNext=globalThis.PlayerUpNext;
  // 下一首按鈕跟著插播佇列走：有插播時按下去先播插播的歌
  function syncNextButton(){
    const planned=upNext?.upcoming?.();
    const target=(planned!=null && planned!==songIndex && planned<SONGS.length ? playback.find(s=>s.index===planned) : null) || nextItem;
    const label=(upNext?.queue?.().length ? '插播，下一首：' : '下一首：')+target.title;
    $('#nextSong').title=label;
    $('#nextSong').setAttribute('aria-label',label);
  }
  $('#prevSong').onclick = () => changeSong(prevItem.index);
  $('#nextSong').onclick = () => changeSong(nextSongIndex());
  $('#prevSong').disabled = $('#nextSong').disabled = SONGS.length<2;
  // 滑鼠移到按鈕上就看得到會切到哪一首
  $('#prevSong').title = `上一首：${prevItem.title}`;
  $('#prevSong').setAttribute('aria-label', $('#prevSong').title);
  syncNextButton();
  if(upNext?.onChange) signal.addEventListener('abort', upNext.onChange(syncNextButton), {once:true});
  const speed = $('#speed');
  const requestedSpeed = params.get('speed');
  if([...speed.options].some(option => option.value === requestedSpeed)) speed.value = requestedSpeed;
  updateModeLink();
  $('#modeLink').textContent=CHARACTER_PV ? '歌詞 PV' : '人物 PV';
  $('#currentMode').textContent=CHARACTER_PV ? '人物 PV' : '歌詞 PV';
  $('#currentMode').href='pv.html?'+pvQuery(songIndex,CHARACTER_PV);
  if(CHARACTER_PV) $('#currentMode').before($('#modeLink'));
  if(!RENDER) PVControls.bindSongCopy(song, currentGroup);
  document.title=song.title+' · '+$('#currentMode').textContent+' · NewEffects';
  cv.setAttribute('aria-label',document.title);
  msg('載入音訊與素材…');
  const images = new Map();
  function loadImg(src){
    if(!images.has(src)){
      images.set(src, new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => {
          const error = new Error('找不到圖片 ' + src);
          if(RENDER) reject(error);
          else { console.warn(error.message); resolve(null); }
        };
        image.src = src;
      }));
    }
    return images.get(src);
  }
  const get = async (folder, name, kind) => {
    const response = await fetch(folder + '/' + encodeURIComponent(name), {signal});
    if(!response.ok) throw new Error('找不到 ' + folder + '/' + name);
    return response[kind]();
  };
  castData ??= fetch('assets/ref/cast/cast.json').then(r => { if(!r.ok) throw new Error('人物切圖清單載入失敗'); return r.json(); }).catch(error=>{
    if(RENDER) throw error;
    console.warn(error.message); return {};
  });
  if(!RENDER) castData.then(cast=>{
    if(signal.aborted) return;
    selectQueueRow ??= PVControls.drawQueue({groups:songGroups,cast,changeSong,
      nextOf: index => { const at = playback.findIndex(s => s.index === index); return playback[(at + 1) % playback.length].index; }});
    selectQueueRow(songIndex);
  });
  const [cover, srt, buf, castJson] = await Promise.all([
    loadImg(ART.src), get('subtitles', song.subs, 'text'), get('audio', song.audio, 'arrayBuffer'), castData
  ]);
  // 逐字填色時間軸（有的歌才有）：由 ASR 對到音訊後產生，見 tools/build-forever-fill.mjs
  signal.throwIfAborted();
  const fillData = song.fill ? await fetch(song.fill, {signal}).then(r => r.ok ? r.json() : null).catch(() => null) : null;
  await Promise.all([jpFont(40), zhFont(40), `300 40px ${FONT.mincho}`, `40px ${FONT.maru}`, `italic 800 40px ${FONT.logo}`, `600 40px ${FONT.cond}`]
    .map(f => document.fonts.load(f, 'あ漢字ABC')));
  if(song.art==='vwest') FACES.push(...(castJson.vwest||[]).map(m=>m.groupFace));
  await Promise.all(MEMBERS.map(async m => {
    m.meta=castJson[m.sheet]?.[m.idx];
    if(m.meta?.file) m.img=await loadImg('assets/ref/cast/'+m.meta.file);
    else if(RENDER) throw new Error(`缺少人物切圖：${m.sheet} / ${m.idx}`);
  }));
  if(CHARACTER_PV) await Promise.all(CHARACTER_GROUPS.map(async group=>{
    const entries=characterEntries(group,castJson);
    if(RENDER && entries.length!==group.count) throw new Error(`${group.title}切圖未齊全`);
    group.members=await Promise.all(entries.map(async meta=>({meta,img:await loadImg('assets/ref/cast/'+meta.file)})));
    if(entries.length!==group.count || group.members.some(actor=>!actor.img)) group.fallbackArt=await loadImg(group.src);
    group.backdrop=mk(W,H);const ctx=group.backdrop.getContext('2d'),gradient=ctx.createLinearGradient(0,0,W,H);
    gradient.addColorStop(0,group.colors[0]);gradient.addColorStop(1,group.colors[1]);ctx.fillStyle=gradient;ctx.fillRect(0,0,W,H);
    ctx.fillStyle=`rgba(${CHAR_TINT},.48)`;ctx.fillRect(0,0,W,H);
  }));
  signal.throwIfAborted();
  msg('分析節拍…');
  A = await analyse(buf);
  signal.throwIfAborted();
  cues = parseSrt(srt);
  {
    let ja = 0, en = 0;
    for(const c of cues){
      if(/[ぁ-ゟ゠-ヿ]/.test(c.jp)) ja++;
      else if(LyricText.mainIsEnOrJa(c.jp)) en++;
    }
    songScript = ja * 2 >= cues.length ? 'ja' : en * 2 >= cues.length ? 'en' : 'cjk';
  }
  if(!cues.length) throw new Error('字幕是空的');
  cues.forEach((c, i) => {
    c.i = i; c.ju = tokenize(c.jp); c.zu = tokenize(c.zh || '');
    c.jW = c.ju.reduce((a, u) => a + u.w, 0) || 1;
    const tj = tapeUnits(c.ju), tz = tapeUnits(c.zu);
    c.jo = TJ.length; TJ.push({sep: i + 1}, ...tj); c.jn = tj.length;
    c.zo = TZ.length; TZ.push({sep: i + 1}, ...tz); c.zn = tz.length;
  });
  // 這首一句可能有兩段（「宝物みたいな時間　未来動かす小さな願い」中間隔了兩秒多），
  // 填色若只照字幕視窗線性跑，間奏時就會把後半句提前點亮；句尾多留的 0.45 秒也會讓最後幾個字慢半拍。
  // 改成用 ASR 對到音訊的逐字時間：每個字記「開始唱」與「唱完」兩個時間，
  // 唱到哪個字就填到哪個字，句中停頓時填色就停在那個字，不會被下一個字提前点亮。
  // 時間軸由 tools/build-forever-fill.mjs 產生（來源 assets/ref/forever/asr-ja.json）。
  const attachFill = (units, times, total) => {
    let k = 0, w = 0;
    const fill = [];
    for(const u of units){
      if(u.sp){ w += u.w; continue; }
      const cs = [...u.t];
      const per = u.w / cs.length;
      for(const ch of cs){
        w += per;
        // 標點、引號、・、…、！？不唱，逐字時間裡也沒有它們：寬度照走，不記時間。
        if(SKIP_FILL.test(ch)) continue;
        if(k >= times.length) return null;     // 字數對不上就放棄這句，寧可退回原本的估算
        const [s, e] = times[k++];
        fill.push({w, s, e});
      }
    }
    if(k !== times.length) return null;
    if(fill.length) fill[fill.length - 1].w = total;   // 讓填色剛好走完，不留最後一截
    return fill;
  };
  if(fillData?.lines){
    fillData.lines.forEach(line => {
      const c = cues[line.i];
      if(!c) return;
      // 寬度沿用 pv.js 的斷詞：漢字與假名逐字，英文單字拆成字母（英文也是逐字母填色）。
      const fill = attachFill(c.ju, line.t, c.jW);
      if(!fill) return;
      c.fill = fill;
      c.sungStart = line.start;
      c.sungEnd = line.end;
      if(line.z){
        c.zW = c.zu.reduce((a, u) => a + u.w, 0);
        const zh = attachFill(c.zu, line.z, c.zW);
        if(zh) c.fillZh = zh;
      }
    });
  }
  sections = buildSections();
  shots = buildShots();
  prepare(cover);
  window.PV.ready=true;
  console.log(`BPM ${A.bpm.toFixed(2)} 拍點 ${A.beat0.toFixed(3)}s 段落`, sections.map(s => `${s.label}@${s.start.toFixed(1)}`).join(' '));
  msg('');
  if(RENDER) return renderAll();
  preview(buf);
}
async function renderAll(){
  const from = +(params.get('from') || 0), to = Math.min(A.dur, +(params.get('to') || A.dur));
  if(!Number.isFinite(from)||!Number.isFinite(to)||from<0||from>=to) throw new Error('輸出時間範圍無效');
  const f0 = Math.round(from*FPS), f1 = Math.round(to*FPS);
  await post('meta', JSON.stringify({title: CHARACTER_PV ? song.title+' · 全曲人物動畫' : song.title, ver: song.ver, audio: song.audio, file: CHARACTER_PV ? `全曲人物動畫（${CHARACTER_GROUPS.length > 1 ? `${CHARACTER_GROUPS.length} 組造型` : CHARACTER_GROUPS[0].title}） - `+song.title : song.file, frames: f1 - f0, from, to, fps: FPS, bpm: A.bpm,
    shots: shots.map(s => `${s.type}${s.variant ? ':' + s.variant : ''}@${s.start.toFixed(2)}`).join(' ')}));
  for(let f = f0; f < f1; f++){
    render(f/FPS);
    const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .92));
    const r = await post('frame', blob);
    if(!r.ok) throw new Error('輸出中斷');
  }
  await post('done', '');
}
function preview(buf){
  // 以前用 Blob 交給 <audio> 邊播邊解 MP3。畫面每格都在畫 1920×1080，Firefox 的解碼會被主執行緒卡住，音樂就一陣有一陣無。
  // 這裡先把整首解成 PCM，交給音訊執行緒的 AudioBuffer 播放，畫面再忙也不會把聲音切掉。
  const ctx = audioContext ??= new (window.AudioContext || window.webkitAudioContext)({latencyHint:'playback'});
  const master = ctx.createGain();
  master.connect(ctx.destination);
  const listeners = {};
  let buffer = null, source = null, offset = 0, startedAt = 0, playing = false, rate = 1, volume = 1, muted = false;
  const decodePromise = ctx.decodeAudioData(buf.slice(0));
  let playToken = 0;
  const fire = type => {
    const fn = audio['on' + type];
    if(typeof fn === 'function') fn.call(audio);
    for(const f of [...(listeners[type] || [])]) f();
  };
  const applyGain = () => { master.gain.value = muted ? 0 : volume; };
  const stopSource = () => {
    const src = source;
    source = null;
    if(!src) return;
    src.onended = null;
    try{ src.stop(); }catch{}
    try{ src.disconnect(); }catch{}
  };
  const position = () => {
    if(!playing || !buffer) return offset;
    return Math.min(buffer.duration, offset + (ctx.currentTime - startedAt) * rate);
  };
  // 播放中拖到最尾端時不會再有音源送出 ended，和自然播完走同一條路。
  const finish = () => {
    offset = buffer.duration;
    playing = false;
    audio.paused = true;
    source = null;
    if(loopControl?.single && buffer.duration >= .03 && startSource(0)){ fire('play'); return; }
    if(autoNextControl?.auto){ changeSong(nextSongIndex(), true); return; }
    fire('pause');
  };
  const startSource = pos => {
    stopSource();
    const end = buffer.duration;
    offset = Math.min(Math.max(pos, 0), end);
    if(end - offset < 0.03){
      finish();
      return false;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    src.connect(master);
    const when = ctx.currentTime;
    src.onended = () => {
      if(src === source) finish();
    };
    source = src;
    startedAt = when;
    try{ src.start(when, offset); }
    catch(e){
      source = null;
      playing = false;
      audio.paused = true;
      return false;
    }
    playing = true;
    audio.paused = false;
    return true;
  };
  const audio = {
    paused: true,
    readyState: 0,
    onplay: null,
    onpause: null,
    addEventListener(type, fn, opts){
      const list = listeners[type] || (listeners[type] = []);
      const wrap = () => {
        if(opts && opts.once){
          const i = list.indexOf(wrap);
          if(i >= 0) list.splice(i, 1);
        }
        fn();
      };
      list.push(wrap);
    },
    play(){
      const token = ++playToken;
      return decodePromise.then(async ab => {
        if(token !== playToken) return;
        buffer = buffer || ab;
        let state;
        try{
          state = await Promise.race([
            ctx.resume().then(() => ctx.state),
            new Promise(resolve => setTimeout(() => resolve('timeout'), 400))
          ]);
        }catch(e){ state = e && e.name; }
        if(token !== playToken) return;
        if(state !== 'running') throw new DOMException('瀏覽器已暫停自動播放，請按「▶ 播放」開始。', 'NotAllowedError');
        if(playing) return;
        if(offset >= buffer.duration - .05) offset = 0;
        if(startSource(offset)) fire('play');
      });
    },
    pause(){
      playToken++;
      if(!playing){ audio.paused = true; return; }
      offset = position();
      stopSource();
      playing = false;
      audio.paused = true;
      fire('pause');
    }
  };
  Object.defineProperties(audio, {
    currentTime: {
      get: position,
      set(t){
        const next = Math.min(Math.max(Number(t) || 0, 0), buffer ? buffer.duration : A.dur);
        if(playing && buffer) startSource(next);
        else offset = next;
      }
    },
    playbackRate: {
      get(){ return rate; },
      set(v){
        const pos = position();
        rate = Number(v) || 1;
        if(playing && buffer) startSource(pos);
      }
    },
    defaultPlaybackRate: {
      get(){ return rate; },
      set(v){ rate = Number(v) || 1; }
    },
    volume: {
      get(){ return volume; },
      set(v){ volume = Math.min(1, Math.max(0, Number(v) || 0)); applyGain(); }
    },
    muted: {
      get(){ return muted; },
      set(v){ muted = !!v; applyGain(); }
    }
  });
  PlayerVolume.bind(audio, signal);
  signal.addEventListener('abort', () => {
    audio.pause();
    master.disconnect();
  }, {once:true});
  decodePromise.then(ab => {
    if(signal.aborted) return;
    buffer = ab;
    audio.readyState = 4;
    fire('loadedmetadata');
  }).catch(e => {
    if(signal.aborted) return;
    wantsPlayback = false;
    msg('音訊解碼失敗：' + e.message);
  });
  const speed = $('#speed');
  const applySpeed = () => {
    const rate = Number(speed.value);
    audio.defaultPlaybackRate = rate;
    audio.playbackRate = rate;
    updateModeLink();
  };
  speed.addEventListener('change', applySpeed, {signal});
  applySpeed();
  speed.disabled = false;
  const play = $('#play'), seek = $('#seek'), time = $('#time');
  let seekDragging = false, writingSeek = false;
  const releaseSeek = () => { seekDragging = false; };
  seek.disabled = false;
  seek.addEventListener('pointerdown', () => { seekDragging = true; }, {signal});
  for(const event of ['pointerup','pointercancel','blur']) addEventListener(event,releaseSeek,{signal});
  seek.addEventListener('blur',releaseSeek,{signal});
  const skip = delta => {
    window.PV.hold=false;
    audio.currentTime=clamp(audio.currentTime+delta,0,A.dur);
  };
  $('#rewind5').disabled = $('#forward5').disabled = false;
  $('#rewind5').onclick = () => skip(-5);
  $('#forward5').onclick = () => skip(5);
  const fmt = s => `${Math.floor(s/60)}:${pad(Math.floor(s % 60))}`;
  const startPlayback = () => {
    wantsPlayback = true;
    audio.play().catch(e=>{
      if(signal.aborted) return;
      wantsPlayback = false;
      msg(e.name==='NotAllowedError' ? '瀏覽器已暫停自動播放，請按「▶ 播放」開始。' : '播放失敗：'+e.message);
    });
  };
  play.disabled = false;
  PVControls.setPlaying(false);
  const duration = SongOrder.formatDuration(A.dur);
  $('#duration').textContent = duration;
  play.onclick = () => {
    window.PV.hold=false;
    if(audio.currentTime>=A.dur) audio.currentTime=0;
    audio.paused ? startPlayback() : audio.pause();
  };
  audio.onplay = () => { msg(''); PVControls.setPlaying(true); };
  audio.onpause = () => { wantsPlayback = false; PVControls.setPlaying(false); };
  seek.oninput = () => { if(writingSeek) return; window.PV.hold=false; audio.currentTime = seek.value/1000*A.dur; };
  const groupIndex=CHARACTER_PV ? CHARACTER_GROUPS.findIndex(g=>g.sheet===params.get('cast')) : -1;
  const groupStart=groupIndex>=0 ? groupIndex*characterShotLength()+1.4 : 0;
  const start = clamp(+(params.get('t') ?? groupStart),0,A.dur);
  // Set the initial offset once. Decoding can finish after the user has sought.
  audio.currentTime=start;
  audio.addEventListener('loadedmetadata',()=>{
    if(wantsPlayback) startPlayback();
  },{once:true});
  addEventListener('keydown', e => { if(e.code === 'Space' && e.target === document.body){ e.preventDefault(); play.click(); } }, {signal});
  let idle = 0; addEventListener('pointermove', () => { idle = performance.now(); $('#ui').classList.remove('idle'); }, {signal});
  // 畫面出錯時不要讓迴圈整個停掉、只留下一張靜止的背景；把原因顯示在畫面上，才看得出是哪一首、哪裡壞。
  let renderError = '';
  let lastRendered = -1;
  const loop = () => {
    if(signal.aborted) return;
    const t = Math.min(audio.currentTime,A.dur);
    // 分析長度與音源可能差幾毫秒。畫面先到尾端時取消音源回呼，避免換兩次。
    if(audio.currentTime>=A.dur && !audio.paused){
      stopSource();
      finish();
      if(signal.aborted || navigating) return;
    }
    if(!window.PV.hold && (lastRendered!==t || !audio.paused)){
      lastRendered=t;
      // 停在 0 秒時角色還在入場動畫裡（透明），片頭也還沒淡入；預覽先畫 2.2 秒那格當海報。
      PREVIEW_IDLE = audio.paused && t < .05;
      try{ render(PREVIEW_IDLE ? Math.min(2.2, A.dur - 1/FPS) : Math.min(t, A.dur - 1/FPS)); }
      catch(e){
        if(renderError !== e.message){ renderError = e.message; msg('畫面錯誤：' + e.message); console.error(e); }
      }
    }
    if(!seekDragging){ writingSeek = true; seek.value = Math.round(t/A.dur*1000); writingSeek = false; }
    const elapsed=t>=A.dur ? duration : fmt(t);
    if(time.textContent!==elapsed || !seek.hasAttribute('aria-valuetext')){
      time.textContent=elapsed;
      seek.setAttribute('aria-valuetext',elapsed+' / '+duration);
    }
    PVControls.trackFill(seek);
    $('#ui').classList.toggle('idle', !audio.paused && !$('#ui').contains(document.activeElement) && performance.now() - idle > 2500);
    requestAnimationFrame(loop);
  };
  loop();
}
window.PV = {ready:false,hold: false, render: t => {if(!A || !shots.length) throw new Error('PV 尚未載入'); window.PV.hold = true; render(t); }, get shots(){ return shots; }, get analysis(){ return A; }, get sections(){ return sections; },get groups(){return CHARACTER_GROUPS.map(({sheet,count,members})=>({sheet,count,loaded:members?.filter(actor=>actor.img).length||0}));}};
function onLoadError(e){
  if(signal.aborted) return;
  wantsPlayback = false;
  console.error(e);
  msg('錯誤：' + e.message);
  if(RENDER) post('error', String(e.stack || e));
}
init().catch(onLoadError);
}

startTrack(songIndex, params);
})();
