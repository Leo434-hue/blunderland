import type { Text } from '../lib/i18n';

export type BotEvent = 'greet' | 'playerBlunder' | 'botGood' | 'botBlunder' | 'check' | 'botWins' | 'botLoses' | 'draw';

export interface Bot {
  id: string;
  name: string;
  emoji: string;
  color: string;
  elo: number;
  friend?: boolean;
  bio: Text;
  /** Suchtiefe der Engine */
  depth: number;
  /** wie viele Kandidatenzüge die Engine anschaut */
  multipv: number;
  /** Wahrscheinlichkeit für einen zufälligen (meist schlechten) Zug */
  blunder: number;
  /** "Unschärfe" bei der Auswahl zwischen Kandidaten (in Gewinn-%-Punkten) */
  temperature: number;
  /** Chance, dass der Bot tiefer rechnet und den besten Zug spielt */
  sharpChance: number;
  sharpDepth: number;
  /** Bevorzugt Schlagzüge/Schachgebote/Opfer */
  aggression: number;
  /** Bevorzugt Bauernzüge */
  pawnLove?: number;
  /** Bedenkzeit in ms [min, max] */
  think: [number, number];
  lines: Partial<Record<BotEvent, Text[]>>;
}

const L = (de: string, en: string): Text => ({ de, en });

export const BOTS: Bot[] = [
  {
    id: 'walter',
    name: 'Wobbly Walter',
    emoji: '🐣',
    color: '#ffe08a',
    elo: 400,
    bio: L('Walter hat gestern gelernt, wie der Springer zieht. Glaubt er jedenfalls.', 'Walter learned how the knight moves yesterday. At least he thinks so.'),
    depth: 3, multipv: 6, blunder: 0.38, temperature: 30, sharpChance: 0, sharpDepth: 0, aggression: 0, think: [600, 1500],
    lines: {
      greet: [L('Hallo! Welche Figur war nochmal der König?', 'Hi! Which one was the king again?'), L('Ich hab ein gutes Gefühl heute!', 'I have a good feeling about today!')],
      playerBlunder: [L('Oh, darf ich das nehmen? Danke!', 'Oh, can I take that? Thanks!')],
      botGood: [L('Hab ich das gerade absichtlich gemacht? Ja. Ja, hab ich.', 'Did I do that on purpose? Yes. Yes, I did.')],
      botBlunder: [L('Hoppla. Die Figur wollte eh in Rente.', 'Whoops. That piece wanted to retire anyway.'), L('Ist das schlimm? Sieht schlimm aus.', 'Is that bad? Looks bad.')],
      check: [L('Schach! Sagt man das so?', 'Check! Is that how you say it?')],
      botWins: [L('ICH HAB GEWONNEN?! Ich muss das meiner Oma erzählen!', 'I WON?! I need to tell my grandma!')],
      botLoses: [L('Gut gespielt! Ich übe weiter. Versprochen.', 'Well played! I will keep practicing. Promise.')],
      draw: [L('Unentschieden ist wie gewinnen, oder?', 'A draw is like winning, right?')],
    },
  },
  {
    id: 'patty',
    name: 'Pawn Star Patty',
    emoji: '🎸',
    color: '#ffb3c7',
    elo: 600,
    bio: L('Rockstar am Brett. Schiebt Bauern, als gäbe es kein Morgen.', 'A rock star at the board. Pushes pawns like there is no tomorrow.'),
    depth: 4, multipv: 6, blunder: 0.25, temperature: 20, sharpChance: 0, sharpDepth: 0, aggression: 0.5, pawnLove: 6, think: [500, 1400],
    lines: {
      greet: [L('Bereit für ein Bauern-Konzert? 🎸', 'Ready for a pawn concert? 🎸'), L('Bauern sind die wahren Stars!', 'Pawns are the real stars!')],
      playerBlunder: [L('Das war schief! Ich nehm das mal mit.', 'That was off-key! I will take it.')],
      botGood: [L('Rock on! 🤘', 'Rock on! 🤘'), L('Das war ein Solo!', 'That was a solo!')],
      botBlunder: [L('Falscher Akkord… passiert den Besten.', 'Wrong chord… happens to the best.')],
      check: [L('Schach! Zugabe! Zugabe!', 'Check! Encore! Encore!')],
      botWins: [L('Und der Saal tobt! Danke, Blunderland!', 'And the crowd goes wild! Thank you, Blunderland!')],
      botLoses: [L('Du hast die Bühne gerockt. Respekt!', 'You rocked the stage. Respect!')],
      draw: [L('Unentschieden – wie ein Duett.', 'A draw – like a duet.')],
    },
  },
  {
    id: 'hangs',
    name: 'Sir Hangs-a-Lot',
    emoji: '🤴',
    color: '#c7d2fe',
    elo: 800,
    bio: L('Ein edler Ritter mit großem Herz – und Figuren, die gern ungedeckt herumstehen.', 'A noble knight with a big heart – and pieces that love standing around undefended.'),
    depth: 5, multipv: 6, blunder: 0.17, temperature: 14, sharpChance: 0.03, sharpDepth: 8, aggression: 0.3, think: [700, 1800],
    lines: {
      greet: [L('Seid gegrüßt! Möge die bessere Figurenstellung gewinnen.', 'Greetings! May the better position win.')],
      playerBlunder: [L('Ein Geschenk? Wie überaus großzügig!', 'A gift? How very generous!')],
      botGood: [L('Für König und Vaterland!', 'For king and country!')],
      botBlunder: [L('Meine Dame… äh… sie macht nur einen Ausflug.', 'My queen… uh… she is just on a little trip.'), L('Das war eine taktische Spende.', 'That was a tactical donation.')],
      check: [L('Schach, edler Herr!', 'Check, noble sir!')],
      botWins: [L('Der Sieg gehört dem Hause Hangs-a-Lot!', 'Victory belongs to the House of Hangs-a-Lot!')],
      botLoses: [L('Ich ziehe mich ehrenvoll zurück.', 'I retreat with honor.')],
      draw: [L('Ein ehrenhaftes Remis.', 'An honorable draw.')],
    },
  },
  {
    id: 'luca',
    name: 'Luca',
    emoji: '⚡',
    color: '#fde68a',
    elo: 900,
    friend: true,
    bio: L('Zieht schneller, als du gucken kannst. Patzt öfter mal – haut aber auch gute Züge raus. Easy going.', 'Moves faster than you can blink. Blunders now and then – but also plays some good moves. Easy going.'),
    depth: 6, multipv: 6, blunder: 0.14, temperature: 10, sharpChance: 0.15, sharpDepth: 12, aggression: 0.4, think: [250, 900],
    lines: {
      greet: [L('Easy going. Los geht’s!', 'Easy going. Let’s go!'), L('Mach schnell, ich hab nicht ewig Zeit!', 'Be quick, I don’t have all day!')],
      playerBlunder: [L('Boah, das war ja einfach.', 'Wow, that was easy.'), L('Jetzt hab ich dich.', 'Now I’ve got you.'), L('Zu easy!', 'Too easy!')],
      botGood: [L('Jetzt hab ich dich.', 'Now I’ve got you.'), L('Das läuft heute.', 'It’s going great today.'), L('Easy going.', 'Easy going.')],
      botBlunder: [L('Easy going, das hol ich mir zurück.', 'Easy going, I’ll win that back.'), L('Egal, war eh geplant.', 'Whatever, that was the plan anyway.')],
      check: [L('Schach! Jetzt hab ich dich.', 'Check! Now I’ve got you.')],
      botWins: [L('Boah, das war ja einfach. Nochmal?', 'Wow, that was easy. Again?'), L('Easy going. GG!', 'Easy going. GG!')],
      botLoses: [L('Okay okay, Glück gehabt. Revanche, sofort!', 'Okay okay, lucky. Rematch, now!')],
      draw: [L('Remis? Na gut, easy going.', 'Draw? Fine, easy going.')],
    },
  },
  {
    id: 'leo',
    name: 'Leo',
    emoji: '🧠',
    color: '#bbf7d0',
    elo: 950,
    friend: true,
    bio: L('Denkt lange nach. Patzt manchmal – und dann kommt plötzlich ein brillanter Zug aus dem Nichts.', 'Thinks for a long time. Blunders sometimes – and then suddenly a brilliant move appears out of nowhere.'),
    depth: 7, multipv: 6, blunder: 0.09, temperature: 8, sharpChance: 0.13, sharpDepth: 16, aggression: 0.6, think: [3000, 7500],
    lines: {
      greet: [L('Hmm… lass mich kurz nachdenken. Okay, los.', 'Hmm… let me think for a second. Okay, go.')],
      playerBlunder: [L('Hmm… das hast du nicht zu Ende gedacht, oder?', 'Hmm… you didn’t think that through, did you?')],
      botGood: [L('Das hast du nicht kommen sehen.', 'You didn’t see that coming.'), L('Lange gerechnet. Hat sich gelohnt.', 'Calculated for a long time. Worth it.')],
      botBlunder: [L('Moment… nein… das war nicht der Plan.', 'Wait… no… that wasn’t the plan.'), L('Hmm. Zu lange gedacht und trotzdem falsch.', 'Hmm. Thought too long and still got it wrong.')],
      check: [L('Schach. Alles berechnet.', 'Check. All calculated.')],
      botWins: [L('Geduld zahlt sich aus.', 'Patience pays off.')],
      botLoses: [L('Hmm… gut gespielt. Ich muss das nochmal durchrechnen.', 'Hmm… well played. I need to recalculate that.')],
      draw: [L('Remis. Ausgeglichen bis zum Schluss.', 'Draw. Balanced to the end.')],
    },
  },
  {
    id: 'captain',
    name: 'Captain Blunder',
    emoji: '🏴‍☠️',
    color: '#fecaca',
    elo: 1000,
    bio: L('Der berüchtigtste Pirat von Blunderland. Segelt direkt auf jede Taktik zu – manchmal auch hinein.', 'The most notorious pirate in Blunderland. Sails straight at every tactic – sometimes right into it.'),
    depth: 7, multipv: 6, blunder: 0.1, temperature: 8, sharpChance: 0.05, sharpDepth: 12, aggression: 0.8, think: [800, 2200],
    lines: {
      greet: [L('Arrr! Gib mir deine Dame und niemand wird verletzt!', 'Arrr! Hand over your queen and nobody gets hurt!')],
      playerBlunder: [L('Arrr, Beute! 💰', 'Arrr, loot! 💰'), L('Ein Schatz liegt einfach so herum!', 'Treasure just lying around!')],
      botGood: [L('Volle Breitseite!', 'Full broadside!')],
      botBlunder: [L('Das… war ein Ablenkungsmanöver. Arrr.', 'That… was a diversion. Arrr.'), L('Mann über Bord!', 'Man overboard!')],
      check: [L('Schach! Die Planke wartet!', 'Check! Walk the plank!')],
      botWins: [L('Die Schatzkiste gehört mir! Yo-ho-ho!', 'The treasure chest is mine! Yo-ho-ho!')],
      botLoses: [L('Arrr… du bist ein würdiger Kapitän.', 'Arrr… you are a worthy captain.')],
      draw: [L('Unentschieden – wir teilen die Beute.', 'A draw – we split the loot.')],
    },
  },
  {
    id: 'gertrude',
    name: 'Gambit Gertrude',
    emoji: '👵',
    color: '#ddd6fe',
    elo: 1250,
    bio: L('Strickt im Park und opfert Bauern, als wären es Kekse. Unterschätze sie nie.', 'Knits in the park and sacrifices pawns like cookies. Never underestimate her.'),
    depth: 9, multipv: 6, blunder: 0.05, temperature: 5, sharpChance: 0.08, sharpDepth: 14, aggression: 1.4, think: [1000, 2800],
    lines: {
      greet: [L('Ach, wie schön, Besuch! Magst du einen Keks? Oder einen Bauern?', 'Oh how lovely, a visitor! Would you like a cookie? Or a pawn?')],
      playerBlunder: [L('Ach Schätzchen, das war nicht so gut.', 'Oh dear, that wasn’t very good.')],
      botGood: [L('Früher haben wir noch richtig angegriffen!', 'Back in my day we really attacked!'), L('Ein kleines Opfer für den guten Zweck.', 'A little sacrifice for a good cause.')],
      botBlunder: [L('Oh, meine Brille… wo ist meine Brille?', 'Oh, my glasses… where are my glasses?')],
      check: [L('Schach, mein Lieber!', 'Check, dear!')],
      botWins: [L('Das war schön! Komm bald wieder, ich backe was.', 'That was nice! Come back soon, I’ll bake something.')],
      botLoses: [L('Gut gemacht! Du bekommst den größten Keks.', 'Well done! You get the biggest cookie.')],
      draw: [L('Unentschieden. Dann gibt’s Kekse für beide!', 'A draw. Cookies for both of us!')],
    },
  },
  {
    id: 'fork',
    name: 'Professor Fork',
    emoji: '🧑‍🏫',
    color: '#bae6fd',
    elo: 1500,
    bio: L('Hält Vorlesungen über Gabeln, Fesselungen und Spieße. Prüfungsangst garantiert.', 'Gives lectures on forks, pins and skewers. Exam anxiety guaranteed.'),
    depth: 11, multipv: 5, blunder: 0.025, temperature: 3, sharpChance: 0.1, sharpDepth: 15, aggression: 0.7, think: [1200, 3200],
    lines: {
      greet: [L('Willkommen zur Vorlesung. Heute: Taktik.', 'Welcome to the lecture. Today: tactics.')],
      playerBlunder: [L('Das gibt Punktabzug.', 'That will cost you points.'), L('Hast du die Hausaufgaben gemacht?', 'Did you do your homework?')],
      botGood: [L('Lehrbuchbeispiel. Seite 42.', 'Textbook example. Page 42.')],
      botBlunder: [L('Äh… das war ein didaktischer Fehler. Absichtlich.', 'Uh… that was an educational mistake. On purpose.')],
      check: [L('Schach. Bitte mitschreiben.', 'Check. Please take notes.')],
      botWins: [L('Durchgefallen. Aber du darfst wiederholen.', 'Failed. But you may retake the exam.')],
      botLoses: [L('Bestanden! Mit Auszeichnung.', 'Passed! With honors.')],
      draw: [L('Unentschieden – eine solide 3.', 'A draw – a solid C.')],
    },
  },
  {
    id: 'grinder',
    name: 'The Grinder',
    emoji: '🗿',
    color: '#d6d3d1',
    elo: 1800,
    bio: L('Redet kaum. Macht keine Fehler. Gewinnt jedes Endspiel, das du ihm gibst.', 'Barely talks. Makes no mistakes. Wins every endgame you give him.'),
    depth: 13, multipv: 4, blunder: 0.008, temperature: 1.5, sharpChance: 0.15, sharpDepth: 16, aggression: 0.2, think: [1500, 3500],
    lines: {
      greet: [L('…', '…'), L('Fang an.', 'Begin.')],
      playerBlunder: [L('Notiert.', 'Noted.')],
      botGood: [L('Langsam. Stetig.', 'Slow. Steady.')],
      botBlunder: [L('Hm.', 'Hm.')],
      check: [L('Schach.', 'Check.')],
      botWins: [L('Wie erwartet.', 'As expected.')],
      botLoses: [L('…Respekt.', '…Respect.')],
      draw: [L('Akzeptabel.', 'Acceptable.')],
    },
  },
  {
    id: 'king',
    name: 'King of Blunderland',
    emoji: '👑',
    color: '#fcd34d',
    elo: 2200,
    bio: L('Der Endgegner. Herrscher über Blunderland. Hat noch nie gepatzt – sagt er.', 'The final boss. Ruler of Blunderland. Has never blundered – or so he says.'),
    depth: 16, multipv: 3, blunder: 0, temperature: 0.6, sharpChance: 0.3, sharpDepth: 18, aggression: 0.3, think: [1500, 4000],
    lines: {
      greet: [L('Du wagst es, den König herauszufordern?', 'You dare to challenge the king?')],
      playerBlunder: [L('In meinem Reich werden Patzer bestraft.', 'In my kingdom, blunders are punished.')],
      botGood: [L('Knie nieder.', 'Kneel.')],
      botBlunder: [L('Das… war ein Test.', 'That… was a test.')],
      check: [L('Schach. Dein König zittert.', 'Check. Your king trembles.')],
      botWins: [L('Lang lebe der König.', 'Long live the king.')],
      botLoses: [L('Unmöglich! Du bist der neue Herrscher von Blunderland!', 'Impossible! You are the new ruler of Blunderland!')],
      draw: [L('Ein Remis gegen mich ist schon eine Ehre.', 'A draw against me is already an honor.')],
    },
  },
];

export function botById(id: string | undefined) {
  return BOTS.find((b) => b.id === id);
}

export function randomLine(bot: Bot, ev: BotEvent): Text | null {
  const l = bot.lines[ev];
  if (!l?.length) return null;
  return l[Math.floor(Math.random() * l.length)];
}
