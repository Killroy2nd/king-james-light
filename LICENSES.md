# Sources and licenses

Checked at the sources on December 31, 2026. This list states facts; it is not legal advice.

## The program

Written for this app. Free for any noncommercial use, not for sale: [LICENSE.md](LICENSE.md), PolyForm Noncommercial 1.0.0. No outside code library is inside. The three fonts below are the only outside files besides the text.

## The text

| What | Where it comes from | What the source says |
| --- | --- | --- |
| King James, Pure Cambridge Edition | [scrollmapper/bible_databases](https://github.com/scrollmapper/bible_databases), KJVPCE | Public domain |
| Italics, Psalm titles, small capitals | [seven1m/open-bibles](https://github.com/seven1m/open-bibles), `eng-kjv.osis.xml`, made by eBible.org | Public domain. In the United Kingdom, printing needs letters patent from the Crown |

## Lettering

| What | Where it comes from | What the source says |
| --- | --- | --- |
| Figtree (buttons and menus), Latin letters | Google Fonts, version 9, taken on December 31, 2026 | SIL Open Font License 1.1, `data/fonts/figtree-LICENSE.txt` |
| EB Garamond | Google Fonts | SIL Open Font License 1.1, `data/fonts/eb-garamond-LICENSE.txt` |
| Libre Baskerville | Google Fonts | SIL Open Font License 1.1, "Libre Baskerville" is a reserved name, `data/fonts/libre-baskerville-LICENSE.txt` |

## Which voices are men or women

Phones do not tell this. `core/voice-facts.js` has a list for the voices that are known: codes, names, and man or woman.

- **Google voices of Android, voices of Windows, Edge and Apple:** from the lists of the [Readium Foundation, readium/speech](https://github.com/readium/speech/tree/main/json), looked up on December 31, 2026 (commit 195b2e25). BSD 3-Clause License, text below. Google itself publishes no such list for the codes of its phone voices.
- **Samsung:** only two English voices (`SMTf00`, `SMTm00`), after the names of the packages in which Samsung published them, "US English Female" (`com.samsung.SMT.lang_en_us_f00`) and "US English Male" (`com.samsung.SMT.lang_en_us_m00`), as listed on APKMirror. For its newer voices no source was found, so the app does not say.
- All other voices: the app does not say. The person can mark them in the list of voices.

```
BSD 3-Clause License

Copyright (c) 2024, Readium Foundation

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its
   contributors may be used to endorse or promote products derived from
   this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```
