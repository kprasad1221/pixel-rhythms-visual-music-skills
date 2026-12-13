"""Rebuild the Bell Vault III texture strip from four aligned Daydream exports.

python tools/score.py --stems /path/to/exports
Requires ffmpeg, numpy and scipy. The playable mix is a separate, unmodified file.
"""
import argparse
import subprocess
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter1d, median_filter
from scipy.signal import find_peaks, butter, sosfiltfilt

RATE, HZ, WINDOW, BINS = 24000, 60, 2048, 32
HOP = RATE // HZ
FREQ = np.fft.rfftfreq(WINDOW, 1/RATE)


def read(folder, stem):
    pcm = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(folder/f'bell-{stem}.flac'),
                                   '-ar', str(RATE), '-ac', '1', '-f', 'f32le', '-'])
    return np.frombuffer(pcm, '<f4')


def spectrum(wave):
    padded = np.pad(wave, (WINDOW//2, WINDOW//2-1))
    frames = np.lib.stride_tricks.sliding_window_view(padded, WINDOW)[::HOP]
    return np.abs(np.fft.rfft(frames*np.hanning(WINDOW).astype('f'), axis=1)).astype('f')


def band(x, lo, hi):
    return x[:, (FREQ >= lo) & (FREQ < hi)]


def norm(x, bottom=.012):
    scaled = x/max(1.e-6, np.percentile(x, 98.5))
    return np.clip((scaled-bottom)/(1-bottom), 0, 1)**.72


def energy(x, lo, hi):
    return norm(np.linalg.norm(band(x, lo, hi), axis=1))


def transients(x, hold, threshold):
    peaks, _ = find_peaks(x, prominence=threshold, height=threshold, distance=hold*HZ)
    hits = np.zeros_like(x)
    hits[peaks] = x[peaks]
    return hits


def trace(keys, pitch):
    # A two-sided window around a rising crossing retains the signed shape.
    # A little circular smoothing before writing prevents harmonics aliasing.
    x = sosfiltfilt(butter(3, [155, 3800], 'bandpass', fs=RATE, output='sos'), keys)
    x = np.pad(x, 512)
    result = np.zeros((len(pitch), BINS))
    for i, f in enumerate(pitch):
        period = RATE / f
        start = 512+i*HOP
        mid = x[start-128:start+129]
        crossings = np.nonzero((mid[:-1] <= 0) & (mid[1:] > 0))[0]
        if not len(crossings):
            continue
        # Prefer a steep crossing near the window centre.
        p = crossings[np.argmax(np.diff(mid)[crossings] * np.exp(-((crossings-128)/period)**2))]
        origin = p-mid[p]/(mid[p+1]-mid[p])
        t = origin+np.arange(BINS)*period/BINS
        shape = np.interp(t, np.arange(len(mid)), mid)
        shape -= np.mean(shape)
        result[i] = shape/max(np.max(abs(shape)), .008)
    return gaussian_filter1d(result, 1.15, axis=1, mode='wrap')


def main(folder, output):
    keys = read(folder, 'keys')
    bass = energy(spectrum(read(folder, 'bass')), 28, 120)
    drums = spectrum(read(folder, 'drums'))
    low = energy(drums, 35, 130)
    kick = transients(low, .205, .34)
    hats = transients(energy(drums, 5600, 11500), .068, .16)
    bed = energy(spectrum(read(folder, 'other')), 140, 3200)
    spec = spectrum(keys)
    lead = energy(spec, 170, 1550)
    pad = gaussian_filter1d(.63*bed+.37*lead, 10)
    # In a polyphonic stem the strongest partial is a pitch cue, not a transcription.
    peaks = FREQ[(FREQ >= 175) & (FREQ < 1450)][np.argmax(band(spec, 175, 1450), axis=1)]
    pitch = median_filter(peaks, 5)
    register = np.clip(np.log2(pitch/185.)/3, 0, 1)
    upper = band(spec, 460, 5000)
    arp = norm(np.linalg.norm(np.maximum(0, np.diff(upper, axis=0, prepend=upper[:1])), axis=1))
    # Estimate release from energy remaining as the direct signal recedes.
    dry = .68*lead+.32*bed
    release = np.zeros_like(dry)
    for i in range(1, len(dry)):
        release[i] = max(dry[i], release[i-1]*np.exp(-1/(HZ*.72)))
    tail = np.clip((release-dry)*1.45, 0, 1)
    cycles = trace(keys, pitch)
    rows = np.column_stack((bass, kick, pad, lead, register, arp, hats, tail, .5+.5*cycles))
    assert rows.shape == (120*HZ, 8+BINS) and np.isfinite(rows).all()
    output.write_bytes(np.rint(rows*255).astype('u1').tobytes())
    for a,b in [(0,5),(36,44),(55,60),(116,120)]:
        window = rows[a*HZ:b*HZ,:8]
        print(a,b,'attacks', (window[:,1]>0).sum(), 'mean', np.round(window.mean(0),3))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--stems', type=Path, required=True)
    parser.add_argument('--output', type=Path, default=Path('dist/assets/bell-iii.bin'))
    args = parser.parse_args()
    main(args.stems, args.output)
