"use strict";
/* ═══════════════════════════════════════════════════════════════════
   《穿書人生》— 規則型互動敘事引擎（無外部 AI）
   玩家自由輸入行動與台詞；引擎解析意圖關鍵字與金額，
   以 NPC 狀態、關係、文件、道具、談判與事件系統回應。
   永遠不替玩家說話：玩家台詞逐字呈現，旁白只描述結果。
   ═══════════════════════════════════════════════════════════════════ */

const PERIODS = ["清晨", "上午", "正午", "下午", "黃昏", "夜晚", "深夜"];

/* ───────────────────────── 時代設定 ───────────────────────── */
const ERAS = {
  ancient: {
    id: "ancient", icon: "🏮", name: "古風宮廷",
    desc: "侯府深院、朝堂暗流。卷軸、令牌、玉佩，一紙婚約定生死。",
    currency: "兩銀子", moneyDefault: 5000, orgDefault: "蘇家商行",
    backgrounds: ["被退婚的侯府嫡女", "剛繼承家業的少東家", "隱姓埋名的前朝皇子", "醫術高超的江湖郎中", "被賣進侯府的丫鬟，實則身懷絕技"],
    workVerb: "打理商行生意", restVerb: "回房歇息",
    opening: "檀香混著藥香鑽進鼻尖。你睜開眼，頭頂是雕花拔步床的帳幔，窗外傳來更夫的梆子聲——你穿進了這本古風小說，成了書中人。原主的記憶如潮水湧來：這府裡的人，各懷心思；而你的命運，從這一刻起，由你自己改寫。",
    locations: [
      { id: "room", name: "你的閨房／書房", icon: "🛏️", desc: "妝台上放著銅鏡與幾封未拆的信，書架後似乎藏著什麼。", keywords: ["房間", "閨房", "書房", "臥房", "回房"] },
      { id: "hall", name: "侯府正廳", icon: "🏛️", desc: "正廳莊嚴肅穆，太師椅上的人目光如炬，是談大事的地方。", keywords: ["正廳", "大廳", "侯府"] },
      { id: "market", name: "京城市集", icon: "🏮", desc: "人聲鼎沸，綢緞莊、藥鋪、酒樓林立，消息與商機都在這裡流動。", keywords: ["市集", "街上", "京城", "商鋪", "市場"] },
      { id: "garden", name: "後花園", icon: "🌸", desc: "假山流水，海棠正開。適合私下說話，也適合偶遇。", keywords: ["花園", "後花園", "園子"] },
      { id: "temple", name: "城外古寺", icon: "🛕", desc: "鐘聲悠遠，香火鼎盛。求籤、避禍、見不得光的交易都在此地。", keywords: ["古寺", "寺廟", "城外", "寺"] },
    ],
    npcs: [
      { id: "shen", name: "沈掌櫃", role: "京城最大綢緞莊東家", location: "market", personality: "精明", trust: 40, avatar: "沈",
        greet: ["喲，貴客臨門。沈某這綢緞莊，什麼料子都有，就看您出什麼價。", "您來得正好，江南新到一批雲錦，京城獨一份。"],
        secret: "沈掌櫃私下欠著賭坊一大筆銀子，急需周轉——這是壓價的好籌碼。" },
      { id: "lin", name: "林姑娘", role: "太傅之女，你的青梅", location: "garden", personality: "溫婉", trust: 65, avatar: "林",
        greet: ["你來了。海棠開得正好，我正想著要不要差人去請你。", "瞧你氣色好了些，我也就放心了。"],
        secret: "林姑娘悄悄告訴你：太傅府收到一封彈劾侯府的奏摺，風聲很緊。" },
      { id: "hou", name: "老侯爺", role: "侯府之主，威嚴深沉", location: "hall", personality: "威嚴", trust: 45, avatar: "侯",
        greet: ["坐吧。府裡的事，你也該學著擔起來了。", "有話直說，老夫不喜歡繞彎子。"],
        secret: "老侯爺書房暗格裡藏著先帝密詔，知道的人不超過三個。" },
      { id: "guard", name: "趙侍衛", role: "侯府侍衛統領", location: "hall", personality: "忠直", trust: 55, avatar: "趙",
        greet: ["屬下在。有什麼吩咐，儘管說。", "這幾日府外有生面孔徘徊，屬下已加派人手。"],
        secret: "趙侍衛說，昨夜有人翻牆進了西院，腳印往庫房方向去。" },
      { id: "doctor", name: "白大夫", role: "妙手回春的郎中", location: "temple", personality: "淡泊", trust: 50, avatar: "白",
        greet: ["施主面色尚可。來求籤，還是來求藥？", "寺裡清靜，正適合養心。"],
        secret: "白大夫透露，城中正在悄悄收購藥材，怕是要有疫病或戰事。" },
    ],
    startItems: ["jade", "scroll"],
    items: {
      jade: { name: "母親留下的玉佩", icon: "🟢", desc: "溫潤通透，刻著一個「蘇」字。亮出它，能證明身份。", effect: "rep", value: 6, useText: "你亮出玉佩，在場的人神色一凜——這是蘇家嫡系的信物，沒人敢再輕慢你。" },
      scroll: { name: "無名卷軸", icon: "📜", desc: "原主藏在枕下的卷軸，記載著一套吐納心法。", effect: "health", value: 15, useText: "你展開卷軸，依心法調息。氣息漸穩，連日來的疲憊與病氣散去大半。" },
      token: { name: "侯府令牌", icon: "🪙", desc: "持此令牌，可自由出入侯府各院，調動家丁。", effect: "rep", value: 8, useText: "你出示令牌，守衛立刻躬身讓路，家丁們齊聲應諾。" },
      herb: { name: "上等靈芝", icon: "🍄", desc: "白大夫珍藏的藥材，療傷補氣皆宜，也能賣個好價。", effect: "health", value: 25, useText: "你煎服靈芝，藥力化開，四肢百骸暖洋洋的，精神大振。" },
      silver: { name: "銀票一疊", icon: "🧾", desc: "京城錢莊的銀票，見票即兌。", effect: "money", value: 1000, useText: "你到錢莊兌了銀票，銀子落袋，心裡踏實了許多。" },
      letter_item: { name: "密信", icon: "✉️", desc: "火漆封口，字跡潦草，似乎寫得很急。", effect: "secret", value: 0, useText: "你拆開密信，越看心跳越快——信裡的內容，足以改變眼下的局勢。" },
      wine: { name: "女兒紅一罈", icon: "🍶", desc: "埋了十八年的好酒，送人談事的利器。", effect: "gift", value: 12, useText: "你斟了一杯女兒紅，酒香四溢，氣氛頓時鬆快下來。" },
    },
    docs: [
      { type: "合約", title: "綢緞供貨契約", from: "沈掌櫃", npc: "shen", deal: "income", base: 3000,
        body: "茲因京城綢緞行情看漲，沈記綢緞莊願與{org}訂立供貨契約：由{org}每月供應上等絲綢五十匹，沈記按約付款，逾期雙倍賠償。雙方各執一份，立此為據。",
        terms: ["每月供應絲綢五十匹", "貨到三日內結清款項", "逾期賠償雙倍違約金", "契約為期一年"] },
      { type: "婚書", title: "退婚文書", from: "老侯爺", npc: "hou", deal: "none", base: 0,
        body: "奉天承運，兩家婚約本為秦晉之好，奈何緣分淺薄。今由侯府出面，退還庚帖，互不相欠。{player}若在此文書上落印，從此婚嫁自由，與對方再無瓜葛。",
        terms: ["退還庚帖與聘禮", "從此婚嫁互不干涉", "不得對外宣揚有損名聲之言"] },
      { type: "書信", title: "林姑娘的信", from: "林姑娘", npc: "lin", deal: "none", base: 0,
        body: "展信安。近日府中風聲鶴唳，家父夜夜難眠。我寫這封信，只想提醒你：三日後的賞花宴，怕是有人要當眾給你難堪。你若信我，便提前做些準備。——林字",
        terms: ["賞花宴在三日後", "有人預謀當眾發難", "提前準備，勿落人口實"] },
      { type: "地契", title: "城南鋪子地契", from: "沈掌櫃", npc: "shen", deal: "expense", base: 4500,
        body: "城南十字街口鋪面一間，前店後院，客流如織。原主急需周轉，願低價轉讓予{player}。簽字畫押後，地契即歸買方所有，官府備案，童叟無欺。",
        terms: ["鋪面連同後院一併轉讓", "簽約即付清全款", "原租戶租約至年底"] },
    ],
    events: [
      { title: "市集傳聞", text: "市集上都在傳：江南絲價又漲了三成，手裡有貨的人笑得合不攏嘴。", effect: "market_up" },
      { title: "夜半異響", text: "深夜，屋頂傳來極輕的腳步聲，轉瞬即逝。有人在盯著這座府邸。", effect: "tension" },
      { title: "貴人相助", text: "一位素不相識的老者攔住你，說你面相貴不可言，硬塞給你一包東西便揚長而去。", effect: "gift_item" },
      { title: "朝堂風聲", text: "茶樓裡的說書人壓低聲音：朝中兩派鬥得正凶，站錯隊的人，怕是要倒霉。", effect: "rep_risk" },
    ],
  },

  modern: {
    id: "modern", icon: "🌆", name: "現代都市",
    desc: "高樓、手機、鑰匙與合同。重生回十年前，這一世換你贏。",
    currency: "元", moneyDefault: 50000, orgDefault: "星月工作室",
    backgrounds: ["重生回十年前的大學生", "被裁員後決定創業的工程師", "剛繼承一間小公司的年輕老闆", "隱藏身份的豪門千金", "手握未來記憶的普通上班族"],
    workVerb: "處理工作室的業務", restVerb: "回家休息",
    opening: "手機鬧鈴響起，你猛地坐起。牆上的日曆停在十年前——你真的回來了。那些錯過的機會、辜負的人、沒說出口的話，這一世，你全都要改寫。窗外城市剛醒，屬於你的時代，才正要開始。",
    locations: [
      { id: "home", name: "你的出租屋／公寓", icon: "🏠", desc: "不大但溫馨，桌上堆著計劃書和沒喝完的咖啡。", keywords: ["家", "公寓", "出租屋", "房間", "回家"] },
      { id: "office", name: "公司辦公室", icon: "🏢", desc: "落地窗外是整座城市。會議室裡，合作方已經在等你。", keywords: ["公司", "辦公室", "工作室"] },
      { id: "cafe", name: "街角咖啡館", icon: "☕", desc: "適合談事情的地方，靠窗的位置總是有人在談夢想。", keywords: ["咖啡館", "咖啡店", "咖啡"] },
      { id: "mall", name: "市中心商場", icon: "🛍️", desc: "人潮與商機的中心，新品牌都在這裡搶位置。", keywords: ["商場", "市中心", "購物"] },
      { id: "campus", name: "大學校園", icon: "🎓", desc: "梧桐道、圖書館，還有那個你曾經錯過的人。", keywords: ["校園", "大學", "學校", "圖書館"] },
    ],
    npcs: [
      { id: "investor", name: "陳總", role: "天使投資人，眼光毒辣", location: "office", personality: "精明", trust: 40, avatar: "陳",
        greet: ["你的計劃書我看了。有點意思，說說你打算怎麼賺錢。", "我時間不多，給你十分鐘說服我。"],
        secret: "陳總最近投資失利，急需一個能快速回本的項目證明自己。" },
      { id: "partner", name: "阿凱", role: "你的合夥人兼死黨", location: "office", personality: "熱血", trust: 70, avatar: "凱",
        greet: ["你可算來了！剛才那通電話，差點把我嚇死。", "咱們這攤子，你說怎麼幹，我就怎麼幹。"],
        secret: "阿凱悄悄把自己的積蓄都投進了公司，嘴上從來不說。" },
      { id: "crush", name: "小芸", role: "你前世錯過的那個人", location: "campus", personality: "溫婉", trust: 55, avatar: "芸",
        greet: ["好久不見……你最近好像變了個人似的。", "你怎麼來學校了？找我有事嗎？"],
        secret: "小芸其實一直留著你高中時送她的那支鋼筆。" },
      { id: "rival", name: "趙經理", role: "競爭對手公司的經理", location: "mall", personality: "陰險", trust: 25, avatar: "趙",
        greet: ["喲，這不是大名鼎鼎的創業新星嗎？市場可不好混啊。", "聽說你們資金鏈快斷了？需要幫忙，開口啊。"],
        secret: "趙經理正在挖你的核心員工，開價是雙倍薪水。" },
      { id: "landlord", name: "王阿姨", role: "房東，刀子嘴豆腐心", location: "home", personality: "熱心", trust: 60, avatar: "王",
        greet: ["哎喲，又熬夜了吧？年輕人要注意身體。", "房租不急，你先把事業做起來。"],
        secret: "王阿姨名下其實有十幾套房，是隱形富婆。" },
    ],
    startItems: ["phone", "key"],
    items: {
      phone: { name: "手機", icon: "📱", desc: "存著所有聯絡人與未來十年的記憶備忘錄。", effect: "contact", value: 6, useText: "你翻開手機備忘錄，未來十年的風口與機會，一條條列在眼前。" },
      key: { name: "公寓鑰匙", icon: "🔑", desc: "出租屋的鑰匙，也是你重生人生的起點。", effect: "energy", value: 15, useText: "你回到公寓，鎖上門，難得地放鬆下來，補了個好覺。" },
      contract_file: { name: "合作意向書", icon: "📄", desc: "一家大公司拋來的橄欖枝，條款需要細看。", effect: "secret", value: 0, useText: "你逐條讀完意向書，發現了一個對你極為有利的隱藏條款。" },
      coffee_card: { name: "咖啡館儲值卡", icon: "☕", desc: "請人喝咖啡談事情，氣氛先贏一半。", effect: "gift", value: 10, useText: "你請對方喝了杯手沖，話題一下子熱絡起來。" },
      lottery: { name: "一張彩票", icon: "🎟️", desc: "憑著前世記憶買的號碼……應該沒記錯吧？", effect: "money", value: 8000, useText: "開獎了！你盯著號碼看了三遍——真的中了！" },
      usb: { name: "加密隨身碟", icon: "💾", desc: "裡面存著關鍵資料，密碼只有你知道。", effect: "rep", value: 8, useText: "你打開隨身碟，關鍵證據一應俱全，談判桌上你佔盡上風。" },
    },
    docs: [
      { type: "合約", title: "天使投資協議", from: "陳總", npc: "investor", deal: "income", base: 200000,
        body: "甲方（陳總）願向{org}注入天使投資，換取相應股權。乙方（{player}）承諾資金專款專用，並按季度披露財務狀況。雙方本著互利共贏原則，簽署本協議。",
        terms: ["投資款簽約後三日內到帳", "投資人占股比例依金額議定", "創始人保留經營決策權", "季度財務披露"] },
      { type: "合約", title: "商場店面租賃合同", from: "趙經理", npc: "rival", deal: "expense", base: 60000,
        body: "市中心商場黃金鋪位，租期三年。甲方（商場方）要求乙方（{player}）一次性付清首年租金及保證金。位置雖好，條款卻不算厚道，簽之前最好再談談。",
        terms: ["首年租金一次付清", "保證金兩個月租金", "租期三年，第三年租金上浮一成"] },
      { type: "書信", title: "小芸的訊息", from: "小芸", npc: "crush", deal: "none", base: 0,
        body: "「最近你好像很忙，但整個人都在發光。週末校慶，你會回來嗎？有些話，我想當面跟你說。」——訊息停在這裡，輸入框的光標一閃一閃。",
        terms: ["週末校慶邀約", "她有話想當面說"] },
      { type: "文件", title: "競業調查報告", from: "阿凱", npc: "partner", deal: "none", base: 0,
        body: "阿凱連夜整理的報告：競爭對手正在大肆挖人，並準備在下月推出與我們高度相似的產品。報告最後寫著：「先下手為強，咱們得提前發布。」",
        terms: ["對手下月推出相似產品", "核心員工被挖角中", "建議提前發布搶佔市場"] },
    ],
    events: [
      { title: "熱搜風向", text: "社交平台上，一個新話題正在爆火——正是你提前佈局的領域。", effect: "market_up" },
      { title: "挖角危機", text: "阿凱臉色凝重地告訴你：團隊裡有人收到了對手公司的邀約信。", effect: "tension" },
      { title: "意外之喜", text: "一位老客戶主動找上門，說用了你的產品後想長期合作，還帶了伴手禮。", effect: "gift_item" },
      { title: "輿論風波", text: "網上出現一篇質疑你公司的文章，轉發量正在攀升。", effect: "rep_risk" },
    ],
  },

  business: {
    id: "business", icon: "💼", name: "商戰豪門",
    desc: "董事會、併購案、對賭協議。簽字之前，先想清楚代價。",
    currency: "萬元", moneyDefault: 800, orgDefault: "星月集團",
    backgrounds: ["剛接手家族集團的繼承人", "白手起家的商界新貴", "被逐出董事會後捲土重來的創始人", "隱藏實力的豪門贅婿／千金", "華爾街歸來的併購專家"],
    workVerb: "主持集團業務", restVerb: "回別墅休息",
    opening: "董事會的大門在你身後合上。長桌兩側，股東們的目光像刀子一樣落在你身上——這本商戰小說裡，你是剛被推上風口浪尖的繼承人。公司的股價、家族的顏面、對手的陰謀，全壓在你一個人肩上。而你，偏偏不打算認輸。",
    locations: [
      { id: "board", name: "集團董事會會議室", icon: "🏢", desc: "長桌、投影、股東們審視的目光。重大決策都在這裡誕生。", keywords: ["董事會", "會議室", "公司", "集團"] },
      { id: "office2", name: "你的總裁辦公室", icon: "🖥️", desc: "頂層落地窗俯瞰全城，桌上堆著待簽的文件。", keywords: ["辦公室", "總裁室"] },
      { id: "club", name: "私人會所", icon: "🥂", desc: "真正的交易往往不在會議室，而在這裡的酒杯之間。", keywords: ["會所", "酒會", "宴會"] },
      { id: "villa", name: "家族別墅", icon: "🏡", desc: "表面是家，實則是另一個戰場。家宴上的每句話都有深意。", keywords: ["別墅", "家裡", "回家", "老宅"] },
      { id: "bank", name: "銀行貴賓廳", icon: "🏦", desc: "貸款、授信、併購融資——錢從這裡來，也從這裡被卡住。", keywords: ["銀行", "融資"] },
    ],
    npcs: [
      { id: "uncle", name: "二叔", role: "集團副董事長，野心勃勃", location: "board", personality: "陰險", trust: 30, avatar: "叔",
        greet: ["年輕人，董事會不是兒戲。你那套方案，股東們可不買帳。", "侄兒啊，二叔也是為集團好，你別多心。"],
        secret: "二叔私下與對手集團接觸，準備在股東大會上發難。" },
      { id: "secretary", name: "林秘書", role: "你的首席秘書，忠誠幹練", location: "office2", personality: "忠直", trust: 75, avatar: "林",
        greet: ["總裁，今天的行程和待簽文件都整理好了。", "您放心，董事會那邊的動向，我一直盯著。"],
        secret: "林秘書查到財務部有一筆去向不明的款項，經手人是二叔的心腹。" },
      { id: "banker", name: "周行長", role: "銀行行長，掌握融資命脈", location: "bank", personality: "精明", trust: 45, avatar: "周",
        greet: ["貴集團的授信額度，我們需要重新評估。", "貸款的事，好說——就看貴集團拿什麼做擔保。"],
        secret: "周行長的兒子在海外闖了禍，急需一筆錢擺平，誰幫他，誰就是恩人。" },
      { id: "rivalceo", name: "顧總", role: "對手集團總裁，棋逢敵手", location: "club", personality: "強勢", trust: 35, avatar: "顧",
        greet: ["久仰。聽說貴集團最近不太平？需要幫忙，顧某義不容辭——當然，有條件。", "商場如戰場，你我之間，遲早有一戰。"],
        secret: "顧總的集團現金流緊張，他比表面看起來更需要這次合作。" },
      { id: "grandma", name: "老夫人", role: "家族定海神針", location: "villa", personality: "威嚴", trust: 60, avatar: "祖",
        greet: ["孩子，坐。集團的事我都聽說了，你打算怎麼辦？", "這個家，遲早是你的。別讓我失望。"],
        secret: "老夫人手裡握著集團 15% 的股份，遺囑還沒定。" },
    ],
    startItems: ["seal", "report"],
    items: {
      seal: { name: "集團公章", icon: "🔴", desc: "蓋下去就是法律效力。權力的象徵，也是責任。", effect: "rep", value: 8, useText: "你取出公章，穩穩蓋下。文件即刻生效，在場的人都屏住了呼吸。" },
      report: { name: "財務審計報告", icon: "📊", desc: "林秘書整理的報告，數字裡藏著貓膩。", effect: "secret", value: 0, useText: "你翻完審計報告，冷笑一聲——那筆不明款項的去向，終於對上了。" },
      shares: { name: "股份轉讓書", icon: "📈", desc: "小股東願意出售的股份，拿下它，話語權大增。", effect: "rep", value: 12, useText: "你完成股份收購，董事會裡的天平，悄悄向你傾斜。" },
      wine2: { name: "珍藏紅酒", icon: "🍷", desc: "會所談事的敲門磚，年份極好。", effect: "gift", value: 10, useText: "你開了那瓶珍藏紅酒，酒香裡，僵局開始鬆動。" },
      cash: { name: "海外帳戶憑證", icon: "💳", desc: "原主留下的後手，關鍵時刻能救命。", effect: "money", value: 200, useText: "你啟動海外帳戶，資金及時到帳，現金流危機暫時解除。" },
      evidence: { name: "錄音筆", icon: "🎙️", desc: "錄下了不該被聽見的對話。", effect: "secret", value: 0, useText: "你按下播放鍵，對話清晰可聞——這是足以翻盤的證據。" },
    },
    docs: [
      { type: "合約", title: "併購意向書", from: "顧總", npc: "rivalceo", deal: "expense", base: 500,
        body: "顧氏集團願出售旗下物流子公司予{org}，作價依談判議定。該子公司握有全城三成配送網絡，拿下它，{org}的版圖將完整一倍。對方要求簽約後一週內付清。",
        terms: ["收購物流子公司全部股權", "簽約一週內付清款項", "原管理團隊保留一年"] },
      { type: "合約", title: "銀行授信協議", from: "周行長", npc: "banker", deal: "income", base: 600,
        body: "銀行同意向{org}提供授信額度，利率依信用評級浮動。協議簽署後，資金將分批到帳，專用於集團業務擴張。周行長在條款裡留了些彈性——就看你怎麼談。",
        terms: ["授信額度分批到帳", "利率可談判", "需提供資產擔保"] },
      { type: "文件", title: "董事會罷免提案", from: "二叔", npc: "uncle", deal: "none", base: 0,
        body: "提案以「經營不善、股價下跌」為由，要求罷免{player}的總裁職務，由副董事長暫代。落款處已有三位股東簽名——這是一封戰書。",
        terms: ["三位股東已聯署", "股東大會下週召開", "需要爭取更多股東支持"] },
      { type: "書信", title: "老夫人的家書", from: "老夫人", npc: "grandma", deal: "none", base: 0,
        body: "孩子：集團是我和你爺爺一磚一瓦建起來的。誰真心為它好，我看得出來。遺囑的事，我還沒定——你先做出成績給我看。家宴那天，早點回來。",
        terms: ["遺囑尚未確定", "家宴是關鍵場合", "成績決定繼承權"] },
    ],
    events: [
      { title: "股價異動", text: "開盤半小時，集團股價突然拉升，分析師紛紛上調評級。", effect: "market_up" },
      { title: "媒體爆料", text: "財經媒體刊出「集團內鬥」專題，公關部電話被打爆。", effect: "rep_risk" },
      { title: "神秘買家", text: "二級市場上有人悄悄吸籌集團股票，來路不明。", effect: "tension" },
      { title: "老客戶續約", text: "最大的客戶主動續約三年，還送來一面錦旗。", effect: "gift_item" },
    ],
  },

  wuxia: {
    id: "wuxia", icon: "⚔️", name: "江湖武俠",
    desc: "快意恩仇、秘籍寶劍。江湖路遠，俠骨柔情。",
    currency: "兩銀子", moneyDefault: 800, orgDefault: "無名門派",
    backgrounds: ["被滅門後隱姓埋名的少俠", "初出茅廬的門派弟子", "退隱江湖的絕世高手", "妙手空空的俠盜", "懸壺濟世的江湖神醫"],
    workVerb: "行俠仗義、接鏢護送", restVerb: "回客棧打坐休息",
    opening: "雨打芭蕉，你在破廟中醒來，手邊是一柄舊劍，懷裡揣著半張藏寶圖。你穿進了這本武俠小說——江湖正值多事之秋，各派爭奪武林盟主之位，而你的名字，注定要被寫進傳奇裡。至於是正是邪，你說了算。",
    locations: [
      { id: "inn", name: "悅來客棧", icon: "🏮", desc: "江湖消息的集散地，說書人正講到精彩處。", keywords: ["客棧", "酒樓", "悅來"] },
      { id: "sect", name: "山門石階", icon: "⛰️", desc: "雲霧繚繞，鐘聲悠揚。各派弟子在此切磋論道。", keywords: ["山門", "門派", "山上"] },
      { id: "town", name: "江南小鎮", icon: "🌉", desc: "小橋流水，市集熱鬧，藥鋪與鐵匠鋪比鄰而居。", keywords: ["小鎮", "鎮上", "江南", "市集"] },
      { id: "forest", name: "城外竹林", icon: "🎋", desc: "竹影婆娑，適合練功，也適合埋伏。", keywords: ["竹林", "林子", "城外"] },
      { id: "dock", name: "江邊碼頭", icon: "⛵", desc: "商船往來，鏢局在此招人護送貨物。", keywords: ["碼頭", "江邊", "渡口"] },
    ],
    npcs: [
      { id: "swordsman", name: "白衣劍客", role: "行蹤成謎的絕世劍客", location: "forest", personality: "淡泊", trust: 40, avatar: "劍",
        greet: ["你的劍，拿得不穩。心不穩，劍就不穩。", "竹林清靜，閣下是來練功，還是來找人？"],
        secret: "白衣劍客正是二十年前失蹤的武林盟主，他在等一個傳人。" },
      { id: "innkeeper", name: "掌櫃娘子", role: "悅來客棧掌櫃，消息靈通", location: "inn", personality: "熱心", trust: 55, avatar: "掌",
        greet: ["客官裡邊請！打尖還是住店？江湖上的事，問我準沒錯。", "喲，又是你。最近江湖不太平，你可小心些。"],
        secret: "掌櫃娘子曾是唐門弟子，暗器功夫深藏不露。" },
      { id: "senior", name: "大師兄", role: "門派大師兄，表面溫厚", location: "sect", personality: "陰險", trust: 45, avatar: "兄",
        greet: ["師弟／師妹回來了？師父正念叨你呢。", "武林大會在即，咱們門派可不能丟臉。"],
        secret: "大師兄暗中勾結魔教，滅門慘案與他有關。" },
      { id: "healer", name: "小醫仙", role: "藥王谷傳人", location: "town", personality: "溫婉", trust: 60, avatar: "醫",
        greet: ["你臉色不好，是不是又受傷了？伸手，我把把脈。", "藥鋪新到了雪蓮，你要不要看看？"],
        secret: "小醫仙在研製能解百毒的藥丸，只差一味藥引。" },
      { id: "escort", name: "鏢頭老鄭", role: "威遠鏢局總鏢頭", location: "dock", personality: "忠直", trust: 50, avatar: "鄭",
        greet: ["少俠身手不錯。我們鏢局正缺人手，護一趟鏢，酬金好說。", "這趟鏢不簡單，路上怕有埋伏。"],
        secret: "這趟鏢押送的不是貨物，而是一封能顛覆武林的密信。" },
    ],
    startItems: ["sword", "map"],
    items: {
      sword: { name: "舊劍「聽雨」", icon: "🗡️", desc: "劍身有細紋，拔劍時如雨落竹林。", effect: "rep", value: 7, useText: "你拔劍挽了個劍花，劍光如雨，在場的人無不側目。" },
      map: { name: "半張藏寶圖", icon: "🗺️", desc: "只剩一半，另一半不知流落何方。", effect: "secret", value: 0, useText: "你對著光看藏寶圖，隱約辨認出一個地名——那是下一個線索。" },
      manual: { name: "武功秘籍", icon: "📕", desc: "江湖人人爭奪的絕世武學。", effect: "health", value: 20, useText: "你研讀秘籍，內力運轉豁然開朗，功力大進。" },
      pill: { name: "九轉還魂丹", icon: "💊", desc: "小醫仙親手煉製，療傷聖藥。", effect: "health", value: 35, useText: "你服下丹藥，傷勢以肉眼可見的速度好轉。" },
      silver2: { name: "銀票", icon: "🧾", desc: "護鏢得來的酬金。", effect: "money", value: 500, useText: "你兌了銀票，盤纏充足，江湖路好走許多。" },
      wine3: { name: "陳年花雕", icon: "🍶", desc: "掌櫃娘子的珍藏，江湖兒女的最愛。", effect: "gift", value: 12, useText: "你拍開酒封，酒香四溢，豪氣頓生。" },
    },
    docs: [
      { type: "合約", title: "護鏢契約", from: "鏢頭老鄭", npc: "escort", deal: "income", base: 600,
        body: "威遠鏢局聘請{player}護送貨物至江南，酬金依約支付。途中若遇劫鏢，需全力護衛；貨物完好送達，另有重謝。江湖規矩，立字為據。",
        terms: ["護送貨物至江南", "送達後結清酬金", "貨損需賠償三成"] },
      { type: "書信", title: "神秘挑戰書", from: "白衣劍客", npc: "swordsman", deal: "none", base: 0,
        body: "三日後，竹林深處。你的劍若能接我十招，我便告訴你當年滅門案的真相。來與不來，你自己決定。——無名",
        terms: ["三日後竹林赴約", "接下十招得知真相"] },
      { type: "文件", title: "武林大會請柬", from: "大師兄", npc: "senior", deal: "none", base: 0,
        body: "武林大會將於下月在泰山召開，各派共推盟主。{org}受邀出席，{player}可代表門派參戰。請柬燙金，落款是武林盟的印信。",
        terms: ["下月泰山武林大會", "可代表門派參戰", "勝者有望角逐盟主"] },
      { type: "合約", title: "藥材採購約", from: "小醫仙", npc: "healer", deal: "expense", base: 400,
        body: "藥王谷需採購一批珍稀藥材，小醫仙願與{player}合資：你出銀兩，她出藥方，製成的丹藥售出後利潤平分。白紙黑字，童叟無欺。",
        terms: ["合資採購藥材", "丹藥利潤平分", "藥方歸藥王谷所有"] },
    ],
    events: [
      { title: "江湖傳聞", text: "說書人拍案驚堂：魔教教主出關了，江湖怕是要變天。", effect: "tension" },
      { title: "行俠仗義", text: "你順手救下被惡霸欺負的老人，圍觀百姓紛紛叫好。", effect: "rep_up" },
      { title: "奇遇", text: "山崖邊，你發現一株罕見的藥草，旁邊還有一本被遺忘的劍譜殘頁。", effect: "gift_item" },
      { title: "懸賞令", text: "城門口貼出懸賞：緝拿採花大盜，賞銀豐厚。", effect: "market_up" },
    ],
  },
};

/* ───────────────────────── 工具 ───────────────────────── */
function mulberry(seed) {
return function () {
seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
}
function fmt(n) { return Math.round(n).toLocaleString("zh-Hant");}
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v));}

/* 解析玩家輸入中的金額：支援 8000、8千、八千、3萬、3.5萬、兩萬五 */
function parseAmount(text) {
if (!text) return null;
const cn = { "零":0,"一":1,"二":2,"兩":2,"三":3,"四":4,"五":5,"六":6,"七":7,"八":8,"九":9};
let m = text.match(/(\d+(?:\.\d+)?)\s*(萬|万|千|百)?/);
if (m) {
let v = parseFloat(m[1]);
if (m[2] === "萬" || m[2] === "万") v *= 10000;
else if (m[2] === "千") v *= 1000;
else if (m[2] === "百") v *= 100;
if (v > 0) return Math.round(v);
}
// 中文數字：三百五十萬、一千二百、八千、兩萬五 等
m = text.match(/[零一二兩三四五六七八九十百千萬億]+/);
if (m && /[十百千萬億]/.test(m[0])) {
const units = { "十": 10, "百": 100, "千": 1000 };
let total = 0, section = 0, num = 0, seen = false;
for (const ch of m[0]) {
if (cn[ch] != null) { num = cn[ch]; seen = true; }
else if (units[ch]) { section += (num || 1) * units[ch]; num = 0; seen = true; }
else if (ch === "萬") { total += (section + num) * 10000; section = 0; num = 0; seen = true; }
else if (ch === "億") { total += (section + num) * 100000000; section = 0; num = 0; seen = true; }
}
const v = total + section + num;
if (seen && v > 0) return v;
}
return null;
}

/* ───────────────────────── 人設／背景（隨時可改） ─────────────────────────
   玩家與世界的人設存在 state.player / state.world；
   NPC 人設以「覆寫層」存在 state.npcPersonas[id]，npcDef() 合併原設定與覆寫，
   因此改名、性格、關係、秘密會立刻反映在對話、文件與介面上，並隨存檔保存。 */
const DEFAULT_RELATIONSHIPS = {
  shen: "生意往來的合作對象", lin: "青梅竹馬", hou: "府中長輩", guard: "忠心護衛", doctor: "相熟的大夫",
  investor: "潛在投資人", partner: "合夥人兼死黨", crush: "前世錯過的人", rival: "競爭對手", landlord: "房東",
  uncle: "野心勃勃的叔父", secretary: "首席秘書", banker: "掌握融資的銀行行長", rivalceo: "棋逢敵手的對手", grandma: "家族長輩",
  swordsman: "行蹤成謎的前輩", innkeeper: "消息靈通的相識", senior: "同門大師兄", healer: "相熟的醫者", escort: "鏢局總鏢頭",
};
/* 無違禁詞：任何字詞（髒話、粗口、強烈語氣）都原樣保留，永不消音/遮蔽/改寫。
   cleanText 只做去頭尾空白與寬鬆長度上限，避免存檔爆掉，不擋任何內容。 */
function cleanText(v, max) { return String(v == null ? "" : v).trim().slice(0, max || 2000); }

/* 舊存檔遷移：補上人設欄位，保證任何版本存檔都能載入 */
function migrateState(state) {
  if (!state || !state.player) return state;
  const era = ERAS[state.eraId] || ERAS.ancient;
  const p = state.player;
  if (p.personality == null) p.personality = "";
  if (p.appearance == null) p.appearance = "";
  if (p.goals == null) p.goals = "";
  if (p.backstory == null) p.backstory = "";
  if (!state.world || typeof state.world !== "object") state.world = {};
  if (!state.world.name) state.world.name = era.name;
  if (state.world.background == null) state.world.background = era.desc;
  if (!state.npcPersonas || typeof state.npcPersonas !== "object") state.npcPersonas = {};
  if (!state.flags) state.flags = {};
  if (p.housing == null) p.housing = "";
  if (p.housingText == null) p.housingText = "";
  if (!state.bookId) state.bookId = "book-default";
  if (!state.bookTitle) state.bookTitle = (state.world && state.world.name) || era.name;
  if (!state.threads || typeof state.threads !== "object") state.threads = {};
  if (!state.convo || typeof state.convo !== "object") state.convo = {};
  if (!Array.isArray(state.customLocations)) state.customLocations = [];
  if (!Array.isArray(state.customNpcs)) state.customNpcs = [];
  state.customLocations = state.customLocations.filter(l => l && l.id && l.name);
  state.customNpcs = state.customNpcs.filter(n => n && n.id && n.name);
  if (!state.npcs || typeof state.npcs !== "object") state.npcs = {};
  era.npcs.concat(state.customNpcs).forEach(n => {
    if (!state.npcs[n.id]) state.npcs[n.id] = { trust: n.trust != null ? n.trust : 50, met: !!n.custom, mood: "平靜" };
  });
  if (!state.savedAt) state.savedAt = 0; // v3：存檔時間戳，雲端合併以新者勝
  if (!Array.isArray(state.companions)) state.companions = []; // 明確帶著一起走的人
  if (!state.pendingScene || typeof state.pendingScene !== "object") state.pendingScene = null;
  state.version = 7; // v7：模擬人生生活引擎（需求/時間/工作/技能/家具）
  ensureLife(state);
  ensureThreads(state);
  // 每次載入都依目前身份／背景／資產／住所重算，不能沿用舊存檔的 facts。
  normalizeWorldState(state);
  return state;
}

/* 套用人設編輯（編輯器與測試共用）。edit = { player:{...}, world:{...}, npcs:{ id:{...} } }
   只更新有提供的欄位；NPC 改名會同步文件來源，秘密改了會重新變成可打聽。 */
function applyPersonaEdit(state, edit) {
  migrateState(state);
  edit = edit || {};
  const era = eraOf(state);
  const changes = [];
  if (edit.player) {
    const p = state.player, e = edit.player;
    if (e.name != null && cleanText(e.name, 30)) { if (cleanText(e.name, 30) !== p.name) changes.push(`你的名字改為「${cleanText(e.name, 30)}」`); p.name = cleanText(e.name, 30); }
    if (e.age != null && isFinite(Number(e.age))) p.age = clamp(Math.round(Number(e.age)), 10, 90);
    ["background", "personality", "appearance", "goals", "org", "assets", "housing", "housingText"].forEach(k => {
      if (e[k] != null) p[k] = cleanText(e[k], 500);
    });
    if (e.backstory != null) p.backstory = cleanText(e.backstory, 2000);
    if (!p.background) p.background = "身份成謎的穿越者";
    if (!p.org) p.org = era.orgDefault;
    if (e.money != null && isFinite(Number(e.money))) {
      const m = Math.max(0, Math.round(Number(e.money)));
      if (m !== p.money) changes.push(`你的金錢改為 ${fmt(m)} ${era.currency}`);
      p.money = m;
    }
    if (e.companyValue != null && isFinite(Number(e.companyValue))) p.companyValue = Math.max(0, Math.round(Number(e.companyValue)));
  }
  if (edit.world) {
    if (edit.world.name != null && cleanText(edit.world.name, 60)) state.world.name = cleanText(edit.world.name, 60);
    if (edit.world.background != null) state.world.background = cleanText(edit.world.background, 2000);
  }
  if (Array.isArray(edit.deleteNpcs)) edit.deleteNpcs.forEach(id => {
    if (deleteCustomNpc(state, id)) changes.push("已刪除自訂人物");
  });
  if (edit.addNpc && cleanText(edit.addNpc.name, 30)) {
    const added = addCustomNpc(state, edit.addNpc, { silent: true });
    if (added && added.created) changes.push(`新增人物「${added.npc.name}」`);
  }
  if (edit.npcs) {
    Object.keys(edit.npcs).forEach(id => {
      const base = era.npcs.find(n => n.id === id) || (state.customNpcs || []).find(n => n.id === id);
      if (!base) return;
      const e = edit.npcs[id] || {};
      if (e.reset) { delete state.npcPersonas[id]; changes.push(`${base.name}恢復原設定`); return; }
      const before = npcDef(state, id);
      const ov = Object.assign({}, state.npcPersonas[id]);
      ["name", "role", "personality", "relationship", "appearance", "goals"].forEach(k => {
        if (e[k] != null) ov[k] = cleanText(e[k], k === "name" ? 30 : 500);
      });
      if (e.secret != null) ov.secret = cleanText(e.secret, 1000);
      if (e.canSpeak != null) ov.canSpeak = !!e.canSpeak;
      if (e.location != null && allLocations(state).some(l => l.id === e.location)) { ov.location = e.location; ov.placedByUser = true; }
      const trustVal = e.trust != null ? e.trust : e.affection;
      if (trustVal != null && isFinite(Number(trustVal))) {
        if (!state.npcs[id]) state.npcs[id] = { trust: 50, met: true, mood: "平靜" };
        state.npcs[id].trust = clamp(Math.round(Number(trustVal)), 0, 100);
      }
      if (!ov.name) delete ov.name;
      state.npcPersonas[id] = ov;
      const after = npcDef(state, id);
      if (after.name !== before.name) {
        changes.push(`「${before.name}」改名為「${after.name}」`);
        state.documents.forEach(d => { if (d.npcId === id) d.from = after.name; });
      }
      if (e.secret != null && after.secret !== before.secret) delete state.flags["secret_" + id];
      if (e.relationship != null && after.relationship !== before.relationship)
        changes.push(`你與${after.name}的關係改為「${after.relationship}」`);
    });
  }
  refreshWorldFacts(state);
  const p = state.player;
  const summary = [`你如今是${p.name}，${p.age}歲，${p.background}`, factsSummary(state)];
  if (p.personality) summary.push(`性格：${p.personality}`);
  if (p.appearance) summary.push(`外貌：${p.appearance}`);
  if (p.goals) summary.push(`目標：${p.goals}`);
  summary.push(`身懷 ${fmt(p.money)} ${era.currency}，名下「${p.org}」`);
  if (state.world.background) summary.push(`這個世界「${state.world.name}」：${state.world.background}`);
  pushLog(state, "event", null,
    "✍️ 人設與背景已改寫，故事依新設定繼續。" + (changes.length ? "（" + changes.join("；") + "）" : "") + "\n" + summary.join("；") + "。",
    { title: "人設／背景更新" });
  return state;
}

/* NPC 依新性格／關係說話的語氣片段，讓改人設真的影響對話 */
function npcTone(state, npc) {
  const t = (npc.personality || "") + " " + (npc.relationship || "");
  if (/傲嬌|嘴硬/.test(t)) return "哼，別誤會，我可不是特意在等你。";
  if (/高冷|冷淡|冷漠|淡泊/.test(t)) return "……有事說事。";
  if (/溫柔|溫婉|體貼/.test(t)) return "慢慢說，我聽著呢，別累著自己。";
  if (/熱情|熱心|豪爽|熱血/.test(t)) return "哈哈，你來得正好！咱們好好聊聊！";
  if (/陰險|狡猾|心機/.test(t)) return "呵呵，你這話裡，怕是還藏著別的意思吧？";
  if (/強勢|霸道|威嚴/.test(t)) return "在我面前，最好把話說清楚。";
  if (/忠誠|忠直|忠心/.test(t)) return "你放心，我站在你這邊。";
  if (/精明|商人|生意/.test(t)) return "談什麼都行，先把利害算清楚。";
  if (/青梅|竹馬|戀人|愛人|未婚|夫妻|妻子|丈夫|女朋友|男朋友/.test(t)) return "你來了，我正想你呢。";
  if (/死對頭|仇人|敵人|對手/.test(t)) return "又是你。說吧，這次想耍什麼花樣？";
  if (/師父|長輩|父親|母親|祖母|叔父/.test(t)) return "坐下說話，別站著。";
  return "";
}
function relationshipLine(state, npc) {
  const rel = npc.relationship || DEFAULT_RELATIONSHIPS[npc.id] || "相識之人";
  return `我們是${rel}。我是${npc.name}，${npc.role}${npc.personality ? "，性子" + npc.personality : ""}。`;
}
function playerPersonaLine(state, npc) {
  const p = state.player;
  let s = `你是${p.name}，${p.age}歲，${p.background}。`;
  if (p.personality) s += `你這個人${p.personality}，圈子裡都知道。`;
  if (p.appearance) s += `至於模樣嘛——${p.appearance}，想不注意都難。`;
  if (p.goals) s += `你心裡一直惦記著：${p.goals}。`;
  if (npc) s += `而我跟你，是${npc.relationship || DEFAULT_RELATIONSHIPS[npc.id] || "相識之人"}。`;
  return s;
}


/* ───────────────────────── 設定錄入：事實解析（住所/資產/身份真的驅動世界） ─────────────────────────
   使用者寫的背景、資產、住所會被解析成 state.facts，地點、NPC 角色、開場、
   事件與文件都依 facts 調整。例如設定「我有別墅」→ 家就是別墅、沒有房東；
   設定「租屋」才保留出租屋與房東。改人設時重新解析、立刻生效。 */
const HOUSING_LABELS = { villa:"別墅", mansion:"豪宅／莊園", apartment:"自有公寓", rental:"出租屋", dorm:"宿舍／客棧房間", palace:"府邸／宮苑", sect:"門派住所", inn:"客棧房間" };
function factText(state) {
  const p = state.player || {};
  return [p.housingText, p.background, p.assets, p.backstory, p.goals, p.org,
    p.personality, p.appearance, state.world && state.world.background].filter(Boolean).join("；");
}
function hasFact(text, re) {
  // 否定句不算擁有：「沒有別墅」不觸發；但後文真的買了別墅仍要辨認。
  const flags = re.flags.includes("g") ? re.flags : re.flags + "g";
  const globalRe = new RegExp(re.source, flags);
  let m;
  while ((m = globalRe.exec(text))) {
    const before = text.slice(Math.max(0, m.index - 8), m.index);
    if (!/(沒有|沒|無|不是|並非|不住|未有|買不起|租不起)[^；，。]*$/.test(before.trim())) return true;
    if (m.index === globalRe.lastIndex) globalRe.lastIndex++;
  }
  return false;
}
function detectedHousing(text) {
  if (hasFact(text, /別墅|獨棟|透天|villa/i)) return "villa";
  if (hasFact(text, /豪宅|莊園|大宅|宅邸|mansion/i)) return "mansion";
  if (hasFact(text, /府邸|王府|侯府|宮苑|皇宮/)) return "palace";
  if (hasFact(text, /山莊|門派|宗門/)) return "sect";
  if (hasFact(text, /自有公寓|自己的公寓|買下公寓|公寓一棟|大平層|自己的房子|自有住宅|買了房/)) return "apartment";
  if (hasFact(text, /出租屋|租房|租屋|租的|房東|套房|雅房/)) return "rental";
  if (hasFact(text, /宿舍|客棧|旅館|酒店房間/)) return "dorm";
  if (hasFact(text, /公寓|有房|住家|住宅/)) return "apartment";
  return "";
}
function parseWorldFacts(state) {
  const p = state.player || {};
  const text = factText(state);
  const explicit = cleanText(p.housing, 20);
  const detected = detectedHousing(text);
  let housing = explicit || detected;
  // 舊存檔常把住所欄位存成預設 rental；身份／資產明寫住別墅、擁有多棟別墅時，
  // 自有別墅／豪宅必須勝過殘留的出租屋預設，不能再出現房東。
  if ((detected === "villa" || detected === "mansion") &&
      (!explicit || ["rental", "dorm", "inn", "apartment"].includes(explicit))) housing = detected;
  else if (detected === "apartment" && ["rental", "dorm", "inn"].includes(explicit) &&
      hasFact(text, /自有公寓|自己的公寓|買下公寓|自己的房子|自有住宅|買了房/)) housing = detected;
  const era = ERAS[state.eraId] || ERAS.ancient;
  if (!housing) housing = state.eraId === "modern" ? "rental" : state.eraId === "business" ? "villa" : state.eraId === "wuxia" ? "inn" : "palace";
  const ownedHome = ["villa","mansion","apartment","palace","sect"].includes(housing);
  const assets = [];
  const assetRules = [
    [/別墅|獨棟|透天/, "別墅"], [/豪宅|莊園/, "豪宅／莊園"], [/公寓|大平層/, "公寓"],
    [/公司|集團|企業|工作室|商行|商鋪|鋪子|店面|門店/, "公司／產業"],
    [/跑車|豪車|汽車|轎車|馬車|車子|名車/, "車輛"], [/股份|股權|股票/, "股份"],
    [/土地|地契|田地|農場/, "土地"], [/存款|現金|基金|投資/, "存款／投資"],
    [/玉佩|珠寶|首飾|古董/, "珠寶／信物"], [/秘籍|武功|劍|兵器/, "武學／兵器"],
  ];
  assetRules.forEach(([re, label]) => { if (hasFact(text, re) && !assets.includes(label)) assets.push(label); });
  if (p.assets) cleanText(p.assets, 120).split(/[、，,；;]/).map(x => x.trim()).filter(Boolean)
    .forEach(x => { if (!assets.some(a => x.includes(a) || a.includes(x))) assets.push(x); });
  const money = Number(p.money) || 0;
  const wealthTier = money >= era.moneyDefault * 20 ? "鉅富" : money >= era.moneyDefault * 5 ? "富裕"
    : money >= era.moneyDefault ? "小康" : money > 0 ? "拮据" : "身無分文";
  return {
    housing, housingLabel: HOUSING_LABELS[housing] || housing, ownedHome,
    hasVilla: housing === "villa" || housing === "mansion",
    noLandlord: ownedHome || housing === "dorm" || housing === "inn",
    hasCompany: assets.includes("公司／產業") || !!(p.org && p.org !== era.orgDefault) || /公司|集團|企業|商行|工作室/.test(text),
    hasCar: assets.includes("車輛"), assets, wealthTier,
    identityKeywords: [p.background, p.personality].filter(Boolean).join(" "),
  };
}
function isContractDocument(doc) {
  return !!doc && (doc.deal !== "none" || ["合約", "婚書", "地契", "契約", "協議"].includes(doc.type));
}
function documentKind(doc) {
  if (isContractDocument(doc)) return "contract";
  if (doc && doc.type === "書信") return "letter";
  return "file";
}
function documentStatusLabel(doc) {
  const kind = documentKind(doc);
  if (!doc) return "";
  if (doc.status === "pending") return kind === "letter" ? "待回覆" : kind === "file" ? "待閱讀" : "待處理";
  if (doc.status === "signed") return "已簽署";
  if (doc.status === "rejected") return "已拒絕";
  if (doc.status === "replied") return "已回覆";
  if (doc.status === "read") return "已讀";
  return doc.status || "";
}
function hasValidSignature(signature) {
  return typeof signature === "string" && signature.startsWith("data:image/") && signature.length > 100 && signature.length < 400000;
}
/* 文件彈窗的純狀態判斷（UI 與測試共用）：
   未簽合約一定顯示簽名板；舊存檔已簽署但沒有簽名圖時顯示補簽板；
   已有簽名或書信不顯示簽名板。確認按鈕一開始不可用，畫完才啟用。 */
function documentModalState(doc) {
  const kind = documentKind(doc);
  const isContract = kind === "contract";
  const hasSignature = hasValidSignature(doc && doc.signature);
  const signatureMode = !isContract ? null
    : doc.status === "pending" ? "sign"
    : doc.status === "signed" && !hasSignature ? "supplement"
    : null;
  return {
    kind, isContract, hasSignature, signatureMode,
    showSignaturePad: !!signatureMode,
    showReplyBox: !!(doc && doc.npcId),
    canConfirmSignInitially: false,
    confirmLabel: signatureMode === "supplement" ? "確認補簽" : "確認簽署生效",
    statusLabel: documentStatusLabel(doc),
  };
}
function normalizeWorldState(state) {
  state.facts = parseWorldFacts(state);
  const facts = state.facts;
  // 把被別墅資產修正的住所寫回玩家設定，人設編輯器與之後存檔都一致。
  if (facts.hasVilla) state.player.housing = facts.housing;
  else if (facts.housing === "apartment" && ["rental", "dorm", "inn"].includes(state.player.housing)) state.player.housing = "apartment";

  if (facts.noLandlord && state.npcPersonas && state.npcPersonas.landlord) {
    const ov = state.npcPersonas.landlord;
    // 清掉舊存檔／人設編輯器整包存回的房東覆寫；自訂名字、性格等仍保留。
    if (/房東|出租屋|公寓/.test(ov.role || "")) delete ov.role;
    if (/房東|出租屋|公寓/.test(ov.relationship || "")) delete ov.relationship;
    if (/房東|房租|出租屋/.test(ov.secret || "")) delete ov.secret;
    delete ov.location;
  }

  if (Array.isArray(state.inventory)) {
    state.inventory.forEach(item => {
      if (item.id !== "key") return;
      if (facts.hasVilla) {
        item.name = "別墅鑰匙";
        item.desc = "你自家別墅的大門鑰匙，推門就是庭院與客廳。 效果：回家好好休息，健康精力全恢復";
      } else if (facts.housing === "apartment") {
        item.name = "公寓鑰匙";
        item.desc = "你自有公寓的鑰匙，住得安心，沒有房東催租。 效果：回家好好休息，健康精力全恢復";
      } else if (facts.housing === "rental") {
        item.name = "公寓鑰匙";
        item.desc = "出租屋的鑰匙，也是你重生人生的起點。 效果：回家好好休息，健康精力全恢復";
      }
    });
  }

  if (Array.isArray(state.documents)) {
    state.documents.forEach(doc => {
      // 舊版把書信／文件也簽成「已簽署」；非合約只應是已讀／已回覆。
      if (!isContractDocument(doc) && doc.status === "signed") {
        doc.status = doc.repliedAt || doc.replyCount ? "replied" : "read";
        delete doc.signature; delete doc.signer; delete doc.signedDay; delete doc.signedPeriod;
      }
    });
  }
  return facts;
}
function refreshWorldFacts(state) {
  migrateState(state);
  return state.facts;
}
function homeLocationId(state) {
  const ids = { modern:"home", business:"villa", ancient:"room", wuxia:"inn" };
  return ids[state.eraId] || eraOf(state).locations[0].id;
}
function allLocations(state) {
  const facts = state.facts || refreshWorldFacts(state);
  const homeId = homeLocationId(state);
  return eraOf(state).locations.map(loc => {
    if (loc.id !== homeId) return loc;
    const label = facts.housingLabel;
    const names = { villa:"你的別墅", mansion:"你的豪宅／莊園", apartment:"你的公寓", rental:"你的出租屋",
      dorm:"你的宿舍房間", palace:"你的府邸主院", sect:"你的門派住所", inn:"客棧房間" };
    const descs = {
      villa:"這是你自己的別墅：庭院、客廳、書房一應俱全，管家把一切打理得井井有條。沒有房東來敲門，這裡完全由你作主。",
      mansion:"這是你自己的豪宅莊園，庭院深深、傭人往來。站在露台上，整片景色都屬於你。",
      apartment:"這是你自己買下的公寓，鑰匙在你手裡，住得安心踏實，沒有房東催租。",
      rental:"不大但溫馨的出租屋，桌上堆著計劃書和沒喝完的咖啡，房東偶爾會來關心你。",
      dorm:"你的宿舍房間，簡單整潔，是你在這座城市落腳的地方。",
      palace:"你的府邸主院，雕花門窗、丫鬟侍立，處處透著身份與規矩。",
      sect:"你的門派住所，推窗見山，適合打坐練功、清靜修心。",
      inn:"客棧房間，江湖人來人往，消息最是靈通。",
    };
    return Object.assign({}, loc, {
      name: names[facts.housing] || loc.name,
      desc: descs[facts.housing] || loc.desc,
      icon: facts.hasVilla ? "🏡" : loc.icon,
      keywords: Array.from(new Set([...(loc.keywords || []), "家", "回家", label, "別墅", "豪宅", "公寓", "住所"].filter(Boolean))),
    });
  }).concat((state.customLocations || []).map(l => Object.assign({ icon: "📍", keywords: [l.name] }, l)));
}
function factsSummary(state) {
  const f = state.facts || refreshWorldFacts(state);
  const bits = [`住所：${f.housingLabel}${f.ownedHome ? "（自有，沒有房東）" : ""}`];
  if (f.assets.length) bits.push(`資產：${f.assets.join("、")}`);
  bits.push(`財力：${f.wealthTier}`);
  if (f.hasCompany) bits.push(`名下產業：「${state.player.org}」`);
  if (f.hasCar) bits.push("有自己的車輛，出行方便");
  return bits.join("；");
}

/* ───────────────────────── 訊息串（可回覆、引用、已讀） ───────────────────────── */
function ensureThreads(state) {
  if (!state.threads || typeof state.threads !== "object") state.threads = {};
  eraOf(state).npcs.concat(state.customNpcs || []).forEach(n => { if (!Array.isArray(state.threads[n.id])) state.threads[n.id] = []; });
  return state.threads;
}
function addThreadMessage(state, npcId, from, text, extra) {
  ensureThreads(state);
  if (!state.threads[npcId]) state.threads[npcId] = [];
  const msg = Object.assign({
    id: uid("msg"), npcId, from, text: String(text || ""),
    day: state.day, period: state.period, ts: Date.now(),
    status: from === "player" ? "sent" : "unread", quoteId: null, quoteText: null,
  }, extra || {});
  state.threads[npcId].push(msg);
  if (state.threads[npcId].length > 200) state.threads[npcId] = state.threads[npcId].slice(-200);
  return msg;
}
function unreadCount(state, npcId) {
  ensureThreads(state);
  const count = id => (state.threads[id] || []).filter(m => m.from === "npc" && m.status === "unread").length;
  return npcId ? count(npcId) : Object.keys(state.threads).reduce((a, id) => a + count(id), 0);
}
function markThreadRead(state, npcId) {
  ensureThreads(state);
  (state.threads[npcId] || []).forEach(m => { if (m.from === "npc") m.status = "read"; });
}
/* 玩家傳訊息給某位 NPC（可引用回覆某則），NPC 會回覆並影響關係/劇情 */
function sendMessage(state, npcId, text, quoteId) {
  migrateState(state); ensureThreads(state);
  const npc = npcDef(state, npcId);
  const content = cleanText(text, 2000);
  if (!npc || !content) return null;
  const quoted = quoteId ? (state.threads[npcId] || []).find(m => m.id === quoteId) : null;
  const msg = addThreadMessage(state, npcId, "player", content,
    quoted ? { quoteId: quoted.id, quoteText: quoted.text } : {});
  msg.status = "read"; // 對方已讀（劇情上即時）
  state.npcs[npcId].met = true;
  pushLog(state, "player-say", state.player.name, content,
    { threadNpcId: npcId, messageId: msg.id, quoteText: quoted ? quoted.text : null, noThread: true });
  if (quoted) changeTrust(state, npcId, 2, "認真回覆訊息");
  autoWorldFromText(state, content);
  respondToSpeech(state, content, npcId);
  advanceTime(state, 1);
  checkQuests(state);
  return msg;
}
function receiveMessage(state, npcId, text) {
  const npc = npcDef(state, npcId);
  if (!npc) return null;
  if (!npcCanSpeak(npc)) text = `（${npc.name}沒有開口，傳來一張照片／表情貼圖，又比了比手勢，像是有話想跟你說。）`;
  const msg = addThreadMessage(state, npcId, "npc", text);
  pushLog(state, "system", null, `📩 ${npc.name} 傳來訊息：「${text}」（點右側「訊息」可引用回覆）`);
  return msg;
}

/* 在文件／書信彈窗裡直接用手機回覆寄件人，引用原文並同步到聊天串 */
function replyToDocument(state, docId, text) {
  migrateState(state); ensureThreads(state);
  const doc = (state.documents || []).find(d => d.id === docId);
  const content = cleanText(text, 2000);
  if (!doc || !doc.npcId || !content) return null;
  const npc = npcDef(state, doc.npcId);
  if (!npc) return null;
  const excerpt = cleanText(doc.body, 120);
  const quoteText = `《${doc.title}》${excerpt}${doc.body.length > 120 ? "…" : ""}`;
  const msg = addThreadMessage(state, doc.npcId, "player", content,
    { quoteText, docId: doc.id, docTitle: doc.title, status: "read" });
  state.npcs[doc.npcId].met = true;
  doc.replyCount = (doc.replyCount || 0) + 1;
  doc.repliedAt = Date.now();
  doc.lastReply = content;
  if (!isContractDocument(doc)) doc.status = "replied";
  pushLog(state, "player-say", state.player.name, content,
    { threadNpcId: doc.npcId, messageId: msg.id, quoteText, docId: doc.id, noThread: true });
  changeTrust(state, doc.npcId, 2, "親自回覆訊息");
  const threadBefore = (state.threads[doc.npcId] || []).length;
  autoWorldFromText(state, content);
  respondToSpeech(state, content, doc.npcId);
  (state.threads[doc.npcId] || []).slice(threadBefore).forEach(m => { m.docId = doc.id; m.docTitle = doc.title; });
  advanceTime(state, 1);
  checkQuests(state);
  return msg;
}

/* ───────────────────────── 建立遊戲 ───────────────────────── */
let uidCounter = 1;
function uid(prefix) { return prefix + "_" + (uidCounter++) + "_" + Math.floor(Math.random() * 1e6);}

function createGame(setup) {
const era = ERAS[setup.era] || ERAS.ancient;
const rngSeed = Math.floor(Math.random() * 1e9);
const state = {
version: 7, savedAt: Date.now(),
pendingScene: null, companions: [],
bookId: setup.bookId || ("book-" + Date.now().toString(36) + Math.floor(Math.random()*1e6).toString(36)),
bookTitle: cleanText(setup.bookTitle, 80) || cleanText(setup.worldName, 60) || era.name,
threads: {}, convo: {}, facts: null, customLocations: [], customNpcs: [],
rngSeed, rngCalls: 0,
eraId: era.id,
player: {
name: setup.name || "無名氏",
age: setup.age || 25,
background: setup.background || "身份成謎的穿越者",
personality: cleanText(setup.personality, 500),
appearance: cleanText(setup.appearance, 500),
goals: cleanText(setup.goals, 500),
backstory: cleanText(setup.backstory, 2000),
org: setup.org || era.orgDefault,
assets: setup.assets || "",
housing: cleanText(setup.housing, 20), housingText: cleanText(setup.housingText, 500),
money: Math.max(0, setup.money!= null? setup.money: era.moneyDefault),
reputation: 50, health: 85, energy: 90,
companyValue: Math.round((setup.money!= null? setup.money: era.moneyDefault) * 1.6),
dealsSigned: 0, passiveIncome: 0,
},
world: {
name: cleanText(setup.worldName, 60) || era.name,
background: setup.worldBackground != null ? cleanText(setup.worldBackground, 2000) : era.desc,
},
npcPersonas: (setup.npcPersonas && typeof setup.npcPersonas === "object") ? JSON.parse(JSON.stringify(setup.npcPersonas)) : {},
day: 1, period: 1, // 上午
locationId: era.locations[0].id,
npcs: {}, inventory: [], documents: [], quests: [], log: [],
negotiation: null, actionCount: 0, flags: {},
};
refreshWorldFacts(state); ensureThreads(state);
era.npcs.forEach(n => {
state.npcs[n.id] = { trust: n.trust, met: false, mood: "平靜"};
});
era.startItems.forEach(id => addItem(state, id, 1, true));
// 開局文件：第一份合約 + 一封信件類文件
const firstDeal = era.docs.find(d => d.deal!== "none");
const firstLetter = era.docs.find(d => d.deal === "none");
if (firstDeal) state.documents.push(makeDocument(state, firstDeal));
if (firstLetter) state.documents.push(makeDocument(state, firstLetter));
state.quests = [
{ id: "q_deal", title: "第一筆交易", desc: "簽署一份合約，踏出立足的第一步。", progress: 0, goal: 1, done: false, rewardText: "聲望 +8"},
{ id: "q_friend", title: "結識貴人", desc: "讓任意一位人物對你的好感達到 75。", progress: 0, goal: 75, done: false, rewardText: "獲得一份神秘禮物"},
{ id: "q_rep", title: "嶄露頭角", desc: "讓你的聲望達到 70，成為圈子裡響噹噹的人物。", progress: 50, goal: 70, done: false, rewardText: "被動收入提升"},
{ id: "q_rich", title: "財富自由之路", desc: "讓你的金錢達到起始金額的兩倍。", progress: state.player.money, goal: Math.max(1000, state.player.money * 2), done: false, rewardText: "聲望 +15"},
];
ensureLife(state);
pushLog(state, "chapter", null, "🏠 模擬人生開始");
pushLog(state, "narrator", null, state.facts && state.facts.hasVilla
? era.opening + " 你如今住在自己的別墅裡，庭院安靜、管家已備好早餐——這裡沒有房東，只有屬於你的生活與野心。"
: era.opening);
pushLog(state, "narrator", null,
`你如今的身份是：${state.player.name}，${state.player.age}歲，${state.player.background}。` +
`你手握 ${fmt(state.player.money)} ${era.currency}，名下有「${state.player.org}」` +
(state.player.assets? `，另有資產：${state.player.assets}`: "") + "。" +
(state.player.personality? `你的性格：${state.player.personality}。`: "") +
(state.player.appearance? `你的模樣：${state.player.appearance}。`: "") +
(state.player.goals? `你心裡的目標是：${state.player.goals}。`: "") +
(state.player.backstory? `你的背景故事：${state.player.backstory}`: ""));
if (state.world.background && state.world.background !== era.desc)
pushLog(state, "narrator", null, `這個世界「${state.world.name}」的背景是：${state.world.background}`);
pushLog(state, "system", null, "🏠 設定已錄入世界：" + factsSummary(state) + "。之後的地點、人物與事件都會依此發展。");
const loc = locationDef(state, state.locationId);
pushLog(state, "narrator", null, `${loc.desc}`);
presentNpcs(state).forEach(n => { state.npcs[n.id].met = true; });
pushLog(state, "system", null, "🗂️ 你的文件匣裡有待處理的文件，點右側（手機在下方）文件即可閱讀、簽署或談判。");
pushLog(state, "system", null, "✍️ 在下方輸入你的行動或台詞，故事由你推進。試試：「查看文件」「調查四周」，或切換說話模式直接開口。");
return state;
}

function eraOf(state) { return ERAS[state.eraId];}
function rand(state) {
state.rngCalls++;
return mulberry(state.rngSeed + state.rngCalls * 7919)();
}
function pick(state, arr) { return arr[Math.floor(rand(state) * arr.length)];}

function pushLog(state, type, speaker, text, extra) {
const entry = Object.assign({ id: uid("log"), type, speaker: speaker || null, text, day: state.day, period: state.period}, extra || {});
state.log.push(entry);
if (!entry.noThread && type === "npc" && speaker) {
  const npc = allNpcs(state).find(n => n.name === speaker);
  if (npc) { const m = addThreadMessage(state, npc.id, "npc", text); entry.messageId = m.id; entry.threadNpcId = npc.id; }
}
if (!entry.noThread && type === "player-say") {
  const npcId = entry.threadNpcId || (state.negotiation && (state.documents.find(d => d.id === state.negotiation.docId) || {}).npcId)
    || (presentNpcs(state)[0] && presentNpcs(state)[0].id);
  if (npcId) { const m = addThreadMessage(state, npcId, "player", text, { status: "read" }); entry.messageId = m.id; entry.threadNpcId = npcId; }
}
if (state.log.length > 400) state.log = state.log.slice(-400);
}
function npcDef(state, id) {
const base = eraOf(state).npcs.find(n => n.id === id) || (state.customNpcs || []).find(n => n.id === id);
if (!base) return undefined;
const ov = (state.npcPersonas && state.npcPersonas[id]) || {};
const merged = Object.assign({}, base, ov);
if (!merged.relationship) merged.relationship = DEFAULT_RELATIONSHIPS[id] || "";
if (!merged.appearance) merged.appearance = "";
if (!merged.goals) merged.goals = "";
  if (merged.canSpeak == null) merged.canSpeak = true;
merged.avatar = ov.avatar || (ov.name ? ov.name[0] : base.avatar);
  // 設定一致性：自有住所就沒有房東——王阿姨改為社區鄰居、不再住你家
  const facts = state.facts || parseWorldFacts(state);
  if (id === "landlord" && facts.noLandlord) {
    merged.role = "社區鄰居，熱心腸";
    merged.location = "cafe";
    merged.relationship = (ov.relationship && !/房東|出租屋|公寓/.test(ov.relationship)) ? ov.relationship : "相熟的鄰居";
    merged.greet = ["哎喲，你那別墅住得還舒服吧？有空來咖啡館坐坐。", "年輕人事業做得好，住處也氣派，阿姨替你高興。"];
    merged.secret = "王阿姨名下其實有十幾套房，是隱形富婆，最近想找人合夥投資。";
  }
  if (id === "landlord" && !facts.noLandlord && !ov.relationship) merged.relationship = "房東";
  return merged;
}
function allNpcs(state) { return eraOf(state).npcs.concat(state.customNpcs || []).map(n => npcDef(state, n.id)).filter(Boolean); }
function npcCanSpeak(npc) { return !npc || npc.canSpeak !== false; }
/* 人物出現合理性：不會出現在某個地方的人不要憑空出現。
   判斷：所屬場景、私人住所、夜晚、工作身份、時代、是否被邀請/帶著一起來。 */
function npcPlausibleAt(state, npc, locationId) {
  if (!npc) return false;
  if (npc.eraId && npc.eraId !== state.eraId) return false; // 古代人物不進現代場景，反之亦然
  const invited = npc.invitedTo === locationId || (state.companions || []).includes(npc.id);
  if (invited) return true;
  if (npc.location !== locationId) return false;
  if (npc.placedByUser) return true; // 用戶親自在編輯器指定所在場景，尊重設定
  const loc = locationDef(state, locationId);
  const who = (npc.role || "") + " " + (npc.relationship || "");
  const close = /女朋友|男朋友|妻子|丈夫|老婆|老公|未婚|青梅|心上人|媽媽|爸爸|母親|父親|妹妹|弟弟|姐姐|哥哥|奶奶|爺爺|家人|管家|丫鬟|侍衛|護衛|寵物|同住|室友/.test(who);
  const work = /秘書|助理|投資人|經理|行長|掌櫃|老闆|上司|同事|合夥人|對手|房東|銀行|董事/.test(who);
  const isHome = locationId === homeLocationId(state);
  const isPrivate = isHome || /臥室|閨房|臥房|你的房間/.test(loc.name);
  if (isPrivate && work && !close) return false; // 秘書/房東不該出現在你的別墅臥室
  const night = state.period >= 5; // 夜晚/深夜
  if (night && isPrivate && !close) return false;
  if (night && /辦公室|公司|商場|市集|校園|學校|銀行|商行|寫字樓/.test(loc.name) && !close) return false;
  if (loc.custom && !npc.encounteredAt && !close) {
    // 自訂場景只讓身份合理的人在場（醫生在醫院、店員在店裡…），其他人不跟著憑空出現
    const rolePlace = [[/醫生|護士|大夫|醫者/, /醫院|診所|病房|藥/], [/店員|服務生|掌櫃|老闆/, /店|餐廳|咖啡|商場|夜市|市集|市場|酒樓|茶館/],
      [/老師|同學|學生/, /學校|校園|教室|圖書館/], [/警察|律師/, /警察局|派出所|法院|律師/], [/秘書|助理|同事|合夥人|經理/, /公司|辦公室|會議室|工作室|集團/],
      [/劍客|俠客|鏢頭|侍衛/, /江湖|客棧|鏢局|山|寺/], [/鄰居|房東/, /家|公寓|社區|咖啡/]];
    const matched = rolePlace.some(([r, pl]) => r.test(who) && pl.test(loc.name));
    if (work && !matched) return false;
  }
  return true;
}
function npcsAt(state, locationId) { return allNpcs(state).filter(n => npcPlausibleAt(state, n, locationId));}
function presentNpcs(state) { return npcsAt(state, state.locationId);}
function locationDef(state, id) { return allLocations(state).find(l => l.id === id) || eraOf(state).locations[0]; }

function itemDef(state, itemId) {
const base = eraOf(state).items[itemId];
if (!base) return null;
const def = Object.assign({}, base);
if (itemId === "key") {
  const facts = state.facts || parseWorldFacts(state);
  if (facts.hasVilla) {
    def.name = "別墅鑰匙";
    def.desc = "你自家別墅的大門鑰匙，推門就是庭院與客廳。";
    def.useText = "你回到自己的別墅，管家已備好熱茶。你在沙發上難得地放鬆下來，補了個好覺。";
  } else if (facts.housing === "apartment") {
    def.name = "公寓鑰匙";
    def.desc = "你自有公寓的鑰匙，住得安心，沒有房東催租。";
    def.useText = "你回到自己的公寓，鎖上門，難得地放鬆下來，補了個好覺。";
  }
}
return def;
}
function addItem(state, itemId, qty, silent) {
const def = itemDef(state, itemId);
if (!def) return null;
const existing = state.inventory.find(i => i.id === itemId);
if (existing) { existing.qty += (qty || 1); existing.name = def.name; existing.icon = def.icon; existing.desc = def.desc + (itemPowerText(itemId) ? " " + itemPowerText(itemId) : ""); }
else state.inventory.push({ id: itemId, name: def.name, icon: def.icon, desc: def.desc + (itemPowerText(itemId) ? " " + itemPowerText(itemId) : ""), qty: qty || 1});
if (!silent) pushLog(state, "system", null, `🎒 獲得道具：${def.icon} ${def.name}`);
return def;
}
function removeItem(state, itemId) {
const it = state.inventory.find(i => i.id === itemId);
if (!it) return false;
it.qty -= 1;
if (it.qty <= 0) state.inventory = state.inventory.filter(i => i.id!== itemId);
return true;
}

function makeDocument(state, tpl) {
const era = eraOf(state);
migrateState(state);
const npc = tpl.npc ? npcDef(state, tpl.npc) : null;
const baseNpc = tpl.npc ? era.npcs.find(n => n.id === tpl.npc) : null;
const fromName = npc ? npc.name : tpl.from;
const fill = str => {
let out = String(str)
.replaceAll("{player}", state.player.name)
.replaceAll("{org}", state.player.org)
.replaceAll("{background}", state.player.background)
.replaceAll("{personality}", state.player.personality || "")
.replaceAll("{goals}", state.player.goals || "")
.replaceAll("{world}", state.world.name)
.replaceAll("{npc}", fromName);
if (baseNpc && npc && baseNpc.name !== npc.name) out = out.replaceAll(baseNpc.name, npc.name);
return out;
};
const jitter = 0.9 + rand(state) * 0.25;
const amount = tpl.base? Math.max(10, Math.round(tpl.base * jitter / 10) * 10): 0;
return {
id: uid("doc"), type: tpl.type, title: fill(tpl.title), from: fromName, npcId: tpl.npc,
deal: tpl.deal, amount, originalAmount: amount,
body: fill(tpl.body), terms: tpl.terms.map(fill),
status: "pending", dayReceived: state.day,
// 談判底線：收入型對方最高願付 amount*1.35；支出型對方最低願收 amount*0.65
limit: tpl.deal === "income"? Math.round(amount * 1.35): tpl.deal === "expense"? Math.round(amount * 0.65): 0,
};
}
function pendingDocs(state) { return state.documents.filter(d => d.status === "pending");}

function changeTrust(state, npcId, delta, reason) {
const st = state.npcs[npcId];
if (!st) return;
const before = st.trust;
st.trust = clamp(st.trust + delta, 0, 100);
st.mood = st.trust >= 70? "親近": st.trust >= 50? "友善": st.trust >= 35? "平靜": st.trust >= 20? "冷淡": "敵意";
if (st.trust!== before && reason) {
pushLog(state, "system", null, `${delta > 0? "💗": "💔"} ${npcDef(state, npcId).name} 好感 ${delta > 0? "+": ""}${delta}（${reason}），目前 ${st.trust}`);
}
}

function advanceTime(state, steps) {
state.period += (steps || 1);
while (state.period >= PERIODS.length) {
state.period -= PERIODS.length;
state.day += 1;
newDay(state);
}
state.player.energy = clamp(state.player.energy - 6 * (steps || 1), 0, 100);
}

function newDay(state) {
const era = eraOf(state);
pushLog(state, "chapter", null, `第 ${state.day} 天`);
state.player.energy = clamp(state.player.energy + 55, 0, 100);
state.player.health = clamp(state.player.health + 4, 0, 100);
if (state.player.passiveIncome > 0) {
state.player.money += state.player.passiveIncome;
pushLog(state, "system", null, `💰 合約被動收入入帳：+${fmt(state.player.passiveIncome)} ${era.currency}（餘額 ${fmt(state.player.money)}）`);
}
// 市況波動影響公司估值
const drift = Math.round(state.player.companyValue * (rand(state) * 0.06 - 0.025));
state.player.companyValue = Math.max(0, state.player.companyValue + drift);
if (Math.abs(drift) > state.player.companyValue * 0.02) {
pushLog(state, "system", null, drift > 0
? `📈 市況向好，「${state.player.org}」估值上升至 ${fmt(state.player.companyValue)} ${era.currency}。`
: `📉 市況低迷，「${state.player.org}」估值回落至 ${fmt(state.player.companyValue)} ${era.currency}。`);
}
// 每 2 天送來一份新文件（若待處理文件不多）
if (state.day % 2 === 0 && pendingDocs(state).length < 3) {
const used = state.documents.map(d => d.title);
const pool = era.docs.filter(d =>!used.includes(d.title));
const tpl = pool.length? pick(state, pool): pick(state, era.docs);
const doc = makeDocument(state, tpl);
state.documents.unshift(doc);
pushLog(state, "event", null, `📬 有人送來一份新文件：《${doc.title}》（來自 ${doc.from}），已放入文件匣。`, { title: "新文件送達"});
if (doc.npcId) receiveMessage(state, doc.npcId, isContractDocument(doc)
  ? `文件《${doc.title}》我送到了，你看完記得回我——簽不簽、價錢怎麼談，都可以直接傳訊息跟我說。`
  : `我傳了《${doc.title}》給你，點開就能用手機回覆我，我等你。`);
}
}

function checkQuests(state) {
const era = eraOf(state);
state.quests.forEach(q => {
if (q.done) return;
if (q.id === "q_deal") q.progress = state.player.dealsSigned;
if (q.id === "q_friend") q.progress = Math.max(...Object.values(state.npcs).map(n => n.trust));
if (q.id === "q_rep") q.progress = state.player.reputation;
if (q.id === "q_rich") q.progress = state.player.money;
if (q.progress >= q.goal) {
q.done = true;
pushLog(state, "event", null, `🎯 任務完成：《${q.title}》！獎勵：${q.rewardText}`, { title: "任務完成"});
if (q.id === "q_deal") state.player.reputation = clamp(state.player.reputation + 8, 0, 100);
if (q.id === "q_rep") state.player.passiveIncome += Math.round(era.moneyDefault * 0.01) + 20;
if (q.id === "q_rich") state.player.reputation = clamp(state.player.reputation + 15, 0, 100);
if (q.id === "q_friend") {
const giftIds = Object.keys(era.items).filter(id =>!state.inventory.find(i => i.id === id));
if (giftIds.length) addItem(state, pick(state, giftIds), 1);
}
}
});
}

function maybeEvent(state) {
if (rand(state) > 0.16) return;
const era = eraOf(state);
const ev = pick(state, era.events);
pushLog(state, "event", null, ev.text, { title: "⚡ " + ev.title});
if (ev.effect === "market_up") {
const gain = Math.round(state.player.companyValue * 0.04) + 50;
state.player.companyValue += gain;
pushLog(state, "system", null, `📈 「${state.player.org}」估值 +${fmt(gain)} ${era.currency}`);
} else if (ev.effect === "rep_up") {
state.player.reputation = clamp(state.player.reputation + 5, 0, 100);
pushLog(state, "system", null, "⭐ 聲望 +5");
} else if (ev.effect === "rep_risk") {
if (state.player.reputation >= 60) {
pushLog(state, "narrator", null, "憑著你平日累積的名聲，多數人並不相信這些流言，風波很快平息。");
} else {
state.player.reputation = clamp(state.player.reputation - 4, 0, 100);
pushLog(state, "system", null, "⭐ 聲望 -4（流言傷人，得想辦法挽回）");
}
} else if (ev.effect === "gift_item") {
const ids = Object.keys(era.items);
addItem(state, pick(state, ids), 1);
} else if (ev.effect === "tension") {
state.player.energy = clamp(state.player.energy - 5, 0, 100);
pushLog(state, "system", null, "😰 你心神不寧，精力 -5。或許該調查一下，或找人商量。");
}
}

/* ───────────────────────── 文件與談判 ───────────────────────── */
function signDocument(state, doc, signature) {
const era = eraOf(state);
if (!isContractDocument(doc)) {
  if (doc.status === "pending") doc.status = "read";
  pushLog(state, "system", null, `📱 《${doc.title}》是${doc.type}，不用簽署。點開它就能在下方用手機回覆${doc.from}。`);
  return;
}
if (doc.status!== "pending") { pushLog(state, "system", null, "這份文件已經處理過了。"); return false;}
if (!hasValidSignature(signature)) {
  pushLog(state, "system", null, `✍️ 《${doc.title}》還不能生效：請點開文件，在親筆簽名板上用手指簽名，再按「確認簽署生效」。`);
  return false;
}
if (doc.deal === "expense" && state.player.money < doc.amount) {
pushLog(state, "system", null, `⚠️ 你的金錢不足（需要 ${fmt(doc.amount)} ${era.currency}，你只有 ${fmt(state.player.money)}），無法簽署。先談判壓價，或去賺錢吧。`);
return false;
}
doc.status = "signed";
doc.signedDay = state.day;
doc.signedPeriod = PERIODS[state.period];
doc.signature = signature;
doc.signer = state.player.name;
state.negotiation = null;
const npc = npcDef(state, doc.npcId);
if (doc.deal === "income") {
state.player.money += doc.amount;
state.player.passiveIncome += Math.round(doc.amount * 0.02);
state.player.companyValue += Math.round(doc.amount * 0.5);
pushLog(state, "narrator", null, `你親手在《${doc.title}》上簽下自己的名字，筆跡清晰，蓋上印鑑，合約即刻生效。${doc.from}露出滿意的笑容，款項很快到帳。`);
pushLog(state, "system", null, `💰 入帳 +${fmt(doc.amount)} ${era.currency}（餘額 ${fmt(state.player.money)}）；每日被動收入增加。`);
} else if (doc.deal === "expense") {
state.player.money -= doc.amount;
state.player.companyValue += Math.round(doc.amount * 1.3);
state.player.passiveIncome += Math.round(doc.amount * 0.03);
pushLog(state, "narrator", null, `你親手簽下《${doc.title}》，簽名落紙、印鑑蓋下，款項劃出。雖然心疼，但這一步棋，為「${state.player.org}」打開了新的局面。`);
pushLog(state, "system", null, `💸 支出 -${fmt(doc.amount)} ${era.currency}（餘額 ${fmt(state.player.money)}）；公司估值與被動收入上升。`);
} else {
pushLog(state, "narrator", null, `你親手在《${doc.title}》上簽名落款，筆跡與印鑑俱全。這一筆，寫下的是你親手選擇的命運。`);
state.player.reputation = clamp(state.player.reputation + 3, 0, 100);
pushLog(state, "system", null, "⭐ 聲望 +3");
}
state.player.dealsSigned += 1;
if (npc) {
changeTrust(state, npc.id, 6, "合作愉快");
npcSay(state, npc, pickFresh(state, npc, [
"合作愉快。跟你做事，就是爽快。",
"好！我就知道沒看錯人。往後還請多多關照。",
"簽了就好。這一局，我們雙贏。",
]));
}
checkQuests(state);
return true;
}
/* 舊版可能已把合約結算成 signed 卻沒有簽名圖：只補上親簽，不重複入帳/扣款/好感 */
function addSignatureToDocument(state, doc, signature) {
  if (!isContractDocument(doc) || doc.status !== "signed" || hasValidSignature(doc.signature)) return false;
  if (!hasValidSignature(signature)) {
    pushLog(state, "system", null, "✍️ 請先在簽名板上親手簽名，再按「確認補簽」。");
    return false;
  }
  doc.signature = signature;
  doc.signer = state.player.name;
  if (!doc.signedDay) doc.signedDay = state.day;
  if (!doc.signedPeriod) doc.signedPeriod = PERIODS[state.period];
  pushLog(state, "system", null, `✍️ 已補上親筆簽名：《${doc.title}》簽署紀錄完整，合約維持已生效，不重複結算。`);
  return true;
}

function rejectDocument(state, doc) {
if (!isContractDocument(doc)) {
  if (doc.status === "pending") doc.status = "read";
  pushLog(state, "system", null, `📱 《${doc.title}》是${doc.type}，已標記為已讀；想回應的話，點開文件用手機回覆${doc.from}。`);
  return;
}
if (doc.status!== "pending") { pushLog(state, "system", null, "這份文件已經處理過了。"); return;}
doc.status = "rejected";
state.negotiation = null;
const npc = npcDef(state, doc.npcId);
pushLog(state, "narrator", null, `你把《${doc.title}》推了回去，態度明確——這份文件，你不簽。`);
if (npc) {
changeTrust(state, npc.id, doc.deal === "none"? -4: -8, "被拒絕");
npcSay(state, npc, pickFresh(state, npc, [
"……好，既然你心意已決，我也不強求。只是往後，怕是難再有這樣的機會。",
"你可想清楚了？錯過這村，可沒這店。",
"哼。有骨氣。咱們走著瞧。",
]));
}
checkQuests(state);
}

function startNegotiation(state, doc) {
const era = eraOf(state);
if (doc.deal === "none") {
pushLog(state, "system", null, `《${doc.title}》不是交易文件，沒有金額可談。你可以閱讀後選擇簽署或拒絕。`);
return;
}
if (doc.status!== "pending") { pushLog(state, "system", null, "這份文件已經處理過了。"); return;}
state.negotiation = { docId: doc.id, rounds: 0, patience: 4, promptCount: 0, concessions: 0 };
const npc = npcDef(state, doc.npcId);
// 把 NPC 拉到玩家所在地談判（劇情上視為對方到場）
pushLog(state, "narrator", null, `你約了${doc.from}當面談《${doc.title}》。對方準時赴約，茶盞輕響，談判開始。`);
if (npc) {
state.npcs[npc.id].met = true;
const line = doc.deal === "income"
? `《${doc.title}》我方開價 ${fmt(doc.amount)} ${era.currency}。這個價，已經很有誠意了。你若有想法，不妨直說——用說話模式告訴我你的價碼。`
: `《${doc.title}》作價 ${fmt(doc.amount)} ${era.currency}，一分不少……當然，你若真心想要，價錢也不是不能商量。用說話模式出個價我聽聽。`;
npcSay(state, npc, line);
}
pushLog(state, "system", null, "🤝 談判中：切換「說話」模式出價（例如「我出八千」），或說「成交」接受現價、「算了」結束談判。");
}

/* 玩家出價談判。回傳是否已處理。記住彼此出價、讓步幅度合理、不跳針 */
function negotiateOffer(state, amount) {
const era = eraOf(state);
const neg = state.negotiation;
if (!neg) return false;
const doc = state.documents.find(d => d.id === neg.docId);
if (!doc || doc.status!== "pending") { state.negotiation = null; return false;}
const npc = npcDef(state, doc.npcId);
neg.rounds += 1;
neg.patience = neg.patience == null ? 4 : neg.patience;
if (era.currency === "萬元" && amount >= 10000 && amount / 10000 >= doc.amount * 0.2 && amount / 10000 <= doc.amount * 3) amount = Math.round(amount / 10000);
const say = text => { if (npc) npcSay(state, npc, text);};
const convo = npc ? convoOf(state, npc.id) : null;
const sameAsLast = convo && convo.lastPlayerOffer === amount;
if (convo) convo.lastPlayerOffer = amount;
const income = doc.deal === "income";
// 對方付錢(income)：玩家開價越高越好，上限 doc.limit；玩家付錢(expense)：壓越低越好，底線 doc.limit
const favorable = income ? amount <= doc.amount : amount >= doc.amount;
const within = income ? amount <= doc.limit : amount >= doc.limit;
const gapRatio = Math.abs(amount - doc.amount) / Math.max(1, doc.amount);

if (favorable) {
  say(vpick(state, npc, {
    shrewd: [`好，就依你說的 ${fmt(amount)} ${era.currency}。簽字吧，錢三日內到帳。`, `爽快，${fmt(amount)} ${era.currency} 成交。簽字！`],
    bro: [`成了！${fmt(amount)} ${era.currency}，簽！今晚慶功！`],
    default: [`好，就依你說的 ${fmt(amount)} ${era.currency}。簽字吧。`],
  }));
  doc.amount = amount;
  pushLog(state, "system", null, `🤝 達成共識：${fmt(amount)} ${era.currency}。點文件按「簽署」即可成交。`);
  state.negotiation = null;
  return true;
}
if (within) {
  // 讓步幅度：第一輪靠攏四成、第二輪七成、第三輪或差距夠小就接受
  const pull = neg.rounds >= 3 ? 1 : neg.rounds === 2 ? 0.7 : 0.4;
  const counter = Math.round((doc.amount + (amount - doc.amount) * pull) / 10) * 10;
  if (pull >= 1 || gapRatio < 0.08) {
    say(vpick(state, npc, {
      shrewd: [`……行吧，${fmt(amount)} ${era.currency}，就當交你這個朋友。簽字，別讓我後悔。`,
        `好，${fmt(amount)} ${era.currency}，我認了。你把事做成，就是對我最好的回報。簽！`],
      sly: [`嘖，${fmt(amount)} ${era.currency}……算你狠。簽吧，往後的日子還長著呢。`],
      formal: [`好，就依 ${fmt(amount)} ${era.currency}。我這就準備簽署文件。`],
      default: [`行，${fmt(amount)} ${era.currency} 就這麼定。簽字吧！`],
    }));
    doc.amount = amount;
    changeTrust(state, npc.id, 3, "談判讓步");
    pushLog(state, "system", null, `🤝 談判成功！價格談到 ${fmt(amount)} ${era.currency}（原價 ${fmt(doc.originalAmount)}）。點文件按「簽署」成交。`);
    state.negotiation = null;
  } else {
    const prev = doc.amount;
    doc.amount = counter;
    neg.lastNpcOffer = counter;
    say(vpick(state, npc, {
      shrewd: [
        sameAsLast ? `你剛才也是出 ${fmt(amount)}，我聽見了。這樣，我從 ${fmt(prev)} 退到 ${fmt(counter)} ${era.currency}，你也往我這邊走一步，我們就成了。`
          : `${fmt(amount)}？胃口不小，但我欣賞敢開口的人。我退一步：${fmt(counter)} ${era.currency}。你再想想，這已經很有誠意了。`,
        `${fmt(amount)} 我接不住，但 ${fmt(counter)} ${era.currency} 我可以。你點頭，今天就簽。`,
      ],
      sly: [`${fmt(amount)}？呵，你倒是敢喊。${fmt(counter)} ${era.currency}，這是我的還價，別太貪心。`],
      formal: [`${fmt(amount)} 超出我的權限了。我能做到的是 ${fmt(counter)} ${era.currency}，請您考慮。`],
      elder: [`年輕人，${fmt(amount)} 太過了。老夫退一步，${fmt(counter)} ${era.currency}，如何？`],
      default: [`${fmt(amount)} 有點${income ? "高" : "低"}了。這樣，${fmt(counter)} ${era.currency}，我再退一步，你也別再${income ? "加" : "壓"}了。`],
    }));
    pushLog(state, "system", null, `🤝 對方還價 ${fmt(counter)} ${era.currency}。你可以接受（說「成交」）、再出價，或簽署文件以現價成交。`);
  }
  return true;
}
// 遠超底線：先亮出接近底線的還價，重複獅子大開口就離席
neg.patience--;
changeTrust(state, npc.id, -4, "出價太離譜");
if (neg.patience <= 0) {
  say(vpick(state, npc, {
    shrewd: [`${fmt(amount)}？我讓了又讓，你還是這個數。這生意今天談不成了，文件你留著，想通了再找我。`],
    sly: ["呵，你根本沒誠意談。告辭，咱們改天再會。"],
    default: ["這個價我真的沒辦法。先這樣吧，你想通了再來找我。"],
  }));
  state.negotiation = null;
  pushLog(state, "system", null, "🤝 對方離席，談判中斷。文件仍在，可重新約談。");
  return true;
}
const firm = income ? Math.round(doc.limit * 0.97 / 10) * 10 : Math.round(doc.limit * 1.03 / 10) * 10;
const prevAmt = doc.amount;
doc.amount = income ? Math.max(doc.amount, firm) : Math.min(doc.amount, firm);
neg.lastNpcOffer = doc.amount;
say(vpick(state, npc, {
  shrewd: [
    sameAsLast ? `又是 ${fmt(amount)}，你這是不打算讓了？我的極限在 ${fmt(doc.amount)} ${era.currency} 附近，超過這個數，我寧可不投。你再想想。`
      : `${fmt(amount)}？！你這是獅子大開口。我把話放這：${fmt(doc.amount)} ${era.currency} 是我能到的極限附近，再高，免談。你降下來，我們還有得談。`,
    `${fmt(amount)} 不可能，我的底線就在那裡。${fmt(doc.amount)} ${era.currency}，這是我最後的誠意，你掂量掂量。`,
  ],
  sly: [`${fmt(amount)}？你當我冤大頭啊。${fmt(doc.amount)} ${era.currency}，愛要不要。`],
  formal: [`${fmt(amount)} 遠超授權範圍。我最多能做到 ${fmt(doc.amount)} ${era.currency}，請您理解。`],
  default: [`${fmt(amount)} 太離譜了。我的底線在 ${fmt(doc.amount)} ${era.currency} 附近，你把價格${income ? "降" : "提"}下來，我們再談。`],
}));
pushLog(state, "system", null, `⚠️ 出價遠${income ? "超" : "低於"}對方底線，對方亮出極限 ${fmt(doc.amount)} ${era.currency}。把價格${income ? "降" : "提"}下來再試。`);
return true;
}

/* ───────────────────────── 道具（強力、用途明確） ─────────────────────────
   每件道具都有看得見的大效果：大筆金錢／聲望躍升／全恢復／情報＋談判籌碼／
   好感大漲／被動收入。信物類保留但每天只能發揮一次，避免無限刷。 */
const ITEM_POWER = {
  jade:{power:"效果：聲望+18、在場好感+12，談判中亮出可壓對方底線",rep:18,trust:12,leverage:true},
  scroll:{power:"效果：健康與精力全恢復、聲望+6",full:true,rep:6},
  token:{power:"效果：聲望+20、調動人手得情報，談判籌碼",rep:20,secret:true,leverage:true},
  herb:{power:"效果：健康全恢復、精力+40（或賣出大價錢）",full:true,energy:40,moneyMul:0.35},
  silver:{power:"效果：兌現大筆銀子（約起始資金 60%）",moneyMul:0.6},
  letter_item:{power:"效果：掌握關鍵秘密＋談判籌碼，聲望+12",secret:true,rep:12,leverage:true},
  wine:{power:"效果：在場全員好感+18、精力恢復",trustAll:18,energy:25},
  phone:{power:"效果：人脈全開——全員好感+6、聲望+10、得情報",trustAll:6,rep:10,secret:true},
  key:{power:"效果：回家好好休息，健康精力全恢復",full:true},
  contract_file:{power:"效果：發現有利條款——談判籌碼＋聲望+12",secret:true,rep:12,leverage:true},
  coffee_card:{power:"效果：請客談事，在場全員好感+16",trustAll:16,energy:15},
  lottery:{power:"效果：中大獎！約起始資金 80%",moneyMul:0.8},
  usb:{power:"效果：關鍵證據——聲望+18、談判必勝籌碼、得秘密",rep:18,secret:true,leverage:true},
  seal:{power:"效果：公章一蓋，聲望+20、公司估值大漲，談判籌碼",rep:20,valueMul:0.25,leverage:true},
  report:{power:"效果：看穿財務貓膩——得秘密＋談判籌碼，聲望+12",secret:true,rep:12,leverage:true},
  shares:{power:"效果：話語權大增，聲望+25、被動收入提升",rep:25,passiveMul:0.03},
  wine2:{power:"效果：會所破冰，在場全員好感+18",trustAll:18},
  cash:{power:"效果：海外資金到帳，約起始資金 70%",moneyMul:0.7},
  evidence:{power:"效果：翻盤證據——得秘密、聲望+18、談判籌碼",secret:true,rep:18,leverage:true},
  sword:{power:"效果：劍光震懾，聲望+18、在場好感+8",rep:18,trust:8},
  map:{power:"效果：找到寶藏線索——得秘密＋一筆橫財",secret:true,moneyMul:0.3},
  manual:{power:"效果：功力大進，健康精力全恢復、聲望+12",full:true,rep:12},
  pill:{power:"效果：療傷聖藥，健康精力全恢復",full:true},
  silver2:{power:"效果：兌現酬金，約起始資金 60%",moneyMul:0.6},
  wine3:{power:"效果：江湖豪氣，在場全員好感+18、精力恢復",trustAll:18,energy:25},
};
function itemPowerText(itemId){ const pw=ITEM_POWER[itemId]; return pw?pw.power:""; }
function revealSecret(state){
  const unmet=allNpcs(state).filter(n=>!state.flags["secret_"+n.id]);
  if(unmet.length){ const n=pick(state,unmet); state.flags["secret_"+n.id]=true;
    pushLog(state,"event",null,`🔍 你掌握了${n.name}的秘密：${n.secret}`,{title:"掌握關鍵情報"}); return n; }
  pushLog(state,"system",null,"🔍 你手上的情報已足以看清全局，沒人敢小看你。"); return null;
}
function useItem(state, itemId) {
const era = eraOf(state);
const inv = state.inventory.find(i => i.id === itemId);
const def = itemDef(state, itemId);
if (!inv ||!def) { pushLog(state, "system", null, "你沒有這個道具。"); return;}
const keepers = ["jade", "token", "key", "phone", "seal", "sword"];
const pw = ITEM_POWER[itemId] || {};
if (keepers.includes(itemId)) {
  const flag = "keeper_" + itemId + "_day";
  if (state.flags[flag] === state.day) {
    pushLog(state, "system", null, `「${def.name}」今天已經發揮過作用了，明天再用吧。（信物每天可用一次）`);
    return;
  }
  state.flags[flag] = state.day;
}
pushLog(state, "narrator", null, def.useText);
const p = state.player;
const gains = [];
if (pw.full) { p.health = 100; p.energy = 100; gains.push("❤️ 健康與 ⚡ 精力全恢復"); }
if (pw.energy && !pw.full) { p.energy = clamp(p.energy + pw.energy, 0, 100); gains.push(`⚡ 精力 +${pw.energy}`); }
if (pw.rep) { p.reputation = clamp(p.reputation + pw.rep, 0, 100); gains.push(`⭐ 聲望 +${pw.rep}（目前 ${p.reputation}）`); }
if (pw.moneyMul) { const gain = Math.max(def.value||0, Math.round(era.moneyDefault * pw.moneyMul));
  p.money += gain; gains.push(`💰 +${fmt(gain)} ${era.currency}（餘額 ${fmt(p.money)}）`); }
if (pw.valueMul) { const gain = Math.round(Math.max(p.companyValue, era.moneyDefault) * pw.valueMul);
  p.companyValue += gain; gains.push(`🏢 「${p.org}」估值 +${fmt(gain)}`); }
if (pw.passiveMul) { const gain = Math.max(20, Math.round(era.moneyDefault * pw.passiveMul));
  p.passiveIncome += gain; gains.push(`🔁 每日被動收入 +${fmt(gain)}`); }
if (pw.trustAll) { const here = presentNpcs(state);
  if (here.length) here.forEach(n => changeTrust(state, n.id, pw.trustAll, "道具加持"));
  else { allNpcs(state).slice(0,3).forEach(n => changeTrust(state, n.id, Math.round(pw.trustAll/2), "名聲遠播")); }
  gains.push(`💗 好感大幅上升`); }
if (pw.trust) { const here = presentNpcs(state);
  if (here.length) changeTrust(state, here[0].id, pw.trust, "信物震懾");
  gains.push(`💗 在場人物好感 +${pw.trust}`); }
if (pw.secret) revealSecret(state);
if (pw.leverage) {
  state.flags.leverage = (state.flags.leverage || 0) + 1;
  if (state.negotiation) {
    const doc = state.documents.find(d => d.id === state.negotiation.docId);
    if (doc && doc.deal !== "none") {
      // 談判中亮籌碼：對方底線直接往你有利方向移動 15%
      doc.limit = doc.deal === "income" ? Math.round(doc.limit * 1.15) : Math.round(doc.limit * 0.85);
      const npc = npcDef(state, doc.npcId);
      if (npc) npcSay(state, npc, "……你手裡居然有這個。好吧，價錢我們可以再談，我退一步。");
      changeTrust(state, doc.npcId, 4, "見識你的籌碼");
    }
  }
  gains.push("🃏 獲得談判籌碼（談判時亮出，對方底線退讓）");
}
// 舊 effect 欄位保底（新道具未登錄 ITEM_POWER 時）
if (!ITEM_POWER[itemId]) {
  if (def.effect === "health") p.health = clamp(p.health + def.value, 0, 100);
  else if (def.effect === "energy") p.energy = clamp(p.energy + def.value, 0, 100);
  else if (def.effect === "rep") p.reputation = clamp(p.reputation + def.value, 0, 100);
  else if (def.effect === "money") p.money += def.value;
  else if (def.effect === "secret") revealSecret(state);
  gains.push("✨ 道具生效");
}
if (gains.length) pushLog(state, "system", null, gains.join("；"));
if (!keepers.includes(itemId)) removeItem(state, itemId);
checkQuests(state);
}

function giveItem(state, itemId, npc) {
const inv = state.inventory.find(i => i.id === itemId);
if (!inv) { pushLog(state, "system", null, "你沒有這個道具。"); return;}
removeItem(state, itemId);
pushLog(state, "narrator", null, `你把「${inv.name}」遞給${npc.name}。`);
const gain = 18 + Math.floor(rand(state) * 10);
changeTrust(state, npc.id, gain, "收到禮物");
npcSay(state, npc, pickFresh(state, npc, [
"這……太貴重了。我收下，心意我記住了。",
"你有心了。往後有事，儘管開口。",
"哎呀，這怎麼好意思。那我就不客氣了，謝謝你。",
]));
checkQuests(state);
}

/* ───────────────────────── 自動場景 + 自動人物（說到哪、演到哪） ─────────────────────────
   玩家行動/台詞提到去某個地方（去海邊、前往夜市、場景換到醫院、我朋友家…）
   就自動建立/切換場景；提到遇到新人物（遇到一個叫小明的人、我朋友阿哲、
   我的秘書來了…）就自動建立 NPC 進人物關係與訊息串。手動新增人物也走同一套。
   全部存在 state.customLocations / state.customNpcs，隨本機+雲端存檔同步。 */
const SCENE_PROFILES = [
  [/海邊|海灘|沙灘|海島|海港|碼頭/, "🏖️", "海風帶著鹹味吹來，浪花一波波拍打岸邊，遠處漁船點著燈。腳下是細軟的沙，整個人都鬆了下來。"],
  [/夜市|市集|市場|菜市場/, "🏮", "攤位一字排開，燈泡串成星河，烤肉香、叫賣聲與人潮把夜晚烘得熱鬧滾燙。"],
  [/醫院|診所|急診|病房/, "🏥", "消毒水味淡淡的，走廊燈光明亮而安靜，偶爾傳來推床與低聲交談。空氣裡有一種屏息的緊張。"],
  [/學校|校園|教室|大學|高中|圖書館/, "🎓", "梧桐道上光影斑駁，教室裡傳出讀書聲，操場邊有人在打球，青春的氣息撲面而來。"],
  [/公司|辦公室|會議室|工作室|集團|寫字樓/, "🏢", "落地窗外是城市天際線，鍵盤聲與電話聲此起彼落，白板上寫滿了這一季的目標。"],
  [/餐廳|飯店|小吃|麵店|火鍋|燒烤|咖啡|茶館|酒樓/, "🍽️", "熱氣與香氣一起升騰，杯盤輕響，鄰桌的笑聲傳來，正是說話談心的好地方。"],
  [/公園|花園|草原|森林|山上|山頂|湖邊|河邊|溪邊|溫泉/, "🌿", "草木清香，風從樹梢間穿過，遠處水光粼粼。城市的喧囂被留在身後，心也跟著靜下來。"],
  [/機場|車站|高鐵|捷運|碼頭|港口/, "🚉", "人潮拖著行李匆匆而過，廣播聲一遍遍響起，離別與重逢在這裡同時發生。"],
  [/酒吧|夜店|KTV|會所|俱樂部/, "🥂", "燈光迷離，音樂低沉，酒杯碰撞的聲音清脆。有些話，只適合在這種地方說。"],
  [/商場|百貨|購物|超市|便利店|商店|店裡/, "🛍️", "櫥窗明亮，人來人往，新品與促銷的牌子琳瑯滿目，空氣裡都是熱鬧的氣息。"],
  [/健身房|球場|體育館|游泳池/, "🏋️", "器械碰撞聲與汗水的味道，鏡子裡映著努力的身影，節奏感十足。"],
  [/寺|廟|教堂|道觀/, "🛕", "鐘聲悠遠，香煙裊裊，來往的人都放輕了腳步，心裡的話也變得格外清晰。"],
  [/他家|她家|朋友家|同學家|老家|家裡|住所|公寓|別墅|豪宅|宿舍|房間|客廳|廚房|臥室/, "🏠", "推門進去，生活的氣息撲面而來：沙發、茶几、沒收完的東西，還有主人招呼你坐下的聲音。"],
  [/機場|旅館|酒店|民宿|客棧/, "🛏️", "大廳燈火通明，前台笑著遞上房卡，行李箱輪子在地毯上輕輕滾過。"],
  [/工廠|倉庫|工地|碼頭倉庫/, "🏭", "機器轟鳴，貨物堆積如山，工人們忙進忙出，空氣裡有鐵與汗的味道。"],
  [/警察局|派出所|法院|律師事務所/, "⚖️", "氣氛嚴肅，文件與印章擺得整整齊齊，每一句話都要想清楚再說。"],
];
function sceneProfile(state, name) {
  for (const [re, icon, desc] of SCENE_PROFILES) if (re.test(name)) return { icon, desc };
  const eraFlavor = {
    ancient: "青石板路、飛簷燈籠，來往的人衣袂飄飄，空氣裡有檀香與市井的味道。",
    wuxia: "江湖氣息撲面而來，刀劍與酒香並存，來往的人眼神裡都藏著故事。",
    business: "燈光與玻璃幕牆映出城市的繁華，來往的人步履匆匆，話裡都藏著分寸。",
    modern: "城市的日常在這裡展開：燈光、人聲與生活的煙火氣，熟悉又讓人安心。",
  };
  return { icon: "📍", desc: `你來到${name}。${eraFlavor[state.eraId] || eraFlavor.modern}新的場景就此展開，故事往這裡繼續。` };
}
function cleanSceneName(raw) {
  let n = cleanText(raw, 20)
    .replace(/^(那個|那間|那家|一個|一間|一家|某個|我的|我們|咱們|你|我|他|她)+/, m => /他|她/.test(m) && /家/.test(raw) ? m : "")
    .replace(/(那邊|那裡|這邊|這裡|裡面|裡頭|門口|附近|一趟|一下|吧|了|啦|喔|哦|啊)+$/, "")
    .replace(/[，。！？、；：「」『』（）\s]+$/g, "").trim();
  return n;
}
const SCENE_STOP = /^(那裡|這裡|那邊|這邊|外面|裡面|樓上|樓下|前面|後面|旁邊|對面|回家|休息|睡覺|工作|吃飯|開會|上課|買東西|逛逛|走走|看看|一下|一趟|哪裡|什麼地方|那|這|他|她|你|我)$/;
function findOrCreateLocation(state, rawName) {
  const name = cleanSceneName(rawName);
  if (!name || name.length < 2 || SCENE_STOP.test(name)) return null;
  const existing = allLocations(state).find(l =>
    l.name === name || l.name.includes(name) || name.includes(l.name.replace(/你的|／.*$/g, "")) ||
    (l.keywords || []).some(k => k === name));
  if (existing) return { loc: existing, created: false };
  const prof = sceneProfile(state, name);
  const loc = { id: uid("loc"), name, icon: prof.icon, desc: prof.desc, keywords: [name], custom: true, auto: true };
  state.customLocations.push(loc);
  return { loc, created: true };
}
function parseSceneName(text) {
  const t = String(text || "");
  // 疑問/未來約定（週末去海邊嗎？）不立刻切場景；說現在去才切
  if (/(嗎[？?]|要不要|想不想|明天|後天|週末|下次|改天|以後|將來)/.test(t) && !/(現在|立刻|馬上|直接|出發|切換|換到)/.test(t)) return null;
  const patterns = [
    /(?:場景|畫面|地點)?(?:切換到|換到|跳到|轉到|移到)\s*([^\s，。！？、；：]{2,14})/,
    /(?:我要|我想|我們|咱們|我|你|他|她)?(?:現在|立刻|馬上|先|直接|一起)?(?:出發去|趕去|前往|去到|來到|回到|走進|進入|抵達|搬到|約在|去|到)\s*([^\s，。！？、；：]{2,16})/,
    /^(?:我在|我們在|人在)\s*([^\s，。！？、；：]{2,14})/,
    /(?:在|於)\s*([^\s，。！？、；：]{2,12}?)(?:散步|等你|等我|見面|碰面|集合|吃飯|喝咖啡|開會|上課|休息|睡覺|住下|過夜)/,
  ];
  for (const re of patterns) {
    const m = t.match(re);
    if (!m) continue;
    let name = m[1]
      .split(/(?:找|見|跟|和|與|把|買|吃|看|逛|辦|處理|開會|上課|休息|睡覺|散步|然後|之後|再|就|的時候|時|，|。)/)[0]
      .replace(/(開會|上班|上課|工作|休息|睡覺|吃飯|喝咖啡|散步|逛街|買東西)$/, "");
    // 「去公司開會」→公司；「去他家吃飯」→他家；「去海邊」→海邊
    name = cleanSceneName(name);
    if (name && name.length >= 2 && !SCENE_STOP.test(name) &&
        !/^(找|見|看|買|吃|喝|辦|處理|開|上|休息|睡覺|工作|逛|走|玩|說|問|拿|給|送|打|做)/.test(name))
      return name;
  }
  return null;
}

const ROLE_WORDS = ["女朋友", "男朋友", "未婚妻", "未婚夫", "妻子", "丈夫", "老婆", "老公", "妹妹", "弟弟", "姐姐", "哥哥",
  "媽媽", "爸爸", "母親", "父親", "奶奶", "爺爺", "秘書", "保鑣", "司機", "管家", "助理", "朋友", "同學", "同事",
  "老闆", "上司", "老師", "醫生", "護士", "警察", "律師", "記者", "鄰居", "青梅竹馬", "死黨", "合夥人", "對手", "仇人",
  "師父", "徒弟", "掌櫃", "侍衛", "丫鬟", "管事", "大夫", "劍客", "俠客", "商人", "店員", "服務生", "陌生人"];
const NAME_STOP = new Set(["一個", "一位", "那個", "這個", "有人", "大家", "我們", "你們", "他們", "自己", "對方", "別人",
  "今天", "明天", "昨天", "現在", "剛才", "時候", "地方", "東西", "事情", "公司", "學校", "醫院", "海邊", "夜市",
  "朋友", "秘書", "保鑣", "陌生", "年輕", "漂亮", "帥氣", "神秘", "奇怪", "熟悉", "重要", "關鍵", "新來"]);
function validPersonName(state, name) {
  if (!name || !/^[\u4e00-\u9fff]{2,4}$/.test(name)) return false;
  if (NAME_STOP.has(name) || name === state.player.name) return false;
  if (ROLE_WORDS.includes(name)) return false;
  if (/(公司|學校|醫院|海邊|夜市|市場|餐廳|公園|商場|機場|車站|家裡|房間|地方|時候|東西|事情)$/.test(name)) return false;
  return true;
}
function inferRelationship(text, role) {
  const t = text + " " + (role || "");
  for (const r of ROLE_WORDS) if (t.includes(r)) return r === "陌生人" ? "剛認識的人" : r;
  if (/青梅|竹馬/.test(t)) return "青梅竹馬";
  if (/喜歡|心上人|暗戀/.test(t)) return "心上人";
  return "剛認識的人";
}
function defaultTrustFor(rel) {
  if (/女朋友|男朋友|未婚|妻子|丈夫|老婆|老公|青梅|心上人/.test(rel)) return 78;
  if (/朋友|死黨|同學|妹妹|弟弟|姐姐|哥哥|媽媽|爸爸|母親|父親/.test(rel)) return 66;
  if (/秘書|保鑣|司機|管家|助理|合夥人|侍衛|丫鬟/.test(rel)) return 70;
  if (/對手|仇人/.test(rel)) return 28;
  return 48;
}
function personalityFor(name, text) {
  const t = String(text || "");
  if (/溫柔|溫婉|體貼|善良/.test(t)) return "溫柔體貼";
  if (/高冷|冷淡|冷漠|冰山/.test(t)) return "高冷寡言";
  if (/活潑|開朗|熱情|豪爽/.test(t)) return "活潑開朗";
  if (/陰險|狡猾|心機|神秘/.test(t)) return "深藏不露";
  if (/強勢|霸道|威嚴|嚴厲/.test(t)) return "強勢果斷";
  if (/忠誠|忠心|可靠/.test(t)) return "忠誠可靠";
  const pool = ["溫和沉穩", "活潑開朗", "心思細膩", "爽朗大方", "沉穩內斂", "機靈聰慧"];
  let h = 0; for (const ch of name) h += ch.charCodeAt(0);
  return pool[h % pool.length];
}
function secretFor(name, rel, role) {
  if (/秘書|助理/.test(rel + role)) return `${name}手裡握著一份關鍵行程與文件備份，關鍵時刻能救你一命。`;
  if (/保鑣|侍衛/.test(rel + role)) return `${name}其實一直在暗中調查是誰在盯著你，已經有了眉目。`;
  if (/女朋友|男朋友|未婚|青梅|心上人/.test(rel)) return `${name}一直默默記著你說過的每一句話，也為你準備了一個驚喜。`;
  if (/朋友|死黨|同學/.test(rel)) return `${name}知道你一個不為人知的小秘密，但從來沒有說出去。`;
  if (/對手|仇人/.test(rel)) return `${name}表面與你作對，私下卻在查真正幕後黑手的線索。`;
  return `${name}來歷不簡單，身上藏著一個與你有關的秘密，熟了之後才會說。`;
}
function addCustomNpc(state, spec, opts) {
  opts = opts || {};
  spec = spec || {};
  const name = cleanText(spec.name, 30);
  if (!name) return null;
  const existing = allNpcs(state).find(n => n.name === name);
  if (existing) {
    if (!state.npcs[existing.id]) state.npcs[existing.id] = { trust: existing.trust || 50, met: true, mood: "平靜" };
    state.npcs[existing.id].met = true;
    return { npc: existing, created: false };
  }
  const rel = cleanText(spec.relationship, 200) || inferRelationship(spec.context || "", spec.role);
  const role = cleanText(spec.role, 200) || (rel === "剛認識的人" ? "剛結識的人物" : `你的${rel}`);
  const trust = spec.trust != null ? clamp(Math.round(Number(spec.trust) || 0), 0, 100)
    : spec.affection != null ? clamp(Math.round(Number(spec.affection) || 0), 0, 100) : defaultTrustFor(rel);
  const locId = spec.location && allLocations(state).some(l => l.id === spec.location) ? spec.location : state.locationId;
  const npc = {
    id: uid("npc"), name, role, location: locId,
    personality: cleanText(spec.personality, 500) || personalityFor(name, spec.context),
    relationship: rel, appearance: cleanText(spec.appearance, 500),
    goals: cleanText(spec.goals, 500),
    secret: cleanText(spec.secret, 1000) || secretFor(name, rel, role),
    trust, avatar: name[0], custom: true, auto: !!opts.auto,
    canSpeak: spec.canSpeak != null ? !!spec.canSpeak : true,
    eraId: state.eraId, encounteredAt: opts.auto ? locId : null,
    placedByUser: !!spec.placedByUser,
    greet: [
      `你好，我是${name}。${role}，以後還請多指教。`,
      `${name}看著你，笑了笑：「來了？正等你呢。」`,
      `我是${name}。咱們是${rel}，有話直說就好。`,
    ],
  };
  state.customNpcs.push(npc);
  state.npcs[npc.id] = { trust, met: true, mood: "平靜" };
  ensureThreads(state);
  if (!opts.silent) pushLog(state, "system", null,
    `👤 新人物加入：${name}（${role}，與你的關係：${rel}，好感 ${trust}）。已加入人物關係與訊息，可以直接跟他／她說話或傳訊息。`);
  return { npc: npcDef(state, npc.id), created: true };
}
function deleteCustomNpc(state, id) {
  const idx = (state.customNpcs || []).findIndex(n => n.id === id);
  if (idx < 0) return false;
  const [removed] = state.customNpcs.splice(idx, 1);
  delete state.npcs[id];
  if (state.threads) delete state.threads[id];
  if (state.npcPersonas) delete state.npcPersonas[id];
  (state.documents || []).forEach(d => { if (d.npcId === id) d.npcId = null; });
  pushLog(state, "system", null, `👤 已刪除人物：${removed.name}。`);
  return true;
}
const GENERATED_NAMES = ["阿哲", "小琳", "子豪", "美玲", "建國", "雅婷", "志強", "欣怡", "俊傑", "淑芬", "浩然", "雨桐"];
function parseCharacterSpecs(state, text) {
  const t = String(text || "");
  const specs = [];
  const seen = new Set();
  const push = (name, context) => {
    name = cleanText(name, 30).replace(/^(一個|一位|那個|這位|叫|名叫)/, "")
      .replace(/^(我的|我|朋友|同學|同事|死黨|秘書|保鑣|助理|司機|管家|女朋友|男朋友)+/, "")
      .replace(/(的朋友|的同學|的同事|的男人|的女人|的女孩|的男孩|的人|走進來|走進|走過來|推門進來|出現了|來了|到了|朋友|同學|同事)+$/, "");
    if (/(來了|走進|走過|出現|朋友|秘書|保鑣|我的|一個|一位|遇到|看見)/.test(name)) return;
    if (!validPersonName(state, name) || seen.has(name)) return;
    if (allNpcs(state).some(n => n.name === name)) { seen.add(name); return; }
    seen.add(name);
    const rel = inferRelationship(context || t, "");
    specs.push({ name, relationship: rel, role: rel === "剛認識的人" ? undefined : `你的${rel}`, context: t });
  };
  let m;
  const patterns = [
    /(?:遇到|碰到|撞見|看見|見到|認識了?|結識了?)(?:一個|一位|那個|這位)?(?:叫|名叫|叫做)?\s*([\u4e00-\u9fff]{2,3}?)(?:的人|的男人|的女人|的女孩|的男孩|的朋友|，|。|！|？|\s|$)/g,
    /(?:一個|一位)(?:叫|名叫|叫做)\s*([\u4e00-\u9fff]{2,3}?)(?:的人|的男人|的女人|的女孩|的男孩|，|。|！|？|\s|$)/g,
    /(?:我|我的)(?:朋友|同學|同事|死黨|女朋友|男朋友|未婚妻|未婚夫|妹妹|弟弟|姐姐|哥哥|秘書|保鑣|助理|司機|管家)\s*([\u4e00-\u9fff]{2,3}?)(?:走進來|走過來|來了|到了|出現了|，|。|！|？|\s|$)/g,
    /([\u4e00-\u9fff]{2,4})(?:是我|是我的)(?:朋友|同學|同事|死黨|女朋友|男朋友|未婚妻|未婚夫|妹妹|弟弟|姐姐|哥哥|秘書|保鑣|助理|司機|管家|青梅竹馬)/g,
    /(?:叫|請|讓|把)\s*([\u4e00-\u9fff]{2,3}?)(?:來|過來|進來|叫來)/g,
    /(?:^|[，。！？、\s])([\u4e00-\u9fff]{2,3}?)(?:走進來|走過來|出現了|來了|到了|站在門口|推門進來)/g,
  ];
  for (const re of patterns) { while ((m = re.exec(t))) push(m[1], t); }
  // 只有角色、沒有名字：遇到一位秘書 / 我的保鑣來了 / 一個保鑣走過來
  if (!specs.length) {
    const roleMatch = t.match(/(?:遇到|碰到|看見|見到|來了?|出現|我的|我|一個|一位)\s*(秘書|保鑣|司機|管家|助理|醫生|護士|警察|律師|記者|鄰居|老師|店員|服務生|陌生人|劍客|侍衛|丫鬟)/);
    if (roleMatch && /(遇到|碰到|看見|見到|來了|出現|走過來|走進來|我的|一個|一位)/.test(t)) {
      const role = roleMatch[1];
      const already = allNpcs(state).find(n => (n.role || "").includes(role) || n.relationship === role);
      if (!already) {
        const name = GENERATED_NAMES.find(n => !allNpcs(state).some(x => x.name === n)) || "阿哲";
        specs.push({ name, relationship: role === "陌生人" ? "剛認識的人" : role, role: `你的${role}`, context: t });
      }
    }
  }
  return specs;
}
/* 從一句話偵測場景 + 人物。場景跳換先詢問用戶，確認才切換（opts.sceneConfirmed 時直接切，
   例如用戶親手點快捷按鈕前往）。回傳 {loc, createdLocation, added, moved, pending} */
function companionIdsFromText(state, text) {
  if (!/(帶著|帶|跟|和|與|約|一起|陪)/.test(text)) return [];
  return allNpcs(state).filter(n => text.includes(n.name)).map(n => n.id);
}
function autoWorldFromText(state, text, opts) {
  opts = opts || {};
  const result = { loc: null, createdLocation: false, added: [], moved: false, pending: null };
  const sceneName = opts.noScene ? null : parseSceneName(text);
  let targetLoc = null;
  if (sceneName) {
    const found = findOrCreateLocation(state, sceneName);
    if (found) { targetLoc = found.loc; result.createdLocation = found.created; result.loc = found.loc; }
  }
  const specs = opts.noCharacters ? [] : parseCharacterSpecs(state, text);
  const companions = companionIdsFromText(state, text);
  if (targetLoc && targetLoc.id !== state.locationId && !opts.sceneConfirmed) {
    state.pendingScene = { locId: targetLoc.id, name: targetLoc.name, specs, companionIds: companions, sourceText: String(text || "") };
    result.pending = state.pendingScene;
    pushLog(state, "system", null, `📍 要前往「${targetLoc.name}」嗎？按下方「確認前往」才會跳換場景，取消就留在這裡繼續。`);
    return result;
  }
  specs.forEach(spec => {
    const r = addCustomNpc(state, Object.assign({}, spec, { location: targetLoc ? targetLoc.id : state.locationId }), { auto: true });
    if (r && r.created) result.added.push(r.npc);
  });
  if (targetLoc && targetLoc.id !== state.locationId) {
    state.companions = companions;
    travelTo(state, targetLoc);
    result.moved = true;
  } else if (result.added.length) {
    result.added.forEach(n => npcSay(state, n, pick(state, n.greet)));
  }
  return result;
}
/* 用戶回答場景詢問：確認才跳換並把該場景遇到的人物加入；取消留在原地 */
function confirmSceneTravel(state, accept) {
  const pending = state.pendingScene;
  if (!pending) return false;
  state.pendingScene = null;
  if (!accept) {
    pushLog(state, "narrator", null, `你決定先不去「${pending.name}」，留在${locationDef(state, state.locationId).name}，故事在這裡繼續。`);
    return false;
  }
  const loc = locationDef(state, pending.locId);
  (pending.specs || []).forEach(spec => addCustomNpc(state, Object.assign({}, spec, { location: loc.id }), { auto: true }));
  state.companions = pending.companionIds || [];
  travelTo(state, loc);
  return true;
}


/* ───────────────────────── 移動與場景 ───────────────────────── */
function travelTo(state, loc) {
state.locationId = loc.id;
pushLog(state, "narrator", null, `你來到${loc.name}。${loc.desc}`);
const here = presentNpcs(state);
if (here.length) {
here.forEach(n => { state.npcs[n.id].met = true;});
const n = here[0];
const tone = npcCanSpeak(n) ? npcTone(state, n) : "";
npcSay(state, n, (tone ? tone + " " : "") + pick(state, n.greet));
} else {
pushLog(state, "narrator", null, "這裡暫時沒有其他人，正好讓你靜下心來想想下一步。");
}
}

function lookAround(state) {
const loc = locationDef(state, state.locationId);
pushLog(state, "narrator", null, `${loc.desc}`);
presentNpcs(state).forEach(n => { state.npcs[n.id].met = true; });
const docs = pendingDocs(state);
if (docs.length) pushLog(state, "system", null, `🗂️ 待處理文件：${docs.map(d => `《${d.title}》`).join("、")}`);
pushLog(state, "system", null, `📍 可前往：${allLocations(state).filter(l => l.id!== loc.id).map(l => l.name).join("、")}`);
}

function investigate(state) {
const era = eraOf(state);
const roll = rand(state);
if (roll < 0.38) {
const ids = Object.keys(era.items);
const id = pick(state, ids);
pushLog(state, "narrator", null, pick(state, [
"你仔細翻找，忽然指尖觸到一個硬物——",
"你四處查看，在不起眼的角落發現了東西。",
"你留心觀察周遭，果然有所收穫。",
]));
addItem(state, id, 1);
} else if (roll < 0.58) {
const pool = era.docs;
const doc = makeDocument(state, pick(state, pool));
state.documents.unshift(doc);
pushLog(state, "narrator", null, `你在桌案／信箱裡發現一份文件：《${doc.title}》（來自 ${doc.from}），已收入文件匣。`);
} else if (roll < 0.8) {
const unmet = allNpcs(state).filter(n =>!state.flags["secret_" + n.id]);
if (unmet.length) {
const n = pick(state, unmet);
state.flags["secret_" + n.id] = true;
pushLog(state, "event", null, `🔍 你打聽到關於${n.name}的消息：${n.secret}`, { title: "打聽到情報"});
} else {
state.player.reputation = clamp(state.player.reputation + 3, 0, 100);
pushLog(state, "narrator", null, "你四處走動，與人攀談，不知不覺間名聲又傳開了些。");
pushLog(state, "system", null, "⭐ 聲望 +3");
}
} else {
const gain = Math.round(era.moneyDefault * (0.02 + rand(state) * 0.05));
state.player.money += gain;
pushLog(state, "narrator", null, "你順手處理了些零碎事務，竟也小有進帳。");
pushLog(state, "system", null, `💰 +${fmt(gain)} ${era.currency}（餘額 ${fmt(state.player.money)}）`);
}
}

/* ───────────────────────── NPC 對話回應 ───────────────────────── */

/* ── 2.0.1 人設聰明化：解析用戶設定的人設，真的影響每句回覆 ──
   玩家身份（董事長/總裁/老闆）→ 下屬 NPC 恭敬稱呼談公事；
   NPC 性格（冷淡/傲嬌/溫柔）→ 句長與語氣；關係（青梅竹馬/戀人）→ 親暱記往事；
   人設裡寫的喜歡/討厭 → 聊到時真的有反應。不與設定矛盾、千人千面。 */
function personaProfile(state, npc) {
  const npcText = [npc.role, npc.personality, npc.relationship, npc.goals, npc.appearance].filter(Boolean).join("；");
  const pl = state.player || {};
  const playerText = [pl.background, pl.org, pl.personality, pl.goals, pl.backstory].filter(Boolean).join("；");
  const intimate = /青梅|竹馬|女朋友|男朋友|老婆|老公|妻子|丈夫|戀人|愛人|未婚|心上人/.test(npcText);
  const rival = /死對頭|仇人|敵人|對手|競爭/.test(npcText);
  const bossTitle = (/董事長/.test(playerText) && "董事長") || (/總裁|CEO/i.test(playerText) && "總裁") || (/老闆|老板|創始人|創辦人/.test(playerText) && "老闆") || "";
  const subordinate = !intimate && !rival && (/員工|下屬|秘書|助理|保鑣|保鏢|司機|管家|侍衛|丫鬟|副手|部屬/.test(npcText) || (!!bossTitle && /經理|主管|職員|同事/.test(npcText) && !/競爭|對手/.test(npcText)));
  const like = (npcText.match(/(?:喜歡|愛吃|愛喝|最愛)([^，。；、！？]{1,8})/) || [])[1] || "";
  const dislike = (npcText.match(/(?:討厭|最怕|怕|忌諱|不喜歡)([^，。；、！？]{1,8})/) || [])[1] || "";
  return {
    cold: /高冷|冷淡|冷漠|寡言|冰山|淡泊|沉默寡言/.test(npcText),
    tsundere: /傲嬌|嘴硬|刀子嘴/.test(npcText),
    warm: /溫柔|溫婉|體貼|熱情|熱心|活潑|開朗/.test(npcText),
    intimate, childhood: /青梅|竹馬|從小|小時候|兒時/.test(npcText),
    rival, subordinate, address: subordinate ? (bossTitle || "您") : "",
    elder: /長輩|父親|母親|祖母|奶奶|爺爺|師父|老夫人|侯爺/.test(npcText),
    like: like.trim(), dislike: dislike.trim(),
  };
}
function personaWrap(state, npc, text) {
  const pf = personaProfile(state, npc);
  const convo = convoOf(state, npc.id);
  const userText = convo.lastUserText || "";
  let t = String(text);
  // 喜好/忌諱：聊到人設裡寫的東西，真的有反應
  if (pf.like && userText.includes(pf.like) && !t.includes("最喜歡"))
    t = `你提到的${pf.like}，我最喜歡了。` + t;
  else if (pf.dislike && userText.includes(pf.dislike) && !t.includes("最怕"))
    t = `別提${pf.dislike}了，我最怕那個。` + t;
  if (pf.cold && !pf.intimate) {
    // 冷淡：短句、不熱情、不囉嗦（保留第一句的關鍵資訊，含金額條款）
    t = t.replace(/哈哈|呵呵|呀|呢|超開心的|！/g, "");
    const parts = t.split(/(?<=[。？])/).filter(x => x.trim().length >= 4);
    t = parts.length ? parts[0] : t;
    if (t.length > 28) t = t.slice(0, 28).replace(/[^。]*$/, "") || t.slice(0, 28) + "…";
    if (!/[。！？…]$/.test(t)) t += "。";
    return t;
  }
  if (pf.tsundere && !t.startsWith("哼")) t = "哼，" + t + "……別誤會，我可不是特意幫你。";
  if (pf.subordinate) {
    t = t.replace(/你們/g, "您們").replace(/你/g, "您");
    if (!t.includes(pf.address)) t = pf.address + "，" + t;
    if (convo.turns % 3 === 2 && !/吩咐|交辦/.test(t)) t += "您交辦的事我都記著，有需要隨時吩咐。";
  } else if (pf.childhood && convo.turns % 2 === 1 && !/小時候|從小/.test(t)) {
    t += "你還記得小時候嗎？那時候你也是這樣，我一看就知道你在想什麼。";
  } else if (pf.intimate && pf.warm && convo.turns % 3 === 2 && !/想你|陪你/.test(t)) {
    t += "有你在，我就安心。";
  }
  return t;
}
function npcSay(state, npc, text) {
  if (!npc) return;
  state.npcs[npc.id].met = true;
  if (!npcCanSpeak(npc)) {
    // 不能說話的角色不開口講台詞：用動作/表情/寫字描述反應，訊息裡也是動作描述
    const desc = pickFresh(state, npc, [
      `${npc.name}沒有開口，只是看著你，輕輕點了點頭，眼神裡像是有很多話。`,
      `${npc.name}比了比手勢，又拿出紙筆寫給你看，神情很認真。`,
      `${npc.name}張了張嘴卻發不出聲音，伸手拉了拉你的衣袖，用表情回應你。`,
      `${npc.name}安靜地望著你，嘴角動了動，最後只是輕輕搖頭／點頭，把心意都放在眼神裡。`,
    ]);
    const mc = convoOf(state, npc.id); mc.recentLines.push(desc); if (mc.recentLines.length > 8) mc.recentLines = mc.recentLines.slice(-8);
    const entry = { id: uid("log"), type: "narrator", speaker: null, text: desc, day: state.day, period: state.period };
    state.log.push(entry);
    const m = addThreadMessage(state, npc.id, "npc", `（動作）${desc}`);
    entry.messageId = m.id; entry.threadNpcId = npc.id;
    if (state.log.length > 400) state.log = state.log.slice(-400);
    return;
  }
  text = personaWrap(state, npc, text);
  const convo = convoOf(state, npc.id);
  if (convo.recentLines[convo.recentLines.length - 1] === text) {
    // 絕不連續重複同一句：換個方式推進對話
    text = pickFresh(state, npc, [
      "我不想一直重複同一句。你卡住的點到底是什麼？講清楚，我們一個一個解決。",
      "剛才那句我說過了。換你說——你真正的想法是什麼？",
      "我們別在原地打轉了。你給我一個方向，我陪你往下走。",
      "（看著你）你沉默，我就當你在想。想好了，告訴我你的決定。",
    ]);
  }
  convo.recentLines.push(text);
  if (convo.recentLines.length > 8) convo.recentLines = convo.recentLines.slice(-8);
  if (/[？?]/.test(text)) convo.lastNpcQuestion = text;
  pushLog(state, "npc", npc.name, text, { role: npc.role, avatar: npc.avatar});
}
/* 無違禁詞：用戶講髒話/粗口原樣保留，NPC 依情緒自然反應，不消音、不裝沒聽到 */
const STRONG_LANGUAGE = /幹你|靠北|靠腰|他媽|媽的|操你|操(?!作|心|場)|幹(?!嘛|什麼|活|事|勁|練)|屌|雞掰|機掰|白痴|智障|廢物|垃圾|去死|滾蛋|王八蛋|混蛋|賤人|婊子|fuck|shit|bitch/i;
function strongLanguageReaction(state, npc, text) {
  if (!STRONG_LANGUAGE.test(text)) return false;
  const trust = state.npcs[npc.id].trust;
  const directed = /(你|妳|他媽的你|幹你|操你|去死|滾)/.test(text);
  if (directed) {
    changeTrust(state, npc.id, -6, "對他爆粗口");
    npcSay(state, npc, pickFresh(state, npc, [
      "你罵我？你他媽再說一次試試看！有話不能好好講嗎？",
      "靠，你衝著我來是怎樣？我招你惹你了？",
      "幹，你這話也太難聽了。我聽了很不爽，你最好給我一個解釋。",
    ]));
  } else if (trust >= 60) {
    npcSay(state, npc, pickFresh(state, npc, [
      "幹，誰惹你了？跟我講，我陪你一起罵，罵完咱們想辦法弄回去。",
      "靠北，火氣這麼大。來，先坐下，慢慢講給我聽。",
    ]));
  } else {
    npcSay(state, npc, pickFresh(state, npc, [
      "……你這火氣也太大了。罵完了嗎？罵完我們談正事。",
      "嘖，講話這麼衝。到底發生什麼事了？",
    ]));
  }
  return true;
}

/* ───────────────────────── 聰明對話引擎（1.5.2） ─────────────────────────
   NPC 先讀懂玩家這句話的意圖（問句/出價/拒絕/情緒/閒聊/提到的人事物），
   記住上下文（上一輪話題、彼此出過的價、答應過的事），依身份性格回話，
   而且絕不連續重複同一句。訊息面板與說話模式共用同一套。 */
function convoOf(state, npcId) {
  if (!state.convo || typeof state.convo !== "object") state.convo = {};
  if (!state.convo[npcId]) state.convo[npcId] = { recentLines: [], lastUserText: "", lastIntent: "", lastTopic: "", lastNpcQuestion: "", lastPlayerOffer: null, promises: [], turns: 0 };
  return state.convo[npcId];
}
/* 從候選句裡挑一句最近沒說過的，保證不跳針 */
function pickFresh(state, npc, arr) {
  const list = (arr || []).filter(Boolean);
  if (!list.length) return "";
  const recent = npc ? convoOf(state, npc.id).recentLines : [];
  const fresh = list.filter(x => !recent.includes(x));
  return pick(state, fresh.length ? fresh : list);
}
/* 依身份/性格/關係決定說話口吻 */
function voiceOf(npc) {
  const t = (npc.id || "") + " " + (npc.role || "") + " " + (npc.personality || "") + " " + (npc.relationship || "");
  if (/investor|banker|shen|投資人|行長|掌櫃|東家|精明|商人/.test(t)) return "shrewd";
  if (/partner|死黨|合夥人|熱血|豪爽/.test(t)) return "bro";
  if (/高冷|冷淡|冷漠|寡言|冰山/.test(t)) return "calm";
  if (/員工|下屬|部屬/.test(t)) return "formal";
  if (/crush|lin|溫婉|溫柔|青梅|心上人|女朋友|妻子|老婆/.test(t)) return "gentle";
  if (/secretary|秘書|助理|忠誠|忠直|幹練/.test(t)) return "formal";
  if (/rival|陰險|狡猾|心機|競爭對手/.test(t)) return "sly";
  if (/hou|grandma|uncle|威嚴|長輩|侯爺|老夫人|董事長|強勢|霸道/.test(t)) return "elder";
  if (/landlord|innkeeper|熱心|房東|鄰居|阿姨|娘子/.test(t)) return "auntie";
  if (/guard|escort|侍衛|護衛|鏢頭|劍客|俠/.test(t)) return "loyal";
  if (/doctor|healer|大夫|醫|淡泊|高冷|冷淡/.test(t)) return "calm";
  return "default";
}
/* 依口吻挑句：variants 是 {shrewd:[...], bro:[...], default:[...]} */
function vpick(state, npc, variants) {
  const v = voiceOf(npc);
  return pickFresh(state, npc, variants[v] || variants.default || []);
}
function echoOf(text) {
  const s = String(text || "").replace(/[。！？!?…~～\s]+$/g, "").trim();
  const clause = s.split(/[，。！？!?；;]/).filter(Boolean)[0] || s;
  return clause.length > 20 ? clause.slice(0, 20) + "…" : clause;
}
/* 玩家提到了什麼人事物：道具/文件/地點/其他人物 */
function mentionOf(state, npc, text) {
  const item = (state.inventory || []).find(i => i.name && text.includes(i.name.replace(/一疊|一罈|母親留下的/g, "")));
  if (item) return { kind: "item", name: item.name, desc: item.desc || "" };
  const doc = (state.documents || []).find(d => text.includes(d.title) || (d.title.length > 4 && text.includes(d.title.slice(0, 4))));
  if (doc) return { kind: "doc", name: doc.title, doc };
  const other = allNpcs(state).find(n => n.id !== npc.id && text.includes(n.name));
  if (other) return { kind: "person", name: other.name, npc: other };
  const loc = allLocations(state).find(l => text.includes(l.name.replace(/你的|／.*$/g, "")) || (l.keywords || []).some(k => k.length >= 2 && text.includes(k)));
  if (loc) return { kind: "place", name: loc.name, desc: loc.desc || "" };
  return null;
}
function intentOf(text) {
  const t = text;
  if (/你要先回答|先回答我|回答我|你還沒回答|還沒回答|別轉移話題|不要跳針|別跳針|一直重複|答非所問|不要重複|你有沒有在聽|有在聽嗎/.test(t)) return "demandAnswer";
  if (/太少|太低了|加一點|加一些|多一點|不夠|誠意不夠/.test(t)) return "pushMore";
  if (/太貴|便宜一點|便宜些|降一點|降價|打折|不划算|太高了|價錢太高/.test(t)) return "pushLess";
  if (/再想想|考慮一下|考慮考慮|猶豫|不確定|讓我想|想一想/.test(t)) return "consider";
  if (/沒興趣|不接受|拒絕|我不要|不要了|不行|不幹|免談/.test(t)) return "reject";
  if (/見面|當面|出來吃|吃飯|喝咖啡|喝一杯|約個|碰面/.test(t)) return "meetup";
  if (/哈哈|呵呵|笑死|開玩笑|逗你|鬧著玩|😂|🤣/.test(t)) return "joke";
  if (/好累|累死了|疲倦|想睡|沒睡|熬夜|頭痛|不舒服|生病/.test(t)) return "tired";
  if (/難過|傷心|哭|心情不好|低落|委屈|壓力好大|煩死了|好煩/.test(t)) return "sad";
  if (/好忙|忙死了|加班|沒空|趕時間/.test(t)) return "busy";
  if (/餓|吃什麼|午餐|晚餐|早餐|宵夜/.test(t)) return "food";
  if (/^(好|好啊|可以|沒問題|行|嗯|嗯嗯|對|是啊|當然|答應你|就這麼定)[。！!~～\s]*$/.test(t)) return "yes";
  if (/^(不要|不行|不|沒有|算了)[。！!~～\s]*$/.test(t)) return "no";
  if (/我會|我答應|保證|說到做到|一定會/.test(t)) return "promise";
  if (/[？?]|嗎|呢|為什麼|怎麼|什麼|哪裡|哪兒|何時|幾點|多少|誰|能不能|可以嗎|是不是|有沒有/.test(t)) return "question";
  return "chat";
}
/* 針對文件條款的具體回答：占股/回報/期限/到帳/風險/為什麼 */
function docAnswer(state, npc, doc, text) {
  const era = eraOf(state);
  const terms = (doc.terms || []).join("；");
  const amt = fmt(doc.amount) + " " + era.currency;
  if (/占股|股權|股份|比例/.test(text)) return vpick(state, npc, {
    shrewd: [`占股我不跟你繞：${amt} 進去，比例依金額議定，錢多占得多，經營決策權還是你的——條款裡寫得明明白白。我要的是回報，不是你的公司。`,
      `股權這塊你放心，我是財務投資，不搶經營權。${amt} 對應的比例我們可以寫進協議，你看多少合理？`],
    default: [`占股比例依金額議定，條款是：${terms}。你若覺得比例不合適，我們可以逐條談。`],
  });
  if (/回報|賺|利潤|分紅|收益/.test(text)) return vpick(state, npc, {
    shrewd: [`回報我算過了：${state.player.org}只要把計劃落地，這筆 ${amt} 三年內翻倍不是夢。我賭的是你這個人，不是這張紙。`,
      `我投錢當然要回報，但我更看重你能不能把事做成。季度披露寫在條款裡，你做得好，我只會追加，不會抽腿。`],
    default: [`回報要看後續經營，條款寫的是：${terms}。做得好，雙方都賺。`],
  });
  if (/多久|期限|到帳|什麼時候|幾天/.test(text)) return vpick(state, npc, {
    shrewd: [`時間寫得很清楚：${terms}。簽了字，錢三日內到帳，我這邊從不拖款。`,
      `不拖你：簽約後三日內到帳。你那邊要準備的，就是把財務按季度攤開給我看。`],
    default: [`條款上寫：${terms}。時間上不會拖你。`],
  });
  if (/風險|保證|虧|賠|失敗/.test(text)) return vpick(state, npc, {
    shrewd: [`風險我比你清楚——天使投資本來就是賭。${amt} 我敢出，是因為我看過你的計劃書，賭你贏面大。真虧了，我認，不會追著你討。`,
      `沒有穩賺的買賣，我也不跟你畫餅。我的風險我自己扛，你要扛的是把事做成的責任。`],
    default: [`風險雙方都清楚，條款是：${terms}。我既然開了口，就想過最壞的情況。`],
  });
  if (/為什麼|憑什麼|看上|找我/.test(text)) return vpick(state, npc, {
    shrewd: [`為什麼找你？因為你的計劃書是我今年看過最有野心的一份，${state.player.org}缺的只是第一筆錢。${amt}，買一個未來，我覺得值。`,
      `直說吧，我最近需要一個能證明眼光的項目，而你正好是那個機會。互利的事，何必繞彎。`],
    sly: [`為什麼找你？呵，因為你現在最需要錢，而我剛好有。${amt}，條件都在紙上，你自己掂量。`],
    default: [`因為我看好你，也看好${state.player.org}。條款是：${terms}。`],
  });
  // 一般「先回答我」：先認錯跳針、把條款攤開，再問他卡在哪
  return vpick(state, npc, {
    shrewd: [`好，我先回答你，不繞了。《${doc.title}》我開 ${amt}，條款就這幾條：${terms}。錢怎麼用、股怎麼占、權歸誰，都在紙上。你先告訴我，你卡住的是價格，還是哪一條條款？`,
      `行，你問我答。這筆 ${amt} 不是隨便喊的：${terms}。我圖的是回報，你要的是資金和決策權，兩邊都不吃虧。你還想問哪一點？我逐條講給你聽。`,
      `是我急了，光催你出價。你要的答案在這：《${doc.title}》${amt}，${terms}。看完你再決定，我等你。`],
    sly: [`好，我回答。${amt}，條款：${terms}。白紙黑字，我可沒藏什麼。倒是你，遲遲不出價，是在等更好的買家？`],
    formal: [`您說得對，我先說明清楚。《${doc.title}》金額 ${amt}，條款包括：${terms}。您有任何疑慮，我逐條向您報告。`],
    elder: [`好，老夫先答你。${amt}，條款：${terms}。話說清楚了，你再表態不遲。`],
    default: [`好，我先回答你。《${doc.title}》是 ${amt}，條款：${terms}。你卡住的是哪一點？說出來我們一起解決。`],
  });
}
/* 談判中讓步一步（往玩家有利方向），回傳新金額或 null（已到底線改給甜頭） */
function concessionStep(state, npc, doc) {
  const neg = state.negotiation;
  const era = eraOf(state);
  const lastOffer = convoOf(state, npc.id).lastPlayerOffer;
  if (doc.deal === "income") {
    let target = Math.min(doc.limit, Math.round(doc.amount * 1.07 / 10) * 10);
    if (lastOffer && lastOffer > doc.amount) target = Math.min(target, lastOffer);
    if (target > doc.amount) { doc.amount = target; neg.concessions = (neg.concessions || 0) + 1; neg.lastNpcOffer = target; return target; }
  } else {
    let target = Math.max(doc.limit, Math.round(doc.amount * 0.93 / 10) * 10);
    if (lastOffer && lastOffer < doc.amount) target = Math.max(target, lastOffer);
    if (target < doc.amount) { doc.amount = target; neg.concessions = (neg.concessions || 0) + 1; neg.lastNpcOffer = target; return target; }
  }
  return null;
}
function sweetenerLine(state, npc, doc) {
  return vpick(state, npc, {
    shrewd: ["金額我真的到底了，但我可以加一條：款分兩期、先到一半讓你周轉，股權比例再讓你一點。這是我能給的最大誠意。",
      "價錢動不了，我換個方式補你：到帳提前、披露改半年一次，經營權條款再寫死一點。你看這樣行不行？"],
    sly: ["價錢嘛……我可以讓你在別的地方找補：付款方式、期限，都能談。別光盯著數字。"],
    formal: ["金額方面已是極限，但我可協調付款節奏與附加條款，讓您周轉更寬裕。"],
    default: ["金額我到底了，但其他條件我可以再讓一步：付款節奏、期限都好談，你看缺的是什麼？"],
  });
}
/* 談判對話：讀意圖、換策略、絕不重複逼問同一句。回傳 true 表示已處理 */
function negotiationReply(state, text, targetNpcId) {
  const era = eraOf(state);
  const neg = state.negotiation;
  const doc = state.documents.find(d => d.id === neg.docId);
  if (!doc || doc.status !== "pending") { state.negotiation = null; return false; }
  const npc = npcDef(state, doc.npcId);
  if (!npc) { state.negotiation = null; return false; }
  const convo = convoOf(state, npc.id);
  const intent = intentOf(text);
  const amount = parseAmount(text);
  neg.patience = neg.patience == null ? 4 : neg.patience;
  convo.lastUserText = text; convo.lastIntent = intent; convo.turns++;
  const amtStr = fmt(doc.amount) + " " + era.currency;

  // 純退出（帶價格不滿的「算了太貴」走讓步，不直接結束）
  if (/不談了|放棄|改天再談|先這樣吧/.test(text) || (/^算了[。！!\s]*$/.test(text.trim()))) {
    npcSay(state, npc, vpick(state, npc, {
      shrewd: [`行，我不逼你。${amtStr} 這個條件我先替你留著，你想通了隨時找我，過了這村可不一定有這店。`,
        "好，談判先停。文件還在你那，你冷靜想想條款，想談了敲我。"],
      default: ["也好，買賣不成仁義在。你想通了，隨時來找我。", "先停一停也好。你回去想想，我等你消息。"],
    }));
    state.negotiation = null;
    pushLog(state, "system", null, "🤝 談判暫時結束，文件仍在文件匣中。");
    return true;
  }
  // 成交
  if (/成交|就這樣|接受|同意|簽吧|就它了/.test(text) && (!amount || amount === doc.amount)) {
    npcSay(state, npc, vpick(state, npc, {
      shrewd: [`爽快！${amtStr}，成交。簽字吧，錢三日內到帳。`, `好，${amtStr} 就這麼定。合作愉快，別讓我失望。`],
      bro: [`成了！${amtStr}，簽！今晚必須慶祝一下！`],
      default: [`好，${amtStr}，成交！簽字吧。`],
    }));
    pushLog(state, "system", null, `🤝 達成共識：${amtStr}。點文件按「簽署」即可成交。`);
    state.negotiation = null;
    return true;
  }
  // 粗口/辱罵：先反應情緒，談判不跳針
  if (STRONG_LANGUAGE.test(text)) {
    const directed = /(你|妳|去死|滾)/.test(text);
    if (directed) {
      changeTrust(state, npc.id, -6, "談判中爆粗口");
      neg.patience--;
      if (neg.patience <= 0) {
        npcSay(state, npc, vpick(state, npc, {
          shrewd: ["夠了。我是來談生意的，不是來挨罵的。這筆先擱著，你冷靜了再找我。"],
          default: ["你這樣講話，這生意沒法談了。先冷靜冷靜吧。"],
        }));
        state.negotiation = null;
        pushLog(state, "system", null, "🤝 對方拂袖而去，談判中斷。文件仍在，可重新約談。");
        return true;
      }
      npcSay(state, npc, vpick(state, npc, {
        shrewd: [`你罵我？價錢談不攏可以談，罵人解決不了問題。${amtStr} 擺在這，你到底是嫌價錢，還是嫌條款？講清楚。`,
          "火氣這麼大，看來你對這條件很不滿。行，你說哪裡不滿，我聽著——但別再罵了。"],
        sly: ["喲，急了？罵人可壓不了價。有本事，拿數字說話。"],
        default: ["你這話太難聽了。我還坐在這，是因為我想談成。你冷靜點，我們把問題講清楚。"],
      }));
      return true;
    }
    npcSay(state, npc, vpick(state, npc, {
      shrewd: ["罵完了？罵完談正事。錢的事，我們一條一條算。"],
      bro: ["幹，誰惹你了？先罵完，罵完咱們把這單談下來。"],
      default: ["火氣不小。來，先喝口水，慢慢說你卡在哪。"],
    }));
    return true;
  }
  // 要求先回答 / 問條款：真的回答，不逼問出價
  if (intent === "demandAnswer" || /占股|股權|股份|比例|分紅|回報|收益|期限|到帳|風險|保證|條款|條件是什麼|為什麼|憑什麼/.test(text)) {
    npcSay(state, npc, docAnswer(state, npc, doc, text));
    changeTrust(state, npc.id, 1, "把話說清楚");
    return true;
  }
  // 嫌太少/太貴：讓步或給甜頭，換策略
  if (intent === "pushMore" || intent === "pushLess") {
    const moved = concessionStep(state, npc, doc);
    if (moved) {
      npcSay(state, npc, vpick(state, npc, {
        shrewd: [`你嫌${intent === "pushMore" ? "少" : "貴"}，我聽進去了。這樣，我退一步：${fmt(moved)} ${era.currency}。這不是隨便讓的，你也給我個痛快話。`,
          `行，誠意我拿出來了——${fmt(moved)} ${era.currency}。再往下談，就得看你能給我什麼了。`],
        sly: [`呵，胃口不小。好，我讓一步：${fmt(moved)} ${era.currency}。別得寸進尺啊。`],
        formal: [`您的意思我明白了。我調整為 ${fmt(moved)} ${era.currency}，請您再考慮。`],
        default: [`好，我讓一步：${fmt(moved)} ${era.currency}。這樣總該有誠意了吧？`],
      }));
      pushLog(state, "system", null, `🤝 對方讓步到 ${fmt(moved)} ${era.currency}。說「成交」接受，或繼續出價。`);
    } else {
      npcSay(state, npc, sweetenerLine(state, npc, doc));
    }
    return true;
  }
  // 拒絕：換策略（讓步/甜頭/問卡點），耐心耗盡才走人
  if (intent === "reject") {
    neg.patience--;
    if (neg.patience <= 0) {
      npcSay(state, npc, vpick(state, npc, {
        shrewd: ["我讓了又讓，你還是搖頭。那這筆先算了，我的錢不愁沒地方去。你回心轉意，再來找我。"],
        default: ["既然你鐵了心不要，我也不勉強。文件先留著，想通了再說。"],
      }));
      state.negotiation = null;
      pushLog(state, "system", null, "🤝 對方暫時離席，談判結束。文件仍在，可重新約談。");
      return true;
    }
    const moved = concessionStep(state, npc, doc);
    if (moved) {
      npcSay(state, npc, vpick(state, npc, {
        shrewd: [`先別急著拒絕。我再退一步：${fmt(moved)} ${era.currency}。你要是還搖頭，就告訴我你心裡的數字是多少，別讓我猜。`,
          `不行？那我換個數：${fmt(moved)} ${era.currency}。這回你總該點頭了吧？不點頭，就說你的底線。`],
        default: [`別急著拒絕嘛，我讓到 ${fmt(moved)} ${era.currency}。你心裡到底想要多少？直說。`],
      }));
      pushLog(state, "system", null, `🤝 對方讓步到 ${fmt(moved)} ${era.currency}。`);
    } else {
      npcSay(state, npc, sweetenerLine(state, npc, doc) + " 你到底卡在哪一條？說出來，我才知道怎麼改。");
    }
    return true;
  }
  // 再想想：給總結+期限，不催同一句
  if (intent === "consider") {
    npcSay(state, npc, vpick(state, npc, {
      shrewd: [`可以，你想。但我先把話放這：現在是 ${amtStr}，條款你都看過了。我給你到明天，過了明天，我可能就投別人了。你猶豫的點是什麼？說出來我幫你拆。`,
        `想清楚是好事。${amtStr} 這個條件我先留著。你要是卡在某一條，現在就問，別自己悶著想。`],
      gentle: ["好，你慢慢想，我不催你。想通了，或者有什麼想問的，隨時跟我說。"],
      default: [`好，你考慮。現在的條件是 ${amtStr}，我等你回覆。有疑問隨時問我。`],
    }));
    return true;
  }
  // 約見面
  if (intent === "meetup") {
    const place = era.id === "ancient" || era.id === "wuxia" ? "酒樓" : "公司樓下咖啡館";
    npcSay(state, npc, vpick(state, npc, {
      shrewd: [`當面談好，我喜歡。${place}，你定時間。${amtStr} 的條款我帶著去，我們一條一條過。`,
        `行，見面談。${place}見，你把計劃書也帶上，我要看最新的數字。`],
      bro: [`好啊！${place}見，我請客。邊吃邊把這單定下來！`],
      gentle: [`好呀，${place}見。我等你，不用急，路上小心。`],
      default: [`好，${place}當面談。你定時間，我準時到。`],
    }));
    changeTrust(state, npc.id, 2, "約見面談");
    return true;
  }
  // 開玩笑
  if (intent === "joke") {
    npcSay(state, npc, vpick(state, npc, {
      shrewd: ["哈哈，你這人，談判桌上還能開玩笑。行，氣氛鬆了，咱們說正經的——你心裡的數字，透個底？",
        "笑歸笑，錢的事我可認真。你逗我開心了，我也大方點：條件還能再談，你先開口。"],
      bro: ["哈哈哈你少來！笑完趕緊把正事定下來，兄弟我等著慶功呢！"],
      gentle: ["噗，你還是這麼愛逗人。好啦，笑完我們認真說，你到底怎麼想的？"],
      default: ["哈哈，被你逗笑了。好，笑完談正事——你有什麼想法？"],
    }));
    changeTrust(state, npc.id, 2, "逗對方開心");
    return true;
  }
  // 出價（金額要像出價：夠大或帶出價語境）
  const offerLike = amount && (amount >= doc.amount * 0.05 || /出|價|萬|元|塊|兩|銀/.test(text));
  if (offerLike && intent !== "question") { negotiateOffer(state, amount); return true; }
  // 其他問句：結合文件回答
  if (intent === "question") {
    npcSay(state, npc, docAnswer(state, npc, doc, text));
    return true;
  }
  // 感謝/道歉/招呼等：先回應情緒，再換方式推進
  if (/謝謝|感謝|多謝/.test(text)) {
    changeTrust(state, npc.id, 3, "道謝");
    npcSay(state, npc, vpick(state, npc, {
      shrewd: ["謝我還早，簽了字再謝。條件你都清楚了，就差你一句話。"],
      gentle: ["不用謝我，能幫上你我很開心。接下來你打算怎麼做？"],
      default: ["不客氣。咱們把正事定下來，就是最好的謝禮。"],
    }));
    return true;
  }
  if (/對不起|抱歉/.test(text)) {
    changeTrust(state, npc.id, 4, "道歉");
    npcSay(state, npc, vpick(state, npc, {
      shrewd: ["行，道歉我收下了。生意歸生意，我們繼續——你的想法是什麼？"],
      default: ["沒事，我沒往心裡去。我們繼續談，你說說你的想法。"],
    }));
    return true;
  }
  // 沒給數字也沒明確意圖：輪換策略，絕不重複同一句逼問
  neg.promptCount = (neg.promptCount || 0) + 1;
  const mid = Math.round(doc.amount * (doc.deal === "income" ? 1.12 : 0.88) / 10) * 10;
  const strategies = [
    () => vpick(state, npc, {
      shrewd: [`我給你兩個選擇：照 ${amtStr} 簽，我立刻安排到帳；或者你開個數，我們在中間找平衡。你選哪個？`,
        `這樣吧，你不用馬上定。你先告訴我你的預算範圍，我看能不能往那邊靠。`],
      default: [`給你兩個選擇：${amtStr} 直接簽，或是你開個價我們慢慢談。你想怎麼走？`],
    }),
    () => vpick(state, npc, {
      shrewd: [`你不開口，我先讓一步給你看誠意：談到 ${fmt(mid)} ${era.currency} 附近，我不是不能接受。就看你接不接。`,
        `我把底牌亮一半：${fmt(mid)} ${era.currency} 上下，這事就能成。你點頭，我們就簽。`],
      default: [`我先透個底，${fmt(mid)} ${era.currency} 附近我能接受。你覺得呢？`],
    }),
    () => sweetenerLine(state, npc, doc),
    () => vpick(state, npc, {
      shrewd: ["訊息裡談不清楚，我們當面談。公司樓下咖啡館，你定時間，我把條款帶去一條一條跟你過。",
        "你是不是卡在某一條條款？直接說哪一條，我現在就給你改的方案。"],
      default: ["要不我們見面談？當面把條款過一遍，你也安心些。"],
    }),
    () => vpick(state, npc, {
      shrewd: [`我等你一句話：${amtStr}，簽，還是不簽？不簽就告訴我差在哪，我來想辦法。`,
        "你沉默，我就當你在算帳。算好了告訴我數字，我這邊隨時能簽。"],
      default: ["你慢慢想，我等你。但想好了記得回我一句，別讓我乾等。"],
    }),
  ];
  npcSay(state, npc, strategies[(neg.promptCount - 1) % strategies.length]());
  return true;
}

/* 玩家說話後，NPC 讀懂意圖、記住上下文、依性格回應（訊息與說話模式共用） */
function respondToSpeech(state, text, targetNpcId) {
const era = eraOf(state);
const amount = parseAmount(text);

// 談判中：整套聰明談判對話（傳訊息給其他人時不被談判綁架）
if (state.negotiation) {
  const negDoc = state.documents.find(d => d.id === state.negotiation.docId);
  if (!targetNpcId || (negDoc && targetNpcId === negDoc.npcId)) { negotiationReply(state, text, targetNpcId); return; }
}

const here = targetNpcId ? [npcDef(state, targetNpcId)].filter(Boolean) : presentNpcs(state);
if (!here.length) {
pushLog(state, "narrator", null, "四下無人，你的話散在風裡。或許該去人多的地方走走。");
return;
}
const npc = here.find(n => { const short = n.name.replace(/姑娘|掌櫃|總|經理|大夫|侍衛|秘書|行長|夫人|劍客|娘子|師兄|醫仙|鏢頭/g, ""); return text.includes(n.name) || (short.length >= 1 && text.includes(short)); }) || here[0];
const trust = state.npcs[npc.id].trust;
const warm = trust >= 60, cold = trust < 35;
const convo = convoOf(state, npc.id);
const intent = intentOf(text);
const mention = mentionOf(state, npc, text);
const prevQuestion = convo.lastNpcQuestion;
const prevTopic = convo.lastTopic;
convo.lastUserText = text; convo.lastIntent = intent; convo.turns++;
if (mention) convo.lastTopic = mention.name;
if (intent === "promise") convo.promises.push(echoOf(text));

// 有待談文件且話題沾邊（價格/條款/先回答我/投資…）：自動進入談判對話，不裝傻
const dealDoc = pendingDocs(state).find(d => d.npcId === npc.id && d.deal !== "none");
if (dealDoc && (intent === "demandAnswer" || intent === "pushMore" || intent === "pushLess" ||
    /價|錢|投資|合約|合同|簽約|條款|占股|股權|成交|出多少|預算/.test(text) ||
    (amount && /出|給|要|萬|元|塊/.test(text)))) {
  state.negotiation = { docId: dealDoc.id, rounds: 0, patience: 4, promptCount: 0, concessions: 0 };
  negotiationReply(state, text, targetNpcId);
  return;
}

if (strongLanguageReaction(state, npc, text)) return;

// 人設問答
if (/我們是什麼關係|你和我|你跟我|什麼關係|你是誰|介紹一下你自己|你的性格|你是什麼樣的人/.test(text)) {
changeTrust(state, npc.id, 1, "聊起彼此");
npcSay(state, npc, relationshipLine(state, npc) + (npc.appearance ? `我這副模樣——${npc.appearance}。` : "") + (npc.goals ? `我心裡想的是：${npc.goals}。` : ""));
return;
}
if (/我是誰|我的身份|你覺得我是|我是怎樣的人|我的性格|我的目標|我長什麼樣|我的背景/.test(text)) {
changeTrust(state, npc.id, 1, "聊起彼此");
npcSay(state, npc, playerPersonaLine(state, npc));
return;
}
if (/這個世界|這本書|世界背景|這裡是什麼地方|時代背景/.test(text)) {
npcSay(state, npc, `這裡是「${state.world.name}」。${state.world.background || era.desc}`);
return;
}
// 出價但不在談判：有待處理合約就自動談判（上面已處理大半，這裡兜底）
if (amount && /出|價|錢|買|賣|成交|多少/.test(text) && dealDoc) {
state.negotiation = { docId: dealDoc.id, rounds: 0, patience: 4, promptCount: 0, concessions: 0 };
negotiateOffer(state, amount);
return;
}

// 要求先回答：認真回答，不轉移話題
if (intent === "demandAnswer") {
  changeTrust(state, npc.id, 1, "把話說清楚");
  npcSay(state, npc, vpick(state, npc, {
    shrewd: [`好，我先回答，不繞。${prevQuestion ? "你剛才問的，我的答案是：這事我站你這邊，但利害要算清楚。" : "我的立場很簡單：互利的事我做，吃虧的事我不做。"} 你還想問哪一點？逐條來。`,
      "行，你問我答，絕不跳針。你把問題一個一個丟過來，我一個一個接。"],
    bro: ["好好好，我先回答！兄弟你問什麼我答什麼，絕不裝傻。你說，你想知道哪個？"],
    gentle: ["好，我先回答你，不躲。你慢慢問，我一句一句跟你說清楚。"],
    formal: ["您說得對，我先答覆。我的立場是全力配合，細節您儘管問，我逐項報告。"],
    sly: ["呵，急了？好，我回答：這事對我有利我才做，對你呢，就看你怎麼想了。還想問什麼？"],
    default: ["好，我先回答你，不轉移話題。你想問的是哪一點？說清楚，我認真答。"],
  }));
  return;
}
// 短答覆接上一輪問題
if (intent === "yes") {
  changeTrust(state, npc.id, 2, "爽快答應");
  npcSay(state, npc, prevTopic
    ? vpick(state, npc, {
        bro: [`好！就這麼定，${prevTopic}的事包在我身上。你放心衝，我在後面挺你。`],
        gentle: [`嗯，那就這麼說定了。${prevTopic}的事，我會記在心裡的。`],
        shrewd: [`好，${prevTopic}就這麼定。說到做到，別讓我失望。`],
        default: [`好，就這麼定。${prevTopic}的事，我們一起把它做好。`],
      })
    : vpick(state, npc, {
        bro: ["好！夠爽快。接下來你說怎麼幹，我跟著你幹。"],
        gentle: ["嗯，聽你的。你決定了，我就陪你。"],
        default: ["好，就這麼辦。接下來你打算怎麼做？"],
      }));
  return;
}
if (intent === "no" || intent === "reject") {
  npcSay(state, npc, vpick(state, npc, {
    bro: ["不要？行，兄弟不勉強你。但你得告訴我你想要什麼，我才幫得上忙啊。"],
    gentle: ["好，我不勉強你。你不喜歡，我們就換個方式，好嗎？"],
    shrewd: ["拒絕得乾脆。行，那你告訴我你的條件，我看看能不能談。"],
    sly: ["呵，拒絕得這麼快。小心，過了這村沒這店。"],
    default: ["好，我尊重你的決定。那你心裡想要的是什麼？說來聽聽。"],
  }));
  return;
}
if (intent === "promise") {
  changeTrust(state, npc.id, 3, "許下承諾");
  npcSay(state, npc, vpick(state, npc, {
    bro: [`你說「${echoOf(text)}」，我記下了！兄弟說到做到，我信你。`],
    gentle: [`你答應我的，我都記在心裡了。不要讓我等太久，好嗎？`],
    shrewd: [`好，這句話我記下了。${state.player.name}的承諾，我等著看你兌現。`],
    default: [`好，你說的我記下了。我相信你會做到。`],
  }));
  return;
}
if (intent === "meetup") {
  changeTrust(state, npc.id, 3, "約見面");
  const place = mention && mention.kind === "place" ? mention.name : (era.id === "ancient" || era.id === "wuxia" ? "酒樓" : "街角咖啡館");
  npcSay(state, npc, vpick(state, npc, {
    bro: [`好啊！${place}見，我請客。你到了打給我，別遲到啊兄弟！`],
    gentle: [`好呀，${place}見。我會早點到，你路上小心，不用趕。`],
    shrewd: [`行，${place}。把你要談的資料帶齊，我們一次談完。`],
    formal: [`好的，${place}見。我會提前安排，您定時間即可。`],
    sly: [`約我見面？呵，好啊，${place}。我倒要看看你葫蘆裡賣什麼藥。`],
    auntie: [`好啊好啊，${place}見！阿姨給你帶好吃的，你可別放我鴿子。`],
    default: [`好，${place}見。你定時間，我準時到。`],
  }));
  return;
}
if (intent === "joke") {
  changeTrust(state, npc.id, 3, "逗對方開心");
  npcSay(state, npc, vpick(state, npc, {
    bro: ["哈哈哈你這傢伙，還是這麼皮！笑死我了。說正經的，你找我到底啥事？",
      "靠，你逗我呢？哈哈，行，今天心情被你逗好了。"],
    gentle: ["噗……你呀，總是能把我逗笑。跟你說話，我整個人都放鬆了。",
      "哈哈，你還是老樣子。好啦，笑完說正事，你最近怎麼樣？"],
    shrewd: ["哈哈，難得看你這麼放鬆。笑完談正事——你那盤棋，下一步怎麼走？"],
    sly: ["呵，你這笑話……還真有點意思。說吧，逗我開心，是想談什麼？"],
    elder: ["哼，油嘴滑舌。不過……老夫今日心情不錯，陪你笑一笑也無妨。"],
    default: ["哈哈，被你逗笑了。跟你聊天就是輕鬆。"],
  }));
  return;
}
if (intent === "tired" || intent === "sad" || intent === "busy") {
  changeTrust(state, npc.id, 2, "坦露心聲");
  const kind = intent === "tired" ? "累" : intent === "sad" ? "心情不好" : "忙";
  npcSay(state, npc, vpick(state, npc, {
    bro: [`你${kind}就直說，兄弟在這呢。事情我先幫你扛著，你喘口氣。誰欺負你了？跟我講。`,
      `聽你這口氣是真${kind}了。來，先坐下，慢慢講，天塌下來有我頂著。`],
    gentle: [`你${kind}了……我聽得出來。別一個人撐著，好嗎？我在這陪你，你想說就說，不想說我陪你安靜待著。`,
      `辛苦了。${state.player.name}，你不用在我面前逞強。先休息一下，我給你倒杯熱的。`],
    auntie: [`哎喲，你這孩子，又${kind}成這樣！身體要顧啊，吃飯了沒？阿姨給你弄點吃的。`],
    formal: [`您${kind}了，先休息。手邊的事我先接手，您不用擔心。`],
    shrewd: [`${kind}？那就更要把事情排個優先級。說說你卡在哪，我幫你拆——拆完你就能喘氣了。`],
    default: [`聽起來你真的${kind}了。別硬撐，跟我說說發生什麼事，我陪你想辦法。`],
  }));
  return;
}
if (intent === "food") {
  npcSay(state, npc, vpick(state, npc, {
    bro: ["餓了？走，我請你吃頓好的！邊吃邊聊，你最近那攤子怎麼樣了？"],
    gentle: ["你餓了呀？我陪你去吃點東西吧，別餓壞了。你想吃什麼？"],
    auntie: ["餓了就對了，年輕人要吃飽！阿姨帶你去吃好吃的，走走走。"],
    default: ["說到吃，我也餓了。走，找個地方坐下邊吃邊聊。"],
  }));
  return;
}
if (intent === "consider") {
  npcSay(state, npc, vpick(state, npc, {
    gentle: ["好，你慢慢想，我不催你。想好了，或者想找人商量，我都在。"],
    bro: ["想清楚再決定，兄弟支持你。想好了吱一聲，我立刻跟上。"],
    shrewd: ["考慮是應該的。但別考慮太久，機會不等人。你卡住的點，說出來我幫你算。"],
    default: ["好，你考慮。有什麼拿不準的，隨時問我。"],
  }));
  return;
}
if (intent === "pushMore" || intent === "pushLess") {
  npcSay(state, npc, dealDoc
    ? docAnswer(state, npc, dealDoc, text)
    : vpick(state, npc, {
        shrewd: ["價錢的事好談，但你要先讓我看到誠意。你心裡的數字是多少？直說。"],
        default: ["錢的事我們慢慢談。你先說說你的想法，我聽聽看。"],
      }));
  return;
}

// 經典情緒/關係分支（依性格換句、不重複）
if (/謝謝|感謝|多謝|辛苦了/.test(text)) {
changeTrust(state, npc.id, 4, "道謝");
npcSay(state, npc, vpick(state, npc, {
  bro: ["跟我還客氣什麼！你的事就是我的事，下次換你請我吃飯就行。"],
  gentle: ["不用謝，能幫上你，我比什麼都開心。"],
  shrewd: ["謝我還早，把事情做成，就是最好的謝禮。"],
  default: [warm ? "跟我還客氣什麼。你的事，就是我的事。" : "舉手之勞，不必掛心。"],
}));
} else if (/對不起|抱歉|是我錯|原諒/.test(text)) {
changeTrust(state, npc.id, 6, "誠懇道歉");
npcSay(state, npc, vpick(state, npc, {
  gentle: ["……你能這麼說，我心裡好受多了。過去的事，就讓它過去吧，我不怪你了。"],
  bro: ["行了行了，兄弟之間不說這個。翻篇了，咱們往前看！"],
  shrewd: ["道歉我收下了。往後用行動證明，比什麼都強。"],
  default: ["……你能這麼說，我心裡好受多了。過去的事，就讓它過去吧。"],
}));
} else if (/喜歡你|愛你|想你|心悅|嫁給我|娶我|在一起/.test(text)) {
if (warm) { changeTrust(state, npc.id, 8, "真心話"); npcSay(state, npc, vpick(state, npc, {
  gentle: ["你……突然說這個，我一點準備都沒有。可是，我很開心。真的，心跳得好快。"],
  bro: ["靠，你突然來這套？……行，兄弟我懂你的心意。"],
  default: ["你……突然說這個，我一點準備都沒有。可是，我很開心。真的。"],
}));}
else if (cold) { changeTrust(state, npc.id, -3, "唐突"); npcSay(state, npc, "你我還沒熟到那個地步吧。請自重。");}
else { changeTrust(state, npc.id, 3, "心意"); npcSay(state, npc, "這話……我先記在心裡。給我一點時間，好嗎？");}
} else if (/威脅|小心點|走著瞧|不會放過|弄死|殺了你|報復/.test(text)) {
changeTrust(state, npc.id, -10, "出言威脅");
npcSay(state, npc, vpick(state, npc, {
  sly: ["呵，威脅我？我倒要看看你有什麼本事。放馬過來。"],
  elder: ["放肆！在老夫面前說這種話，你可想清楚了？"],
  default: [cold ? "哼，我倒要看看你有什麼本事。" : "你這話是什麼意思？我勸你冷靜一點。"],
}));
state.player.reputation = clamp(state.player.reputation - 2, 0, 100);
} else if (/合作|聯手|一起|合夥|結盟/.test(text)) {
if (warm) { changeTrust(state, npc.id, 5, "提出合作"); npcSay(state, npc, vpick(state, npc, {
  bro: ["我正有此意！跟你合作，我一百個放心。具體怎麼分工，你說了算，我衝鋒。"],
  shrewd: ["合作可以。條件攤開談，利潤怎麼分、風險誰扛，寫清楚我們就幹。"],
  default: ["我正有此意。跟你合作，我放心。具體怎麼分工，你說了算。"],
}));}
else { npcSay(state, npc, `合作可以談。咱們是${npc.relationship || "相識之人"}，但我要先看到你的誠意和實力。拿出點成績來。`);}
} else if (/秘密|真相|到底怎麼回事|告訴我|打聽|消息|行情|最近/.test(text)) {
if (warm || state.flags["secret_" + npc.id]) {
npcSay(state, npc, "既然你問了，我就直說。" + npc.secret);
state.flags["secret_" + npc.id] = true;
} else {
npcSay(state, npc, vpick(state, npc, {
  sly: ["呵，想打聽消息？天下沒有免費的情報。你拿什麼來換？"],
  default: ["這事……我不方便說。等咱們再熟些吧。"],
}));
}
} else if (/生意|合約|合同|簽約|交易|買賣|投資|併購|貸款/.test(text)) {
const doc = pendingDocs(state).find(d => d.npcId === npc.id);
if (doc) {
npcSay(state, npc, `正好，《${doc.title}》還等著你定奪。${doc.deal !== "none" ? "價錢是 " + fmt(doc.amount) + " " + era.currency + "，你可以出價談判，也可以直接簽。" : "你看完之後，簽或不簽，給我個準話。"}`);
} else {
npcSay(state, npc, vpick(state, npc, {
  shrewd: ["生意的事，我最喜歡跟爽快人談。你有什麼想法，說來聽聽，數字要具體。",
    "最近行情不錯，正是出手的好時機。你手頭有什麼計劃？講給我聽聽。"],
  bro: ["談生意？好啊！咱們兄弟聯手，還怕賺不到錢？你說計劃，我跟。"],
  default: ["談生意可以，但親兄弟明算帳，條款得寫清楚。"],
}));
}
} else if (/幫我|求你|拜託|需要你/.test(text)) {
if (warm) { changeTrust(state, npc.id, 2, "坦誠求助"); npcSay(state, npc, vpick(state, npc, {
  bro: ["你開口了，我自然幫！說吧，要我做什麼，上刀山下火海都行。"],
  gentle: ["你需要我，我當然在。說吧，我能為你做什麼？"],
  default: ["你開口了，我自然幫。說吧，要我做什麼？"],
}));}
else npcSay(state, npc, vpick(state, npc, {
  shrewd: ["幫忙可以，但我能得到什麼好處？天下沒有白吃的午餐，你先開條件。"],
  sly: ["求我？呵，那得看你拿什麼來換了。"],
  default: ["幫忙可以，但我能得到什麼好處？天下沒有白吃的午餐。"],
}));
} else if (/你好|早安|午安|晚安|好久不見|在嗎/.test(text)) {
changeTrust(state, npc.id, 2, "打招呼");
const tone = npcTone(state, npc);
npcSay(state, npc, (tone ? tone + " " : "") + pickFresh(state, npc, npc.greet));
} else if (/再見|告辭|先走了|回頭見/.test(text)) {
npcSay(state, npc, vpick(state, npc, {
  gentle: ["路上小心。記得常來找我，我等你。"],
  bro: ["走啦？行，有事隨時敲我，兄弟隨叫隨到！"],
  default: [warm ? "路上小心。記得常來，我等你。" : "慢走，不送。"],
}));
} else if (/厲害|佩服|了不起|真好看|漂亮|帥|聰明/.test(text)) {
changeTrust(state, npc.id, 4, "稱讚");
npcSay(state, npc, vpick(state, npc, {
  gentle: ["你嘴真甜……謝謝，我很開心。你也越來越有魅力了，知道嗎？"],
  bro: ["哈哈，還是你懂我！你也不差，咱們兄弟互相成就。"],
  shrewd: ["過獎。誇我不如拿出成績——你那邊進展如何？"],
  default: [warm ? "你嘴真甜。……謝謝，我很開心。" : "過獎了。你也不差。"],
}));
} else if (/笨|蠢|沒用|滾/.test(text)) {
changeTrust(state, npc.id, -8, "出言不遜");
npcSay(state, npc, vpick(state, npc, {
  bro: ["靠，你說我笨？兄弟我這是替你著急好嗎！有話好好說。"],
  sly: ["呵，罵我？這筆帳，我記下了。走著瞧。"],
  default: ["你說什麼？！……好，很好。這筆帳，我記下了。"],
}));
} else if (mention) {
  // 提到具體的人事物：引用它回話
  changeTrust(state, npc.id, 1, "聊起" + mention.name);
  if (mention.kind === "item") {
    npcSay(state, npc, vpick(state, npc, {
      shrewd: [`${mention.name}？那可是好東西。${mention.desc} 你打算怎麼用它？用對地方，價值翻倍。`],
      bro: [`${mention.name}啊！那玩意兒厲害。你想怎麼用？跟我說，我幫你參謀。`],
      gentle: [`你說${mention.name}……我記得它對你很重要。你想拿它做什麼？慢慢跟我說。`],
      default: [`${mention.name}，我知道。${mention.desc} 你提它，是有什麼打算？`],
    }));
  } else if (mention.kind === "person") {
    npcSay(state, npc, vpick(state, npc, {
      sly: [`${mention.name}？呵，你打聽他做什麼？那個人，可不簡單。`],
      gentle: [`${mention.name}呀……你怎麼突然提起他？發生什麼事了嗎？跟我說說。`],
      bro: [`${mention.name}？那傢伙最近可活躍了。你找他有事？要我幫你約嗎？`],
      default: [`${mention.name}是${mention.npc.role}。你提他，是有什麼事要我幫忙傳話嗎？`],
    }));
  } else if (mention.kind === "place") {
    npcSay(state, npc, vpick(state, npc, {
      gentle: [`${mention.name}……我喜歡那裡。你想去嗎？我陪你一起去，好不好？`],
      bro: [`${mention.name}！好地方。走啊，咱們一起去，順便聊聊正事。`],
      default: [`${mention.name}啊，${mention.desc} 你想去那裡做什麼？`],
    }));
  } else {
    npcSay(state, npc, `《${mention.name}》我記得。${mention.doc && mention.doc.deal !== "none" ? "金額是 " + fmt(mention.doc.amount) + " " + era.currency + "，你想談價還是直接簽？" : "你看完有什麼想法？跟我說說。"}`);
  }
} else if (intent === "question") {
  // 問句：依問題類型真的回答
  changeTrust(state, npc.id, 1, "交談");
  if (/在幹嘛|忙什麼|做什麼|幹嘛/.test(text)) {
    const act = { shrewd: "在看財報，順便等你這句話", bro: "在公司盯著呢，就等你來拿主意", gentle: "在想你最近怎麼樣，正好你就傳訊息來了", formal: "在整理您交辦的文件，隨時待命", sly: "在盤算下一步棋，怎麼，你想參一腳？", auntie: "在忙家裡的事，想著你吃飯了沒", elder: "在書房看書，難得清靜", loyal: "在巡視四周，確保一切安全", calm: "在調配藥材，靜心養性" }[voiceOf(npc)] || "在處理手邊的事";
    npcSay(state, npc, vpick(state, npc, {
      gentle: [`我在${act}。你呢？今天過得好嗎？`],
      bro: [`我${act}。你呢兄弟，今天順不順？`],
      default: [`我${act}。你找我，是有什麼事？`],
    }));
  } else if (/吃了嗎|吃飯了沒/.test(text)) {
    npcSay(state, npc, vpick(state, npc, {
      gentle: ["吃過了，你呢？別忙到忘記吃飯，我會擔心的。"],
      bro: ["吃了！你呢？沒吃的話走，我請你。"],
      auntie: ["阿姨吃過了，倒是你，吃了沒？年輕人三餐要正常！"],
      default: ["吃過了。你呢？別餓著自己。"],
    }));
  } else if (/在哪|去哪|位置/.test(text)) {
    const loc = locationDef(state, npc.location);
    npcSay(state, npc, vpick(state, npc, {
      gentle: [`我在${loc.name}。你想來找我嗎？我等你。`],
      bro: [`我在${loc.name}，你過來啊，咱們當面聊！`],
      default: [`我在${loc.name}。你找我有事？`],
    }));
  } else if (/什麼時候|幾點|何時/.test(text)) {
    npcSay(state, npc, vpick(state, npc, {
      gentle: ["你說什麼時候就什麼時候，我都配合你。不要讓我等太久就好。"],
      shrewd: ["時間你定，但別拖。定好了告訴我，我把行程空出來。"],
      default: ["你定時間，我準時到。定好了跟我說一聲。"],
    }));
  } else if (/為什麼|怎麼會/.test(text)) {
    npcSay(state, npc, warm || state.flags["secret_" + npc.id]
      ? "我跟你說實話吧——" + npc.secret + " 這就是原因，你別往外說。"
      : vpick(state, npc, {
          sly: ["為什麼？呵，有些事，知道得太多可不好。你真想知道，就拿誠意來換。"],
          default: ["這事說來話長。簡單講，各方都在等一個時機——而你，可能就是那個變數。"],
        }));
    if (warm) state.flags["secret_" + npc.id] = true;
  } else if (/怎麼看|覺得|意見|想法/.test(text)) {
    npcSay(state, npc, vpick(state, npc, {
      shrewd: [`我的看法很直接：${state.player.goals ? "你想著「" + state.player.goals + "」，這一步就不能走偏。" : "先算利害，再談感情。"} 你呢，你怎麼想？`],
      gentle: ["我覺得……只要是你認真想做的事，我都支持。你心裡其實已經有答案了，對不對？"],
      bro: ["我的意見？幹就完了！兄弟我挺你到底，失敗了咱們再爬起來。"],
      default: ["我的看法是：先穩住陣腳，再圖進取。你呢，你怎麼想？"],
    }));
  } else if (/能不能|可以嗎|行不行|好嗎/.test(text)) {
    npcSay(state, npc, warm
      ? vpick(state, npc, {
          gentle: ["可以呀，你開口的事，我哪次沒答應過？說吧，要我怎麼做。"],
          bro: ["能！必須能！你說怎麼做，我立刻動起來。"],
          default: ["可以。你說吧，要我怎麼配合？"],
        })
      : vpick(state, npc, {
          shrewd: ["能不能，要看條件。你把計劃講清楚，我再決定。"],
          default: ["這個嘛……要看情況。你先說說你的打算。"],
        }));
  } else {
    npcSay(state, npc, vpick(state, npc, {
      shrewd: [`你問「${echoOf(text)}」——我的答案是：關鍵在你下一步怎麼走。把你的想法講清楚，我幫你算利害。`],
      gentle: [`你問的這個……我想了想，覺得只要我們一起面對，就沒什麼過不去的。你是怎麼想的？`],
      bro: [`你問我「${echoOf(text)}」？兄弟我的答案就一句：幹就完了，怕什麼！你到底在猶豫啥？`],
      default: [`這事說來話長。簡單講，就是各方都在等一個時機——而你，可能就是那個變數。你怎麼看？`],
    }));
  }
} else {
  // 閒聊：接住他說的話題往下聊，不套模板
  changeTrust(state, npc.id, 1, "交談");
  const echo = echoOf(text);
  npcSay(state, npc, vpick(state, npc, {
    bro: [`「${echo}」——哈哈，你這話我愛聽。然後呢？接著說，兄弟我聽著呢。`,
      `嗯，你說的我懂。${prevTopic ? "剛才聊到" + prevTopic + "，正好接著說。" : "最近你那邊怎麼樣？有沒有什麼新進展？"}`],
    gentle: [`嗯，我聽著呢。你說「${echo}」，我都記在心裡了。然後呢？慢慢說，我不急。`,
      `跟你說話，總讓人安心。你今天過得好嗎？有沒有想跟我分享的事？`],
    shrewd: [`「${echo}」，有意思。這話背後，你真正的打算是什麽？說出來，我們算算這筆帳。`,
      `我聽懂了。${state.player.goals ? "你不是一直想著「" + state.player.goals + "」嗎？這一步，可別走偏了。" : "接下來你打算怎麼做？給我一個具體的計劃。"}`],
    sly: [`呵，「${echo}」……你這話裡，怕是還藏著別的意思吧？說吧，到底想幹什麼？`],
    formal: [`收到。您說的「${echo}」，我記下了。需要我這邊配合做什麼，您儘管吩咐。`],
    auntie: [`哎喲，你說「${echo}」，阿姨聽著呢。最近吃得好睡得好嗎？別光忙事業，身體要顧。`],
    elder: [`「${echo}」……嗯，老夫聽著。話說回來，你下一步打算如何？`],
    loyal: [`你說的我都記下了。放心，有我在，沒人能動你分毫。接下來要我做什麼？`],
    calm: [`「${echo}」，嗯。心靜下來，事情自然就清楚了。你慢慢說。`],
    default: [`「${echo}」——原來如此。你的想法，總是跟別人不一樣。接下來你打算怎麼做？`,
      warm ? "嗯，我聽著呢。你說的，我都記在心裡。然後呢？" : "哦？有點意思，繼續說。"],
  }));
}
}

/* ───────────────────────── 主輸入處理 ───────────────────────── */
function processInput(state, rawText, mode, opts) {
opts = opts || {};
const era = eraOf(state);
const text = (rawText || "").trim();
if (!text) return state;
state.actionCount += 1;

// 模式判定：說話模式，或以「說：」開頭
let isSay = mode === "say";
let content = text;
const sayPrefix = text.match(/^(說|對他說|對她說|開口說)[：:]\s*(.+)$/);
if (sayPrefix) { isSay = true; content = sayPrefix[2];}

if (isSay) {
// 玩家台詞逐字呈現，絕不改寫
pushLog(state, "player-say", state.player.name, content);
const autoSay = autoWorldFromText(state, content, opts);
if (!autoSay.pending) respondToSpeech(state, content);
advanceTime(state, 1);
checkQuests(state);
return state;
}

pushLog(state, "player-act", state.player.name, text);
const t = text;
if (tryLifeText(state, t)) { checkQuests(state); return state; }

// ── 查看類 ──
if (/^(幫助|玩法|說明|help)$/i.test(t)) {
pushLog(state, "system", null, "✍️ 輸入行動或切換說話模式開口。可以：前往地點、調查四周、查看文件、談生意出價、使用道具、送禮、休息、工作。右上角「✏️ 人設／背景」隨時可改你與 NPC 的人設。點「玩法」看詳細說明。");
return state;
}
if (/查看四周|環顧|看看周圍|觀察|四周/.test(t)) { lookAround(state); advanceTime(state, 1); return state;}
if (/查看文件|看文件|文件匣|打開文件|讀文件/.test(t)) {
const docs = pendingDocs(state);
if (docs.length) pushLog(state, "system", null, `🗂️ 待處理文件：${docs.map(d => `《${d.title}》（${d.type}，來自 ${d.from}${d.deal!== "none"? "，" + fmt(d.amount) + " " + era.currency: ""}）`).join("；")}。點文件即可閱讀；合約可簽署／談判，書信可在彈窗裡用手機回覆。`);
else pushLog(state, "system", null, "🗂️ 目前沒有待處理的文件。探索或推進劇情，可能會有新文件送達。");
return state;
}
if (/背包|道具|物品欄|查看物品/.test(t)) {
if (state.inventory.length) pushLog(state, "system", null, `🎒 背包：${state.inventory.map(i => `${i.icon} ${i.name}×${i.qty}`).join("、")}。輸入「使用＋道具名」或點道具即可使用。`);
else pushLog(state, "system", null, "🎒 背包是空的。調查四周或完成任務可以獲得道具。");
return state;
}
if (/人設|身份卡|我的背景|查看身份/.test(t)) {
const p = state.player;
pushLog(state, "system", null, `🪪 ${p.name}，${p.age}歲，${p.background}` +
(p.personality ? `｜性格：${p.personality}` : "") + (p.appearance ? `｜外貌：${p.appearance}` : "") +
(p.goals ? `｜目標：${p.goals}` : "") + `｜金錢 ${fmt(p.money)} ${era.currency}｜「${p.org}」` +
(p.assets ? `｜資產：${p.assets}` : "") + `｜世界「${state.world.name}」：${state.world.background || ""}（右上角「✏️ 人設／背景」隨時可改）`);
return state;
}
if (/狀態|數值|我的錢|餘額|資產/.test(t)) {
const p = state.player;
pushLog(state, "system", null, `📊 ${p.name}｜金錢 ${fmt(p.money)} ${era.currency}｜聲望 ${p.reputation}｜健康 ${p.health}｜精力 ${p.energy}｜「${p.org}」估值 ${fmt(p.companyValue)}｜每日被動收入 ${fmt(p.passiveIncome)}`);
return state;
}

// ── 文件操作（文字版）──
const docMention = state.documents.find(d => d.status === "pending" && (t.includes(d.title) || t.includes(d.type)));
if (/簽署|簽字|簽約|落款|畫押/.test(t)) {
const doc = (docMention && isContractDocument(docMention)) ? docMention : pendingDocs(state).find(isContractDocument);
if (doc) signDocument(state, doc);
else if (docMention) signDocument(state, docMention);
else pushLog(state, "system", null, "目前沒有待簽署的文件。");
advanceTime(state, 1); maybeEvent(state); return state;
}
if (/拒絕|不簽|退回文件|撕掉/.test(t)) {
const doc = (docMention && isContractDocument(docMention)) ? docMention : pendingDocs(state).find(isContractDocument);
if (doc) rejectDocument(state, doc);
else if (docMention) rejectDocument(state, docMention);
else pushLog(state, "system", null, "目前沒有可拒絕的文件。");
advanceTime(state, 1); return state;
}
if (/談判|討價還價|議價|壓價|還價/.test(t)) {
const doc = docMention || pendingDocs(state).find(d => d.deal!== "none");
if (doc) startNegotiation(state, doc);
else pushLog(state, "system", null, "目前沒有可談判的交易文件。");
return state;
}

// ── 道具使用 / 送禮 ──
const invMention = state.inventory.find(i => t.includes(i.name) || t.includes(i.name.replace(/母親留下的|一疊|一罈|「聽雨」|舊劍/g, "")) ||
Object.keys(era.items).some(id => id === i.id && t.includes(era.items[id].name.slice(0, 2))));
const npcMention = allNpcs(state).find(n => t.includes(n.name));
if (/送給|贈給|給.*禮物|送禮/.test(t) && invMention) {
const npc = npcMention || presentNpcs(state)[0];
if (npc) giveItem(state, invMention.id, npc);
else pushLog(state, "narrator", null, "這裡沒有可以送禮的對象。先去找人吧。");
advanceTime(state, 1); return state;
}
if ((/使用|服用|吃下|喝下|打開|亮出|出示|展開|研讀|兌換|啟動/.test(t)) && invMention) {
useItem(state, invMention.id);
advanceTime(state, 1); maybeEvent(state); return state;
}

// ── 移動（已有地點，或說到任何新地方自動建場景切過去）+ 遇到新人物自動加入 ──
const dest = allLocations(state).find(l => l.id!== state.locationId &&
(t.includes(l.name) || l.keywords.some(k => k.length >= 2 && t.includes(k))));
if (dest && /去|前往|到|回|走|出發|逛|切換|換到/.test(t)) {
  if (!opts.sceneConfirmed) {
    state.pendingScene = { locId: dest.id, name: dest.name, specs: parseCharacterSpecs(state, t), companionIds: companionIdsFromText(state, t), sourceText: t };
    pushLog(state, "system", null, `📍 要前往「${dest.name}」嗎？按下方「確認前往」才會跳換場景，取消就留在這裡繼續。`);
    return state;
  }
  parseCharacterSpecs(state, t).forEach(spec => addCustomNpc(state, Object.assign({}, spec, { location: dest.id }), { auto: true }));
  state.companions = companionIdsFromText(state, t);
  travelTo(state, dest);
  advanceTime(state, 1); maybeEvent(state); return state;
}
const auto = autoWorldFromText(state, t, opts);
if (auto.pending) return state;
if (auto.moved || auto.added.length) {
advanceTime(state, 1); maybeEvent(state); checkQuests(state); return state;
}

// ── 休息 / 睡覺 ──
if (/休息|睡覺|睡一覺|打坐|歇息|補眠|躺下/.test(t)) {
const p = state.player;
p.energy = clamp(p.energy + 45, 0, 100);
p.health = clamp(p.health + 8, 0, 100);
pushLog(state, "narrator", null, pick(state, [
"你找了個安靜的地方休息，緊繃的神經慢慢鬆開。醒來時，頭腦清明了許多。",
"你閉目養神，把近日的局勢在腦中過了一遍。下一步棋，漸漸清晰。",
]));
pushLog(state, "system", null, `⚡ 精力恢復至 ${p.energy}，❤️ 健康 ${p.health}`);
advanceTime(state, 2);
return state;
}

// ── 工作 / 經營 ──
if (/工作|經營|打理|上班|接鏢|行俠|主持|處理業務|賺錢|做生意/.test(t)) {
const p = state.player;
if (p.energy < 15) {
pushLog(state, "narrator", null, "你累得眼皮打架，再硬撐下去只會出錯。先休息吧。");
return state;
}
const base = era.moneyDefault * 0.03;
const earn = Math.round(base * (0.6 + p.reputation / 100) * (0.7 + rand(state) * 0.7));
p.money += earn;
p.companyValue += Math.round(earn * 0.6);
p.energy = clamp(p.energy - 14, 0, 100);
if (rand(state) < 0.4) { p.reputation = clamp(p.reputation + 2, 0, 100);}
pushLog(state, "narrator", null, `你專心${era.workVerb}，忙得腳不沾地。等回過神來，帳目上已經多了一筆進項。`);
pushLog(state, "system", null, `💰 +${fmt(earn)} ${era.currency}（餘額 ${fmt(p.money)}），⚡ 精力 ${p.energy}`);
advanceTime(state, 2); maybeEvent(state); checkQuests(state); return state;
}

// ── 修煉 / 學習 / 訓練 ──
if (/修煉|練功|學習|讀書|訓練|鍛鍊|研究|進修/.test(t)) {
const p = state.player;
p.health = clamp(p.health + 6, 0, 100);
p.reputation = clamp(p.reputation + 2, 0, 100);
p.energy = clamp(p.energy - 10, 0, 100);
pushLog(state, "narrator", null, "你沉下心來精進自己。汗水不會騙人，你能感覺到自己比昨天更強了一點。");
pushLog(state, "system", null, `❤️ 健康 ${p.health}，⭐ 聲望 ${p.reputation}，⚡ 精力 ${p.energy}`);
advanceTime(state, 2); checkQuests(state); return state;
}

// ── 吃飯 ──
if (/吃飯|吃東西|用餐|吃麵|下館子|點菜/.test(t)) {
const cost = Math.max(5, Math.round(era.moneyDefault * 0.005));
if (state.player.money >= cost) {
state.player.money -= cost;
state.player.health = clamp(state.player.health + 7, 0, 100);
state.player.energy = clamp(state.player.energy + 12, 0, 100);
pushLog(state, "narrator", null, "你好好吃了一頓，熱湯下肚，整個人都活過來了。");
pushLog(state, "system", null, `💸 -${fmt(cost)} ${era.currency}，❤️ 健康 ${state.player.health}，⚡ 精力 ${state.player.energy}`);
} else {
pushLog(state, "narrator", null, "你摸了摸口袋——錢不夠下館子了。得先想辦法賺錢。");
}
advanceTime(state, 1); return state;
}

// ── 調查 / 探索 ──
if (/調查|探索|翻找|搜尋|尋找|打聽|查看|檢查|翻看/.test(t)) {
investigate(state);
advanceTime(state, 1); maybeEvent(state); checkQuests(state); return state;
}

// ── 購買 ──
if (/買|購買|採購/.test(t)) {
const amount = parseAmount(t);
const cost = amount || Math.round(era.moneyDefault * 0.04);
if (state.player.money < cost) {
pushLog(state, "narrator", null, `你看了看價格——${fmt(cost)} ${era.currency}，以你現在的財力，還買不起。`);
} else {
state.player.money -= cost;
const ids = Object.keys(era.items);
pushLog(state, "narrator", null, `你花了 ${fmt(cost)} ${era.currency}，買下了心儀之物。`);
addItem(state, pick(state, ids), 1);
pushLog(state, "system", null, `💸 餘額 ${fmt(state.player.money)} ${era.currency}`);
}
advanceTime(state, 1); return state;
}

// ── 與 NPC 互動（行動模式提到 NPC）──
if (npcMention) {
if (!presentNpcs(state).find(n => n.id === npcMention.id)) {
const loc = locationDef(state, npcMention.location);
pushLog(state, "narrator", null, `${npcMention.name}不在這裡。聽說他／她通常在${loc.name}。輸入「前往${loc.name}」去找他／她。`);
return state;
}
if (/問|打聽|請教/.test(t)) {
// 把問題轉交對話引擎，但不替玩家編台詞：僅以行動描述呈現，NPC 回應內容
respondToSpeech(state, t.replace(npcMention.name, ""));
} else if (/擁抱|抱住|牽手|親/.test(t)) {
const trust = state.npcs[npcMention.id].trust;
if (trust >= 60) { changeTrust(state, npcMention.id, 6, "親近"); npcSay(state, npcMention, "……你突然這樣，我心跳好快。別放開，好嗎？");}
else { changeTrust(state, npcMention.id, -4, "唐突"); npcSay(state, npcMention, "你做什麼？請你放尊重一點。");}
} else if (/打|揍|攻擊|動手|教訓/.test(t)) {
changeTrust(state, npcMention.id, -15, "動手");
state.player.health = clamp(state.player.health - 8, 0, 100);
state.player.reputation = clamp(state.player.reputation - 5, 0, 100);
pushLog(state, "narrator", null, `你與${npcMention.name}動起手來，場面一度混亂。等被人拉開，你身上掛了彩，名聲也受了損。`);
npcSay(state, npcMention, "你瘋了嗎？！這件事，我絕不會善罷甘休！");
pushLog(state, "system", null, `❤️ 健康 ${state.player.health}，⭐ 聲望 ${state.player.reputation}`);
} else {
npcSay(state, npcMention, pick(state, npcMention.greet));
changeTrust(state, npcMention.id, 1, "互動");
}
advanceTime(state, 1); maybeEvent(state); checkQuests(state); return state;
}

// ── 通用行動：依場景敘事，小幅推進 ──
const loc = locationDef(state, state.locationId);
const here = presentNpcs(state);
pushLog(state, "narrator", null, pick(state, [
`你在付諸行動。事情的發展雖不如預想中轟轟烈烈，卻也悄悄推動了局勢。`,
`你下定決心，開始行動。周遭的人投來目光——你的每一步，都在改寫原書的劇情。`,
`你依自己的想法行事。命運的齒輪，發出輕微的轉動聲。`,
]));
if (here.length && rand(state) < 0.55) {
const n = here[0];
npcSay(state, n, pick(state, [
"你這一步，走得妙。我開始期待接下來的發展了。",
"原來你打的是這個主意……有意思。",
state.npcs[n.id].trust >= 60? "不管你做什麼決定，我都站在你這邊。": "哼，我倒要看看你能玩出什麼花樣。",
]));
}
const roll = rand(state);
if (roll < 0.3) {
const gain = Math.round(era.moneyDefault * 0.015 * (0.5 + rand(state)));
state.player.money += gain;
pushLog(state, "system", null, `💰 意外進帳 +${fmt(gain)} ${era.currency}（餘額 ${fmt(state.player.money)}）`);
} else if (roll < 0.55) {
state.player.reputation = clamp(state.player.reputation + 2, 0, 100);
pushLog(state, "system", null, `⭐ 聲望 +2（目前 ${state.player.reputation}）`);
}
advanceTime(state, 1);
maybeEvent(state);
checkQuests(state);
return state;
}

/* ───────────────────────── 存檔（本機 + 雲端，更新不遺失） ─────────────────────────
   本機存檔永遠保留（離線、登出、更新 App 都不會消失），並留一份備份；
   登入後自動同步到雲端，換裝置登入同一帳號即可接續。
   合併規則：以 savedAt 時間戳較新者勝；明確捨棄存檔會記墓碑時間，
   避免舊雲端存檔在下次登入時「復活」。 */
const SAVE_KEY = "book-life-save-v1"; // 舊版單存檔（遷移來源）
const SAVE_BACKUP_KEY = "book-life-save-backup-v1";
const SAVE_DELETED_KEY = "book-life-save-deleted-at";
const AUTH_KEY = "book-life-auth-v1";
const LIBRARY_KEY = "book-life-library-v1"; // 書架索引：多本書各自獨立存檔
function bookSaveKey(bookId) { return "book-life-save-v1:" + bookId; }
function bookBackupKey(bookId) { return "book-life-save-backup-v1:" + bookId; }
function bookDeletedKey(bookId) { return "book-life-save-deleted-at:" + bookId; }
function readLibrary() {
  try {
    const lib = JSON.parse(localStorage.getItem(LIBRARY_KEY) || "null");
    if (lib && Array.isArray(lib.books)) return lib;
  } catch (e) {}
  return { activeId: null, books: [] };
}
function writeLibrary(lib) { try { localStorage.setItem(LIBRARY_KEY, JSON.stringify(lib)); } catch (e) {} }
function activeBookId() { return readLibrary().activeId; }
function setActiveBook(bookId) {
  const lib = readLibrary(); lib.activeId = bookId; writeLibrary(lib); return bookId;
}
function upsertLibraryEntry(state) {
  const lib = readLibrary();
  const entry = { id: state.bookId, title: state.bookTitle || state.world.name,
    eraId: state.eraId, playerName: state.player.name, day: state.day,
    updatedAt: state.savedAt || Date.now() };
  const i = lib.books.findIndex(b => b.id === state.bookId);
  if (i >= 0) lib.books[i] = entry; else lib.books.push(entry);
  lib.activeId = state.bookId;
  writeLibrary(lib);
}
/* 舊單存檔遷移進書架（只做一次，不刪舊 key 以防萬一） */
function migrateLegacySave() {
  try {
    const lib = readLibrary();
    if (lib.books.length) return;
    const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem(SAVE_BACKUP_KEY);
    if (!raw) return;
    const old = migrateState(JSON.parse(raw));
    if (!old.bookId || old.bookId === "book-default") old.bookId = "book-legacy";
    localStorage.setItem(bookSaveKey(old.bookId), JSON.stringify(old));
    upsertLibraryEntry(old);
  } catch (e) {}
}
function listLocalBooks() {
  migrateLegacySave();
  const lib = readLibrary();
  return lib.books.map(b => {
    let save = null;
    try { const raw = localStorage.getItem(bookSaveKey(b.id)); if (raw) save = migrateState(JSON.parse(raw)); } catch (e) {}
    return Object.assign({}, b, { save, active: b.id === lib.activeId });
  }).filter(b => b.save).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}
function saveGame(state, opts) {
  try {
    migrateState(state);
    if (!opts || !opts.keepTimestamp) state.savedAt = Date.now();
    const key = bookSaveKey(state.bookId);
    const prev = localStorage.getItem(key);
    if (prev) localStorage.setItem(bookBackupKey(state.bookId), prev);
    localStorage.setItem(key, JSON.stringify(state));
    localStorage.removeItem(bookDeletedKey(state.bookId));
    upsertLibraryEntry(state);
    if (typeof window !== "undefined" && window.__bookLifeOnSave) window.__bookLifeOnSave(state);
    return true;
  } catch (e) { return false; }
}
function loadGame(bookId) {
  try {
    migrateLegacySave();
    const id = bookId || activeBookId();
    if (id) {
      const raw = localStorage.getItem(bookSaveKey(id)) || localStorage.getItem(bookBackupKey(id));
      if (raw) return migrateState(JSON.parse(raw));
    }
    const books = listLocalBooks();
    return books.length ? books[0].save : null;
  } catch (e) { return null; }
}
function deleteLocalBook(bookId) {
  try {
    localStorage.removeItem(bookSaveKey(bookId));
    localStorage.removeItem(bookBackupKey(bookId));
    localStorage.setItem(bookDeletedKey(bookId), String(Date.now()));
    const lib = readLibrary();
    lib.books = lib.books.filter(b => b.id !== bookId);
    if (lib.activeId === bookId) lib.activeId = lib.books.length ? lib.books[0].id : null;
    writeLibrary(lib);
  } catch (e) {}
}
function discardSave(bookId) {
  const id = bookId || activeBookId();
  if (id) deleteLocalBook(id);
  try { localStorage.setItem(SAVE_DELETED_KEY, String(Date.now())); } catch (e) {}
}
function saveDeletedAt(bookId) {
  try {
    const id = bookId || activeBookId();
    return Number(localStorage.getItem(id ? bookDeletedKey(id) : SAVE_DELETED_KEY)) || 0;
  } catch (e) { return 0; }
}
/* 純函式合併：回傳應採用的存檔（較新者），供 UI 與測試共用 */
function chooseNewerSave(local, cloud, deletedAt) {
  if (local) migrateState(local);
  if (cloud) migrateState(cloud);
  const lt = local ? (local.savedAt || 0) : 0;
  const ct = cloud ? (cloud.savedAt || 0) : 0;
  if (cloud && deletedAt && deletedAt >= ct && lt <= deletedAt) return null; // 已捨棄，不復活
  if (cloud && ct > lt) return cloud;
  return local || cloud || null;
}


/* ══════════ 模擬人生生活引擎（2.0） ══════════ */
const NEED_DEFS = [
  { id:"hunger", icon:"🍚", name:"飽食" }, { id:"energy", icon:"⚡", name:"精力" },
  { id:"hygiene", icon:"🛁", name:"衛生" }, { id:"bladder", icon:"🚽", name:"膀胱" },
  { id:"social", icon:"💬", name:"社交" }, { id:"fun", icon:"🎮", name:"娛樂" },
  { id:"comfort", icon:"🛋️", name:"舒適" },
];
const SKILL_DEFS = [
  { id:"cooking", icon:"🍳", name:"廚藝" }, { id:"fitness", icon:"💪", name:"健身" },
  { id:"charm", icon:"✨", name:"魅力" }, { id:"logic", icon:"🧠", name:"邏輯" },
  { id:"creative", icon:"🎨", name:"創意" },
];
const FURNITURE = [
  { id:"sofa", icon:"🛋️", name:"舒服沙發", price:3000, comfort:8, fun:2 },
  { id:"tv", icon:"📺", name:"大電視", price:6000, comfort:4, fun:10 },
  { id:"bed", icon:"🛏️", name:"好床墊", price:5000, comfort:10, fun:0 },
  { id:"desk", icon:"🖥️", name:"工作桌＋電腦", price:8000, comfort:5, fun:4 },
  { id:"plant", icon:"🪴", name:"綠色盆栽", price:800, comfort:4, fun:0 },
  { id:"lamp", icon:"💡", name:"暖光立燈", price:1200, comfort:5, fun:0 },
  { id:"console", icon:"🎮", name:"遊戲主機", price:9000, comfort:2, fun:14 },
  { id:"bath", icon:"🛁", name:"按摩浴缸", price:12000, comfort:14, fun:4 },
  { id:"kitchen", icon:"🍳", name:"高級廚具組", price:7000, comfort:6, fun:2 },
  { id:"bookshelf", icon:"📚", name:"整牆書櫃", price:4500, comfort:6, fun:4 },
];
function lifeScale(state){ const e=eraOf(state); return Math.max(0.01,(e.moneyDefault||50000)/50000); }
function lifePrice(state,n){ return Math.max(1,Math.round(n*lifeScale(state))); }

/* ── 2.0.1 玩家人設也要被世界認真對待 ──
   身份/職業/作息/性格/財富影響：開局時間與狀態、可用行動（開會決策/上課考試/
   夜班上班/獨處充電）、行動結果、隨機事件、NPC 態度。設定了就真的不一樣。 */
function playerProfile(state){
  const pl=state.player||{};
  const t=[pl.background,pl.org,pl.personality,pl.goals,pl.assets,pl.backstory].filter(Boolean).join("；");
  return {
    chairman:/董事長|總裁|CEO|老闆|老板|創始人|集團/.test(t),
    student:/學生|學子|大學生|高中生|研究生|校園/.test(t),
    nightShift:/夜班|大夜|夜勤|值夜|通宵工作/.test(t),
    introvert:/內向|社恐|安靜|不愛社交|喜歡獨處|宅/.test(t),
    extrovert:/外向|活潑|愛交朋友|社交達人|熱情開朗/.test(t),
    wealthy:(pl.money||0)>=500000||/有錢|富豪|豪門|別墅|跑車|豪車|鉅富/.test(t),
    poor:(pl.money||0)<3000&&!/有錢|富|別墅/.test(t),
    like:((t.match(/(?:喜歡|愛吃|愛喝|最愛)([^，。；、！？]{1,8})/)||[])[1]||"").trim(),
    dislike:((t.match(/(?:討厭|最怕|怕|忌諱|不喜歡)([^，。；、！？]{1,8})/)||[])[1]||"").trim(),
  };
}
const PERSONA_ACTIONS=[
 {id:"meeting",icon:"🏢",name:"開會決策",scenes:["work","home","general"],hours:3,needs:{energy:-20,social:15,fun:-5},skill:"logic",work:true,when:"chairman",text:"主持會議、拍板決策，下屬們把你的話都記下來了。"},
 {id:"exam",icon:"📝",name:"上課考試",scenes:["general","work","park"],hours:3,needs:{energy:-18,fun:-8,social:10},skill:"logic",when:"student",text:"上完課又考完試，腦袋快冒煙，但學到很多。"},
 {id:"nightwork",icon:"🌙",name:"夜班上班",scenes:["work","home","general"],hours:6,needs:{energy:-35,hunger:-25,fun:-10},work:true,when:"nightShift",text:"夜班熬過去了，天亮下班，城市才剛醒。"},
 {id:"alone",icon:"🛋️",name:"獨處充電",scenes:["home","park","general"],hours:2,needs:{fun:30,comfort:25,energy:10},when:"introvert",text:"一個人安安靜靜待著，電量慢慢充回來了。"},
 {id:"party",icon:"🎉",name:"聚會派對",scenes:["food","shop","general","park"],hours:3,cost:300,needs:{social:60,fun:50,energy:-15},social:true,when:"extrovert",text:"跟朋友們玩瘋了，你就是全場氣氛擔當。"},
];
const PERSONA_EVENTS={
 nightShift:[{text:"🌙 夜班同事問你要不要換班，下週他有事。",choices:[{label:"答應換班",reply:"你答應了，同事欠你一個人情。",needs:{social:15,energy:-10}},{label:"婉拒",reply:"你婉拒了，自己的作息自己顧。",needs:{comfort:10}}]},
  {text:"🍜 深夜下班，路邊宵夜攤還亮著燈。",choices:[{label:"吃一碗熱的",reply:"深夜的熱湯，是一天最好的結尾。",needs:{hunger:40,comfort:20},cost:150},{label:"回家睡覺",reply:"你忍住回家，倒頭就睡。",needs:{energy:25}}]}],
 student:[{text:"📚 明天有重要考試，朋友約你出去玩。",choices:[{label:"在家複習",reply:"你複習到深夜，心裡踏實多了。",skill:"logic",needs:{energy:-15}},{label:"出去放鬆",reply:"玩得很開心，考試就……隨緣吧。",needs:{fun:35,social:25}}]}],
 chairman:[{text:"🏢 董事會臨時要你拍板一個大投資案。",choices:[{label:"果斷批准",reply:"你拍板了，團隊立刻動起來。",money:20000,needs:{energy:-10}},{label:"再評估",reply:"你要求更多數據，謹慎是你的風格。",skill:"logic"}]}],
 introvert:[{text:"📱 朋友傳訊息約聚餐，去了要社交一整晚。",choices:[{label:"去一下就走",reply:"你露了臉，聊了幾句就先回家充電。",needs:{social:25,energy:-15}},{label:"婉拒，在家休息",reply:"你婉拒了，在家安安靜靜，舒服。",needs:{comfort:25,fun:15}}]}],
 wealthy:[{text:"🥂 慈善晚宴邀請函送到了，圈子裡的人都會去。",choices:[{label:"出席捐款",reply:"你出手大方，名聲又漲了一截。",cost:5000,needs:{social:30,fun:20}},{label:"低調不去",reply:"你把邀請函收進抽屜，低調過日子。",needs:{comfort:15}}]}],
};
function deriveJob(state){
  const t=((state.player.background||"")+" "+(state.player.org||"")+" "+(state.player.assets||""));
  if(/董事長|總裁|繼承人|老闆|集團|侯|王爺|掌門/.test(t)) return {title:"老闆／掌權者",salary:30000};
  if(/學生|學子|弟子|校園/.test(t)) return {title:"學生（兼職）",salary:3000};
  if(/夜班|大夜|夜勤|值夜/.test(t)) return {title:"夜班工作者",salary:10000};
  if(/老師|教師|教授/.test(t)) return {title:"老師",salary:11000};
  if(/醫|大夫|郎中/.test(t)) return {title:"醫生",salary:16000};
  if(/廚|餐廳/.test(t)) return {title:"廚師",salary:9000};
  if(/商|生意|商行|業務/.test(t)) return {title:"商人／業務",salary:12000};
  if(/侍衛|鏢|劍客|俠/.test(t)) return {title:"護衛／鏢師",salary:8000};
  return {title:"上班族",salary:8000};
}
function ensureLife(state){
  if(!state.life||typeof state.life!=="object") state.life={};
  const L=state.life;
  const pp=playerProfile(state);
  if(L.hour==null) L.hour=pp.nightShift?16:8; // 夜班人下午起床
  if(!L.needs) L.needs={hunger:75,energy:85,hygiene:80,bladder:85,social:pp.introvert?80:65,fun:60,comfort:pp.wealthy?80:65};
  NEED_DEFS.forEach(d=>{ if(L.needs[d.id]==null)L.needs[d.id]=70; L.needs[d.id]=clamp(Math.round(L.needs[d.id]),0,100); });
  if(!L.skills) L.skills={};
  SKILL_DEFS.forEach(d=>{ if(!L.skills[d.id])L.skills[d.id]={lv:1,xp:0}; });
  if(!L.job){ const j=deriveJob(state); L.job={title:j.title,level:1,xp:0,salary:j.salary,worked:0}; }
  if(!Array.isArray(L.furniture)) L.furniture=[];
  if(L.pendingEvent===undefined) L.pendingEvent=null;
  if(!L.lastResult) L.lastResult=pp.nightShift?"下午四點，你睡醒了。夜班人的白天才剛開始，看看需求條吧！"
    :pp.chairman?"新的一天，集團還等著你拍板。看看需求條，點一個行動吧！"
    :pp.student?"新的一天，課表排得滿滿的。看看需求條，點一個行動吧！"
    :"新的一天開始了。看看需求條，點一個行動吧！";
  // 住所影響舒適下限：別墅/豪宅舒服，宿舍普通
  const f=state.facts||{};
  L.homeBonus=(f.housing==="villa"||f.housing==="mansion"||f.housing==="palace")?20:(f.ownedHome?10:0);
  L.furnitureBonus=L.furniture.reduce((a,id)=>{const x=FURNITURE.find(y=>y.id===id);return a+(x?x.comfort:0);},0);
  return L;
}
function lifeMood(state){
  const L=ensureLife(state); const vals=NEED_DEFS.map(d=>L.needs[d.id]);
  const avg=vals.reduce((a,b)=>a+b,0)/vals.length; const low=Math.min.apply(null,vals);
  const score=avg-(low<25?18:low<40?8:0);
  if(score>=75)return{icon:"😄",name:"超開心",score};
  if(score>=60)return{icon:"🙂",name:"心情不錯",score};
  if(score>=45)return{icon:"😐",name:"普通",score};
  if(score>=30)return{icon:"😖",name:"不太舒服",score};
  return{icon:"😫",name:"快崩潰了",score};
}
function lifeClock(state){ const h=ensureLife(state).hour%24; const label=h<5?"深夜":h<8?"清晨":h<11?"早上":h<14?"中午":h<17?"下午":h<19?"傍晚":h<23?"晚上":"深夜"; return {hour:h,label,text:label+" "+String(h).padStart(2,"0")+":00"}; }
function sceneKind(state){
  const loc=locationDef(state,state.locationId); const n=(loc.name||"")+(loc.id||"");
  if(loc.id===homeLocationId(state)||/家|別墅|公寓|出租屋|閨房|書房|客棧|宿舍|莊園|府邸/.test(n))return"home";
  if(/公司|辦公|董事|銀行|正廳|山門|集團|會議/.test(n))return"work";
  if(/咖啡|餐廳|酒樓|茶/.test(n))return"food";
  if(/商場|市集|小鎮|市場|街/.test(n))return"shop";
  if(/花園|竹林|校園|古寺|碼頭|公園|海邊|學校/.test(n))return"park";
  return"general";
}
const LIFE_ACTIONS=[
 {id:"eat_home",icon:"🍚",name:"吃家常飯",scenes:["home"],hours:1,cost:60,needs:{hunger:45,comfort:5},text:"吃了一頓熱飯，肚子舒服多了。"},
 {id:"cook",icon:"🍳",name:"自己煮飯",scenes:["home"],hours:2,cost:40,needs:{hunger:55,fun:8},skill:"cooking",text:"親手煮了一桌菜，成就感滿滿。"},
 {id:"sleep",icon:"😴",name:"睡覺",scenes:["home"],hours:6,needs:{energy:75,comfort:10,hunger:-15,bladder:-25},text:"睡了一大覺，醒來神清氣爽。"},
 {id:"nap",icon:"💤",name:"小睡一下",scenes:["home","general","park"],hours:1,needs:{energy:25,comfort:5},text:"瞇了一會兒，精神回來一點。"},
 {id:"shower",icon:"🚿",name:"洗澡",scenes:["home"],hours:1,needs:{hygiene:70,comfort:8,fun:4},text:"洗得香香的，整個人清爽了。"},
 {id:"toilet",icon:"🚽",name:"上廁所",scenes:["home","work","food","shop","park","general"],hours:0,needs:{bladder:85,comfort:5},text:"解決了，舒服！"},
 {id:"tv",icon:"📺",name:"看電視",scenes:["home"],hours:2,needs:{fun:40,comfort:15,energy:-5},text:"追了兩集劇，笑到不行。"},
 {id:"phone",icon:"📱",name:"滑手機",scenes:["home","work","food","shop","park","general"],hours:1,needs:{fun:22,social:10,energy:-4},text:"滑了一小時手機，看到好多有趣的東西。"},
 {id:"game",icon:"🎮",name:"打電動",scenes:["home"],hours:2,needs:{fun:48,energy:-8,hunger:-8},text:"打電動打到忘我，超爽。"},
 {id:"clean",icon:"🧹",name:"打掃家裡",scenes:["home"],hours:1,needs:{comfort:22,hygiene:8,energy:-10},text:"家裡變得乾淨整齊，心情都好了。"},
 {id:"read",icon:"📖",name:"讀書學習",scenes:["home","park","general"],hours:2,needs:{fun:12,energy:-6},skill:"logic",text:"讀了兩小時書，腦袋變聰明了。"},
 {id:"draw",icon:"🎨",name:"畫畫創作",scenes:["home","park"],hours:2,needs:{fun:30,energy:-5},skill:"creative",text:"完成了一幅作品，自己看了都滿意。"},
 {id:"work",icon:"💼",name:"上班工作",scenes:["work","general","home"],hours:4,needs:{energy:-28,hunger:-22,fun:-12,social:8,bladder:-20},skill:"logic",work:true,text:"認真工作了半天。"},
 {id:"parttime",icon:"🧑‍🍳",name:"打工兼職",scenes:["food","shop","general","work"],hours:3,needs:{energy:-22,hunger:-18,social:10},parttime:true,text:"打工結束，領到工錢。"},
 {id:"study",icon:"🎓",name:"上課進修",scenes:["park","work","general"],hours:3,cost:300,needs:{energy:-15,fun:5},skill:"logic",text:"上完一堂課，學到不少新東西。"},
 {id:"eat_out",icon:"🍜",name:"外食吃大餐",scenes:["food","shop","general"],hours:1,cost:350,needs:{hunger:65,fun:18,comfort:8},text:"吃了一頓好吃的，幸福感爆棚。"},
 {id:"coffee",icon:"☕",name:"喝咖啡放鬆",scenes:["food","shop","general"],hours:1,cost:120,needs:{energy:18,fun:15,comfort:10,bladder:-15},text:"一杯咖啡，慢慢享受午後。"},
 {id:"shop",icon:"🛍️",name:"逛街買東西",scenes:["shop","general"],hours:2,cost:600,needs:{fun:35,energy:-10,hunger:-10},skill:"charm",text:"逛街買了新東西，心情大好。"},
 {id:"exercise",icon:"🏃",name:"運動健身",scenes:["park","home","general"],hours:1,needs:{energy:-15,hunger:-15,hygiene:-25,fun:15},skill:"fitness",health:4,text:"運動完流了一身汗，身體更健康了。"},
 {id:"walk",icon:"🌳",name:"散步看風景",scenes:["park","general","shop"],hours:1,needs:{fun:20,comfort:10,energy:-5},text:"散散步吹吹風，煩惱都散了。"},
 {id:"fish",icon:"🎣",name:"釣魚",scenes:["park"],hours:3,needs:{fun:32,hunger:-12,energy:-8},fish:true,text:"釣魚時光，悠閒自在。"},
 {id:"chat",icon:"💬",name:"找人聊天",scenes:["home","work","food","shop","park","general"],hours:1,needs:{social:42,fun:15},social:true,text:"聊得很開心。"},
 {id:"date",icon:"💞",name:"約人出去玩",scenes:["food","shop","park","general"],hours:3,cost:400,needs:{social:55,fun:40,energy:-12,hunger:-10},date:true,text:"一起出去玩，感情升溫了。"},
 {id:"gift",icon:"🎁",name:"送禮物",scenes:["home","work","food","shop","park","general"],hours:1,cost:500,needs:{social:25,fun:10},gift:true,text:"對方收到禮物超開心。"},
];
function lifeActionsFor(state){ const k=sceneKind(state); const pp=playerProfile(state);
  return LIFE_ACTIONS.concat(PERSONA_ACTIONS.filter(a=>pp[a.when])).filter(a=>a.scenes.includes(k)); }
function relationStage(trust){ return trust>=90?"戀人／摯愛":trust>=75?"曖昧／好友":trust>=55?"朋友":trust>=35?"認識":"陌生"; }
function skillTitle(lv){return lv>=8?"大師":lv>=6?"精通":lv>=4?"熟練":lv>=2?"入門":"生疏";}
function jobTitle(level){return level>=5?"高層":level>=4?"主管":level>=3?"骨幹":level>=2?"熟手":"新手";}
function gainSkill(state,id,amt){
  if(!id)return ""; const L=ensureLife(state),sk=L.skills[id]; if(!sk)return "";
  sk.xp+=amt||14; let up="";
  while(sk.xp>=100&&sk.lv<10){ sk.xp-=100; sk.lv++; up=" 🎉 "+(SKILL_DEFS.find(d=>d.id===id)||{}).name+"更熟練了（"+skillTitle(sk.lv)+"）！"; }
  return up;
}
function decayNeeds(state,hours){
  const L=ensureLife(state); if(!hours)return;
  const d={hunger:5,energy:4,hygiene:2.5,bladder:7,social:2,fun:3,comfort:1.5};
  NEED_DEFS.forEach(x=>{ L.needs[x.id]=clamp(Math.round(L.needs[x.id]-d[x.id]*hours),0,100); });
}
function applyNeeds(state,delta){
  const L=ensureLife(state);
  Object.keys(delta||{}).forEach(k=>{ if(L.needs[k]!=null)L.needs[k]=clamp(Math.round(L.needs[k]+delta[k]),0,100); });
}
function lifeWarnings(state){
  const L=ensureLife(state); const low=NEED_DEFS.filter(d=>L.needs[d.id]<25);
  return low.map(d=>d.icon+d.name+"快見底了！");
}
const LIFE_EVENTS=[
 {text:"鄰居敲門送來一盤水果，說是謝謝你平常的照顧。",choices:[{label:"開心收下",needs:{social:18,hunger:12},reply:"水果很甜，心裡也甜。"},{label:"婉拒好意",needs:{social:-5},reply:"鄰居有點失望地走了。"}]},
 {text:"路上撿到一個錢包，裡面有錢和證件。",choices:[{label:"送去派出所",money:200,needs:{social:10},reply:"失主很感謝，還給了你謝禮。"},{label:"自己留著",money:1500,needs:{fun:-10},reply:"錢是多了，但心裡有點不安。"}]},
 {text:"家裡突然停電了！",choices:[{label:"點蠟燭看書",needs:{fun:12,comfort:-8},skill:"logic",reply:"燭光下讀書，別有一番滋味。"},{label:"出門散步",needs:{fun:18,energy:-6},reply:"去外面走走，電也剛好來了。"}]},
 {text:"朋友傳訊息約你週末聚餐。",choices:[{label:"答應參加",cost:300,needs:{social:35,fun:25,hunger:25},reply:"聚餐超熱鬧，笑到肚子痛。"},{label:"說太累了",needs:{energy:15,social:-8},reply:"在家休息，朋友說下次一定要來。"}]},
 {text:"路邊小貓一直跟著你喵喵叫。",choices:[{label:"買罐頭餵牠",cost:80,needs:{fun:22,social:8},reply:"小貓吃得開心，蹭了蹭你的腳。"},{label:"摸摸牠就走",needs:{fun:10},reply:"小貓目送你離開。"}]},
 {text:"公司／學校有個表現機會，主管問你要不要接。",choices:[{label:"勇敢接下",needs:{energy:-15,social:12},skill:"charm",jobXp:30,reply:"你表現得很好，大家都刮目相看！"},{label:"推給別人",needs:{comfort:10},reply:"輕鬆是輕鬆，機會也溜走了。"}]},
];
function maybeLifeEvent(state){
  const L=ensureLife(state); if(L.pendingEvent)return null;
  if(rand(state)<0.28){ const pp=playerProfile(state);
    const mine=Object.keys(PERSONA_EVENTS).filter(k=>pp[k]).flatMap(k=>PERSONA_EVENTS[k]);
    const pool=(mine.length&&rand(state)<0.6)?mine:LIFE_EVENTS;
    L.pendingEvent=JSON.parse(JSON.stringify(pick(state,pool))); return L.pendingEvent; }
  return null;
}
function chooseLifeEvent(state,idx){
  const L=ensureLife(state); if(!L.pendingEvent)return null;
  const c=L.pendingEvent.choices[idx]||L.pendingEvent.choices[0];
  if(c.cost)state.player.money=Math.max(0,state.player.money-lifePrice(state,c.cost));
  if(c.money)state.player.money+=lifePrice(state,c.money);
  applyNeeds(state,c.needs); const up=gainSkill(state,c.skill,16);
  if(c.jobXp)L.job.xp+=c.jobXp;
  L.pendingEvent=null; L.lastResult=c.reply+up;
  pushLog(state,"system",null,"🎲 "+c.reply+up);
  return c.reply;
}
function proactiveMessage(state){
  const npcs=allNpcs(state).filter(n=>state.npcs[n.id]&&state.npcs[n.id].met);
  if(!npcs.length||rand(state)>0.35)return null;
  const n=pick(state,npcs); if(!npcCanSpeak(n))return null;
  const pf=personaProfile(state,n);
  const lines=pf.subordinate?[(pf.address||"您")+"，今天的行程我整理好了，您有空看一下嗎？",(pf.address||"您")+"，剛才那件事有新進度，我向您報告。"]
    :pf.cold?["……在嗎。","有事找你，方便回一下。"]
    :pf.childhood?["突然想到小時候我們一起玩的地方，好懷念。你在幹嘛？","你還記得小時候那件事嗎？我剛剛想到，笑出來了。"]
    :pf.intimate?["在幹嘛呀？想你了，今天過得怎麼樣？","剛想到你，有空一起吃飯嗎？"]
    :pf.rival?["聽說你最近很順。別得意太早。","有空聊聊？有些事，我們該攤開講了。"]
    :["在幹嘛呀？今天過得怎麼樣？","剛想到你，最近還好嗎？","有空一起吃飯嗎？","今天天氣不錯，要不要出去走走？","跟你分享一個好消息，我今天超順利的！"];
  receiveMessage(state,n.id,pick(state,lines));
  return n;
}
function doLifeAction(state,actionId,targetNpcId){
  const L=ensureLife(state);
  const a=LIFE_ACTIONS.concat(PERSONA_ACTIONS).find(x=>x.id===actionId); if(!a)return null;
  const era=eraOf(state); let extra="";
  const cost=a.cost?lifePrice(state,a.cost):0;
  if(cost&&state.player.money<cost){ L.lastResult="💸 錢不夠啦！先去工作賺錢吧。"; pushLog(state,"system",null,L.lastResult); return {ok:false,text:L.lastResult}; }
  if(cost)state.player.money-=cost;
  decayNeeds(state,a.hours||0);
  applyNeeds(state,a.needs);
  if(a.health)state.player.health=clamp(state.player.health+a.health,0,100);
  extra+=gainSkill(state,a.skill,16);
  const mood=lifeMood(state);
  if(a.work){
    const eff=mood.score<35?0.6:mood.score>=70?1.25:1;
    const pay=Math.round(lifePrice(state,L.job.salary/4)*L.job.level*eff/ (L.job.level>1?L.job.level*0.7:1));
    const wage=Math.max(lifePrice(state,500),pay);
    state.player.money+=wage; L.job.worked++; L.job.xp+=25;
    extra+=" 💰 薪水 +"+fmt(wage)+" "+era.currency;
    if(L.job.xp>=100&&L.job.level<5){ L.job.xp-=100; L.job.level++; extra+=" 🎉 升職了！現在是 "+L.job.title+"（"+jobTitle(L.job.level)+"），薪水變高了！"; }
  }
  if(a.parttime){ const wage=lifePrice(state,900+Math.round(rand(state)*600)); state.player.money+=wage; extra+=" 💰 工錢 +"+fmt(wage)+" "+era.currency; }
  if(a.fish){ const r=rand(state); if(r<0.45){ const v=lifePrice(state,300+Math.round(rand(state)*700)); state.player.money+=v; applyNeeds(state,{hunger:15}); extra+=" 🎣 釣到大魚，賣了 +"+fmt(v)+" "+era.currency+"！"; } else extra+=" 🎣 今天魚不太捧場，但心情放鬆了。"; }
  if(a.social||a.date||a.gift){
    const here=presentNpcs(state); const pool=here.length?here:allNpcs(state);
    const n=(targetNpcId&&allNpcs(state).find(x=>x.id===targetNpcId))||pool[Math.floor(rand(state)*pool.length)];
    if(n&&state.npcs[n.id]){ state.npcs[n.id].met=true; const gain=a.gift?12:a.date?10:6; state.npcs[n.id].trust=clamp(state.npcs[n.id].trust+gain,0,100);
      extra+=" "+n.avatar+" "+n.name+"好感 +"+gain+"（"+relationStage(state.npcs[n.id].trust)+"）";
      if(npcCanSpeak(n))receiveMessage(state,n.id,personaWrap(state,n,a.gift?"謝謝你的禮物，我超喜歡的！":a.date?"今天跟你出去玩好開心，下次再約！":"剛剛聊天很開心，有空再聊！"));
    }
  }
  // 家具/住所加成：回家舒適慢慢回
  if(sceneKind(state)==="home")applyNeeds(state,{comfort:Math.round((L.homeBonus+L.furnitureBonus)/4)});
  // 時間推進
  L.hour+=(a.hours||0);
  let newDayNote="";
  while(L.hour>=24){ L.hour-=24; state.day+=1; newDayNote=" 🌅 新的一天開始了（第 "+state.day+" 天）！";
    if(state.player.passiveIncome>0)state.player.money+=state.player.passiveIncome;
    proactiveMessage(state);
  }
  state.period=L.hour<5?6:L.hour<8?0:L.hour<11?1:L.hour<14?2:L.hour<17?3:L.hour<19?4:5;
  state.player.energy=L.needs.energy;
  const pp=playerProfile(state);
  if(pp.introvert&&(a.social||a.date)){ applyNeeds(state,{energy:-15,fun:-8}); extra+=" 😮‍💨 社交一整場，你有點累，想回家充電。"; }
  if(pp.introvert&&["read","game","draw","fish","walk","alone"].includes(a.id)){ applyNeeds(state,{fun:10,comfort:8}); extra+=" 🛋️ 獨處時光最舒服了。"; }
  if(pp.extrovert&&(a.social||a.date||a.id==="party")){ applyNeeds(state,{fun:15}); extra+=" 🎉 跟人一起玩，你越玩越有精神！"; }
  if(pp.wealthy&&(a.id==="shop"||a.gift)) extra+=" 店員一眼認出你，態度恭敬得很。";
  if(pp.poor&&a.id==="shop") extra+=" 你精打細算，只買真正需要的。";
  if(pp.nightShift&&a.id==="sleep") extra+=" 白天補眠，窗簾拉好，夜班人的作息。";
  if(pp.like&&a.text&&a.text.includes(pp.like)) extra+=" 正合你喜好！";
  const warn=lifeWarnings(state);
  L.lastResult=a.icon+" "+a.text+extra+newDayNote+(warn.length?" ⚠️ "+warn.join(" "):"");
  pushLog(state,"system",null,L.lastResult);
  maybeLifeEvent(state);
  if(rand(state)<0.2)proactiveMessage(state);
  return {ok:true,text:L.lastResult};
}
function buyFurniture(state,id){
  const L=ensureLife(state); const f=FURNITURE.find(x=>x.id===id); if(!f)return null;
  if(L.furniture.includes(id)){ L.lastResult="家裡已經有"+f.name+"了。"; return {ok:false,text:L.lastResult}; }
  const price=lifePrice(state,f.price);
  if(state.player.money<price){ L.lastResult="💸 錢不夠買"+f.name+"（要 "+fmt(price)+"）。"; pushLog(state,"system",null,L.lastResult); return {ok:false,text:L.lastResult}; }
  state.player.money-=price; L.furniture.push(id); ensureLife(state);
  applyNeeds(state,{comfort:f.comfort,fun:f.fun});
  L.lastResult=f.icon+" 買了"+f.name+"放回家裡，舒適度提升！";
  pushLog(state,"system",null,L.lastResult);
  return {ok:true,text:L.lastResult};
}
function travelLife(state,locId){
  const loc=allLocations(state).find(l=>l.id===locId); if(!loc)return null;
  const L=ensureLife(state); decayNeeds(state,1); L.hour+=1;
  if(L.hour>=24){L.hour-=24;state.day+=1;}
  state.locationId=loc.id;
  presentNpcs(state).forEach(n=>{state.npcs[n.id].met=true;});
  L.lastResult=loc.icon+" 來到"+loc.name+"。";
  pushLog(state,"system",null,L.lastResult);
  return loc;
}


/* 自由打字 → 真的執行生活行動（像真的人生） */
function tryLifeText(state,t){
  if(/查看文件|文件匣|調查|談判|出價|成交|簽署|簽約|使用.+道具|查看四周|幫助|玩法|遇到.+?(朋友|叫|的人)|我的.+?來了|朋友.+?來了/.test(t))return false;
  ensureLife(state);
  // 傳訊息給某人
  const msgM=t.match(/(?:傳訊息|發訊息|私訊|line|賴)(?:給)?(.{1,8}?)(?:說|：|:)(.+)/i);
  const npcs=allNpcs(state);
  const findNpc=str=>npcs.find(n=>str&&str.includes(n.name))||npcs.find(n=>{const sh=n.name.replace(/姑娘|掌櫃|總|經理|大夫|侍衛|秘書|行長|夫人|劍客|娘子|師兄|醫仙|鏢頭|阿姨/g,"");return sh.length>=2&&str&&str.includes(sh);});
  if(msgM){ const n=findNpc(msgM[1])||findNpc(t); if(n){ sendMessage(state,n.id,msgM[2].replace(/^[：:]/,"").trim()); applyNeeds(state,{social:12}); ensureLife(state).lastResult="📩 已傳訊息給"+n.name+"，他回你了（點訊息看）。"; return true; } }
  const npc=findNpc(t);
  if(npc&&/帶著|一起去|陪我去/.test(t))state.companions=[npc.id];
  // 去某地：已知地點或回家
  let travelled=false;
  if(/回家|在家|回房間|回別墅|回公寓|回出租屋/.test(t)&&sceneKind(state)!=="home"){ travelLife(state,homeLocationId(state)); travelled=true; }
  else{
    const loc=allLocations(state).find(l=>l.id!==state.locationId&&(t.includes(l.name)||(l.keywords||[]).some(k=>k.length>=2&&t.includes(k)&&/去|前往|到|逛/.test(t))));
    if(loc&&/去|前往|到|逛/.test(t)){ travelLife(state,loc.id); travelled=true; }
  }
  if(!travelled){ const sn0=parseSceneName(t); if(sn0){ const f0=findOrCreateLocation(state,sn0); if(f0&&f0.loc.id!==state.locationId&&(f0.created||f0.loc.custom)){ travelLife(state,f0.loc.id); travelled=true; } } }
  const rules=[
    [/約.+?(看電影|吃飯|出去|玩|逛|約會)|看電影|約會/,"date"],
    [/送禮|送.+禮物|買禮物給/,"gift"],
    [/聊天|聊聊|談心|說說話/,"chat"],
    [/煮飯|做飯|下廚/,"cook"],
    [/夜市|吃大餐|餐廳|吃東西|吃飯|吃麵|吃火鍋|外食|覓食/,"eat_out"],
    [/在家吃|吃家常|吃早餐|吃午餐|吃晚餐|吃點東西|肚子餓/,"eat_home"],
    [/睡覺|睡一覺|上床睡|補眠/,"sleep"],
    [/洗澡|淋浴|泡澡/,"shower"],
    [/廁所|尿尿|大便/,"toilet"],
    [/看電視|追劇/,"tv"],
    [/滑手機|玩手機|看手機|刷影片/,"phone"],
    [/躺著|躺一下|小睡|休息一下|瞇一下/,"nap"],
    [/打電動|玩遊戲|打遊戲/,"game"],
    [/打掃|整理房間|洗衣服|做家事/,"clean"],
    [/讀書|看書|學習|複習/,"read"],
    [/畫畫|創作|寫作|彈琴|唱歌/,"draw"],
    [/打工|兼職|外送/,"parttime"],
    [/上班|工作|開會|加班|處理業務/,"work"],
    [/上課|進修|補習/,"study"],
    [/咖啡|喝茶|奶茶/,"coffee"],
    [/逛街|購物|買衣服|買東西/,"shop"],
    [/運動|跑步|健身|游泳|打球|瑜珈/,"exercise"],
    [/釣魚/,"fish"],
    [/散步|走走|逛公園|看風景|兜風/,"walk"],
  ];
  for(const [re,id] of rules){
    if(re.test(t)){
      // 行動不在此場景就先移動到適合場景（自由行動不卡關）
      const a=LIFE_ACTIONS.find(x=>x.id===id);
      if(a&&!travelled&&!a.scenes.includes(sceneKind(state))){
        if(a.scenes.includes("home"))travelLife(state,homeLocationId(state));
        else{ const dest=allLocations(state).find(l=>{const keep=state.locationId;state.locationId=l.id;const k=sceneKind(state);state.locationId=keep;return a.scenes.includes(k);});
          if(dest)travelLife(state,dest.id); }
      }
      doLifeAction(state,id,npc?npc.id:null);
      return true;
    }
  }
  if(!travelled){ const sn=parseSceneName(t); if(sn){ const found=findOrCreateLocation(state,sn); if(found&&found.loc.id!==state.locationId){ travelLife(state,found.loc.id); travelled=true; } } }
  if(travelled){ ensureLife(state).lastResult="📍 到了"+locationDef(state,state.locationId).name+"。看看想做什麼，點行動或直接打字都可以。"; return true; }
  if(npc&&/找|見|陪|跟/.test(t)){ doLifeAction(state,"chat",npc.id); return true; }
  // 其他自由行動：真的做，耗時間、影響需求，像真的人生
  const L=ensureLife(state); decayNeeds(state,1); L.hour+=1; if(L.hour>=24){L.hour-=24;state.day+=1;}
  applyNeeds(state,{fun:10,energy:-6,social:npc?15:0});
  if(npc&&state.npcs[npc.id]){state.npcs[npc.id].met=true;state.npcs[npc.id].trust=clamp(state.npcs[npc.id].trust+4,0,100);}
  L.lastResult="✨ 你做了：「"+t+"」"+(npc?"，"+npc.name+"陪著你，心情不錯。":"，過了一段屬於自己的時間。");
  pushLog(state,"system",null,L.lastResult);
  maybeLifeEvent(state);
  return true;
}

/* ───────────────────────── UI ───────────────────────── */
if (typeof document !== "undefined") {
  let state = null;
  let mode = "act";
  let chatNpcId = null;
  let chatQuoteId = null;
  let signatureData = null;
  let signatureDrawn = false;
  let selectedEra = "ancient";
  let openDocId = null;

  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function toast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add("hidden"), 2600);
  }

  /* ── Material 底部導覽：劇情／訊息／人物／書架／更多 ── */
  function switchView(view) {
    const screen = $("game-screen");
    if (!screen) return;
    if (view === "library") { openLibrary(); return; } // 書架以 bottom sheet 開啟
    screen.dataset.activeView = view;
    document.querySelectorAll(".m3-nav-item").forEach(el => {
      const active = el.dataset.nav === view;
      el.classList.toggle("active", active);
      el.setAttribute("aria-selected", active ? "true" : "false");
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ── 設定畫面 ── */
  function renderEraCards() {
    $("era-cards").innerHTML = Object.values(ERAS).map(e => `
      <button type="button" class="era-card ${e.id === selectedEra ? "selected" : ""}" data-era="${e.id}">
        <div class="era-icon">${e.icon}</div>
        <div class="era-name">${e.name}</div>
        <div class="era-desc">${e.desc}</div>
      </button>`).join("");
    document.querySelectorAll(".era-card").forEach(card => {
      card.addEventListener("click", () => {
        selectedEra = card.dataset.era;
        renderEraCards(); renderPresets();
        const era = ERAS[selectedEra];
        $("f-currency").textContent = era.currency;
        $("f-money").value = era.moneyDefault;
        if (!$("f-org").value) $("f-org").placeholder = "例如：" + era.orgDefault;
      });
    });
  }
  function renderPresets() {
    $("bg-presets").innerHTML = ERAS[selectedEra].backgrounds.map(b =>
      `<button type="button" class="preset-chip" data-bg="${esc(b)}">${esc(b)}</button>`).join("");
    document.querySelectorAll(".preset-chip").forEach(chip => {
      chip.addEventListener("click", () => { $("f-background").value = chip.dataset.bg; });
    });
  }

  function showSetup() {
    $("setup-screen").classList.remove("hidden");
    $("game-screen").classList.add("hidden");
    const saved = loadGame();
    if (saved && saved.player) {
      $("continue-box").classList.remove("hidden");
      const bookCount = listLocalBooks().length;
      $("continue-info").textContent =
        `《${saved.bookTitle || ERAS[saved.eraId].name}》${saved.player.name} · 第 ${saved.day} 天 · ${fmt(saved.player.money)} ${ERAS[saved.eraId].currency}` +
        (bookCount > 1 ? `（書架共 ${bookCount} 本，可切換）` : "");
    } else {
      $("continue-box").classList.add("hidden");
    }
  }

  function startGame(s) {
    state = migrateState(s);
    $("setup-screen").classList.add("hidden");
    $("game-screen").classList.remove("hidden");
    switchView("story");
    renderAll(true);
    saveGame(state);
  }

  /* ── 渲染 ── */
  function renderStats() {
    const era = eraOf(state), p = state.player;
    $("tb-era").textContent = era.icon + " " + (state.world && state.world.name ? state.world.name : era.name);
    $("stats-bar").innerHTML = `
      <span class="stat-chip">💰 金錢 <b>${fmt(p.money)}</b> ${era.currency}</span>
      <span class="stat-chip">🏢 「${esc(p.org)}」估值 <b>${fmt(p.companyValue)}</b></span>
      <span class="stat-chip">⭐ 聲望 <b>${p.reputation}</b></span>
      <span class="stat-chip">❤️ 健康 <b>${p.health}</b><span class="bar"><i style="width:${p.health}%"></i></span></span>
      <span class="stat-chip">⚡ 精力 <b>${p.energy}</b><span class="bar energy"><i style="width:${p.energy}%"></i></span></span>
      <span class="stat-chip">📅 第 <b>${state.day}</b> 天 · ${PERIODS[state.period]}</span>
      ${p.passiveIncome > 0 ? `<span class="stat-chip">🔁 每日收入 <b>+${fmt(p.passiveIncome)}</b></span>` : ""}`;
  }

  function renderScene() {
    const loc = locationDef(state, state.locationId);
    $("scene-location").textContent = loc.icon + " " + loc.name;
    $("scene-time").textContent = `第 ${state.day} 天 · ${PERIODS[state.period]}`;
    const sn = $("scene-npcs"); if (sn) sn.innerHTML = ""; // 不再顯示出場人物列表
  }

  function entryHtml(e) {
    if (e.type === "chapter") return `<div class="chapter">${esc(e.text)}</div>`;
    if (e.type === "narrator") return `<p class="entry entry-narrator">${esc(e.text)}</p>`;
    if (e.type === "player-act") return `<div class="entry entry-player-act"><span class="who">🎬 ${esc(e.speaker)} 的行動</span>${esc(e.text)}</div>`;
    if (e.type === "player-say") return `<div class="entry entry-player-say"><span class="who">💬 ${esc(e.speaker)}</span>${e.quoteText ? `<div class="entry-quote">↩ 回覆：「${esc(e.quoteText)}」</div>` : ""}「${esc(e.text)}」</div>`;
    if (e.type === "npc") return `<div class="entry entry-npc"><div class="avatar">${esc(e.avatar || (e.speaker || "?")[0])}</div><div class="bubble"><div class="who">${esc(e.speaker)}<small>${esc(e.role || "")}</small></div>「${esc(e.text)}」${e.threadNpcId && e.messageId ? `<br><button type="button" class="log-reply-btn" data-reply-npc="${e.threadNpcId}" data-reply-msg="${e.messageId}">↩ 回覆這則訊息</button>` : ""}</div></div>`;
    if (e.type === "event") return `<div class="entry entry-event"><div class="event-title">${esc(e.title || "事件")}</div>${esc(e.text)}</div>`;
    return `<div class="entry entry-system">${esc(e.text)}</div>`;
  }

  function renderLog(scrollToBottom) {
    const log = $("story-log");
    log.innerHTML = state.log.slice(-25).map(entryHtml).join("");
    log.querySelectorAll("[data-reply-msg]").forEach(el =>
      el.addEventListener("click", () => openMessages(el.dataset.replyNpc, el.dataset.replyMsg)));
    if (scrollToBottom) log.scrollTop = log.scrollHeight;
  }

  function renderSide() {
    const era = eraOf(state), p = state.player;
    $("identity-body").innerHTML = `
      <div class="identity-name">${esc(p.name)} <span style="font-size:13px;color:var(--ink-soft)">${p.age} 歲</span></div>
      <div class="identity-line">身份：${esc(p.background)}</div>
      ${p.personality ? `<div class="identity-line">性格：${esc(p.personality)}</div>` : ""}
      ${p.appearance ? `<div class="identity-line">外貌：${esc(p.appearance)}</div>` : ""}
      ${p.goals ? `<div class="identity-line">🎯 目標：${esc(p.goals)}</div>` : ""}
      ${p.backstory ? `<div class="identity-line">背景：${esc(p.backstory)}</div>` : ""}
      <div class="identity-line">勢力：${esc(p.org)}（估值 ${fmt(p.companyValue)} ${era.currency}）</div>
      ${p.assets ? `<div class="identity-line">資產：${esc(p.assets)}</div>` : ""}
      <div class="identity-line">🏠 ${esc(factsSummary(state))}</div>
      <div class="identity-line">已簽合約：${p.dealsSigned} 份</div>
      <div class="identity-line identity-world">🌍 「${esc(state.world.name)}」${state.world.background ? "：" + esc(state.world.background) : ""}</div>`;

    const unreadTotal = unreadCount(state);
    $("msg-unread-hint").textContent = unreadTotal ? `${unreadTotal} 則未讀` : "可引用回覆";
    ["nav-msg-badge", "top-msg-badge"].forEach(id => {
      const badge = $(id);
      if (!badge) return;
      badge.textContent = unreadTotal > 99 ? "99+" : String(unreadTotal);
      badge.classList.toggle("hidden", !unreadTotal);
    });
    $("messages-body").innerHTML = allNpcs(state).map(n => {
      const thread = (state.threads && state.threads[n.id]) || [];
      const last = thread[thread.length - 1];
      const unread = unreadCount(state, n.id);
      return `<button type="button" class="msg-row" data-msg-npc="${n.id}">
        <span class="avatar">${esc(n.avatar)}</span>
        <span class="msg-meta"><span class="msg-name">${esc(n.name)}</span>
        <span class="msg-preview">${last ? esc((last.from === "player" ? "你：" : "") + last.text) : "還沒聊過，點我傳訊息"}</span></span>
        ${unread ? `<span class="unread-badge">${unread}</span>` : ""}
      </button>`;
    }).join("");
    document.querySelectorAll("[data-msg-npc]").forEach(el =>
      el.addEventListener("click", () => openMessages(el.dataset.msgNpc)));

    $("npc-body").innerHTML = allNpcs(state).map(n => {
      const st = state.npcs[n.id];
      const loc = locationDef(state, n.location);
      return `<div class="npc-row">
        <div class="avatar">${esc(n.avatar)}</div>
        <div class="npc-meta">
          <div class="npc-name">${esc(n.name)} <span class="npc-role">${esc(n.role)}</span></div>
          <div class="npc-role">${n.relationship ? "💞 " + esc(n.relationship) + " · " : ""}${n.personality ? esc(n.personality) + " · " : ""}${st.met ? "📍 " + esc(loc.name) + " · " + st.mood : "尚未相遇 · 📍 " + esc(loc.name)}</div>
          <div class="trust-bar"><i style="width:${st.trust}%""></i></div>
        </div>
        <div class="trust-num">${st.trust}</div>
      </div>`;
    }).join("");

    $("inventory-body").innerHTML = state.inventory.length
      ? `<div class="item-grid">${state.inventory.map(i => `
          <button type="button" class="item-card" data-item="${i.id}" title="點擊使用">
            ${i.qty > 1 ? `<span class="item-qty">×${i.qty}</span>` : ""}
            <div class="item-icon">${i.icon}</div>
            <div class="item-name">${esc(i.name)}</div>
            <div class="item-desc">${esc(i.desc)}${itemPowerText(i.id) && !i.desc.includes("效果：") ? " " + esc(itemPowerText(i.id)) : ""}</div>
          </button>`).join("")}</div>`
      : `<div class="empty-note">背包是空的，去探索吧</div>`;
    document.querySelectorAll("[data-item]").forEach(el => {
      el.addEventListener("click", () => {
        pushLog(state, "player-act", state.player.name, `使用${(state.inventory.find(i => i.id === el.dataset.item) || {}).name || el.dataset.item}`);
        useItem(state, el.dataset.item);
        advanceTime(state, 1);
        afterAction();
      });
    });

    const statusClass = { pending: "st-pending", signed: "st-signed", rejected: "st-rejected", replied: "st-signed", read: "st-pending" };
    $("documents-body").innerHTML = state.documents.length
      ? state.documents.map(d => `
          <button type="button" class="doc-row" data-doc="${d.id}">
            <span class="doc-icon">${d.type === "合約" ? "📜" : d.type === "書信" ? "✉️" : d.type === "婚書" ? "💌" : d.type === "地契" ? "🏠" : "📄"}</span>
            <span>
              <div class="doc-title">《${esc(d.title)}》</div>
              <div class="doc-meta">${d.type} · 來自 ${esc(d.from)}${d.deal !== "none" ? " · " + fmt(d.amount) + " " + era.currency : ""}</div>
            </span>
            <span class="doc-status ${statusClass[d.status] || "st-pending"}">${documentStatusLabel(d)}</span>
          </button>`).join("")
      : `<div class="empty-note">文件匣是空的</div>`;
    document.querySelectorAll("[data-doc]").forEach(el => {
      el.addEventListener("click", () => openDocument(el.dataset.doc));
    });

    $("quests-body").innerHTML = state.quests.map(q => `
      <div class="quest-row ${q.done ? "done" : ""}">
        <div class="q-title">${q.done ? "✅" : "🎯"} ${esc(q.title)} <span style="float:right;color:#7a5514">${fmt(Math.min(q.progress, q.goal))} / ${fmt(q.goal)}</span></div>
        <div class="q-desc">${esc(q.desc)}（獎勵：${esc(q.rewardText)}）</div>
      </div>`).join("");
  }

  function renderChips() {
    const era = eraOf(state);
    const chips = [];
    
    chips.push({ label: "🔍 調查四周", act: "調查四周" });
    if (pendingDocs(state).length) chips.push({ label: "🗂️ 查看文件", act: "查看文件" });
    const here = presentNpcs(state);
    if (here.length) chips.push({ label: `💬 跟${here[0].name}說話`, say: true });
    allLocations(state).filter(l => l.id !== state.locationId).slice(0, 3).forEach(l =>
      chips.push({ label: `${l.icon} 前往${l.name}`, act: `前往${l.name}` }));
    chips.push({ label: "💼 " + era.workVerb, act: era.workVerb });
    chips.push({ label: "😴 休息", act: "休息" });
    chips.push({ label: "📩 傳訊息", messages: true });
    chips.push({ label: "📚 切換書籍", library: true });
    chips.push({ label: "➕ 新增人物", addNpc: true });
    chips.push({ label: "✏️ 改人設／背景", persona: true });
    $("quick-chips").innerHTML = chips.map((c, i) =>
      `<button type="button" class="chip" data-chip="${i}">${esc(c.label)}</button>`).join("");
    document.querySelectorAll("[data-chip]").forEach(el => {
      el.addEventListener("click", () => {
        const c = chips[Number(el.dataset.chip)];
        if (c.say) { setMode("say"); $("player-input").focus(); return; }
        if (c.addNpc) { openPersonaEditor(true); return; }
        if (c.persona) { openPersonaEditor(); return; }
        if (c.messages) { openMessages(); return; }
        if (c.library) { openLibrary(); return; }
        submitInput(c.act, "act", { sceneConfirmed: true }); // 親手點前往按鈕 = 已確認，不再重複詢問
      });
    });
  }


  function renderLife(){
    const el=$("life-panel"); if(!el||!state)return;
    const L=ensureLife(state), era=eraOf(state), mood=lifeMood(state), clock=lifeClock(state);
    const loc=locationDef(state,state.locationId);
    const needs=NEED_DEFS.map(d=>{const v=L.needs[d.id];const cls=v<25?"need-low":v<45?"need-mid":"need-ok";
      return `<div class="need ${cls}"><span>${d.icon} ${d.name}</span><div class="need-bar"><i style="width:${v}%"></i></div><b>${v}</b></div>`;}).join("");
    const places=allLocations(state).map(l=>`<button type="button" class="place-btn ${l.id===state.locationId?"active":""}" data-life-place="${l.id}">${l.icon} ${esc(l.name.replace(/你的|家族/g,""))}</button>`).join("");
    const acts=lifeActionsFor(state).map(a=>`<button type="button" class="life-act" data-life-action="${a.id}"><span class="life-act-icon">${a.icon}</span><span>${a.name}</span><small>${a.hours?a.hours+"小時":"一下子"}${a.cost?" · "+fmt(lifePrice(state,a.cost))+era.currency:""}</small></button>`).join("");
    const skills=SKILL_DEFS.map(d=>`<span class="skill-chip">${d.icon} ${d.name}・${skillTitle(L.skills[d.id].lv)}</span>`).join("");
    const people=allNpcs(state).map(n=>{const st=state.npcs[n.id]||{trust:50};return `<button type="button" class="person-chip" data-life-person="${n.id}"><span class="avatar">${esc(n.avatar)}</span>${esc(n.name)}<small>${relationStage(st.trust)} ${st.trust}</small></button>`;}).join("");
    const furn=FURNITURE.map(f=>{const owned=L.furniture.includes(f.id);return `<button type="button" class="furn-btn" data-life-buy="${f.id}" ${owned?"disabled":""}>${f.icon} ${f.name}<small>${owned?"已擁有":fmt(lifePrice(state,f.price))+" "+era.currency}</small></button>`;}).join("");
    const ev=L.pendingEvent?`<div class="life-event"><div>🎲 ${esc(L.pendingEvent.text)}</div><div class="life-event-btns">${L.pendingEvent.choices.map((c,i)=>`<button type="button" class="btn btn-gold" data-life-event="${i}">${esc(c.label)}</button>`).join("")}</div></div>`:"";
    el.innerHTML=`
      <div class="life-head"><div><div class="life-clock">📅 第${state.day}天 · ${clock.text}</div>
      <div class="life-loc">${loc.icon} ${esc(loc.name)}</div></div>
      <div class="life-mood">${mood.icon}<small>${mood.name}</small></div></div>
      <div class="life-money">💰 ${fmt(state.player.money)} ${era.currency}　💼 ${esc(L.job.title)}（${jobTitle(L.job.level)}）（上班一次約 ${fmt(lifePrice(state,L.job.salary/4))}）</div>
      <div class="needs-grid">${needs}</div>
      <div class="life-result">${esc(L.lastResult)}</div>
      ${ev}
      <div class="life-sec">📍 去哪裡</div><div class="places-row">${places}</div>
      <div class="life-sec">✨ 做什麼（點一下就好，也可以打字）</div><div class="life-actions">${acts}</div>
      <div class="life-sec">👥 人物（點了傳訊息）</div><div class="people-row">${people}</div>
      <div class="life-sec">⭐ 技能</div><div class="skills-row">${skills}</div>
      <details class="furn-box"><summary>🛋️ 買家具佈置家裡</summary><div class="furn-grid">${furn}</div></details>`;
    el.querySelectorAll("[data-life-action]").forEach(b=>b.addEventListener("click",()=>{doLifeAction(state,b.dataset.lifeAction);afterAction();}));
    el.querySelectorAll("[data-life-place]").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.lifePlace!==state.locationId)travelLife(state,b.dataset.lifePlace);afterAction();}));
    el.querySelectorAll("[data-life-event]").forEach(b=>b.addEventListener("click",()=>{chooseLifeEvent(state,Number(b.dataset.lifeEvent));afterAction();}));
    el.querySelectorAll("[data-life-buy]").forEach(b=>b.addEventListener("click",()=>{buyFurniture(state,b.dataset.lifeBuy);afterAction();}));
    el.querySelectorAll("[data-life-person]").forEach(b=>b.addEventListener("click",()=>openMessages(b.dataset.lifePerson)));
  }
  function renderAll(scroll) {
    renderStats(); renderScene(); renderLife(); renderLog(scroll); renderSide(); renderChips(); renderSceneConfirm();
  }
  function afterAction() {
    renderAll(true);
    saveGame(state);
    if (openDocId) openDocument(openDocId, true);
  }


  /* ── 訊息（聊天式） ── */
  function openMessages(npcId, quoteId) {
    if (!state) return;
    ensureThreads(state);
    chatNpcId = npcId || chatNpcId || allNpcs(state)[0].id;
    chatQuoteId = quoteId || null;
    markThreadRead(state, chatNpcId);
    renderChat();
    $("messages-modal").classList.remove("hidden");
    saveGame(state, { keepTimestamp: true });
    renderSide();
    setTimeout(() => $("chat-input").focus(), 50);
  }
  function closeMessages() { $("messages-modal").classList.add("hidden"); chatQuoteId = null; }
  function renderChat(typing) {
    const npc = npcDef(state, chatNpcId);
    $("chat-threads").innerHTML = allNpcs(state).map(n => {
      const unread = unreadCount(state, n.id);
      return `<button type="button" class="chat-thread-chip ${n.id === chatNpcId ? "active" : ""}" data-thread="${n.id}">${esc(n.avatar)} ${esc(n.name)}${unread ? ` <span class="unread-badge">${unread}</span>` : ""}</button>`;
    }).join("");
    document.querySelectorAll("[data-thread]").forEach(el =>
      el.addEventListener("click", () => { chatNpcId = el.dataset.thread; chatQuoteId = null; markThreadRead(state, chatNpcId); renderChat(); saveGame(state, { keepTimestamp: true }); renderSide(); }));
    $("chat-head").innerHTML = `${esc(npc.name)} <small>${esc(npc.role)} · ${esc(npc.relationship || "")} · 好感 ${state.npcs[npc.id].trust}</small>`;
    const thread = (state.threads && state.threads[chatNpcId]) || [];
    $("chat-log").innerHTML = (thread.length ? thread.map(m => `
      <div class="chat-bubble ${m.from}">
        ${m.quoteText ? `<div class="chat-quote-in">↩ 回覆：「${esc(m.quoteText)}」</div>` : ""}
        ${esc(m.text)}
        <div class="chat-meta">第 ${m.day} 天 ${PERIODS[m.period]}${m.from === "player" ? " · 已讀 ✓✓" : ""}
        ${m.from === "npc" ? `<button type="button" class="chat-reply-btn" data-quote="${m.id}">↩ 回覆</button>` : ""}</div>
      </div>`).join("") : `<p class="empty-note">還沒有訊息。自己打一句話傳給${esc(npc.name)}吧。</p>`)
      + (typing ? `<div class="typing">${esc(npc.name)} 正在輸入…</div>` : "");
    document.querySelectorAll("[data-quote]").forEach(el =>
      el.addEventListener("click", () => { chatQuoteId = el.dataset.quote; renderChatQuote(); $("chat-input").focus(); }));
    const log = $("chat-log"); log.scrollTop = log.scrollHeight;
    renderChatQuote();
  }
  function renderChatQuote() {
    const box = $("chat-quote");
    const quoted = chatQuoteId ? ((state.threads[chatNpcId] || []).find(m => m.id === chatQuoteId)) : null;
    if (!quoted) { box.classList.add("hidden"); box.innerHTML = ""; return; }
    box.classList.remove("hidden");
    box.innerHTML = `<span>↩ 回覆：「${esc(quoted.text)}」</span><button type="button" id="chat-quote-cancel" class="btn btn-small btn-ghost">取消</button>`;
    $("chat-quote-cancel").addEventListener("click", () => { chatQuoteId = null; renderChatQuote(); });
  }
  function sendChat() {
    const text = $("chat-input").value.trim();
    if (!text || !state || !chatNpcId) return;
    $("chat-input").value = "";
    const quoteId = chatQuoteId; chatQuoteId = null;
    // 先顯示自己訊息與「對方輸入中」，稍後 NPC 回覆（劇情即時推進）
    const npcId = chatNpcId;
    renderChat(true);
    setTimeout(() => {
      sendMessage(state, npcId, text, quoteId);
      markThreadRead(state, npcId);
      afterAction();
      if (!$("messages-modal").classList.contains("hidden")) renderChat();
    }, 650);
  }

  /* ── 書架（多本書） ── */
  function openLibrary() {
    renderLibrary();
    $("library-modal").classList.remove("hidden");
  }
  function closeLibrary() { $("library-modal").classList.add("hidden"); }
  function renderLibrary() {
    const books = listLocalBooks();
    $("library-body").innerHTML = books.length ? books.map(b => {
      const sv = b.save, era = ERAS[sv.eraId];
      const isCurrent = state && sv.bookId === state.bookId;
      return `<div class="book-row ${isCurrent ? "active" : ""}">
        <div class="book-icon">${era.icon}</div>
        <div class="book-meta">
          <div class="book-title">《${esc(sv.bookTitle || era.name)}》${isCurrent ? " · 正在讀" : ""}</div>
          <div class="book-sub">${esc(sv.player.name)}（${esc(sv.player.background)}）· 第 ${sv.day} 天 · ${fmt(sv.player.money)} ${era.currency}<br>
          🏠 ${esc(factsSummary(sv))}</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px">
          <button type="button" class="btn btn-small ${isCurrent ? "" : "btn-gold"}" data-book-open="${sv.bookId}" ${isCurrent ? "disabled" : ""}>${isCurrent ? "目前這本" : "切換到這本"}</button>
          <button type="button" class="btn btn-small btn-danger" data-book-delete="${sv.bookId}">刪除</button>
        </div>
      </div>`;
    }).join("") : `<p class="empty-note">書架是空的，開一本新書吧。</p>`;
    document.querySelectorAll("[data-book-open]").forEach(el =>
      el.addEventListener("click", () => switchBook(el.dataset.bookOpen)));
    document.querySelectorAll("[data-book-delete]").forEach(el =>
      el.addEventListener("click", () => deleteBook(el.dataset.bookDelete)));
  }
  function switchBook(bookId) {
    if (state) saveGame(state, { keepTimestamp: true });
    const target = loadGame(bookId);
    if (!target) { toast("找不到這本書的存檔"); return; }
    setActiveBook(bookId);
    closeLibrary();
    startGame(target);
    toast(`📚 已切換到《${target.bookTitle || ERAS[target.eraId].name}》`);
    if (auth) mergeCloudSave();
  }
  function deleteBook(bookId) {
    const target = loadGame(bookId);
    const title = target ? (target.bookTitle || ERAS[target.eraId].name) : "這本書";
    if (!confirm(`確定刪除《${title}》嗎？本機與雲端存檔都會刪除，無法復原。`)) return;
    deleteLocalBook(bookId);
    if (auth) api("/api/save?bookId=" + encodeURIComponent(bookId), { method: "DELETE" }).catch(() => {});
    if (state && state.bookId === bookId) {
      state = null;
      closeLibrary();
      const rest = listLocalBooks();
      if (rest.length) startGame(rest[0].save); else showSetup();
    } else {
      renderLibrary(); showSetup();
    }
    toast("🗑️ 已刪除《" + title + "》");
  }

  /* ── 文件紙面 ── */
  function setupSignaturePad(onChange) {
    signatureData = null; signatureDrawn = false;
    const pad = $("signature-pad");
    if (!pad) return;
    const ctx = pad.getContext("2d");
    if (!ctx) return;
    ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#241a10";
    let drawing = false, last = null, activePointerId = null;
    const pos = e => {
      const r = pad.getBoundingClientRect();
      const clientX = e.clientX != null ? e.clientX : (e.touches && e.touches[0] && e.touches[0].clientX);
      const clientY = e.clientY != null ? e.clientY : (e.touches && e.touches[0] && e.touches[0].clientY);
      return {
        x: Math.max(0, Math.min(pad.width, (clientX - r.left) * pad.width / Math.max(1, r.width))),
        y: Math.max(0, Math.min(pad.height, (clientY - r.top) * pad.height / Math.max(1, r.height))),
      };
    };
    const update = () => {
      signatureData = signatureDrawn ? pad.toDataURL("image/png") : null;
      const hint = $("signature-hint");
      if (hint) hint.textContent = signatureDrawn ? "✓ 已簽名，按下方確認按鈕生效" : "尚未簽名：在白框裡用手指簽名";
      pad.classList.toggle("has-signature", signatureDrawn);
      const placeholder = pad.parentElement && pad.parentElement.querySelector(".signature-placeholder");
      if (placeholder) placeholder.style.opacity = signatureDrawn ? "0" : "1";
      if (onChange) onChange(signatureDrawn, signatureData);
    };
    const begin = e => {
      if (drawing) return;
      drawing = true;
      activePointerId = e.pointerId != null ? e.pointerId : "touch";
      last = pos(e);
      try { if (e.pointerId != null && pad.setPointerCapture) pad.setPointerCapture(e.pointerId); } catch (err) {}
      // 點一下也留下筆跡，避免短簽名被誤判沒簽
      ctx.beginPath(); ctx.arc(last.x, last.y, 2.2, 0, Math.PI * 2); ctx.fillStyle = "#241a10"; ctx.fill();
      signatureDrawn = true;
      update();
      if (e.preventDefault) e.preventDefault();
    };
    const move = e => {
      if (!drawing) return;
      if (e.pointerId != null && activePointerId !== "touch" && e.pointerId !== activePointerId) return;
      const pt = pos(e);
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(pt.x, pt.y); ctx.stroke();
      last = pt; signatureDrawn = true;
      update();
      if (e.preventDefault) e.preventDefault();
    };
    const finish = e => {
      if (!drawing) return;
      if (e && e.pointerId != null && activePointerId !== "touch" && e.pointerId !== activePointerId) return;
      drawing = false; activePointerId = null; last = null;
      update();
      if (e && e.preventDefault) e.preventDefault();
    };
    // Pointer Events 為主，Touch Events 保底（部分 Android WebView）
    pad.addEventListener("pointerdown", begin);
    pad.addEventListener("pointermove", move);
    pad.addEventListener("pointerup", finish);
    pad.addEventListener("pointercancel", finish);
    pad.addEventListener("lostpointercapture", finish);
    pad.addEventListener("touchstart", begin, { passive: false });
    pad.addEventListener("touchmove", move, { passive: false });
    pad.addEventListener("touchend", finish, { passive: false });
    pad.addEventListener("touchcancel", finish, { passive: false });
    const clear = $("signature-clear");
    if (clear) clear.addEventListener("click", () => {
      ctx.clearRect(0, 0, pad.width, pad.height);
      signatureDrawn = false;
      update();
    });
    update();
  }
  function openDocument(docId, keepOpen) {
    migrateState(state);
    const doc = state.documents.find(d => d.id === docId);
    if (!doc) return;
    openDocId = docId;
    const era = eraOf(state);
    const modalState = documentModalState(doc);
    const kind = modalState.kind;
    const isContract = modalState.isContract;
    const statusText = documentStatusLabel(doc) + (isContract && doc.status === "signed" ? "生效" : "");
    const termsTitle = isContract ? "📋 條款明細" : kind === "letter" ? "💌 訊息重點" : "📌 文件重點";
    const partyHtml = isContract
      ? `立約人：${esc(doc.from)}<br>相對人：${esc(state.player.name)}（${esc(state.player.org)}）`
      : kind === "letter"
        ? `寄信人：${esc(doc.from)}<br>收信人：${esc(state.player.name)}`
        : `文件來源：${esc(doc.from)}<br>收件人：${esc(state.player.name)}`;
    const sealText = isContract
      ? (doc.status === "signed" ? "已簽署" : doc.status === "rejected" ? "已拒絕" : esc(state.player.org))
      : (doc.status === "replied" ? "已回覆" : doc.status === "read" ? "已讀" : kind === "letter" ? "待回覆" : "待閱讀");
    const docReplies = doc.npcId
      ? ((state.threads && state.threads[doc.npcId]) || []).filter(m => m.docId === doc.id)
      : [];
    const replyHistory = docReplies.length ? `
      <div class="doc-reply-history">
        <h4>📱 手機回覆紀錄</h4>
        ${docReplies.map(m => `<div class="doc-reply-bubble ${m.from}">${m.from === "player" ? "你" : esc(doc.from)}：${esc(m.text)}<small>${m.from === "player" ? "已讀 ✓✓" : "剛剛回覆"}</small></div>`).join("")}
      </div>` : "";
    const replyBox = doc.npcId ? `
      <div class="doc-reply-box">
        <h4>📱 用手機回覆${esc(doc.from)}</h4>
        <p>直接在這裡打字回覆，會引用這封${kind === "letter" ? "訊息" : "文件"}並同步到你們的聊天串。</p>
        <div class="doc-reply-composer">
          <textarea id="doc-reply-input" rows="2" maxlength="500" placeholder="回覆${esc(doc.from)}……"></textarea>
          <button type="button" class="btn btn-gold" id="doc-reply-send">傳送回覆</button>
        </div>
      </div>` : "";
    $("doc-content").innerHTML = `
      <div style="text-align:center"><span class="doc-type-tag">${esc(doc.type)}</span></div>
      <h2 class="doc-h">${esc(doc.title)}</h2>
      <div class="doc-from">來自 ${esc(doc.from)} · 第 ${doc.dayReceived} 天送達 · ${statusText}</div>
      <div class="doc-body">${esc(doc.body)}</div>
      <div class="doc-terms"><h4>${termsTitle}</h4><ul>${doc.terms.map(t => `<li>${esc(t)}</li>`).join("")}</ul></div>
      ${doc.deal !== "none" ? `<div class="doc-amount">${doc.deal === "income" ? "對方支付你" : "你需支付"}：${fmt(doc.amount)} ${era.currency}${doc.amount !== doc.originalAmount ? ` <span style="font-size:13px;color:var(--ink-soft)">（原價 ${fmt(doc.originalAmount)}，已談判）</span>` : ""}</div>` : ""}
      <div class="doc-sign-row">
        <div>${partyHtml}
          ${isContract && doc.status === "signed" ? `<div class="doc-signed-info">✍️ 簽署人：${esc(doc.signer || state.player.name)}<br>簽署日期：第 ${doc.signedDay || doc.dayReceived} 天 ${esc(doc.signedPeriod || "")} · 本合約已生效
          ${doc.signature ? `<img class="signature-img" alt="親筆簽名" src="${doc.signature}">` : ""}</div>` : ""}
        </div>
        <div class="doc-seal ${doc.status === "signed" || doc.status === "replied" ? "signed" : ""}">${sealText}</div>
      </div>
      ${modalState.showSignaturePad ? `<div class="signature-box" id="signature-box">
        <h4>✍️ ${modalState.signatureMode === "supplement" ? "補上親筆簽名" : "親筆簽名（必填）"}</h4>
        <p>${modalState.signatureMode === "supplement"
          ? "這份合約已生效，但還沒有你的親筆簽名圖。請在下方白框簽名補齊，不會重複扣款或入帳。"
          : "請直接用手指在下方白框簽下你的名字。沒簽名不能確認，簽完按最下方「確認簽署生效」。"}</p>
        <div class="signature-pad-wrap">
          <canvas id="signature-pad" width="640" height="220" aria-label="親筆簽名板"></canvas>
          <span class="signature-placeholder">在這裡簽名</span>
        </div>
        <div class="signature-actions">
          <button type="button" class="btn btn-small" id="signature-clear">清除重簽</button>
          <span id="signature-hint" class="persona-note" style="margin:0">尚未簽名：在白框裡用手指簽名</span>
        </div>
      </div>` : ""}
      ${replyHistory}
      ${replyBox}`;
    const replySend = $("doc-reply-send");
    if (replySend) {
      const sendDocReply = () => {
        const input = $("doc-reply-input");
        const text = input.value.trim();
        if (!text) { toast("📱 先打一句回覆吧"); input.focus(); return; }
        replySend.disabled = true;
        replySend.textContent = "傳送中…";
        const msg = replyToDocument(state, doc.id, text);
        if (!msg) { replySend.disabled = false; replySend.textContent = "傳送回覆"; toast("回覆失敗，請再試一次"); return; }
        markThreadRead(state, doc.npcId);
        renderAll(true);
        saveGame(state);
        openDocument(doc.id, true);
        toast(`📱 已回覆${doc.from}，對方也回訊息了`);
      };
      replySend.addEventListener("click", sendDocReply);
      $("doc-reply-input").addEventListener("keydown", e => {
        if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendDocReply(); }
      });
    }
    const actions = $("doc-actions");
    if (modalState.showSignaturePad) {
      const supplement = modalState.signatureMode === "supplement";
      actions.innerHTML = `
        <button type="button" class="btn btn-sign" id="doc-sign" disabled>✍️ 先在上方簽名</button>
        ${!supplement && doc.deal !== "none" ? `<button type="button" class="btn btn-gold" id="doc-negotiate">🤝 談判議價</button>` : ""}
        ${!supplement ? `<button type="button" class="btn btn-reject" id="doc-reject">🚫 拒絕</button>` : ""}
        <button type="button" class="btn" data-close-doc>關閉</button>`;
      setupSignaturePad(drawn => {
        const btn = $("doc-sign");
        if (!btn) return;
        btn.disabled = !drawn;
        btn.textContent = drawn
          ? `✍️ ${modalState.confirmLabel}${!supplement && doc.deal !== "none" ? "（" + fmt(doc.amount) + " " + era.currency + "）" : ""}`
          : "✍️ 先在上方簽名";
      });
      $("doc-sign").addEventListener("click", () => {
        if (!signatureDrawn || !signatureData) {
          toast("✍️ 請先在簽名板親手簽名，合約才生效");
          const pad = $("signature-pad");
          if (pad) pad.scrollIntoView({ behavior: "smooth", block: "center" });
          return;
        }
        if (modalState.signatureMode === "supplement") {
          const ok = addSignatureToDocument(state, doc, signatureData);
          if (!ok) { toast("✍️ 補簽失敗，請重新簽名"); return; }
          renderAll(true); saveGame(state); openDocument(doc.id, true);
          toast("✍️ 已補上親筆簽名");
          return;
        }
        pushLog(state, "player-act", state.player.name, `親手簽署《${doc.title}》`);
        const signed = signDocument(state, doc, signatureData);
        if (!signed) { toast("⚠️ 無法簽署，請查看劇情提示"); return; }
        advanceTime(state, 1);
        closeDocument(); afterAction();
        toast("✍️ 合約已簽署生效");
      });
      const negBtn = $("doc-negotiate");
      if (negBtn) negBtn.addEventListener("click", () => {
        closeDocument();
        startNegotiation(state, doc);
        setMode("say");
        afterAction();
        $("player-input").focus();
        toast("🤝 談判開始：用說話模式出價");
      });
      const rejectBtn = $("doc-reject");
      if (rejectBtn) rejectBtn.addEventListener("click", () => {
        pushLog(state, "player-act", state.player.name, `拒絕《${doc.title}》`);
        rejectDocument(state, doc);
        advanceTime(state, 1);
        closeDocument(); afterAction();
      });
    } else if (!isContract && doc.status === "pending") {
      actions.innerHTML = `
        <button type="button" class="btn btn-gold" id="doc-focus-reply">📱 回覆${esc(doc.from)}</button>
        <button type="button" class="btn" id="doc-mark-read">✓ 標記已讀</button>
        <button type="button" class="btn" data-close-doc>關閉</button>`;
      $("doc-focus-reply").addEventListener("click", () => {
        const input = $("doc-reply-input");
        if (input) { input.scrollIntoView({ behavior: "smooth", block: "center" }); input.focus(); }
      });
      $("doc-mark-read").addEventListener("click", () => {
        doc.status = "read";
        renderAll(false); saveGame(state); openDocument(doc.id, true);
        toast("✓ 已標記為已讀");
      });
    } else {
      actions.innerHTML = `<button type="button" class="btn" data-close-doc>關閉</button>`;
    }
    actions.querySelectorAll("[data-close-doc]").forEach(el => el.addEventListener("click", closeDocument));
    $("doc-modal").classList.remove("hidden");
  }
  function closeDocument() {
    openDocId = null;
    $("doc-modal").classList.add("hidden");
  }


  /* ── 人設／背景編輯器 ── */
  let personaNpcDrafts = {}; // id -> 尚未套用的 NPC 編輯，換人時先暫存
  let personaNpcCurrent = null;

  function fillNpcLocationOptions(selected) {
    $("p-npc-location").innerHTML = allLocations(state).map(l =>
      `<option value="${l.id}">${esc(l.icon || "📍")} ${esc(l.name)}</option>`).join("");
    $("p-npc-location").value = selected || state.locationId;
  }
  function fillNpcEditor(id) {
    personaNpcCurrent = id;
    const base = npcDef(state, id);
    const d = Object.assign({}, base, personaNpcDrafts[id] || {});
    $("p-npc-select").value = id;
    $("p-npc-name").value = d.name || "";
    $("p-npc-role").value = d.role || "";
    $("p-npc-personality").value = d.personality || "";
    $("p-npc-relationship").value = d.relationship || "";
    $("p-npc-appearance").value = d.appearance || "";
    $("p-npc-goals").value = d.goals || "";
    $("p-npc-secret").value = d.secret || "";
    $("p-npc-trust").value = d.trust != null ? d.trust : (state.npcs[id] ? state.npcs[id].trust : 50);
    fillNpcLocationOptions(d.location || state.locationId);
    $("p-npc-can-speak").checked = d.canSpeak !== false;
    $("p-npc-delete").disabled = !base.custom;
    $("p-npc-delete").textContent = base.custom ? "🗑️ 刪除此自訂人物" : "🗑️ 原有人物不能刪除";
  }
  function fillNewNpcEditor() {
    personaNpcCurrent = "__new__";
    $("p-npc-select").value = "";
    ["p-npc-name","p-npc-role","p-npc-personality","p-npc-relationship","p-npc-appearance","p-npc-goals","p-npc-secret"]
      .forEach(id => { $(id).value = ""; });
    $("p-npc-name").placeholder = "例如：林小葵（必填）";
    $("p-npc-role").placeholder = "例如：花店老闆／我的保鑣";
    $("p-npc-relationship").placeholder = "例如：鄰居／女朋友／死黨";
    $("p-npc-trust").value = 60;
    $("p-npc-can-speak").checked = true;
    fillNpcLocationOptions(state.locationId);
    $("p-npc-delete").disabled = true;
    $("p-npc-delete").textContent = "🗑️ 刪除此自訂人物";
    setTimeout(() => $("p-npc-name").focus(), 50);
  }
  function stashNpcEditor() {
    if (!personaNpcCurrent || personaNpcCurrent === "__new__") return;
    personaNpcDrafts[personaNpcCurrent] = {
      name: $("p-npc-name").value.trim(),
      role: $("p-npc-role").value.trim(),
      personality: $("p-npc-personality").value.trim(),
      relationship: $("p-npc-relationship").value.trim(),
      appearance: $("p-npc-appearance").value.trim(),
      goals: $("p-npc-goals").value.trim(),
      secret: $("p-npc-secret").value.trim(),
      trust: Number($("p-npc-trust").value),
      location: $("p-npc-location").value,
      canSpeak: $("p-npc-can-speak").checked,
    };
  }
  function openPersonaEditor(startWithNewNpc) {
    if (!state) return;
    migrateState(state);
    const era = eraOf(state), p = state.player;
    personaNpcDrafts = {}; personaNpcCurrent = null;
    $("p-name").value = p.name; $("p-age").value = p.age;
    $("p-background").value = p.background;
    $("p-personality").value = p.personality || "";
    $("p-appearance").value = p.appearance || "";
    $("p-goals").value = p.goals || "";
    $("p-backstory").value = p.backstory || "";
    $("p-org").value = p.org;
    $("p-money").value = p.money;
    $("p-currency").textContent = era.currency;
    $("p-assets").value = p.assets || "";
    $("p-housing").value = p.housing || "";
    $("p-housing-text").value = p.housingText || "";
    $("p-world-name").value = state.world.name;
    $("p-world-background").value = state.world.background || "";
    $("p-npc-select").innerHTML = `<option value="">➕ 新增人物（填下方資料）</option>` + allNpcs(state).map(n =>
      `<option value="${n.id}">${esc(n.name)}（${esc(n.role)}）${n.custom ? " · 自訂" : ""}</option>`).join("");
    if (startWithNewNpc) fillNewNpcEditor(); else fillNpcEditor(allNpcs(state)[0].id);
    $("persona-modal").classList.remove("hidden");
  }
  function closePersonaEditor() { $("persona-modal").classList.add("hidden"); }

  /* ── 輸入 ── */
  function setMode(m) {
    mode = m;
    $("mode-act").classList.toggle("active", m === "act");
    $("mode-say").classList.toggle("active", m === "say");
    $("player-input").placeholder = m === "say"
      ? "逐字輸入你說出口的台詞，例如：這批貨我出八千，成交嗎？"
      : "輸入你想做的事，例如：走向書桌，拿起那封信仔細看";
    $("input-hint").textContent = m === "say"
      ? "說話模式：你打的每個字都是你親口說的台詞，NPC 會直接回應。出價、表白、威脅、道歉都可以。"
      : "行動模式：描述你做什麼。切換「說話」則是逐字說出你的台詞。Enter 送出、Shift+Enter 換行。";
  }
  function submitInput(text, forceMode, opts) {
    if (!state) return;
    processInput(state, text, forceMode || mode, opts);
    afterAction();
  }
  function renderSceneConfirm() {
    const box = $("scene-confirm");
    if (!box) return;
    if (state && state.pendingScene) {
      box.classList.remove("hidden");
      $("scene-confirm-text").textContent = `📍 要前往「${state.pendingScene.name}」嗎？`;
    } else box.classList.add("hidden");
  }


  /* ── 帳號登入 + 雲端存檔 ── */
  const API_BASE = (() => {
    try {
      const custom = localStorage.getItem("book-life-api");
      if (custom) return custom.replace(/\/$/, "");
    } catch (e) {}
    const h = location.hostname;
    // 由獨立伺服器供應（Render/自架/本機開發有 port）→ 同源；
    // GitHub Pages 或 App 內嵌（localhost 無 port）→ 連獨立伺服器
    if (location.protocol.startsWith("http") && h && !h.endsWith("github.io") && !(h === "localhost" && !location.port)) return "";
    return "https://book-life-asuf.onrender.com";
  })();
  let auth = null;
  try { auth = JSON.parse(localStorage.getItem(AUTH_KEY) || "null"); } catch (e) {}
  let syncTimer = null, syncing = false, lastSyncText = "";

  function setAuth(a) {
    auth = a;
    try {
      if (a) localStorage.setItem(AUTH_KEY, JSON.stringify(a));
      else localStorage.removeItem(AUTH_KEY); // 登出只清 token，本機存檔保留
    } catch (e) {}
    renderAccount();
  }
  /* 伺服器免費版會睡著，冷啟動可達 1–2 分鐘：請求加逾時+自動重試，
     並回報「喚醒中」狀態，絕不讓用戶以為登入壞了或按了沒反應。 */
  async function api(path, opts, retryOpts) {
    retryOpts = retryOpts || {};
    const attempts = retryOpts.attempts || 1;
    let lastErr = null;
    for (let i = 1; i <= attempts; i++) {
      try {
        const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), retryOpts.timeoutMs || 25000) : null;
        const r = await fetch(API_BASE + path, Object.assign({}, opts, {
          signal: ctrl ? ctrl.signal : undefined,
          headers: Object.assign({ "Content-Type": "application/json" },
            auth ? { Authorization: "Bearer " + auth.token } : {},
            (opts && opts.headers) || {}),
        }));
        if (timer) clearTimeout(timer);
        const json = await r.json().catch(() => null);
        if (r.status >= 502 && i < attempts) { // 冷啟動期間的閘道錯誤，重試
          if (retryOpts.onRetry) retryOpts.onRetry(i, attempts);
          await new Promise(res => setTimeout(res, 3000));
          continue;
        }
        return { status: r.status, json };
      } catch (e) {
        lastErr = e;
        if (i < attempts) {
          if (retryOpts.onRetry) retryOpts.onRetry(i, attempts);
          await new Promise(res => setTimeout(res, 3000));
        }
      }
    }
    throw lastErr || new Error("network");
  }
  let wakePinged = false;
  function wakeServer() { // 提早喚醒伺服器，等用戶打完帳密就醒了
    if (wakePinged) return; wakePinged = true;
    fetch(API_BASE + "/health").catch(() => {});
    setTimeout(() => { wakePinged = false; }, 120000);
  }
  function renderAccount() {
    const label = auth ? `👤 ${auth.username}` : "👤 登入／註冊";
    const tb = $("btn-account"); if (tb) tb.textContent = label;
    const box = $("account-box");
    if (box) box.innerHTML = auth
      ? `☁️ 已登入 <strong>${esc(auth.username)}</strong>，進度自動同步雲端，換手機登入同一帳號就能接著玩。${lastSyncText ? `<br><small>${esc(lastSyncText)}</small>` : ""}`
      : `☁️ 目前是訪客模式，進度只存在這台裝置。登入後自動雲端存檔，換手機、更新 App 都不會消失。`;
    const st = $("account-status");
    if (st) st.innerHTML = auth
      ? `已登入：<strong>${esc(auth.username)}</strong>${lastSyncText ? `<br><small>${esc(lastSyncText)}</small>` : ""}`
      : "尚未登入（訪客模式也能玩，進度存在本機）";
    const lo = $("btn-logout"); if (lo) lo.classList.toggle("hidden", !auth);
    const form = $("account-form"); if (form) form.classList.toggle("hidden", !!auth);
  }
  function applyCloudSave(cloud) {
    migrateState(cloud);
    const wasActive = !state || state.bookId === cloud.bookId;
    saveGame(cloud, { keepTimestamp: true });
    if (state && wasActive && !$("game-screen").classList.contains("hidden")) {
      state = cloud; renderAll(true);
    } else if (!state) {
      showSetup();
    }
  }
  async function syncToCloud(manual, bookState) {
    if (!auth) { if (manual) toast("💾 已存本機（登入後可同步雲端）"); return false; }
    const local = bookState || state || loadGame();
    if (!local) { if (manual) toast("目前沒有存檔可同步"); return false; }
    if (syncing) return false;
    syncing = true;
    try {
      const { status, json } = await api("/api/save", {
        method: "PUT",
        body: JSON.stringify({ save: local, bookId: local.bookId, version: local.version || 4, updatedAt: local.savedAt || Date.now() }),
      });
      if (status === 200) {
        lastSyncText = "雲端存檔已同步 " + new Date().toLocaleTimeString("zh-TW", { hour12: false });
        renderAccount();
        if (manual) toast("☁️ 已同步到雲端");
        return true;
      }
      if (status === 409 && json && json.save) {
        const winner = chooseNewerSave(local, json.save, saveDeletedAt(local.bookId));
        if (winner === json.save) { applyCloudSave(json.save); toast("☁️ 已載入雲端較新的存檔"); }
        return true;
      }
      if (status === 401) { setAuth(null); toast("登入已過期，請重新登入（本機存檔還在）"); }
      else if (manual) toast("☁️ 同步失敗，進度已存本機，連上網路會自動再同步");
      return false;
    } catch (e) {
      if (manual) toast("☁️ 目前離線，進度已存本機，連上網路會自動同步");
      return false;
    } finally { syncing = false; }
  }
  function scheduleCloudSync() {
    if (!auth) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => syncToCloud(false), 1500);
  }
  window.__bookLifeOnSave = () => scheduleCloudSync();
  window.addEventListener("online", () => scheduleCloudSync());

  /* 登入後合併全部書籍：每本獨立比新舊，雲端較新→載入；本機較新→上傳 */
  async function mergeCloudSave() {
    if (!auth) return;
    try {
      const list = await api("/api/books");
      if (list.status === 401) { setAuth(null); return; }
      let cloudBooks = [];
      if (list.status === 200 && list.json && Array.isArray(list.json.books)) {
        cloudBooks = list.json.books;
      } else {
        // 舊伺服器相容：單存檔
        const one = await api("/api/save");
        if (one.status === 200 && one.json && one.json.save) cloudBooks = [{ bookId: one.json.save.bookId || "book-default", updatedAt: one.json.updatedAt }];
      }
      const cloudIds = new Set();
      for (const meta of cloudBooks) {
        const bookId = meta.bookId || "book-default";
        cloudIds.add(bookId);
        const { status, json } = await api("/api/save?bookId=" + encodeURIComponent(bookId));
        if (status !== 200 || !json.save) continue;
        const cloud = migrateState(json.save);
        if (!cloud.savedAt) cloud.savedAt = json.updatedAt || meta.updatedAt || 0;
        const local = loadGame(bookId);
        const deletedAt = saveDeletedAt(bookId);
        if (deletedAt >= (cloud.savedAt || 0) && (!local || (local.savedAt || 0) <= deletedAt)) {
          await api("/api/save?bookId=" + encodeURIComponent(bookId), { method: "DELETE" });
          continue;
        }
        const winner = chooseNewerSave(local, cloud, deletedAt);
        if (winner && winner === cloud) applyCloudSave(cloud);
        else if (local) await syncToCloud(false, local);
      }
      // 本機有、雲端沒有的書，全部上傳
      for (const b of listLocalBooks()) {
        if (!cloudIds.has(b.id)) await syncToCloud(false, b.save);
      }
      if (!state) showSetup();
    } catch (e) { /* 離線：本機存檔照常玩，連上後自動同步 */ }
  }
  async function doAuth(kind) {
    const username = $("acc-username").value.trim();
    const password = $("acc-password").value;
    const msg = $("account-msg");
    const setMsg = t => { if (msg) msg.textContent = t; };
    if (!username || !password) { setMsg("請輸入帳號和密碼"); toast("請輸入帳號和密碼"); return; }
    if (username.length < 2) { setMsg("帳號至少 2 個字"); return; }
    if (password.length < 4) { setMsg("密碼至少 4 個字"); return; }
    const btnL = $("btn-login"), btnR = $("btn-register");
    const origL = btnL.textContent, origR = btnR.textContent;
    btnL.disabled = true; btnR.disabled = true;
    const busy = t => { setMsg(t); (kind === "login" ? btnL : btnR).textContent = t; };
    busy("⏳ 連線中…");
    try {
      const { status, json } = await api("/api/auth/" + kind, {
        method: "POST", body: JSON.stringify({ username, password }),
      }, { attempts: 8, timeoutMs: 25000, onRetry: (i) => busy(`⏳ 伺服器喚醒中，請稍等…（第 ${i + 1} 次嘗試，最久約 2 分鐘，不要關閉）`) });
      if (status !== 200) {
        const err = (json && json.error) || "登入失敗，請稍後再試";
        setMsg("⚠️ " + err); toast("⚠️ " + err);
        return;
      }
      setAuth({ token: json.token, username: json.username });
      $("acc-password").value = "";
      setMsg(kind === "register" ? "🎉 註冊成功，進度會自動存雲端" : "👋 歡迎回來，" + json.username);
      toast(kind === "register" ? "🎉 註冊成功，進度會自動存雲端" : "👋 歡迎回來，" + json.username);
      await mergeCloudSave();
      renderAccount();
    } catch (e) {
      setMsg("⚠️ 伺服器還沒醒或網路不穩，請等一下再按一次（本機進度不受影響，訪客也能先玩）");
      toast("⚠️ 連不上伺服器，請稍後再試");
    } finally {
      btnL.disabled = false; btnR.disabled = false;
      btnL.textContent = origL; btnR.textContent = origR;
    }
  }

  /* ── 事件綁定 ── */
  document.addEventListener("DOMContentLoaded", () => {
    renderEraCards(); renderPresets(); showSetup(); renderAccount(); mergeCloudSave(); wakeServer();
    $("scene-confirm-yes").addEventListener("click", () => { if (state) { confirmSceneTravel(state, true); advanceTime(state, 1); maybeEvent(state); afterAction(); } });
    $("scene-confirm-no").addEventListener("click", () => { if (state) { confirmSceneTravel(state, false); afterAction(); } });

    $("setup-form").addEventListener("submit", e => {
      e.preventDefault();
      const era = ERAS[selectedEra];
      const s = createGame({
        era: selectedEra,
        name: $("f-name").value.trim() || "無名氏",
        age: Number($("f-age").value) || 25,
        background: $("f-background").value.trim() || era.backgrounds[0],
        org: $("f-org").value.trim() || era.orgDefault,
        money: Number($("f-money").value),
        assets: $("f-assets").value.trim(),
        housing: $("f-housing").value,
        housingText: $("f-housing-text").value.trim(),
        personality: $("f-personality").value.trim(),
        appearance: $("f-appearance").value.trim(),
        goals: $("f-goals").value.trim(),
        backstory: $("f-backstory").value.trim(),
        worldName: $("f-world-name").value.trim(),
        worldBackground: $("f-world-background").value.trim(),
      });
      startGame(s);
      toast("📖 你睜開了眼睛——故事開始");
    });
    $("btn-continue").addEventListener("click", () => {
      const saved = loadGame();
      if (saved) startGame(saved);
    });
    $("btn-new-game").addEventListener("click", () => {
      // 不刪舊書：直接開新書，舊的留在書架隨時切回
      toast("📚 舊書保留在書架，設定新身份開一本新書吧");
      document.querySelector(".setup-h").scrollIntoView({ behavior: "smooth" });
    });

    $("mode-act").addEventListener("click", () => setMode("act"));
    $("mode-say").addEventListener("click", () => setMode("say"));
    $("btn-send").addEventListener("click", () => {
      const v = $("player-input").value;
      if (!v.trim()) return;
      $("player-input").value = "";
      submitInput(v);
    });
    $("player-input").addEventListener("keydown", e => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        $("btn-send").click();
      }
    });

    $("btn-save").addEventListener("click", async () => {
      if (!state || !saveGame(state)) { toast("存檔失敗"); return; }
      if (auth) { clearTimeout(syncTimer); await syncToCloud(true); }
      else toast("💾 已存檔（進度也自動保存；登入可同步雲端）");
    });
    $("btn-load").addEventListener("click", () => {
      const saved = loadGame();
      if (saved) { startGame(saved); toast("📂 已讀取存檔"); }
      else toast("沒有找到存檔");
    });
    $("btn-restart").addEventListener("click", () => {
      // 重開 = 開新書，目前這本保留在書架
      if (state) saveGame(state, { keepTimestamp: true });
      state = null;
      showSetup();
      toast("📚 目前這本已存進書架，設定身份開新書吧");
    });

    document.querySelectorAll(".m3-nav-item").forEach(el =>
      el.addEventListener("click", () => switchView(el.dataset.nav)));
    $("btn-messages-top").addEventListener("click", () => switchView("messages"));
    $("btn-persona-top").addEventListener("click", () => openPersonaEditor());
    $("btn-more-top").addEventListener("click", () => switchView("more"));
    $("fab-action").addEventListener("click", () => {
      switchView("story");
      const input = $("player-input");
      input.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => input.focus(), 250);
    });
    $("btn-library").addEventListener("click", openLibrary);
    $("btn-library-setup").addEventListener("click", openLibrary);
    document.querySelectorAll("[data-close-library]").forEach(el =>
      el.addEventListener("click", closeLibrary));
    $("btn-library-new").addEventListener("click", () => {
      if (state) saveGame(state, { keepTimestamp: true });
      state = null; closeLibrary(); showSetup();
      toast("✦ 設定身份，開一本新書（舊書都在書架）");
    });
    $("btn-messages").addEventListener("click", () => openMessages());
    document.querySelectorAll("[data-close-messages]").forEach(el =>
      el.addEventListener("click", closeMessages));
    $("chat-send").addEventListener("click", sendChat);
    $("chat-input").addEventListener("keydown", e => {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendChat(); }
    });
    $("btn-persona").addEventListener("click", () => openPersonaEditor());
    $("btn-persona-side").addEventListener("click", () => openPersonaEditor());
    $("btn-add-npc-side").addEventListener("click", () => openPersonaEditor(true));
    $("p-npc-add").addEventListener("click", () => { stashNpcEditor(); fillNewNpcEditor(); toast("➕ 填好名字等資料，按「套用新設定」就加入人物"); });
    $("p-npc-delete").addEventListener("click", () => {
      if (!personaNpcCurrent || personaNpcCurrent === "__new__") return;
      const npc = npcDef(state, personaNpcCurrent);
      if (!npc || !npc.custom) { toast("原有人物不能刪除，可以改人設"); return; }
      if (!confirm(`確定刪除人物「${npc.name}」？他的訊息串也會一起刪除。`)) return;
      deleteCustomNpc(state, personaNpcCurrent);
      closePersonaEditor(); afterAction();
      toast(`🗑️ 已刪除人物「${npc.name}」`);
    });
    document.querySelectorAll("[data-close-persona]").forEach(el =>
      el.addEventListener("click", closePersonaEditor));
    $("p-npc-select").addEventListener("change", e => {
      stashNpcEditor();
      if (!e.target.value) fillNewNpcEditor(); else fillNpcEditor(e.target.value);
    });
    $("p-npc-reset").addEventListener("click", () => {
      if (!personaNpcCurrent || personaNpcCurrent === "__new__") return;
      personaNpcDrafts[personaNpcCurrent] = { reset: true };
      const base = eraOf(state).npcs.find(n => n.id === personaNpcCurrent) || (state.customNpcs || []).find(n => n.id === personaNpcCurrent);
      if (!base) return;
      $("p-npc-name").value = base.name;
      $("p-npc-role").value = base.role;
      $("p-npc-personality").value = base.personality;
      $("p-npc-relationship").value = DEFAULT_RELATIONSHIPS[base.id] || "";
      $("p-npc-appearance").value = "";
      $("p-npc-goals").value = "";
      $("p-npc-secret").value = base.secret;
      $("p-npc-trust").value = base.trust != null ? base.trust : 50;
      $("p-npc-can-speak").checked = base.canSpeak !== false;
      fillNpcLocationOptions(base.location);
      toast("↺ 已還原為原設定，按「套用新設定」後生效");
    });
    $("persona-form").addEventListener("submit", e => {
      e.preventDefault();
      if (!state) return;
      let addNpc = null;
      if (personaNpcCurrent === "__new__") {
        if (!$("p-npc-name").value.trim()) { toast("➕ 新增人物要先填名字"); $("p-npc-name").focus(); return; }
        addNpc = {
          name: $("p-npc-name").value.trim(), role: $("p-npc-role").value.trim(),
          personality: $("p-npc-personality").value.trim(), relationship: $("p-npc-relationship").value.trim(),
          appearance: $("p-npc-appearance").value.trim(), goals: $("p-npc-goals").value.trim(),
          secret: $("p-npc-secret").value.trim(), trust: Number($("p-npc-trust").value),
          location: $("p-npc-location").value, canSpeak: $("p-npc-can-speak").checked, placedByUser: true,
        };
      }
      stashNpcEditor();
      // reset 標記優先；其餘草稿直接作為覆寫
      const npcs = {};
      Object.keys(personaNpcDrafts).forEach(id => { npcs[id] = personaNpcDrafts[id]; });
      applyPersonaEdit(state, {
        player: {
          name: $("p-name").value, age: Number($("p-age").value),
          background: $("p-background").value,
          personality: $("p-personality").value,
          appearance: $("p-appearance").value,
          goals: $("p-goals").value,
          backstory: $("p-backstory").value,
          org: $("p-org").value,
          money: Number($("p-money").value),
          assets: $("p-assets").value,
          housing: $("p-housing").value,
          housingText: $("p-housing-text").value,
        },
        world: { name: $("p-world-name").value, background: $("p-world-background").value },
        npcs, addNpc,
      });
      closePersonaEditor();
      afterAction();
      toast("✏️ 人設／背景已更新，立刻生效");
    });

    const openAccount = () => { renderAccount(); wakeServer(); $("account-modal").classList.remove("hidden"); };
    const closeAccount = () => $("account-modal").classList.add("hidden");
    $("btn-account").addEventListener("click", openAccount);
    $("btn-account-setup").addEventListener("click", openAccount);
    document.querySelectorAll("[data-close-account]").forEach(el =>
      el.addEventListener("click", closeAccount));
    $("btn-login").addEventListener("click", () => doAuth("login"));
    $("btn-register").addEventListener("click", () => doAuth("register"));
    $("btn-sync-now").addEventListener("click", async () => {
      if (!auth) { toast("請先登入"); return; }
      await mergeCloudSave(); await syncToCloud(true); renderAccount();
    });
    $("btn-logout").addEventListener("click", () => {
      setAuth(null);
      toast("已登出，本機存檔保留，雲端存檔也還在");
    });
    $("btn-help").addEventListener("click", () => $("help-modal").classList.remove("hidden"));
    document.querySelectorAll("[data-close-help]").forEach(el =>
      el.addEventListener("click", () => $("help-modal").classList.add("hidden")));
    document.querySelectorAll("[data-close-doc]").forEach(el =>
      el.addEventListener("click", closeDocument));
    document.addEventListener("keydown", e => {
      if (e.key === "Escape") { closeDocument(); closePersonaEditor(); closeLibrary(); closeMessages(); $("help-modal").classList.add("hidden"); }
    });
  });
}

/* Node 測試匯出 */
if (typeof module !== "undefined" && module.exports) {
  module.exports = { ERAS, PERIODS, createGame, processInput, parseAmount, signDocument, addSignatureToDocument, documentModalState, documentStatusLabel, hasValidSignature, rejectDocument, startNegotiation, negotiateOffer, useItem, giveItem, pendingDocs, applyPersonaEdit, migrateState, chooseNewerSave, npcDef, allNpcs, makeDocument, parseWorldFacts, refreshWorldFacts, allLocations, locationDef, factsSummary, sendMessage, receiveMessage, replyToDocument, isContractDocument, documentKind, itemDef, unreadCount, markThreadRead, ensureThreads, ITEM_POWER, itemPowerText, saveGame, loadGame, listLocalBooks, deleteLocalBook, setActiveBook, activeBookId, addCustomNpc, deleteCustomNpc, findOrCreateLocation, parseSceneName, parseCharacterSpecs, autoWorldFromText, travelTo, confirmSceneTravel, presentNpcs, npcsAt, npcCanSpeak, npcPlausibleAt, npcSay, intentOf, voiceOf, convoOf, NEED_DEFS, SKILL_DEFS, FURNITURE, LIFE_ACTIONS, ensureLife, lifeMood, lifeClock, sceneKind, lifeActionsFor, doLifeAction, buyFurniture, travelLife, chooseLifeEvent, relationStage, gainSkill, tryLifeText, personaProfile, personaWrap, skillTitle, jobTitle, playerProfile };
}
