# MOONWAKE

A 24-second Aftertide variation. A coastal cloud stretches into threads, the cloud and moon shear horizontally, and falling strips of moonlight throw ripples across the water. The two mixes share the same 720 frames.

## Rebuild locally

From the repository root, use Python with NumPy, Pillow and Playwright, desktop Edge, and FFmpeg and FFprobe on the path. Supply a local copy of Koloto's *Cedar Shed*.

```powershell
python scene/aftertide/moonwake/build.py --music "F:/CloudMusic/Koloto - Cedar Shed.mp3"
```

Add `--preview` for a twelve-frame contact sheet. The first run fetches the recordings and lunar map into `output/aftertide/moonwake/source/`. The renderer uses the local cache on subsequent runs. The full build writes `Moonwake.mp4` (music and effects) and `Moonwake-field.mp4` (effects only) into `output/aftertide/moonwake/`, checks the stereo and video durations, and decodes both files before replacing previous exports.

## Picture and sound credits

- Clouds, trees, shoreline and water use procedural geometry or textures. The moving lunar sphere uses the LROC color map from NASA's Scientific Visualization Studio. [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/)
- The music mix uses 24 seconds of *Cedar Shed* by Koloto, starting at 46.267 seconds in the supplied recording. The field mix retains the same wind and water cues.
- Both mixes use four Mixkit recordings: *Close sea waves loop* (1195), *Gentle sea wave* (1204), *Air woosh* (1489), and *Sea water splash* (1198). [Waves](https://mixkit.co/free-sound-effects/waves/) · [Whoosh](https://mixkit.co/free-sound-effects/whoosh/) · [Water](https://mixkit.co/free-sound-effects/water/) · [Mixkit license](https://mixkit.co/license/)

Keep the source assets, licensed music, contact sheets and both films in local storage.
