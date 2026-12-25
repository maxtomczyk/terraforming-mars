import {expect} from 'chai';
import {getScrollCue} from '@/client/components/desktop/ScrollCue';

describe('ScrollCue', () => {
  for (const run of [
    {name: 'empty', offset: 0, visible: 0, total: 0, expected: {before: false, after: false}},
    {name: 'everything fits', offset: 0, visible: 300, total: 300, expected: {before: false, after: false}},
    {name: 'a rounding error', offset: 0, visible: 300, total: 302, expected: {before: false, after: false}},
    {name: 'at the start', offset: 0, visible: 300, total: 900, expected: {before: false, after: true}},
    {name: 'almost at the start', offset: 1.5, visible: 300, total: 900, expected: {before: false, after: true}},
    {name: 'in the middle', offset: 200, visible: 300, total: 900, expected: {before: true, after: true}},
    {name: 'almost at the end', offset: 598.4, visible: 300, total: 900, expected: {before: true, after: false}},
    {name: 'at the end', offset: 600, visible: 300, total: 900, expected: {before: true, after: false}},
    {name: 'pulled past the start', offset: -40, visible: 300, total: 900, expected: {before: false, after: true}},
    {name: 'pulled past the end', offset: 640, visible: 300, total: 900, expected: {before: true, after: false}},
  ]) {
    it('tells where there is more to see: ' + run.name, () => {
      expect(getScrollCue(run)).deep.eq(run.expected);
    });
  }
});
