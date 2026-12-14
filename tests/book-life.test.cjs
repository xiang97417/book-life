// 穿書人生 1.3.0 迴歸測試：訊息回覆/簽名/道具/設定錄入/切換書籍/自動場景/自動+手動人物
global.localStorage = { _:{}, getItem(k){return this._[k]||null}, setItem(k,v){this._[k]=String(v)}, removeItem(k){delete this._[k]} };
const assert = require("assert");
const g = require("../app.js");
let n=0; const ok=(c,m)=>{assert(c,m);n++;console.log("✓",m)};

// 4) 別墅情境：設定錄入
let s=g.createGame({era:"modern",name:"云卿",age:25,background:"有錢人",assets:"一棟別墅、一輛跑車",money:500000,org:"星月集團"});
ok(s.facts.housing==="villa"&&s.facts.noLandlord,"資產寫別墅→住所=別墅、沒有房東");
ok(g.locationDef(s,"home").name.includes("別墅"),"家地點是別墅不是出租屋");
ok(!g.locationDef(s,"home").desc.includes("房東偶爾"),"別墅描述無房東催租");
const landlord=g.npcDef(s,"landlord");
ok(landlord.role!=="房東，刀子嘴豆腐心"&&landlord.location!=="home","王阿姨不再是房東、不住你家");
ok(s.log.some(e=>e.text.includes("設定已錄入世界")),"開場宣告設定錄入");
ok(s.log.some(e=>e.text.includes("沒有房東")),"開場敘事提及別墅無房東");
// 明確選住所覆蓋
let sRent=g.createGame({era:"modern",name:"阿明",housing:"rental",assets:"一棟別墅",money:10000});
ok(sRent.facts.housing==="villa"&&sRent.facts.noLandlord,"舊存檔殘留出租屋預設不能蓋過別墅資產");
// 改人設即時生效
g.applyPersonaEdit(sRent,{player:{housing:"villa",assets:"海邊別墅"}});
ok(sRent.facts.housing==="villa"&&g.locationDef(sRent,"home").name.includes("別墅"),"改人設住所立刻變別墅");
ok(g.npcDef(sRent,"landlord").location!=="home","改人設後房東離開你家");
// 否定句
let sNo=g.createGame({era:"modern",name:"小貧",background:"沒有別墅的普通人",assets:"",money:1000});
ok(sNo.facts.housing!=="villa","「沒有別墅」不誤判");

// 1.2.1：使用者截圖的既有存檔遷移（身份/資產明寫別墅，住所欄位卻殘留 rental）
const legacyVilla=g.createGame({era:"modern",name:"蘇云卿",age:18,
  background:"云卿集團董事長，投資眼光超前，住大別墅",
  personality:"有仇必報，不惹事也不怕事",
  appearance:"常穿休閒套裝，有事情時穿西裝，保鑣會在下車時為我披上大衣",
  org:"云卿集團",assets:"市中心別墅一棟、子公司8家、海景別墅一棟、豪車車隊共計八輛",
  housing:"rental",money:16000000});
legacyVilla.facts={housing:"rental",housingLabel:"出租屋",ownedHome:false,hasVilla:false,noLandlord:false,assets:[],wealthTier:"鉅富"};
legacyVilla.npcPersonas.landlord={role:"房東，刀子嘴豆腐心",relationship:"房東",secret:"王阿姨是房東"};
const legacyKey=legacyVilla.inventory.find(i=>i.id==="key");
legacyKey.name="公寓鑰匙"; legacyKey.desc="出租屋的鑰匙，也是你重生人生的起點。";
const legacyLetter=legacyVilla.documents.find(d=>d.type==="書信");
legacyLetter.status="signed"; legacyLetter.signature="data:image/png;base64,old"; legacyLetter.signer="蘇云卿";
g.migrateState(legacyVilla);
ok(legacyVilla.facts.housing==="villa"&&legacyVilla.player.housing==="villa","截圖存檔載入後重算為別墅");
ok(g.locationDef(legacyVilla,"home").name==="你的別墅","截圖存檔的家是別墅不是出租屋");
const migratedAunt=g.npcDef(legacyVilla,"landlord");
ok(migratedAunt.role.includes("鄰居")&&migratedAunt.relationship==="相熟的鄰居"&&migratedAunt.location==="cafe","王阿姨遷移為鄰居且不在別墅");
ok(legacyVilla.inventory.find(i=>i.id==="key").name==="別墅鑰匙","公寓鑰匙遷移為別墅鑰匙");
ok(legacyLetter.status==="read"&&!legacyLetter.signature,"舊書信不再顯示已簽署");
const docReply=g.replyToDocument(legacyVilla,legacyLetter.id,"週末校慶我會回去，我們當面聊。");
ok(docReply&&docReply.docId===legacyLetter.id&&docReply.quoteText.includes("小芸的訊息"),"書信彈窗回覆引用原文並進聊天串");
ok(legacyLetter.status==="replied"&&legacyVilla.threads.crush.some(m=>m.from==="npc"&&m.ts>=docReply.ts),"回覆書信後小芸有回應、狀態已回覆");
g.signDocument(legacyVilla,legacyLetter,"data:image/png;base64,x");
ok(legacyLetter.status==="replied"&&!legacyLetter.signature,"書信不能被簽署成合約");
ok(g.documentKind(legacyLetter)==="letter"&&g.documentKind(g.pendingDocs(legacyVilla).find(d=>d.deal!=="none"))==="contract","書信與合約類型正確區分");
// 改人設拿掉別墅並選出租屋，世界也要跟著重算
g.applyPersonaEdit(legacyVilla,{player:{background:"普通上班族",assets:"",housing:"rental",housingText:"租的小套房"}});
ok(legacyVilla.facts.housing==="rental"&&g.npcDef(legacyVilla,"landlord").role.includes("房東"),"改人設回出租屋後房東設定同步恢復");
ok(legacyVilla.inventory.find(i=>i.id==="key").name==="公寓鑰匙","改回出租屋後鑰匙名稱同步");

// 1) 訊息回覆
const incoming=g.receiveMessage(s,"crush","週末校慶你來嗎？");
ok(g.unreadCount(s)===1,"收到訊息未讀+1");
const trustBefore=s.npcs.crush.trust;
const sent=g.sendMessage(s,"crush","我會去，到時候見",incoming.id);
ok(sent.quoteId===incoming.id&&sent.quoteText.includes("校慶"),"引用回覆帶原文");
ok(s.threads.crush.length===3&&s.threads.crush[2].from==="player"===false,"NPC 已回覆訊息");
ok(s.npcs.crush.trust>trustBefore,"回覆訊息提升好感");
g.markThreadRead(s,"crush"); ok(g.unreadCount(s,"crush")===0,"已讀清除未讀");
const free=g.sendMessage(s,"partner","公司那邊你先盯著，我晚點到");
ok(free&&s.threads.partner.length>=2,"可自由傳訊息給任意 NPC");

// 2) 合約簽名
let doc=g.pendingDocs(s).find(d=>d.deal!=="none");
const moneyBefore=s.player.money;
g.signDocument(s,doc,"data:image/png;base64,"+"iVBORw0KGgo".repeat(20));
ok(doc.status==="signed"&&doc.signature.startsWith("data:image/")&&doc.signer==="云卿"&&doc.signedDay>=1,"簽名印在合約上（含簽署人/日期）");
ok(s.player.money!==moneyBefore,"簽約金額生效");

// 簽名板彈窗狀態：未簽必顯示、沒簽不能生效、舊已簽無圖可補簽、書信無簽名板
const sigState=g.createGame({era:"modern",name:"簽名測試",money:500000});
const unsigned=g.pendingDocs(sigState).find(d=>d.deal!=="none");
const unsignedModal=g.documentModalState(unsigned);
ok(unsignedModal.showSignaturePad&&unsignedModal.signatureMode==="sign"&&!unsignedModal.canConfirmSignInitially,"未簽合約顯示簽名板且確認鈕初始停用");
const moneyUnsigned=sigState.player.money;
ok(g.signDocument(sigState,unsigned,null)===false&&unsigned.status==="pending"&&sigState.player.money===moneyUnsigned,"沒親簽不能把合約變已簽署");
ok(g.signDocument(sigState,unsigned,"data:image/png;base64,"+"A".repeat(160))===true&&unsigned.status==="signed","親簽後合約才生效");
ok(!g.documentModalState(unsigned).showSignaturePad,"已有簽名圖的合約不重複顯示簽名板");
const legacySigned=g.pendingDocs(sigState).find(d=>d.deal!=="none")||unsigned;
legacySigned.status="signed"; delete legacySigned.signature;
const supplementModal=g.documentModalState(legacySigned);
ok(supplementModal.showSignaturePad&&supplementModal.signatureMode==="supplement"&&supplementModal.confirmLabel==="確認補簽","舊已簽署無簽名圖顯示補簽板");
const moneySupplement=sigState.player.money, dealsSupplement=sigState.player.dealsSigned;
ok(g.addSignatureToDocument(sigState,legacySigned,"data:image/png;base64,"+"B".repeat(160))&&sigState.player.money===moneySupplement&&sigState.player.dealsSigned===dealsSupplement,"補簽不重複結算金額或合約數");
const letterDoc=sigState.documents.find(d=>d.type==="書信");
ok(!g.documentModalState(letterDoc).showSignaturePad&&g.documentModalState(letterDoc).showReplyBox,"書信不顯示簽名板但可手機回覆");
const fs=require("fs"), appSource=fs.readFileSync(require("path").join(__dirname,"../app.js"),"utf8"), cssSource=fs.readFileSync(require("path").join(__dirname,"../style.css"),"utf8");
ok(appSource.indexOf('id="signature-box"')<appSource.indexOf('${replyHistory}'),"簽名板排在回覆區之前，不會被推到看不到");
ok(appSource.includes('addEventListener("touchstart"')&&appSource.includes('addEventListener("pointerdown"')&&cssSource.includes("touch-action:none!important"),"簽名板支援 Pointer 與 Touch 觸控繪圖");
ok(appSource.includes('id="doc-sign" disabled')&&appSource.includes('先在上方簽名'),"確認簽署按鈕未簽名前停用並提示");

// 3) 道具強化
g.createGame; const s3=g.createGame({era:"modern",name:"測試",money:50000});
const m0=s3.player.money; s3.inventory.push({id:"lottery",name:"一張彩票",icon:"🎟️",desc:"",qty:1});
g.useItem(s3,"lottery"); ok(s3.player.money-m0>=30000,"彩票大獎（>=起始資金60%）");
s3.player.health=20;s3.player.energy=10; g.useItem(s3,"key");
ok(s3.player.health===100&&s3.player.energy===100,"鑰匙回家全恢復");
const rep0=s3.player.reputation; s3.inventory.push({id:"usb",name:"加密隨身碟",icon:"💾",desc:"",qty:1}); g.useItem(s3,"usb");
ok(s3.player.reputation>=rep0+15,"隨身碟聲望大漲");
ok(g.itemPowerText("usb").includes("效果"),"道具效果說明明確");
// 談判籌碼
const s4=g.createGame({era:"business",name:"總裁",money:800});
const deal=g.pendingDocs(s4).find(d=>d.deal!=="none");
g.startNegotiation(s4,deal); const limit0=deal.limit;
s4.inventory.push({id:"evidence",name:"錄音筆",icon:"🎙️",desc:"",qty:1}); g.useItem(s4,"evidence");
ok(deal.limit!==limit0,"談判中亮證據，對方底線退讓");

// 5) 切換書籍（本機多存檔）
global.localStorage._={};
const b1=g.createGame({era:"modern",name:"云卿",assets:"一棟別墅",money:500000,bookTitle:"我的別墅人生"});
g.saveGame(b1);
const b2=g.createGame({era:"ancient",name:"阿卿",money:5000,bookTitle:"侯門風雲"});
g.saveGame(b2);
ok(g.listLocalBooks().length===2,"書架有兩本書");
ok(g.loadGame(b1.bookId).player.name==="云卿"&&g.loadGame(b2.bookId).player.name==="阿卿","兩本存檔互不影響");
g.setActiveBook(b1.bookId);
ok(g.loadGame().bookId===b1.bookId,"切換書籍後讀到該本");
g.deleteLocalBook(b2.bookId);
ok(g.listLocalBooks().length===1&&g.loadGame(b1.bookId),"刪一本不影響另一本");
// 舊存檔遷移
global.localStorage._={};
const legacy=g.createGame({era:"modern",name:"舊玩家",money:12345}); delete legacy.bookId; legacy.version=3;
global.localStorage.setItem("book-life-save-v1",JSON.stringify(legacy));
ok(g.listLocalBooks().length===1&&g.loadGame().player.name==="舊玩家","舊單存檔自動遷移進書架");
ok(g.loadGame().version===7&&g.loadGame().threads,"遷移後 v7 含訊息串");


// 1.3.0：自動場景（說到哪切到哪，任意自訂地點）
const s5=g.createGame({era:"modern",name:"云卿",assets:"一棟別墅",money:500000});
g.processInput(s5,"我要去海邊","act");
ok(g.locationDef(s5,s5.locationId).name==="海邊","打字去海邊直接前往（模擬人生式）");
ok(g.locationDef(s5,s5.locationId).name==="海邊"&&s5.customLocations.some(l=>l.name==="海邊"),"說去海邊→自動建場景並切過去");
ok(g.locationDef(s5,s5.locationId).desc.includes("海風"),"海邊場景有氛圍描述");
g.processInput(s5,"前往夜市逛逛，遇到一個叫小明的朋友","act"); if(s5.pendingScene)g.confirmSceneTravel(s5,true);
ok(g.locationDef(s5,s5.locationId).name==="夜市","前往夜市→切換場景");
const ming=g.allNpcs(s5).find(n=>n.name==="小明");
ok(ming&&ming.relationship==="朋友"&&ming.location===s5.locationId&&s5.npcs[ming.id].met,"遇到叫小明的朋友→自動加人物且在場");
ok(Array.isArray(s5.threads[ming.id]),"自動人物有訊息串");
g.processInput(s5,"去他家吃飯","act"); if(s5.pendingScene)g.confirmSceneTravel(s5,true);
ok(g.locationDef(s5,s5.locationId).name==="他家","去他家→自訂場景");
g.processInput(s5,"場景切換到醫院","act"); if(s5.pendingScene)g.confirmSceneTravel(s5,true);
ok(g.locationDef(s5,s5.locationId).name==="醫院","場景切換到醫院");
g.processInput(s5,"我們去學校吧","say"); g.confirmSceneTravel(s5,true);
ok(g.locationDef(s5,s5.locationId).name.includes("校園"),"台詞說去學校→切到校園（已有地點不重複建）");
ok(!s5.customLocations.some(l=>l.name==="學校"),"已有地點不建立重複場景");
const locCount=s5.customLocations.length;
g.processInput(s5,"查看文件","act"); g.processInput(s5,"使用手機","act");
ok(s5.customLocations.length===locCount,"查看文件/使用道具不誤建場景");
// 自動人物：角色型與朋友型、去重
g.processInput(s5,"我的秘書來了","act");
ok(g.allNpcs(s5).some(n=>n.relationship==="秘書"&&n.custom),"我的秘書來了→自動生成秘書人物");
g.processInput(s5,"我朋友阿哲走進來","act");
const azhe=g.allNpcs(s5).filter(n=>n.name.includes("阿哲"));
ok(azhe.length===1&&azhe[0].name==="阿哲","我朋友阿哲→只加一位阿哲不重複變體");
g.processInput(s5,"遇到一個叫小明的人","act");
ok(g.allNpcs(s5).filter(n=>n.name==="小明").length===1,"重複遇到小明不重複加");
const mingTrust=s5.npcs[ming.id].trust;
g.sendMessage(s5,ming.id,"小明，好久不見");
ok(s5.threads[ming.id].some(m=>m.from==="npc")&&s5.npcs[ming.id].trust>=mingTrust,"自動人物可傳訊息並回覆");
// 手動新增人物（UI 同一套 API）：全欄位、編輯、刪除
const manual=g.addCustomNpc(s5,{name:"林小葵",role:"花店老闆",personality:"溫柔體貼",relationship:"鄰居",
  appearance:"長髮及腰",goals:"開第二間分店",secret:"她暗戀你很久了",trust:72,location:s5.locationId});
ok(manual.created&&manual.npc.role==="花店老闆"&&s5.npcs[manual.npc.id].trust===72&&s5.threads[manual.npc.id],"手動新增人物含身份/好感/訊息串");
g.applyPersonaEdit(s5,{npcs:{[manual.npc.id]:{role:"花店老闆娘",trust:85,location:"cafe"}}});
ok(g.npcDef(s5,manual.npc.id).role==="花店老闆娘"&&s5.npcs[manual.npc.id].trust===85&&g.npcDef(s5,manual.npc.id).location==="cafe","自訂人物可編輯身份/好感/場景");
const viaEdit=g.createGame({era:"modern",name:"測試",money:10000});
g.applyPersonaEdit(viaEdit,{addNpc:{name:"阿強",role:"我的保鑣",relationship:"保鑣",trust:80}});
ok(g.allNpcs(viaEdit).some(n=>n.name==="阿強"&&n.relationship==="保鑣"),"人設編輯器新增人物路徑可用");
ok(g.deleteCustomNpc(s5,manual.npc.id)&&!g.allNpcs(s5).some(n=>n.name==="林小葵")&&!s5.threads[manual.npc.id],"自訂人物可刪除（含訊息串）");
ok(g.deleteCustomNpc(s5,"crush")===false&&g.allNpcs(s5).some(n=>n.id==="crush"),"原有人物不能刪除");
// 持久化：自訂場景+人物隨存檔保存/載入（雲端存的是同一份 JSON）
global.localStorage._={};
g.saveGame(s5);
const reloaded=g.loadGame(s5.bookId);
ok(reloaded.customLocations.map(l=>l.name).includes("海邊")&&reloaded.customNpcs.some(n=>n.name==="小明"),"自訂場景與人物存檔後還在");
ok(g.locationDef(reloaded,reloaded.locationId).name===g.locationDef(s5,s5.locationId).name,"重載後目前場景正確");
const cloudRoundTrip=g.migrateState(JSON.parse(JSON.stringify(s5)));
ok(cloudRoundTrip.customNpcs.some(n=>n.name==="阿哲")&&cloudRoundTrip.threads[ming.id],"雲端 JSON 往返保留自訂人物與訊息");
// UI 靜態檢查：手動新增入口存在
ok(appSource.includes("fillNewNpcEditor")&&appSource.includes("btn-add-npc-side"),"手動新增人物 UI 入口存在");
const indexSource=fs.readFileSync(require("path").join(__dirname,"../index.html"),"utf8");
ok(indexSource.includes('id="p-npc-add"')&&indexSource.includes('id="p-npc-trust"')&&indexSource.includes('id="p-npc-location"')&&indexSource.includes('id="p-npc-delete"'),"人設編輯器含新增/好感/場景/刪除欄位");

// 1.4.0 Android Material UI 靜態檢查
ok(indexSource.includes("m3-top-app-bar")&&indexSource.includes("m3-bottom-nav"),"Material top app bar + bottom navigation 存在");
ok(["story","messages","people","library","more"].every(v=>indexSource.includes(`data-nav="${v}"`)),"底部導覽五個目的地：劇情/訊息/人物/書架/更多");
ok(indexSource.includes('id="fab-action"')&&indexSource.includes("m3-fab"),"FAB 行動按鈕存在");
ok(indexSource.includes("m3-sheet")&&indexSource.includes("sheet-handle"),"文件/選單為 bottom sheet");
ok(indexSource.includes("m3-list-item")&&indexSource.includes('data-view="messages"')&&indexSource.includes('data-view="people"')&&indexSource.includes('data-view="more"'),"卡片分區與 Material list 存在");
ok(cssSource.includes("env(safe-area-inset-bottom")&&cssSource.includes("min-height:48px")&&cssSource.includes("prefers-color-scheme:dark"),"safe area、48px 觸控目標、深色模式");
ok(appSource.includes("function switchView")&&appSource.includes("nav-msg-badge"),"導覽切換與未讀徽章邏輯存在");
ok(!appSource.includes('msgBtn.textContent'),"訊息按鈕不再覆寫 list item 內容");

// 1.5.0：場景取消、無違禁詞、能不能說話、人物出現合理性、取消出場人物
const s6=g.createGame({era:"modern",name:"云卿",assets:"一棟別墅",money:500000});
const locBefore=s6.locationId;
g.processInput(s6,"我要去海邊","act");
ok(g.locationDef(s6,s6.locationId).name==="海邊","2.0 打字去海邊直接前往");
ok(!s6.log.some(e=>e.text.includes("在場人物")||e.text.includes("👥 在場")),"取消出場人物列表");
ok(!indexSource.includes('id="scene-npcs"')&&indexSource.includes('id="scene-confirm"'),"介面無出場人物、含場景確認列");
// 無違禁詞：粗口原樣保留 + NPC 自然反應
s6.locationId="office"; s6.period=1;
g.processInput(s6,"幹你娘的，這什麼爛事，靠北喔","say");
ok(s6.log.some(e=>e.type==="player-say"&&e.text.includes("幹你娘的")&&e.text.includes("靠北")),"髒話台詞逐字保留不消音");
ok(s6.log.some(e=>e.type==="npc"&&/罵|靠|幹|火氣|難聽/.test(e.text)),"NPC 對粗口有自然情緒反應");
const prof=g.sendMessage(s6,"partner","他媽的今天超衰，幹");
ok(prof.text.includes("他媽的")&&s6.threads.partner.some(m=>m.from==="npc"),"訊息粗口原樣保留且對方回覆");
const longName="幹".repeat(25);
g.applyPersonaEdit(s6,{player:{background:"靠北".repeat(100)}});
ok(s6.player.background.length>120,"設定欄位不被短上限吃字");
// 能不能說話
ok(g.npcDef(s6,"partner").canSpeak===true,"預設角色能說話");
g.applyPersonaEdit(s6,{npcs:{partner:{canSpeak:false}}});
ok(g.npcDef(s6,"partner").canSpeak===false,"可自訂角色不能說話");
const threadBefore=s6.threads.partner.length;
g.sendMessage(s6,"partner","阿凱你還好嗎");
const lastNpc=[...s6.threads.partner].reverse().find(m=>m.from==="npc");
ok(lastNpc&&lastNpc.text.startsWith("（動作）")&&!lastNpc.text.includes("「"),"不能說話者訊息只傳動作描述不傳文字台詞");
ok(indexSource.includes('id="p-npc-can-speak"'),"人物編輯含能不能說話開關");
const mute=g.addCustomNpc(s6,{name:"小啞巴",role:"不會說話的孩子",relationship:"妹妹",canSpeak:false,location:s6.locationId});
ok(mute.npc.canSpeak===false,"新增人物可設定不能說話");
g.applyPersonaEdit(s6,{npcs:{partner:{canSpeak:true}}});
ok(g.npcDef(s6,"partner").canSpeak===true,"改回能說話立刻生效");
// 人物出現合理性
const s7=g.createGame({era:"business",name:"總裁",assets:"一棟別墅",money:5000000});
s7.locationId="villa"; s7.period=6; // 深夜別墅
ok(!g.presentNpcs(s7).some(x=>/秘書|助理/.test(x.role+x.relationship)),"深夜別墅不出現秘書");
const s8=g.createGame({era:"modern",name:"云卿",assets:"一棟別墅",money:500000});
s8.locationId="home";
ok(!g.presentNpcs(s8).some(x=>x.id==="landlord"),"別墅裡不出現房東");
s8.period=6; s8.locationId="office";
ok(g.presentNpcs(s8).length===0,"深夜辦公室沒人不憑空出現");
s8.period=1;
ok(g.presentNpcs(s8).length>0,"白天辦公室該在的人在");
const s9=g.createGame({era:"modern",name:"云卿",money:50000});
g.processInput(s9,"帶著小芸一起去海邊","act"); g.confirmSceneTravel(s9,true);
ok(g.presentNpcs(s9).some(x=>x.id==="crush"),"明確帶著的人才跟著出現");
ok(!g.presentNpcs(s9).some(x=>x.id==="rival"),"沒帶的人不憑空跟著到海邊");
// 登入前端靜態檢查：喚醒重試
ok(appSource.includes("伺服器喚醒中")&&appSource.includes("wakeServer")&&appSource.includes("AbortController"),"登入冷啟動喚醒提示+自動重試");
ok(indexSource.includes('id="account-msg"'),"帳號彈窗有狀態訊息區");


// 1.5.2：訊息 NPC 聰明回覆（截圖情境：陳總 214,060，用戶「你要先回答我」不能跳針重複）
const s10=g.createGame({era:"modern",name:"云卿",money:500000,org:"星月集團"});
const invDoc=s10.documents.find(d=>d.npcId==="investor");
invDoc.amount=214060; invDoc.originalAmount=214060; invDoc.limit=Math.round(214060*1.35);
const npcLines=(st,id)=>st.threads[id].filter(m=>m.from==="npc").map(m=>m.text);
const lastLine=(st,id)=>npcLines(st,id).slice(-1)[0];
g.sendMessage(s10,"investor","你要先回答我");
ok(!lastLine(s10,"investor").includes("價錢的事")&&!lastLine(s10,"investor").includes("你出多少"),"「你要先回答我」不再重複逼問出價");
ok(/回答|條款|占股|到帳/.test(lastLine(s10,"investor")),"NPC 先回答條款問題");
g.sendMessage(s10,"investor","占股比例怎麼算？");
ok(/股|比例|經營/.test(lastLine(s10,"investor")),"問占股有針對性回答");
const amtBefore=invDoc.amount;
g.sendMessage(s10,"investor","太少了，再加一點");
ok(invDoc.amount>amtBefore,"嫌太少→NPC 讓步加價");
g.sendMessage(s10,"investor","我出25萬");
ok(/250,000|25萬/.test(lastLine(s10,"investor"))&&invDoc.amount<=250000,"出價被接招還價、不超過玩家出價");
g.sendMessage(s10,"investor","哈哈你也太精了");
ok(/笑|哈哈/.test(lastLine(s10,"investor")),"談判中開玩笑有反應不跳針");
g.sendMessage(s10,"investor","不行，我不要");
ok(!lastLine(s10,"investor").includes("你出多少"),"拒絕後換策略不重複逼問");
g.sendMessage(s10,"investor","我再想想");
ok(/想|明天|等你|猶豫/.test(lastLine(s10,"investor")),"再想想給總結與期限");
const invLines=npcLines(s10,"investor");
ok(invLines.every((x,i)=>i===0||x!==invLines[i-1]),"陳總連續回覆絕不重複同一句");
// 談判中傳訊息給別人，不被談判綁架
g.sendMessage(s10,"partner","兄弟，今天好累");
ok(/累|扛|頂著|喘/.test(lastLine(s10,"partner")),"阿凱兄弟口吻回應疲累");
g.sendMessage(s10,"partner","哈哈笑死");
ok(/哈|逗|笑/.test(lastLine(s10,"partner")),"阿凱接笑話");
g.sendMessage(s10,"crush","週末見面吃飯好嗎");
ok(/見|咖啡館|等你/.test(lastLine(s10,"crush")),"小芸溫柔答應見面");
g.sendMessage(s10,"rival","趙經理，你在幹嘛");
ok(!/罵|難聽/.test(lastLine(s10,"rival")),"「幹嘛」不誤判粗口");
// 說話模式同樣聰明
const s11=g.createGame({era:"modern",name:"云卿",money:500000});
const d11=s11.documents.find(d=>d.npcId==="investor"); d11.amount=214060; d11.limit=Math.round(214060*1.35);
s11.locationId="office"; s11.period=1;
g.processInput(s11,"你要先回答我","say");
const sayNpc=[...s11.log].reverse().find(e=>e.type==="npc");
ok(sayNpc&&!sayNpc.text.includes("你出多少")&&/回答|條款|問我答|答案/.test(sayNpc.text),"說話模式「先回答我」也先回答不跳針");
// 連續三輪閒聊不重複
const s12=g.createGame({era:"modern",name:"云卿",money:50000});
["今天天氣不錯","我剛去跑步","晚上想看電影"].forEach(t=>g.sendMessage(s12,"partner",t));
const pLines=npcLines(s12,"partner");
ok(pLines.length>=3&&new Set(pLines.slice(-3)).size===3,"連續三輪閒聊回覆不重複");
ok(g.intentOf("你要先回答我")==="demandAnswer"&&g.voiceOf(g.npcDef(s12,"investor"))==="shrewd"&&g.voiceOf(g.npcDef(s12,"partner"))==="bro","意圖與性格口吻辨識正確");

console.log(`\nALL ${n} TESTS PASS`);

// 2.0 模擬人生
let life=g.createGame({era:"modern",name:"云卿",money:50000,background:"上班族",housing:"villa",assets:"一棟別墅"});
ok(life.life&&life.life.needs.hunger>0&&life.life.job.title==="上班族","2.0 開局有需求條與職業");
const h0=life.life.needs.hunger; g.doLifeAction(life,"eat_home"); ok(life.life.needs.hunger>h0,"吃飯補飽食");
const money0=life.player.money; g.doLifeAction(life,"work"); ok(life.player.money>money0&&life.life.job.xp>0,"上班發薪+職業經驗");
g.travelLife(life,"mall"); ok(life.locationId==="mall","點地點移動");
const trust0=life.npcs.crush.trust; g.processInput(life,"約小芸看電影","act"); ok(life.npcs.crush.trust>trust0,"打字約小芸看電影→好感上升");
g.processInput(life,"在家躺著滑手機","act"); ok(g.sceneKind(life)==="home"&&life.life.needs.fun>40,"打字在家滑手機→回家+娛樂");
const moneyBeforeShop=life.player.money; g.processInput(life,"去商場逛街買東西","act"); ok(life.locationId==="mall"&&life.player.money<moneyBeforeShop,"打字去商場逛街→移動+花錢");
g.processInput(life,"傳訊息給阿凱說：晚上吃飯嗎","act"); ok(life.threads.partner.some(m=>m.from==="player"&&m.text.includes("晚上吃飯嗎")),"打字傳訊息給人物");
const furn=g.buyFurniture(life,"sofa"); ok(furn.ok&&life.life.furniture.includes("sofa"),"買家具放家裡");
life.life.pendingEvent=JSON.parse(JSON.stringify({text:"測試事件",choices:[{label:"好",needs:{fun:10},reply:"很好"}]}));
ok(g.chooseLifeEvent(life,0)==="很好"&&!life.life.pendingEvent,"隨機事件選擇生效");
const oldSave=JSON.parse(JSON.stringify(life)); delete oldSave.life; oldSave.version=6;
const migrated=g.migrateState(oldSave); ok(migrated.life&&migrated.version===7,"舊存檔遷移補上生活引擎");
let boss=g.createGame({era:"business",name:"云卿",money:800,background:"集團董事長",housing:"villa"});
ok(boss.life.job.salary>=30000&&boss.life.homeBonus===20,"董事長高薪、別墅高舒適");
console.log("2.0 life tests ok, total assertions so far:",n);

// ── 2.0.1：人設聰明化 + 取消 LV ──
{
  // 董事長 + 員工下屬：恭敬稱呼
  let sb=g.createGame({era:"modern",name:"蘇云卿",background:"云卿集團董事長",org:"云卿集團",money:1000000});
  const emp=g.addCustomNpc(sb,{name:"小陳",role:"你的員工",relationship:"下屬",personality:"認真負責"});
  ok(g.personaProfile(sb,emp.npc).subordinate&&g.personaProfile(sb,emp.npc).address==="董事長","董事長人設→員工判定為下屬、稱呼董事長");
  g.sendMessage(sb,emp.npc.id,"最近工作怎麼樣？");
  const empReply=sb.threads[emp.npc.id].filter(m=>m.from==="npc").pop();
  ok(empReply&&empReply.text.includes("董事長"),"員工回覆恭敬稱董事長："+(empReply&&empReply.text));
  // 冷淡性格：短句不熱情
  const coldNpc=g.addCustomNpc(sb,{name:"阿冷",role:"朋友",relationship:"朋友",personality:"高冷冷淡，寡言"});
  ok(g.personaProfile(sb,coldNpc.npc).cold,"冷淡人設判定");
  const coldLine=g.personaWrap(sb,coldNpc.npc,"哈哈好呀！我們一起去玩吧，今天天氣真好呢，我超開心的！");
  ok(coldLine.length<20&&!coldLine.includes("哈哈"),"冷淡回覆變短句不熱情："+coldLine);
  // 青梅竹馬：親暱記往事
  const child=g.addCustomNpc(sb,{name:"小梅",role:"青梅竹馬",relationship:"青梅竹馬",personality:"溫柔體貼，喜歡珍珠奶茶，討厭打雷"});
  ok(g.personaProfile(sb,child.npc).childhood&&g.personaProfile(sb,child.npc).like.includes("珍珠奶茶"),"青梅竹馬+喜好解析");
  g.sendMessage(sb,child.npc.id,"我買了珍珠奶茶給你");
  const childReply=sb.threads[child.npc.id].filter(m=>m.from==="npc").pop();
  ok(childReply&&childReply.text.includes("珍珠奶茶"),"聊到人設喜好有反應："+(childReply&&childReply.text));
  // 傲嬌
  const tsun=g.addCustomNpc(sb,{name:"小嬌",role:"同學",relationship:"同學",personality:"傲嬌嘴硬"});
  ok(g.personaWrap(sb,tsun.npc,"我幫你查好了。").includes("別誤會"),"傲嬌口吻");
  // 取消 LV：稱號取代
  ok(g.skillTitle(1)==="生疏"&&g.skillTitle(9)==="大師"&&g.jobTitle(1)==="新手"&&g.jobTitle(5)==="高層","技能/職級用稱號不用 LV");
  const src=require("fs").readFileSync(__dirname+"/../app.js","utf8");
  ok(!/Lv\.\$\{|Lv\."\+/.test(src),"畫面與訊息不再顯示 Lv.");
  const css=require("fs").readFileSync(__dirname+"/../style.css","utf8");
  ok(css.includes(".story-log{height:auto!important;max-height:none!important"),"修穿模：日誌流式排版不溢出重疊");
  ok(css.includes(".quick-chips{display:none!important}"),"舊快捷鈕列不再疊在生活頁");
}
console.log("2.0.1 人設/LV/穿模測試通過");

// ── 2.0.1 玩家人設 ──
{
  let night=g.createGame({era:"modern",name:"云卿",background:"夜班工作者，上大夜班",personality:"內向，喜歡獨處",money:20000});
  ok(g.playerProfile(night).nightShift&&g.playerProfile(night).introvert,"玩家人設解析：夜班+內向");
  ok(night.life.hour===16,"夜班人下午4點起床開局");
  ok(night.life.job.title.includes("夜班"),"夜班職業");
  ok(g.lifeActionsFor(night).some(a=>a.id==="nightwork")||g.lifeActionsFor(night).some(a=>a.id==="alone"),"夜班/內向專屬行動出現");
  const before=night.life.needs.energy;
  const r=g.doLifeAction(night,"alone"); ok(r.ok&&r.text.includes("獨處"),"內向獨處充電有效果");
  let stu=g.createGame({era:"modern",name:"小明",background:"大學生",money:5000});
  ok(g.playerProfile(stu).student&&stu.life.job.title.includes("學生"),"學生身份");
  let boss2=g.createGame({era:"modern",name:"云卿",background:"集團董事長",org:"云卿集團",money:9000000});
  ok(g.playerProfile(boss2).chairman&&g.playerProfile(boss2).wealthy,"董事長+有錢人設");
  ok(g.lifeActionsFor(boss2).some(a=>a.id==="meeting"),"董事長能開會決策");
  console.log("2.0.1 玩家人設測試通過");
}
