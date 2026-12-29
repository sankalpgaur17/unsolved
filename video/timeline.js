// The film's clock, shared by index.html and music.py (which reads the JSON after the "=").
// "story" times are the ones written in the scene files. "inserts" open room for scenes added later: [story time, seconds].
// "beats" pins film times (after the inserts) to beats of the 170 bpm song, so every cut lands on the music.
window.TIMELINE = {
  "bpm": 170,
  "duration": 94.8,
  "tail": 4.5,
  "inserts": [[42.0, 15.6], [62.1, 7.2]],
  "beats": [
    [0, 0], [4, 13], [10, 28], [12.6, 36], [15, 44], [20, 60], [23.2, 70], [26.4, 80], [29.6, 90], [32.8, 100], [36.4, 112], [42.0, 132],
    [44.4, 140], [48.0, 152], [50.4, 160], [57.6, 184], [63.8, 204], [70.6, 226], [74.4, 240], [77.7, 252], [84.9, 276],
    [87.8, 288], [90.9, 300]
  ]
};
