# Music licences

Ambient background music in Serendipity is **open-source CC0** (public domain dedication). Tracks are bundled under `public/music/` as Ogg Vorbis loops. Sound is **off by default**; enable it with the **Sound** control in the chrome.

All tracks below are used under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Attribution is optional under CC0; we credit artists on the About page and here for clarity.

| File | Title | Artist | Source | Licence |
| --- | --- | --- | --- | --- |
| `persistence.ogg` | Persistence | James Gargette (cinameng) | https://opengameart.org/content/persistence | CC0 |
| `aquaria.ogg` | Aquaria | cynicmusic | https://opengameart.org/content/aquaria | CC0 |
| `forest.ogg` | Forest Ambience | TinyWorlds | https://opengameart.org/content/forest-ambience | CC0 |
| `desert.ogg` | Desert Loop (Lo-Fi Remaster) | iamoneabe | https://opengameart.org/content/desert-loop-lo-fi-remaster | CC0 |
| `rain.ogg` | AMB Rain Loop 1 | XeonFolf | https://opengameart.org/content/amb-rain-loop-1 | CC0 |
| `scifi.ogg` | Scifi City – Ambient Loop | TinyWorlds | https://opengameart.org/content/scifi-city-ambient-loop | CC0 |
| `calm.ogg` | Calm Loop | wipics | https://opengameart.org/content/calm-loop | CC0 |
| `ethereal.ogg` | Ethereal Loop | wipics | https://opengameart.org/content/ethereal-loop | CC0 |
| `overshadow.ogg` | Overshadow | James Gargette (cinameng) | https://opengameart.org/content/overshadow | CC0 |
| `peaceful.ogg` | Peaceful Theme | Pebonius | https://opengameart.org/content/peaceful-theme | CC0 |

## Theme mood → track

Themes set a `musicMood` in `src/lib/themes/definitions.ts`. Moods map to tracks in `src/lib/music/tracks.ts`:

| Mood | Track | Themes (examples) |
| --- | --- | --- |
| `stars` | Persistence | Celestial |
| `tide` | Aquaria | Ocean, Coral Reef, Deep Well |
| `canopy` | Forest Ambience | Forest |
| `heat` | Desert Loop | Desert Dusk, Wheatfield, Saffron Dust |
| `rain` | AMB Rain Loop 1 | Rain on Glass |
| `neon` | Scifi City | Tokyo Neon, Midnight Jazz, Cinema Red |
| `ink` | Calm Loop | Ink & Paper |
| `garden` | Peaceful Theme | Botanical |
| `north` | Ethereal Loop | Aurora |
| `ember` | Peaceful Theme | Candlelit Library, Paper Lantern |
| `concrete` | Scifi City | Brutalist, Mercury, Machinery |
| `mist` | AMB Rain Loop 1 | Fog Moor |
| `magma` | Overshadow | Volcanic |
| `glass` | Ethereal Loop | Arctic Ice |
| `fruit` | Desert Loop | Orchard Dusk |

## Notes

- Files were re-encoded to Ogg Vorbis for size and smoother HTML5 looping than MP3.
- Original downloads remain available at the OpenGameArt source URLs above.
- No generative Web Audio synthesis is used for background music.
