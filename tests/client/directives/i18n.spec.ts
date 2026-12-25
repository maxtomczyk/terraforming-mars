import {expect} from 'chai';
import {vi} from 'vitest';
import {setTranslationsForTest, translateMessage, translateText} from '@/client/directives/i18n';
import {LogMessageDataType} from '@/common/logs/LogMessageDataType';
import {Message} from '@/common/logs/Message';
import {PreferencesManager} from '@/client/utils/PreferencesManager';

describe('i18n', () => {
  function reset() {
    localStorage.removeItem('lang');
    PreferencesManager.resetForTest();
    setTranslationsForTest(undefined);
  }

  // Client tests share module state across files (isolate: false), so don't
  // assume earlier files left the language at its default.
  beforeEach(reset);
  afterEach(reset);

  it('returns English text unchanged when lang is en', () => {
    setTranslationsForTest({'Goal': 'Ziel'});
    expect(translateText('Goal')).eq('Goal');
  });

  it('translates text', () => {
    PreferencesManager.INSTANCE.set('lang', 'de');
    setTranslationsForTest({'Goal': 'Ziel'});
    expect(translateText('Goal')).eq('Ziel');
  });

  it('does not look up strings made only of icons and numbers', () => {
    PreferencesManager.INSTANCE.set('lang', 'de');
    setTranslationsForTest({'Goal': 'Ziel'});
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    try {
      expect(translateText('-3:r:mc: -1:r:steel:')).eq('-3:r:mc: -1:r:steel:');
    } finally {
      log.mockRestore();
    }
  });

  for (const run of [
    {text: 'Goal', expected: []},
    {text: '(Goal)', expected: []},
    {text: 'Ziel', expected: []},
    {text: '(Ziel)', expected: []},
    {text: '(Award)', expected: ['de - please translate: "(Award)"']},
  ]) {
    it('reports only text without a translation: ' + run.text, () => {
      PreferencesManager.INSTANCE.set('lang', 'de');
      setTranslationsForTest({'Goal': 'Ziel'});
      const log = vi.spyOn(console, 'log').mockImplementation(() => {});
      try {
        translateText(run.text);
        expect(log.mock.calls.flat()).deep.eq(run.expected);
      } finally {
        log.mockRestore();
      }
    });
  }

  it('translates text that contains icons', () => {
    PreferencesManager.INSTANCE.set('lang', 'de');
    setTranslationsForTest({'Gain 3:r:mc:': 'Erhalte 3:r:mc:'});
    expect(translateText('Gain 3:r:mc:')).eq('Erhalte 3:r:mc:');
  });

  it('translating a message twice gives the same result and keeps the message in English', () => {
    PreferencesManager.INSTANCE.set('lang', 'de');
    setTranslationsForTest({
      'Select ${0} for ${1}': '${1}: ${0} wählen',
      'Goal': 'Ziel',
    });
    const message: Message = {
      message: 'Select ${0} for ${1}',
      data: [
        {type: LogMessageDataType.STRING, value: 'Goal'},
        {type: LogMessageDataType.RAW_STRING, value: '3'},
      ],
    };

    expect(translateMessage(message)).eq('3: Ziel wählen');
    expect(translateMessage(message)).eq('3: Ziel wählen');
    expect(message).deep.eq({
      message: 'Select ${0} for ${1}',
      data: [
        {type: LogMessageDataType.STRING, value: 'Goal'},
        {type: LogMessageDataType.RAW_STRING, value: '3'},
      ],
    });
  });
});
