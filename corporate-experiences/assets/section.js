// Runs only where a .cx root exists, and only touches what is inside it.
document.querySelectorAll('.cx').forEach((root) => {
  const $ = (s, r = root) => r.querySelector(s), $$ = (s, r = root) => [...r.querySelectorAll(s)];

  // Services: one open at a time, and the photograph follows.
  const ds = $$('.cx-serv details'), vs = $$('.cx-serv-v figure');
  ds.forEach((d, n) => {
    $('summary', d).addEventListener('click', (e) => {
      e.preventDefault(); // one always stays open, so the photograph has its text
      if (d.open) return;
      ds.forEach((x) => { x.open = x === d; });
      vs.forEach((v) => { v.classList.toggle('cx-was', v.classList.contains('cx-on')); v.classList.toggle('cx-on', v === vs[n]); });
    });
  });

  // Playbook
  const picked = [], names = $$('.cx-play li button'), add = $('#cx-add');
  if (add) {
    let cur = names[0];
    const draw = () => {
      $('#cx-list').replaceChildren(...picked.map((n) => {
        const li = document.createElement('li'), b = document.createElement('button');
        li.textContent = n; b.type = 'button'; b.textContent = 'Remove'; b.setAttribute('aria-label', `Remove ${n}`);
        b.onclick = () => { picked.splice(picked.indexOf(n), 1); draw(); add.focus(); };
        li.append(b); return li;
      }));
      const has = picked.includes(cur.textContent), line = $('#cx-picked');
      $('#cx-list-empty').hidden = picked.length > 0; $('#cx-go').hidden = !picked.length;
      add.textContent = has ? `${cur.textContent} added` : `Add ${cur.textContent.toLowerCase()}`; add.setAttribute('aria-disabled', has);
      line.hidden = !picked.length; line.textContent = `Activities you picked: ${picked.join(', ')}. We’ll include them with your enquiry.`;
    };
    names.forEach((b) => b.addEventListener('click', () => {
      cur = b; names.forEach((x) => x.setAttribute('aria-pressed', x === b));
      $$('.cx-board>div').forEach((p) => p.classList.toggle('cx-on', p.dataset.p === b.dataset.a)); draw();
    }));
    add.addEventListener('click', () => { if (!picked.includes(cur.textContent)) { picked.push(cur.textContent); draw(); } });
  }
  $$('[data-type]').forEach((a) => a.addEventListener('click', () => { const o = $(`#cx-type option[data-id="${a.dataset.type}"]`); if (o) $('#cx-type').value = o.value; }));

  // Enquiry form
  const form = $('#cx-form'); if (!form) return;
  const done = $('#cx-done'), t = new Date(), pad = (n) => String(n).padStart(2, '0');
  $('#cx-date').min = `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
  const check = (el) => {
    const e = document.getElementById(`${el.id}-e`), bad = !el.checkValidity() || (el.required && !el.value.trim());
    if (!e) return true;
    e.hidden = !bad; e.textContent = bad ? (el.dataset.m || (el.type === 'date' ? 'Choose a date from today onwards.' : 'Check this field.')) : '';
    if (bad) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    return !bad;
  };
  const fields = $$('input:not([type=radio]),select,textarea', form);
  fields.forEach((el) => {
    el.addEventListener('blur', () => { if (el.value || el.hasAttribute('aria-invalid')) check(el); });
    el.addEventListener('input', () => { if (el.hasAttribute('aria-invalid')) check(el); });
  });
  const el = (tag, text, cls) => { const x = document.createElement(tag); x.textContent = text; if (cls) x.className = cls; return x; };
  const show = (title, text, ...rest) => {
    done.replaceChildren(el('h2', title), el('p', text, 'cx-lead'), ...rest);
    form.hidden = true; done.hidden = false; done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'center' });
  };
  const link = (text, href) => { const a = el('a', text, 'cx-btn'); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; };
  // No endpoint: write the enquiry out and hand it to WhatsApp or email.
  const handOver = (data) => {
    const L = { name: 'Name', company: 'Company', email: 'Email', phone: 'Phone', participants: 'Participants', type: 'Experience', date: 'Date', setting: 'Setting', budget: 'Budget', activities: 'Activities', requirements: 'Requirements' };
    const text = `Corporate experience enquiry\n${Object.entries(L).map(([k, l]) => [l, [].concat(data[k]).join(', ')]).filter((x) => x[1]).map((x) => x.join(': ')).join('\n')}`;
    const q = encodeURIComponent(text), row = el('div', '', 'cx-send'), back = el('button', 'Change something', 'cx-plain'), copy = el('button', 'Copy the text', 'cx-plain');
    back.type = copy.type = 'button';
    back.onclick = () => { done.hidden = true; form.hidden = false; $('#cx-name').focus(); };
    copy.onclick = async () => { try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; } catch { copy.textContent = 'Select the text above to copy it'; } };
    row.append(link('Send on WhatsApp', `https://wa.me/${form.dataset.whatsapp}?text=${q}`), link('Send by email', `mailto:${form.dataset.email}?subject=${encodeURIComponent(`Corporate experience enquiry from ${data.company}`)}&body=${encodeURIComponent(text.replaceAll('\n', '\r\n'))}`));
    const foot = el('div', '', 'cx-send'); foot.append(back, copy);
    show('Your enquiry is ready to send.', 'Choose WhatsApp or email. It opens with everything filled in, and it reaches us once you press send there.', el('pre', text), row, foot);
  };
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const bad = fields.filter((x) => !check(x)); if (bad.length) { bad[0].focus(); return; }
    const data = Object.fromEntries(new FormData(form)); data.activities = picked.slice();
    const url = form.dataset.endpoint, btn = $('button[type=submit]', form);
    if (!url) { handOver(data); return; }
    btn.style.width = `${btn.offsetWidth}px`; btn.disabled = true; btn.textContent = 'Sending…'; $('.cx-fail')?.remove();
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
      if (!r.ok) throw new Error(r.status);
      show(`Thanks, ${data.name.trim().split(/\s+/)[0]}. We’ve got your enquiry.`, `We’ll read it properly and reply to ${data.email}.`); form.reset(); picked.length = 0;
    } catch {
      const p = el('p', 'Your enquiry didn’t send. Check your connection and press Send again. Everything you typed is still here.', 'cx-err cx-fail'); p.setAttribute('role', 'alert'); btn.after(p);
    } finally { btn.disabled = false; btn.textContent = 'Send enquiry'; btn.style.width = ''; }
  });
});
