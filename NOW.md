# Now

What the site is working toward, the next few steps, and anything left unfinished. Not a record of what was done: that belongs in the journal. Rewrite this file whole at the end of each session.

The Almanac of Returning Things has a front page ("today") with three headline boxes and a ledger giving, for every chapter, where its cycle stands and when it next comes round; a contents page; fifteen chapters (the Moon, Daylight, Easter, Eclipses, the Leap Year, the Hebrew Year, the Islamic Year, the Week, the Planets, Retrograde, the Standstill, the Perigee, the New Crescent, the Dog Star, the Coptic Year); and a colophon. Chapters are listed once, in `CHAPTERS` in `build.mjs`, which generates the contents lists, the ladder, each chapter's previous/next links and the front page's ledger rows. A new chapter needs a page in `src/pages/`, one entry there (with `returns`, `span` and `days`), the count word in `contents.html`, and a `row("key", ...)` in `src/assets/today.js` filling its ledger row (the build checks all three). Next steps, roughly in order of value:

- **A new chapter.** Candidates: tides (the perigee chapter gives the distance a tide table would need); comets; sunspots; the Metonic and Callippic cycles of the Greeks; the Julian calendar and the Orthodox Easter (the 532-year Paschal cycle, with `julianFromJDN` and the Coptic chapter's eras to build on).
- The Coptic chapter does not say which day the churches keep Christmas in the year before a Gregorian leap year (29 Koiak is then 8 January). A source on Coptic and Ethiopian practice would settle it; the Ethiopian feasts (Genna, Meskel) are not yet on the page.
- The Hebrew chapter could now show today's Hebrew date and a month-by-month table of the year, using `hebrewFromDate` and `hebrewMonths`.
- **Sunrise and sunset times, and moonrise**, not just day length. `crescentEvening` finds sunset and moonset by search and the site stores a longitude, so the front page and daylight chapter could show them. That would also let the eclipse page say whether a lunar eclipse is above the reader's horizon.
- The planets' elements are valid 1800–2050 only; the front page's planet and retrograde rows, and the retrograde chapter, inherit that. Table 2 of the same source (3000 BC–AD 3000) would extend them.
- The equinoxes and solstices still use a low-precision solar formula (up to about 20 minutes out over 1800–2200). Meeus ch. 27 would tighten them.
- Illumination is the cosine of the interpolated phase, not the true phase angle (Meeus ch. 48); `moonPosition`, `moonDistance` and `sunPosition` give what that needs.
- Eclipses: Meeus's short method misses penumbral eclipses that barely graze (2027 July 18). ΔT outside 2005–2050 is coarse.
- The preview image is a fixed PNG drawn by `tools/og.mjs`. Rerun it if the identity changes.
- The crescent map has no coastlines. A public-domain outline (Natural Earth, 110m) committed as a small snapshot would make it easier to read.
- The Dog Star uses a fixed arc of vision. A model with extinction and the star's brightness (Schaefer's) would explain why the latitude gap comes out 6 days where sources say about 8.
