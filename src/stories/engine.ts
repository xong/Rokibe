import type { Activity, Ctx } from '../core/activity';
import { birdSvg } from '../art/bird';
import { art } from '../art/things';
import { shape } from '../games/drag';
import { background } from '../art/scenes';
import { melody, playMelody, sfx } from '../core/audio';
import { progress } from '../core/coach';
import { animate, h } from '../core/dom';
import { loadPage, pageKey, playBlob, type OwnStory } from '../core/recordings';
import { hush } from '../core/speech';
import { STORIES } from './content';
import type { Page, Prop, Story } from './types';

export const picture = (id: string): string =>
  id === 'kibi' ? birdSvg() : id === 'kibi-schlaeft' ? birdSvg().replace('class="bird"', 'class="bird asleep"') : id === 'herz' ? shape('herz') : art(id);

const ARROW = '<svg viewBox="0 0 100 100"><path d="M34 18 L68 50 L34 82" stroke="currentColor" stroke-width="16" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const LULLABY = melody('E4:.5 E4:.5 G4:2 E4:.5 E4:.5 G4:2 E4:.5 G4:.5 C5:1 B4:1.5 A4:.5 A4:1 G4:2');

/** Die Seite, die nach `page` kommt. null = Ende. */
export function following(pages: Page[], page: Page): Page | null {
  if (page.to === 'ende') return null;
  if (page.to) return pages.find((p) => p.id === page.to) ?? null;
  return pages[pages.indexOf(page) + 1] ?? null;
}

function tell(ctx: Ctx, story: Story): void {
  const pages = story.pages(ctx.profile);
  let read = 0;

  const show = async (page: Page) => {
    read++;
    let stopReading = () => {};
    let ready = false;
    const canContinue = () => !page.choices && !page.task;

    const props = page.props.map((p) => prop(p));
    const text = h('p', { class: 'storytext', text: page.text });
    const next = h('button', { class: 'nextpage', 'aria-label': 'Weiter', html: ARROW });
    const scene = h('div', { class: `scene${story.bedtime ? ' bedtime' : ''}${page.choices ? ' choosing' : ''}`, style: `--dim:${story.bedtime ? Math.min(0.55, read * 0.09) : 0}` },
      h('div', { class: 'scenery', html: background(page.bg) }), h('div', { class: 'props' }, ...props.map((p) => p.el)), text);
    ctx.stage.replaceChildren(scene);

    const turn = (to: Page | null) => {
      stopReading();
      hush();
      if (to) void show(to);
      else if (story.bedtime) void sleep();
      else ctx.finish({ text: 'Ende der Geschichte!' });
    };
    const offerNext = () => {
      if (ready) return;
      ready = true;
      next.setAttribute('data-next', '');
      next.classList.add('pulse');
    };
    next.addEventListener('click', () => turn(following(pages, page)));
    if (canContinue() && !story.bedtime) scene.append(next);

    // Antippbare Bilder sprechen, aber erst nach dem Vorlesen.
    let reading = true;
    props.forEach(({ el, data }) => {
      if (!data.says) return;
      el.addEventListener('click', () => {
        animate(el.firstElementChild!, 'hop');
        sfx.tap();
        if (!reading) void ctx.say(data.says!);
      });
    });

    if (page.task) {
      const { prop: index, times, sound, effect } = page.task;
      const { el } = props[index]!;
      let count = 0;
      el.classList.add('target');
      el.setAttribute('data-next', '');
      el.addEventListener('click', () => {
        if (count >= times) return;
        count++;
        progress(el);
        sfx[sound]();
        if (effect === 'away' && count === times) el.classList.add('gone');
        else if (effect === 'away') el.style.setProperty('--away', String(count / times));
        else animate(el.firstElementChild!, effect === 'shake' ? 'nope' : 'hop');
        if (count < times) return;
        el.classList.remove('target');
        el.removeAttribute('data-next');
        stopReading();
        hush();
        ctx.later(() => {
          sfx.good();
          scene.append(next);
          offerNext();
        }, 600);
      });
    }
    if (page.choices) {
      scene.append(h('div', { class: 'choices' }, ...page.choices.map((c) => {
        const b = h('button', { class: 'card big', 'data-next': true, 'aria-label': c.label, html: art(c.art) }, h('span', { text: c.label }));
        b.addEventListener('click', () => {
          sfx.good();
          turn(pages.find((p) => p.id === c.to) ?? null);
        });
        return b;
      })));
    }

    // Eigene Aufnahme der Eltern geht vor Systemstimme.
    let left = false;
    stopReading = () => (left = true);
    const own = story.personal ? undefined : await loadPage(pageKey(story.id, page.id));
    if (left || !ctx.alive) return;
    if (own) {
      const player = playBlob(own);
      stopReading = () => {
        left = true;
        player.stop();
      };
      ctx.cleanup(player.stop);
      await player.done;
    } else {
      await ctx.say(page.text, story.bedtime ? { rate: 0.8, pitch: 1.05, quiet: true } : { quiet: true });
    }
    reading = false;
    if (left || !ctx.alive || !scene.isConnected) return;
    if (story.bedtime) {
      if (await ctx.wait(2200)) turn(following(pages, page));
    } else if (canContinue()) offerNext();
  };

  /** Stilles Ende: Schlaflied, dann wird der Bildschirm dunkel. */
  const sleep = async () => {
    ctx.stage.append(h('div', { class: 'nightfall' }));
    ctx.cleanup(playMelody([...LULLABY, ...LULLABY], 620, 'floete', 0.16));
    if (await ctx.wait(20_000)) ctx.finish({ calm: true });
  };

  void show(pages[0]!);
}

function prop(data: Prop): { el: HTMLElement; data: Prop } {
  const el = h(data.says ? 'button' : 'div', {
    class: `prop${data.anim ? ` a-${data.anim}` : ''}`,
    style: `left:${data.x}%;top:${data.y}%;--size:${data.size}`,
    'aria-label': data.says,
  }, h('span', { html: picture(data.art) }));
  return { el, data };
}

export const storyActivities: Activity[] = STORIES.map((story) => ({
  id: story.id, title: story.title, category: 'geschichten', pack: story.pack,
  icon: picture(story.cover),
  start: (ctx) => tell(ctx, story),
}));

/** Frei erzählte Geschichte der Eltern: ein ruhiges Bild und ihre Stimme. */
export const ownActivity = (own: OwnStory): Activity => ({
  id: `eigene-${own.id}`, title: own.title, category: 'geschichten', pack: 'basis', icon: art(own.animal),
  start(ctx) {
    ctx.stage.append(h('div', { class: 'scene' }, h('div', { class: 'scenery', html: background('fluss') }),
      h('div', { class: 'props' }, prop({ art: own.animal, x: 34, y: 62, size: 46, anim: 'sway' }).el, prop({ art: 'kibi', x: 68, y: 58, size: 38 }).el)));
    const player = playBlob(own.blob);
    ctx.cleanup(player.stop);
    void player.done.then(() => ctx.alive && ctx.finish({ text: 'Ende der Geschichte!' }));
  },
});
