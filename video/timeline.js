// The film's clock, shared by index.html and music.py (which reads the JSON after the "=").
// "story" times are the ones written in the scene files. "inserts" open room for scenes added later: [story time, seconds].
// "beats" pins film times (after the inserts) to beats of the 170 bpm song, so every cut lands on the music.
window.TIMELINE = {
  "bpm": 170,
  "duration": 94.8,
  "tail": 4.5,
  "inserts": [[42.0, 15.6], [62.1, 7.2]],
  "beats": [
    [0, 0], [12.6, 40], [15, 48], [20, 64], [23.2, 74], [26.4, 84], [29.6, 94], [32.8, 104], [36.4, 116], [42.0, 136],
    [44.4, 144], [48.0, 156], [50.4, 164], [57.6, 188], [63.8, 208], [70.6, 230], [74.4, 244], [77.7, 256], [84.9, 280],
    [87.8, 292], [90.9, 304]
  ]
};
