/* Run with node tests/multiplayer.cjs. All browser and MQTT traffic stays in memory. */
function runMultiplayerTests(html, report) {
  const script=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
  const boot=new Function('document','localStorage','matchMedia','mqtt','setTimeout','clearTimeout','crypto','confirm',script+`
    return {create,joinRoom,resume,get state(){return S},get code(){return code},
      form(name,room){nameIn=name;codeIn=room},
      action(t,args){return {t,...args,scope:scope(S.game)}},dispatch};`);

  function assert(condition,message) {
    if(!condition)throw new Error(message);
  }
  const json=JSON.stringify;
  function element(tag) {
    return {tag,children:[],append(...v){this.children.push(...v)},replaceChildren(...v){this.children=v},focus(){}};
  }
  function button(node,label){
    if(node.tag==='button'&&node.children.includes(label))return node;
    return node.children.filter(child=>typeof child==='object').map(child=>button(child,label)).find(Boolean);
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
        const timer=timers.shift();now=timer.time;if(!timer.cancelled)timer.fn();
      }
      now=end;
    }
    function browser(storage=new Map()) {
      const root=element('root');
      let connection;
      const document={getElementById:key=>key==='app'?root:null,createElement:element};
      const localStorage={getItem:key=>storage.get(key),setItem:(key,v)=>storage.set(key,v)};
      const mqtt={connect(url){
        assert(url.startsWith('wss://'),'WebSocket endpoint expected');
        const handlers=new Map(),topics=new Set();
        function deliver(topic,payload){queue(()=>{if(connection.online)handlers.get('message')?.(topic,payload)})}
        connection={online:true,on:(name,fn)=>handlers.set(name,fn),end(){this.online=false},deliver,
          reconnect(){this.online=true;queue(()=>handlers.get('connect')())},
          subscribe(topic,fn){topics.add(topic);queue(()=>fn?.());if(retained.has(topic))deliver(topic,retained.get(topic))},
          publish(topic,payload,opts){if(opts.retain)retained.set(topic,payload);for(const c of clients)if(c.online&&c.topics.has(topic))c.deliver(topic,payload)},topics};
        clients.push(connection);connection.reconnect();return connection;
      }};
      const setTimeout=(fn,delay)=>queue(fn,delay>=1500&&delay<5000?2000:delay);
      const dialog={accept:false,calls:0};
      const app=boot(document,localStorage,()=>({matches:false}),mqtt,setTimeout,t=>{t.cancelled=true},
        {getRandomValues(values){values.fill(++id);return values}},()=>{dialog.calls++;return dialog.accept});
      return {app,root,storage,dialog,disconnect:()=>connection.end(),reconnect:()=>connection.reconnect()};
    }
    function room(categories,withGuest=true) {
      const host=browser(new Map(categories?[['qm-cats2',json(categories)]]:[]));
      host.app.form('Host','');host.app.create();tick();
      const guest=withGuest?browser():null;
      if(guest){guest.app.form('Gast',host.app.code);guest.app.joinRoom();tick(300)}
      return {host,guest};
    }
    return {browser,room,tick};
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
    assert(g.winners.length===1&&Object.values(g.scores)[0]===1&&json(state)===json(guest.app.state),'Punkt nur einmal, beide Ansichten gleich');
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
    assert(json(host.app.state)===json(guest.app.state),'Gast sieht den aktuellen Stand');
    host.disconnect();host.reconnect();h.tick();
    assert(json(host.app.state)===json(guest.app.state),'Spielleitung sendet ihren Stand erneut');
    const old=JSON.parse(host.storage.get('qm-host-S'));
    delete old.game.id;for(const p of old.game.prompts){delete p.id;delete p.revision}
    old.done={host:{r:1,s:0}};host.storage.set('qm-host-S',json(old));
    host.disconnect();const resumed=h.browser(host.storage);resumed.app.resume();h.tick();
    assert(resumed.app.state.game.id&&Object.keys(resumed.app.state.done).length===1,'Alte lokale Abgabe migriert');
    submit(guest,'Danach');h.tick();
    assert(resumed.app.state.game.step===1,'Fortgesetzte Runde schreitet voran');
  });
}

if(typeof require==='function'){
  const {readFileSync}=require('node:fs');
  const {join}=require('node:path');
  runMultiplayerTests(readFileSync(join(__dirname,'..','index.html'),'utf8'),name=>console.log(`OK ${name}`));
}
