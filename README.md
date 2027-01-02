# House Points Tracker (HP)

A Harry Potter roleplay extension for SillyTavern: house points, sorting, wands, timetable, spells, mini-games, story events and an in-chat infoblock. The interface is available in **English** and **Russian**.

Author: **Jaskier** · Version 6.45.0

## Installation

### Option 1: through SillyTavern (recommended)

1. Open the **Extensions** menu and click **Install extension**.
2. Paste the link to this repository: `<REPOSITORY URL>`
3. Choose whether to install it for yourself or for all users, then reload SillyTavern.

Extensions installed this way can be updated from **Manage extensions**.

### Option 2: copy the folder

1. Put the `house-points` folder into your third-party extensions directory:
   - for one user: `SillyTavern/data/<your-user>/extensions/`
   - for all users: `SillyTavern/public/scripts/extensions/third-party/`
2. Make sure the folder contains `manifest.json`, `index.js`, `en.js` and `style.css`.
3. Reload SillyTavern.

To update, replace all the files at once.

## Getting started

Open the **Extensions** menu and find **House Points**. There you can:

- turn the whole extension on or off;
- turn the infoblock on or off;
- choose the language (English / Русский).

Everything else is in the floating House Points panel.

## Features

### House points
- Four hourglasses, one for each house, with a lion, a snake, an eagle and a badger.
- Points are picked up from tags such as `[GRYFFINDOR +10]` and from plain phrases such as "Ten points to Ravenclaw".
- **Repeat protection:** if a character recalls points already given ("I said minus ten"), they are not counted twice. Tap the notification if it was a new award after all.
- Regenerating or making a new swipe takes back the points of the previous version.
- Start a chat from zero or deal random starting points.

### Your character
- Sorting Hat quiz, or choose a house by hand.
- Role: student (year as the Golden Trio or your own), professor (with subjects and a teaching timetable), Headmaster or castle staff.
- Wand: get one from Ollivander or describe your own.
- Era: the Golden Trio, the Marauders, Tom Riddle's time and so on.

### Time and timetable
- Lessons grouped by day. You can edit them.
- Time can follow the story automatically, or move by a fixed number of minutes per bot reply.

### Spells, games and events
- Trace a spell with your wand while the path narrows. Follow the spark: a detour, a shortcut or the wrong direction makes the spell fail. A successful spell bursts into light and sparks; a failed one smokes and shakes.
- The Unforgivable Curses are not drawn: follow and hold for Imperio, tap fast for Crucio, hold steady for Avada Kedavra.
- Apparition, the Age Line, Taboo, Bewitched Snowballs, Priori Incantatem, Gubraithian Fire and the Fidelius Charm each have their own trial.
- Potion brewing, Mandrake and Astronomy mini-games, each for the story or just for practice.
- Story events, rolled by hand or appearing on their own.

### Infoblock
A card under each bot reply, coloured after your house:

- calendar page, castle tower clock, place, weather and moon phase;
- the current lesson and what comes next;
- who is near, and their unspoken thoughts (Legilimency);
- what the latest events may lead to;
- what is in your robe pockets;
- a Daily Prophet item and owl post;
- points given in that reply.

It is **off by default**. If you already use another infoblock or tracker, turn one of them off so they do not overlap.

### Look
- The interface can be recoloured after your house.
- Optional Hogwarts names on the top bar (Potions, Owlery, Library and others).

## Settings in the panel

| Option | What it does |
| --- | --- |
| Auto: the model reads the roleplay and tracks points | A model decides which points were awarded |
| Spell and cauldron sounds | Turns the sounds on or off |
| Infoblock under replies | Shows the infoblock |
| Mini-games: spells, potions, herbs | Turns the mini-games on or off |
| Auto events | Story events appear every random number of posts |
| Hogwarts names on the top bar | Renames the top menu |
| The bot knows your house, wand and timetable | Adds this information to the prompt |

The time mode is set in the **Timetable** window.

## Token use

- The bot is told about your character and the rules, which adds some text to the prompt.
- The infoblock is written by the model at the end of each reply, so replies get longer. Raise your response length limit if they are cut off.
- Automatic points and automatic time send **one extra request** after each reply. You can pick a cheaper connection profile for it in the panel.

## Notes

- Switching the language does not translate old messages or text you typed yourself (your wand, your timetable).
- Swiping back to an older variant of a reply does not change the score.
- Deleting a message without regenerating it does not remove its points.

This is an unofficial fan project, not affiliated with or endorsed by the owners of the Harry Potter franchise.
