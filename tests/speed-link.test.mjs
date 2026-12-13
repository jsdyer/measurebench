import test from 'node:test';
import assert from 'node:assert/strict';
import {speedLink} from '../web/speed-link.mjs';

test('transfer links use decimal Mbps with exact conversion to kb/s', () => {
  assert.deepEqual(speedLink('#download-mbps=125.2'), {direction:'download', mbps:125.2, kbps:125200});
  assert.equal(speedLink('#upload-mbps=0.0532').kbps, 53.2);
  assert.equal(speedLink('#upload-mbps=0.0001').kbps, 0.1);
  assert.equal(speedLink('#download-mbps=100000').kbps, 100000000);
  assert.equal(speedLink('#download-mbps=27.182818').kbps, 27182.818);
  assert.equal(speedLink('#transfer'), null);
  for (const s of ['', '0', '0.00001', '100001', 'NaN', '-1', '1&city=Toronto',
                   '50&upload-mbps=12', '4%20', '1e3', '10<img>', '2.123456789']) {
    assert.equal(speedLink('#download-mbps=' + s).invalid, true);
  }
});
