import type { BankId, ChoiceItem } from '../types';

/**
 * Aufgabenbanken für Auswahl-Aufgaben. Die Lehrkraft kann diese Aufgaben
 * im Lehrkraft-Bereich bearbeiten, deaktivieren und ergänzen.
 * Regel: Bei Sicherheitsaufgaben ist „richtig“ immer nur die sichere Handlung.
 */

const ALL = [1, 2, 3] as const;

export const BANKS: Record<BankId, ChoiceItem[]> = {
  // ---------------- Station 3: Welche Säge passt? ----------------
  s3: [
    {
      id: 's3-leiste', levels: [...ALL],
      prompt: {
        1: 'Holzleiste gerade kürzen. Welche Säge?',
        2: 'Du willst eine Holzleiste gerade kürzen. Welche Säge nimmst du?',
        3: 'Eine Holzleiste soll mit einem geraden, sauberen Schnitt gekürzt werden. Wähle eine geeignete Säge.',
      },
      visual: { kind: 'pic', id: 'cut-straight' },
      options: [
        { id: 'fein', text: 'Feinsäge', visual: { kind: 'item', id: 'feinsaege' }, correct: true },
        { id: 'laub', text: 'Laubsäge', visual: { kind: 'item', id: 'laubsaege' }, correct: false, feedback: 'Die Laubsäge ist für Kurven in dünnem Holz. Für gerade Schnitte an Leisten gibt es bessere Sägen.' },
        { id: 'japan', text: 'Japansäge', visual: { kind: 'item', id: 'japansaege' }, correct: true },
        { id: 'deku', text: 'Dekupiersäge', visual: { kind: 'item', id: 'dekupiersaege' }, correct: false, feedback: 'Für eine Leiste brauchst du keine Maschine. Eine Handsäge reicht.' },
      ],
      explain: 'Für gerade Schnitte an Leisten passen die Feinsäge oder die Japansäge.',
      reason: {
        prompt: 'Warum passt diese Säge?',
        options: [
          { text: 'Sie hat ein steifes, feines Blatt und sägt gerade.', correct: true },
          { text: 'Sie hat einen großen Bügel für Kurven.', correct: false },
          { text: 'Sie ist elektrisch und deshalb immer besser.', correct: false },
        ],
      },
    },
    {
      id: 's3-form', levels: [...ALL],
      prompt: {
        1: 'Feine Form aus dünnem Holz. Welche Säge?',
        2: 'Mit welcher Säge kannst du eine feine Form aus dünnem Sperrholz aussägen?',
        3: 'Du möchtest eine geschwungene Form aus dünnem Sperrholz herstellen. Wähle ein geeignetes Werkzeug.',
      },
      visual: { kind: 'pic', id: 'cut-fine' },
      options: [
        { id: 'laub', text: 'Laubsäge', visual: { kind: 'item', id: 'laubsaege' }, correct: true },
        { id: 'fein', text: 'Feinsäge', visual: { kind: 'item', id: 'feinsaege' }, correct: false, feedback: 'Die Feinsäge hat ein breites, steifes Blatt. Damit kannst du keine engen Kurven sägen.' },
        { id: 'japan', text: 'Japansäge', visual: { kind: 'item', id: 'japansaege' }, correct: false, feedback: 'Die Japansäge sägt gerade Schnitte. Für feine Kurven ist ihr Blatt zu breit.' },
        { id: 'stich', text: 'Stichsäge', visual: { kind: 'item', id: 'stichsaege' }, correct: false, feedback: 'Die Stichsäge ist für dickere Platten. Für feine Formen in dünnem Sperrholz ist sie zu grob.' },
      ],
      explain: 'Die Laubsäge hat ein sehr dünnes Blatt. Damit sägst du feine Formen und enge Kurven. (Auch die Dekupiersäge kann das – aber nur, wenn die Lehrkraft direkt neben dir steht.)',
      reason: {
        prompt: 'Warum passt die Laubsäge?',
        options: [
          { text: 'Ihr Blatt ist sehr dünn. So kann man enge Kurven sägen.', correct: true },
          { text: 'Sie hat einen Metallrücken für gerade Schnitte.', correct: false },
          { text: 'Sie ist die größte Säge im Werkraum.', correct: false },
        ],
      },
    },
    {
      id: 's3-kurve-dick', levels: [2, 3],
      prompt: {
        1: 'Kurve in dicker Platte.',
        2: 'Eine geschwungene Linie soll in eine dickere Holzplatte gesägt werden. Welche Säge passt?',
        3: 'In eine dickere Holzplatte soll eine geschwungene Linie gesägt werden. Wähle die geeignete Säge.',
      },
      visual: { kind: 'pic', id: 'cut-curve' },
      options: [
        { id: 'stich', text: 'Stichsäge – nur mit Lehrkraft direkt daneben', visual: { kind: 'item', id: 'stichsaege' }, correct: true },
        { id: 'fein', text: 'Feinsäge', visual: { kind: 'item', id: 'feinsaege' }, correct: false, feedback: 'Mit der Feinsäge kannst du keine Kurven sägen.' },
        { id: 'japan', text: 'Japansäge', visual: { kind: 'item', id: 'japansaege' }, correct: false, feedback: 'Die Japansäge macht gerade Schnitte. Kurven gehen damit nicht.' },
        { id: 'laub', text: 'Laubsäge', visual: { kind: 'item', id: 'laubsaege' }, correct: false, feedback: 'Die Laubsäge ist für dünnes Holz. Bei einer dicken Platte bricht das dünne Blatt leicht.' },
      ],
      explain: 'Für Kurven in dickeren Platten nimmt man die Stichsäge. Das Werkstück wird fest eingespannt. In Klasse 5/6 nur, wenn die Lehrkraft direkt neben dir steht.',
      reason: {
        prompt: 'Was ist bei der Stichsäge besonders wichtig?',
        options: [
          { text: 'Nur nach Einweisung und mit Lehrkraft direkt daneben. Werkstück fest einspannen.', correct: true },
          { text: 'Man darf sie allein benutzen, wenn man die App geschafft hat.', correct: false },
          { text: 'Das Werkstück mit der Hand festhalten.', correct: false },
        ],
      },
    },
    {
      id: 's3-sauber', levels: [...ALL],
      prompt: {
        1: 'Gerader, sauberer Schnitt. Welche Säge?',
        2: 'Du brauchst einen geraden, sauberen Schnitt. Welche Säge passt?',
        3: 'Ein sehr feiner, gerader Schnitt ist gefordert. Wähle eine Säge, die beim Ziehen schneidet.',
      },
      visual: { kind: 'pic', id: 'cut-straight' },
      options: [
        { id: 'japan', text: 'Japansäge', visual: { kind: 'item', id: 'japansaege' }, correct: true },
        { id: 'stich', text: 'Stichsäge', visual: { kind: 'item', id: 'stichsaege' }, correct: false, feedback: 'Die Stichsäge macht keinen so feinen, geraden Schnitt.' },
        { id: 'laub', text: 'Laubsäge', visual: { kind: 'item', id: 'laubsaege' }, correct: false, feedback: 'Die Laubsäge ist für Kurven gedacht.' },
        { id: 'fein', text: 'Feinsäge', visual: { kind: 'item', id: 'feinsaege' }, correct: false, feedback: 'Die Feinsäge sägt auch gerade – aber sie schneidet beim Schieben, nicht beim Ziehen.' },
      ],
      explain: 'Die Japansäge schneidet beim Ziehen. Ihr dünnes Blatt macht einen feinen, geraden Schnitt. Auch die Feinsäge sägt gerade – sie schneidet aber beim Schieben.',
      reason: {
        prompt: 'Warum schneidet die Japansäge so fein?',
        options: [
          { text: 'Sie wird gezogen. So bleibt das dünne Blatt gerade und knickt nicht.', correct: true },
          { text: 'Sie hat einen großen Bügel.', correct: false },
          { text: 'Sie hat einen Motor.', correct: false },
        ],
      },
    },
  ],

  // ---------------- Station 10: Grob oder fein? ----------------
  s10: [
    {
      id: 's10-grob', levels: [...ALL],
      prompt: { 1: 'Tippe auf das grobe Papier.', 2: 'Welches Schleifpapier ist grob?', 3: 'Welches Schleifpapier trägt am meisten Holz ab?' },
      options: [
        { id: 'p80', text: 'P80 – grob', visual: { kind: 'paper', grit: 80 }, correct: true },
        { id: 'p180', text: 'P180 – fein', visual: { kind: 'paper', grit: 180 }, correct: false, feedback: 'Hier sind die Körner klein. Das Papier ist fein.' },
        { id: 'p120', text: 'P120 – mittel', visual: { kind: 'paper', grit: 120 }, correct: false, feedback: 'P120 ist mittel. Es gibt ein gröberes Papier.' },
      ],
      explain: 'Grobes Papier hat große Körner. Es trägt viel Holz ab.',
      reason: {
        prompt: 'Woran erkennst du grobes Schleifpapier?',
        options: [
          { text: 'Große Körner und eine kleine Zahl (P80).', correct: true },
          { text: 'Kleine Körner und eine große Zahl.', correct: false },
          { text: 'An der Farbe des Papiers.', correct: false },
        ],
      },
    },
    {
      id: 's10-fein', levels: [...ALL],
      prompt: { 1: 'Tippe auf das feine Papier.', 2: 'Welches Papier macht das Holz ganz glatt?', 3: 'Mit welchem Papier schleifst du zum Schluss, damit die Oberfläche glatt wird?' },
      options: [
        { id: 'p180', text: 'P180 – fein', visual: { kind: 'paper', grit: 180 }, correct: true },
        { id: 'p60', text: 'P60 – sehr grob', visual: { kind: 'paper', grit: 60 }, correct: false, feedback: 'Das ist sehr grobes Papier. Es macht Kratzer.' },
        { id: 'p80', text: 'P80 – grob', visual: { kind: 'paper', grit: 80 }, correct: false, feedback: 'P80 ist grob. Damit fängst du an.' },
      ],
      explain: 'Feines Papier hat kleine Körner. Es macht die Oberfläche glatt.',
      reason: {
        prompt: 'Warum schleifst du zum Schluss fein?',
        options: [
          { text: 'Feines Papier entfernt die Kratzer vom groben Papier.', correct: true },
          { text: 'Feines Papier trägt am meisten Holz ab.', correct: false },
          { text: 'Das ist egal.', correct: false },
        ],
      },
    },
    {
      id: 's10-start', levels: [...ALL],
      prompt: { 1: 'Womit fängst du an?', 2: 'Mit welchem Schleifpapier fängst du an?', 3: 'Das Holz ist sehr rau und hat Splitter. Mit welcher Körnung beginnst du?' },
      options: [
        { id: 'p80', text: 'Grob (P80)', visual: { kind: 'paper', grit: 80 }, correct: true },
        { id: 'p240', text: 'Sehr fein (P240)', visual: { kind: 'paper', grit: 240 }, correct: false, feedback: 'Mit feinem Papier dauert es sehr lange. Du fängst grob an.' },
        { id: 'p180', text: 'Fein (P180)', visual: { kind: 'paper', grit: 180 }, correct: false, feedback: 'Fein kommt am Ende. Zuerst grob.' },
      ],
      explain: 'Du fängst mit grobem Papier an. Danach nimmst du feines Papier.',
    },
    {
      id: 's10-zahl', levels: [2, 3],
      prompt: { 1: 'Welche Zahl ist grob?', 2: 'Auf dem Papier steht eine Zahl. Welche Zahl bedeutet grob?', 3: 'Ordne richtig zu: Welche Körnung ist am gröbsten?' },
      options: [
        { id: 'p40', text: 'P40', visual: { kind: 'paper', grit: 40 }, correct: true },
        { id: 'p120', text: 'P120', visual: { kind: 'paper', grit: 120 }, correct: false, feedback: 'P120 ist mittel.' },
        { id: 'p240', text: 'P240', visual: { kind: 'paper', grit: 240 }, correct: false, feedback: 'Eine große Zahl bedeutet feines Papier.' },
      ],
      explain: 'Je kleiner die Zahl, desto gröber das Papier. P40 ist sehr grob, P240 ist fein.',
      reason: {
        prompt: 'Was bedeutet die Zahl auf dem Schleifpapier?',
        options: [
          { text: 'Kleine Zahl = große Körner = grob.', correct: true },
          { text: 'Große Zahl = große Körner = grob.', correct: false },
          { text: 'Die Zahl ist der Preis.', correct: false },
        ],
      },
    },
  ],

  // ---------------- Station 14: Was ist richtig? (Sicherheit) ----------------
  s14: [
    {
      id: 's14-kaputt', levels: [...ALL],
      prompt: { 1: 'Die Säge ist kaputt. Was tust du?', 2: 'Du bemerkst, dass eine Säge beschädigt ist. Was machst du?', 3: 'Das Sägeblatt ist verbogen und ein Zahn fehlt. Wie handelst du richtig?' },
      visual: { kind: 'emoji', e: '🪚💥' },
      options: [
        { id: 'melden', text: 'Säge weglegen und der Lehrkraft zeigen', visual: { kind: 'emoji', e: '🙋‍♀️👩‍🏫' }, correct: true },
        { id: 'weiter', text: 'Trotzdem weitersägen', visual: { kind: 'emoji', e: '🪚😬' }, correct: false, feedback: 'Mit einer kaputten Säge kannst du dich verletzen.' },
        { id: 'kleben', text: 'Selbst mit Klebeband reparieren', visual: { kind: 'emoji', e: '🩹🪚' }, correct: false, feedback: 'Reparaturen macht nur die Lehrkraft.' },
        { id: 'zurueck', text: 'Heimlich zurück ins Regal hängen', visual: { kind: 'emoji', e: '🤫🧰' }, correct: false, feedback: 'Dann verletzt sich vielleicht jemand anderes.' },
      ],
      explain: 'Beschädigte Werkzeuge nicht benutzen. Sofort der Lehrkraft melden.',
      reason: {
        prompt: 'Warum meldest du die Säge?',
        options: [
          { text: 'Damit sich niemand verletzt und die Säge repariert oder ersetzt wird.', correct: true },
          { text: 'Damit ich eine neue Säge bekomme und schneller fertig bin.', correct: false },
          { text: 'Das muss man nicht melden.', correct: false },
        ],
      },
    },
    {
      id: 's14-haare', levels: [...ALL],
      prompt: { 1: 'Lange Haare. Was ist richtig?', 2: 'Du hast lange Haare und willst arbeiten. Was ist richtig?', 3: 'Vor der Arbeit an der Dekupiersäge: Was tust du mit langen Haaren und weiter Kleidung?' },
      visual: { kind: 'emoji', e: '💇' },
      options: [
        { id: 'zopf', text: 'Haare zusammenbinden', visual: { kind: 'emoji', e: '👱‍♀️➡️🎀' }, correct: true },
        { id: 'offen', text: 'Haare offen lassen', visual: { kind: 'emoji', e: '💁‍♀️' }, correct: false, feedback: 'Offene Haare können sich in Maschinen verfangen.' },
        { id: 'muetze', text: 'Schal umbinden, damit es warm ist', visual: { kind: 'emoji', e: '🧣' }, correct: false, feedback: 'Schals und weite Kleidung können sich verfangen. Kleidung soll eng anliegen.' },
      ],
      explain: 'Lange Haare zusammenbinden. Eng anliegende Kleidung tragen, keine Schals.',
    },
    {
      id: 's14-spaene', levels: [...ALL],
      prompt: { 1: 'Späne an der Maschine. Was tust du?', 2: 'An der Dekupiersäge liegen Späne. Wie entfernst du sie?', 3: 'Späne liegen am Sägeblatt der Dekupiersäge. Beschreibe das richtige Vorgehen.' },
      visual: { kind: 'item', id: 'dekupiersaege' },
      options: [
        { id: 'aus', text: 'Warten, bis die Maschine steht. Dann mit Pinsel oder Handfeger', visual: { kind: 'emoji', e: '⏹️🧹' }, correct: true },
        { id: 'hand', text: 'Mit der Hand wegwischen, während sie läuft', visual: { kind: 'emoji', e: '✋⚡' }, correct: false, feedback: 'Niemals an eine laufende Maschine greifen!' },
        { id: 'pusten', text: 'Wegpusten', visual: { kind: 'emoji', e: '😮‍💨' }, correct: false, feedback: 'Pusten wirbelt Staub auf. Staub kommt in Augen und Lunge.' },
      ],
      explain: 'Erst muss die Maschine stillstehen. Dann Späne mit Pinsel oder Handfeger entfernen.',
      reason: {
        prompt: 'Warum wartest du, bis die Maschine steht?',
        options: [
          { text: 'Ein laufendes Sägeblatt kann die Hand schwer verletzen.', correct: true },
          { text: 'Damit die Späne abkühlen.', correct: false },
          { text: 'Damit die Lehrkraft nicht schimpft.', correct: false },
        ],
      },
    },
    {
      id: 's14-staub', levels: [...ALL],
      prompt: { 1: 'Staub auf der Werkbank. Was tust du?', 2: 'Nach dem Schleifen liegt viel Holzstaub auf der Werkbank. Was machst du?', 3: 'Feiner Schleifstaub liegt auf der Werkbank. Wie entfernst du ihn sachgerecht?' },
      visual: { kind: 'emoji', e: '🌫️' },
      options: [
        { id: 'feger', text: 'Mit Handfeger oder Sauger entfernen', visual: { kind: 'item', id: 'handfeger' }, correct: true },
        { id: 'pusten', text: 'Wegpusten', visual: { kind: 'emoji', e: '😮‍💨' }, correct: false, feedback: 'Pusten wirbelt Staub auf. Er kommt in Augen und Lunge.' },
        { id: 'aermel', text: 'Mit dem Ärmel wegwischen', visual: { kind: 'emoji', e: '👕💨' }, correct: false, feedback: 'Dabei fliegt Staub herum, und Splitter können in die Haut gehen.' },
      ],
      explain: 'Holzstaub nicht aufwirbeln. Mit Handfeger, Schaufel oder Sauger entfernen.',
    },
    {
      id: 's14-einweisung', levels: [...ALL],
      prompt: { 1: 'Du willst die Stichsäge benutzen. Was ist richtig?', 2: 'Du möchtest die elektrische Stichsäge benutzen. Du hattest noch keine Einweisung. Was tust du?', 3: 'Ein Mitschüler sagt: „Ich zeig dir schnell die Stichsäge.“ Die Lehrkraft ist im Nebenraum. Was ist richtig?' },
      visual: { kind: 'item', id: 'stichsaege' },
      options: [
        { id: 'fragen', text: 'Lehrkraft fragen. Nur mit Einweisung und mit Lehrkraft direkt daneben', visual: { kind: 'emoji', e: '👩‍🏫✅' }, correct: true },
        { id: 'probieren', text: 'Einfach ausprobieren', visual: { kind: 'emoji', e: '🤷⚡' }, correct: false, feedback: 'Ohne Einweisung weißt du nicht, wie die Maschine sicher funktioniert.' },
        { id: 'mitschueler', text: 'Ein Mitschüler erklärt es', visual: { kind: 'emoji', e: '🧒🗣️' }, correct: false, feedback: 'Die Einweisung macht die Lehrkraft. Sie muss direkt neben dir stehen.' },
        { id: 'app', text: 'Ich habe es in der App geübt, also darf ich', visual: { kind: 'emoji', e: '📱✔️' }, correct: false, feedback: 'Die App ist nur Übung. Sie ist keine Erlaubnis für echte Maschinen.' },
      ],
      explain: 'Elektrische Sägen nur nach Einweisung. In Klasse 5/6 steht die Lehrkraft direkt neben dir. Die App ersetzt keine Einweisung.',
      reason: {
        prompt: 'Warum muss die Lehrkraft direkt daneben stehen?',
        options: [
          { text: 'Sie kann sofort helfen oder die Maschine ausschalten.', correct: true },
          { text: 'Damit sie die Note geben kann.', correct: false },
          { text: 'Das ist nur eine Empfehlung.', correct: false },
        ],
      },
    },
    {
      id: 's14-wackelt', levels: [...ALL],
      prompt: { 1: 'Das Holz wackelt. Was tust du?', 2: 'Beim Sägen wackelt dein Werkstück. Was machst du?', 3: 'Dein Werkstück rutscht beim Sägen. Wie sicherst du es richtig?' },
      visual: { kind: 'pic', id: 'board-loose' },
      options: [
        { id: 'zwinge', text: 'Mit Schraubzwinge festmachen', visual: { kind: 'item', id: 'schraubzwinge' }, correct: true },
        { id: 'hand', text: 'Mit der Hand festhalten', visual: { kind: 'emoji', e: '✋🪵' }, correct: false, feedback: 'Die Hand ist zu nah am Sägeblatt. Das Holz kann trotzdem rutschen.' },
        { id: 'freund', text: 'Ein Freund hält das Holz', visual: { kind: 'emoji', e: '🧒✋' }, correct: false, feedback: 'Dann ist die Hand deines Freundes in Gefahr.' },
      ],
      explain: 'Werkstücke immer fest einspannen: mit Schraubzwinge oder Schraubstock.',
    },
    {
      id: 's14-tasche', levels: [...ALL],
      prompt: { 1: 'Deine Tasche. Wohin?', 2: 'Wohin kommt deine Schultasche im Werkraum?', 3: 'Warum gehören Taschen nicht in den Laufweg und wohin kommen sie?' },
      visual: { kind: 'emoji', e: '🎒' },
      options: [
        { id: 'platz', text: 'An den Taschenplatz, weg vom Weg', visual: { kind: 'emoji', e: '🎒➡️🗄️' }, correct: true },
        { id: 'boden', text: 'Auf den Boden neben die Werkbank', visual: { kind: 'emoji', e: '🎒⬇️' }, correct: false, feedback: 'Dort kann jemand stolpern.' },
        { id: 'bank', text: 'Auf die Werkbank', visual: { kind: 'emoji', e: '🎒🪵' }, correct: false, feedback: 'Die Werkbank muss frei sein zum Arbeiten.' },
      ],
      explain: 'Wege und Arbeitsplätze freihalten. Taschen kommen an ihren Platz – Stolpergefahr!',
    },
    {
      id: 's14-betreten', levels: [...ALL],
      prompt: { 1: 'Der Werkraum ist offen. Darfst du rein?', 2: 'Die Tür zum Werkraum ist offen, aber die Lehrkraft ist noch nicht da. Was tust du?', 3: 'Die Werkraumtür steht offen, die Lehrkraft fehlt noch. Wie verhältst du dich?' },
      visual: { kind: 'emoji', e: '🚪' },
      options: [
        { id: 'warten', text: 'Draußen warten, bis die Lehrkraft da ist', visual: { kind: 'emoji', e: '🧍⏳' }, correct: true },
        { id: 'rein', text: 'Schon mal reingehen und anfangen', visual: { kind: 'emoji', e: '🏃🪚' }, correct: false, feedback: 'Den Werkraum betrittst du nur mit Erlaubnis.' },
      ],
      explain: 'Den Werkraum nur mit Erlaubnis und unter Aufsicht betreten.',
    },
    {
      id: 's14-hand', levels: [...ALL],
      prompt: { 1: 'Wo ist deine Hand beim Sägen?', 2: 'Wo ist deine freie Hand beim Sägen?', 3: 'Welche Haltung der freien Hand ist beim Sägen sicher?' },
      options: [
        { id: 'weg', text: 'Weit weg vom Sägeblatt', visual: { kind: 'pic', id: 'hand-safe' }, correct: true },
        { id: 'nah', text: 'Direkt vor dem Sägeblatt', visual: { kind: 'pic', id: 'hand-unsafe' }, correct: false, feedback: 'Rutscht die Säge ab, triffst du deine Hand.' },
      ],
      explain: 'Hände weg vom Sägeblatt und von Gefahrenbereichen.',
    },
    {
      id: 's14-fertig', levels: [...ALL],
      prompt: { 1: 'Fertig! Was tust du jetzt?', 2: 'Du bist mit dem Sägen fertig. Was machst du mit der Säge?', 3: 'Die Arbeit ist beendet. Was gehört zu einem sicheren Abschluss?' },
      visual: { kind: 'emoji', e: '✅' },
      options: [
        { id: 'aufraeumen', text: 'Säge sicher ins Regal hängen und aufräumen', visual: { kind: 'emoji', e: '🧰🧹' }, correct: true },
        { id: 'liegen', text: 'Säge auf der Werkbank liegen lassen', visual: { kind: 'emoji', e: '🪚🪵' }, correct: false, feedback: 'Jemand kann sich an den Zähnen verletzen.' },
        { id: 'boden', text: 'Säge auf den Boden legen', visual: { kind: 'emoji', e: '🪚⬇️' }, correct: false, feedback: 'Auf dem Boden ist sie eine Stolper- und Schnittgefahr.' },
      ],
      explain: 'Werkzeuge nach der Arbeit sicher ablegen und den Werkraum aufräumen.',
    },
    {
      id: 's14-brille', levels: [2, 3],
      prompt: { 1: 'Schutzbrille?', 2: 'Du arbeitest mit der Lehrkraft an der Dekupiersäge. Was brauchst du?', 3: 'Welche Schutzausrüstung passt zur Arbeit an der Dekupiersäge?' },
      visual: { kind: 'item', id: 'dekupiersaege' },
      options: [
        { id: 'brille', text: 'Schutzbrille aufsetzen', visual: { kind: 'item', id: 'schutzbrille' }, correct: true },
        { id: 'handschuh', text: 'Dicke Handschuhe anziehen', visual: { kind: 'emoji', e: '🧤' }, correct: false, feedback: 'Handschuhe können vom Sägeblatt erfasst werden. An dieser Maschine keine Handschuhe!' },
        { id: 'nichts', text: 'Nichts – geht ja schnell', visual: { kind: 'emoji', e: '🤷' }, correct: false, feedback: 'Späne können in die Augen fliegen.' },
      ],
      explain: 'An Maschinen schützt die Schutzbrille die Augen. Handschuhe können sich am Sägeblatt verfangen.',
    },
    {
      id: 's14-verletzt', levels: [...ALL],
      prompt: { 1: 'Jemand hat sich geschnitten. Was tust du?', 2: 'Ein Kind hat sich in den Finger geschnitten. Was machst du?', 3: 'Eine Mitschülerin blutet am Finger. Was ist zuerst richtig?' },
      visual: { kind: 'emoji', e: '🩸' },
      options: [
        { id: 'lehrkraft', text: 'Sofort die Lehrkraft holen', visual: { kind: 'emoji', e: '📣👩‍🏫' }, correct: true },
        { id: 'weiter', text: 'Weiterarbeiten', visual: { kind: 'emoji', e: '🙈' }, correct: false, feedback: 'Hilfe holen ist wichtig.' },
        { id: 'selbst', text: 'Selbst etwas aus dem Erste-Hilfe-Kasten nehmen, ohne Bescheid zu sagen', visual: { kind: 'emoji', e: '🩹🤫' }, correct: false, feedback: 'Zuerst die Lehrkraft holen. Sie hilft und entscheidet.' },
      ],
      explain: 'Bei Verletzungen sofort die Lehrkraft holen. Der Erste-Hilfe-Kasten hängt an der Wand.',
    },
  ],
};

export const BANK_NAMES: Record<BankId, string> = {
  s3: 'Station 3 – Welche Säge passt?',
  s10: 'Station 10 – Grob oder fein?',
  s14: 'Station 14 – Sicherheit: Was ist richtig?',
};
