export const EXERCISES = [
  {
    id: 'incline_db_press',
    name: 'Incline DB Press',
    muscleGroup: 'Chest',
    type: 'strength',
    muscles: ['Upper Chest', 'Front Delts', 'Triceps'],
    cues: [
      'Set bench to 38°. Retract shoulder blades into the pad and plant feet firmly.',
      'Press dumbbells smoothly upward over upper chest until arms near lockout.',
      'Keep elbows tucked ~45° from ribs and control a 2-second descent.'
    ]
  },
  {
    id: 'chest_fly',
    name: 'Seated Chest Fly',
    muscleGroup: 'Chest',
    type: 'strength',
    muscles: ['Pecs', 'Front Delts'],
    cues: [
      'Sit tall against the upright pad with a soft, fixed 150° bend in both elbows.',
      'Sweep arms together in a wide hugging arc until dumbbells nearly meet.',
      'Hold the peak squeeze for 1 second, then open slowly to a deep stretch.'
    ]
  },
  {
    id: 'shoulder_press',
    name: 'Seated Shoulder Press',
    muscleGroup: 'Shoulders',
    type: 'strength',
    muscles: ['Front Delts', 'Side Delts', 'Triceps'],
    cues: [
      'Brace core and keep lower back anchored flat against the upright pad.',
      'Press dumbbells vertically from ear height to clean overhead lockout.',
      'Lower smoothly under control without shrugging shoulders.'
    ]
  },
  {
    id: 'lateral_raise',
    name: 'DB Lateral Raise',
    muscleGroup: 'Shoulders',
    type: 'strength',
    muscles: ['Side Delts'],
    cues: [
      'Stand tall with dumbbells at hips and a slight 15° bend in your elbows.',
      'Abduct arms smoothly out to 90° T-pose, leading gently with your elbows.',
      'Pause at shoulder height and resist gravity on the way down.'
    ]
  },
  {
    id: 'tricep_pushdown',
    name: 'Cable Tricep Pushdown',
    muscleGroup: 'Arms',
    type: 'strength',
    muscles: ['Triceps'],
    cues: [
      'Stand facing the high pulley and pin your upper arms tightly to your ribs.',
      'Hinge strictly at the elbows to extend the handle smoothly to full lockout.',
      'Keep shoulders quiet—only your forearms should swing through the arc.'
    ]
  },
  {
    id: 'lat_pulldown',
    name: 'Lat Pulldown',
    muscleGroup: 'Back',
    type: 'strength',
    muscles: ['Lats', 'Upper Back', 'Biceps'],
    cues: [
      'Lock thighs snugly under the pad and grip the wide bar overhead.',
      'Drive elbows straight down toward your hips, pulling bar to upper chest.',
      'Squeeze shoulder blades down at the bottom, then control full overhead stretch.'
    ]
  },
  {
    id: 'seated_row',
    name: 'Seated Cable Row',
    muscleGroup: 'Back',
    type: 'strength',
    muscles: ['Mid Back', 'Lats', 'Rhomboids'],
    cues: [
      'Brace feet firmly on the angled footplate with knees softly bent.',
      'Pull handle cleanly toward lower ribs while driving elbows behind torso.',
      'Keep chest proud and avoid excessive backward swinging.'
    ]
  },
  {
    id: 'bicep_curl',
    name: 'DB Bicep Curl',
    muscleGroup: 'Arms',
    type: 'strength',
    muscles: ['Biceps', 'Forearms'],
    cues: [
      'Stand tall with upper arms pinned vertically at your sides.',
      'Curl dumbbells smoothly toward front shoulders without swinging hips.',
      'Squeeze hard at top flexion and lower all the way down with control.'
    ]
  },
  {
    id: 'barbell_squat',
    name: 'Barbell Back Squat',
    muscleGroup: 'Legs',
    type: 'strength',
    muscles: ['Quads', 'Glutes', 'Core'],
    cues: [
      'Rest bar across upper traps, brace core, and keep feet grounded flat.',
      'Sit hips back and down while keeping the bar vertically over midfoot.',
      'Drive powerfully through full feet to stand tall with neutral spine.'
    ]
  },
  {
    id: 'romanian_deadlift',
    name: 'Romanian Deadlift',
    muscleGroup: 'Legs',
    type: 'strength',
    muscles: ['Hamstrings', 'Glutes', 'Lower Back'],
    cues: [
      'Maintain a soft, fixed 15° knee bend and brace your lats tight.',
      'Hinge hips straight back with a flat spine as bar glides down thighs/shins.',
      'Stop at deep hamstring tension, then drive hips forward to lock out.'
    ]
  },
  {
    id: 'db_goblet_squat',
    name: 'Single Dumbbell Goblet Squat',
    muscleGroup: 'Legs',
    type: 'strength',
    muscles: ['Quads', 'Glutes', 'Core'],
    cues: [
      'Hold a single dumbbell upright at your chest with both hands, elbows tucked under it.',
      'Sit straight down between your heels with chest tall and weight on midfoot.',
      'Drive through the floor to stand, keeping the dumbbell glued to your sternum.'
    ]
  },
  {
    id: 'single_db_rdl',
    name: 'Single Dumbbell RDL',
    muscleGroup: 'Legs',
    type: 'strength',
    muscles: ['Hamstrings', 'Glutes', 'Stabilizers'],
    cues: [
      'Grip one dumbbell in a single hand with a neutral, relaxed shoulder.',
      'Hinge hips back on one leg, letting the weight trail straight down as you reach.',
      'Squeeze the standing glute to rise, keeping hips square to the ground.'
    ]
  },
  {
    id: 'db_calf_raise',
    name: 'Dumbbell Calf Raise',
    muscleGroup: 'Legs',
    type: 'strength',
    muscles: ['Calves'],
    cues: [
      'Hold a single dumbbell in one hand and stand with only the balls of your feet on a step.',
      'Lower your heels slowly below the step edge for a deep calf stretch.',
      'Press through your big toe to rise as high as possible and squeeze at the top.'
    ]
  },
  {
    id: 'stair_master',
    name: 'Stair Master',
    muscleGroup: 'Cardio',
    type: 'cardio',
    muscles: ['Glutes', 'Quads', 'Conditioning'],
    cues: [
      'Stand tall with light fingertip contact on handrails for balance only.',
      'Take full, rhythmic steps pressing through your whole foot.',
      'Keep core engaged and breathing steady without leaning on rails.'
    ]
  },
  {
    id: 'treadmill_run',
    name: 'Treadmill Run',
    muscleGroup: 'Cardio',
    type: 'cardio',
    muscles: ['Legs', 'Cardio', 'Endurance'],
    cues: [
      'Maintain tall posture with a slight athletic lean from the ankles.',
      'Land softly beneath your center of mass with quick, rhythmic strides.',
      'Swing bent arms naturally in opposition to your legs.'
    ]
  }
];

export const SPLITS = [
  { id: 'push', name: 'Push Day', focus: 'Chest · Shoulders · Arms', exercises: ['incline_db_press', 'chest_fly', 'shoulder_press', 'lateral_raise', 'tricep_pushdown'] },
  { id: 'pull', name: 'Pull Day', focus: 'Lats · Mid Back · Biceps', exercises: ['lat_pulldown', 'seated_row', 'bicep_curl'] },
  { id: 'legs', name: 'Leg Day', focus: 'Quads · Hamstrings · Glutes', exercises: ['barbell_squat', 'db_goblet_squat', 'romanian_deadlift', 'single_db_rdl', 'db_calf_raise', 'stair_master'] },
  { id: 'full', name: 'Full Body', focus: 'Balanced Strength Mix', exercises: ['barbell_squat', 'incline_db_press', 'lat_pulldown', 'shoulder_press'] },
  { id: 'cardio', name: 'Cardio & Cond.', focus: 'Engine · Endurance', exercises: ['treadmill_run', 'stair_master'] }
];
