/* Motor de treino compartilhado pelo navegador e pelos testes de domínio. */
const Workout = (() => {
  const pad = n => String(n).padStart(2, '0');
  function localDay(time) {
    const d = new Date(time);
    return [d.getFullYear(), pad(d.getMonth()+1), pad(d.getDate())].join('-');
  }

  function start(plan, title, track, now, id) {
    if (!plan.length) throw new Error('Inclua um exercício antes de começar.');
    return {
      id, title, track, day: localDay(now), t0: now,
      plan: plan.map(e => ({...e})), log: [], i: 0, set: 1,
      kg: track ? plan[0].kg : null, reps: track ? plan[0].reps : null,
      pausedAt: null, pausedMs: 0, restUntil: null, restTotal: 0
    };
  }

  function duration(run, now) {
    return Math.max(0, (run.pausedAt ?? now) - run.t0 - run.pausedMs);
  }

  function rest(run, now) {
    return Math.max(0, Math.ceil(((run.restUntil ?? 0) - (run.pausedAt ?? now)) / 1000));
  }

  function pause(run, now) {
    return {...run, pausedAt: run.pausedAt ?? now};
  }

  function resume(run, now) {
    if (run.pausedAt == null) return run;
    const delta = Math.max(0, now - run.pausedAt);
    return {...run, pausedAt: null, pausedMs: run.pausedMs + delta,
      restUntil: run.restUntil == null ? null : run.restUntil + delta};
  }

  function adjustRest(run, delta, now) {
    const remaining = rest(run, now);
    if (run.pausedAt != null || remaining === 0) return run;
    const seconds = delta === 0 ? 0 : Math.max(5, remaining + delta);
    return {...run, restUntil: seconds ? now + seconds*1000 : null,
      restTotal: Math.max(run.restTotal, seconds)};
  }

  function validate(kg, reps) {
    if (!Number.isFinite(kg) || kg < 0 || !Number.isSafeInteger(reps) || reps < 1)
      throw new Error('Informe uma carga a partir de zero e repetições inteiras acima de zero.');
  }

  function correct(record, index, kg, reps) {
    if (!record.track || !record.log[index]) throw new Error('Série indisponível.');
    validate(kg, reps);
    return {...record, log: record.log.map((s, i) => i === index ? {...s, kg, reps} : s)};
  }

  function finish(state, now, partial) {
    const run = state.run;
    if (!run || !run.log.length) throw new Error('Conclua uma série para salvar o treino.');
    const session = {
      id: run.id, title: run.title, day: run.day, startedAt: run.t0,
      durationMs: duration(run, now), track: run.track, partial, log: run.log
    };
    if (state.sessions.some(item => item.id === run.id)) throw new Error('Sessão já salva.');
    return {...state, run: null, sessions: [session, ...state.sessions]};
  }

  function complete(state, now) {
    const run = state.run;
    if (!run || run.pausedAt != null || rest(run, now)) return state;
    const {i, set, plan, kg, reps, track} = run;
    const exercise = plan[i];
    if (track) validate(kg, reps);
    const entry = {i, set, n: exercise.n, eq: exercise.eq,
      kg: track ? kg : null, reps: track ? reps : null, ...(exercise.unit ? {unit: exercise.unit} : {})};
    const next = {...run, log: [...run.log, entry]};
    if (set === exercise.sets) {
      if (i === plan.length - 1) return finish({...state, run: next}, now, false);
      next.i++;
      next.set = 1;
      next.kg = track ? plan[next.i].kg : null;
      next.reps = track ? plan[next.i].reps : null;
    } else {
      next.set++;
    }
    next.restTotal = exercise.rest ?? 90;
    next.restUntil = now + next.restTotal * 1000;
    return {...state, run: next};
  }

  // O protótipo v1 não guardava pausas, calendário ou cópia da ficha.
  function restore(state, now) {
    const old = state.run;
    const base = {...state, sessions: state.sessions ?? []};
    if (!old || old.plan) return base;
    if (!state.today[old.i]) return {...base, legacyRun: old, run: null};
    const run = start(state.today, state.todayTitle || 'Peito e Tríceps',
      state.parts.series, old.t0, 'v1-' + old.t0);
    let i = 0, set = 1;
    const log = old.log.map(row => {
      const item = {i, set, n: row.n, eq: run.plan[i]?.eq,
        kg: run.track ? row.kg : null, reps: run.track ? row.reps : null};
      if (set === run.plan[i]?.sets) { i++; set = 1; } else set++;
      return item;
    });
    return {...base, run: pause({...run, i: old.i, set: old.set, log,
      kg: run.track ? old.kg : null, reps: run.track ? old.reps : null}, now)};
  }

  return {localDay, start, duration, rest, pause, resume, adjustRest, correct,
    complete, partial: (state, now) => finish(state, now, true), restore};
})();
if (typeof module !== 'undefined') module.exports = Workout;
