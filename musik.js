// Egna melodier för Pixelboy. Noter: "A4:4" = A i fjärde oktaven, fyra sextondelar. "-" = paus, "x"/"X" = trumma (brus).
(function () {
  'use strict';

  // Ackordens grundton och kvint för baslinjen.
  const ACKORD = {
    C: ['C3', 'G3'], Am: ['A2', 'E3'], Dm: ['D3', 'A3'], D: ['D3', 'A3'], E: ['E2', 'B2'],
    F: ['F2', 'C3'], G: ['G2', 'D3'], A: ['A2', 'E3'], Em: ['E2', 'B2'], B: ['B2', 'F#3']
  };

  // Bygger en baslinje: två ackord per takt, takten = 16 sextondelar.
  function bas(halvtakter, monster) {
    return halvtakter.map((a) => {
      const [g, k] = ACKORD[a];
      if (monster === 'lugn') return `${g}:4 ${k}:4`;
      return `${g}:2 ${k}:2 ${g}:2 ${k}:2`;
    }).join(' ');
  }

  function upprepa(s, n) {
    return new Array(n).fill(s).join(' ');
  }

  window.Musik = {
    // Kassettmenyn: lugn och glad, C-dur.
    meny: {
      tempo: 112,
      kanaler: [
        {
          vag: 'puls25', volym: 0.28,
          noter: 'C5:4 E5:4 G5:4 E5:4  F5:4 A5:4 G5:8  E5:4 D5:4 C5:4 D5:4  E5:8 G4:8 ' +
                 'A4:4 C5:4 E5:4 C5:4  D5:4 F5:4 E5:8  D5:4 C5:4 B4:4 D5:4  C5:16'
        },
        {
          vag: 'triangel', volym: 0.5,
          noter: bas(['C', 'C', 'F', 'C', 'C', 'G', 'C', 'G', 'Am', 'Am', 'Dm', 'C', 'G', 'G', 'C', 'C'], 'lugn')
        }
      ]
    },

    // Tetris: snabb och lite folkvisaktig, a-moll. Egen melodi.
    tetris: {
      tempo: 150,
      kanaler: [
        {
          vag: 'puls50', volym: 0.26,
          noter: 'A4:4 E5:2 D5:2 C5:2 B4:2 A4:4  C5:2 E5:2 A5:4 G5:2 F5:2 E5:4 ' +
                 'D5:4 F5:2 A5:2 G5:2 F5:2 E5:4  C5:2 E5:2 D5:2 C5:2 B4:4 -:4 ' +
                 'A4:2 B4:2 C5:2 D5:2 E5:4 C5:4  F5:4 E5:2 D5:2 C5:4 A4:4 ' +
                 'B4:2 C5:2 D5:4 G4:2 B4:2 D5:4  E5:4 B4:4 A4:8'
        },
        {
          vag: 'triangel', volym: 0.55,
          noter: bas(['Am', 'Am', 'Am', 'Am', 'Dm', 'Dm', 'E', 'E', 'Am', 'Am', 'F', 'F', 'G', 'G', 'E', 'Am'])
        },
        { vag: 'brus', volym: 0.12, noter: upprepa('x:4 X:4 x:4 X:4', 8) }
      ]
    },

    // Tegelkross: studsig och glad, D-dur.
    tegelkross: {
      tempo: 160,
      kanaler: [
        {
          vag: 'puls25', volym: 0.26,
          noter: 'D5:2 -:2 D5:2 F#5:2 A5:4 F#5:4  G5:2 -:2 G5:2 B5:2 A5:8 ' +
                 'F#5:2 E5:2 D5:2 E5:2 F#5:4 D5:4  E5:2 C#5:2 A4:4 E5:4 -:4 ' +
                 'D5:2 -:2 D5:2 F#5:2 A5:4 F#5:4  G5:2 F#5:2 E5:2 G5:2 B5:4 A5:4 ' +
                 'F#5:2 A5:2 G5:2 E5:2 C#5:4 E5:4  D5:8 -:8'
        },
        {
          vag: 'triangel', volym: 0.55,
          noter: bas(['D', 'D', 'G', 'G', 'D', 'D', 'A', 'A', 'D', 'D', 'G', 'G', 'A', 'A', 'D', 'D'])
        },
        { vag: 'brus', volym: 0.12, noter: upprepa('x:2 x:2 X:4 x:2 x:2 X:4', 8) }
      ]
    },

    // Stjärnjakt: drivande rymdtema, e-moll.
    stjarnjakt: {
      tempo: 140,
      kanaler: [
        {
          vag: 'puls50', volym: 0.24,
          noter: 'E5:2 -:2 E5:2 G5:2 B5:4 A5:2 G5:2  F#5:4 D5:4 E5:8 ' +
                 'E5:2 -:2 E5:2 G5:2 B5:4 D6:2 B5:2  C6:4 B5:2 A5:2 B5:8 ' +
                 'A5:2 G5:2 F#5:2 G5:2 A5:4 B5:4  G5:2 F#5:2 E5:2 F#5:2 G5:4 E5:4 ' +
                 'C5:4 D5:4 E5:4 F#5:4  E5:8 B4:8'
        },
        {
          vag: 'triangel', volym: 0.55,
          noter: bas(['Em', 'Em', 'D', 'Em', 'Em', 'Em', 'C', 'B', 'D', 'D', 'Em', 'Em', 'C', 'D', 'Em', 'B'])
        },
        { vag: 'brus', volym: 0.12, noter: upprepa('X:4 x:2 x:2 X:4 x:2 x:2', 8) }
      ]
    }
  };
})();
