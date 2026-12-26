import {expect} from 'chai';
import {QualityTrial} from '@/client/components/desktop/map3d/QualityTrial';

describe('QualityTrial', () => {
  function trialWith(...times: ReadonlyArray<number>): QualityTrial {
    const trial = new QualityTrial();
    for (const time of times) {
      trial.add(time);
    }
    return trial;
  }

  function frames(count: number, time: number): Array<number> {
    return Array.from({length: count}, () => time);
  }

  for (const run of [
    {name: 'fast', times: frames(50, 16), expected: {quality: 'high', medianTime: 16}},
    {name: 'slow', times: frames(50, 40), expected: {quality: 'low', medianTime: 40}},
    {name: 'slow only at the start', times: [...frames(10, 200), ...frames(40, 16)], expected: {quality: 'high', medianTime: 16}},
    {name: 'a few slow frames', times: [...frames(35, 16), ...frames(15, 60)], expected: {quality: 'high', medianTime: 16}},
    {name: 'hidden for a while', times: [...frames(30, 16), 5000, ...frames(20, 16)], expected: {quality: 'high', medianTime: 16}},
    {name: 'so slow that it is certain early', times: frames(31, 900), expected: {quality: 'low', medianTime: 900}},
  ] as const) {
    it('chooses the quality: ' + run.name, () => {
      const trial = trialWith(...run.times);

      expect(trial.isRunning).is.false;
      expect({quality: trial.quality, medianTime: trial.medianTime}).deep.eq(run.expected);
    });
  }

  it('starts with high quality', () => {
    const trial = trialWith(...frames(30, 40));

    expect(trial.isRunning).is.true;
    expect(trial.quality).eq('high');
  });
});
