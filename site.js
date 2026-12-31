// Shared by every page: the pointer dot, the pop-ups, the guide and message forms, and lead tracking.
const EMAIL = 'adamhb65@gmail.com';
// Formspree sends every form to your inbox (adamhb65@gmail.com).
// While this is empty, the buttons open the visitor's email app with the request already written.
const ENDPOINT = 'https://formspree.io/f/xbgybpjk';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// Pointer dot. Open dialogs sit in the top layer, so the dot moves inside them to stay visible.
let dot;
const home = () => dot && (document.querySelector('dialog[open]') || document.body).append(dot);
if (matchMedia('(hover:hover) and (pointer:fine)').matches) addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  if (!dot) { dot = Object.assign(document.createElement('i'), {className: 'dot'}); home(); document.documentElement.classList.add('has-dot'); }
  const big = e.target.closest?.('a,button,input,textarea');
  dot.style.transform = `translate(${e.clientX}px,${e.clientY}px) scale(${big ? 2 : 1})`;
  dot.style.opacity = big ? .55 : 1;
});

// Where each lead came from. Goes out with every form, so you can see what brings people in.
// Add ?utm_source=linkedin (or tiktok, instagram…) to the links you share, and it shows up here.
// The source is kept for the visit, so it survives a click from one page to another.
const query = new URLSearchParams(location.search);
let visit = {};
try { visit = JSON.parse(sessionStorage.getItem('visit')) || {}; } catch {}
const lead = {
  came_from: query.get('utm_source') || (document.referrer && !document.referrer.startsWith(location.origin) ? new URL(document.referrer).hostname : visit.came_from || 'direct'),
  campaign: query.get('utm_campaign') || visit.campaign || '',
  device: innerWidth < 760 ? 'phone' : 'computer',
  page: location.pathname,
  button: ''
};
try { sessionStorage.setItem('visit', JSON.stringify({came_from: lead.came_from, campaign: lead.campaign})); } catch {}

for (const b of document.querySelectorAll('[data-open]')) b.onclick = e => { e.preventDefault(); lead.button = b.closest('section')?.id || [...b.closest('section')?.classList || []].find(c => c !== 'wrap') || b.closest('dialog,header,footer')?.id || b.closest('header,footer')?.localName || ''; b.closest('dialog')?.close(); document.getElementById(b.dataset.open).showModal(); home(); };
for (const d of document.querySelectorAll('dialog')) {
  d.onclick = e => { if (e.target === d || e.target.closest('.x,a:not([download])')) d.close(); };
  d.onclose = home;
}
const scrolled = () => document.documentElement.classList.toggle('scrolled', scrollY > innerHeight * .6);
addEventListener('scroll', scrolled, {passive: true}); scrolled();
document.querySelector('.top').onclick = () => scrollTo({top: 0, behavior: calm ? 'auto' : 'smooth'});

const line = text => Object.assign(document.createElement('p'), {textContent: text});
// Shared by all the forms. Returns true only when the request was received. "type" tells your form service which list or inbox a request belongs to.
async function send(form, data, subject, body, thanks) {
  const status = form.querySelector('.status');
  if (ENDPOINT) {
    const button = form.querySelector('.btn');
    button.disabled = true;
    try {
      const r = await fetch(ENDPOINT, {method: 'POST', headers: {'Content-Type': 'application/json', Accept: 'application/json'}, body: JSON.stringify({...data, ...lead, ...(data.type === 'sales-call' && {button: 'call'}), _subject: subject})});
      if (!r.ok) throw new Error(r.status);
      form.reset();
      status.replaceChildren(line(thanks));
      button.disabled = false;
      return true;
    } catch { status.replaceChildren(line(`That didn\u2019t go through. Write to me at ${EMAIL} instead.`)); }
    button.disabled = false;
    return;
  }
  const copy = Object.assign(document.createElement('button'), {type: 'button', className: 'btn', textContent: 'Copy the message'});
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(`${EMAIL}\n\n${body}`); copy.textContent = 'Copied'; }
    catch { copy.replaceWith(line(body)); }
  };
  status.replaceChildren(line(`One last step: press send in your email app. If it didn\u2019t open, copy the message and send it to ${EMAIL}.`), copy);
  location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

// The free guide. The download button only exists once the visitor's details have been received.
const guide = document.getElementById('guide-form');
guide.onsubmit = async e => {
  e.preventDefault();
  const d = {type: 'free-guide', join_list: true, ...Object.fromEntries(new FormData(guide))};
  const received = await send(guide, d, `Free guide: ${d.name}`, `Hey Adam,\n\nPlease send me the free guide, and add me to your email list.\n\nName: ${d.name}\nReply to: ${d.email}${d.phone ? `\nPhone: ${d.phone}` : ''}`, '');
  if (!received) return;
  const done = document.getElementById('guide-done');
  guide.hidden = true;
  done.hidden = false;
  done.replaceChildren(line('Here it is. Start with the test on page 5.'), Object.assign(document.createElement('a'), {className: 'btn', href: '/guide/its-not-the-subject-line.pdf', download: '', textContent: 'Download the guide'}));
};

const message = document.getElementById('message-form');
message.onsubmit = e => {
  e.preventDefault();
  const d = {type: 'message', ...Object.fromEntries(new FormData(message))};
  send(message, d, `Website message from ${d.name}`, `Hey Adam,\n\n${d.message}\n\nName: ${d.name}\nReply to: ${d.email}${d.phone ? `\nPhone: ${d.phone}` : ''}`,
    'Got it. I\u2019ll write back to you myself.');
};
