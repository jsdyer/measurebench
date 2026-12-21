import test from 'node:test';import assert from 'node:assert/strict';import {UNITS,calculate,convert,transfer,energy,duration}from '../web/model.mjs';
const near=(a,b,t=1e-8)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`);
test('bits and bytes produce correct ideal transfer time',()=>{assert.equal(calculate('100 GB at 100 Mbps').value,8000);assert.equal(calculate('100 GB at 100 MB/s').value,1000);});
test('IEC storage and efficiency are independent',()=>{near(transfer('1 GiB','1 Gbps',80).value,10.73741824);near(convert(1,'TB','GiB').value,931.3225746154785);});
test('realistic energy and cost',()=>{const r=calculate('1500 W for 8 hours at 0.15 CAD/kWh');assert.equal(r.value,12);assert.match(r.detail,/1.8 CAD/);assert.equal(energy('1 kW','30 min').value,.5);});
test('conversions use exact international definitions',()=>{assert.equal(calculate('12 miles to km').value,19.312128);near(convert(2,'US cups','mL').value,473.176473);assert.equal(convert(1,'imperial gallon','L').value,4.54609);near(convert(1,'acre','m2').value,4046.8564224);});
test('temperature offsets and absolute zero',()=>{near(convert(32,'F','C').value,0);near(convert(-40,'C','F').value,-40);assert.throws(()=>convert(-274,'C','K'),/absolute zero/);});
test('arbitrary valid input beyond examples',()=>{near(calculate('327.5 nautical miles to km').value,606.53);near(calculate('55 hands to cm').value,558.8);});
test('incompatible and ambiguous units fail visibly',()=>{assert.throws(()=>calculate('2 cups to mL'),/ambiguous/);assert.throws(()=>calculate('1 kg to L'),/Cannot convert/);assert.throws(()=>calculate('1 MB to Mb/s'),/Cannot convert/);});
test('reject nonfinite, negative transfer and invalid efficiency',()=>{assert.throws(()=>transfer('1 GB','0 Mbps'));assert.throws(()=>transfer('-1 GB','10 Mbps'));assert.throws(()=>transfer('1 GB','1 Mbps',101));assert.throws(()=>calculate('1e999 kg to lb'));assert.throws(()=>energy('1 W','-2 h'));});
test('no expression or HTML execution grammar',()=>{assert.throws(()=>calculate('alert(1)'));assert.throws(()=>calculate('<img src=x onerror=alert(1)>'));assert.throws(()=>calculate('1+2 to m'));});
test('large durations and zero stay readable',()=>{assert.equal(duration(0),'0 seconds');assert.equal(duration(90061),'1 day, 1 hour, 1 minute, 1 second');assert.equal(calculate('0 GB at 100 Mbps').value,0);});
test('query length is bounded',()=>assert.throws(()=>calculate('a'.repeat(301))));

test('milliwatt and megawatt symbols keep their SI case',()=>{assert.equal(convert(1,'mW','W').value,.001);assert.equal(convert(1,'MW','W').value,1000000);assert.throws(()=>convert(1,'mw','W'),/ambiguous/);});

test('duration rounds readable seconds without losing calculation precision',()=>{const r=calculate('100 GB at 3 Gbps');assert.equal(r.headline,'4 minutes, 26.7 seconds');near(r.value,800/3);assert.equal(duration(59.99),'1 minute');assert.equal(duration(86399.99),'1 day');assert.equal(duration(1.04),'1 second');});

import {race} from '../web/explore.mjs';
test('decimal transfer deadlines include overhead and cap progress at completion',()=>{
 const r=race(1,10,50,20);
 assert.ok(Math.abs(r.needed-26.66666667)<1e-6);
 assert.equal(r.rows.at(-1).seconds,800);
 assert.equal(r.rows.at(-1).share,.75);
 assert.equal(r.rows.at(-2).share,1);
 assert.throws(()=>race(1,0,100,20));
});

import {capacity} from '../web/explore.mjs';
test('deadline limit in MB uses line speed once and remains reversible', () => {
  assert.deepEqual(capacity(1,100,100), {mb:750,useful:100});
  assert.deepEqual(capacity(1,80,100), {mb:600,useful:80});
  near(race(1,1,100,100).needed, 8000 / 60);
  near(race(capacity(2,75,125).mb/1000,2,75,125).needed,125);
  for (const bad of [[0,100,100],[1,0,100],[1,101,100],[1,90,0],[1,90,NaN],[1e300,100,1e200]])
    assert.throws(() => capacity(...bad));
});

test('inches can be the source or destination with either separator', () => {
  near(calculate('12 in to cm').value, 30.48);
  near(calculate('12 in in cm').value, 30.48);
  near(calculate('30.48 cm in in').value, 12);
  near(calculate('12 in in in').value, 12);
});

test('every unit-picker combination agrees with direct conversion', () => {
  const groups = {
    temperature: ['C', 'F', 'K'],
    storage: ['b', 'B', 'kB', 'MB', 'GB', 'TB', 'PB', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB'],
    rates: ['Mbps', 'Gbps', 'MB/s', 'MiB/s']
  };
  for (const [unit, category] of UNITS) (groups[category] ??= []).push(unit);
  for (const options of Object.values(groups)) {
    for (const from of options) for (const to of options) {
      const query = '1 ' + from + ' to ' + to;
      assert.equal(calculate(query).value, convert(1, from, to).value, query);
    }
  }
});
