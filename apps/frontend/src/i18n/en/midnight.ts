export const midnight = {
  campaign: 'Campaign',
  title: 'The Midnight Conspiracy',
  chapter: 'Chapter',
  objective: 'Mission',
  evidence: 'Evidence',
  start: 'Start mission',
  replay: 'Replay chapter',
  next: 'Next chapter',
  retry: 'Retry chapter',
  solved: 'Case closed',
  secured: 'Evidence secured',
  failed: 'Mission failed',
  exceeded: 'Ticket limit exceeded',
  late: 'Deadline missed',
  back: 'Back to menu',
  locked: 'Locked',
  rewards: 'Rewards',
  undercover: 'Undercover',
  pin1: 'The Lamplighter',
  pin1Goal: 'Clear chapter 2 of The Midnight Conspiracy.',
  pin2: 'The Night Watch',
  pin2Goal: 'Clear chapter 5 of The Midnight Conspiracy.',
  open: 'Open wardrobe',
  detective: 'The squad must catch Mr. X.',
  escape: 'Escape as Mr. X.',
  coat: {
    name: 'The Clockmaker',
    line: 'A midnight blue coat with a watch that never strikes twelve.',
    how: 'Finish The Midnight Conspiracy.',
  },
  chapters: [
    {
      name: 'The Last Post',
      brief:
        'A guard steps off the Edinburgh train with an empty dispatch case. The stolen envelope holds tomorrow’s police patrols. Find the courier before he sells them.',
      limit: '',
      clue: 'A torn claim ticket. Someone has circled locker 13 in red.',
    },
    {
      name: 'The Thirteenth Key',
      brief:
        'Inside the locker a telephone rings. “Voss has eyes on every platform.” Take the call upstairs and keep your pursuit above ground.',
      limit: 'Do not take the Tube.',
      clue: 'A brass key stamped with the name of a cinema in Piccadilly.',
    },
    {
      name: 'A Face in Lights',
      brief:
        'The key turns in a projection booth. A film shows Inspector Voss copying the patrol map. His men are searching the night buses.',
      limit: 'Use at most two bus tickets.',
      clue: 'A strip of film. In the last frame Voss hands a coat to your double.',
    },
    {
      name: 'Borrowed Skin',
      brief:
        'Put on the double’s coat. Only your handler knows you’re undercover. Draw the squad away while she gets the projectionist out of Waterloo.',
      limit: 'Do not use a double move.',
      clue: 'The projectionist’s statement. Voss plans to empty the Bank at midnight.',
    },
    {
      name: 'The Silent Vault',
      brief:
        'Back with the squad, you hear a ticking in the vault. A locksmith carries the missing half of a timer. Bring him in before it arms.',
      limit: 'Catch him by round 18.',
      clue: 'A clock face with no hands. The wires lead to a police switchboard.',
    },
    {
      name: 'Dead Air',
      brief:
        'Voss has tapped the switchboard. Go undercover again and carry the recording out of the Tower. Each secret ticket burns a contact.',
      limit: 'Use at most one secret ticket, including ferries.',
      clue: 'A wax cylinder. Your own voice orders every patrol to Westminster.',
    },
    {
      name: 'The False Alarm',
      brief:
        'The voice is a splice. Voss sends a decoy towards Parliament while his men load the gold. Your cab drivers are disappearing one by one.',
      limit: 'Use at most five taxi tickets.',
      clue: 'A bill of lading. A barge leaves Tower Bridge on the last chime.',
    },
    {
      name: 'One Minute to Midnight',
      brief:
        'The bridge is rising. Voss has the gold and a forged order bearing your signature. Take him alive before his barge clears the river.',
      limit: '',
      clue: 'A signed confession. The bells strike twelve as the gold returns to the vault. At dawn the guard gets his dispatch case back.',
    },
  ],
};
