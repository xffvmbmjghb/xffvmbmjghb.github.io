import {esc} from './phone-ui.js'
import {icon} from './icons.js'

// 脆: a text-first feed of fictional MRT riders. Ambient posts are written for
// this station. Riders who photograph the player hand their still to the phone
// through window.bl12Social (src/social/feed.ts); the post follows 10–40 s later,
// as if they typed it. Counts are functions of time, so nothing runs per frame.
// Posts live for this tab. Session storage is optional and never needed to start.

const $=id=>document.getElementById(id)
const clockNow=()=>window.bl12Clock?.now()??Date.now()
const rand=(a,b)=>a+Math.random()*(b-a)
const pick=list=>list[Math.floor(Math.random()*list.length)]
const shuffle=list=>{for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list}

export const cuiSymbol=['脆','cui','#ffdb7d','#ee861b','<path fill="#fff" d="M24 11h16a13 13 0 0 1 13 13v8a13 13 0 0 1-13 13H29l-10.5 8.5 1.6-9.4A13 13 0 0 1 11 32v-8a13 13 0 0 1 13-13Z"/><text x="32" y="36.6" text-anchor="middle" font-size="22" font-weight="800" fill="#9c4c07">脆</text><circle cx="50.5" cy="52" r="2.3" fill="#fff9"/><circle cx="45" cy="56.4" r="1.5" fill="#fff9"/>']

// [name, handle, avatar, hue]. The first 24 are the station's riders by crowd
// model, so a rider keeps one account. Handles carry no @.
const people=[
 ['阿哲通勤中','zhe.commute','哲',204],['小米粒','rice.grain','米',38],['無糖綠','no.sugar.green','綠',140],
 ['Ivy 在板橋','ivy.banqiao','I',328],['下一站是週末','next.stop.weekend','週',262],['早八人','early.eight','早',18],
 ['台北濕冷觀察員','taipei.damp','濕',190],['Kevin 的日常','kevin.daily_','K',222],['芋圓少冰','taro.ball.less.ice','芋',282],
 ['吐司邊收集者','crust.collector','吐',30],['捷運上的貓','cat.on.mrt','貓',12],['一顆茶葉蛋','one.tea.egg','蛋',44],
 ['阿嬤的孫子','grandma.grandson','嬤',350],['藍線居民','blue.line.local','藍',214],['Mia 要早睡','mia.sleep.early','M',300],
 ['加班到天亮','overtime.dawn','夜',236],['小林不想上班','lin.no.work','林',160],['慢慢走的人','walk.slowly','慢',96],
 ['豆漿要溫的','warm.soymilk','豆',48],['YC','yc.notes','Y',184],['轉乘達人','transfer.pro','轉',200],
 ['今天也穿太少','too.few.layers','冷',176],['傘又忘了帶','forgot.umbrella.again','傘',250],['Jenny 學英文','jenny.learns','J',318],
 ['雞排配珍奶','chicken.and.boba','雞',24],['月台邊的花','platform.flower','花',336],['Ray 拍照中','ray.shoots','R',208],
 ['西門町走跳','ximen.walker','西',4],['永春的小陳','yongchun.chen','陳',120],['南港上班族','nangang.office','南',226],
 ['頂埔來的','dingpu.kid','埔',150],['海山早餐控','haishan.breakfast','海',36],['工程師阿凱','kai.debugs','凱',244],
 ['研究生的眼袋','grad.eyebags','研',270],['肉鬆蛋餅','floss.egg.roll','鬆',40],['Sandy 不吃香菜','sandy.no.cilantro','S',110]
]
const rider=model=>((model%24)+24)%24

// [text, tags, likes, ...replies]. Tags: m morning, d day, e evening, n late,
// x after closing; r on a train, p on the platform.
const pool=[
 ['板南線今天是怎樣，台北車站一上來就被擠成薄片','mr',412,'早上的板南線就是這樣，習慣就好','薄片笑死','建議提早十分鐘出門（雖然我也做不到）'],
 ['為什麼每次門要關的時候都有人衝進來，然後背包被夾住','r',236,'我就是那個人，對不起','下一班兩分鐘後就來了啊'],
 ['旁邊的人擦了 AROZMA 的護手霜，整節車廂都是花香，好想問是哪一款','r',1288,'應該是夜花森林，我也有一條','被香到的感覺好幸福','直接問啦，大家都很樂意分享','是月台燈箱上那款嗎'],
 ['博愛座上的學生，旁邊站著拄拐杖的阿伯，你真的沒看到嗎','r',2210,'也許他身體不舒服，不要每次都先罵','我上次讓位，阿伯還說謝謝少年仔','博愛座的戰爭永遠不會結束'],
 ['說一聲「借過」很難嗎？用推的是怎樣','',864,'真的，借過兩個字不會少一塊肉','人太多的時候說了也沒人聽到啦'],
 ['每天在台北車站轉車，我已經可以閉著眼睛走到板南線了','p',147,'地下街迷路的我表示羨慕','我在台北車站還是會走錯出口'],
 ['濕冷到骨頭裡，外面在飄毛毛雨，只有車廂裡人一多才暖起來','',533,'這大概是擠捷運唯一的好處','台北的冬天就是這樣，不下雨就不是台北'],
 ['下雨天的車廂地板永遠是濕的，拜託大家把傘綁好','r',198,'傘套是你的好朋友','我的白鞋已經陣亡'],
 ['早餐店阿姨今天叫我帥哥，一整天心情都好','m',671,'阿姨叫每個人都帥哥美女啦','讓你開心就好，阿姨是天使'],
 ['站在門邊的可以往裡面走一下嗎，中間明明還很空','r',955,'門邊的人：我下一站就要下車','每次都是門口塞爆，中間空蕩蕩'],
 ['月台上排隊的線畫得那麼清楚，還是有人站在正中間擋路','p',302,'先下後上，拜託'],
 ['戴耳機聽歌聽到跟著哼出來，旁邊的人看了我一眼，好想原地消失','',1530,'我也幹過，社死','說不定他覺得你唱得不錯'],
 ['對面的小朋友一直盯著我，我對他笑一下，他就把臉埋進媽媽懷裡','r',742,'小朋友的反應都好真實','被小孩嫌棄的感覺 XD'],
 ['今天的板南線好安靜，大家都在滑手機，只剩列車的聲音','r',122],
 ['上班族的早晨：咖啡、悠遊卡，還有永遠擠不完的台北車站','m',389,'少了一個：遲到的焦慮'],
 ['車子誤點兩分鐘，月台上的人就開始焦慮，台北人真的很急','p',476,'那兩分鐘就是打卡的兩分鐘啊','我就是很急的那個'],
 ['在捷運上看到有人在背單字，好認真，突然覺得自己好廢','',318,'我在捷運上都在睡覺','多益快到了嗎'],
 ['末班車前的台北車站，每個人都走得好快','n',207],
 ['坐過站了，現在在往回搭的路上，人生','',689,'睡著了吧','我上次直接坐到底站'],
 ['為什麼總有人在車廂裡講電話講超大聲，我不想知道你晚餐要吃什麼','r',1820,'而且通常還開擴音','全車廂都知道他明天要去看牙醫了'],
 ['剛剛有個阿嬤說「少年仔，坐啦」，硬把我按在座位上，我才 25 歲','r',3104,'阿嬤的愛不能拒絕','你是不是看起來很累','好溫暖的故事'],
 ['通勤一小時剛好看完一集劇，這就是我的追劇時間','',156],
 ['台北車站的地下街是不是會自己變形，每次走都覺得不一樣','p',920,'什麼 Y 區、Z 區，我到現在還搞不清楚','跟著人潮走就對了'],
 ['在月台等車的時候看著對面月台的人，有種在看平行世界的感覺','p',264],
 ['悠遊卡餘額不足卡在閘門，後面排了一整排人，好想哭','pm',588,'設自動加值，救了我好幾次','後面的人應該也都經歷過'],
 ['月台的廣告換了，AROZMA 那個夜花森林的燈箱好好看','p',173,'我也覺得！拍照很好看'],
 ['每次在捷運上都好想睡，車子晃一晃就睡著，這是什麼魔法','r',811,'捷運搖籃曲','我有一次睡到流口水'],
 ['有人在車廂裡剪指甲，我真的不懂','r',1377,'這個真的很誇張','我也看過，聲音超清楚'],
 ['下班的板南線，每個人臉上都寫著好累','e',452,'辛苦了大家'],
 ['週五晚上的捷運，空氣裡都是快樂的味道','e',633,'因為明天不用上班'],
 ['捷運上最尷尬的是跟同事在同一節車廂，到底要不要打招呼','',1194,'假裝沒看到，大家都輕鬆','然後在同一站下車，更尷尬'],
 ['旁邊的人看影片沒戴耳機，聲音好大','r',368,'現在連短影音都開聲音了'],
 ['拉環好高，我每天都在練習踮腳','r',507,'抓扶桿比較實在','155 公分的痛'],
 ['台北車站人那麼多，可是大家都好安靜，這就是台北吧','p',291],
 ['好想吃早餐店的蘿蔔糕，可是要先撐到出站','m',244,'出站再吃，忍住','加蛋加醬油膏'],
 ['提醒一下：捷運付費區不能吃東西、喝飲料，口香糖也不行，被抓到罰很重','',1045,'水也不行嗎','對，連水都不行','好啦知道了'],
 ['看到一位姐姐在讀紙本小說，車子在晃她還是看得好專心','r',187],
 ['列車進站的風好大，我的瀏海','p',426,'早上抓好的頭髮一秒破功'],
 ['門口的大叔一直不往裡面走，後面的人都上不了車','r',299],
 ['捷運的椅子冬天坐下去好冰，屁股瞬間清醒','r',378,'不鏽鋼椅的威力'],
 ['在台北住了五年，還是記不住每條線的顏色','',230,'板南線是藍色的啦','藍、紅、綠、棕、橘，夠用了'],
 ['外國旅客問我怎麼去西門，我用破英文加比手畫腳，成功了','p',902,'國民外交成功','西門就在下一站耶'],
 ['有人在車上畫眼線，車子在晃耶，好穩','r',1101,'這是神技','我在家裡都畫不好'],
 ['今天終於搶到位子，感覺可以多活一天','mr',613],
 ['凌晨的台北車站好空，跟白天像兩個世界','x',338],
 ['末班車走了，月台的燈還亮著，好像整個車站都在等明天','x',1263,'好有畫面','這句好美'],
 ['加班到這個時間，捷運已經收班了，只能叫車','x',415,'辛苦了','明天記得吃早餐'],
 ['首班車六點，再撐一下','x',96],
 ['早上第一班車人好少，可以挑位子坐的感覺好奢侈','m',281],
 ['月台上有一對情侶在告別，車門關上的那一刻好像電影','pe',744],
 ['背大背包的人，可以把背包背到前面嗎，真的會打到人','r',1490,'後背包前背是基本禮貌','我每次都被打到頭'],
 ['車上有個小朋友在數站名，數得好認真，全車廂都在聽','r',519],
 ['今天看到有人穿得跟我一模一樣，我們都假裝沒看到','',1672,'撞衫最尷尬','你們應該合照'],
 ['手機只剩 5% 電，在捷運上焦慮到不行','',205],
 ['博愛座上睡著的上班族，應該是真的很累，大家就不要拍他了吧','r',2387,'同意，大家都辛苦','博愛座也不是只能給特定的人坐'],
 ['車窗玻璃反射的自己好憔悴，原來我每天都長這樣去上班','r',934,'捷運玻璃是照妖鏡','燈光的問題啦'],
 ['站務員好有耐心，一個阿伯一直問同一個問題，他都笑著回答','p',687],
 ['在捷運上被陌生人提醒「你的鞋帶掉了」，台北還是很多好人','',455],
 ['下車的人還沒下完就往裡面擠，到底在急什麼','r',803,'先下後上很難嗎'],
 ['台北車站到底有幾個出口，我只知道我都會走錯的那一個','p',1129,'M 出口跟 Z 出口根本是兩個世界','問站務員最快'],
 ['捷運上睡著靠到陌生人的肩膀，醒來對方還對我笑，好溫柔','r',2049,'你遇到天使了','換成我會嚇死'],
 ['有沒有人跟我一樣，每天都在同一節車廂、同一個門上車','',571,'第 3 車第 2 個門，固定班底','這樣下車剛好對到電扶梯'],
 ['今天的晚霞應該很美，可惜我在地下三樓','e',388],
 ['早餐吃什麼這件事我每天都要想一次，然後每天都買一樣的','m',762,'蛋餅加大冰奶，永遠的答案'],
 ['車子一晃沒抓好，整個人撞到旁邊的人，一直說對不起','r',196],
 ['看到有人在車上偷吃早餐，大家就假裝沒看到好嗎，早上都很趕','r',618,'不行，規定就是規定','你是不是在說你自己'],
 ['今天捷運上好多人戴口罩，是不是又開始流感了','',342,'冬天了，大家保重'],
 ['往南港展覽館的車今天好擠，差點下不了車','er',287]
]

// Posts about the player: the meal (1–6 as in the station's bag), the place and the cause.
const meals=['火腿蛋吐司','原味蛋餅','豬肉蛋堡','蘿蔔糕','薯餅','大冰奶']
const spot=at=>at.aboard?'往'+at.dest+'的板南線上':'台北車站的月台上'
const room=at=>at.aboard?'節車廂':'個月台'
const captions={
 1:[at=>'對面的人直接拆開一份火腿蛋吐司開吃，美乃滋的味道整個飄過來，我早餐都還沒吃欸',
   ()=>'現在可以在捷運上吃火腿蛋吐司了嗎？是我錯過什麼新規定',
   at=>spot(at)+'有人在啃吐司，吃得好認真，連吐司邊都沒放過'],
 2:[at=>'有人在捷運上吃蛋餅，醬油膏的味道整'+room(at)+'都聞得到，大家都餓了',
   at=>spot(at)+'有人默默打開一盒蛋餅…各位說，這算不算犯規',
   ()=>'蛋餅在捷運上吃也太勇了吧，醬油膏滴下來怎麼辦'],
 3:[()=>'旁邊的人在吃豬肉蛋堡，肉排的香味我真的會謝',
   ()=>'在捷運上吃漢堡的人，你知道你被拍了嗎（我就是拍的那個）',
   at=>(at.aboard?'第 '+at.car+' 車，':'月台上，')+'豬肉蛋堡一口接一口，好像完全沒在怕的'],
 4:[at=>'捷運上有人在吃早餐，整'+room(at)+'都是蘿蔔糕的味道…',
   at=>'蘿蔔糕配醬油膏的味道正在'+(at.aboard?'第 '+at.car+' 車':'月台')+'擴散中，誰來救救我的肚子',
   ()=>'第一次看到有人在捷運上吃煎蘿蔔糕，還吃得那麼香'],
 5:[()=>'有人在捷運上吃薯餅，炸物的味道真的藏不住',
   at=>spot(at)+'突然一股薯餅味，找了一下，原來是這位',
   ()=>'薯餅好香喔，可是這裡是捷運欸'],
 6:[at=>'有人在捷運上插吸管喝奶茶，吸到底那個聲音整'+room(at)+'都聽得到',
   ()=>'捷運上喝大冰奶…我知道很渴，但罰款是 1,500 起跳喔',
   at=>spot(at)+'有人邊滑手機邊喝大冰奶，好自在'],
 0:[()=>'捷運上有人在吃早餐，香到我都餓了',
   at=>spot(at)+'有人在吃東西，大家都在偷看，只有他自己不知道'],
 extinguisher:[()=>'台北車站有人在噴滅火器？？',
   at=>spot(at)+'突然一陣白煙，我還以為失火了，結果是有人拿滅火器在噴',
   ()=>'剛剛在捷運看到有人亂噴滅火器，站務員應該快到了吧',
   at=>'整'+room(at)+'白茫茫一片，是誰把滅火器拿來玩',
   ()=>'滅火器不是這樣用的啦'],
 // (2026-12-18) The fire alarm, 博愛座, bumping into people, and the cockroach (src/social/feed.ts causes).
 fireAlarm:[()=>'台北車站剛剛警鈴大響，原來是有人去按火警警報器…',
   ()=>'警鈴響了快一分鐘，廣播說是誤報，所以到底是誰按的',
   ()=>'火警警報器不是拿來按好玩的啦，整個月台都在看',
   at=>'整'+room(at)+'都是警鈴聲，還以為真的失火了',
   ()=>'親眼看到有人按火警警報器，這樣會被罰錢吧？',
   ()=>'拍到按警報器的人了，站務員還在廣播說是誤報'],
 prioritySeat:[()=>'年輕人坐博愛座滑手機…',
   at=>(at.aboard?'第 '+at.car+' 車':'這班車')+'的博愛座，旁邊阿伯站好久了欸',
   ()=>'博愛座上的這位，你真的沒看到旁邊的長輩嗎',
   ()=>'我知道博愛座不是不能坐，但旁邊有長輩站著耶',
   at=>spot(at)+'有人一坐上博愛座就開始滑手機，頭都沒抬過',
   ()=>'拍給大家評評理，博愛座這樣坐可以嗎'],
 bump:[()=>'台北車站有人一直撞人…',
   at=>spot(at)+'有個人走路不看路，連撞了好幾個人，一句對不起都沒有',
   ()=>'剛剛在月台被撞，回頭一看他又去撞下一個',
   ()=>'走路可以看一下前面嗎，撞到人很痛欸',
   at=>'這位在'+(at.aboard?'車廂':'月台')+'裡橫衝直撞的，到底在趕什麼啦',
   ()=>'拍到一直撞人的那位了，大家出門小心'],
 cockroach:[at=>(at.aboard?'捷運車廂裡':'台北車站月台上')+'有蟑螂！！！跑超快',
   ()=>'剛剛一隻大蟑螂在月台上散步，旁邊的人尖叫到我耳朵痛',
   ()=>'台北車站的蟑螂也在通勤嗎',
   ()=>'拍到了，你們看得到牠嗎？就在地板上那隻'],
 // (2026-12-18) Breakfast thrown at a rider (src/player/litter.ts).
 thrown:[at=>(at.aboard?'捷運上':'月台上')+'有人把早餐丟到別人身上…',
   ()=>'早餐是拿來吃的，不是拿來丟人的好嗎',
   at=>'整'+room(at)+'都是奶茶味，有人把大冰奶甩出去了',
   ()=>'剛剛被丟中的那位整個傻眼，丟的人還一臉沒事',
   ()=>'拍到亂丟早餐的人了，地上還一堆垃圾',
   ()=>'吃不下可以帶回家啊，丟人是怎樣']
}
const shotOf={eating:'在捷運上吃早餐的人',extinguisher:'噴滅火器的人',fireAlarm:'按火警警報器的人',prioritySeat:'坐在博愛座上的人',bump:'在車站撞到人的人',cockroach:'地上的蟑螂',thrown:'拿早餐丟人的人'}
const comments={
 eating:['捷運不是不能吃東西嗎','罰款 1,500 起跳，勇者','這是哪一站？我也在板南線上','早上趕時間真的會這樣啦，不要那麼兇',
   '看起來好好吃，是哪一家早餐店','偷拍別人放網路也不太好吧…','直接跟站務員說比較快','笑死，他是不是發現你在拍了',
   '肚子餓了，下車就去買','這種味道在車廂裡真的很難忽略','我昨天好像也遇到一樣的人','至少他沒有掉屑屑',
   '吃完記得把垃圾帶走啊','重點是他吃得好香','臉要不要打個碼…','這張拍得好像電影劇照',
   '原來不是只有我聞到','早餐店的香味真的有魔力','我也想吃，可是我已經在上班路上了','看完我也想去買一份',
   '上次還看到有人在車上吃鹽酥雞，這個還好','能不能不要一大早就這樣誘惑我','吃東西的表情好認真','站務員看到應該會過來關心一下',
   '旁邊的人表情好微妙','你們都不會餓喔，我已經在想午餐了'],
 1:['火腿蛋吐司是靈魂早餐，懂','美乃滋多一點的那種嗎','吐司要烤到邊邊焦焦的才香'],
 2:['蛋餅要加辣才對','原味蛋餅？至少加個玉米吧','蛋餅皮要煎到酥酥的才對味'],
 3:['豬肉蛋堡配大冰奶，完美組合','肉排的味道真的很難不注意','豬肉蛋堡一定要加起司'],
 4:['是蘿蔔糕的話我可以原諒','蘿蔔糕要煎到外面脆脆的才好吃','蘿蔔糕加蛋才是王道'],
 5:['剛炸好的薯餅真的香','早餐店薯餅是一種信仰','薯餅沾番茄醬，懂的都懂'],
 6:['提醒一下，喝水也不行喔','大冰奶是台灣人的燃料','早餐店奶茶就是有種特別的味道'],
 extinguisher:['人沒事吧？','這不是開玩笑的耶，會被罰很重','我在隔壁車廂好像有聞到怪味','誰來解釋一下發生什麼事',
   '已經有人通報了嗎','這要賠多少錢啊','台北車站今天也好熱鬧','拍到臉了，等著被找到吧','乾粉很難清耶，站務員辛苦了','是在拍影片嗎？'],
 fireAlarm:['所以是誤報嗎','亂按警報器會被罰吧','我在出口那邊也聽到了','站務員的廣播好冷靜','嚇死，我以為要疏散了',
   '有沒有影片','警鈴聲到現在還在耳朵裡','不要再按了啦','我剛好在電扶梯上，大家都在東張西望'],
 prioritySeat:['博愛座的戰爭又開始了','也許他不舒服啊，不要每次都先拍','旁邊的長輩好可憐','讓個座很難嗎','偷拍放網路也不太好吧…',
   '我每次都站著，博愛座留給需要的人','說不定他有看不出來的病','這種文每週都要來一次','起來讓個座就好了嘛'],
 bump:['在台北車站走路真的要很小心','他是不是在看手機','被撞到超痛的','跟他說一聲啊','可能真的在趕車吧',
   '我剛剛好像也被他撞到','走路滑手機的都這樣','笑死，橫衝直撞','至少說一聲對不起吧'],
 cockroach:['救命我最怕蟑螂','是會飛的那種嗎','台北的蟑螂真的很大隻','我再也不坐在地上了','看到照片就起雞皮疙瘩',
   '捷運公司要不要處理一下','牠也要轉乘嗎','照片裡根本看不到啦'],
 thrown:['被丟的人好可憐','地上那些誰要清啊','清潔人員看到會哭','浪費食物欸','奶茶噴到衣服很難洗耶',
   '這樣可以報警了吧','他是不是心情不好','真的什麼人都有','蛋餅何罪之有']
}

const ago=ms=>{
 const s=Math.max(0,ms)/1000
 return s<60?'剛剛':s<3600?Math.floor(s/60)+' 分鐘':s<86400?Math.floor(s/3600)+' 小時':Math.floor(s/86400)+' 天'
}
const count=n=>n<1000?String(n):n<10000?n.toLocaleString('en-US'):(n/10000).toFixed(1).replace(/\.0$/,'')+' 萬'
const bubble='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 4c4.7 0 8 3 8 7s-3.3 7-8 7c-1 0-2-.1-2.9-.4L5 19.5l1.1-3.6C4.8 14.6 4 12.9 4 11c0-4 3.3-7 8-7Z"/></svg>'
const lens='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/></svg>'
const period=closed=>{
 if(closed)return 'x'
 const h=new Date(clockNow()+28800000).getUTCHours()
 return h>=5&&h<10?'m':h>=10&&h<17?'d':h>=17&&h<22?'e':'n'
}
// A post with a time tag appears in that part of the day; late posts also after closing.
function fits(tags,now,closed){
 const times=tags.replace(/[rp]/g,'')
 if(closed&&tags.includes('r'))return false
 return !times||times.includes(now)||now==='x'&&times.includes('n')
}
function read(){
 try{return JSON.parse(window.sessionStorage.getItem('cui.v1'))}catch{return null}
}

export class Cui {
 constructor(phone){
   this.phone=phone
   this.posts=[];this.used=new Set();this.said=new Map();this.serial=0
   this.view='feed';this.tab=0;this.thread=0;this.fresh=0;this.timer=0;this.top=0;this.last=-1
   if(!this.restore())this.seed()
   phone.app.addEventListener('click',e=>{
     if(phone.page!=='cui')return
     const el=e.target.closest('[data-cui]')
     if(el)this.act(el.dataset.cui,el)
   })
   window.addEventListener('bl12social',()=>this.drain())
   this.drain()
   setTimeout(()=>this.trickle(),rand(12000,30000))
   this.badge()
 }
 // A few hours of posts before the player arrives.
 seed(){
   const t=Date.now(),closed=!!this.phone.t.parked,now=period(closed)
   const fresh=shuffle(pool.map((_,i)=>i).filter(i=>fits(pool[i][1],now,closed)))
   const rest=shuffle(pool.map((_,i)=>i).filter(i=>!fresh.includes(i)&&fits(pool[i][1].replace(/[mden]/g,''),now,closed)))
   const chosen=fresh.slice(0,9).concat(rest).slice(0,13)
   const ages=chosen.map(()=>rand(2,420)*60000).sort((a,b)=>a-b)
   chosen.forEach((i,k)=>this.posts.push(this.make(i,t-ages[k],1,people.length*Math.random()|0)))
 }
 make(i,at,share,who,near=''){
   this.used.add(i)
   const [text,,likes,...lines]=pool[i]
   const tau=share<1?rand(3,11)*60000:rand(25,90)*60000
   const replies=lines.map(line=>({who:this.other(who),text:line,at:at+(share<1?rand(.6,9):rand(1,120))*60000,likes:Math.floor(rand(0,likes*.08))}))
   return {id:++this.serial,who,text,at,goal:Math.max(1,Math.round(likes*share)),tau,
     replies:replies.sort((a,b)=>a.at-b.at),extra:Math.floor(rand(0,lines.length*2.5*share)),near,place:'',photo:'',about:false,seen:true,liked:false}
 }
 other(who){
   let n
   do n=Math.floor(Math.random()*people.length);while(n===who)
   return n
 }
 // New ambient posts while the game runs: a rider near the player who is on
 // their phone writes it when one is there.
 trickle(){
   const next=()=>setTimeout(()=>this.trickle(),rand(28000,75000))
   if(document.hidden)return next()
   const p=this.phone,closed=!!p.t.parked,now=period(closed)
   let where={aboard:false},riders=[]
   try{where=window.bl12Social?.place()??where;riders=window.bl12Social?.nearby()??[]}catch{}
   const open=pool.map((_,i)=>i).filter(i=>!this.used.has(i)&&fits(pool[i][1],now,closed))
   if(!open.length)return
   let who=Math.floor(rand(24,people.length)),near='',choice=open
   const writer=riders.find(r=>rider(r.model)!==this.last)
   if(writer&&Math.random()<.8){
     who=rider(writer.model)
     near=where.aboard?(writer.sameCar?'就在你附近 · 同一節車廂':'就在你附近 · 同一班車'):'就在你附近 · 同一個月台'
     const here=open.filter(i=>pool[i][1].includes(where.aboard?'r':'p'))
     if(here.length)choice=here
   }
   this.last=who
   this.add(this.make(pick(choice),Date.now(),rand(.05,.22),who,near))
   next()
 }
 drain(){
   const queue=window.bl12Social?.queue
   if(!queue?.length)return
   // Typed 10–40 s after the first shutter.
   for(const shot of queue.splice(0))setTimeout(()=>this.publish(shot),Math.max(1500,rand(10000,40000)-(Date.now()-(shot.taken||Date.now()))))
 }
 publish(shot){
   const t=Date.now(),{cause,food,place}=shot
   // Anything but eating has its own bank; the louder ones draw more likes. The cockroach is about the station, not you.
   const event=cause!=='eating'&&cause in captions,fire=event&&cause!=='cockroach',about=cause!=='cockroach'
   const who=rider(shot.model)
   // A text post (the view was blocked) never talks about the picture.
   const fits=line=>shot.src||!/[拍照圖碼]/.test(line)
   const written=captions[event?cause:food in captions?food:0],usable=written.filter(c=>fits(c(place)))
   const caption=this.least(usable.length?usable:written)[0],text=caption(place)
   const lines=this.least((event?comments[cause]:[...(comments[food]??[]),...comments.eating]).filter(fits)).slice(0,fire?7:Math.floor(rand(4,7)))
   for(const line of [caption,...lines])this.said.set(line,(this.said.get(line)??0)+1)
   let at=t+rand(14000,32000)
   const replies=lines.map(text=>{const r={who:this.other(who),text,at,likes:Math.floor(rand(0,fire?90:24))};at+=rand(12000,65000);return r})
   const post={id:++this.serial,who,text,at:t,goal:Math.round(fire?rand(900,6000):rand(60,700)),tau:rand(90,300)*1000,
     replies,extra:Math.floor(fire?rand(8,40):rand(0,6)),near:'',place:place.text,cause,food,
     photo:shot.src,about,seen:!about,liked:false}
   if(shot.blob)this.keep(post,shot.blob)
   this.add(post)
   this.badge()
   const name=people[who][0]
   if(about&&!(this.phone.open&&this.phone.page==='cui'))this.phone.a.notice('脆　'+name+(post.photo?' 發了你的照片':' 發文提到你'),3200)
 }
 // Shuffled, least-used first: the session's posts and replies don't repeat until the lines run out.
 least(list){return shuffle(list.slice()).sort((a,b)=>(this.said.get(a)??0)-(this.said.get(b)??0))}
 add(post){
   this.posts.unshift(post)
   if(this.posts.length>80)this.posts.length=80
   if(this.phone.page==='cui'&&this.view==='feed'&&(this.tab===0||post.about)){this.fresh++;this.pill()}
   this.save()
 }
 likes(p,t){return Math.floor(p.goal*(1-Math.exp(-Math.max(0,t-p.at)/p.tau)))+(p.liked?1:0)}
 shown(p,t){return p.replies.filter(r=>r.at<=t)}
 replies(p,t){return this.shown(p,t).length+Math.floor(p.extra*(1-Math.exp(-Math.max(0,t-p.at)/p.tau)))}
 badge(){
   const n=this.posts.filter(p=>p.about&&!p.seen).length,label=n>9?'9+':String(n)
   const button=$('phone'),app=this.phone.home.querySelector('[data-do="cui"]')
   if(button){if(n)button.dataset.cui=label;else delete button.dataset.cui}
   if(app){
     if(n)app.dataset.badge=label;else delete app.dataset.badge
     app.setAttribute('aria-label',n?'脆，'+n+' 則提到你的新貼文':'脆')
   }
 }
 face(who){const [name,,mark,hue]=people[who];return '<i class="cuiFace" style="--h:'+hue+'" aria-hidden="true">'+esc(mark)+'</i>'}
 card(p,t,full=false){
   const [name,handle]=people[p.who]
   const head='<span class="cuiHead"><b>'+esc(name)+'</b><span>'+handle+'</span><time data-at="'+p.at+'">'+ago(t-p.at)+'</time></span>'+
     (p.about?'<span class="cuiYou">'+(p.photo?lens+'照片裡好像是你':bubble+'好像在說你')+'</span>':'')+
     (p.near||p.place?'<span class="cuiNear">'+esc(p.near||p.place)+'</span>':'')+
     '<span class="cuiText">'+esc(p.text)+'</span>'+
     (p.photo?'<img class="cuiShot" src="'+esc(p.photo)+'" width="360" height="480" alt="乘客拍下的照片：'+(shotOf[p.cause]??shotOf.eating)+'">':'')
   const like='<button class="cuiLike" data-cui="like-'+p.id+'" aria-pressed="'+p.liked+'" aria-label="喜歡">'+icon('heart',20,p.liked)+'<span data-likes="'+p.id+'">'+count(this.likes(p,t))+'</span></button>'
   return '<article class="cuiPost'+(p.about?' about':'')+'">'+this.face(p.who)+'<div class="cuiBody">'+
     // Likes only, no comments (David 2026-12-18): a post doesn't open into a reply thread.
     '<div class="cuiOpen">'+head+'</div>'+
     '<footer>'+like+'</footer></div></article>'
 }
 reply(r,t){
   const [name]=people[r.who]
   return '<div class="cuiReply">'+this.face(r.who)+'<div><span class="cuiHead"><b>'+esc(name)+'</b><time data-at="'+r.at+'">'+ago(t-r.at)+'</time></span><p>'+esc(r.text)+'</p><small>'+icon('heart',14)+count(r.likes)+'</small></div></div>'
 }
 show(){
   this.view='feed';this.render()
   clearInterval(this.timer)
   this.timer=setInterval(()=>this.tick(),2000)
 }
 back(){
   if(this.view!=='thread')return false
   this.view='feed';this.render(this.top)
   return true
 }
 render(scroll=0){
   const t=Date.now(),app=this.phone.app
   this.fresh=0
   let body
   if(this.view==='thread'){
     const p=this.posts.find(p=>p.id===this.thread)
     if(!p){this.view='feed';return this.render()}
     const shown=this.shown(p,t)
     body='<nav><button class="round" data-cui="back" aria-label="返回脆">'+icon('back',23)+'</button><b>貼文</b><i></i></nav>'+
       '<section class="scroll cuiFeed thread">'+this.card(p,t,true)+'</section>'
     this.revealed=shown.length
   }else{
     const list=this.tab?this.posts.filter(p=>p.about):this.posts
     const mine=this.posts.filter(p=>p.about).length
     body='<nav><button class="round" data-do="" aria-label="返回主畫面">'+icon('back',23)+'</button><b class="cuiMark">脆</b><i></i></nav>'+
       '<div class="cuiTabs" role="tablist">'+['為你推薦','提到你'].map((s,i)=>'<button role="tab" data-cui="tab-'+i+'" aria-selected="'+(this.tab===i)+'">'+s+(i&&mine?' <small>'+mine+'</small>':'')+'</button>').join('')+'</div>'+
       '<section class="scroll cuiFeed">'+(list.length?list.map(p=>this.card(p,t)).join(''):'<p class="cuiEmpty">還沒有人發文提到你。</p>')+'</section>'+
       '<button class="cuiFresh" data-cui="fresh" hidden></button>'
     for(const p of list)p.seen=true
     this.badge();this.save()
   }
   app.innerHTML='<div class="stack ios paper cui">'+body+'</div>'
   const list=app.querySelector('.cuiFeed')
   if(list)list.scrollTop=scroll
 }
 pill(){
   const el=this.phone.app.querySelector('.cuiFresh')
   if(!el||!this.fresh)return
   el.textContent=this.posts.slice(0,this.fresh).some(p=>p.about)?'有人發了你的照片':this.fresh+' 則新貼文'
   el.hidden=false
 }
 // Counts, times and new replies, every two seconds while 脆 is on screen.
 tick(){
   const p=this.phone
   if(p.page!=='cui'){clearInterval(this.timer);this.timer=0;return}
   if(!p.open||document.hidden)return
   const t=Date.now(),app=p.app,byId=new Map(this.posts.map(p=>[p.id,p]))
   for(const el of app.querySelectorAll('[data-likes]')){const post=byId.get(+el.dataset.likes);if(post)el.textContent=count(this.likes(post,t))}
   for(const el of app.querySelectorAll('[data-replies]')){const post=byId.get(+el.dataset.replies);if(post)el.textContent=count(this.replies(post,t))}
   for(const el of app.querySelectorAll('time[data-at]'))el.textContent=ago(t-el.dataset.at)
   if(this.view==='thread'){
     const post=byId.get(this.thread),box=app.querySelector('.cuiReplies')
     const shown=post?this.shown(post,t):[]
     if(box&&shown.length>this.revealed){
       if(!this.revealed)box.innerHTML=''
       box.insertAdjacentHTML('beforeend',shown.slice(this.revealed).map(r=>this.reply(r,t)).join(''))
       this.revealed=shown.length
     }
   }
 }
 act(key,el){
   const [verb,arg]=key.split('-'),id=+arg
   this.phone.a.sound.play('ui')
   if(verb==='tab'){this.tab=id;return this.render()}
   if(verb==='fresh')return this.render()
   if(verb==='back')return this.back()
   if(verb==='open'){
     this.top=this.phone.app.querySelector('.cuiFeed')?.scrollTop||0
     this.view='thread';this.thread=id
     return this.render()
   }
   if(verb==='like'){
     const post=this.posts.find(p=>p.id===id)
     if(!post)return
     post.liked=!post.liked
     el.setAttribute('aria-pressed',post.liked)
     el.querySelector('svg').outerHTML=icon('heart',20,post.liked)
     el.querySelector('[data-likes]').textContent=count(this.likes(post,Date.now()))
     this.save()
   }
 }
 // Optional: the feed survives a reload in the same tab when storage works.
 keep(post,blob){
   try{
     const reader=new FileReader()
     reader.onload=()=>{post.data=reader.result;this.save()}
     reader.readAsDataURL(blob)
   }catch{}
 }
 save(){
   clearTimeout(this.saving)
   this.saving=setTimeout(()=>{
     try{
       let photos=0
       const posts=this.posts.slice(0,40).map(p=>({...p,photo:p.data&&photos++<10?p.data:'',data:undefined}))
       window.sessionStorage.setItem('cui.v1',JSON.stringify({posts,used:[...this.used],serial:this.serial}))
     }catch{}
   },400)
 }
 restore(){
   const saved=read()
   if(!Array.isArray(saved?.posts)||!saved.posts.length)return false
   try{
     this.posts=saved.posts.filter(p=>typeof p?.text==='string'&&people[p.who]&&Array.isArray(p.replies)).map(p=>({...p,data:p.photo||undefined}))
     this.used=new Set(saved.used.filter(Number.isInteger))
     this.serial=Math.max(0,...this.posts.map(p=>p.id))
     return this.posts.length>0
   }catch{this.posts=[];this.used=new Set();return false}
 }
}
