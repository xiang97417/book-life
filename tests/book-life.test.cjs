// 穿書人生 1.2.0 迴歸測試：訊息回覆/簽名/道具/設定錄入/切換書籍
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
ok(sRent.facts.housing==="rental"&&!sRent.facts.noLandlord,"明確選出租屋時保留房東");
// 改人設即時生效
g.applyPersonaEdit(sRent,{player:{housing:"villa",assets:"海邊別墅"}});
ok(sRent.facts.housing==="villa"&&g.locationDef(sRent,"home").name.includes("別墅"),"改人設住所立刻變別墅");
ok(g.npcDef(sRent,"landlord").location!=="home","改人設後房東離開你家");
// 否定句
let sNo=g.createGame({era:"modern",name:"小貧",background:"沒有別墅的普通人",assets:"",money:1000});
ok(sNo.facts.housing!=="villa","「沒有別墅」不誤判");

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
g.signDocument(s,doc,"data:image/png;base64,iVBORw0KGgo=");
ok(doc.status==="signed"&&doc.signature.startsWith("data:image/")&&doc.signer==="云卿"&&doc.signedDay>=1,"簽名印在合約上（含簽署人/日期）");
ok(s.player.money!==moneyBefore,"簽約金額生效");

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
ok(g.loadGame().version===4&&g.loadGame().threads,"遷移後 v4 含訊息串");

console.log(`\nALL ${n} TESTS PASS`);
