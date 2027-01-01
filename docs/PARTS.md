# All parts of the app

Made by `node tools/list_parts.js`.

## core: useful on any page

Each file is a JavaScript module on its own. It knows nothing about the screens, takes what it needs as input and gives a result back. PC Church uses these too.

### THE MARKS INSIDE A VERSE
`core/markup.js`, 30 lines

In the stored text [ ] stands around words printed in italics (added by the translators) and { } around the words of Jesus (red letters). These functions read those marks. They never change a word.

- Gives: `plain`, `pieces`, `bare`, `clean`, `nameOf`
- Uses: nothing else

### OPEN PACKED TEXT
`core/unpack.js`, 8 lines

The Bible text is packed (gzip, written as base64) so the app stays small. The browser itself can open it again; no library is needed.

- Gives: `unzip`
- Uses: nothing else

### HOW FAR APART TWO WORDS ARE
`core/spelling.js`, 18 lines

Used to understand a misspelled word or book name.

- Gives: `editDistance`
- Uses: nothing else

### UNDERSTAND A PLACE LIKE "John 3:16"
`core/find-place.js`, 23 lines

Also takes short names (Gen 1), one chapter books and small spelling mistakes. Gives { b, c, v } or null when it is not a place.

- Gives: `parseReference`
- Uses: spelling

### WORDS THAT BELONG TOGETHER
`core/related-words.js`, 72 lines

Lists for the search. Add a word here and the search knows it.

- Gives: `RELATED`, `OLD_SAME`, `AS_PRINTED`
- Uses: voice-list

### WHAT A SEARCH IS LOOKING FOR
`core/search-plan.js`, 67 lines

Turns the typed words into a plan: old forms (you = thee), word endings, related words, and the nearest real word for a spelling mistake. "text" is always text[book][chapter][verse].

- Gives: `WORD`, `NO_SPACES`, `tokens`, `vocabFor`, `wordCounts`, `fixSpelling`, `familyOf`, `searchPlan`
- Uses: markup, spelling, related-words

### FIND THE WORDS
`core/search-find.js`, 69 lines

Looks for a search plan in one verse, or in the whole Bible. Gives back the places with the exact letters, so they can be marked.

- Gives: `findIn`, `searchText`, `usedWords`
- Uses: markup, search-plan, letter-marks

### MARKS ON EXACT LETTERS
`core/letter-marks.js`, 18 lines

A highlight or underline is kept as { s, e, q }: from letter s to letter e, and the words q it covers. In another edition the same words are looked for again.

- Gives: `place`, `cutAway`
- Uses: nothing else

### NOTES AND HIGHLIGHTS: WHAT A MARK LOOKS LIKE
`core/marks-check.js`, 60 lines

Every mark is a small object: { type: "hl" | "note" | "pin" | "mark" | "span" (and "fav", "inside"), b, c, v, color, text, t } A backup file from someone else could hold anything, so checkMark keeps only what fits.

- Gives: `COLORS`, `INSIDE_FIELDS`, `GROUPS`, `groupFor`, `hlId`, `noteId`, `newPinId`, `spanId`, `newGroup`, `countMarks`, `checkMark`
- Uses: tap

### WHICH SETTINGS ARE ALLOWED
`core/settings-check.js`, 67 lines

A backup file could hold anything. Here stands, for every setting, what may be in it. What does not fit is left out. A new setting needs a line here, or the tests stop: otherwise it would be missing from the backup.

- Gives: `isObject`, `may`, `SETTINGS`, `fitting`, `checkSettings`, `joinSettings`
- Uses: settings, backup, backup-open

### THE BACKUP FILE
`core/backup-file.js`, 91 lines

Makes the file, reads one, and joins its marks with yours. Nothing here touches the page or the storage. The file is plain JSON that a person can read. Files of older versions (only marks) open too, and older versions can open the new ones. What this app does not know, because it comes from the other King James app, is kept in "others" and goes into the next backup.

- Gives: `LARGEST_BACKUP`, `BACKUP_SIGN`, `noOthers`, `markId`, `saysWhat`, `packBackup`, `openBackup`, `joinMarks`, `joinOthers`
- Uses: letter-marks, marks-check, settings-check, settings, marks, backup, backup-open

### SMALL SOUNDS WITHOUT SOUND FILES
`core/sounds.js`, 64 lines

The browser makes them while they play. "ctx" is an AudioContext.

- Gives: `hiss`, `tone`, `pageRustle`, `coverThump`
- Uses: cover

### PDF: FIT WORDS INTO LINES
`core/pdf-lines.js`, 62 lines

Knows how wide every letter of the Times fonts is and breaks text into lines, so italic and red words can stand beside ordinary ones.

- Gives: `WIDTHS`, `printable`, `textWidth`, `wrap`
- Uses: markup, page-layout

### PDF: WRITE THE FILE
`core/pdf-file.js`, 36 lines

A PDF is a text file of numbered "objects". This puts finished pages into one file.

- Gives: `pdfFile`
- Uses: nothing else

### PDF: LAY OUT THE BIBLE
`core/pdf-bible.js`, 89 lines

Two columns on US Letter paper (612 x 792 points), like a printed Bible, or one column for a few verses to send. "from" says what to print: { text, books, heads, subs, red, pos: { b, c }, source, noteOn(b,c,v), colorOn(b,c,v), pinsOn(b,c,v) }

- Gives: `buildPdf`
- Uses: markup, pdf-lines, pdf-file, settings, page-layout

### A VERSE AS A MESSAGE
`core/share-verse.js`, 27 lines

The words, your own few words, and where they stand. copyText puts text on the clipboard.

- Gives: `verseMessage`, `copyText`
- Uses: markup

### WHAT THE VOICE SAYS
`core/spoken-words.js`, 35 lines

The voice gets a copy of the verse that is easy to say. The text itself never changes. For every letter the voice says, "at" remembers where it stands in the printed verse, so the spoken word can be shown on the page.

- Gives: `EASY`, `spoken`, `onPage`, `wordSpots`
- Uses: nothing else

### WHEN EACH WORD IS SPOKEN
`core/word-times.js`, 32 lines

Many voices tell which word they say. Some do not. Then the time is worked out from the length of the words and the pauses at commas and stops, and set right at every verse.

- Gives: `PAUSE`, `wordPlan`, `wordDue`, `learnPace`
- Uses: spoken-words, read-aloud

### WHO THE VOICES ARE
`core/voice-facts.js`, 64 lines

Phones and computers do not say whether a voice is a man or a woman. These lists do, for the voices that are known. Source: the voice lists of the Readium Foundation, github.com/readium/speech, folder "json", commit 195b2e25 (BSD 3-Clause, see LICENSES.md), looked up on December 31, 2026. Samsung: the names under which its two English voice packs were published, "US English Female" (lang_en_us_f00) and "US English Male" (lang_en_us_m00). A voice that is not in a list is "not told". Nothing is guessed from the sound of a name.   [EDIT HERE: GOOGLE VOICES]  [EDIT HERE: COMPUTER VOICES]  [EDIT HERE: ACCENTS]

- Gives: `GOOGLE`, `MICROSOFT`, `APPLE`, `DOWNLOADS`, `ACCENTS`, `inList`, `sexOf`, `accentOf`
- Uses: nothing else

### CHOOSING A VOICE
`core/voice-list.js`, 52 lines

Gets the voices of a phone or computer as [{ name, lang, localService, default }] and puts them in a good order with names that people understand. localService means: it works without the internet. label: a name that is already good. quality: 100 to 500, from phones.

- Gives: `code`, `short`, `voicesFor`, `pickVoice`, `goodness`, `describeVoices`, `voiceLine`
- Uses: letter-marks, voice-facts

## app: the screens

These share the app's memory (where you are, your settings, your marks). `tools/build.js` joins them in the order of `parts.json`.

### THE BIBLE TEXT IN USE
`app/bible.js`, 86 lines

It is read after the page has drawn (see start.js). BOOKS = list of book names.  TEXT[book][chapter][verse] = the words. All three numbers start at 0, so John 3:16 is TEXT[42][2][15]. Inside a verse, [ ] surrounds words printed in italics (added by the translators) and { } surrounds the words of Jesus (red letters). HEADS = Psalm headings, SUBS = the endings printed after some letters.  The main text (BASE) is the Cambridge edition. The Scholarly app has three English editions: cambridge - the Pure Cambridge Edition (the main text, BASE) standard  - the 1769 text; STD holds only the verses that differ 1611      - the first printing, in its original spelling (OLD) TEXT is whichever edition you are reading at the moment. ------------------------------------------------------------------------ */

- Gives: `BOOKS`, `BASE`, `STD`, `PACKS`, `packed`, `loadPack`, `isHebrew`, `packError`, `verseIn`, `shownEdition`, `useEdition`, `shownEdition`, `missing`, `useEdition`
- Uses: unpack, text-loading, settings, chapter

### LOADING THE TEXT
`app/text-loading.js`, 52 lines

Two ways, with the same result:   one page:    the whole text lies packed inside the page and is opened at once   phone/desktop: the text lies in text/ book by book. The book you are in comes                first, so the page opens quickly; the others follow right after.

- Gives: `textReady`, `textDone`, `getJson`, `loadBook`, `loadText`, `afterText`, `waitForText`
- Uses: unpack, bible, settings, marks, chapter, read-aloud, screens, start

### SMALL HELPERS FOR THE PAGE
`app/page-helpers.js`, 32 lines

$ finds an element by its id, el makes one, icon draws one of page/body/0-icons.html, addWords writes a verse with italics and red letters.

- Gives: `addWords`, `el`, `icon`
- Uses: markup

### WHAT THE PHONE OR COMPUTER DOES FOR US
`app/device.js`, 98 lines

Inside the phone app the browser part cannot save files or share by itself. There the app shell gives us window.KingJamesDevice with a few small jobs (see the android/ folder). In a normal browser "device" is null and the browser does it all.

- Gives: `device`, `asked`, `askNumber`, `askDevice`, `giveFile`, `canShareText`, `shareText`, `toClipboard`, `deviceSpeech`, `newUtterance`
- Uses: markup, share-verse, settings, settings-groups, tap, pen, bookmark, quick-tabs, full-screen, read-aloud, voice-settings, screens, cover, start

### WHERE YOU ARE, AND YOUR SETTINGS
`app/settings.js`, 111 lines

Kept in the browser's own memory on this device.

- Gives: `pos`, `selected`, `draft`, `settings`, `DEFAULTS`, `view`, `tab`, `FONTS`, `STORED`, `remember`, `LITE`, `storeName`, `recall`, `tapShows`, `tidySettings`, `applySettings`
- Uses: choice-sheet, bars, page-layout, bookmark, quick-tabs, fine-look, voice-settings, screens, cover

### THE SETTINGS IN GROUPS
`app/settings-groups.js`, 38 lines

Settings opens with a short list: Reading, Listening, Look, Side tabs, Backup, About and update. On a phone a tap opens one group and "Settings" leads back. On a wide screen list and group stand side by side. Which group is open stands in #display as data-at; page/style/7-settings.css does the rest.

- Gives: `settingsGroup`, `showGroup`, `openGroup`, `settingsBack`, `wireGroups`
- Uses: backup, read-aloud, screens, start

### SAVING HIGHLIGHTS, NOTES AND PINS
`app/marks.js`, 21 lines

The look of a mark is described in core/marks-check.js. "fav" is a favorite verse and "mark" is a bookmark. For "pin", v is how many verses come before it. Marks are kept in the browser right away.

- Gives: `marks`, `pending`, `cloud`, `uploading`, `setMark`, `status`
- Uses: settings, quick-tabs

### DRAWING THE CHAPTER
`app/chapter.js`, 106 lines

Turns the words into the page you see.

- Gives: `reference`, `pinsAt`, `aiNotice`, `signOf`, `drawChapter`, `render`
- Uses: markup, marks-check, voice-list, bible, page-helpers, settings, marks, notes, tap, bars, page-layout, scrolling, letter-marks-page, pen, pen-note, bookmark, quick-tabs, fine-look, reading-light

### NOTES AND PINNED NOTES
`app/notes.js`, 86 lines

The cards on the page and the box you type in.

- Gives: `addSpot`, `noteCard`, `editorBox`, `focusEditor`, `startNote`, `startPin`
- Uses: marks-check, settings, marks, chapter, tap, page-layout

### TAPPING A VERSE
`app/tap.js`, 84 lines

Which tap opens the sheet (verse-sheet.js), and pinching to change the text size.

- Gives: `lastTap`, `tapVerse`, `wirePinch`, `select`, `deselect`, `toggle`, `highlight`
- Uses: marks-check, settings, marks, chapter, verse-sheet, bars, page-layout, page-turn, quick-tabs, read-aloud, screens

### THE VERSE SHEET
`app/verse-sheet.js`, 107 lines

The sheet from below after tapping a verse: its place and first words, five colors, and the buttons.

- Gives: `openMore`, `fillSheet`, `clearOfSheet`, `verseLines`, `underlineVerse`, `copyChosen`, `shareVerse`, `wireSheet`
- Uses: markup, marks-check, share-verse, page-helpers, device, settings, settings-groups, marks, chapter, notes, tap, page-layout, scrolling, letter-marks-page, pen-note, hold-copy, send, read-aloud, screens, start

### CHOOSE ONE OF A LIST
`app/choice-sheet.js`, 56 lines

Every <select> of the page opens this sheet instead of the gray list of the system. The <select> itself stays and keeps the value, so nothing else has to know about it. It must stand in a <label>.

- Gives: `openChoice`, `fillSliders`, `wireChoices`
- Uses: page-helpers, settings, tap, scrolling

### THE BARS STEP ASIDE
`app/bars.js`, 45 lines

While you read down, the top and bottom bar slide away; scrolling up, a tap on the page or the end of the chapter brings them back. Can be switched off in the settings (Reading, More).

- Gives: `barsAway`, `movedAt`, `showWhere`, `setBars`, `followBars`, `colorBars`, `wireBars`
- Uses: bible, page-helpers, device, settings, page-layout, pen, bookmark, fine-look, read-aloud, screens

### ONE PAGE OR TWO
`app/page-layout.js`, 60 lines

Upright: the chapter is one long page. Sideways: two pages side by side (a "spread").

- Gives: `spread`, `anchor`, `wide`, `calm`, `isSpread`, `spreadWidth`, `lastSpread`, `spreadOf`, `showSpread`, `layout`, `reveal`, `noteAnchor`, `relayout`
- Uses: settings, backup-open, scrolling

### TURNING THE PAGE
`app/page-turn.js`, 127 lines

Upright a copy of the old page swings over; sideways one leaf flips over the middle, like a real book. goTo is the one way to move to another place.

- Gives: `snapshot`, `flipLeaf`, `swingSheet`, `removeLeaves`, `goTo`, `turn`, `lastPage`
- Uses: settings, chapter, tap, page-layout, sounds-on, scrolling, reading-light, screens, cover

### SOUND EFFECTS
`app/sounds-on.js`, 15 lines

Plays the sounds of core/sounds.js, if sounds are switched on.

- Gives: `audioCtx`, `soundContext`, `pageSound`, `thump`
- Uses: sounds, settings

### THE SEARCH SCREEN
`app/search-screen.js`, 97 lines

Type words or a place. The searching itself is in core/search-*.js.

- Gives: `marked`, `markOnPage`, `runSearch`, `jumpButton`
- Uses: find-place, search-plan, search-find, bible, text-loading, chapter, page-turn, search-home, backup-open, start

### SEARCH, BEFORE YOU SEARCH
`app/search-home.js`, 65 lines

What the search screen shows while the box is empty or being filled: places that fit what is typed, your last searches, and a few well-known passages. The words come from the Bible text itself.

- Gives: `PASSAGES`, `FIRST_BOOKS`, `RECENT`, `keepSearch`, `searchTyped`, `fittingBooks`, `chips`, `showSearchHome`, `wireSearchHome`
- Uses: markup, find-place, letter-marks, bible, text-loading, page-helpers, settings, chapter, page-turn, search-screen, screens

### MY STUDY
`app/study.js`, 92 lines

Your notes, highlights and bookmarks (and favorites). The four numbers on top open one list each; with none chosen you see the latest of everything. The search box looks in what is open.

- Gives: `KINDS`, `LATEST`, `studyRows`, `studyRow`, `nothingYet`, `HOW`, `showStudy`
- Uses: markup, letter-marks, marks-check, page-helpers, settings, marks, chapter, page-turn, search-screen, backup-open, pen-note, quick-tabs, read-aloud, screens

### SAVE OR SHARE A BACKUP
`app/backup.js`, 89 lines

Settings, Backup: one file with everything you made and chose, or only your settings. How the file looks stands in core/backup-file.js. Bringing one back: app/backup-open.js.

- Gives: `others`, `appName`, `ownSettings`, `dayToday`, `storedNow`, `whatGoesIn`, `onlySettings`, `hasNotes`, `makeBackup`, `saveBackup`, `textFile`, `canShareFile`, `shareBackup`, `askShare`, `showBackup`, `wireBackup`
- Uses: markup, marks-check, settings-check, backup-file, voice-list, device, settings, marks, backup-open, save-file, version-row

### BRING BACK A BACKUP
`app/backup-open.js`, 154 lines

First it shows what is in the file. Then: add it to what is here (nothing gets lost), or replace everything. Before any change the old state is kept as a whole, so that "Undo" can bring it back. Words from a file are only ever shown as text, never as part of the page.

- Gives: `found`, `sayRestore`, `readBackup`, `openBackupWords`, `openGivenFile`, `showFound`, `stateAfterAdding`, `stateAfterReplacing`, `putState`, `useState`, `restore`, `undoRestore`, `wireRestore`
- Uses: marks-check, settings-check, backup-file, voice-list, bible, text-loading, device, settings, settings-groups, marks, chapter, tap, bars, search-home, backup, scrolling, read-aloud, screens, cover, cover-open

### SCROLLING THROUGH THE BIBLE
`app/scrolling.js`, 50 lines

Chapters follow one another down the page; more are fetched at both ends.

- Gives: `scrolling`, `CHAPTERS`, `range`, `indexOf`, `currentBlock`, `topEdge`, `bottomEdge`, `listChapters`, `activate`, `scrollToChapter`, `followScroll`
- Uses: settings, chapter, bars

### HIGHLIGHTS AND UNDERLINES ON THE PAGE
`app/letter-marks-page.js`, 54 lines

One mark per verse: { type:"span", kind:"hl"|"ul", b, c, v, s, e, q, color, text, g, t } s and e count letters in the verse, q is what they cover and g ties together everything drawn for one note.

- Gives: `spanIndex`, `indexSpans`, `decorate`, `wordsIn`, `redecorate`
- Uses: letter-marks, pdf-lines, marks, backup-open, start

### THE HIGHLIGHTER AND THE UNDERLINE PEN
`app/pen.js`, 117 lines

Drag over the words; the marks follow your finger, letter by letter.

- Gives: `pen`, `stroke`, `session`, `erasing`, `letterAt`, `strokeRanges`, `preview`, `commit`, `nearEdge`, `extend`, `endStroke`, `setPen`
- Uses: letter-marks, marks-check, settings, marks, tap, page-layout, scrolling, letter-marks-page, pen-note, bookmark, quick-tabs

### THE NOTE THAT GOES WITH AN UNDERLINE
`app/pen-note.js`, 31 lines

Opens when the underline pen is put down, or when an underline is tapped.

- Gives: `groupOf`, `noteFor`, `openNote`, `saveSpanNote`, `deleteSpanNote`
- Uses: marks, chapter

### THE BOOKMARK BUTTON
`app/bookmark.js`, 49 lines

Places a bookmark on a verse you can see.

- Gives: `placing`, `versesOnScreen`, `stopPlacing`, `startPlacing`, `placeMark`, `toolsFor`
- Uses: marks, chapter, tap, page-layout, scrolling, pen, quick-tabs, full-screen

### CONNECTING THE READER'S TOOLS
`app/reader-buttons.js`, 51 lines

Buttons and finger movements of the pens, and the settings for reading.

- Gives: `wireReader`
- Uses: marks-check, settings, chapter, page-layout, scrolling, pen, pen-note, bookmark, screens

### QUICK TABS
`app/quick-tabs.js`, 121 lines

Bookmarks you can reach from the page edge. A bookmark is a side tab if you said so for that one (quick: true/false). If you never said, two settings decide.

- Gives: `favoriteTab`, `favoriteTab`, `isQuick`, `TAB_COLORS`, `shortName`, `drawnTabs`, `tabList`, `armed`, `setQuick`, `drawTabs`, `drawToolButton`, `pressTools`, `openTab`, `showTabName`, `hideTabName`, `fanTabs`, `offerTimer`, `offerQuick`, `syncTabSettings`
- Uses: bible, settings, marks, chapter, tap, page-layout, page-turn, scrolling, pen, bookmark

### QUICK TABS: FINGERS AND SETTINGS
`app/quick-tabs-touch.js`, 56 lines

Tap, hold or slide along the side tabs.

- Gives: `wireTabs`
- Uses: settings, settings-groups, marks, pen, bookmark, quick-tabs

### THE TOUR
`app/tour.js`, 80 lines

Points at each thing and says what it does.

- Gives: `TOOL_TIP`, `TOUR`, `tourSteps`, `onScreen`, `tourTarget`, `startTour`, `showStep`, `wireTour`, `tourOffered`, `maybeTour`
- Uses: markup, letter-marks, settings, tap, page-turn, scrolling, pen, bookmark, screens

### FULL SCREEN
`app/full-screen.js`, 27 lines

Just the page, the side tabs and a way out.

- Gives: `fullPage`, `setFull`, `wireFull`
- Uses: device, settings, page-layout, quick-tabs, screens

### THE FINE BIBLE LOOK
`app/fine-look.js`, 82 lines

Drop capitals and running heads (and book title pages, a silk ribbon and gilt edges). Each is switched on and off by a class on the body, so nothing needs redrawing.

- Gives: `english`, `english`, `finish`, `showHeads`, `headsDue`, `headsSoon`, `LOOKS`, `applyLooks`, `wireLooks`
- Uses: bible, settings, marks, chapter, bars, page-layout, search-screen, full-screen, cover

### PRESS AND HOLD A VERSE TO COPY IT
`app/hold-copy.js`, 51 lines

The verse lights up after half a second and is copied when you let go (phones only allow copying then). Can be switched on and off in the settings.

- Gives: `toastTimer`, `toast`, `copyHeld`, `wireHold`
- Uses: markup, device, settings, chapter, pen, bookmark

### SEND A VERSE
`app/send.js`, 75 lines

By email, text message or the share menu of the phone.

- Gives: `sendAt`, `fillNumbers`, `showSend`, `fillSend`, `sendMessage`, `previewSend`, `copyVerse`, `wireSend`
- Uses: share-verse, bible, device, settings, chapter, page-layout, scrolling, pdf-screen

### READING ALOUD
`app/read-aloud.js`, 133 lines

One verse is spoken at a time. When it ends, the next one starts, and at the end of a chapter the page turns and keeps going (unless Settings say to stop there). It uses the voices of your phone or computer. reading-light.js shows the word, player-bar.js the bar.

- Gives: `speech`, `isReading`, `reading`, `turnNumber`, `utterance`, `pace`, `startReading`, `spokenLanguage`, `voiced`, `speakVerse`, `makeNextReady`, `nextVerse`, `stepVerse`, `readFrom`, `pauseReading`, `stopReading`
- Uses: markup, spoken-words, voice-list, bible, device, settings, chapter, tap, player-bar, reading-light, voice-settings, screens, start

### THE PLAYER
`app/player-bar.js`, 42 lines

The slim bar while the app reads aloud: place, voice, back, pause, on, speed and stop.

- Gives: `SPEEDS`, `playerMessage`, `drawPlayer`, `pauseLabel`, `nextSpeed`, `roomForPlayer`
- Uses: letter-marks, bible, settings, chapter, page-layout, quick-tabs, read-aloud, voice-settings

### SHOWING WHAT IS BEING READ
`app/reading-light.js`, 132 lines

The paragraph gets a soft color, the word a clear one, and the page moves along. The word is painted by the browser over the page (CSS.highlights). Older phones and the Linux window do not paint that: there a see-through box lies over the word. Nothing in the text is changed for it, so your own marks and notes stay as they are.

- Gives: `following`, `movingUntil`, `PAINTS`, `litWord`, `readingBlock`, `clearLight`, `showVerse`, `pieceOf`, `showWord`, `boxWord`, `keepInView`, `letGo`, `followAgain`, `backToReading`, `lightAgain`, `wireLetGo`, `wordLight`
- Uses: spoken-words, word-times, device, settings, tap, page-layout, page-turn, scrolling, read-aloud, player-bar, screens, start

### THE LIST OF VOICES
`app/voice-picker.js`, 105 lines

Settings, Listening, Voice: every voice with an easy name, its accent, man or woman, and whether it needs the internet. Listen to one, choose one, or give it a name of your own. The names come from core/voice-list.js.

- Gives: `voiceSex`, `keepNumber`, `voiceLanguage`, `voiceList`, `chosenVoice`, `openVoices`, `chooseVoice`, `changeVoice`, `showVoices`, `voiceRow`, `voiceMore`, `markTrying`, `wireVoices`
- Uses: voice-list, page-helpers, settings, tap, read-aloud, voice-settings

### SETTINGS FOR READING ALOUD
`app/voice-settings.js`, 83 lines

On or off, voice, speed, pitch, a try, and the way to the phone's own voice settings.

- Gives: `TRY`, `voiceCache`, `knownVoices`, `mayUse`, `mayUse`, `loadVoices`, `showVoiceSettings`, `voiceChanged`, `stopTrying`, `tryVoice`, `wireReading`, `firstOnScreen`
- Uses: markup, spoken-words, voice-list, device, settings, settings-groups, page-layout, read-aloud, player-bar, reading-light, voice-picker, start

### SCREENS, AND CHOOSING A BOOK AND CHAPTER
`app/screens.js`, 82 lines

Switches between the screens at the bottom.

- Gives: `SCREENS`, `isReading`, `closeAudio`, `showView`, `openSettings`, `pickBook`, `showTestament`, `pickChapter`, `choose`
- Uses: bible, settings, settings-groups, bars, page-layout, page-turn, search-home, study, scrolling, bookmark, send, read-aloud, reading-light, voice-settings

### THE CLOSED BIBLE
`app/cover.js`, 106 lines

A box built from flat pieces placed in 3D by the style sheet.

- Gives: `START_ANGLE`, `angle`, `turnBook`, `grains`, `grain`, `dressCover`, `behindCover`, `showCover`, `closeBook`
- Uses: settings, tap, bars, page-layout, sounds-on, read-aloud, screens, version-row

### OPENING THE CLOSED BIBLE
`app/cover-open.js`, 96 lines

Dragging turns it. Tapping knocks on it, swings the front cover open, zooms into the title page, then fades to your place in the text.

- Gives: `hideCover`, `openBible`, `wireCover`
- Uses: settings, bars, page-layout, page-turn, sounds-on, tour, screens, cover

### GIVE A FINISHED FILE TO THE PERSON
`app/save-file.js`, 28 lines

One place for all saving: PDF, backup, sound. The phone app has its own way.

- Gives: `saveFile`
- Uses: device

### PRINT AND SEND AS PDF
`app/pdf-screen.js`, 77 lines

The buttons for PDFs. The file itself is made in core/pdf-*.js.

- Gives: `pdfSource`, `sendFile`, `canShareFiles`, `sharePdf`, `keepPdf`, `showSendAs`, `savePdf`
- Uses: marks-check, pdf-bible, bible, text-loading, device, settings, marks, chapter, send, save-file

### VERSION AND UPDATE
`app/version-row.js`, 35 lines

Settings, "Update": which version this is, and the way to a newer one. The app itself never goes online for this. The button opens the page with the files in the browser of the phone or computer, and the person takes the new file there. An app that came from Google Play opens its page in Google Play instead: Google allows no other way.

- Gives: `VERSION`, `UPDATE_STEPS`, `openReleases`, `wireVersionRow`
- Uses: settings-check, device, settings, backup-open

### CONNECTING THE BUTTONS
`app/buttons.js`, 115 lines

Every button, switch and key of the screens.

- Gives: `wireUp`
- Uses: bible, settings, settings-groups, chapter, tap, verse-sheet, choice-sheet, bars, page-turn, search-screen, search-home, study, backup, scrolling, pen, reader-buttons, quick-tabs-touch, tour, full-screen, fine-look, hold-copy, send, read-aloud, voice-settings, screens, cover, pdf-screen, version-row, start

### START THE APP
`app/start.js`, 35 lines

Unpacks the text, reads your settings and draws the first page.

- Gives: `start`
- Uses: bible, text-loading, device, settings, chapter, backup-open, scrolling, tour, screens, cover, cover-open, buttons
