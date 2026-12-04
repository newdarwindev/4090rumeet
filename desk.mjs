import { initial, replay, transition } from './simulation.mjs';

const desk = document.querySelector('#desk');
if (desk) {
  let state = initial();
  let replayVisible = false;
  const get = id => desk.querySelector('#' + id);
  const buttons = Array.from(desk.querySelectorAll('button[data-action]'));
  const enabled = (a, s) => ({
    teach: s.phase === 'idle',
    repeat: s.phase === 'taught',
    approve: s.phase === 'repeated',
    edit: ['repeated', 'approved'].includes(s.phase),
    run: s.phase === 'approved',
    verify: s.phase === 'run',
    replay: s.log.length > 0,
    reset: s.log.length > 0,
  })[a];
  const render = () => {
    const labels = { idle: 'Ready to rehearse', taught: 'Awaiting teach-back', repeated: 'Needs owner approval', approved: 'Approved for one read', run: 'Awaiting independent readback', verified: state.result?.label };
    get('desk-status').textContent = labels[state.phase];
    get('desk-revision').textContent = 'v' + state.version;
    get('desk-approval').textContent = state.grant ? 'v' + state.grant.version + ' · replica-a · one read' : 'None';
    get('desk-attempts').textContent = state.attempts + ' reads · 0 writes';
    get('desk-result').textContent = state.result?.reason ?? 'No destination receipt verified.';
    get('desk-fixture').value = state.fixture;
    get('desk-fixture').disabled = ['run', 'verified'].includes(state.phase);
    for (const b of buttons) b.disabled = !enabled(b.dataset.action, state);
    const list = get('desk-log');
    list.replaceChildren(...replay(state).map(value => {
      const item = document.createElement('li'); item.textContent = value; return item;
    }));
    get('desk-replay').hidden = !replayVisible;
    get('desk-show-replay').setAttribute('aria-expanded', String(replayVisible));
  };
  desk.addEventListener('click', event => {
    const b = event.target.closest('button[data-action]');
    if (!b || !enabled(b.dataset.action, state)) return;
    if (b.dataset.action === 'replay') replayVisible = !replayVisible;
    else {
      if (b.dataset.action === 'reset') replayVisible = false;
      state = transition(state, b.dataset.action);
    }
    render();
  });
  get('desk-fixture').addEventListener('change', e => {
    state = transition(state, 'fixture', e.target.value);
    render();
  });
  render();
  desk.hidden = false;
}
