/* Run with node tests/multiplayer.cjs. All browser and MQTT traffic stays in memory. */
function runMultiplayerTests(html, report) {
  const script=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
  const boot=new Function('document','localStorage','matchMedia','mqtt','setTimeout','clearTimeout','crypto','confirm','Date','location','navigator',script+`
    return {create,joinRoom,resume,get state(){return S},get code(){return code},
      form(name,room){nameIn=name;codeIn=room},
      action(t,args){return {t,...args,scope:scope(S.game)}},dispatch};`);

  function assert(condition,message) {
    if(!condition)throw new Error(message);
  }
  const json=JSON.stringify;
  function publicState({pending,memberships,retired,...state}){
    if(state.game.phase==='play'){
      const step=state.game.step;
      state.currentAnswers=Object.values(state.sheets).some(s=>s.a[step]?.trim());
      state.sheets=Object.fromEntries(Object.entries(state.sheets).map(([id,sheet])=>[id,{...sheet,a:sheet.a.map((text,k)=>k===step?'':text)}]));
    }
    return json(state);
  }
  function element(tag) {
    return {tag,children:[],replacements:0,append(...v){this.children.push(...v)},replaceChildren(...v){this.children=v;this.replacements++},focus(){}};
  }
  function button(node,label){
    if(node.tag==='button'&&node.children.includes(label))return node;
    return node.children.filter(child=>typeof child==='object').map(child=>button(child,label)).find(Boolean);
  }
  function byId(node,id){
    if(node.id===id)return node;
    return node.children.filter(child=>typeof child==='object').map(child=>byId(child,id)).find(Boolean);
  }
  function byClass(node,name){
    const here=node.className?.split(' ').includes(name)?[node]:[];
    return [...here,...node.children.filter(child=>child&&typeof child==='object').flatMap(child=>byClass(child,name))];
  }
  function harness() {
    const clients=[], retained=new Map(), timers=[];
    let now=0,id=0;
    const queue=(fn,delay=0)=>{const entry={fn,time:now+delay};timers.push(entry);return entry};
    function tick(ms=0) {
      const end=now+ms;
      while(timers.length){
        timers.sort((a,b)=>a.time-b.time);
        if(timers[0].time>end)break;
        const timer=timers.shift();now=Math.max(now,timer.time);if(!timer.cancelled)timer.fn();
      }
      now=end;
    }
    function browser(storage=new Map(),options={}) {
      const root=element('root');
      let connection;
      const document={activeElement:null,scrollingElement:{scrollTop:0},getElementById:key=>key==='app'?root:byId(root,key),createElement(tag){
        const node=element(tag);
        node.focus=()=>{document.activeElement=node};
        if(tag==='input')node.setSelectionRange=(start,end,direction)=>Object.assign(node,{selectionStart:start,selectionEnd:end,selectionDirection:direction});
        return node;
      }};
      const localStorage={getItem:key=>storage.get(key),setItem:(key,v)=>storage.set(key,v)};
      const mqtt=options.missingMqtt?undefined:{connect(url){
        assert(url.startsWith('wss://'),'WebSocket endpoint expected');
        const handlers=new Map(),topics=new Set();
        function deliver(topic,payload){queue(()=>{if(connection.online)handlers.get('message')?.(topic,payload)})}
        connection={online:true,get connected(){return this.online},on:(name,fn)=>handlers.set(name,fn),end(){this.online=false;queue(()=>handlers.get('close')())},deliver,
          reconnect(){this.online=true;queue(()=>handlers.get('connect')())},
          subscribe(topic,fn){topics.add(topic);queue(()=>fn?.());if(retained.has(topic))deliver(topic,retained.get(topic))},
          publish(topic,payload,opts,fn){if(opts.retain)retained.set(topic,payload);for(const c of clients)if(c.online&&c.topics.has(topic))c.deliver(topic,payload);if(fn)queue(()=>fn())},topics};
        clients.push(connection);if(!options.noConnect)connection.reconnect();return connection;
      }};
      const setTimeout=(fn,delay)=>queue(fn,delay>=1500&&delay<5000?2000:delay);
      const dialog={accept:false,calls:0};
      const device={copied:'',shared:'',reloads:0};
      const location={protocol:'https:',origin:'https://example.test',pathname:'/quiz/index.html',search:options.search||'',reload(){device.reloads++}};
      const navigator={clipboard:{async writeText(value){device.copied=value}},async share({url}){device.shared=url}};
      const app=boot(document,localStorage,query=>({matches:query.includes('reduced-motion')?!!options.reducedMotion:!!options.wide}),mqtt,setTimeout,t=>{if(t)t.cancelled=true},
        {getRandomValues(values){values.fill(++id);return values}},()=>{dialog.calls++;return dialog.accept},{now:()=>now},location,navigator);
      return {app,root,storage,dialog,device,document,disconnect:()=>connection.end(),reconnect:()=>connection.reconnect()};
    }
    function room(categories,withGuest=true) {
      const host=browser(new Map(categories?[['qm-cats2',json(categories)]]:[]));
      host.app.form('Host','');host.app.create();tick();
      const guest=withGuest?browser():null;
      if(guest){guest.app.form('Gast',host.app.code);guest.app.joinRoom();tick(300)}
      return {host,guest};
    }
    return {browser,room,tick,suspend(ms){now+=ms;tick()}};
  }
  function send(browser,t,args){browser.app.dispatch(browser.app.action(t,args))}
  function submit(browser,text){send(browser,'submit',{text})}
  function finish(h,host,guest){
    for(let i=0;i<5;i++){submit(host,'Host '+i);submit(guest,'Gast '+i);h.tick()}
  }
  function test(name,fn){fn();report(name)}

  test('Zettelrotation, Auswertung und wiederholte Punktevergabe',()=>{
    const h=harness(),{host,guest}=h.room();send(host,'start');h.tick();
    finish(h,host,guest);
    const state=host.app.state,g=state.game,first=g.order[0];
    const firstName=state.players.find(p=>p.id===first).name;
    assert(g.phase==='check'&&state.sheets[first].a[0]===firstName+' 0'&&state.sheets[first].a[1]!==firstName+' 1','Zettel rotiert');
    const score=host.app.action('score'),toggle=host.app.action('tog',{ow:first,k:0});
    host.app.dispatch(toggle);host.app.dispatch(toggle);host.app.dispatch(score);
    assert(state.sheets[first].v[0]===false&&!g.scored,'Doppeltes Markieren und veraltete Auswertung verworfen');
    const valid=host.app.action('score');host.app.dispatch(valid);host.app.dispatch(valid);h.tick();
    assert(g.winners.length===1&&Object.values(g.scores)[0]===1&&publicState(state)===json(guest.app.state),'Punkt nur einmal, beide Ansichten gleich');
    const next=host.app.action('start');host.app.dispatch(next);h.tick();
    finish(h,host,guest);host.app.dispatch(valid);host.app.dispatch(next);
    assert(host.app.state.game.round===2&&!host.app.state.game.scored,'Alte Nachrichten bleiben in der nächsten Runde wirkungslos');
  });

  test('Doppelte, verspätete und fehlende Kennungen im MQTT-Verkehr',()=>{
    const h=harness(),{host,guest}=h.room();send(host,'start');h.tick();
    const old=guest.app.action('submit',{text:'Alt'}),redraw=guest.app.action('redraw',{confirmed:true});
    guest.app.dispatch(old);guest.app.dispatch({...old,text:'Doppelt'});h.tick();
    assert(Object.values(host.app.state.sheets).some(s=>s.a[0]==='Alt'),'Erste Abgabe bleibt stehen');
    guest.app.dispatch(redraw);guest.app.dispatch(redraw);guest.app.dispatch(old);h.tick();
    const state=host.app.state,g=state.game;
    assert(g.prompts[0].revision===1&&Object.values(state.sheets).every(s=>!s.a[0]),'Nur einmal neu gezogen, alte Abgabe verworfen');
    const completed=guest.app.action('redrawcat');
    guest.app.dispatch({t:'submit',text:'Ohne Kennung'});h.tick();
    assert(Object.keys(state.done).length===0,'Fehlende Kennung verworfen');
    send(guest,'submit',{skip:true});submit(host,'Neu');h.tick();
    const sheets=json(state.sheets),prompts=json(g.prompts);
    guest.app.dispatch(completed);guest.app.dispatch(old);h.tick();
    assert(g.step===1&&json(state.sheets)===sheets&&json(g.prompts)===prompts,'Abgeschlossener Schritt bleibt unverändert');
    const oldReset=host.app.action('reset');host.app.dispatch(oldReset);send(host,'start');h.tick();
    guest.app.dispatch(old);host.app.dispatch(oldReset);h.tick();
    assert(host.app.state.game.phase==='play'&&host.app.state.game.id!==g.id&&!Object.keys(host.app.state.done).length,'Reset erzeugt eine neue Identität');
  });

  test('Fünf unterschiedliche Kategorien, Dubletten und erfolgreiche Neuziehung',()=>{
    for(const categories of [['A','B','C','D','E'],['A','B','C','D','E','A'],['A','A','B','C','D'],['A','B','C','D','E','F']]){
      const h=harness(),{host,guest}=h.room(categories);send(host,'start');h.tick();
      const state=host.app.state,g=state.game,p=g.prompts[0],previous=p.c;
      assert(new Set(g.prompts.map(x=>x.c)).size===5&&g.deadlineAt===null,'Fünf eindeutige Kategorien und kein Zeitlimit');
      submit(host,'Antwort');h.tick();send(guest,'redrawcat',{confirmed:true});h.tick();
      const impossible=new Set(categories).size===5;
      if(impossible){
        assert(p.c===previous&&p.revision===0&&Object.keys(state.done).length===1,'Bisheriger Begriff und Abgabe erhalten');
        assert(json(guest.root).includes('Kein anderer Begriff verfügbar'),'Hinweis im Gastbrowser sichtbar');
      }else assert(p.c!==previous&&p.revision===1&&Object.keys(state.done).length===0,'Alternative ersetzt nur den laufenden Begriff');
    }
  });

  test('Neuziehen verlangt bei Antworten eine Bestätigung, auch bei gleichzeitiger Abgabe',()=>{
    const h=harness(),{host,guest}=h.room();send(host,'start');h.tick();
    const p=host.app.state.game.prompts[0];
    button(guest.root,'Anderen Buchstaben ziehen').onclick();h.tick();
    assert(p.revision===1&&guest.dialog.calls===0,'Ohne Antwort genügt ein Klick');
    submit(host,'Gerade abgegeben');
    button(guest.root,'Anderen Buchstaben ziehen').onclick();h.tick();
    assert(p.revision===1&&json(guest.root).includes('Inzwischen liegen Antworten vor'),'Spielleitung schützt eine gerade eingetroffene Abgabe');
    button(guest.root,'Anderen Buchstaben ziehen').onclick();h.tick();
    assert(p.revision===1&&guest.dialog.calls===1,'Abbrechen erhält die Aufgabe');
    guest.dialog.accept=true;
    button(guest.root,'Anderen Buchstaben ziehen').onclick();h.tick();
    assert(p.revision===2&&!Object.keys(host.app.state.done).length&&guest.dialog.calls===2,'Bestätigen setzt nur die laufende Aufgabe zurück');
  });

  test('Testroboter verwirft den Timer für eine ersetzte Aufgabe',()=>{
    const h=harness(),{host}=h.room(undefined,false);send(host,'botadd');send(host,'start');
    const state=host.app.state;
    h.tick(1000);send(host,'redraw');
    h.tick(1000);
    assert(!state.done.bot1,'Alter Roboter-Timer hat keine Abgabe ausgelöst');
    h.tick(1000);
    const g=state.game,p=g.prompts[0];
    assert(state.done.bot1===`${p.id}:1`, 'Roboter hat für den aktuellen Aufgabenstand abgegeben');
    assert(Object.values(state.sheets).every(s=>!s.a[0]||s.a[0].startsWith(p.l)),'Roboter nutzt den neuen Buchstaben');
    submit(host,'Hostwort');assert(g.step===1,'Roboter lässt die Runde weiterlaufen');
  });

  test('Wiederverbindung und Fortsetzen eines alten lokalen Spielstands',()=>{
    const h=harness(),{host,guest}=h.room();send(host,'start');h.tick();
    guest.disconnect();submit(host,'Vor Wiederverbindung');h.tick(60000);
    assert(host.app.state.game.step===0&&host.app.state.players.length===2&&Object.keys(host.app.state.done).length===1,'Runde wartet ohne automatische Abgabe oder Entfernung');
    guest.reconnect();h.tick();
    assert(publicState(host.app.state)===json(guest.app.state),'Gast sieht den aktuellen Stand');
    host.disconnect();host.reconnect();h.tick();
    assert(publicState(host.app.state)===json(guest.app.state),'Spielleitung sendet ihren Stand erneut');
    const old=JSON.parse(host.storage.get('qm-host-S'));
    delete old.game.id;for(const p of old.game.prompts){delete p.id;delete p.revision}
    old.done={host:{r:1,s:0}};host.storage.set('qm-host-S',json(old));
    host.disconnect();const resumed=h.browser(host.storage);resumed.app.resume();h.tick();
    assert(resumed.app.state.game.id&&Object.keys(resumed.app.state.done).length===1,'Alte lokale Abgabe migriert');
    submit(guest,'Danach');h.tick();
    assert(resumed.app.state.game.step===1,'Fortgesetzte Runde schreitet voran');
  });

  test('Alle Rundenlängen, Zettelrotation und mehrere Gewinner',()=>{
    for(const length of [3,5,7,10]){
      const h=harness(),{host,guest}=h.room();
      send(guest,'settings',{length:10,seconds:30});h.tick();
      assert(host.app.state.settings.length===5&&host.app.state.settings.seconds===0,'Nur die Spielleitung ändert die Einstellungen');
      send(host,'settings',{length,seconds:0});h.tick();
      assert(guest.app.state.settings.length===length,'Rundenlänge synchronisiert');
      send(host,'start');h.tick();
      for(let step=0;step<length;step++){
        const segments=byClass(host.root,'segment');
        assert(segments.length===length&&segments.filter(s=>s.className.includes('complete')).length===step&&segments[step].ariaCurrent==='step','Segmentanzahl und Fortschrittszustände entsprechen der Rundenlänge');
        submit(host,`Host ${step}`);submit(guest,`Gast ${step}`);h.tick();
      }
      const state=host.app.state,g=state.game;
      assert(g.phase==='check'&&g.prompts.length===length&&Object.keys(state.history).length===length,'Ein Abschluss pro Begriff');
      for(const id of g.order){
        const index=g.order.indexOf(id);
        assert(state.sheets[id].a.every((answer,step)=>answer===`${state.players.find(p=>p.id===g.order[(index+step)%2]).name} ${step}`),'Zettelrotation stimmt bei jedem Schritt');
      }
      send(host,'score');h.tick();
      assert(g.winners.length===2&&Object.values(g.scores).every(points=>points===1),'Beide gültigen Zettel erhalten je einen Punkt');
    }
  });

  test('Gemeinsamer Countdown, Entwürfe, leere Eingabe und parallele Abgaben',()=>{
    const h=harness(),{host,guest}=h.room();
    send(host,'settings',{length:3,seconds:15});send(host,'start');h.tick();
    const state=host.app.state,g=state.game;
    byId(guest.root,'ans').oninput({target:{value:'Gastentwurf'}});h.tick();
    assert(!('pending' in guest.app.state)&&state.pending[guest.app.state.players.find(p=>p.name==='Gast').id]==='Gastentwurf','Entwurf bleibt bei Spielleitung');
    h.tick(6000);
    assert(byId(host.root,'clock').className.includes('urgent')&&byId(guest.root,'clock-value').textContent===byId(host.root,'clock-value').textContent,'Verbundenen Browsern wird die gleiche Restzeit angezeigt');
    h.tick(9000);
    assert(g.step===1&&Object.values(state.sheets).some(s=>s.a[0]==='Gastentwurf')&&Object.values(state.sheets).some(s=>s.a[0]===''),'Entwurf automatisch abgegeben, leeres Feld bleibt leer');
    send(guest,'draft',{text:'Veralteter Entwurf'});h.tick();
    const delayed=guest.app.action('submit',{text:'Verspätet'});
    submit(host,'Host manuell');submit(guest,'Gast manuell');h.tick();
    guest.app.dispatch(delayed);h.tick();
    assert(g.step===2&&Object.values(state.sheets).filter(s=>s.a[1].endsWith('manuell')).length===2&&Object.keys(state.done).length===0,'Frühe und verspätete Abgaben verändern nur den zulässigen Schritt');
    send(guest,'draft',{text:'Am Ablauf'});h.tick(15000);submit(host,'Danach');h.tick();
    assert(g.phase==='check'&&Object.values(state.sheets).some(s=>s.a[2]==='Am Ablauf'),'Zeitablauf schließt die Runde einmal ab');
  });

  test('Countdown pausiert bei Gast- und Host-Ausfall und bleibt nach Standby erhalten',()=>{
    const h=harness(),{host,guest}=h.room();
    send(host,'settings',{length:3,seconds:30});send(host,'start');h.tick(4000);
    byId(guest.root,'ans').oninput({target:{value:'Vor Abbruch'}});h.tick();
    guest.disconnect();h.tick(8500);
    const g=host.app.state.game,left=g.remainingMs;
    assert(g.deadlineAt===null&&left>0&&left<30000,'Countdown wartet nach abgelaufener Präsenzfrist');
    h.tick(35000);
    assert(g.step===0&&g.remainingMs===left&&!Object.keys(host.app.state.done).length,'Keine erzwungene Abgabe während der Pause');
    guest.reconnect();h.tick();
    assert(g.deadlineAt!==null&&guest.app.state.game.remainingMs===left,'Wiederverbindung setzt dieselbe Restzeit fort');
    host.disconnect();h.tick();
    const hostLeft=g.remainingMs;h.tick(16000);
    assert(g.deadlineAt===null&&g.remainingMs===hostLeft,'Unterbrechung der Spielleitung pausiert ebenfalls');
    assert(byId(guest.root,'clock-label').textContent.includes('Warte auf Spielleitung'),'Gast extrapoliert ohne Spielleitung nicht dauerhaft weiter');
    host.reconnect();h.tick(2500);
    assert(g.deadlineAt!==null,'Countdown läuft wieder nach frischem Lebenszeichen');
    h.suspend(60000);
    assert(g.step===0&&g.deadlineAt!==null&&g.remainingMs>0,'Standby lässt die Aufgabe nicht unbeabsichtigt ablaufen');
    h.tick(g.remainingMs);
    assert(g.step===1&&Object.values(host.app.state.sheets).some(s=>s.a[0]==='Vor Abbruch'),'Empfangener Entwurf überlebt die Unterbrechung');
  });

  test('Lokales Fortsetzen erhält Restzeit und bereits empfangenen Entwurf',()=>{
    const h=harness(),{host,guest}=h.room();
    send(host,'settings',{length:3,seconds:30});send(host,'start');h.tick(4000);
    byId(guest.root,'ans').oninput({target:{value:'Vor Neuladen'}});h.tick();
    host.disconnect();h.tick(35000);
    const left=JSON.parse(host.storage.get('qm-host-S')).game.remainingMs;
    const resumed=h.browser(host.storage);resumed.app.resume();h.tick();
    assert(resumed.app.state.game.deadlineAt===null&&resumed.app.state.game.remainingMs===left,'Raum startet mit pausierter gespeicherter Restzeit');
    h.tick(2000);
    assert(resumed.app.state.game.deadlineAt!==null,'Ein frisches Lebenszeichen startet den gespeicherten Countdown');
    h.tick(left);
    assert(resumed.app.state.game.step===1&&Object.values(resumed.app.state.sheets).some(s=>s.a[0]==='Vor Neuladen'),'Fortgesetzte Spielleitung übernimmt den gespeicherten Entwurf');
  });

  test('Countdown wartet auf alle getrennten Gäste, aber nicht auf Lebenszeichen des Testroboters',()=>{
    const h=harness(),{host,guest}=h.room();
    const second=h.browser();second.app.form('Zweiter Gast',host.app.code);second.app.joinRoom();h.tick(300);
    send(host,'botadd');send(host,'settings',{length:7,seconds:30});send(host,'start');h.tick(3000);
    const s=host.app.state,g=s.game;
    assert(g.deadlineAt!==null&&s.done.bot1,'Testroboter gibt im laufenden Countdown ab');
    guest.disconnect();second.disconnect();h.tick(10000);
    const left=g.remainingMs;
    assert(g.deadlineAt===null,'Zwei getrennte Gäste pausieren den Countdown');
    guest.reconnect();h.tick();
    assert(g.deadlineAt===null&&g.remainingMs===left,'Eine von zwei Wiederverbindungen genügt nicht');
    second.reconnect();h.tick();
    const answers=['Hostwort','Gastwort','Zweites Wort'];
    for(let i=0;i<7;i++){
      [host,guest,second].forEach((browser,index)=>submit(browser,answers[index]));
      h.tick(2100);
      assert(g.step===Math.min(i+1,6),'Testroboter lässt jede Aufgabe der längeren Runde abschließen');
    }
    assert(g.phase==='check'&&g.remainingMs===null,'Längere Runde endet regulär');
  });

  test('Neuziehen startet die Zeit neu und speichert nur abgeschlossene Kombinationen',()=>{
    const h=harness(),{host,guest}=h.room(['A','B','C','D','E','F']);
    send(host,'settings',{length:3,seconds:15});send(host,'start');h.tick(5000);
    const state=host.app.state,g=state.game,p=g.prompts[0],old=json([p.l,p.c]),oldDeadline=g.deadlineAt;
    const late=guest.app.action('draft',{text:'Gehört zum alten Begriff'});
    send(guest,'redrawcat');h.tick();
    assert(g.deadlineAt===oldDeadline+5000&&json([p.l,p.c])!==old&&!state.history[old],'Neue Kategorie erhält volle Zeit, alte Kombination bleibt verfügbar');
    const discarded=json([p.l,p.c]);
    send(host,'redraw');guest.app.dispatch(late);h.tick();
    const completed=json([p.l,p.c]);h.tick(15000);
    assert(g.step===1&&state.history[completed]&&!state.history[discarded]&&!Object.values(state.sheets).some(s=>s.a[0]),'Nur die abgeschlossene Aufgabe wird gespeichert, alter Entwurf ignoriert');
    send(host,'reset');h.tick();
    assert(state.history[completed]&&g.prompts.slice(1).every(x=>!state.history[json([x.l,x.c])]),'Punkte-Reset erhält allein die abgeschlossene Historie');
    const storage=host.storage;host.disconnect();const resumed=h.browser(storage);resumed.app.resume();h.tick();
    assert(resumed.app.state.history[completed],'Fortsetzen stellt die Historie wieder her');
    const created=h.browser(storage);created.app.form('Neuer Raum','');created.app.create();h.tick();
    assert(!Object.keys(created.app.state.history).length,'Neuer Raum erhält leere Historie');
  });

  test('Kombinationen bleiben rundenübergreifend eindeutig und Erschöpfung wird angezeigt',()=>{
    const h=harness(),{host,guest}=h.room(['A','B','C']);
    send(host,'settings',{length:7,seconds:0});send(host,'start');h.tick();
    assert(host.app.state.game.phase==='lobby'&&host.app.state.game.notice.includes('fehlen'),'Zu kurzer Kategorienpool lässt keine Teilrunde entstehen');
    send(host,'settings',{length:3,seconds:0});
    let rounds=0;
    while(rounds<30){
      send(host,'start');h.tick();
      const {game,history}=host.app.state;
      if(game.phase!=='play')break;
      assert(game.prompts.every(p=>!history[json([p.l,p.c])]),'Keine bereits abgeschlossene Kombination gezogen');
      for(let step=0;step<3;step++){submit(host,'Host');submit(guest,'Gast');h.tick()}
      send(host,'score');h.tick();rounds++;
    }
    assert(rounds>1&&rounds<30&&Object.keys(host.app.state.history).length===rounds*3&&host.app.state.game.notice.includes('ungespielten'),'Erschöpfte Kombinationen ergeben einen Hinweis und keinen neuen Schritt');
  });

  test('Einladungslink kopieren, teilen und mit bestätigtem Namen öffnen',()=>{
    const h=harness(),{host}=h.room(undefined,false);
    const url=`https://example.test/quiz/index.html?raum=${host.app.code}`;
    button(host.root,'Einladungslink kopieren').onclick();button(host.root,'Link teilen').onclick();
    assert(host.device.copied===url&&host.device.shared===url,'Kopieren und Teilen verwenden ausschließlich den Raumcode');
    const guest=h.browser(new Map(),{search:`?raum=${host.app.code.toLowerCase()}&name=Fremd`});
    assert(byId(guest.root,'cd').value===host.app.code&&!byId(guest.root,'nm').value&&!guest.app.state,'Nur Raumcode vorgeschlagen, kein automatischer Beitritt');
    const panels=guest.root.children[0].children;
    const namePanel=panels.findIndex(panel=>byId(panel,'nm'));
    const joinPanel=panels.findIndex(panel=>byId(panel,'cd'));
    const createPanel=panels.findIndex(panel=>button(panel,'Raum erstellen'));
    assert(namePanel>=0&&namePanel<joinPanel&&joinPanel<createPanel,'Startseite zeigt Name, Beitreten und Erstellen in dieser Reihenfolge');
    byId(guest.root,'nm').oninput({target:{value:'Gast per Link'}});
    button(guest.root,'Beitreten').onclick();h.tick();
    assert(guest.app.state?.players.some(p=>p.name==='Gast per Link'),'Beitritt mit selbst eingegebenem Namen');
    assert(!byId(h.browser(new Map(),{search:'?raum=ABC%2F'}).root,'cd').value,'Ungültiger Einladungsparameter wird ignoriert');
  });

  test('Wartestatus zeigt empfangene Abgaben und Verbindungsabbrüche ohne aktuelle Antworten',()=>{
    const h=harness(),{host,guest}=h.room();send(host,'settings',{length:3,seconds:30});send(host,'start');h.tick();
    submit(host,'GEHEIME ANTWORT');h.tick();
    assert(json(guest.root).includes('1 von 2 haben abgegeben')&&json(guest.root).includes('Antwort ausstehend'),'Status der Mitspielenden sichtbar');
    assert(!json(guest.root).includes('GEHEIME ANTWORT')&&!json(guest.app.state).includes('GEHEIME ANTWORT'),'Aktuelle Antwort fehlt auch im Gast-Snapshot');
    guest.disconnect();h.tick(8500);
    assert(json(host.root).includes('Verbindung unterbrochen: Gast')&&!button(host.root,'Runde ohne Punkte abbrechen'),'Netzabbruch pausiert mit Grund, ohne Austrittsoption');
    guest.reconnect();h.tick();
    assert(json(guest.root).includes('Verbindung wiederhergestellt.')&&host.app.state.game.deadlineAt!==null,'Wiederverbindung wird angezeigt und setzt die Zeit fort');
    submit(guest,'Danach');h.tick();
    assert(json(guest.app.state).includes('GEHEIME ANTWORT'),'Abgeschlossener Spielschritt darf auf dem weitergereichten Zettel erscheinen');
  });

  test('Bewusstes Verlassen im Warteraum und Rückkehr in eine laufende Runde',()=>{
    const h=harness(),{host,guest}=h.room();
    guest.dialog.accept=true;button(guest.root,'Raum verlassen').onclick();h.tick();
    assert(!guest.app.state&&host.app.state.players.length===1&&json(guest.root).includes('Du hast den Raum verlassen.'),'Warteraum wird nach bestätigtem Austritt aktualisiert');
    button(guest.root,'Beitreten').onclick();h.tick();send(host,'settings',{length:3,seconds:15});send(host,'start');h.tick();
    button(guest.root,'Raum verlassen').onclick();h.tick(25000);
    assert(host.app.state.game.step===0&&host.app.state.game.deadlineAt===null&&button(host.root,'Runde ohne Punkte abbrechen'),'Bewusster Austritt pausiert die Runde bis zur Entscheidung');
    button(guest.root,'Beitreten').onclick();h.tick();
    assert(guest.app.state.game.step===0&&host.app.state.game.deadlineAt!==null&&!button(host.root,'Runde ohne Punkte abbrechen'),'Dieselbe Person setzt die aktuelle Runde fort');
  });

  test('Rundenabbruch und Punkte-Reset erhalten abgeschlossene Kombinationen',()=>{
    const h=harness(),{host,guest}=h.room();send(host,'start');h.tick();finish(h,host,guest);send(host,'score');h.tick();
    const scores=json(host.app.state.game.scores);
    send(host,'start');h.tick();submit(host,'Eins');submit(guest,'Zwei');h.tick();
    const history=json(host.app.state.history);
    assert(!button(host.root,'Punkte zurücksetzen'),'Reset liegt im Einstellungsmenü');
    guest.dialog.accept=true;button(guest.root,'Raum verlassen').onclick();h.tick();
    button(host.root,'Runde ohne Punkte abbrechen').onclick();h.tick();
    assert(host.app.state.game.phase==='play','Abbruch braucht Bestätigung');
    host.dialog.accept=true;button(host.root,'Runde ohne Punkte abbrechen').onclick();h.tick();
    assert(host.app.state.game.phase==='lobby'&&json(host.app.state.game.scores)===scores&&json(host.app.state.history)===history,'Nur die laufende Runde wird abgebrochen');
    button(host.root,'Einstellungen').onclick();button(host.root,'Punkte zurücksetzen').onclick();h.tick();
    assert(!host.app.state.game.scores&&json(host.app.state.history)===history,'Reset löscht Punkte und erhält Historie');
  });

  test('Raumende erreicht verbundene und zurückkehrende Gäste',()=>{
    const h=harness(),{host,guest}=h.room();const room=host.app.code;
    const second=h.browser();second.app.form('Zweiter Gast',room);second.app.joinRoom();h.tick();second.disconnect();h.tick();
    button(host.root,'Raum beenden').onclick();h.tick();assert(host.app.state&&guest.app.state,'Raumende braucht eine Bestätigung');
    host.dialog.accept=true;button(host.root,'Raum beenden').onclick();h.tick();
    assert(!host.app.state&&!guest.app.state&&!host.storage.get('qm-host-S'),'Beenden benachrichtigt Gäste und entfernt lokale Fortsetzung');
    assert(json(guest.root).includes('Die Spielleitung hat den Raum beendet.'),'Verbundener Gast erhält eine Meldung');
    second.reconnect();h.tick();
    assert(!second.app.state&&json(second.root).includes('Die Spielleitung hat den Raum beendet.'),'Unterbrochener Gast erhält beim Wiederverbinden die gespeicherte Raummeldung');
  });

  test('Ladeindikator und Wiederholversuch bei fehlendem MQTT, Timeout und unbekanntem Raum',()=>{
    const h=harness(),missing=h.browser(new Map(),{missingMqtt:true});
    missing.app.form('Host','');missing.app.create();
    assert(!json(missing.root).includes('spinner')&&json(missing.root).includes('Verbindungsbibliothek'),'Fehlende CDN-Abhängigkeit beendet die Ladeanzeige');
    button(missing.root,'Erneut versuchen').onclick();assert(missing.device.reloads===1,'Bibliothek kann durch Neuladen erneut angefordert werden');
    const slow=h.browser(new Map(),{noConnect:true});slow.app.form('Host','');slow.app.create();
    assert(json(slow.root).includes('spinner')&&json(slow.root).includes('Raum wird erstellt'),'Ladeindikator beim Erstellen');
    h.tick(66000);
    assert(!json(slow.root).includes('spinner')&&button(slow.root,'Erneut versuchen'),'Verbindungsversuche haben ein Ende');
    const guest=h.browser();guest.app.form('Gast','ABCD');guest.app.joinRoom();h.tick();
    assert(json(guest.root).includes('Warte auf Antwort der Spielleitung'),'Beitritt zeigt den aktuellen Verbindungsschritt');
    h.tick(30000);
    assert(!guest.app.state&&button(guest.root,'Erneut versuchen')&&!json(guest.root).includes('spinner'),'Ein ausbleibender Raum kann erneut versucht werden');
  });

  test('Zettelroute zu zweit, gezielter Wechsel und reduzierte Bewegung',()=>{
    const h=harness(),{host}=h.room(undefined,false);
    const guest=h.browser(new Map(),{reducedMotion:true});guest.app.form('Gast',host.app.code);guest.app.joinRoom();h.tick();
    send(host,'start');h.tick();
    assert(byClass(host.root,'own').length===1&&json(byClass(host.root,'own')).includes('Host (du)'),'Eigener Platz in der echten Reihenfolge hervorgehoben');
    assert(byId(host.root,'received-from').children[0]==='Dein Startzettel'&&byId(host.root,'passes-to').children[0]==='Weiter an Gast','Richtige Weitergabe bei zwei Personen');
    assert(!byClass(host.root,'sheet-enter').length,'Startzettel erhält keine Wechselanimation');
    submit(host,'Hostbegriff');submit(guest,'Gastbegriff');h.tick();
    const paper=byId(host.root,'paper-sheet');
    assert(byId(host.root,'received-from').children[0]==='Von Gast'&&json(paper).includes('Gastbegriff'),'Zettel stammt aus der richtigen Richtung');
    assert(byClass(host.root,'sheet-enter').length===1&&!byClass(guest.root,'sheet-enter').length,'Nur tatsächlicher Wechsel animiert, reduzierte Bewegung berücksichtigt');
    h.tick(3000);
    assert(byId(host.root,'paper-sheet')===paper,'Gewöhnliche Synchronisation startet die Animation nicht neu');
    send(host,'redraw');h.tick();
    assert(!byClass(host.root,'sheet-enter').length&&json(byId(host.root,'paper-sheet')).includes('Gastbegriff'),'Neuziehen animiert den unveränderten Zettel nicht');
  });

  test('Countdown und Wartestatus erhalten Eingabeelement, Auswahl, Fokus und Scrollposition',()=>{
    const h=harness(),{host,guest}=h.room();send(host,'settings',{length:3,seconds:30});send(host,'start');h.tick();
    const ans=byId(host.root,'ans'),renders=host.root.replacements;
    ans.focus();ans.value='Mein Entwurf';ans.setSelectionRange(2,7,'forward');ans.oninput({target:ans});host.document.scrollingElement.scrollTop=175;
    submit(guest,'Gastbegriff');h.tick(7000);
    assert(host.root.replacements===renders&&byId(host.root,'ans')===ans,'Wartestatus und Countdown aktualisieren nur ihre Bereiche');
    assert(host.document.activeElement===ans&&ans.selectionStart===2&&host.document.scrollingElement.scrollTop===175,'Fokus, Auswahl und Scrollposition bleiben beim Ausfüllen erhalten');
    button(host.root,'Einstellungen').onclick();
    const restored=byId(host.root,'ans');
    assert(restored.value==='Mein Entwurf'&&restored.selectionEnd===7&&host.document.activeElement===restored&&host.document.scrollingElement.scrollTop===175,'Auch ein notwendiger Neuaufbau erhält Entwurf und Auswahl');
  });

  test('Fünf Zettel mit zehn Begriffen, zugängliche Wertungen und gleichwertige Gewinner',()=>{
    const h=harness(),{host,guest}=h.room();
    const extra=[1,2,3].map(n=>{
      const b=h.browser();b.app.form(`Gast ${n}`,host.app.code);b.app.joinRoom();h.tick();return b;
    });
    const players=[host,guest,...extra];
    send(host,'settings',{length:10,seconds:0});send(host,'start');h.tick();
    for(let k=0;k<10;k++){
      players.forEach((b,j)=>k===1&&j===0?send(b,'submit',{skip:true}):submit(b,`Antwort ${k}-${j}`));h.tick();
    }
    const state=host.app.state,g=state.game,table=byId(host.root,'overview-scroll');
    assert(table.tabIndex===0&&table.role==='region'&&byClass(table,'rating').length===50,'Mobil erreichbare Gesamtübersicht enthält 50 Wertungen');
    assert(byClass(table,'blank').length===1&&json(byClass(table,'blank')).includes('Unbeantwortet'),'Leere Antwort wird eindeutig ausgewiesen');
    const sheets=g.order.map((_,i)=>state.sheets[g.order[((i-9)%5+5)%5]]);
    const full=sheets.findIndex(s=>s.a.every(Boolean));
    const id=`rating-table-0-${full}`,rating=byId(host.root,id);
    assert(rating.tag==='button'&&rating.type==='button'&&rating.ariaPressed==='true'&&rating.ariaLabel.includes('Gültigkeit umschalten'),'Bewertung ist ein beschrifteter nativer Umschaltbutton');
    table.scrollLeft=240;rating.focus();rating.onclick();h.tick();
    assert(host.document.activeElement===byId(host.root,id)&&byId(host.root,'overview-scroll').scrollLeft===240,'Tastaturfokus und horizontales Scrollen bleiben nach Änderung erhalten');
    assert(byId(host.root,id).ariaPressed==='false'&&json(byId(host.root,id)).includes('Ungültig'),'Kreuz, Text und Tastaturzustand wechseln gemeinsam');
    assert(json(guest.root).includes('Ungültig')&&json(guest.root).includes('9/10 gültig'),'Ungültig-Markierung und neue Anzahl werden synchronisiert');
    send(host,'score');h.tick();
    const winners=byId(host.root,'winners');
    assert(byClass(winners,'winner').length>=3&&byClass(winners,'winner').every(w=>json(w).includes('10/10 gültig')&&json(w).includes('+1 Punkt')),'Alle Gewinner gleichwertig mit korrektem Ergebnis');
    assert(winners.className.includes('winners-enter'),'Gewinneranimation beim ersten Ergebnis');
    send(host,'view',{k:1});h.tick();
    assert(!byId(host.root,'winners').className.includes('winners-enter')&&host.storage.get('qm-seen-winners').includes(g.id),'Kein erneutes Abspielen bei Auswertungswechsel oder erneutem Laden');
  });

  test('Auswertung ohne Gewinner erklärt fehlende Punkte',()=>{
    const h=harness(),{host,guest}=h.room();send(host,'settings',{length:3,seconds:0});send(host,'start');h.tick();
    for(let i=0;i<3;i++){send(host,'submit',{skip:true});send(guest,'submit',{skip:true});h.tick()}
    send(host,'score');h.tick();
    const summary=byId(guest.root,'winners');
    assert(json(summary).includes('Niemand hat einen Zettel mit 3/3 gültigen Antworten')&&!json(summary).includes('+1 Punkt')&&!summary.className.includes('winners-enter'),'Punktregel bei vollständig leeren Zetteln klar, ohne Gewinneranimation');
  });

  test('Punktevergabe synchronisiert die reduzierte, schreibgeschützte Ergebnisansicht',()=>{
    const h=harness(),{host,guest}=h.room();
    const third=h.browser();third.app.form('Dritter Gast',host.app.code);third.app.joinRoom();h.tick();
    send(host,'settings',{length:3,seconds:0});send(host,'start');h.tick();
    for(let k=0;k<3;k++){
      if(k===0)send(host,'submit',{skip:true});else submit(host,'Host '+k);
      submit(guest,'Gast '+k);submit(third,'Dritter '+k);h.tick();
    }
    const g=host.app.state.game;
    assert(!byId(guest.root,'round-result')&&byId(host.root,'review-next'),'Vor der Punktevergabe bleibt die detaillierte Auswertung sichtbar');
    byId(host.root,'rating-table-1-0').onclick();h.tick();
    const sheets=json(host.app.state.sheets),lastView=g.view;
    guest.disconnect();h.tick();
    host.document.scrollingElement.scrollTop=500;
    button(host.root,'Punkte vergeben').onclick();h.tick();
    assert(g.scored&&!byId(guest.root,'round-result')&&byId(third.root,'round-result'),'Verbundene Geräte wechseln mit der bestätigten Punktevergabe');
    assert(host.document.scrollingElement.scrollTop===0&&host.document.activeElement.id==='winners','Die Ansicht beginnt beim Rundenergebnis');
    guest.app.form('Gast nach Wiederverbindung',host.app.code);
    guest.reconnect();h.tick();
    for(const browser of [host,guest,third]){
      const result=byId(browser.root,'round-result');
      assert(result===browser.root.children[0]&&result.children.length===2&&result.children[0].id==='winners','Nur Rundenergebnis und Gesamtübersicht bleiben sichtbar');
      const table=byId(result,'overview-scroll');
      const ratings=byClass(table,'rating');
      assert(ratings.length===9&&ratings.every(rating=>rating.tag==='div'&&!rating.onclick),'Alle neun Felder bleiben lesbar und lassen sich nicht bewerten');
      assert(json(table).includes('✓')&&json(table).includes('✕')&&json(table).includes('Unbeantwortet')&&json(table).includes('/3 gültig'),'Symbole, leere Antworten und Zähler bleiben erhalten');
      assert(!json(table).includes('Gast nach Wiederverbindung'),'Der Name zum Zeitpunkt der Punktevergabe bleibt im Ergebnis erhalten');
      assert(!!button(result,'Neue Runde starten')===(browser===host),'Nur die Spielleitung kann die neue Runde starten');
      assert(['review-back','review-next','score-round','room-settings','leave-room'].every(id=>!byId(result,id)),'Navigation, Punktevergabe und Raumaktionen bleiben ausgeblendet');
    }
    send(host,'tog',{ow:g.order[0],k:1});send(host,'view',{k:2});h.tick();
    assert(json(host.app.state.sheets)===sheets&&g.view===lastView,'Spätere Wertungen und Navigation ändern das Ergebnis nicht');
    const scores=json(g.scores);
    button(host.root,'Neue Runde starten').onclick();h.tick();
    for(const browser of [host,guest,third]){
      assert(!byId(browser.root,'round-result')&&byId(browser.root,'ans')&&browser.app.state.game.phase==='play','Eine neue Runde öffnet die reguläre Spielansicht');
      assert(json(browser.app.state.game.scores)===scores,'Die vergebenen Punkte gelten weiter');
    }
  });

  test('Gespeicherte Ergebnisse sind nach dem Fortsetzen der Spielleitung unverändert lesbar',()=>{
    const h=harness(),{host,guest}=h.room();send(host,'start');h.tick();finish(h,host,guest);
    button(host.root,'Punkte vergeben').onclick();h.tick();
    const expected=json(guest.app.state.sheets),gameId=guest.app.state.game.id;
    host.disconnect();h.tick();
    const resumed=h.browser(host.storage);resumed.app.resume();h.tick();
    assert(resumed.app.state.game.id===gameId&&resumed.app.state.game.scored&&json(resumed.app.state.sheets)===expected,'Lokaler Snapshot enthält dieselben abgeschlossenen Antworten');
    assert(byId(resumed.root,'round-result')&&byId(guest.root,'round-result')&&button(resumed.root,'Neue Runde starten'),'Spielleitung und Gäste sehen weiterhin die Ergebnisansicht');
    assert(byClass(byId(resumed.root,'overview-scroll'),'rating').every(rating=>rating.tag==='div'),'Fortsetzen schaltet keine Bewertung frei');
  });

  test('Spielanleitung auf Startseite und im Warteraum entspricht der Punktevergabe',()=>{
    const h=harness(),host=h.browser();
    const toggle=button(host.root,"Wie funktioniert's?");toggle.focus();toggle.onclick();
    const help=byId(host.root,'help-panel');
    const copy=json(help);
    assert(help.ariaLabel==='Spielanleitung'&&host.document.activeElement.id==='help-toggle','Anleitung öffnet sich ohne Fokusverlust');
    assert(['Raumcode','Anfangsbuchstaben','Pfeilrichtung','Zettel, den du am Ende in der Hand hast','Mehrere Personen können gewinnen','3, 5, 7 oder 10','Zeitlimit','pausiert'].every(word=>copy.includes(word)),
      'Anleitung beschreibt den tatsächlichen Ablauf und die Wertung');
    button(host.root,"Wie funktioniert's?").onclick();
    assert(!byId(host.root,'help-panel')&&byId(host.root,'help-toggle').ariaExpanded==='false','Anleitung bleibt einklappbar');
    host.app.form('Host','');host.app.create();h.tick();
    button(host.root,"Wie funktioniert's?").onclick();
    assert(byId(host.root,'help-panel')&&host.app.state.game.phase==='lobby','Spielanleitung ist auch im Warteraum erreichbar');
  });

  test('Drei Personen reichen sieben Zettelpositionen weiter und erhalten ihre Punkte',()=>{
    const h=harness(),{host,guest}=h.room();
    const third=h.browser();third.app.form('Dritter Gast',host.app.code);third.app.joinRoom();h.tick();
    send(host,'settings',{length:7,seconds:0});send(host,'start');h.tick();
    const {game,sheets}=host.app.state;
    const browsers=[host,guest,third];
    const playerIndex=Object.fromEntries(host.app.state.players.map(p=>[p.id,['Host','Gast','Dritter Gast'].indexOf(p.name)]));
    for(let k=0;k<7;k++){
      browsers.forEach((browser,i)=>submit(browser,`${i} Abgabe ${k}`));h.tick();
    }
    game.order.forEach((id,i)=>assert(sheets[id].a.every((answer,k)=>answer===`${playerIndex[game.order[(i+k)%3]]} Abgabe ${k}`),'Zettelrotation stimmt modulo drei'));
    send(host,'score');h.tick();
    assert(game.winners.length===3&&Object.values(game.scores).every(points=>points===1),'Drei vollständig gültige Zettel ergeben drei Punkte');
  });
}

if(typeof require==='function'){
  const {readFileSync}=require('node:fs');
  const {join}=require('node:path');
  runMultiplayerTests(readFileSync(join(__dirname,'..','index.html'),'utf8'),name=>console.log(`OK ${name}`));
}
