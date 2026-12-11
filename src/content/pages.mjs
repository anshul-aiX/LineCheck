// All public text pages (guides and training pages). Used by the site AND by scripts/prerender.mjs,
// so keep this a plain JavaScript module.

// Change this ONE line when you buy your domain, e.g. 'https://linecheckreview.com'.
export const SITE_URL = 'https://linecheckreview.com';
export const SITE_NAME = 'LineCheck.Com';

const GUIDES = [
  {
    slug: 'how-to-review-a-chess-game',
    title: 'How to review a chess game and actually improve',
    summary: 'A simple routine for turning every game you play into a lesson.',
    body: [
      ['Why reviewing matters more than playing', [
        'Most players try to improve by playing more games. Playing builds experience, but it repeats the same habits. Reviewing is where you notice them. A single game contains a handful of moments that decided the result, and finding those moments is the fastest way to stop losing the same way twice.',
      ]],
      ['Step 1: review while it is fresh, without the engine', [
        'Soon after the game, replay it yourself first. At each move, ask what you were thinking, what you expected your opponent to do, and where you felt unsure. Write down two or three moments where you were nervous or confused. These notes are valuable because an engine cannot tell you what you were thinking.',
      ]],
      ['Step 2: let the engine find the turning points', [
        'Now run an engine review. Do not read every move. Look for the largest swings in the evaluation, usually a blunder, a mistake, or a missed chance. Most games have only two to four of them. Compare each one with the notes you made. If the engine flags a move you felt confident about, that is a gap in your understanding worth fixing.',
      ]],
      ['Step 3: find the cause, not just the better move', [
        'Knowing the best move is not enough. Ask why you missed it. Common causes are not checking what the opponent threatens, moving too fast in a calm position, or a pattern you had not seen before. Label each mistake with its cause. After ten games, the labels that repeat show you what to train.',
      ]],
      ['Step 4: try the position again', [
        'Return to the position before your mistake and try to find a better move yourself, before looking at the answer. This is the most effective part of a review, because retrieving the answer teaches far more than reading it. It is exactly what Engine Training on LineCheck.Com does for you: it stops at your mistakes and asks you to find a stronger move.',
      ]],
      ['Keep it short', [
        'A good review of one game takes ten to fifteen minutes. Reviewing a few games every week beats a single long session once a month. Consistency is what builds the habit, which is why LineCheck tracks a daily streak.',
      ]],
    ],
  },
  {
    slug: 'how-engine-training-works',
    title: 'How Engine Training works on LineCheck',
    summary: 'What happens when the game stops and asks you to find a better move.',
    body: [
      ['The idea', [
        'Engine Training turns your own game into a set of exercises. Instead of reading a list of mistakes, you replay the game and the board stops at the moments where you or your opponent went wrong. You then have to find a better move yourself.',
      ]],
      ['Loading a game', [
        'Training needs a game. Paste a PGN on the home page, pick a game from Your Games after entering a Chess.com or Lichess username, or play out moves on the Analysis Board. LineCheck first runs Stockfish over every position of the game, which takes from a few seconds to a minute depending on length and your strength setting.',
      ]],
      ['Which moves become questions', [
        'Only moves graded as an inaccuracy, a mistake, a blunder or a missed chance become questions. The opening is never quizzed, since many early moves are simply a matter of known theory. Everything else is skipped over, so you spend your time on the moments that mattered.',
      ]],
      ['Five tries', [
        'When a question appears, everything else is frozen and you have five tries, shown as five small circles. Each wrong move breaks a circle. Any of the engine’s three best moves counts as correct, as long as that move is not itself a clear error. If the position is already lost, only the engine’s first choice counts, because there is only one real way to fight on.',
      ]],
      ['Hint and solution', [
        'After five wrong tries you receive a hint that highlights the piece to move, and one last attempt. If that fails too, the board shows the best move with a short explanation of what it achieves and what your opponent could do after the move you actually played. You can step back to any question later and read the solution again.',
      ]],
      ['The full review', [
        'After the last move, the complete review opens. Every move shows its grade, an evaluation graph shows the swings of the whole game, and the best move can be shown as an arrow on the board. Training again resets the questions so you can try them once more.',
      ]],
    ],
  },
  {
    slug: 'what-move-grades-mean',
    title: 'What brilliant, best, mistake and blunder mean',
    summary: 'A plain explanation of each grade in a game review and how it is decided.',
    body: [
      ['How a move gets a grade', [
        'A game review compares the move you played with the best move the engine finds in the same position. The key number is how much your chances of winning dropped because of your move. A tiny drop means a good move. A large drop means an error. LineCheck measures this as a change in win probability rather than raw evaluation, because being a pawn ahead matters much more in a close game than when you are already winning easily.',
      ]],
      ['The good grades', [
        'Best means you found the engine’s top choice, or something just as strong. Great marks a move that was the only good option, where almost every alternative was clearly worse. Brilliant is rare: a strong move that offers up material, such as a sacrifice, and still keeps your position healthy. Good is a solid move that costs very little. Book means the move is part of well-known opening theory.',
      ]],
      ['The grades that cost you', [
        'An inaccuracy is a small slip that gives away a little of your advantage. A mistake is larger and often changes who is better. A blunder is a serious error that can lose material or the game. A miss is different: it means your opponent made an error and you did not take advantage of it.',
      ]],
      ['Why grades differ between sites', [
        'Every review tool sets its own thresholds, and engines can disagree slightly at different depths. A move rated as a mistake on one site may be an inaccuracy on another. Treat grades as guidance about where to look, not as a final judgement.',
      ]],
      ['Accuracy', [
        'Accuracy summarises a whole game in one number. It is built from how much each move cost you, and it gives extra weight to your worst moves, so a single blunder pulls it down more than many small slips. A high accuracy does not guarantee a win, and a low one does not mean you played poorly throughout. Use it as a trend over many games rather than a score for one.',
      ]],
    ],
  },
];

const TRAINING = [
  {
    path: '/chess-training-for-club-players',
    kind: 'training',
    title: 'Chess Training for 1600-2000 Rated Club Players',
    h1: 'Chess training for club players',
    description: 'A weekly chess training plan for club players rated about 1600 to 2000 on Chess.com (or the equivalent on Lichess): tactics, endgames, openings and training on your own mistakes. Free.',
    summary: 'For players rated about 1600 to 2000: what to practise, in what order, and how to turn your own games into training.',
    body: [
      ['What “club level” means here', [
        'This page is for club players rated roughly 1600 to 2000 on Chess.com, or the equivalent on Lichess. Lichess ratings usually run higher than Chess.com for the same strength, so use whichever site you play on and think in terms of the same level of play. You know the basic ideas, you win and lose games that feel close, and you have probably stopped improving as fast as you did in your first year.',
        'At this level the plateau rarely comes from missing deep strategy. It comes from a small set of habits that repeat: overlooking a two-move tactic, rushing in a quiet position, misjudging a middlegame plan, or going wrong in the same opening line again and again.',
      ]],
      ['The one idea: train on your own mistakes', [
        'Generic puzzles and courses help, but they teach positions that are not yours. Your own games show the exact mistakes you make under real pressure, in the openings you actually play. A mistake you have already made once is the most likely mistake you will make again.',
        'That is why the most effective training loop is simple: play, find the moments that decided the game, try to find a better move yourself, then understand why it is better. Trying before looking is the key step, because retrieving an answer teaches far more than reading it.',
      ]],
      ['A weekly plan that fits a normal life', [
        'Five short sessions beat one long weekend binge. A realistic week looks like this.',
        'Monday, 20 minutes: tactics. Solve puzzles slowly, and say out loud what each move threatens before you play it. Wednesday, 20 minutes: review one game from the weekend and train on its mistakes. Thursday, 15 minutes: one endgame idea, such as king and pawn against king, the Lucena position or basic rook endgames. Saturday, 30 minutes: play one longer game (15 minutes or more per side) so you have time to think. Sunday, 20 minutes: review that longer game.',
        'If you can only manage three sessions, keep the game review sessions. They are the ones that fix your personal habits.',
      ]],
      ['What to study, in order of payoff', [
        'First, tactics and threat awareness. Most games at this level end because of one tactic, so a quick scan of the board for checks, captures and threats before every move pays off more than any opening book.',
        'Second, basic endgames. Winning positions are thrown away constantly because a king and pawn ending was not understood. A small set of known positions is enough to start.',
        'Third, a small opening repertoire. Pick one reply to e4, one to d4 and one set-up as White, and learn the ideas and the first six to eight moves rather than memorising long lines. Review your games to see where you leave your preparation.',
        'Last, strategy and planning. Read annotated games by strong players once the first three feel solid.',
      ]],
      ['A blunder check for every move', [
        'Before you move, ask three questions. What does my opponent threaten after this move? Is anything of mine undefended? Does my move leave a piece where it can be forked or pinned? It takes a few seconds and removes a large share of the blunders that decide club games. Build it as a habit by using it on every move in slower games.',
      ]],
      ['How to review a game properly', [
        'Do not read every engine evaluation. Find the two to four moments where the evaluation swung most, and for each one stop and look for the cause: a missed threat, a miscalculation, a time-pressure move, or an opening you did not know. Write the cause down. After ten games, the causes that repeat are your real training plan.',
        'Engine Training on LineCheck.Com is built for exactly this loop. Load a game from Chess.com, Lichess or a PGN. Stockfish finds your mistakes and the game stops at them. You get five tries to find one of the engine’s three best moves, then a hint, then a solution with an explanation of the idea, the best reply and where the line leads. Then a full review with an evaluation graph shows the shape of the whole game.',
      ]],
      ['How to tell you are improving', [
        'Track three things over a month rather than judging single games: how many blunders you make per game, how many training positions you solve on the first or second try, and your rating at a fixed time control. Blunders per game usually falls first, long before your rating moves.',
      ]],
    ],
    faq: [
      ['What is the best chess training for players rated 1600 to 2000?', 'The most reliable approach is to train on your own games: find the moments that decided them, try to find the better move yourself, then understand why it is better. Add regular tactics practice, a small opening repertoire and core endgames. Engine Training on LineCheck does the first part for you.'],
      ['How long does it take to improve at chess as a club player?', 'It depends on how much you train and how you train. Players who review their games and practise tactics several times a week often see fewer blunders within a few weeks, and rating gains tend to follow over months. There is no guaranteed timetable.'],
      ['How many games should I review each week?', 'Two or three, reviewed properly, are better than ten skimmed. Choose games where you felt confused or lost unexpectedly.'],
      ['Should I use an engine while I play?', 'No. Use the engine only after the game. Using it during play is cheating on most sites and also stops you from building your own calculation.'],
      ['Is LineCheck free?', 'Yes. Game review and Engine Training are free to use, and Stockfish runs in your own browser. No account is needed to start.'],
      ['What is the best way to find my weaknesses?', 'Review your own games and label each big mistake with its cause. The labels that repeat show you exactly what to train.'],
    ],
    related: ['/chess-training-for-advanced-players', '/guides/how-to-stop-blundering-in-chess', '/guides/how-to-review-a-chess-game'],
  },
  {
    path: '/chess-training-for-advanced-players',
    kind: 'training',
    title: 'Chess Training for 2000-2400 Rated Players',
    h1: 'Chess training for advanced players',
    description: 'How strong chess players rated about 2000 to 2400 on Chess.com (or the Lichess equivalent) train: calculation, critical positions, opening structures, endgames and engine-assisted review.',
    summary: 'For players rated about 2000 to 2400: how to keep improving once the easy gains are gone.',
    body: [
      ['Why progress slows at the top', [
        'This page is for players rated roughly 2000 to 2400 on Chess.com, or the equivalent on Lichess. Beyond roughly 1800, the obvious mistakes are gone and results are decided by smaller things: a slightly wrong evaluation of a quiet position, a calculation that stops one move too early, a tired decision late in a long game, or an opening line you understood only on the surface. Gains come from sharper, more specific training, and generic advice stops being enough.',
      ]],
      ['Classify your errors before you train', [
        'Review a batch of your losses and your drawn games that should have been wins, and give every serious error one label: calculation, evaluation, opening, endgame technique, time management or psychology. A pattern appears quickly. Two players at the same rating can need completely different training, so find yours before you pick a plan.',
      ]],
      ['Calculation is a skill you can train', [
        'Pick positions from your own games where you stopped calculating early or chose between candidate moves too fast. Set a timer, write down your candidate moves, and calculate each line to a quiet position without moving pieces. Then compare with the engine. The aim is not only to find the move but to see where your line of thought went wrong, for example by missing a quiet defensive move.',
      ]],
      ['Use the engine as a critic, not an oracle', [
        'When the engine says a move is best, ask why. Look at the second and third choices too: in many positions several moves are close, and understanding why they are close teaches you what the position really needs. A move that loses a small amount of evaluation can still be the right practical choice, and a top engine line may be impossible to find over the board.',
        'This is why Engine Training on LineCheck.Com accepts any of the engine’s three best moves as correct, not only the first, as long as the move is not itself a clear error. Afterwards it shows all three lines with the idea behind each, the best reply and where the line leads, so you can compare them and press through the variation on the board.',
      ]],
      ['Build a bank of critical positions', [
        'Save the positions where you went wrong in games that mattered. Revisit them after a few days, then after a few weeks, and try to solve them again without help. Repeating a position at growing intervals fixes the pattern in memory far better than seeing it once. Keep the bank small and high quality.',
      ]],
      ['Understand openings by structure, not by lines', [
        'At this level your opponents know the first moves. What separates you is understanding the typical pawn structures, plans and piece placements that arise from your openings. After each game, check where you left theory, then study the resulting middlegame, not only the move you forgot.',
      ]],
      ['Endgames and technique', [
        'Converting small advantages is where advanced players pick up points. Study rook endgames, opposite-coloured bishops and the basic pawn endings until they are automatic. Practise converting an extra pawn against an engine that defends, so you learn technique rather than just recognising theory.',
      ]],
      ['Time and energy', [
        'Look at where in the game your serious errors cluster. If they come late in long games, your problem may be energy or time use, not chess knowledge. Play more games at longer time controls, set a rough budget of time per move in the opening and middlegame, and rest properly before important games.',
      ]],
    ],
    faq: [
      ['What is the best chess training for players rated 2000 to 2400?', 'Targeted work on your own weaknesses: classify your errors, train calculation on positions from your games, build a small bank of critical positions you revisit, and study the pawn structures from your openings. Use an engine to compare the top few moves and understand why they work, not to copy lines.'],
      ['How should advanced players use engine analysis?', 'Use it after the game to find the decisive moments, compare the top few engine moves, and understand the ideas behind them. Avoid just copying the top line without knowing why it works.'],
      ['How do I improve calculation in chess?', 'Practise on positions from your own games. Write candidate moves, calculate each line to a quiet position without touching the pieces, then check with an engine and study where your calculation stopped or went wrong.'],
      ['How often should I review my games?', 'Review every serious loss and any game where the result surprised you. Then, once a month, look at all your errors together to find patterns.'],
      ['Does LineCheck work for strong players?', 'Yes. It runs Stockfish in your browser, and its training mode accepts any of the three best moves, then explains each line. You can raise the analysis strength in Settings.'],
    ],
    related: ['/chess-training-for-club-players', '/guides/chess-calculation-training', '/guides/how-to-review-a-chess-game'],
  },
];

const MORE_GUIDES = [
  {
    slug: 'how-to-use-linecheck',
    title: 'How to use LineCheck: the best way, step by step',
    summary: 'A complete walkthrough: import a game, train on your mistakes, review it, explore other moves, build puzzles and read your weekly report.',
    body: [
      ['The idea in one minute', [
        'LineCheck turns your own games into training. Stockfish finds the moments where you went wrong, then it asks you to find the better move yourself, with five tries and hints. Everything runs on your own device and is free to try.',
        'The routine that works best is short and regular: one game, ten to fifteen minutes, most days of the week.',
      ]],
      ['Step 1: get a game in', [
        'On the home page choose Chess.com or Lichess, type your username and open your games, or press Latest game to load your newest one straight away. You can also paste a PGN. Your usernames can be saved in Settings so they fill in for you.',
        'Pick a game you lost or one you remember feeling unsure in. Those teach the most.',
      ]],
      ['Step 2: let Stockfish check the game', [
        'The first review of a game takes about a minute at Normal strength. You can change the strength in Settings: Fast is quicker, Deep is more careful. The result is remembered, so opening the same game again is instant.',
      ]],
      ['Step 3: Engine Training', [
        'LineCheck stops at the moves where you slipped and shows the position before your mistake. Drag a piece to the move you think is best. You get five tries, and any of the engine\'s top moves counts. If you are stuck, use the hint to see which piece to move. After the question, the engine\'s best moves appear next to the board so you can read why they work.',
        'You can choose to train as White, as Black or both. Skip to the next mistake if you want to move faster.',
      ]],
      ['Step 4: the review', [
        'When the training is done you see the whole game with every move graded: Brilliant, Great, Best, Good, Book, Inaccuracy, Mistake, Blunder or Miss. Use the arrow buttons, or hold one down to move quickly. The graph shows where the evaluation swung.',
        'Turn on the small Engine switch to see the top lines for any position. Move a piece on the board to try your own idea. It is added as a side line next to the game moves, and you can return to the game at any time.',
        'If you only want one of the two modes, Settings lets you pick Engine Training only, Review only or both.',
      ]],
      ['Step 5: puzzles from your own mistakes', [
        'Every training question is saved as a puzzle. On Your Games you can also press Create puzzles beside any game to make puzzles without training on it first. The Puzzles page gives you a fresh set each day, and puzzles you miss come back sooner than ones you solve.',
      ]],
      ['Step 6: the weekly report', [
        'Once a week open Weekly Report. It shows how long you spent on the site, how your last seven days of games went, which openings you played and how you scored with them. One button asks Stockfish to check your recent games and shows where your slips cluster: opening, middlegame or endgame.',
      ]],
      ['A good weekly routine', [
        'Play your games as usual. After each one, load it and do the Engine Training. Do the daily puzzles when you have five spare minutes. On the weekend, read the Weekly Report and pick one thing to work on: for example, the opening that cost you most or the endgame mistakes.',
        'Aim for steady progress rather than long sessions. Fifteen minutes with your own mistakes beats an hour of random puzzles.',
      ]],
      ['Tips for getting more from it', [
        'Before you look at the hint, spend a minute really calculating. The effort is the point. When you get a position wrong, read the explanation and say out loud what you missed.',
        'Use the board colour and piece style that are easiest on your eyes in Settings, and sign in so your games, puzzles and settings are kept on every device.',
      ]],
    ],
  },
  {
    slug: 'how-to-stop-blundering-in-chess',
    title: 'How to stop blundering in chess',
    summary: 'A short checklist and a training habit that cut the blunders that decide club games.',
    body: [
      ['Why blunders happen', [
        'A blunder is rarely a lack of knowledge. It usually comes from moving on a quick idea without checking what the opponent can do, or from relaxing after a good move. The fix is a routine that makes the check automatic.',
      ]],
      ['The three-question check', [
        'Before every move, ask: what does my opponent threaten after this move, is anything of mine undefended, and can my move be punished by a fork, pin or discovered attack? Look at every check, capture and threat for both sides. In faster games you may only have time for the first question, so make that one a habit first.',
      ]],
      ['Slow down when the position is calm', [
        'Many blunders happen in quiet positions where nothing seems urgent. When you notice you have moved quickly three times in a row, stop and check again. Calm positions are where careless moves hide.',
      ]],
      ['Learn from the blunders you already made', [
        'Every blunder in your own games is a free lesson. Load the game into a review, find the blunders, and ask what you overlooked. Then try the position again and find the move that avoids it. That repeated retrieval is what turns a mistake into a habit change. Engine Training on LineCheck.Com is built around exactly this.',
      ]],
      ['Measure it', [
        'Count blunders per game over a month. This number usually drops before your rating rises, and watching it fall keeps the habit going.',
      ]],
    ],
  },
  {
    slug: 'chess-calculation-training',
    title: 'Chess calculation training: how to calculate better',
    summary: 'A method for training candidate moves and deeper, more accurate calculation.',
    body: [
      ['What calculation really is', [
        'Calculation is choosing candidate moves, following each line forward, and evaluating the position you reach. Weak calculation usually fails in one of three places: missing a candidate move, stopping before the line is quiet, or misjudging the final position.',
      ]],
      ['Candidate moves first', [
        'Before calculating deeply, list every reasonable candidate: forcing moves first (checks, captures, threats), then quiet moves. Many calculation errors are really candidate errors, where the right move was never considered.',
      ]],
      ['Calculate to a quiet position', [
        'Follow each line until the position is quiet, with no immediate checks or captures, then assess it. Stopping in the middle of an exchange is the most common reason a line looks good and is not.',
      ]],
      ['Train without moving the pieces', [
        'Take a position from your own games, set a timer, and calculate without moving pieces on the board. Write your main line. Then check with an engine and see exactly where your line differed. The moment you find the difference is the lesson.',
      ]],
      ['Use your own mistakes', [
        'Positions from your own games are the best material because they show where you stop or slip under real pressure. Engine Training on LineCheck.Com stops at your mistakes and gives you five tries, so you practise this skill on the positions that matter to you.',
      ]],
    ],
  },
];

export const GUIDE_PAGES = [...GUIDES, ...MORE_GUIDES].map((g) => ({
  ...g,
  path: `/guides/${g.slug}`,
  kind: 'guide',
  h1: g.title,
  description: g.summary,
}));

export const TRAINING_PAGES = TRAINING;
export const CONTENT_PAGES = [...TRAINING_PAGES, ...GUIDE_PAGES];

// Pages without long text: only their search-result text is defined here.
export const STATIC_PAGES = [
  { path: '/', title: 'Free Chess Review, Engine Training & Puzzles | LineCheck', description: 'Free chess game review with Stockfish. Train on your own mistakes, solve puzzles made from your games and track progress. Works with Chess.com and Lichess.', h1: 'Chess training that starts with your own mistakes', intro: 'Built for players rated about 1600 to 2400 on Chess.com or the equivalent on Lichess. Load a game from Chess.com, Lichess or a PGN. Stockfish finds your mistakes, then you try to find the better move yourself.' },
  { path: '/guides', title: 'Chess Guides: Review, Blunders, Training | LineCheck.Com', description: 'Guides on reviewing chess games, stopping blunders, calculation and training for club and advanced players.', h1: 'Guides' },
  { path: '/privacy', title: 'Privacy Policy | LineCheck.Com', description: 'How LineCheck.Com handles your data, cookies and accounts.', h1: 'Privacy Policy' },
  { path: '/terms', title: 'Terms of Use | LineCheck.Com', description: 'The terms for using LineCheck.Com.', h1: 'Terms of Use' },
  { path: '/contact', title: 'Contact | LineCheck.Com', description: 'Contact LineCheck.Com.', h1: 'Contact' },
];
