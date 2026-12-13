// Last-Mile Percentile sends one typed number in the fragment.
// Match the entire field. Never interpolate raw URL data into a calculation.
export function speedLink(hash) {
  if (!/^#(?:download|upload)-mbps=/.test(hash)) return null;
  const parts = /^#(download|upload)-mbps=(\d{1,6}(?:\.\d{1,6})?)$/.exec(hash);
  const mbps = Number(parts?.[2]);
  if (!(mbps >= 0.0001 && mbps <= 100000)) return {invalid: true};
  return {direction: parts[1], mbps, kbps: Number((mbps * 1000).toFixed(3))};
}
