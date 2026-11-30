'use strict';
const seats = {quiet: {name:'Quiet desk', price:250}, shared: {name:'Shared table', price:180}};
const sessions = {'09:00':'09:00 to 11:00','12:00':'12:00 to 14:00','15:00':'15:00 to 17:00'};
const form = document.querySelector('#booking');
const seat = document.querySelector('#seat'), day = document.querySelector('#day'), slot = document.querySelector('#session');
const review = document.querySelector('#review'), saved = document.querySelector('#saved'), notice = document.querySelector('#notice');
const today = () => new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const upcoming = (date,time) => Date.parse(date+'T'+time+':00+05:30') > Date.now();
const key = (type,date,time) => [type,date,time].join('|');
const requested = new URLSearchParams(location.search).get('seat');
if (Object.hasOwn(seats,requested)) seat.value = requested;
day.min = today();
let records = [], pending = null, busy = false;
function message(text) { notice.classList.remove('confirmed'); notice.textContent = text; notice.focus(); }
function element(tag,text) { const node=document.createElement(tag); node.textContent=text; return node; }
function resetReview() {
  pending = null;
  review.replaceChildren(element('p','Choose a seat, date and session to review your total.'));
}
const database = new Promise((resolve,reject) => {
  const open = indexedDB.open('third-place-bookings',1);
  open.onupgradeneeded = () => open.result.createObjectStore('bookings',{keyPath:'id'});
  open.onsuccess = () => resolve(open.result);
  open.onerror = () => reject(open.error);
  open.onblocked = () => reject(new Error('Storage blocked'));
});
async function transaction(mode, action) {
  const db = await database;
  return new Promise((resolve,reject) => {
    const tx = db.transaction('bookings',mode);
    const req = action(tx.objectStore('bookings'));
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject(tx.error || req.error);
    tx.onerror = () => reject(tx.error || req.error);
  });
}
function options() {
  const previous = slot.value;
  const ready = seat.value && day.value && day.value >= today();
  slot.replaceChildren(new Option(ready ? 'Choose a session' : 'Choose a seat and date first',''));
  slot.disabled = !ready;
  if (!ready) return;
  for (const [time,label] of Object.entries(sessions)) {
    const past = !upcoming(day.value,time);
    const taken = records.some(r => r.id === key(seat.value,day.value,time));
    const option = new Option(label+(past?' · Past':taken?' · Booked':''),time);
    option.disabled = past || taken;
    slot.add(option);
    if (previous === time && !option.disabled) slot.value = time;
  }
}
async function refresh() {
  records = await transaction('readonly',store => store.getAll());
  options();
  saved.replaceChildren();
  if (!records.length) saved.append(element('p','No bookings saved on this device.'));
  for (const r of records) {
    const article = element('article','');
    article.append(element('h3',seats[r.seat].name),element('p',r.day+' · '+sessions[r.time]+' IST · ₹'+seats[r.seat].price));
    const cancel = element('button','Cancel booking');
    cancel.className = 'button outline';
    cancel.addEventListener('click',async () => {
      cancel.disabled = true;
      try {
        await transaction('readwrite',store => store.delete(r.id));
        await refresh();
        message('Booking cancelled. The session is available again if it is still upcoming.');
      } catch {cancel.disabled=false;message('Cancellation could not be saved. Try again.');}
    });
    article.append(cancel);
    saved.append(article);
  }
}
function clearErrors() {
  for (const control of [seat,day,slot]) {
    control.removeAttribute('aria-invalid');
    control.removeAttribute('aria-describedby');
  }
}
function fieldError(controls,text) {
  for (const control of controls) {
    control.setAttribute('aria-invalid','true');
    control.setAttribute('aria-describedby','notice');
  }
  notice.classList.remove('confirmed');
  notice.textContent=text;
  controls[0].focus();
}
form.addEventListener('input',() => {
  clearErrors();
  resetReview();
  options();
  notice.textContent='';
});
form.addEventListener('submit',async event => {
  event.preventDefault();
  if (busy) return;
  const selected={seat:seat.value, day:day.value, time:slot.value};
  clearErrors();
  if (selected.day && selected.day < today()) return fieldError([day],'Choose today or a future date.');
  const missing = [seat,day,slot].filter(control => !control.value && !control.disabled);
  if (missing.length) return fieldError(missing,'Choose a seat, date and session before reviewing.');
  if (!upcoming(selected.day,selected.time)) return message('This session has started. Choose a future session.');
  pending = {...selected,id:key(selected.seat,selected.day,selected.time)};
  const summary=element('dl','');
  summary.className='review-details';
  for (const [label,value] of [
    ['Seat',seats[selected.seat].name],
    ['Date',selected.day],
    ['Session',sessions[selected.time]+' IST'],
    ['Total','₹'+seats[selected.seat].price],
  ]) {
    summary.append(element('dt',label),element('dd',value));
  }
  const confirm=element('button','Confirm booking');
  confirm.className='button';
  const edit=element('button','Edit selection');
  edit.className='button outline';
  edit.addEventListener('click',()=>{resetReview(); seat.focus();});
  const actions=element('div','');
  actions.className='review-actions';
  actions.append(confirm,edit);
  review.replaceChildren(summary,actions);
  notice.textContent='';
  confirm.focus();
  confirm.addEventListener('click',async () => {
    if (busy || !pending) return;
    busy=true;
    confirm.disabled=true;
    const record=pending;
    try {
      if (!upcoming(record.day,record.time)) {message('This session has started. Choose another session.'); return;}
      await transaction('readwrite',store => store.add(record));
      message('Booking confirmed and saved on this device.');
      notice.classList.add('confirmed');
    } catch (error) {
      message(error?.name==='ConstraintError'?'That seat is already booked for this session. Choose another.':'Booking could not be saved. Check browser storage and try again.');
    } finally {
      resetReview();
      try {await refresh();} catch {saved.textContent='Saved bookings could not be loaded.';}
      busy=false;
    }
  });
});
refresh().catch(() => message('Browser storage is unavailable. Enable site storage to save or view bookings.'));
window.addEventListener('focus',()=>refresh().catch(()=>{}));
