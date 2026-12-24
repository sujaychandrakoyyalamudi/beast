/* Shown in Safari on an iPhone: the app belongs on the Home Screen (own storage, full screen, sound, offline).
   Safari and the installed app do not share data, so setup happens after installing. */
import { html, mount, on } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { isIOS, isStandalone } from '../core/device.js';
import { mark } from '../ui/mark.js';


export const view = {
  tab: null,
  render(ctx) {
    ctx.setTop({ title: 'BEAST', eyebrow: 'Welcome' });
    const ios = isIOS();
    const installed = isStandalone();
    mount(
      ctx.root,
      html`<div class="center mt16">${mark(84)}</div>
        <div class="h1 center mt16">${installed ? 'You are all set' : 'Put BEAST on your Home Screen'}</div>
        <p class="muted center mt8">${installed ? 'This is the installed app.' : 'It then opens full screen like a real app, works offline, plays its timer sounds and keeps your data on this phone.'}</p>
        ${installed
          ? html`<button class="btn pri lg block mt24" data-act="skip">Continue</button>`
          : html`<div class="list mt20">
                <div class="item"><span class="ico">${icon('share')}</span><div class="grow"><div class="t">1. Tap Share</div><div class="s">${ios ? 'In Safari. If you do not see it, tap the menu button in the address bar first.' : 'Or the browser menu on this device.'}</div></div></div>
                <div class="item"><span class="ico">${icon('plus')}</span><div class="grow"><div class="t">2. Add to Home Screen</div><div class="s">Scroll down in the list. Leave "Open as Web App" switched on, then tap Add.</div></div></div>
                <div class="item"><span class="ico">${icon('phone')}</span><div class="grow"><div class="t">3. Open BEAST from the Home Screen</div><div class="s">Set it up there. Safari and the app keep separate data.</div></div></div>
              </div>
              <div class="note mt16">${icon('lock')}<div>Free, no account, no ads. Nothing you enter leaves this phone.</div></div>
              <button class="btn ghost block mt16" data-act="skip">Use it in the browser instead</button>
              <p class="xs dim center mt4">Browser data can be cleared by iOS after a few weeks without visits. The Home Screen app is the safe place.</p>`}`,
    );
    return on(ctx.root, 'click', {
      skip: () => {
        try {
          localStorage.setItem('beast:browser-ok', '1');
        } catch {
          /* private mode: the choice lasts for this visit only */
        }
        window.dispatchEvent(new Event('beast:browser-ok'));
        ctx.go('', { replace: true });
      },
    });
  },
};
