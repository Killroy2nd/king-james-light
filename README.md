# King James Bible, Light Edition

The small, simple King James Bible for your phone. Free. It works without the internet. No account, no ads, no tracking.

| | | | | |
| --- | --- | --- | --- | --- |
| ![The closed Bible](screenshots/1-cover.png) | ![Psalm 23](screenshots/2-reading.png) | ![Marks and a note](screenshots/3-marks.png) | ![A verse with its colors and buttons](screenshots/15-verse.png) | ![Reading aloud](screenshots/14-reading-aloud.png) |

## What it can do

- **Read** all 66 books: turn pages or scroll, change size, font and colors, full screen
- **Search** for a word or a place such as John 3:16, even with a small typing mistake
- **Mark** verses in five colors, underline, write notes, pin notes to the page, place bookmarks
- **Listen:** the voices of your phone read aloud, from any verse on. The verse is tinted, the word being read is marked, and the page moves along. Choose a voice by accent, man or woman, and set speed and pitch
- **Share** a verse, or save a verse, chapter, book or the whole Bible as a PDF to print
- **Backup** of your notes, marks and settings in one file that you keep yourself. Save it, share it, and bring it back on a new phone: add it to what is there, or replace everything, with Undo. Or share only your settings

## Install

Take `king-james-light-….apk` from the Releases page and open it on a phone with Android 8 or newer. Android asks once whether your browser or file app may install apps. A newer version goes over the old one, your notes stay. Settings, "About and update" shows your version and opens the download page.

## Free, and not for sale

You may use, download, share and change this app for free, for any purpose that is not commercial. You may not sell it, and you may not earn money with it, for example with ads. The terms: [PolyForm Noncommercial 1.0.0](LICENSE.md). The words of the King James Bible themselves belong to everybody.

## Your notes

They stay on your phone. Nobody else can see them, and the app is not even allowed to use the internet. (Some voices of a phone work over the internet. The app marks them, and uses one only if you choose it.) So please save a backup now and then: Settings, Backup.

The full [privacy policy](PRIVACY.md) is short, and also in the app.

## The text

All 31,102 verses are checked against a fixed checksum (`node tools/text_check.js`). Where the text comes from is in [LICENSES.md](LICENSES.md).

## For people who want to change something

- `docs/PARTS.md` lists all parts. Every file has a title for Ctrl+F and says in plain words what it does.
- Build: `node tools/build.js`, then `node tools/android.js` for the phone. Node.js 20 or newer, no other packages.
- For Google Play: `node tools/play.js` makes the app bundle with Google's bundletool (Apache License 2.0, not part of the app) and proves that it holds the same app. Texts and pictures of the store page are in `store/`, the steps in `docs/GOOGLE-PLAY.md`.
- Tests: `node tests/test_core.js`, `node tests/test_phone.js`, `node tests/test_aloud.js`, `node tests/test_look.js`, `node tests/test_backup.js`
- The build stops when a text promises something the app cannot do.
