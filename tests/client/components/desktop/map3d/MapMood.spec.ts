import {expect} from 'chai';
import {MapMood} from '@/client/components/desktop/map3d/MapMood';

describe('MapMood', () => {
  it('goes from red air with dust to blue air with clouds', () => {
    const barren = MapMood.at(0);
    const terraformed = MapMood.at(1);

    expect(barren.air[0]).is.greaterThan(barren.air[2]);
    expect(terraformed.air[2]).is.greaterThan(terraformed.air[0]);
    expect([barren.dust, barren.clouds]).deep.eq([1, 0]);
    expect([terraformed.dust, terraformed.clouds]).deep.eq([0, 1]);
  });

  it('gets brighter with every step', () => {
    const moods = Array.from({length: 21}, (_, step) => MapMood.at(step / 20));

    for (const [index, mood] of moods.slice(1).entries()) {
      expect(mood.sunIntensity).is.greaterThan(moods[index].sunIntensity);
      expect(mood.skyIntensity).is.greaterThan(moods[index].skyIntensity);
      expect(mood.saturation).is.greaterThan(moods[index].saturation);
    }
  });

  for (const level of [.3, .6]) {
    it(`does not jump at ${level}`, () => {
      const [before, after] = [MapMood.at(level - 1e-6), MapMood.at(level + 1e-6)];

      expect(before.sunIntensity).closeTo(after.sunIntensity, .001);
      for (const [index, value] of before.air.entries()) {
        expect(value).closeTo(after.air[index], .001);
      }
    });
  }
});
