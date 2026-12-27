# Host voice clips

The Tomorrow FM host is a set of short recordings, not live text-to-speech, so it sounds the same on every phone.

Regenerate (needs Python, about 350 MB of model files from the kokoro-onnx GitHub releases, and ffmpeg):

    pip install kokoro-onnx soundfile
    # download kokoro-v1.0.onnx and voices-v1.0.bin from
    # https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
    python3 gen.py

Then rebuild `src/content/hostClips.ts` from the mp3 files. Kokoro and its weights are Apache-2.0.
The lines cannot include the person's name or dreams, because the clips are recorded ahead of time.
