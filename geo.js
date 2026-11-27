/* Rwanda TM 2005 / ITRF2005 <-> WGS84 (GRS80): TM, lat0 = 0, lon0 = 30 E, k0 = 0.9999, FE 500000, FN 5000000.
   Krüger series (6th order), accuracy well below 1 mm inside Rwanda. */
(function (g) {
  "use strict";
  const a = 6378137, f = 1 / 298.257222101, k0 = 0.9999, lon0 = 30 * Math.PI / 180, FE = 500000, FN = 5000000;
  const n = f / (2 - f), n2 = n * n, n3 = n2 * n, n4 = n3 * n, n5 = n4 * n, n6 = n5 * n;
  const A = a / (1 + n) * (1 + n2 / 4 + n4 / 64 + n6 / 256);
  const al = [0, n / 2 - 2 * n2 / 3 + 5 * n3 / 16 + 41 * n4 / 180 - 127 * n5 / 288 + 7891 * n6 / 37800,
    13 * n2 / 48 - 3 * n3 / 5 + 557 * n4 / 1440 + 281 * n5 / 630 - 1983433 * n6 / 1935360,
    61 * n3 / 240 - 103 * n4 / 140 + 15061 * n5 / 26880 + 167603 * n6 / 181440,
    49561 * n4 / 161280 - 179 * n5 / 168 + 6601661 * n6 / 7257600,
    34729 * n5 / 80640 - 3418889 * n6 / 1995840, 212378941 * n6 / 319334400];
  const be = [0, n / 2 - 2 * n2 / 3 + 37 * n3 / 96 - n4 / 360 - 81 * n5 / 512 + 96199 * n6 / 604800,
    n2 / 48 + n3 / 15 - 437 * n4 / 1440 + 46 * n5 / 105 - 1118711 * n6 / 3870720,
    17 * n3 / 480 - 37 * n4 / 840 - 209 * n5 / 4480 + 5569 * n6 / 90720,
    4397 * n4 / 161280 - 11 * n5 / 504 - 830251 * n6 / 7257600,
    4583 * n5 / 161280 - 108847 * n6 / 3991680, 20648693 * n6 / 638668800];
  const e = Math.sqrt(f * (2 - f));
  function toTM(lat, lon) {
    const phi = lat * Math.PI / 180, lam = lon * Math.PI / 180 - lon0;
    const t = Math.sinh(Math.atanh(Math.sin(phi)) - e * Math.atanh(e * Math.sin(phi)));
    const xi = Math.atan2(t, Math.cos(lam)), eta = Math.atanh(Math.sin(lam) / Math.sqrt(1 + t * t));
    let x = xi, y = eta;
    for (let j = 1; j <= 6; j++) { x += al[j] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta); y += al[j] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta); }
    return { e: FE + k0 * A * y, n: FN + k0 * A * x };
  }
  function toWGS(E, N) {
    const xi = (N - FN) / (k0 * A), eta = (E - FE) / (k0 * A);
    let x = xi, y = eta;
    for (let j = 1; j <= 6; j++) { x -= be[j] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta); y -= be[j] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta); }
    const chi = Math.asin(Math.sin(x) / Math.cosh(y));
    let phi = chi;
    for (let i = 0; i < 6; i++) phi = Math.asin(Math.tanh(Math.atanh(Math.sin(chi)) + e * Math.atanh(e * Math.sin(phi))));
    const lam = Math.atan2(Math.sinh(y), Math.cos(x));
    return { lat: phi * 180 / Math.PI, lon: (lam + lon0) * 180 / Math.PI };
  }
  g.TM05 = { toTM, toWGS };
})(typeof window !== "undefined" ? window : globalThis);
