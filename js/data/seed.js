export function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

export function seedDemoHistory() {
  return [
    {
      id: 's-j1', isDemo: true, profile: 'jessen', name: 'Push Day', date: daysAgo(6), durationSec: 2740,
      exercises: [
        { exerciseId: 'incline_db_press', sets: [{ weight: 20, reps: 10, done: true }, { weight: 22.5, reps: 8, done: true }, { weight: 22.5, reps: 8, done: true }] },
        { exerciseId: 'shoulder_press', sets: [{ weight: 15, reps: 10, done: true }, { weight: 17.5, reps: 8, done: true }] },
        { exerciseId: 'tricep_pushdown', sets: [{ weight: 25, reps: 12, done: true }, { weight: 27.5, reps: 10, done: true }] }
      ]
    },
    {
      id: 's-j2', isDemo: true, profile: 'jessen', name: 'Pull Day', date: daysAgo(4), durationSec: 2520,
      exercises: [
        { exerciseId: 'lat_pulldown', sets: [{ weight: 50, reps: 10, done: true }, { weight: 55, reps: 8, done: true }, { weight: 55, reps: 8, done: true }] },
        { exerciseId: 'seated_row', sets: [{ weight: 47.5, reps: 10, done: true }, { weight: 50, reps: 10, done: true }] },
        { exerciseId: 'bicep_curl', sets: [{ weight: 12.5, reps: 12, done: true }, { weight: 14, reps: 10, done: true }] }
      ]
    },
    {
      id: 's-j3', isDemo: true, profile: 'jessen', name: 'Push Day', date: daysAgo(1), durationSec: 2880,
      exercises: [
        { exerciseId: 'incline_db_press', sets: [{ weight: 22.5, reps: 10, done: true }, { weight: 25, reps: 8, done: true }, { weight: 25, reps: 8, done: true }] },
        { exerciseId: 'chest_fly', sets: [{ weight: 12.5, reps: 12, done: true }, { weight: 15, reps: 10, done: true }] },
        { exerciseId: 'lateral_raise', sets: [{ weight: 10, reps: 14, done: true }, { weight: 10, reps: 12, done: true }] }
      ]
    },
    {
      id: 's-v1', isDemo: true, profile: 'vita', name: 'Leg Day', date: daysAgo(5), durationSec: 2610,
      exercises: [
        { exerciseId: 'barbell_squat', sets: [{ weight: 30, reps: 10, done: true }, { weight: 35, reps: 8, done: true }, { weight: 35, reps: 8, done: true }] },
        { exerciseId: 'romanian_deadlift', sets: [{ weight: 25, reps: 12, done: true }, { weight: 30, reps: 10, done: true }] },
        { exerciseId: 'stair_master', sets: [{ weight: 15, reps: 7, done: true }] }
      ]
    },
    {
      id: 's-v2', isDemo: true, profile: 'vita', name: 'Full Body', date: daysAgo(2), durationSec: 2340,
      exercises: [
        { exerciseId: 'barbell_squat', sets: [{ weight: 35, reps: 10, done: true }, { weight: 37.5, reps: 8, done: true }] },
        { exerciseId: 'incline_db_press', sets: [{ weight: 8, reps: 12, done: true }, { weight: 10, reps: 10, done: true }] },
        { exerciseId: 'lat_pulldown', sets: [{ weight: 27.5, reps: 12, done: true }, { weight: 30, reps: 10, done: true }] }
      ]
    },
    {
      id: 's-v3', isDemo: true, profile: 'vita', name: 'Cardio & Cond.', date: daysAgo(0), durationSec: 1920,
      exercises: [
        { exerciseId: 'treadmill_run', sets: [{ weight: 20, reps: 8, done: true }] },
        { exerciseId: 'stair_master', sets: [{ weight: 12, reps: 8, done: true }] }
      ]
    }
  ];
}

export function seedState() {
  return {
    activeProfile: 'jessen',
    profiles: {
      jessen: { name: 'Jessen', unit: 'kg', accent: '#FF5C16', defaultRest: 90, sound: true },
      vita: { name: 'Vita', unit: 'kg', accent: '#C8FF00', defaultRest: 60, sound: true }
    },
    activeSessions: { jessen: null, vita: null },
    activeUpdatedAt: { jessen: 0, vita: 0 },
    history: seedDemoHistory()
  };
}
