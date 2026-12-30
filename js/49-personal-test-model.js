(function (root) {
  'use strict';
  const finite = v => Number.isFinite(Number(v));
  function validate(s) {
    if (!s || typeof s.testId !== 'string' || !s.testId) return 'Choose a test.';
    if (![s.startAt, s.endAt, s.practiceAt].every(finite)) return 'Enter valid schedule dates and times.';
    if (Number(s.endAt) <= Number(s.startAt)) return 'The closing time must be after the opening time.';
    if (Number(s.practiceAt) < Number(s.endAt)) return 'Practice cannot open before the test closes.';
    if (!(Number(s.duration) >= 1 && Number(s.duration) <= 600)) return 'Duration must be between 1 and 600 minutes.';
    if (!(Number(s.marks) > 0 && Number(s.deduction) >= 0 && Number(s.deduction) <= Number(s.marks))) return 'Check the marking scheme.';
    return '';
  }
  function state(s, now = Date.now()) {
    if (validate(s)) return 'INVALID';
    if (now < s.startAt) return 'LOCKED';
    if (now < s.endAt) return 'LIVE';
    if (now < s.practiceAt) return 'RELEASE_PENDING';
    return 'PRACTICE_OPEN';
  }
  function access(s, now = Date.now()) {
    const status = state(s, now);
    if (status === 'LIVE' && now < Number(s.startAt) + 10 * 60 * 1000 && !s.officialAttemptId) return {allowed: true, mode: 'official', status};
    if (status === 'PRACTICE_OPEN') return {allowed: true, mode: 'practice', status};
    return {allowed: false, mode: null, status};
  }
  function fromKolkata(value) {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value || '')) return NaN;
    const ms = Date.parse(value + ':00+05:30');
    if (!Number.isFinite(ms)) return NaN;
    const back = new Date(ms + 19800000).toISOString().slice(0,16);
    return back === value ? ms : NaN;
  }
  function toKolkata(ms) { return new Date(Number(ms) + 19800000).toISOString().slice(0,16); }
  const api = {validate, state, access, fromKolkata, toKolkata};
  root.MLPersonalTestModel = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(globalThis);
