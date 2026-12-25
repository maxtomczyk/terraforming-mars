import {expect} from 'chai';
import {readdirSync, readFileSync} from 'fs';
import less from 'less';
import {afterEach, beforeAll} from 'vitest';

/** Smallest contrast that WCAG 2 AA allows for normal text. */
const TEXT = 4.5;
/** The same for lines and symbols. */
const SYMBOL = 3;

describe('Desktop styles', () => {
  let css: string;
  let tokens: ReadonlyMap<string, string>;

  beforeAll(async () => {
    const sources = ['variables', 'waiting_for', 'desktop', 'desktop_phone'].map((name) => readFileSync(`src/styles/${name}.less`, 'utf8'));
    // The first rule is from `common.less`, which imports too much to be read here.
    css = '.hidden { display: none !important; }\n' + (await less.render(sources.join('\n'))).css;
    tokens = new Map(Array.from(css.matchAll(/--([\w-]+): (#\w{6});/g), ([, name, value]) => [name, value]));
  });

  afterEach(() => {
    document.head.replaceChildren();
    document.body.replaceChildren();
  });

  function luminance(color: string): number {
    const [red, green, blue] = [1, 3, 5].map((start) => {
      const value = parseInt(color.slice(start, start + 2), 16) / 255;
      return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
    });
    return .2126 * red + .7152 * green + .0722 * blue;
  }

  function contrast(first: string, second: string): number {
    const [dark, light] = [first, second].map(luminance).toSorted((a, b) => a - b);
    return (light + .05) / (dark + .05);
  }

  function valueOf(token: string): string {
    const value = token.startsWith('#') ? token : tokens.get(token);
    if (value === undefined) {
      throw new Error('No such color: ' + token);
    }
    return value;
  }

  for (const run of [
    {colors: ['ink', 'mut', 'acc', 'mc', 'he', 'z'], on: ['panel', 'cell'], atLeast: TEXT},
    {colors: ['ink'], on: ['prod', '#8f4a4a'], atLeast: TEXT}, // The lightest part of the background.
    {colors: ['on'], on: ['acc', 'me'], atLeast: TEXT},
    {colors: ['#2a0b08'], on: ['me'], atLeast: TEXT}, // "End Turn"
    {colors: ['panel'], on: ['ink'], atLeast: TEXT}, // Messages on the map.
    {
      colors: ['me', 'player-red', 'player-green', 'player-blue', 'player-purple', 'player-yellow', 'player-black',
        'player-orange', 'player-pink', 'player-turquoise', 'player-clear', 'player-bronze'],
      on: ['panel', 'cell'],
      atLeast: SYMBOL,
    },
    {colors: ['#ffffff'], on: ['panel', 'cell', 'on', '#8f4a4a'], atLeast: SYMBOL}, // The focus.
  ]) {
    it(`has enough contrast: ${run.colors.join(', ')} on ${run.on.join(', ')}`, () => {
      for (const color of run.colors) {
        for (const background of run.on) {
          expect(contrast(valueOf(color), valueOf(background)), `${color} on ${background}`).is.at.least(run.atLeast);
        }
      }
    });
  }

  it('animates only what the browser can change without a repaint', () => {
    const folder = 'src/client/components/desktop/';
    const files = readdirSync(folder).filter((file) => file.endsWith('.vue')).map((file) => folder + file);
    const properties = [...files, 'src/styles/desktop_phone.less']
      .flatMap((file) => Array.from(readFileSync(file, 'utf8').matchAll(/@keyframes[^{]*\{((?:[^{}]*\{[^{}]*\})*)/g)))
      .flatMap(([, steps]) => Array.from(steps.matchAll(/([\w-]+)\s*:/g), ([, property]) => property));

    expect(new Set(properties)).deep.eq(new Set(['transform', 'opacity']));
  });

  for (const run of [
    '<div class="wf-component--select-card"><label><input type="checkbox"></label></div>',
    '<div class="wf-component--select-party"><label><input type="radio"></label></div>',
    '<label class="payments_cards"><input class="hidden" type="radio"></label>',
  ]) {
    it('lets the keyboard reach the choices of the old prompts, only here: ' + run, () => {
      const style = document.createElement('style');
      style.textContent = css;
      document.head.append(style);
      document.body.innerHTML = `<div id="desktop-home">${run}</div><div id="player-home">${run}</div>`;

      const displays = Array.from(document.querySelectorAll('input'), (input) => getComputedStyle(input).display);

      expect(displays).deep.eq(['block', 'none']);
    });
  }
});
