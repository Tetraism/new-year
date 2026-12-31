# New Year Countdown

Live at [newyear.giamat13.com](https://newyear.giamat13.com).

Open [index.html](index.html) in a browser. All assets are included, so the countdown works offline.

Choose **Tetraist** (default) or **Gregorian** at the top. The browser remembers your choice. Shared links include the selected target in `?calendar=tetra` or `?calendar=gregorian`.

Both countdowns use 12 hours per day, 144 minutes per hour and 144 seconds per minute. The last ten Tetraist seconds fill the screen. The greeting lasts until the next local day at the same clock time. Opening the page during the first Tetraist minute plays the show.

The offline calendar constants follow [logic.json](https://github.com/Tetraism/calendar/blob/main/logic.json) and [logic.js](https://github.com/Tetraism/calendar/blob/main/logic.js) v2.2.0. Year 0 began on January 13, 2026. Tetraist New Year uses 1 A Manesis at 00:000:000 (06:15:30 local, rounded as in tetraUnitsToGreg). Gregorian New Year uses January 1 at local midnight (08:125:058 Tetraist). The 64,886-unit clock offset applies only to clock readings.

## Controls

| Action | Effect |
| --- | --- |
| Click or tap the sky | Launch a firework at that spot. |
| Drag across the sky | Draw a trail of sparks. |
| Press and hold, then release when the ring turns pink | Launch a heart-shaped firework. |
| Move the mouse or drag on a touchscreen | Tilt the year and shift the scenery, even during the midnight show. Hover over a time unit to lift it. |
| Hold the right mouse button and drag | Move a fountain of sparks with the pointer. |
| Scroll the mouse wheel | Swirl the stars in the direction you scroll. |
| Press and hold a fountain on the lake | Run that fountain until you release it. |
| Hold `←` or `→` | Run the left or right fountain. Hold both keys to run both fountains. |
| `Space` | Launch one firework. |
| Double tap | A grand double burst. |
| Swipe up quickly | Launch a rocket. |
| Draw a circle | A ring of that size. |
| Two fingers | Two fireworks at once. |
| Shake the phone | A volley. |
| Hold for three seconds | A heart finale. |
| `1` to `9`, `0` | Pick a firework kind, once unlocked. |
| `M` or the speaker button | Turn sound on or off. |
| The share button | Open the device's share menu, or copy the link where there is none. |
| `F` | Enter or exit full screen in supported browsers. |

Sound starts on; the browser may hold it back until the first tap or key press. The page respects your device's reduced motion setting.

## License

The code is available under the [MIT License](LICENSE). See the [Montserrat license](assets/fonts/montserrat-license.txt) for the bundled font.
