import {expect} from 'chai';
import {TerraformingLook} from '@/client/components/desktop/TerraformingLook';

describe('TerraformingLook', () => {
  for (const {name, level, expected} of [
    {name: 'barren', level: 0, expected: [1, 0, 0]},
    {name: 'between barren and thin air', level: .15, expected: [.8, .15, .175]},
    {name: 'thin air', level: .3, expected: [.6, .3, .35]},
    {name: 'temperate', level: .6, expected: [.2, .75, .75]},
    {name: 'between temperate and terraformed', level: .8, expected: [.1, .875, .875]},
    {name: 'terraformed', level: 1, expected: [0, 1, 1]},
  ]) {
    it(`${name}, at ${level}`, () => {
      const look = TerraformingLook.at(level);

      expect([look['--dust'], look['--clouds'], look['--air']]).deep.eq(expected);
    });
  }

  it('only ever gets cleaner', () => {
    const looks = Array.from({length: 101}, (_, percent) => TerraformingLook.at(percent / 100));

    for (const [index, look] of looks.slice(1).entries()) {
      expect(look['--dust']).is.lessThan(looks[index]['--dust']);
      expect(look['--clouds']).is.greaterThan(looks[index]['--clouds']);
      expect(look['--air']).is.greaterThan(looks[index]['--air']);
    }
  });
});
