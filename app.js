/* IELTS AI Coach v3 PRO — Author: Vaibhav
   8 modules: Writing T1/T2, Reading, Listening (TTS), Speaking (STT), Vocab/Grammar,
   Cue Cards/Mock, Draft Compare, Error Notebook + XP/Progress system (localStorage). */
const $=id=>document.getElementById(id);
const tokenize=t=>(t.toLowerCase().match(/[a-z']+/g)||[]);
const sentences=t=>t.trim().split(/(?<=[.!?])\s+/).filter(Boolean);
const diversity=w=>w.length?new Set(w).size/w.length:0;
const clampBand=x=>Math.max(4,Math.min(9,Math.round(x*2)/2));
const ACADEMIC=new Set(("analyse analysis approach assessment assume benefit concept consistent context create data definition economic environment established estimate evidence factors financial function identified income indicate individual interpretation involved issues legal major method occur percent period policy principle procedure process required research response role section sector significant similar source specific structure theory consequently furthermore moreover nevertheless therefore however significantly substantially particularly essentially ultimately development education government technology society increase decrease improve reduce support provide").split(" "));
const LINKING=["firstly","secondly","finally","in conclusion","to conclude","furthermore","moreover","in addition","on the other hand","however","nevertheless","consequently","therefore","as a result","for example","for instance","in contrast","similarly","in my opinion","overall"];
const FILLERS=["um","uh","like","you know","actually","basically","literally"];
const UPGRADES={good:["beneficial","effective","valuable"],bad:["harmful","detrimental"],big:["significant","substantial","considerable"],small:["minor","limited","modest"],important:["crucial","essential","significant"],many:["numerous","a wide range of"],very:["highly","extremely","particularly"],get:["obtain","receive","achieve"],show:["demonstrate","illustrate","indicate"],think:["believe","argue","consider"],people:["individuals","citizens","members of society"]};
const SAMPLE=`Some people believe that university education should be free for all students. In my opinion, while free education would increase access, it would also place a significant financial burden on governments. Therefore, I believe students should contribute to the cost of their education.\n\nFirstly, free university education would require a substantial increase in public spending. Governments already face considerable pressure to fund healthcare, infrastructure and social services. Furthermore, taxes would inevitably increase, which would affect the whole society.\n\nOn the other hand, education provides clear benefits to individuals. Graduates typically earn higher incomes and have better career opportunities. Consequently, it is reasonable for students to invest in their own future. Moreover, when students pay, they often take their studies more seriously.\n\nIn conclusion, although free education sounds attractive, it is not practical for most countries. A more effective approach would be to provide scholarships for disadvantaged students, while others contribute to the cost of their degree.`;

// XP system
function getXP(){return parseInt(localStorage.getItem("ieltsXP")||"0");}
function addXP(n,why){const x=getXP()+n;localStorage.setItem("ieltsXP",String(x));updateStats();if(why)console.log("+"+n+" XP: "+why);}
function level(xp){return Math.floor(xp/100)+1;}

// Tabs
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".tab").forEach(x=>x.classList.remove("active"));document.querySelectorAll(".panel").forEach(x=>x.classList.remove("active"));b.classList.add("active");$("panel-"+b.dataset.tab).classList.add("active");drawChart();}));

// Countdown to exam 20 Nov 2026
(function(){const exam=new Date("2026-11-20T00:00:00");const days=Math.ceil((exam-new Date())/864e5);$("countdown").textContent=days>0?`📅 IELTS: ${days} days left (20 Nov)`:"📅 IELTS exam day / done";})();

// Timer
let timerSec=2400,timerInt=null;function renderTimer(){const m=String(Math.floor(timerSec/60)).padStart(2,"0"),s=String(timerSec%60).padStart(2,"0");$("timer-display").textContent=`${m}:${s}`;}
$("timer-start").onclick=()=>{if(timerInt)return;timerInt=setInterval(()=>{if(timerSec>0){timerSec--;renderTimer();}else clearInterval(timerInt);},1000);};
$("timer-reset").onclick=()=>{clearInterval(timerInt);timerInt=null;timerSec=2400;renderTimer();};renderTimer();

function countWords(el,out){const f=()=>{$(out).textContent=tokenize(el.value).length+" words";};el.addEventListener("input",f);f();}

// Writing analysis (shared with Compare)
function analyseWriting(text){
  const words=tokenize(text),sents=sentences(text),paras=text.split(/\n\s*\n/).filter(p=>p.trim().length);
  const div=diversity(words),acad=words.filter(w=>ACADEMIC.has(w)).length,acadR=words.length?acad/words.length:0;
  const linking=LINKING.filter(l=>text.toLowerCase().includes(l)),avgLen=sents.length?words.length/sents.length:0,longS=sents.filter(s=>tokenize(s).length>35).length;
  const freq={};words.forEach(w=>freq[w]=(freq[w]||0)+1);const repeated=Object.entries(freq).filter(([w,c])=>c>=8&&w.length>3).map(([w])=>w);
  let tr=words.length<250?5:words.length<=330?7:6.5,cc=5.5+(paras.length>=4?1:0)+(linking.length>=5?0.5:0),lr=5+div*5+acadR*10-(repeated.length?0.5:0),gra=6.5-(longS?0.5:0);
  const scores={"Task Response":clampBand(tr),"Coherence & Cohesion":clampBand(cc),"Lexical Resource":clampBand(lr),"Grammar Range & Accuracy":clampBand(gra)};
  const overall=clampBand(Object.values(scores).reduce((a,b)=>a+b,0)/4);
  const feedback=[words.length<250?`Only ${words.length} words — needs 250+.`:`Word count ${words.length} is safe.`,paras.length>=4?`${paras.length} paragraphs — good structure.`:`Only ${paras.length} paragraph block(s) — aim for 4, separated by a blank line.`,`Linking words (${linking.length}): ${linking.slice(0,6).join(", ")||"none"}`,`Diversity ${div.toFixed(2)} · Academic words ${acad} (${(acadR*100).toFixed(1)}%)`];
  if(repeated.length)feedback.push(`Overused: ${repeated.join(", ")}`);
  if(longS)feedback.push(`${longS} sentence(s) over 35 words — split them.`);
  const upgrades=[];Object.entries(UPGRADES).forEach(([b,alts])=>{if(words.includes(b))upgrades.push(`<div class="upgrade"><b>${b}</b> → ${alts.join(", ")}</div>`);});
  return{scores,overall,feedback,upgrades,words:words.length,div};
}
function analyseTask1(text,figures){
  const base=analyseWriting(text),has=/overall|in general/.test(text.toLowerCase());
  const feedback=[has?"Overview found — good.":"⚠️ No overview ('Overall,…') — add one after the intro.",...base.feedback,`Data points mentioned: ${(text.match(/\d/g)||[]).length>0?(text.match(/\d+(\.\d+)?/g)||[]).length:0}. Compare each to your list-first notes, in order.`,figures.trim()?`List-first active: "${figures.trim().slice(0,70)}…"`:"You skipped list-first — that's the anti-swap check."];
  const scores={"Task Achievement":clampBand(has?6.5:5.5),"Coherence & Cohesion":base.scores["Coherence & Cohesion"],"Lexical Resource":base.scores["Lexical Resource"],"Grammar Range & Accuracy":base.scores["Grammar Range & Accuracy"]};
  return{scores,overall:clampBand(Object.values(scores).reduce((a,b)=>a+b,0)/4),feedback,upgrades:base.upgrades,words:base.words,div:base.div};
}
function renderResult(el,title,r,xp){
  el.innerHTML=`<h2>${title}</h2><div class="band-hero"><span class="muted">Estimated Overall Band</span><strong>${r.overall.toFixed(1)}</strong></div><div class="band-bar"><div class="band-fill" style="width:${r.overall/9*100}%"></div></div>`+Object.entries(r.scores).map(([k,v])=>`<div class="score-row"><span>${k}</span><b>${v.toFixed(1)}</b></div>`).join("")+`<h3>Feedback</h3><ul class="feedback">${r.feedback.map(f=>`<li>${f}</li>`).join("")}</ul>`+(r.upgrades.length?`<h3>Vocabulary Upgrades</h3>${r.upgrades.join("")}`:"")+`<h3>Paraphrase Practice</h3><p class="muted">Rewrite this topic sentence in your own words, then compare: use synonyms + change the structure (active→passive).</p>`;
  saveAttempt(title,r.overall);addXP(xp||10,title);
}
function analyseSpeaking(text){
  const words=tokenize(text),div=diversity(words),lower=" "+text.toLowerCase()+" ";let tot=0;const det=[];
  FILLERS.forEach(f=>{const c=lower.split(" "+f+" ").length-1;if(c){tot+=c;det.push(`${f} ×${c}`);}});
  const per100=words.length?tot/words.length*100:0,flu=clampBand(per100>6?6:per100>3?6.5:7),lex=clampBand(5+div*5);
  return{scores:{"Fluency & Coherence (proxy)":flu,"Lexical Resource":lex},overall:clampBand((flu+lex)/2),feedback:[`Filler rate ${per100.toFixed(1)}/100 words ${det.length?"("+det.join(", ")+")":""}. Pause instead of 'um/like'.`,`Lexical diversity ${div.toFixed(2)}`,`${words.length} words — Part 2 target is 220–280 words in 2 mins.`],upgrades:[],words:words.length,div};
}

// Progress
function saveAttempt(type,band){const h=JSON.parse(localStorage.getItem("ieltsCoachHistory")||"[]");h.push({type,band,date:new Date().toLocaleDateString("en-GB"),time:new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})});localStorage.setItem("ieltsCoachHistory",JSON.stringify(h));updateStats();drawChart();}
function updateStats(){const h=JSON.parse(localStorage.getItem("ieltsCoachHistory")||"[]"),xp=getXP();$("stat-attempts").textContent=h.length;$("stat-xp").textContent=xp;$("stat-streak").textContent=h.length+parseInt(localStorage.getItem("ieltsActs")||"0");$("xp-pill").textContent=`⭐ ${xp} XP · Level ${level(xp)}`;$("xp-fill").style.width=(xp%100)+"%";$("xp-next").textContent=`Level ${level(xp)} — ${100-(xp%100)} XP to Level ${level(xp)+1}. Analyse (+10) · Quiz/Reading/Listening (+15) · Mock complete (+30)`;
  if(h.length){const b=h.map(x=>x.band);$("stat-best").textContent=Math.max(...b).toFixed(1);$("stat-avg").textContent=(b.reduce((a,c)=>a+c,0)/b.length).toFixed(1);}
  const list=$("progress-list");if(list)list.innerHTML=h.slice().reverse().slice(0,12).map(x=>`<div class="history-item"><span>${x.date} ${x.time} — ${x.type}</span><b>Band ${x.band.toFixed(1)}</b></div>`).join("");}
function drawChart(){const c=$("progress-chart");if(!c)return;const ctx=c.getContext("2d"),h=JSON.parse(localStorage.getItem("ieltsCoachHistory")||"[]");ctx.clearRect(0,0,c.width,c.height);ctx.strokeStyle="#343a7a";ctx.beginPath();ctx.moveTo(40,20);ctx.lineTo(40,220);ctx.lineTo(780,220);ctx.stroke();if(h.length<2){ctx.fillStyle="#9aa0cf";ctx.font="14px system-ui";ctx.fillText("Analyse at least 2 attempts to see your progress line.",60,120);return;}const pts=h.slice(-12);ctx.strokeStyle="#2ecc71";ctx.lineWidth=3;ctx.beginPath();pts.forEach((p,i)=>{const x=50+i*(720/Math.max(11,pts.length-1)),y=220-((p.band-4)/5)*190;i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();}
$("clear-progress").onclick=()=>{localStorage.removeItem("ieltsCoachHistory");updateStats();drawChart();};
$("export-csv").onclick=()=>{const h=JSON.parse(localStorage.getItem("ieltsCoachHistory")||"[]");const csv="date,time,type,band\n"+h.map(x=>`${x.date},${x.time},${x.type},${x.band}`).join("\n");download("ielts-progress.csv",csv);};

// Speaking STT
let recog=null,recording=false;
$("record-btn").onclick=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){alert("Live recording needs Chrome — or paste a transcript.");return;}if(recording){recog.stop();return;}recog=new SR();recog.lang="en-GB";recog.continuous=true;recog.interimResults=true;recog.onresult=e=>{let t="";for(const r of e.results)t+=r[0].transcript+" ";$("speaking-input").value=t;$("speaking-count").textContent=tokenize(t).length+" words";};recog.onend=()=>{recording=false;$("record-btn").textContent="● Start Recording";$("record-status").textContent="Stopped";};recog.start();recording=true;$("record-btn").textContent="■ Stop";$("record-status").textContent="Listening…";};

function download(name,text){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type:"text/plain"}));a.download=name;a.click();}
countWords($("writing-input"),"writing-count");countWords($("task1-input"),"task1-count");countWords($("speaking-input"),"speaking-count");
$("writing-sample").onclick=()=>{$("writing-input").value=SAMPLE;$("writing-count").textContent=tokenize(SAMPLE).length+" words";};
$("writing-analyse").onclick=()=>renderResult($("writing-result"),"Writing Task 2",analyseWriting($("writing-input").value),10);
$("task1-analyse").onclick=()=>renderResult($("writing-result"),"Writing Task 1",analyseTask1($("task1-input").value,$("task1-figures").value),10);
$("speaking-analyse").onclick=()=>{const r=analyseSpeaking($("speaking-input").value);$("speaking-result").innerHTML=`<h2>Speaking</h2><div class="band-hero"><strong>${r.overall.toFixed(1)}</strong></div>`+Object.entries(r.scores).map(([k,v])=>`<div class="score-row"><span>${k}</span><b>${v.toFixed(1)}</b></div>`).join("")+`<ul class="feedback">${r.feedback.map(f=>`<li>${f}</li>`).join("")}</ul>`;saveAttempt("Speaking",r.overall);addXP(10,"Speaking");};
updateStats();drawChart();

// ===== Prompts library =====
const PROMPTS_T2=["Some people think university education should be free. Discuss both views and give your opinion.","Technology has made people less social. To what extent do you agree or disagree?","Governments should spend more on public transport than roads. Discuss both views and give your opinion.","Children should learn to compete, not cooperate. To what extent do you agree?","Artificial intelligence will replace many jobs. Is this a positive or negative development?","People should work fewer hours for better health. Discuss both views and give your opinion.","Museums should be free for everyone. To what extent do you agree?","Remote work is better for employees and companies. Discuss both views and give your opinion.","Fast food is responsible for rising obesity. To what extent do you agree?","Space exploration is a waste of money. Discuss both views and give your opinion.","Students should take a gap year before university. To what extent do you agree?","Social media has more harm than good for teenagers. Discuss both views and give your opinion."];
const PROMPTS_T1=["The bar chart shows people (in thousands) using five transport modes in 2015 and 2025.","The table shows household computer ownership in four countries in 2000 and 2020.","The line graph shows average monthly temperatures in three cities over a year.","The pie charts show how a university spent its budget in 2010 and 2020."];
$("prompt-btn").onclick=()=>{$("prompt-text").textContent="Task 2: "+PROMPTS_T2[Math.floor(Math.random()*PROMPTS_T2.length)];};
$("prompt-t1-btn").onclick=()=>{$("prompt-text").textContent="Task 1: "+PROMPTS_T1[Math.floor(Math.random()*PROMPTS_T1.length)];};

// ===== Reading =====
const READING_SETS=[
 {passage:`<p><b>The Return of Night Trains</b></p><p>Night trains are becoming popular again in Europe. For decades, airlines offered faster and cheaper travel, and many sleeper routes were closed. Recently, however, travellers have become more concerned about carbon emissions. A night train produces far less CO2 than a short flight, and passengers can sleep while they travel, arriving in a city centre rather than a distant airport.</p><p>Operators say bookings from young travellers have risen sharply. Some companies have introduced private cabins with showers, aimed at business travellers. Critics argue that night trains are still slower and sometimes more expensive than budget flights, and that governments must invest in tracks before services can expand further.</p>`,
  qs:[{q:"1. Night trains closed in the past partly because flights were cheaper.",type:"tfng",options:["True","False","Not Given"],a:"True"},{q:"2. Night trains produce more CO2 than short flights.",type:"tfng",options:["True","False","Not Given"],a:"False"},{q:"3. All night trains now have private showers.",type:"tfng",options:["True","False","Not Given"],a:"False"},{q:"4. Why are night trains popular again?",type:"mc",options:["They are always cheapest","Travellers worry about emissions and like arriving centrally","They are faster than planes"],a:"Travellers worry about emissions and like arriving centrally"},{q:"5. What do critics say is needed before expansion?",type:"mc",options:["More airports","Investment in tracks","Private cabins"],a:"Investment in tracks"}]},
 {passage:`<p><b>Food Waste Initiatives</b></p><p>Around one third of all food produced is wasted. Supermarkets in several countries now sell imperfect fruit and vegetables at lower prices, which has reduced waste and helped customers save money. Restaurants are also using apps that let people buy leftover meals cheaply at closing time.</p><p>However, experts say household waste is the biggest problem. Families often buy more than they need and forget food in the fridge. Campaigns suggest planning meals and freezing leftovers, but changing habits takes time.</p>`,
  qs:[{q:"1. Imperfect vegetables are sold at lower prices in some supermarkets.",type:"tfng",options:["True","False","Not Given"],a:"True"},{q:"2. Restaurants throw away all leftover meals.",type:"tfng",options:["True","False","Not Given"],a:"False"},{q:"3. Household waste is the biggest source, according to experts.",type:"tfng",options:["True","False","Not Given"],a:"True"},{q:"4. What do apps help restaurants do?",type:"mc",options:["Cook faster","Sell leftover meals cheaply","Hire staff"],a:"Sell leftover meals cheaply"},{q:"5. What is suggested for families?",type:"mc",options:["Buy more food","Plan meals and freeze leftovers","Stop using fridges"],a:"Plan meals and freeze leftovers"}]}
];
let readingIdx=0;
function loadReading(){const s=READING_SETS[readingIdx];$("reading-passage").innerHTML=s.passage;$("reading-questions").innerHTML=s.qs.map((x,i)=>`<div class="qbox"><b>${x.q}</b>${x.options.map(o=>`<label><input type="radio" name="rq${i}" value="${o}"> ${o}</label>`).join("")}</div>`).join("");$("reading-result").innerHTML="";}
loadReading();
$("reading-next").onclick=()=>{readingIdx=(readingIdx+1)%READING_SETS.length;loadReading();};
$("reading-submit").onclick=()=>{const s=READING_SETS[readingIdx];let score=0;s.qs.forEach((x,i)=>{const sel=document.querySelector(`input[name="rq${i}"]:checked`);if(sel&&sel.value===x.a)score++;});$("reading-result").innerHTML=`<p class="${score>=4?"correct":"wrong"}"><b>Score: ${score} / ${s.qs.length}</b> — ${score>=4?"Strong. Note why the False ones are false (the passage says the opposite).":"Re-read: False = passage contradicts it, Not Given = passage doesn't say it."}</p>`;if(score>=3)addXP(15,"Reading");bumpActs();};

// ===== Listening (TTS) =====
const LISTEN_TEXT="Welcome to the city library tour. The library opens at nine in the morning and closes at eight in the evening, Monday to Saturday. On Sundays, it is open from ten to four. Students can borrow up to twelve books for three weeks. The computer room is on the second floor, next to the study area. Please remember, food and drinks are not allowed near the computers.";
const LISTEN_QS=[{q:"1. The library closes at ___ on weekdays.",options:["6 pm","8 pm","9 pm"],a:"8 pm"},{q:"2. On Sundays it opens at…",options:["9 am","10 am","12 pm"],a:"10 am"},{q:"3. Students can borrow up to…",options:["8 books","10 books","12 books"],a:"12 books"},{q:"4. The computer room is on the…",options:["first floor","second floor","third floor"],a:"second floor"},{q:"5. Food and drinks near computers are…",options:["allowed","free","not allowed"],a:"not allowed"}];
let plays=0;
$("listen-transcript").textContent=LISTEN_TEXT;
$("listening-questions").innerHTML=LISTEN_QS.map((x,i)=>`<div class="qbox"><b>${x.q}</b>${x.options.map(o=>`<label><input type="radio" name="lq${i}" value="${o}"> ${o}</label>`).join("")}</div>`).join("");
function playListen(){if(plays>=2){alert("2 listens used — that's the exam rule in this drill. Answer now, then reveal the transcript.");return;}plays++;$("listen-count").textContent=`Plays used: ${plays} / 2`;const u=new SpeechSynthesisUtterance(LISTEN_TEXT);u.lang="en-GB";u.rate=0.92;speechSynthesis.speak(u);}
$("listen-play").onclick=playListen;$("listen-replay").onclick=playListen;
$("listen-reveal").onclick=()=>{$("listen-transcript").style.display="block";};
$("listening-submit").onclick=()=>{let score=0;LISTEN_QS.forEach((x,i)=>{const sel=document.querySelector(`input[name="lq${i}"]:checked`);if(sel&&sel.value===x.a)score++;});$("listening-result").innerHTML=`<p class="${score>=4?"correct":"wrong"}"><b>Score: ${score} / ${LISTEN_QS.length}</b></p>`;if(score>=3)addXP(15,"Listening");bumpActs();};

// ===== Flashcards / Vocab quiz / Grammar =====
const FLASH=[["significant","important / large enough to notice"],["consequently","as a result"],["furthermore","in addition"],["approximately","about / roughly"],["considerable","large in amount"],["inevitably","certain to happen"],["substantial","large / important"],["contribute","give / help cause"],["approach","a way of doing something"],["assessment","judgement / evaluation"],["available","able to be used"],["benefit","advantage"],["consistent","always the same"],["context","situation / background"],["create","make something new"],["definition","exact meaning"],["distribution","way something is shared out"],["economic","about money / trade"],["environment","surroundings / nature"],["established","well known / set up"],["estimate","rough calculation"],["evidence","proof"],["factor","thing that influences"],["financial","about money"],["function","purpose / job"],["income","money earned"],["indicate","show / point to"],["individual","single person"],["interpretation","explanation of meaning"],["involved","taking part"]];
let flashIdx=0,flashFlip=false;
function showFlash(){$("flashcard").textContent=flashFlip?`${FLASH[flashIdx][0]} — ${FLASH[flashIdx][1]}`:FLASH[flashIdx][0];}
$("flash-next").onclick=()=>{flashIdx=(flashIdx+1)%FLASH.length;flashFlip=false;showFlash();$("flash-progress").textContent=`Card ${flashIdx+1} / ${FLASH.length}`;};
$("flash-flip").onclick=()=>{flashFlip=!flashFlip;showFlash();};
$("flashcard").onclick=()=>{flashFlip=!flashFlip;showFlash();};
$("flash-know").onclick=()=>{addXP(2,"Flashcard");flashIdx=(flashIdx+1)%FLASH.length;flashFlip=false;showFlash();};
showFlash();
const VOCAB_QS=[{q:"'Consequently' means…",options:["as a result","however","for example"],a:"as a result"},{q:"Choose the academic word: 'Money earned from a job is called ___'",options:["income","outcome","intake"],a:"income"},{q:"'Significant increase' is closest to…",options:["tiny increase","important increase","no increase"],a:"important increase"},{q:"'Provide evidence' means…",options:["hide proof","give proof","guess"],a:"give proof"},{q:"Best word: 'Exercise can ___ to better health.'",options:["contribute","prevent","avoid"],a:"contribute"}];
$("vocab-start").onclick=()=>{$("vocab-quiz").innerHTML=VOCAB_QS.map((x,i)=>`<div class="qbox"><b>${i+1}. ${x.q}</b>${x.options.map(o=>`<label><input type="radio" name="vq${i}" value="${o}"> ${o}</label>`).join("")}</div>`).join("")+`<button class="btn primary" onclick="markVocab()">Mark Quiz</button>`;};
window.markVocab=function(){let s=0;VOCAB_QS.forEach((x,i)=>{const sel=document.querySelector(`input[name="vq${i}"]:checked`);if(sel&&sel.value===x.a)s++;});$("vocab-result").innerHTML=`<p class="${s>=4?"correct":"wrong"}"><b>${s} / ${VOCAB_QS.length}</b></p>`;if(s>=3)addXP(15,"Vocab quiz");bumpActs();};
const GRAMMAR_QS=[{q:"Pick the correct sentence:",options:["People is happy.","People are happy.","People be happy."],a:"People are happy."},{q:"Pick the correct sentence:",options:["I am studying in the library yesterday.","I studied in the library yesterday.","I study in the library yesterday."],a:"I studied in the library yesterday."},{q:"Pick the correct article use:",options:["She is a engineer.","She is an engineer.","She is engineer."],a:"She is an engineer."},{q:"Pick the correct sentence:",options:["The number of students have increased.","The number of students has increased.","The number of students are increased."],a:"The number of students has increased."},{q:"Pick the correct preposition:",options:["Interested on music","Interested in music","Interested at music"],a:"Interested in music"}];
$("grammar-start").onclick=()=>{$("grammar-quiz").innerHTML=GRAMMAR_QS.map((x,i)=>`<div class="qbox"><b>${i+1}. ${x.q}</b>${x.options.map(o=>`<label><input type="radio" name="gq${i}" value="${o}"> ${o}</label>`).join("")}</div>`).join("")+`<button class="btn primary" onclick="markGrammar()">Mark Drill</button>`;};
window.markGrammar=function(){let s=0;GRAMMAR_QS.forEach((x,i)=>{const sel=document.querySelector(`input[name="gq${i}"]:checked`);if(sel&&sel.value===x.a)s++;});$("grammar-result").innerHTML=`<p class="${s>=4?"correct":"wrong"}"><b>${s} / ${GRAMMAR_QS.length}</b></p>`;if(s>=3)addXP(15,"Grammar");bumpActs();};
const IDIOMS=[["break the ice","start a conversation in a social situation"],["a piece of cake","something very easy"],["hit the books","start studying seriously"],["once in a blue moon","very rarely"],["under the weather","feeling ill"],["the ball is in your court","it is your turn to act"],["cost an arm and a leg","very expensive"],["spill the beans","reveal a secret"]];
$("idiom-list").innerHTML=IDIOMS.slice(0,3).map(x=>`<div class="upgrade"><b>${x[0]}</b> — ${x[1]}</div>`).join("");
$("idiom-btn").onclick=()=>{const x=IDIOMS[Math.floor(Math.random()*IDIOMS.length)];$("idiom-text").textContent=`${x[0]} — ${x[1]}`;};

// ===== Cue cards / Mock / Sentence upgrade =====
const CUES=[["Describe a skill you would like to learn.","Why do people learn new skills later in life? Should schools teach practical skills?"],["Describe a time you helped someone.","Why do people help strangers? Should volunteering be compulsory?"],["Describe a place you like to visit.","Why do people travel more now? How does tourism affect local areas?"],["Describe a person who taught you something.","What makes a good teacher? Can technology replace teachers?"],["Describe an app or website you use often.","How has technology changed study habits? Should phones be banned in class?"]];
$("cue-btn").onclick=()=>{const c=CUES[Math.floor(Math.random()*CUES.length)];$("cue-text").textContent=c[0]+" You should say: what it is, when/where, and why it matters to you.";$("part3-text").textContent="Part 3: "+c[1];};
let cueInt=null;function cueTimer(sec,label){clearInterval(cueInt);let s=sec;$("cue-timer").textContent=`${label}: ${s}s`;cueInt=setInterval(()=>{s--;$("cue-timer").textContent=`${label}: ${s}s`;if(s<=0){clearInterval(cueInt);$("cue-timer").textContent=`${label} finished.`;}},1000);}
$("cue-prep").onclick=()=>cueTimer(60,"Prep");$("cue-speak").onclick=()=>cueTimer(120,"Speaking");
const MOCK_ITEMS=["Listening (timed, 2 listens max)","Reading Set (timed)","Writing Task 1 (20 mins, list-first done)","Writing Task 2 (40 mins)","Speaking Part 1+2+3 recorded"];
$("mock-list").innerHTML=MOCK_ITEMS.map((x,i)=>`<label class="check-item"><input type="checkbox" class="mock-check"> ${x}</label>`).join("");
document.addEventListener("change",e=>{if(e.target.classList.contains("mock-check")){const done=document.querySelectorAll(".mock-check:checked").length;$("mock-result").innerHTML=`<p class="muted">${done} / ${MOCK_ITEMS.length} done</p>`;if(done===MOCK_ITEMS.length){$("mock-result").innerHTML=`<p class="correct"><b>Full mock complete! +30 XP</b></p>`;addXP(30,"Mock");bumpActs();}}});
$("upgrade-btn").onclick=()=>{let s=$("upgrade-input").value.trim();if(!s){return;}let out=s;Object.entries(UPGRADES).forEach(([b,alts])=>{out=out.replace(new RegExp("\\b"+b+"\\b","gi"),alts[0]);});out=out.replace(/\bvery\s+/gi,"");$("upgrade-result").innerHTML=`<div class="upgrade"><b>Upgraded:</b> ${out}</div><p class="muted">Also try: start with a linking word, add a reason clause (because / which…), or make it passive. This tool swaps weak words — the structure upgrade is your job.</p>`;addXP(5,"Upgrade");};

// ===== Draft Compare =====
$("compare-btn").onclick=()=>{const a=analyseWriting($("compare-a").value),b=analyseWriting($("compare-b").value);const d=(b.overall-a.overall).toFixed(1);$("compare-result").innerHTML=`<div class="score-row"><span>Draft 1</span><b>Band ${a.overall.toFixed(1)} · ${a.words} words · diversity ${a.div.toFixed(2)}</b></div><div class="score-row"><span>Draft 2</span><b>Band ${b.overall.toFixed(1)} · ${b.words} words · diversity ${b.div.toFixed(2)}</b></div><p class="${d>=0?"correct":"wrong"}"><b>${d>=0?"▲ Improved by "+d:"▼ Down by "+Math.abs(d)}</b> — ${d>0?"Your rewrite worked. Save both drafts as proof of process.":"Check Draft 2 feedback in the Writing tab — what got shorter or more repetitive?"}</p>`;addXP(10,"Compare");};

// ===== Notebook =====
$("notebook-input").value=localStorage.getItem("ieltsNotebook")||"";
$("notebook-save").onclick=()=>{localStorage.setItem("ieltsNotebook",$("notebook-input").value);$("notebook-status").textContent="Saved ✓";addXP(5,"Notebook");};
$("notebook-export").onclick=()=>download("my-error-notebook.txt",$("notebook-input").value);
function bumpActs(){localStorage.setItem("ieltsActs",String(parseInt(localStorage.getItem("ieltsActs")||"0")+1));updateStats();}

// ===== v4: Library (from his material) =====
if($("topic-buttons")){
  $("topic-buttons").innerHTML=TOPICS.map((t,i)=>`<button class="btn topic-btn" onclick="showTopic(${i})">${t.n}</button>`).join("");
  window.showTopic=function(i){const t=TOPICS[i];$("topic-detail").innerHTML=`<h3>${t.n}</h3><div class="grid"><div><h4 class="correct">Ideas For / Positive</h4><ul class="feedback">${t.f.map(x=>`<li>${x}</li>`).join("")}</ul></div><div><h4 class="wrong">Ideas Against / Problems</h4><ul class="feedback">${t.a.map(x=>`<li>${x}</li>`).join("")}</ul></div></div><h4>Topic Vocabulary</h4><p>${t.v.map(w=>`<span class="chip">${w}</span>`).join("")}</p><p class="muted">Plan: pick 2 ideas from one side (or one from each for Discussion), write one body paragraph per idea, use 3+ vocab chips.</p>`;addXP(3,"Topic bank");};
  showTopic(4);
  $("structure-list").innerHTML=STRUCTURES.map(x=>`<div class="upgrade"><b>${x[0]}</b><br>${x[1]}</div>`).join("");
  $("task1-list").innerHTML=TASK1_TYPES.map(x=>`<div class="upgrade"><b>${x[0]}</b><br>${x[1]}</div>`).join("");
  $("reading-topics").innerHTML=READING_TOPICS.map(x=>`<span class="chip">${x}</span>`).join("");
  $("listening-themes").innerHTML=LISTENING_THEMES.map(x=>`<span class="chip">${x}</span>`).join("")+`<p class="muted">Your 1200-words book is a Listening word bank organised by these everyday themes — drill them as spelling/flashcard sets for Listening, not Writing.</p>`;
}
// ===== v4: Synonym bank =====
if($("syn-next")){
  let si=0,sFlip=false;
  const showSyn=()=>{$("syn-card").textContent=sFlip?`${SYNONYMS[si][0]} → ${SYNONYMS[si][1]}`:SYNONYMS[si][0];$("syn-progress").textContent=`Word ${si+1} / ${SYNONYMS.length} — use these instead of repeating basic words in essays`;};
  $("syn-next").onclick=()=>{si=(si+1)%SYNONYMS.length;sFlip=false;showSyn();};
  $("syn-flip").onclick=()=>{sFlip=!sFlip;showSyn();};
  $("syn-card").onclick=()=>{sFlip=!sFlip;showSyn();};
  $("syn-quiz-btn").onclick=()=>{const picks=[...SYNONYMS].sort(()=>Math.random()-0.5).slice(0,5);$("syn-quiz").innerHTML=picks.map((x,i)=>{const opts=[x[1],...[...SYNONYMS].sort(()=>Math.random()-0.5).slice(0,2).map(y=>y[1])].sort(()=>Math.random()-0.5);return `<div class="qbox"><b>${i+1}. Best synonym for "${x[0]}"?</b>${opts.map(o=>`<label><input type="radio" name="sq${i}" value="${o}"> ${o}</label>`).join("")}</div>`;}).join("")+`<button class="btn primary" onclick="markSyn()">Mark Synonym Quiz</button><div id="syn-result"></div>`;window._synAnswers=picks.map(x=>x[1]);};
  window.markSyn=function(){let sc=0;window._synAnswers.forEach((a,i)=>{const sel=document.querySelector(`input[name="sq${i}"]:checked`);if(sel&&sel.value===a)sc++;});$("syn-result").innerHTML=`<p class="${sc>=4?"correct":"wrong"}"><b>${sc} / 5</b></p>`;if(sc>=3)addXP(10,"Synonym quiz");};
  showSyn();
}
// ===== v4: Liz Videos =====
if($("video-list")){
  const cats=["All","Writing Task 2","Writing Task 1","Speaking","General"];
  let curCat="All";
  function renderVideos(){
    $("video-filters").innerHTML=cats.map(c=>`<button class="btn ${c===curCat?"primary":"ghost"}" onclick="setCat('${c}')">${c}</button>`).join("");
    const list=LIZ_VIDEOS.map((v,i)=>({v,i})).filter(x=>curCat==="All"||x.v[0]===curCat);
    $("video-list").innerHTML=list.map(x=>`<div class="video-card" onclick="playVideo(${x.i})"><div class="video-thumb">▶️</div><span>${x.v[0]}</span><b>${x.v[1]}</b><span>${x.v[3]}</span></div>`).join("");
  }
  window.setCat=function(c){curCat=c;renderVideos();};
  window.playVideo=function(i){const v=LIZ_VIDEOS[i];$("video-now").innerHTML=`<h3>${v[1]} — IELTS Liz (${v[0]})</h3><iframe src="https://www.youtube.com/embed/${v[2]}" title="${v[1]}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe><p class="muted">${v[3]} After watching: do the matching practice tab, then log one thing you learned in your Error Notebook (+XP there).</p>`;addXP(5,"Liz video");window.scrollTo({top:$("video-now").offsetTop-80,behavior:"smooth"});};
  renderVideos();
}

// ===== v5: Dashboard — learning path, today's plan, side stats =====
(function(){
  const cd=$("countdown"); if(cd && $("countdown-side")) $("countdown-side").textContent=cd.textContent;
  const _us=updateStats; // keep side XP in sync by patching the pill text after each update
  setInterval(()=>{const p=$("xp-pill"),s=$("xp-pill-side"); if(p&&s) s.textContent=p.textContent; const c=$("countdown"),cs=$("countdown-side"); if(c&&cs) cs.textContent=c.textContent;},1500);
  const PATH=[
    ["Learn the structure","Open My Library → pick today's essay type and read its 4-paragraph outline."],
    ["Watch Liz teach it","Liz Videos tab → one lesson matching today's skill."],
    ["Plan from your Topic Bank","Library → pick a topic, choose 2 ideas + 3 vocab chips. 5 minutes, no writing yet."],
    ["Practise timed","Writing / Speaking / Reading under the timer — exam conditions."],
    ["Analyse & read Fix First","Get your feedback. Fix ONLY the #1 problem it names."],
    ["Log it & rewrite","Write the mistake in your Error Notebook, rewrite the weak part, Draft Compare to prove it improved."]
  ];
  function renderPath(){
    const done=JSON.parse(localStorage.getItem("ieltsPath")||"[]");
    $("path-list").innerHTML=PATH.map((x,i)=>`<label class="path-step ${done.includes(i)?"done":""}"><input type="checkbox" class="path-check" data-i="${i}" ${done.includes(i)?"checked":""}><span><b>Step ${i+1} — ${x[0]}</b><br><span class="muted">${x[1]}</span></span></label>`).join("");
    const pct=Math.round(done.length/PATH.length*100);
    $("path-fill").style.width=pct+"%"; $("path-progress").textContent=`${pct}% of today's path done ${pct===100?"— full loop complete. That's a real study day. 🎉":""}`;
    document.querySelectorAll(".path-check").forEach(c=>c.onchange=()=>{let d=JSON.parse(localStorage.getItem("ieltsPath")||"[]");const i=parseInt(c.dataset.i);d=c.checked?[...new Set([...d,i])]:d.filter(x=>x!==i);localStorage.setItem("ieltsPath",JSON.stringify(d));if(c.checked)addXP(5,"Path step");renderPath();});
  }
  if($("path-list")) renderPath();
  if($("today-plan")){
    const days=Math.ceil((new Date("2026-11-20T00:00:00")-new Date())/864e5);
    let plan="";
    if(days>10) plan=`<div class="upgrade"><b>${days} days left — building phase.</b> 1 path loop per day: Writing focus Mon/Wed/Fri, Speaking Tue/Thu, Reading/Listening on weekends + 10 synonym flashcards daily.</div>`;
    else if(days>3) plan=`<div class="upgrade"><b>${days} days left — timed phase.</b> Everything under timers now. One full Writing set + one Speaking recording daily. Read your Error Notebook before you start.</div>`;
    else if(days>=0) plan=`<div class="upgrade"><b>${days} days left — mock phase.</b> Full mock checklist only, light revision, no new techniques. Sleep beats a new essay type now.</div>`;
    else plan=`<div class="upgrade"><b>Exam done.</b> Your platform stays as your portfolio piece — export your Progress CSV for your records.</div>`;
    plan+=`<div class="upgrade"><b>Weakest-first rule:</b> you told me writing + reading are weakest and speaking matters most to you — so the path always starts with structure (writing) and ends with a rewrite, and speaking is practised, not just recorded.</div>`;
    $("today-plan").innerHTML=plan;
  }
})();
// ===== v5: Teacher feedback for Writing (Fix First + mini-lesson + next drill) =====
(function(){
  const LESSONS={
    "Task Response":["Your essay isn't fully answering the question yet.","Read the prompt twice and underline: (1) the topic, (2) the exact question type, (3) how many parts it has. State your position in the intro — examiners reward a clear position from line one.","Go to My Library → Essay Structures and match your prompt to its type, then re-plan this essay in 5 minutes."],
    "Coherence & Cohesion":["Your ideas aren't organised clearly enough yet.","Use exactly 4 paragraphs. Start the overview/body with a clear linker, one main idea per paragraph, and support it before moving on. Paragraphs are visible thinking — if the examiner can't see the plan, the band drops.","Watch Liz: 'Conclusion Linkers' + 'How to Write an Introduction' in Liz Videos, then rewrite your intro + overview only."],
    "Lexical Resource":["Your vocabulary range is capping your band.","Swap your 3 most repeated basic words using the Synonym Bank (good → beneficial, people → citizens, nowadays → these days), and steal 3 vocab chips from today's Topic Bank topic. Topic words are what Band 7+ looks like.","Vocab tab → Synonym Bank quiz, then Library → your topic's vocab chips into the rewrite."],
    "Grammar Range & Accuracy":["Sentence control is costing you marks.","Mix sentence types: one short sentence for impact, then complex ones with because / although / which. Read each sentence aloud — if you run out of breath, split it. Long sentences are where article and agreement errors hide.","Watch Liz: 'Grammar: Adding a Clause' in Liz Videos, then upgrade 3 simple sentences in your essay using the Sentence Upgrade tool."]
  };
  function teachBox(r){
    const weakest=Object.entries(r.scores).sort((a,b)=>a[1]-b[1])[0];
    const L=LESSONS[weakest[0]]; if(!L) return "";
    return `<div class="teachbox"><span class="eyebrow">TEACHER FEEDBACK — FIX FIRST</span><h3 style="margin:8px 0 4px">${weakest[0]} · Band ${weakest[1].toFixed(1)} — ${L[0]}</h3><p><b>Mini-lesson:</b> ${L[1]}</p><p><b>Your next drill:</b> ${L[2]}</p><p class="muted">Rule: fix this ONE thing in a rewrite, then use Draft Compare. Fixing one thing per draft is how bands actually move.</p></div>`;
  }
  const wBtn=$("writing-analyse"), tBtn=$("task1-analyse");
  if(wBtn) wBtn.onclick=()=>{const r=analyseWriting($("writing-input").value);renderResult($("writing-result"),"Writing Task 2",r,10);$("writing-result").insertAdjacentHTML("beforeend",teachBox(r));};
  if(tBtn) tBtn.onclick=()=>{const r=analyseTask1($("task1-input").value,$("task1-figures").value);renderResult($("writing-result"),"Writing Task 1",r,10);$("writing-result").insertAdjacentHTML("beforeend",teachBox(r));};
})();
// ===== v5: Speaking module — rewritten (bug fixes) =====
/* Bugs fixed vs v4: (1) interim results no longer overwrite the transcript — final and
   interim text are tracked separately; (2) recognition stopping on a pause no longer loses
   text or leaves the button stuck on 'recording' — restart keeps the existing transcript;
   (3) mic/network errors are now shown with plain-English help instead of failing silently;
   (4) analysing an empty transcript no longer saves a fake attempt; (5) adds speaking timer,
   words-per-minute pace, Part 1/2/3 guides and auto-stop at the part's time limit. */
(function(){
  const GUIDES={
    "1":"Part 1 — Short answers (4–5 mins total). Answer in 2–3 sentences: direct answer + reason + tiny detail. Don't give one-word answers, don't memorise speeches. Target pace: 130–160 words/min.",
    "2":"Part 2 — Long turn (1 min prep, speak 1–2 mins). Use the cue card points in order. Keep going until the timer ends — stopping at 1 minute loses Fluency marks. Target: 220–280 words.",
    "3":"Part 3 — Discussion. Give opinion → reason → example → contrast ('On the other hand…'). Longer, more formal answers than Part 1. This is where Band 7 vocabulary shows."
  };
  const PHRASES=[["Give an opinion","In my view… / From my perspective… / I'd say that…"],["Give a reason","The main reason is that… / This is largely because…"],["Give an example","For instance… / A good example of this is…"],["Contrast","On the other hand… / Having said that…"],["Buy thinking time (not 'um')","That's an interesting question… / Let me think about that for a moment…"],["Generalise (Part 3)","In most cases… / On the whole, people tend to…"],["Speculate","It's likely that… / In the future, we might see…"],["Finish Part 2 strongly","So overall, that's why this experience stayed with me."]];
  if($("phrase-bank")) $("phrase-bank").innerHTML=PHRASES.map(x=>`<div class="upgrade"><b>${x[0]}:</b> ${x[1]}</div>`).join("");
  let part="1"; const guideEl=$("speaking-guide"); if(guideEl) guideEl.textContent=GUIDES["1"];
  document.querySelectorAll(".sp-part").forEach(b=>b.onclick=()=>{part=b.dataset.part;document.querySelectorAll(".sp-part").forEach(x=>x.classList.remove("primary"));b.classList.add("primary");if(guideEl)guideEl.textContent=GUIDES[part];});
  if($("speaking-sample")) $("speaking-sample").onclick=()=>{$("speaking-input").value="Well, I would like to talk about basketball because I have been playing it for many years. I started when I was in school and it taught me discipline and teamwork. I play every weekend with my friends and it helps me stay fit. In a close match you have to stay calm and make quick decisions, and that is a skill I use in my studies as well.";$("speaking-count").textContent=tokenize($("speaking-input").value).length+" words";};
  if($("speaking-clear")) $("speaking-clear").onclick=()=>{$("speaking-input").value="";$("speaking-count").textContent="0 words";finalTxt="";startTime=null;$("speaking-timer").textContent="00:00";};
  // --- recording engine ---
  let rec=null, recording=false, finalTxt="", secTimer=null, seconds=0, startTime=null;
  const errEl=$("speaking-error"), statusEl=$("record-status"), btn=$("record-btn"), timerEl=$("speaking-timer");
  function fmt(s){return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");}
  function stopUI(msg){recording=false;if(btn)btn.textContent="● Start Recording";if(statusEl&&msg)statusEl.textContent=msg;clearInterval(secTimer);}
  if(btn) btn.onclick=()=>{
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){if(errEl)errEl.textContent="Live recording isn't supported in this browser. Use Google Chrome, or paste/type your transcript below — analysis works the same.";return;}
    if(recording){try{rec.stop();}catch(e){} stopUI("Stopped — transcript kept. Press Start to continue."); return;}
    if(errEl)errEl.textContent="";
    rec=new SR(); rec.lang="en-GB"; rec.continuous=true; rec.interimResults=true;
    if(!startTime){startTime=Date.now();seconds=0;}
    rec.onresult=e=>{
      let interim="";
      for(let i=e.resultIndex;i<e.results.length;i++){
        if(e.results[i].isFinal) finalTxt+=e.results[i][0].transcript+" ";
        else interim+=e.results[i][0].transcript;
      }
      $("speaking-input").value=(finalTxt+interim).trim();
      $("speaking-count").textContent=tokenize($("speaking-input").value).length+" words (live)";
    };
    rec.onerror=e=>{
      const help={"not-allowed":"Mic blocked. Click the lock/mic icon in Chrome's address bar → Allow microphone, then try again.","no-speech":"No speech heard — check your mic and speak a little louder.","network":"Chrome's speech service needs internet. Check your connection, or type your transcript instead.","audio-capture":"No microphone found. Plug one in or type your transcript instead."};
      if(errEl)errEl.textContent=help[e.error]||("Recording error: "+e.error+" — your transcript so far is safe below.");
      stopUI("Recording stopped (error) — transcript kept.");
    };
    rec.onend=()=>{ if(recording){ // Chrome auto-stops on pauses — restart seamlessly, keep text
        try{rec.start(); return;}catch(e){} }
      stopUI("Stopped — transcript kept."); };
    try{rec.start();}catch(e){if(errEl)errEl.textContent="Couldn't start recording — wait a second and press Start again.";return;}
    recording=true; btn.textContent="■ Stop Recording"; if(statusEl)statusEl.textContent="Listening… speak now";
    clearInterval(secTimer); secTimer=setInterval(()=>{seconds++; if(timerEl)timerEl.textContent=fmt(seconds);
      const limit=part==="2"?120:part==="3"?60:45;
      if(seconds>=limit && part==="2"){ try{rec.stop();}catch(e){} stopUI("2 minutes reached — that's a full Part 2. Now analyse it ↓"); }
    },1000);
  };
  // --- analysis (replaces v4 handler) ---
  const aBtn=$("speaking-analyse");
  if(aBtn) aBtn.onclick=()=>{
    const text=$("speaking-input").value.trim();
    if(tokenize(text).length<10){$("speaking-result").innerHTML=`<h2>Your Teacher Feedback</h2><p class="wrong">That transcript is too short to analyse (${tokenize(text).length} words). Record at least 20–30 seconds, or paste a longer transcript.</p>`;return;}
    const r=analyseSpeaking(text);
    const mins=seconds>0?seconds/60:(tokenize(text).length/140); // fallback estimate if typed
    const wpm=Math.round(tokenize(text).length/mins);
    const paceTxt=wpm<110?"Too slow / hesitant — aim for 130–160 wpm. Practise with the phrase bank instead of pausing.":wpm>185?"Quite fast — slow slightly so pronunciation stays clear.":"Healthy pace — natural conversation speed.";
    const weakestFiller=r.feedback[0];
    $("speaking-result").innerHTML=`<h2>Your Teacher Feedback</h2><div class="band-hero"><span class="muted">Estimated Speaking Band (transcript)</span><strong>${r.overall.toFixed(1)}</strong></div><div class="band-bar"><div class="band-fill" style="width:${r.overall/9*100}%"></div></div>`
      +Object.entries(r.scores).map(([k,v])=>`<div class="score-row"><span>${k}</span><b>${v.toFixed(1)}</b></div>`).join("")
      +`<div class="score-row"><span>Pace</span><b>${wpm} words/min</b></div><p class="muted">${paceTxt}</p>`
      +`<h3>Feedback</h3><ul class="feedback">${r.feedback.map(f=>`<li>${f}</li>`).join("")}</ul>`
      +`<div class="teachbox"><span class="eyebrow">FIX FIRST</span><p style="margin:8px 0"><b>${weakestFiller}</b></p><p><b>Mini-lesson:</b> examiners don't punish pauses — they punish fillers. Swap every "um/like" for a silent 1-second pause or a buying-time phrase from the Phrase Bank ("That's an interesting question…"). Record the same answer again and watch the filler rate drop.</p><p><b>Next drill:</b> watch Liz 'Speaking Part 2: How to Start Your Talk' in Liz Videos, then re-record this same topic.</p></div>`;
    saveAttempt("Speaking",r.overall); addXP(10,"Speaking v5");
  };
})();
