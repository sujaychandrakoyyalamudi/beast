/* Training program data. Generated once from the program design spec; edit with care.
   Conventions: reps / hold_s are [min, max] per set (per side when per_side is true);
   tempo = [lower, pause at bottom, lift, pause at top] in seconds; rounds are keyed by program week. */
export const PROGRAM = {
 "phases": [
  {
   "id": "P1",
   "name": "Foundation",
   "weeks": [
    1,
    4
   ],
   "purpose": "Learn the moves, find the right level on each ladder, build the habit.",
   "split": "3 full-body sessions (A, B, C). Optional extra: long flexibility session.",
   "sets_per_exercise": "2; first pair 3 in week 3",
   "rep_ranges": "8-12 upper body, 8-15 legs, 15-40 s holds",
   "effort": "Comfortable. Week 1: stop with 4 good reps left. Weeks 2-3: stop with 3 left.",
   "rest": "20-30 s between paired exercises, 60-75 s after each round",
   "conditioning": "Walking only",
   "unlocks": []
  },
  {
   "id": "P2",
   "name": "Build",
   "weeks": [
    5,
    8
   ],
   "purpose": "Third set on most exercises. First shoulder work. First short finisher.",
   "split": "A, B, C + optional D (arms, abs, engine)",
   "sets_per_exercise": "3; third pair 2-3",
   "rep_ranges": "6-12 upper body, 8-15 legs, 15-60 s holds",
   "effort": "Working. Weeks 5-6: 3 left. Week 7: 2 left.",
   "rest": "20-30 s between, 45-60 s after",
   "conditioning": "C: one Engine set (4-5 min) from week 6. D: two Engine sets.",
   "unlocks": [
    "push_v",
    "biceps",
    "triceps",
    "cond"
   ]
  },
  {
   "id": "P3",
   "name": "Muscle",
   "weeks": [
    9,
    12
   ],
   "purpose": "Most sets per muscle so far. Arms join A and B.",
   "split": "A, B, C + optional D",
   "sets_per_exercise": "3; first pair 4 in week 11; triset 2",
   "rep_ranges": "5-12 upper body, 6-15 legs",
   "effort": "Challenging. Stop with 2 left.",
   "rest": "15-30 s between, 45-60 s after",
   "conditioning": "C: one Engine set (5-6 min). D: two.",
   "unlocks": [
    "table rows, only if the table test is passed"
   ]
  },
  {
   "id": "P4",
   "name": "Strength",
   "weeks": [
    13,
    16
   ],
   "purpose": "Harder levels, 4 sets on the main pair, shoulders twice a week.",
   "split": "A, B, C + optional D",
   "sets_per_exercise": "4 on the first pair, 3 on the second, 2 on the triset",
   "rep_ranges": "5-12 upper body, 6-15 legs",
   "effort": "Hard but clean. Weeks 13-14: 2 left. Week 15: 1 left (2 on shoulders and legs).",
   "rest": "15-30 s between, 45-60 s after",
   "conditioning": "C: one Engine set (6 min). D: two.",
   "unlocks": []
  },
  {
   "id": "P5",
   "name": "Athletic",
   "weeks": [
    17,
    20
   ],
   "purpose": "Same strength work packed into circuits, so stamina climbs too.",
   "split": "A, B, C + optional D",
   "sets_per_exercise": "4 on the first pair (3 in C), 2-3 circuit rounds",
   "rep_ranges": "5-12 upper body, 6-15 legs",
   "effort": "Hard but clean. Weeks 17-18: 2 left. Week 19: 1 left (2 on shoulders and legs).",
   "rest": "20-30 s between, 60 s after (D: 15-20 and 45)",
   "conditioning": "Circuits in A, B and C. C: one Engine set. D: two.",
   "unlocks": []
  },
  {
   "id": "P6",
   "name": "Peak",
   "weeks": [
    21,
    26
   ],
   "purpose": "Three strong weeks, light week with the final test, one last full week, then an easy week so you arrive fresh.",
   "split": "A, B, C + optional D in weeks 21-23. Week 26: A and B light only.",
   "sets_per_exercise": "4 / 3 / 2 as in P4; week 25 one set less; week 26 light",
   "rep_ranges": "as P4",
   "effort": "Weeks 21-22: 2 left. Week 23: 1 left. Week 25: 2 left. Week 26: 4 left.",
   "rest": "as P4 and P5",
   "conditioning": "C: one Engine set in weeks 21-23 and 25. D: two in weeks 21-23. None in week 26.",
   "unlocks": []
  }
 ],
 "weeks": [
  {
   "w": 1,
   "phase": "P1",
   "type": "build",
   "order": [
    "TEST",
    "B",
    "C"
   ],
   "optional": [
    "FLEX"
   ],
   "leave": 4,
   "steps": 5000,
   "brisk": 45,
   "stretch": 3,
   "headline": "Just show up. Everything should feel easy."
  },
  {
   "w": 2,
   "phase": "P1",
   "type": "build",
   "order": [
    "A",
    "B",
    "C"
   ],
   "optional": [
    "FLEX"
   ],
   "leave": 3,
   "steps": 5500,
   "brisk": 60,
   "stretch": 3,
   "headline": "Same moves, a little more work."
  },
  {
   "w": 3,
   "phase": "P1",
   "type": "build",
   "order": [
    "A",
    "B",
    "C"
   ],
   "optional": [
    "FLEX"
   ],
   "leave": 3,
   "steps": 6000,
   "brisk": 75,
   "stretch": 3,
   "headline": "One extra set on the first pair."
  },
  {
   "w": 4,
   "phase": "P1",
   "type": "light",
   "order": [
    "A",
    "B",
    "TEST"
   ],
   "optional": [
    "FLEX"
   ],
   "leave": 4,
   "steps": 6500,
   "brisk": 75,
   "stretch": 4,
   "headline": "Light week, then beat your day-1 numbers."
  },
  {
   "w": 5,
   "phase": "P2",
   "type": "build",
   "order": [
    "A",
    "B",
    "D",
    "C"
   ],
   "optional": [
    "D"
   ],
   "leave": 3,
   "steps": 7000,
   "brisk": 90,
   "stretch": 4,
   "headline": "Three sets now. Shoulders join in."
  },
  {
   "w": 6,
   "phase": "P2",
   "type": "build",
   "order": [
    "A",
    "B",
    "D",
    "C"
   ],
   "optional": [
    "D"
   ],
   "leave": 3,
   "steps": 7000,
   "brisk": 90,
   "stretch": 4,
   "headline": "First Engine finisher in session C."
  },
  {
   "w": 7,
   "phase": "P2",
   "type": "build",
   "order": [
    "A",
    "B",
    "D",
    "C"
   ],
   "optional": [
    "D"
   ],
   "leave": 2,
   "steps": 7500,
   "brisk": 100,
   "stretch": 4,
   "headline": "Push a bit closer: 2 reps left."
  },
  {
   "w": 8,
   "phase": "P2",
   "type": "light",
   "order": [
    "A",
    "B",
    "TEST"
   ],
   "optional": [
    "FLEX"
   ],
   "leave": 4,
   "steps": 7500,
   "brisk": 100,
   "stretch": 4,
   "headline": "Light week and test 3."
  },
  {
   "w": 9,
   "phase": "P3",
   "type": "build",
   "order": [
    "A",
    "B",
    "D",
    "C"
   ],
   "optional": [
    "D"
   ],
   "leave": 2,
   "steps": 8000,
   "brisk": 120,
   "stretch": 4,
   "headline": "Muscle phase. Arms get direct work."
  },
  {
   "w": 10,
   "phase": "P3",
   "type": "build",
   "order": [
    "A",
    "B",
    "D",
    "C"
   ],
   "optional": [
    "D"
   ],
   "leave": 2,
   "steps": 8000,
   "brisk": 120,
   "stretch": 4,
   "headline": "Add reps before you add difficulty."
  },
  {
   "w": 11,
   "phase": "P3",
   "type": "build",
   "order": [
    "A",
    "B",
    "D",
    "C"
   ],
   "optional": [
    "D"
   ],
   "leave": 2,
   "steps": 8000,
   "brisk": 130,
   "stretch": 4,
   "headline": "Biggest week so far: 4 sets on the first pair."
  },
  {
   "w": 12,
   "phase": "P3",
   "type": "light",
   "order": [
    "A",
    "B",
    "TEST"
   ],
   "optional": [
    "FLEX"
   ],
   "leave": 4,
   "steps": 8000,
   "brisk": 120,
   "stretch": 4,
   "headline": "Light week and test 4."
  },
  {
   "w": 13,
   "phase": "P4",
   "type": "build",
   "order": [
    "A",
    "B",
    "D",
    "C"
   ],
   "optional": [
    "D"
   ],
   "leave": 2,
   "steps": 8500,
   "brisk": 150,
   "stretch": 4,
   "headline": "Strength phase. Fewer easy reps."
  },
  {
   "w": 14,
   "phase": "P4",
   "type": "build",
   "order": [
    "A",
    "B",
    "D",
    "C"
   ],
   "optional": [
    "D"
   ],
   "leave": 2,
   "steps": 8500,
   "brisk": 150,
   "stretch": 4,
   "headline": "Past halfway. Same moves, cleaner reps."
  },
  {
   "w": 15,
   "phase": "P4",
   "type": "build",
   "order": [
    "A",
    "B",
    "D",
    "C"
   ],
   "optional": [
    "D"
   ],
   "leave": 1,
   "steps": 8500,
   "brisk": 150,
   "stretch": 4,
   "headline": "Hardest strength week."
  },
  {
   "w": 16,
   "phase": "P4",
   "type": "light",
   "order": [
    "A",
    "B",
    "TEST"
   ],
   "optional": [
    "FLEX"
   ],
   "leave": 4,
   "steps": 8000,
   "brisk": 150,
   "stretch": 4,
   "headline": "Light week and test 5."
  },
  {
   "w": 17,
   "phase": "P5",
   "type": "build",
   "order": [
    "A",
    "B",
    "D",
    "C"
   ],
   "optional": [
    "D"
   ],
   "leave": 2,
   "steps": 9000,
   "brisk": 160,
   "stretch": 4,
   "headline": "Circuits. Keep moving, keep form."
  },
  {
   "w": 18,
   "phase": "P5",
   "type": "build",
   "order": [
    "A",
    "B",
    "D",
    "C"
   ],
   "optional": [
    "D"
   ],
   "leave": 2,
   "steps": 9000,
   "brisk": 170,
   "stretch": 4,
   "headline": "Same circuits, one rep better. Hot outside? Walk early or late."
  },
  {
   "w": 19,
   "phase": "P5",
   "type": "build",
   "order": [
    "A",
    "B",
    "D",
    "C"
   ],
   "optional": [
    "D"
   ],
   "leave": 1,
   "steps": 9000,
   "brisk": 180,
   "stretch": 4,
   "headline": "Hardest circuit week."
  },
  {
   "w": 20,
   "phase": "P5",
   "type": "light",
   "order": [
    "A",
    "B",
    "TEST"
   ],
   "optional": [
    "FLEX"
   ],
   "leave": 4,
   "steps": 9000,
   "brisk": 160,
   "stretch": 4,
   "headline": "Light week and test 6."
  },
  {
   "w": 21,
   "phase": "P6",
   "type": "build",
   "order": [
    "A",
    "B",
    "D",
    "C"
   ],
   "optional": [
    "D"
   ],
   "leave": 2,
   "steps": 9000,
   "brisk": 180,
   "stretch": 4,
   "headline": "Final block starts."
  },
  {
   "w": 22,
   "phase": "P6",
   "type": "build",
   "order": [
    "A",
    "B",
    "D",
    "C"
   ],
   "optional": [
    "D"
   ],
   "leave": 2,
   "steps": 9000,
   "brisk": 180,
   "stretch": 4,
   "headline": "Repeat last week, one rep better."
  },
  {
   "w": 23,
   "phase": "P6",
   "type": "build",
   "order": [
    "A",
    "B",
    "D",
    "C"
   ],
   "optional": [
    "D"
   ],
   "leave": 1,
   "steps": 9000,
   "brisk": 180,
   "stretch": 4,
   "headline": "Last very hard week."
  },
  {
   "w": 24,
   "phase": "P6",
   "type": "light",
   "order": [
    "A",
    "B",
    "TEST"
   ],
   "optional": [
    "FLEX"
   ],
   "leave": 4,
   "steps": 9000,
   "brisk": 160,
   "stretch": 4,
   "headline": "Light week and the final test."
  },
  {
   "w": 25,
   "phase": "P6",
   "type": "build",
   "order": [
    "A",
    "B",
    "C"
   ],
   "optional": [
    "FLEX"
   ],
   "leave": 2,
   "steps": 9000,
   "brisk": 180,
   "stretch": 4,
   "headline": "Last full week. Nothing new."
  },
  {
   "w": 26,
   "phase": "P6",
   "type": "taper",
   "order": [
    "A",
    "B"
   ],
   "optional": [
    "PRIMER",
    "FLEX"
   ],
   "leave": 4,
   "steps": 8000,
   "brisk": 100,
   "stretch": 4,
   "headline": "Event week. Stay loose, sleep, enjoy it."
  }
 ],
 "leave_floor": {
  "push_v": 2,
  "single_leg": 2,
  "squat": 2,
  "hinge": 2
 },
 "credits": {
  "A": 1,
  "B": 1,
  "C": 1,
  "TEST": 1,
  "D": 1,
  "QUICK10": 1,
  "RESET10": 0,
  "FLEX": 0,
  "ACTIVE_RECOVERY": 0,
  "PRIMER": 0
 },
 "core_sessions": [
  "A",
  "B",
  "C",
  "TEST"
 ],
 "pass_week": {
  "build_week": {
   "min_credits": 3,
   "min_core": 2,
   "max_credits_from_D_and_QUICK10": 1
  },
  "repeated_week": {
   "min_core": 2
  },
  "light_week": {
   "min_credits": 2,
   "never_repeats": true
  },
  "taper_week": {
   "never_repeats": true
  },
  "if_test_missed": "Move on anyway. TEST becomes the first session of the next week and replaces A, as in week 1. Exception: event_mode, last 7 days.",
  "if_week_not_passed": "Repeat the same week number. Ladders keep their levels and keep progressing.",
  "if_all_done_early": "Stay in the week until day 7. Offer walks, FLEX or D."
 },
 "spacing": {
  "between_core_sessions": "At least 1 day off between A, B and C. Two days in a row is allowed once a week if life demands it.",
  "max_training_days_in_a_row": 2,
  "one_day_per_week_without_training": true,
  "engine_gap_h": 40
 },
 "time_guard": {
  "clock_at_end_of_main_work_over_min": 36,
  "then": "Skip the Engine set, go to the cool-down. The session still counts in full.",
  "hard_stop_min": 42
 },
 "event_mode": {
  "days_before_event": {
   "14_to_0": "No level-ups, no new exercises.",
   "7_to_0": "No TEST any more. If the week-24 test is still open, skip it.",
   "4_to_1": "Only light sessions (light-week rounds of A and B from the current phase), walks and stretching.",
   "0": "Optional PRIMER in the morning."
  },
  "last_hard_session": "5 days before or earlier"
 },
 "ladders": {
  "push_h": {
   "name": "Chest: push-ups",
   "pattern": "horizontal push",
   "first_used_week": 1,
   "rungs": [
    {
     "r": 1,
     "ex": "incline-pushup",
     "title": "Counter push-up",
     "variant": "hands on kitchen counter, about 90 cm / 36 in high",
     "reps": [
      8,
      12
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ],
     "bw_pct": 28
    },
    {
     "r": 2,
     "ex": "incline-pushup",
     "title": "Table push-up",
     "variant": "hands on edge of a heavy table or desk, about 75 cm / 30 in",
     "reps": [
      8,
      12
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ],
     "bw_pct": 35
    },
    {
     "r": 3,
     "ex": "incline-pushup",
     "title": "Sofa-arm push-up",
     "variant": "hands on a firm sofa arm, bed edge or low dresser, about 60 cm / 24 in. Nothing that high: table push-up with 3 s down and a 1 s pause",
     "reps": [
      8,
      12
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ],
     "bw_pct": 41
    },
    {
     "r": 4,
     "ex": "incline-pushup",
     "title": "Chair-height push-up",
     "variant": "hands on firm sofa seat, or chair seat with the chair back against a wall, about 45 cm / 18 in",
     "reps": [
      8,
      12
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ],
     "bw_pct": 48
    },
    {
     "r": 5,
     "ex": "incline-pushup",
     "title": "Low-step push-up",
     "variant": "hands on bottom stair or solid step, 20-30 cm / 8-12 in",
     "reps": [
      6,
      12
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ],
     "bw_pct": 57,
     "needs": "has_step",
     "fallback": {
      "ex": "incline-pushup",
      "title": "Slow chair-height push-up",
      "variant": "hands on firm sofa seat, or chair seat with the chair back against a wall, about 45 cm / 18 in; 3 s down, 1 s pause",
      "reps": [
       8,
       12
      ],
      "tempo": [
       3,
       1,
       1,
       0
      ]
     }
    },
    {
     "r": 6,
     "ex": "pushup",
     "title": "Floor push-up",
     "variant": "full push-up",
     "reps": [
      6,
      12
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ],
     "bw_pct": 64
    },
    {
     "r": 7,
     "ex": "pushup",
     "title": "Slow floor push-up",
     "variant": "3 s down, 1 s pause just above the floor",
     "reps": [
      6,
      12
     ],
     "tempo": [
      3,
      1,
      1,
      0
     ],
     "bw_pct": 64
    },
    {
     "r": 8,
     "ex": "decline-pushup",
     "title": "Decline push-up, low",
     "variant": "feet on bottom stair or solid step, 20-30 cm / 8-12 in",
     "reps": [
      6,
      12
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ],
     "bw_pct": 69,
     "needs": "has_step",
     "fallback": {
      "ex": "decline-pushup",
      "title": "Decline push-up, chair",
      "variant": "feet on firm sofa or chair seat",
      "reps": [
       6,
       12
      ],
      "tempo": [
       2,
       0,
       1,
       0
      ]
     }
    },
    {
     "r": 9,
     "ex": "decline-pushup",
     "title": "Decline push-up, chair",
     "variant": "feet on firm sofa seat, or chair seat against a wall, about 45 cm / 18 in",
     "reps": [
      6,
      12
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ],
     "bw_pct": 72
    },
    {
     "r": 10,
     "ex": "decline-pushup",
     "title": "Slow decline push-up",
     "variant": "feet at chair height, 3 s down, 1 s pause",
     "reps": [
      6,
      12
     ],
     "tempo": [
      3,
      1,
      1,
      0
     ],
     "bw_pct": 72
    },
    {
     "r": 11,
     "ex": "pushup",
     "title": "Backpack push-up 11.5 kg",
     "variant": "hands and feet on the floor, backpack strapped tight high on your back",
     "load": {
      "kg": 11.5,
      "lb": 25
     },
     "reps": [
      6,
      12
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ],
     "bw_pct": 76
    },
    {
     "r": 12,
     "ex": "pushup",
     "title": "Backpack push-up 16 kg",
     "variant": "hands and feet on the floor, backpack strapped tight high on your back",
     "load": {
      "kg": 16,
      "lb": 35
     },
     "reps": [
      6,
      12
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ],
     "bw_pct": 80
    }
   ]
  },
  "push_v": {
   "name": "Shoulders: pike push-ups",
   "pattern": "vertical push",
   "first_used_week": 5,
   "rungs": [
    {
     "r": 1,
     "ex": "pike-pushup",
     "title": "Sofa pike push-up",
     "variant": "hands on edge of firm sofa or chair seat, about 45 cm / 18 in; stop when your hair brushes the seat",
     "reps": [
      6,
      10
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ]
    },
    {
     "r": 2,
     "ex": "pike-pushup",
     "title": "Low-step pike push-up",
     "variant": "hands on bottom stair or solid step, 20-30 cm / 8-12 in",
     "reps": [
      6,
      10
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ],
     "needs": "has_step",
     "fallback": {
      "ex": "pike-pushup",
      "title": "Half-range pike push-up",
      "variant": "hands on floor, firm cushion under your head, lower to the cushion",
      "reps": [
       6,
       10
      ],
      "tempo": [
       2,
       0,
       1,
       0
      ]
     }
    },
    {
     "r": 3,
     "ex": "pike-pushup",
     "title": "Floor pike push-up",
     "variant": "hands on floor, stop just above the floor or a folded towel",
     "reps": [
      5,
      10
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ]
    },
    {
     "r": 4,
     "ex": "pike-pushup",
     "title": "Slow pike push-up",
     "variant": "hands on floor, 3 s down, 1 s pause",
     "reps": [
      5,
      10
     ],
     "tempo": [
      3,
      1,
      1,
      0
     ]
    },
    {
     "r": 5,
     "ex": "pike-pushup",
     "title": "Feet-up pike push-up",
     "variant": "hands on floor, feet on bottom stair or solid step, 20-30 cm / 8-12 in",
     "reps": [
      5,
      10
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ],
     "needs": "has_step",
     "fallback": {
      "ex": "pike-pushup",
      "title": "Slow pike push-up",
      "variant": "hands on floor, 3 s down, 1 s pause; build to 12 reps",
      "reps": [
       8,
       12
      ],
      "tempo": [
       3,
       1,
       1,
       0
      ]
     }
    }
   ]
  },
  "triceps": {
   "name": "Triceps: close-grip push-ups",
   "pattern": "elbow extension",
   "first_used_week": 5,
   "rungs": [
    {
     "r": 1,
     "ex": "diamond-pushup",
     "title": "Close-grip counter push-up",
     "variant": "hands close together on counter, about 90 cm / 36 in",
     "reps": [
      8,
      12
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ]
    },
    {
     "r": 2,
     "ex": "diamond-pushup",
     "title": "Close-grip table push-up",
     "variant": "hands close together on heavy table or desk, about 75 cm / 30 in",
     "reps": [
      8,
      12
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ]
    },
    {
     "r": 3,
     "ex": "diamond-pushup",
     "title": "Close-grip sofa-arm push-up",
     "variant": "hands close together on a firm sofa arm, bed edge or low dresser, about 60 cm / 24 in",
     "reps": [
      8,
      12
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ]
    },
    {
     "r": 4,
     "ex": "diamond-pushup",
     "title": "Close-grip chair push-up",
     "variant": "hands close together on firm sofa or chair seat, about 45 cm / 18 in",
     "reps": [
      8,
      12
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ]
    },
    {
     "r": 5,
     "ex": "diamond-pushup",
     "title": "Close-grip low-step push-up",
     "variant": "hands close together on bottom stair or solid step, 20-30 cm / 8-12 in",
     "reps": [
      6,
      12
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ],
     "needs": "has_step",
     "fallback": {
      "ex": "diamond-pushup",
      "title": "Slow close-grip chair push-up",
      "variant": "hands close together on firm sofa or chair seat, about 45 cm / 18 in; 3 s down, 1 s pause",
      "reps": [
       6,
       12
      ],
      "tempo": [
       3,
       1,
       1,
       0
      ]
     }
    },
    {
     "r": 6,
     "ex": "diamond-pushup",
     "title": "Diamond push-up",
     "variant": "on the floor",
     "reps": [
      5,
      10
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ]
    }
   ]
  },
  "pull_row": {
   "name": "Back: body rows",
   "pattern": "horizontal pull (bodyweight)",
   "first_used_week": 1,
   "rungs": [
    {
     "r": 1,
     "ex": "doorframe-row",
     "title": "Easy door-frame row",
     "variant": "two hands, feet 30 cm / 12 in back from the frame, on your side of it",
     "reps": [
      10,
      15
     ],
     "tempo": [
      2,
      0,
      1,
      1
     ]
    },
    {
     "r": 2,
     "ex": "doorframe-row",
     "title": "Door-frame row",
     "variant": "two hands, feet level with the frame, arms fully straight at the bottom",
     "reps": [
      10,
      15
     ],
     "tempo": [
      2,
      0,
      1,
      1
     ]
    },
    {
     "r": 3,
     "ex": "one-arm-doorframe-row",
     "title": "One-arm door-frame row",
     "variant": "one hand, feet 15 cm / 6 in back from the frame; first lean back slowly for 5 s with the other hand ready. Slip or creak: use two hands",
     "reps": [
      8,
      12
     ],
     "per_side": true,
     "tempo": [
      2,
      0,
      1,
      1
     ],
     "skip_if": "table_ok"
    },
    {
     "r": 4,
     "ex": "one-arm-doorframe-row",
     "title": "One-arm door-frame row, deep",
     "variant": "one hand, feet level with the frame",
     "reps": [
      8,
      12
     ],
     "per_side": true,
     "tempo": [
      2,
      0,
      1,
      1
     ],
     "skip_if": "table_ok"
    },
    {
     "r": 5,
     "ex": "table-row",
     "title": "Table row, knees bent",
     "variant": "press test first; knees bent 90 degrees, feet flat",
     "reps": [
      6,
      12
     ],
     "tempo": [
      2,
      0,
      1,
      1
     ],
     "needs": "table_ok"
    },
    {
     "r": 6,
     "ex": "table-row",
     "title": "Table row, legs straight",
     "variant": "press test first; legs straight, heels on floor",
     "reps": [
      6,
      12
     ],
     "tempo": [
      2,
      0,
      1,
      1
     ],
     "needs": "table_ok"
    },
    {
     "r": 7,
     "ex": "table-row",
     "title": "Slow table row",
     "variant": "press test first; legs straight, 3 s down, 2 s squeeze at the top",
     "reps": [
      6,
      12
     ],
     "tempo": [
      3,
      0,
      1,
      2
     ],
     "needs": "table_ok"
    }
   ]
  },
  "pull_load": {
   "name": "Back: one-arm backpack row",
   "pattern": "horizontal pull (loaded)",
   "first_used_week": 1,
   "rungs": [
    {
     "r": 1,
     "ex": "backpack-row",
     "title": "Backpack row 7 kg",
     "variant": "one arm, other hand on chair seat",
     "load": {
      "kg": 7,
      "lb": 15
     },
     "reps": [
      8,
      12
     ],
     "per_side": true,
     "tempo": [
      2,
      0,
      1,
      1
     ]
    },
    {
     "r": 2,
     "ex": "backpack-row",
     "title": "Backpack row 9 kg",
     "variant": "one arm, other hand on chair seat",
     "load": {
      "kg": 9,
      "lb": 20
     },
     "reps": [
      8,
      12
     ],
     "per_side": true,
     "tempo": [
      2,
      0,
      1,
      1
     ]
    },
    {
     "r": 3,
     "ex": "backpack-row",
     "title": "Backpack row 11.5 kg",
     "variant": "one arm, other hand on chair seat",
     "load": {
      "kg": 11.5,
      "lb": 25
     },
     "reps": [
      8,
      12
     ],
     "per_side": true,
     "tempo": [
      2,
      0,
      1,
      1
     ]
    },
    {
     "r": 4,
     "ex": "backpack-row",
     "title": "Backpack row 13.5 kg",
     "variant": "one arm, other hand on chair seat",
     "load": {
      "kg": 13.5,
      "lb": 30
     },
     "reps": [
      8,
      12
     ],
     "per_side": true,
     "tempo": [
      2,
      0,
      1,
      1
     ]
    },
    {
     "r": 5,
     "ex": "backpack-row",
     "title": "Backpack row 16 kg",
     "variant": "one arm, other hand on chair seat",
     "load": {
      "kg": 16,
      "lb": 35
     },
     "reps": [
      8,
      12
     ],
     "per_side": true,
     "tempo": [
      2,
      0,
      1,
      1
     ]
    },
    {
     "r": 6,
     "ex": "backpack-row",
     "title": "Slow backpack row 16 kg",
     "variant": "one arm, other hand on chair seat, 3 s down, 2 s squeeze",
     "load": {
      "kg": 16,
      "lb": 35
     },
     "reps": [
      8,
      12
     ],
     "per_side": true,
     "tempo": [
      3,
      0,
      1,
      2
     ]
    }
   ]
  },
  "scap": {
   "name": "Upper back: prone raises",
   "pattern": "scapular retraction / back extension",
   "first_used_week": 1,
   "rungs": [
    {
     "r": 1,
     "ex": "superman-pull",
     "title": "Prone W-pull",
     "variant": "toes stay on the floor",
     "reps": [
      8,
      12
     ],
     "tempo": [
      2,
      0,
      1,
      2
     ]
    },
    {
     "r": 2,
     "ex": "prone-y-raise",
     "title": "Prone Y-raise",
     "variant": "toes stay on the floor",
     "reps": [
      8,
      12
     ],
     "tempo": [
      2,
      0,
      1,
      2
     ]
    },
    {
     "r": 3,
     "ex": "reverse-snow-angel",
     "title": "Reverse snow angel",
     "variant": "hands never touch the floor",
     "reps": [
      6,
      10
     ],
     "tempo": [
      3,
      0,
      3,
      0
     ]
    },
    {
     "r": 4,
     "ex": "prone-y-raise",
     "title": "Prone Y-raise with bottles",
     "variant": "a 0.5 L / 16.9 oz water bottle in each hand",
     "load": {
      "kg": 0.5,
      "lb": 1,
      "each_hand": true
     },
     "reps": [
      8,
      12
     ],
     "tempo": [
      2,
      0,
      1,
      2
     ]
    },
    {
     "r": 5,
     "ex": "reverse-snow-angel",
     "title": "Reverse snow angel with bottles",
     "variant": "a 0.5 L / 16.9 oz water bottle in each hand",
     "load": {
      "kg": 0.5,
      "lb": 1,
      "each_hand": true
     },
     "reps": [
      6,
      12
     ],
     "tempo": [
      3,
      0,
      3,
      0
     ]
    }
   ]
  },
  "biceps": {
   "name": "Biceps: backpack curl",
   "pattern": "elbow flexion (loaded)",
   "first_used_week": 5,
   "rungs": [
    {
     "r": 1,
     "ex": "backpack-curl",
     "title": "Backpack curl 7 kg",
     "variant": "both hands",
     "load": {
      "kg": 7,
      "lb": 15
     },
     "reps": [
      10,
      15
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ]
    },
    {
     "r": 2,
     "ex": "backpack-curl",
     "title": "Backpack curl 9 kg",
     "variant": "both hands",
     "load": {
      "kg": 9,
      "lb": 20
     },
     "reps": [
      10,
      15
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ]
    },
    {
     "r": 3,
     "ex": "backpack-curl",
     "title": "Backpack curl 11.5 kg",
     "variant": "both hands",
     "load": {
      "kg": 11.5,
      "lb": 25
     },
     "reps": [
      10,
      15
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ]
    },
    {
     "r": 4,
     "ex": "backpack-curl",
     "title": "Backpack curl 13.5 kg",
     "variant": "both hands",
     "load": {
      "kg": 13.5,
      "lb": 30
     },
     "reps": [
      10,
      15
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ]
    },
    {
     "r": 5,
     "ex": "backpack-curl",
     "title": "Backpack curl 16 kg",
     "variant": "both hands",
     "load": {
      "kg": 16,
      "lb": 35
     },
     "reps": [
      10,
      15
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ]
    },
    {
     "r": 6,
     "ex": "one-arm-backpack-curl",
     "title": "One-arm curl 9 kg",
     "variant": "one hand around the top handle and both straps, other hand on a wall",
     "load": {
      "kg": 9,
      "lb": 20
     },
     "reps": [
      8,
      12
     ],
     "per_side": true,
     "tempo": [
      2,
      0,
      1,
      0
     ]
    },
    {
     "r": 7,
     "ex": "one-arm-backpack-curl",
     "title": "One-arm curl 11.5 kg",
     "variant": "one hand around the top handle and both straps, other hand on a wall",
     "load": {
      "kg": 11.5,
      "lb": 25
     },
     "reps": [
      8,
      12
     ],
     "per_side": true,
     "tempo": [
      2,
      0,
      1,
      0
     ]
    }
   ]
  },
  "squat": {
   "name": "Legs: squats",
   "pattern": "knee-dominant, two legs",
   "first_used_week": 1,
   "rungs": [
    {
     "r": 1,
     "ex": "chair-squat",
     "title": "Chair squat",
     "variant": "sit down gently for 1 s, then stand",
     "reps": [
      8,
      12
     ],
     "tempo": [
      2,
      1,
      1,
      0
     ]
    },
    {
     "r": 2,
     "ex": "squat",
     "title": "Bodyweight squat",
     "variant": "thighs to about parallel",
     "reps": [
      10,
      15
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ]
    },
    {
     "r": 3,
     "ex": "squat",
     "title": "Slow pause squat",
     "variant": "3 s down, 2 s pause at the bottom",
     "reps": [
      8,
      12
     ],
     "tempo": [
      3,
      2,
      1,
      0
     ]
    },
    {
     "r": 4,
     "ex": "squat",
     "title": "Backpack squat 7 kg",
     "variant": "backpack worn on your chest",
     "load": {
      "kg": 7,
      "lb": 15
     },
     "reps": [
      10,
      15
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ]
    },
    {
     "r": 5,
     "ex": "squat",
     "title": "Backpack squat 11.5 kg",
     "variant": "backpack worn on your chest",
     "load": {
      "kg": 11.5,
      "lb": 25
     },
     "reps": [
      10,
      15
     ],
     "tempo": [
      2,
      0,
      1,
      0
     ]
    },
    {
     "r": 6,
     "ex": "squat",
     "title": "Slow backpack squat 16 kg",
     "variant": "backpack worn on your chest, 3 s down, 2 s pause",
     "load": {
      "kg": 16,
      "lb": 35
     },
     "reps": [
      8,
      12
     ],
     "tempo": [
      3,
      2,
      1,
      0
     ]
    }
   ]
  },
  "single_leg": {
   "name": "Legs: split squats and lunges",
   "pattern": "knee-dominant, one leg",
   "first_used_week": 1,
   "max_rung_by_phase": { "P1": 3, "P2": 4, "P3": 5, "P4": 6, "P5": 6, "P6": 6 },
   "rungs": [
    {
     "r": 1,
     "ex": "split-squat",
     "title": "Supported split squat",
     "variant": "one hand on a wall or chair back; go only as low as you can control, halfway is fine at first",
     "reps": [
      6,
      12
     ],
     "per_side": true,
     "tempo": [
      2,
      0,
      1,
      0
     ]
    },
    {
     "r": 2,
     "ex": "split-squat",
     "title": "Split squat",
     "variant": "hands free, 1 s pause at the bottom",
     "reps": [
      6,
      12
     ],
     "per_side": true,
     "tempo": [
      2,
      1,
      1,
      0
     ]
    },
    {
     "r": 3,
     "ex": "reverse-lunge",
     "title": "Reverse lunge",
     "variant": "step back, return to standing each rep",
     "reps": [
      8,
      12
     ],
     "per_side": true,
     "tempo": [
      2,
      0,
      1,
      0
     ]
    },
    {
     "r": 4,
     "ex": "bulgarian-split-squat",
     "title": "Bulgarian split squat",
     "variant": "back foot on firm sofa or chair seat (45 cm / 18 in or lower), fingertips on a wall",
     "reps": [
      6,
      12
     ],
     "per_side": true,
     "tempo": [
      2,
      0,
      1,
      0
     ]
    },
    {
     "r": 5,
     "ex": "bulgarian-split-squat",
     "title": "Bulgarian split squat 7 kg",
     "variant": "backpack worn on your chest, fingertips on a wall",
     "load": {
      "kg": 7,
      "lb": 15
     },
     "reps": [
      6,
      12
     ],
     "per_side": true,
     "tempo": [
      2,
      0,
      1,
      0
     ]
    },
    {
     "r": 6,
     "ex": "bulgarian-split-squat",
     "title": "Bulgarian split squat 11.5 kg",
     "variant": "backpack worn on your chest, fingertips on a wall",
     "load": {
      "kg": 11.5,
      "lb": 25
     },
     "reps": [
      6,
      12
     ],
     "per_side": true,
     "tempo": [
      2,
      0,
      1,
      0
     ]
    }
   ]
  },
  "glute_ham": {
   "name": "Glutes and hamstrings: floor",
   "pattern": "hip extension / knee flexion",
   "first_used_week": 1,
   "rungs": [
    {
     "r": 1,
     "ex": "glute-bridge",
     "title": "Glute bridge",
     "variant": "both feet down, 1 s squeeze at the top",
     "reps": [
      10,
      15
     ],
     "tempo": [
      2,
      0,
      1,
      1
     ]
    },
    {
     "r": 2,
     "ex": "single-leg-glute-bridge",
     "title": "Single-leg glute bridge",
     "variant": "other knee held over the hip",
     "reps": [
      8,
      12
     ],
     "per_side": true,
     "tempo": [
      2,
      0,
      1,
      0
     ]
    },
    {
     "r": 3,
     "ex": "hamstring-walkout",
     "title": "Hamstring walkout",
     "variant": "4 small heel steps out, 4 back = 1 rep",
     "reps": [
      5,
      8
     ],
     "sec_per_rep": 8
    },
    {
     "r": 4,
     "ex": "hamstring-walkout",
     "title": "Hamstring walkout with hold",
     "variant": "2 s hold at the longest position",
     "reps": [
      5,
      8
     ],
     "sec_per_rep": 10
    },
    {
     "r": 5,
     "ex": "single-leg-glute-bridge",
     "title": "Foot-up single-leg bridge",
     "variant": "working heel on firm sofa or chair seat (chair against a wall)",
     "reps": [
      8,
      12
     ],
     "per_side": true,
     "tempo": [
      2,
      0,
      1,
      1
     ]
    }
   ]
  },
  "hinge": {
   "name": "Hip hinge: standing",
   "pattern": "hip hinge",
   "first_used_week": 1,
   "max_rung_by_phase": { "P1": 2, "P2": 3, "P3": 4, "P4": 5, "P5": 5, "P6": 5 },
   "rungs": [
    {
     "r": 1,
     "ex": "good-morning",
     "title": "Good morning",
     "variant": "hands on hips, bodyweight",
     "reps": [
      10,
      15
     ],
     "tempo": [
      3,
      0,
      1,
      0
     ]
    },
    {
     "r": 2,
     "ex": "good-morning",
     "title": "Good morning 7 kg",
     "variant": "backpack hugged to your chest",
     "load": {
      "kg": 7,
      "lb": 15
     },
     "reps": [
      10,
      15
     ],
     "tempo": [
      3,
      0,
      1,
      0
     ]
    },
    {
     "r": 3,
     "ex": "single-leg-rdl",
     "title": "Single-leg RDL",
     "variant": "fingertips on a wall, bodyweight",
     "reps": [
      8,
      12
     ],
     "per_side": true,
     "tempo": [
      2,
      0,
      1,
      0
     ]
    },
    {
     "r": 4,
     "ex": "single-leg-rdl",
     "title": "Single-leg RDL 7 kg",
     "variant": "backpack in the hand opposite the standing leg; fingertips of the other hand on a wall",
     "load": {
      "kg": 7,
      "lb": 15
     },
     "reps": [
      8,
      12
     ],
     "per_side": true,
     "tempo": [
      2,
      0,
      1,
      0
     ]
    },
    {
     "r": 5,
     "ex": "single-leg-rdl",
     "title": "Single-leg RDL 11.5 kg",
     "variant": "backpack in the hand opposite the standing leg; fingertips of the other hand on a wall; 3 s down",
     "load": {
      "kg": 11.5,
      "lb": 25
     },
     "reps": [
      8,
      12
     ],
     "per_side": true,
     "tempo": [
      3,
      0,
      1,
      0
     ]
    }
   ]
  },
  "calves": {
   "name": "Calves",
   "pattern": "ankle plantar flexion",
   "first_used_week": 2,
   "rungs": [
    {
     "r": 1,
     "ex": "calf-raise",
     "title": "Calf raise",
     "variant": "both feet, fingertips on a wall",
     "reps": [
      12,
      20
     ],
     "tempo": [
      1,
      0,
      1,
      1
     ]
    },
    {
     "r": 2,
     "ex": "single-leg-calf-raise",
     "title": "Single-leg calf raise",
     "variant": "one foot, fingertips on a wall",
     "reps": [
      8,
      15
     ],
     "per_side": true,
     "tempo": [
      1,
      0,
      1,
      1
     ]
    },
    {
     "r": 3,
     "ex": "single-leg-calf-raise",
     "title": "Step calf raise",
     "variant": "ball of one foot on the edge of a stair, heel drops below the step; hold the rail",
     "reps": [
      8,
      15
     ],
     "per_side": true,
     "tempo": [
      2,
      0,
      1,
      0
     ],
     "needs": "has_step",
     "fallback": {
      "ex": "single-leg-calf-raise",
      "title": "Slow single-leg calf raise",
      "variant": "on the floor, 2 s hold at the top",
      "reps": [
       8,
       12
      ],
      "per_side": true,
      "tempo": [
       1,
       0,
       1,
       2
      ]
     }
    },
    {
     "r": 4,
     "ex": "single-leg-calf-raise",
     "title": "Loaded calf raise 7 kg",
     "variant": "backpack worn on your back, step if you have one, hand on wall or rail",
     "load": {
      "kg": 7,
      "lb": 15
     },
     "reps": [
      8,
      15
     ],
     "per_side": true,
     "tempo": [
      2,
      0,
      1,
      0
     ]
    }
   ]
  },
  "core_ext": {
   "name": "Core: anti-extension",
   "pattern": "core anti-extension",
   "first_used_week": 2,
   "rungs": [
    {
     "r": 1,
     "ex": "dead-bug",
     "title": "Dead bug",
     "variant": "opposite arm and leg",
     "reps": [
      6,
      10
     ],
     "per_side": true,
     "tempo": [
      2,
      1,
      1,
      0
     ]
    },
    {
     "r": 2,
     "ex": "plank",
     "title": "Plank",
     "variant": "forearms, full plank",
     "hold_s": [
      20,
      40
     ]
    },
    {
     "r": 3,
     "ex": "plank",
     "title": "Long plank",
     "variant": "forearms, full plank",
     "hold_s": [
      40,
      60
     ]
    },
    {
     "r": 4,
     "ex": "plank-shoulder-tap",
     "title": "Shoulder taps, wide feet",
     "variant": "feet wider than shoulders",
     "reps": [
      8,
      12
     ],
     "per_side": true,
     "sec_per_rep": 2
    },
    {
     "r": 5,
     "ex": "plank-shoulder-tap",
     "title": "Slow shoulder taps",
     "variant": "feet hip-width, 2 s hold on every tap",
     "reps": [
      8,
      12
     ],
     "per_side": true,
     "sec_per_rep": 3
    },
    {
     "r": 6,
     "ex": "plank",
     "title": "Feet-up plank",
     "variant": "forearms on floor, feet on firm sofa or chair seat",
     "hold_s": [
      30,
      60
     ]
    }
   ]
  },
  "core_flex": {
   "name": "Core: lower abs",
   "pattern": "core flexion",
   "first_used_week": 1,
   "rungs": [
    {
     "r": 1,
     "ex": "reverse-crunch",
     "title": "Reverse crunch",
     "variant": "knees bent, small hip curl",
     "reps": [
      8,
      12
     ],
     "tempo": [
      2,
      0,
      1,
      1
     ]
    },
    {
     "r": 2,
     "ex": "leg-raise",
     "title": "Bent-knee leg raise",
     "variant": "knees bent 90 degrees, tap heels to floor",
     "reps": [
      8,
      12
     ],
     "tempo": [
      3,
      0,
      1,
      0
     ]
    },
    {
     "r": 3,
     "ex": "hollow-hold",
     "title": "Tuck hollow hold",
     "variant": "knees over hips, shoulder blades off floor",
     "hold_s": [
      15,
      30
     ]
    },
    {
     "r": 4,
     "ex": "leg-raise",
     "title": "Straight-leg raise",
     "variant": "legs straight, stop before your low back lifts",
     "reps": [
      6,
      12
     ],
     "tempo": [
      3,
      0,
      1,
      0
     ]
    },
    {
     "r": 5,
     "ex": "hollow-hold",
     "title": "One-leg hollow hold",
     "variant": "one leg long, switch legs halfway",
     "hold_s": [
      20,
      40
     ]
    },
    {
     "r": 6,
     "ex": "hollow-hold",
     "title": "Full hollow hold",
     "variant": "both legs long, arms by your ears",
     "hold_s": [
      15,
      40
     ]
    }
   ]
  },
  "core_lat": {
   "name": "Core: obliques",
   "pattern": "core lateral / anti-side-bend",
   "first_used_week": 1,
   "rungs": [
    {
     "r": 1,
     "ex": "side-plank",
     "title": "Knee side plank",
     "variant": "knees bent and stacked on the floor",
     "hold_s": [
      15,
      30
     ],
     "per_side": true
    },
    {
     "r": 2,
     "ex": "side-plank",
     "title": "Side plank, split feet",
     "variant": "legs straight, top foot in front of bottom foot",
     "hold_s": [
      15,
      30
     ],
     "per_side": true
    },
    {
     "r": 3,
     "ex": "side-plank",
     "title": "Side plank, stacked feet",
     "variant": "legs straight, feet stacked",
     "hold_s": [
      20,
      40
     ],
     "per_side": true
    },
    {
     "r": 4,
     "ex": "side-plank",
     "title": "Side-plank hip dips",
     "variant": "feet split or stacked, lower hip 5-8 cm / 2-3 in, lift back up",
     "reps": [
      8,
      15
     ],
     "per_side": true,
     "tempo": [
      1,
      0,
      1,
      0
     ]
    }
   ]
  },
  "cond": {
   "name": "Engine: intervals",
   "pattern": "conditioning",
   "first_used_week": 5,
   "unit": "intervals completed",
   "max_rung_by_phase": {
    "P2": 2,
    "P3": 3,
    "P4": 4,
    "P5": 5,
    "P6": 5
   },
   "rungs": [
    {
     "r": 1,
     "title": "Engine 1",
     "work_s": 20,
     "easy_s": 40,
     "moves": [
      "step-jack",
      "shadow-box",
      "march",
      "shadow-box"
     ],
     "rpe": "5-6 of 10",
     "total_s": 240
    },
    {
     "r": 2,
     "title": "Engine 2",
     "work_s": 30,
     "easy_s": 30,
     "moves": [
      "step-jack",
      "shadow-box",
      "squat-thrust",
      "step-jack",
      "shadow-box"
     ],
     "rpe": "6-7 of 10",
     "total_s": 300
    },
    {
     "r": 3,
     "title": "Engine 3",
     "work_s": 30,
     "easy_s": 30,
     "moves": [
      "high-knees",
      "shadow-box",
      "squat-thrust",
      "step-jack",
      "mountain-climber",
      "shadow-box"
     ],
     "rpe": "7 of 10",
     "total_s": 360
    },
    {
     "r": 4,
     "title": "Engine 4",
     "work_s": 40,
     "easy_s": 20,
     "moves": [
      "high-knees",
      "squat-thrust",
      "shadow-box",
      "mountain-climber",
      "step-jack",
      "shadow-box"
     ],
     "rpe": "7-8 of 10",
     "total_s": 360
    },
    {
     "r": 5,
     "title": "Engine 5",
     "work_s": 40,
     "easy_s": 20,
     "moves": [
      "high-knees",
      "squat-thrust",
      "shadow-box",
      "mountain-climber",
      "high-knees",
      "squat-thrust"
     ],
     "rpe": "8 of 10",
     "total_s": 360
    }
   ]
  }
 },
 "sessions": {
  "P1": {
   "A": {
    "title": "Push and Squat",
    "warmup": "wu_push",
    "blocks": [
     {
      "type": "superset",
      "items": [
       "push_h",
       "squat"
      ],
      "rest_between_s": 30,
      "rest_after_s": 75
     },
     {
      "type": "superset",
      "items": [
       "pull_row",
       "glute_ham"
      ],
      "rest_between_s": 30,
      "rest_after_s": 75
     },
     {
      "type": "superset",
      "items": [
       "core_ext",
       "calves"
      ],
      "rest_between_s": 20,
      "rest_after_s": 60
     }
    ],
    "rounds": {
     "2": [
      2,
      2,
      2
     ],
     "3": [
      3,
      2,
      2
     ],
     "4": [
      2,
      2,
      1
     ]
    },
    "est_min": {
     "2": 25,
     "3": 27,
     "4": 22
    },
    "max_min": {
     "2": 26,
     "3": 30,
     "4": 23
    },
    "cooldown": "cd_front"
   },
   "B": {
    "title": "Pull and Hinge",
    "warmup": "wu_pull",
    "blocks": [
     {
      "type": "superset",
      "items": [
       "pull_load",
       "single_leg"
      ],
      "rest_between_s": 30,
      "rest_after_s": 75
     },
     {
      "type": "superset",
      "items": [
       "push_h",
       "hinge"
      ],
      "rest_between_s": 30,
      "rest_after_s": 75
     },
     {
      "type": "superset",
      "items": [
       "scap",
       "core_flex"
      ],
      "rest_between_s": 20,
      "rest_after_s": 60
     }
    ],
    "rounds": {
     "1": [
      2,
      2,
      2
     ],
     "2": [
      2,
      2,
      2
     ],
     "3": [
      3,
      2,
      2
     ],
     "4": [
      2,
      2,
      1
     ]
    },
    "est_min": {
     "1": 27,
     "2": 27,
     "3": 31,
     "4": 24
    },
    "max_min": {
     "1": 30,
     "2": 30,
     "3": 34,
     "4": 26
    },
    "cooldown": "cd_back"
   },
   "C": {
    "title": "Full Body",
    "warmup": "wu_push",
    "blocks": [
     {
      "type": "superset",
      "items": [
       "push_h",
       "squat"
      ],
      "rest_between_s": 30,
      "rest_after_s": 75
     },
     {
      "type": "superset",
      "items": [
       "pull_row",
       "glute_ham"
      ],
      "rest_between_s": 30,
      "rest_after_s": 75
     },
     {
      "type": "superset",
      "items": [
       "scap",
       "core_lat"
      ],
      "rest_between_s": 20,
      "rest_after_s": 60
     }
    ],
    "rounds": {
     "1": [
      2,
      2,
      2
     ],
     "2": [
      2,
      2,
      2
     ],
     "3": [
      3,
      2,
      2
     ]
    },
    "est_min": {
     "1": 25,
     "2": 25,
     "3": 28
    },
    "max_min": {
     "1": 27,
     "2": 27,
     "3": 30
    },
    "cooldown": "cd_front"
   }
  },
  "P2": {
   "A": {
    "title": "Push and Squat",
    "warmup": "wu_push",
    "blocks": [
     {
      "type": "superset",
      "items": [
       "push_h",
       "squat"
      ],
      "rest_between_s": 30,
      "rest_after_s": 60
     },
     {
      "type": "superset",
      "items": [
       "pull_load",
       "glute_ham"
      ],
      "rest_between_s": 25,
      "rest_after_s": 60
     },
     {
      "type": "superset",
      "items": [
       "core_ext",
       "calves"
      ],
      "rest_between_s": 20,
      "rest_after_s": 45
     }
    ],
    "rounds": {
     "5": [
      3,
      3,
      2
     ],
     "6": [
      3,
      3,
      2
     ],
     "7": [
      3,
      3,
      3
     ],
     "8": [
      2,
      2,
      1
     ]
    },
    "est_min": {
     "5": 32,
     "6": 32,
     "7": 35,
     "8": 23
    },
    "max_min": {
     "5": 35,
     "6": 35,
     "7": 38,
     "8": 25
    },
    "cooldown": "cd_front"
   },
   "B": {
    "title": "Pull and Single Leg",
    "warmup": "wu_pull",
    "blocks": [
     {
      "type": "superset",
      "items": [
       "pull_row",
       "single_leg"
      ],
      "rest_between_s": 30,
      "rest_after_s": 60
     },
     {
      "type": "superset",
      "items": [
       "push_v",
       "hinge"
      ],
      "rest_between_s": 25,
      "rest_after_s": 60
     },
     {
      "type": "superset",
      "items": [
       "scap",
       "core_flex"
      ],
      "rest_between_s": 20,
      "rest_after_s": 45
     }
    ],
    "rounds": {
     "5": [
      3,
      3,
      2
     ],
     "6": [
      3,
      3,
      2
     ],
     "7": [
      3,
      3,
      3
     ],
     "8": [
      2,
      2,
      1
     ]
    },
    "est_min": {
     "5": 33,
     "6": 33,
     "7": 36,
     "8": 24
    },
    "max_min": {
     "5": 37,
     "6": 37,
     "7": 40,
     "8": 26
    },
    "cooldown": "cd_back"
   },
   "C": {
    "title": "Full Body and First Finisher",
    "warmup": "wu_push",
    "blocks": [
     {
      "type": "superset",
      "items": [
       "push_h",
       "single_leg"
      ],
      "rest_between_s": 30,
      "rest_after_s": 60
     },
     {
      "type": "superset",
      "items": [
       "pull_load",
       "glute_ham"
      ],
      "rest_between_s": 25,
      "rest_after_s": 60
     },
     {
      "type": "superset",
      "items": [
       "scap",
       "core_lat"
      ],
      "rest_between_s": 20,
      "rest_after_s": 45
     }
    ],
    "rounds": {
     "5": [
      3,
      2,
      2
     ],
     "6": [
      3,
      2,
      2
     ],
     "7": [
      3,
      3,
      2
     ]
    },
    "est_min": {
     "5": 30,
     "6": 34,
     "7": 38
    },
    "max_min": {
     "5": 33,
     "6": 38,
     "7": 42
    },
    "finisher": {
     "slot": "cond",
     "sets": 1,
     "weeks": [
      6,
      7
     ]
    },
    "cooldown": "cd_front"
   },
   "D": {
    "title": "Arms, Abs and Engine",
    "optional": true,
    "warmup": "wu_engine",
    "blocks": [
     {
      "type": "superset",
      "items": [
       "biceps",
       "triceps"
      ],
      "rest_between_s": 20,
      "rest_after_s": 45
     },
     {
      "type": "superset",
      "items": [
       {
        "ex": "bicycle-crunch",
        "reps": 10,
        "per_side": true,
        "sec_per_rep": 2
       },
       "calves"
      ],
      "rest_between_s": 15,
      "rest_after_s": 45
     }
    ],
    "rounds": {
     "5": [
      3,
      2
     ],
     "6": [
      3,
      2
     ],
     "7": [
      3,
      3
     ]
    },
    "est_min": {
     "5": 32,
     "6": 32,
     "7": 35
    },
    "max_min": {
     "5": 33,
     "6": 33,
     "7": 36
    },
    "finisher": {
     "slot": "cond",
     "sets": 2,
     "rest_between_sets_s": 90,
     "weeks": [
      5,
      6,
      7
     ]
    },
    "cooldown": "cd_long"
   }
  },
  "P3": {
   "A": {
    "title": "Push and Squat",
    "warmup": "wu_push",
    "blocks": [
     {
      "type": "superset",
      "items": [
       "push_h",
       "squat"
      ],
      "rest_between_s": 30,
      "rest_after_s": 60
     },
     {
      "type": "superset",
      "items": [
       "pull_load",
       "glute_ham"
      ],
      "rest_between_s": 25,
      "rest_after_s": 60
     },
     {
      "type": "triset",
      "items": [
       "triceps",
       "core_ext",
       "calves"
      ],
      "rest_between_s": 15,
      "rest_after_s": 45
     }
    ],
    "rounds": {
     "9": [
      3,
      3,
      2
     ],
     "10": [
      3,
      3,
      2
     ],
     "11": [
      4,
      3,
      2
     ],
     "12": [
      2,
      2,
      1
     ]
    },
    "est_min": {
     "9": 34,
     "10": 34,
     "11": 37,
     "12": 24
    },
    "max_min": {
     "9": 38,
     "10": 38,
     "11": 41,
     "12": 26
    },
    "cooldown": "cd_front"
   },
   "B": {
    "title": "Pull and Shoulders",
    "warmup": "wu_pull",
    "blocks": [
     {
      "type": "superset",
      "items": [
       "pull_row",
       "single_leg"
      ],
      "rest_between_s": 30,
      "rest_after_s": 60
     },
     {
      "type": "superset",
      "items": [
       "push_v",
       "hinge"
      ],
      "rest_between_s": 25,
      "rest_after_s": 60
     },
     {
      "type": "triset",
      "items": [
       "biceps",
       "scap",
       "core_flex"
      ],
      "rest_between_s": 15,
      "rest_after_s": 45
     }
    ],
    "rounds": {
     "9": [
      3,
      3,
      2
     ],
     "10": [
      3,
      3,
      2
     ],
     "11": [
      4,
      3,
      2
     ],
     "12": [
      2,
      2,
      1
     ]
    },
    "est_min": {
     "9": 34,
     "10": 34,
     "11": 38,
     "12": 25
    },
    "max_min": {
     "9": 37,
     "10": 37,
     "11": 42,
     "12": 27
    },
    "cooldown": "cd_back"
   },
   "C": {
    "title": "Full Body and Finisher",
    "warmup": "wu_push",
    "blocks": [
     {
      "type": "superset",
      "items": [
       "push_h",
       "single_leg"
      ],
      "rest_between_s": 30,
      "rest_after_s": 60
     },
     {
      "type": "superset",
      "items": [
       "pull_load",
       "glute_ham"
      ],
      "rest_between_s": 25,
      "rest_after_s": 60
     },
     {
      "type": "superset",
      "items": [
       "scap",
       "core_lat"
      ],
      "rest_between_s": 20,
      "rest_after_s": 45
     }
    ],
    "rounds": {
     "9": [
      3,
      2,
      2
     ],
     "10": [
      3,
      3,
      2
     ],
     "11": [
      3,
      3,
      2
     ]
    },
    "est_min": {
     "9": 34,
     "10": 38,
     "11": 38
    },
    "max_min": {
     "9": 37,
     "10": 41,
     "11": 41
    },
    "finisher": {
     "slot": "cond",
     "sets": 1,
     "weeks": [
      9,
      10,
      11
     ]
    },
    "cooldown": "cd_front"
   },
   "D": {
    "title": "Arms, Abs and Engine",
    "optional": true,
    "warmup": "wu_engine",
    "blocks": [
     {
      "type": "superset",
      "items": [
       "biceps",
       "triceps"
      ],
      "rest_between_s": 20,
      "rest_after_s": 45
     },
     {
      "type": "superset",
      "items": [
       {
        "ex": "bicycle-crunch",
        "reps": 12,
        "per_side": true,
        "sec_per_rep": 2
       },
       "calves"
      ],
      "rest_between_s": 15,
      "rest_after_s": 45
     }
    ],
    "rounds": {
     "9": [
      3,
      2
     ],
     "10": [
      3,
      2
     ],
     "11": [
      3,
      3
     ]
    },
    "est_min": {
     "9": 35,
     "10": 35,
     "11": 38
    },
    "max_min": {
     "9": 37,
     "10": 37,
     "11": 40
    },
    "finisher": {
     "slot": "cond",
     "sets": 2,
     "rest_between_sets_s": 90,
     "weeks": [
      9,
      10,
      11
     ]
    },
    "cooldown": "cd_long"
   }
  },
  "P4": {
   "A": {
    "title": "Push and Squat, Heavy",
    "warmup": "wu_push",
    "blocks": [
     {
      "type": "superset",
      "items": [
       "push_h",
       "squat"
      ],
      "rest_between_s": 30,
      "rest_after_s": 60
     },
     {
      "type": "superset",
      "items": [
       "pull_load",
       "glute_ham"
      ],
      "rest_between_s": 25,
      "rest_after_s": 60
     },
     {
      "type": "triset",
      "items": [
       "triceps",
       "core_ext",
       "calves"
      ],
      "rest_between_s": 15,
      "rest_after_s": 45
     }
    ],
    "rounds": {
     "13": [
      4,
      3,
      2
     ],
     "14": [
      4,
      3,
      2
     ],
     "15": [
      4,
      3,
      2
     ],
     "16": [
      2,
      2,
      1
     ]
    },
    "est_min": {
     "13": 37,
     "14": 37,
     "15": 37,
     "16": 24
    },
    "max_min": {
     "13": 41,
     "14": 41,
     "15": 41,
     "16": 26
    },
    "cooldown": "cd_front"
   },
   "B": {
    "title": "Pull and Shoulders, Heavy",
    "warmup": "wu_pull",
    "blocks": [
     {
      "type": "superset",
      "items": [
       "pull_row",
       "single_leg"
      ],
      "rest_between_s": 30,
      "rest_after_s": 60
     },
     {
      "type": "superset",
      "items": [
       "push_v",
       "hinge"
      ],
      "rest_between_s": 25,
      "rest_after_s": 60
     },
     {
      "type": "triset",
      "items": [
       "biceps",
       "scap",
       "core_flex"
      ],
      "rest_between_s": 15,
      "rest_after_s": 45
     }
    ],
    "rounds": {
     "13": [
      4,
      3,
      2
     ],
     "14": [
      4,
      3,
      2
     ],
     "15": [
      4,
      3,
      2
     ],
     "16": [
      2,
      2,
      1
     ]
    },
    "est_min": {
     "13": 38,
     "14": 38,
     "15": 38,
     "16": 25
    },
    "max_min": {
     "13": 42,
     "14": 42,
     "15": 42,
     "16": 27
    },
    "cooldown": "cd_back"
   },
   "C": {
    "title": "Full Body and Finisher",
    "warmup": "wu_push",
    "blocks": [
     {
      "type": "superset",
      "items": [
       "push_h",
       "single_leg"
      ],
      "rest_between_s": 30,
      "rest_after_s": 60
     },
     {
      "type": "superset",
      "items": [
       "pull_load",
       "push_v"
      ],
      "rest_between_s": 25,
      "rest_after_s": 45
     },
     {
      "type": "superset",
      "items": [
       "scap",
       "core_lat"
      ],
      "rest_between_s": 20,
      "rest_after_s": 45
     }
    ],
    "rounds": {
     "13": [
      3,
      3,
      2
     ],
     "14": [
      3,
      3,
      2
     ],
     "15": [
      3,
      3,
      2
     ]
    },
    "est_min": {
     "13": 38,
     "14": 38,
     "15": 38
    },
    "max_min": {
     "13": 42,
     "14": 42,
     "15": 42
    },
    "finisher": {
     "slot": "cond",
     "sets": 1,
     "weeks": [
      13,
      14,
      15
     ]
    },
    "cooldown": "cd_front"
   },
   "D": {
    "title": "Arms, Abs and Engine",
    "optional": true,
    "warmup": "wu_engine",
    "blocks": [
     {
      "type": "superset",
      "items": [
       "biceps",
       "triceps"
      ],
      "rest_between_s": 20,
      "rest_after_s": 45
     },
     {
      "type": "superset",
      "items": [
       {
        "ex": "bicycle-crunch",
        "reps": 15,
        "per_side": true,
        "sec_per_rep": 2
       },
       "calves"
      ],
      "rest_between_s": 15,
      "rest_after_s": 45
     }
    ],
    "rounds": {
     "13": [
      3,
      2
     ],
     "14": [
      3,
      2
     ],
     "15": [
      3,
      2
     ]
    },
    "est_min": {
     "13": 38,
     "14": 38,
     "15": 38
    },
    "max_min": {
     "13": 39,
     "14": 39,
     "15": 39
    },
    "finisher": {
     "slot": "cond",
     "sets": 2,
     "rest_between_sets_s": 90,
     "weeks": [
      13,
      14,
      15
     ]
    },
    "cooldown": "cd_long"
   }
  },
  "P5": {
   "A": {
    "title": "Athletic Push",
    "warmup": "wu_push",
    "blocks": [
     {
      "type": "superset",
      "items": [
       "push_h",
       "pull_row"
      ],
      "rest_between_s": 30,
      "rest_after_s": 60
     },
     {
      "type": "circuit",
      "items": [
       "squat",
       "push_v",
       "glute_ham",
       "core_ext"
      ],
      "rest_between_s": 20,
      "rest_after_s": 60
     }
    ],
    "rounds": {
     "17": [
      4,
      3
     ],
     "18": [
      4,
      3
     ],
     "19": [
      4,
      3
     ],
     "20": [
      2,
      2
     ]
    },
    "est_min": {
     "17": 36,
     "18": 36,
     "19": 36,
     "20": 25
    },
    "max_min": {
     "17": 40,
     "18": 40,
     "19": 40,
     "20": 27
    },
    "cooldown": "cd_front"
   },
   "B": {
    "title": "Athletic Pull",
    "warmup": "wu_pull",
    "blocks": [
     {
      "type": "superset",
      "items": [
       "pull_load",
       "single_leg"
      ],
      "rest_between_s": 30,
      "rest_after_s": 60
     },
     {
      "type": "circuit",
      "items": [
       "triceps",
       "hinge",
       "biceps",
       "core_flex"
      ],
      "rest_between_s": 20,
      "rest_after_s": 60
     }
    ],
    "rounds": {
     "17": [
      4,
      3
     ],
     "18": [
      4,
      3
     ],
     "19": [
      4,
      3
     ],
     "20": [
      2,
      2
     ]
    },
    "est_min": {
     "17": 38,
     "18": 38,
     "19": 38,
     "20": 26
    },
    "max_min": {
     "17": 42,
     "18": 42,
     "19": 42,
     "20": 28
    },
    "cooldown": "cd_back"
   },
   "C": {
    "title": "Athletic Full Body",
    "warmup": "wu_push",
    "blocks": [
     {
      "type": "superset",
      "items": [
       "push_h",
       "squat"
      ],
      "rest_between_s": 30,
      "rest_after_s": 60
     },
     {
      "type": "circuit",
      "items": [
       "pull_load",
       "single_leg",
       "scap",
       "core_lat",
       "calves"
      ],
      "rest_between_s": 20,
      "rest_after_s": 60
     }
    ],
    "rounds": {
     "17": [
      3,
      2
     ],
     "18": [
      3,
      2
     ],
     "19": [
      3,
      2
     ]
    },
    "est_min": {
     "17": 37,
     "18": 37,
     "19": 37
    },
    "max_min": {
     "17": 41,
     "18": 41,
     "19": 41
    },
    "finisher": {
     "slot": "cond",
     "sets": 1,
     "weeks": [
      17,
      18,
      19
     ]
    },
    "cooldown": "cd_front"
   },
   "D": {
    "title": "Arms, Abs and Engine",
    "optional": true,
    "warmup": "wu_engine",
    "blocks": [
     {
      "type": "superset",
      "items": [
       "biceps",
       "triceps"
      ],
      "rest_between_s": 20,
      "rest_after_s": 45
     },
     {
      "type": "superset",
      "items": [
       {
        "ex": "bicycle-crunch",
        "reps": 15,
        "per_side": true,
        "sec_per_rep": 2
       },
       "calves"
      ],
      "rest_between_s": 15,
      "rest_after_s": 45
     }
    ],
    "rounds": {
     "17": [
      3,
      2
     ],
     "18": [
      3,
      2
     ],
     "19": [
      3,
      2
     ]
    },
    "est_min": {
     "17": 38,
     "18": 38,
     "19": 38
    },
    "max_min": {
     "17": 40,
     "18": 40,
     "19": 40
    },
    "finisher": {
     "slot": "cond",
     "sets": 2,
     "rest_between_sets_s": 90,
     "weeks": [
      17,
      18,
      19
     ]
    },
    "cooldown": "cd_long"
   }
  },
  "P6": {
   "A": {
    "title": "Push and Squat, Heavy",
    "warmup": "wu_push",
    "blocks": [
     {
      "type": "superset",
      "items": [
       "push_h",
       "squat"
      ],
      "rest_between_s": 30,
      "rest_after_s": 60
     },
     {
      "type": "superset",
      "items": [
       "pull_load",
       "glute_ham"
      ],
      "rest_between_s": 25,
      "rest_after_s": 60
     },
     {
      "type": "triset",
      "items": [
       "triceps",
       "core_ext",
       "calves"
      ],
      "rest_between_s": 15,
      "rest_after_s": 45
     }
    ],
    "rounds": {
     "21": [
      4,
      3,
      2
     ],
     "22": [
      4,
      3,
      2
     ],
     "23": [
      4,
      3,
      2
     ],
     "24": [
      2,
      2,
      1
     ],
     "25": [
      3,
      3,
      2
     ],
     "26": [
      2,
      2,
      1
     ]
    },
    "est_min": {
     "21": 38,
     "22": 38,
     "23": 38,
     "24": 25,
     "25": 35,
     "26": 25
    },
    "max_min": {
     "21": 42,
     "22": 42,
     "23": 42,
     "24": 27,
     "25": 39,
     "26": 27
    },
    "cooldown": "cd_front"
   },
   "B": {
    "title": "Pull and Shoulders, Heavy",
    "warmup": "wu_pull",
    "blocks": [
     {
      "type": "superset",
      "items": [
       "pull_row",
       "single_leg"
      ],
      "rest_between_s": 30,
      "rest_after_s": 60
     },
     {
      "type": "superset",
      "items": [
       "push_v",
       "hinge"
      ],
      "rest_between_s": 25,
      "rest_after_s": 60
     },
     {
      "type": "triset",
      "items": [
       "biceps",
       "scap",
       "core_flex"
      ],
      "rest_between_s": 15,
      "rest_after_s": 45
     }
    ],
    "rounds": {
     "21": [
      4,
      3,
      2
     ],
     "22": [
      4,
      3,
      2
     ],
     "23": [
      4,
      3,
      2
     ],
     "24": [
      2,
      2,
      1
     ],
     "25": [
      3,
      3,
      2
     ],
     "26": [
      2,
      2,
      1
     ]
    },
    "est_min": {
     "21": 39,
     "22": 39,
     "23": 39,
     "24": 25,
     "25": 35,
     "26": 25
    },
    "max_min": {
     "21": 43,
     "22": 43,
     "23": 43,
     "24": 27,
     "25": 39,
     "26": 27
    },
    "cooldown": "cd_back"
   },
   "C": {
    "title": "Athletic Full Body",
    "warmup": "wu_push",
    "blocks": [
     {
      "type": "superset",
      "items": [
       "push_h",
       "squat"
      ],
      "rest_between_s": 30,
      "rest_after_s": 60
     },
     {
      "type": "circuit",
      "items": [
       "pull_load",
       "single_leg",
       "scap",
       "core_lat",
       "calves"
      ],
      "rest_between_s": 20,
      "rest_after_s": 60
     }
    ],
    "rounds": {
     "21": [
      3,
      2
     ],
     "22": [
      3,
      2
     ],
     "23": [
      3,
      2
     ],
     "25": [
      3,
      2
     ]
    },
    "est_min": {
     "21": 38,
     "22": 38,
     "23": 38,
     "25": 38
    },
    "max_min": {
     "21": 42,
     "22": 42,
     "23": 42,
     "25": 42
    },
    "finisher": {
     "slot": "cond",
     "sets": 1,
     "weeks": [
      21,
      22,
      23,
      25
     ]
    },
    "cooldown": "cd_front"
   },
   "D": {
    "title": "Arms, Abs and Engine",
    "optional": true,
    "warmup": "wu_engine",
    "blocks": [
     {
      "type": "superset",
      "items": [
       "biceps",
       "triceps"
      ],
      "rest_between_s": 20,
      "rest_after_s": 45
     },
     {
      "type": "superset",
      "items": [
       {
        "ex": "bicycle-crunch",
        "reps": 15,
        "per_side": true,
        "sec_per_rep": 2
       },
       "calves"
      ],
      "rest_between_s": 15,
      "rest_after_s": 45
     }
    ],
    "rounds": {
     "21": [
      3,
      2
     ],
     "22": [
      3,
      2
     ],
     "23": [
      3,
      2
     ]
    },
    "est_min": {
     "21": 38,
     "22": 38,
     "23": 38
    },
    "max_min": {
     "21": 40,
     "22": 40,
     "23": 40
    },
    "finisher": {
     "slot": "cond",
     "sets": 2,
     "rest_between_sets_s": 90,
     "weeks": [
      21,
      22,
      23
     ]
    },
    "cooldown": "cd_long"
   }
  }
 },
 "test": {
  "id": "TEST",
  "used_in": "week 1 (day 1) and weeks 4, 8, 12, 16, 20, 24",
  "warmup": "wu_push",
  "cooldown": "cd_back",
  "rehearsal": [
   {
    "ex": "chair-squat",
    "reps": 5
   },
   {
    "ex": "incline-pushup",
    "reps": 5,
    "note": "hands on the kitchen counter"
   }
  ],
  "before": "Same time of day if you can, at least 1 day after hard training, not after a big meal. Barefoot or the same shoes each time.",
  "how_hard": "Day 1: stop with 1-2 clean reps left. Later tests: you may go to the last clean rep, never past it.",
  "stop_all_tests_if": "chest pain or pressure, dizziness, feeling faint, unusual breathlessness, sharp or joint pain",
  "tests": [
   {
    "id": "toe_touch",
    "ex": "forward-fold",
    "how": "Feet together, knees straight. Fold slowly and slide your hands down your legs. Hold the lowest point 2 s, no bouncing. Best of 2.",
    "stop_if": "your back hurts, or you feel tingling or pain down a leg",
    "log": {
     "category": {
      "0": "above mid-shin",
      "1": "between mid-shin and ankles",
      "2": "top of the foot or toes",
      "3": "fingertips on the floor",
      "4": "knuckles or palms on the floor"
     },
     "optional_cm": "fingertip-to-floor distance"
    },
    "budget_s": 45,
    "rest_s": 0
   },
   {
    "id": "wall_angel",
    "ex": "wall-angel",
    "how": "Back, head and hips on a wall, heels 10 cm / 4 in away. Elbows and wrists on the wall at shoulder height. Slide up and down 3 times.",
    "stop_if": "the front of a shoulder pinches",
    "log": {
     "category": {
      "0": "wrists or elbows cannot touch the wall at the start",
      "1": "start is fine, but they leave the wall before your hands pass your head",
      "2": "hands go overhead on the wall, but the low back arches",
      "3": "full slide with wrists, elbows and low back on the wall"
     }
    },
    "budget_s": 45,
    "rest_s": 0
   },
   {
    "id": "deep_squat",
    "ex": "deep-squat-hold",
    "how": "Feet shoulder-width, toes slightly out. Sink as low as you can with heels down, arms forward, not holding on but within reach of something solid. Hold up to 60 s.",
    "log": {
     "seconds": [
      0,
      60
     ],
     "also": "heels stayed down: yes/no (no = score 0)"
    },
    "stop_if": "heels lift, you fall back, or a knee or hip pinches",
    "budget_s": 75,
    "rest_s": 0
   },
   {
    "id": "pushups",
    "ex": "pushup",
    "how": "Full floor push-ups, body in one line, chest to fist height, arms straight at the top. About 3 s per rep, no long pauses. If you cannot do 1, log 0.",
    "cap": 40,
    "stop_if": "hips sag, range gets shorter, or you pause longer than 2 s",
    "budget_s": 45,
    "rest_s": 90
   },
   {
    "id": "chair_squats",
    "ex": "chair-squat",
    "how": "Chair back against a wall, seat about knee height, arms crossed on your chest. Touch the seat lightly, stand fully. About 3 s per rep.",
    "cap": 40,
    "stop_if": "you have to drop onto the seat, knees cave in, or you pause longer than 2 s",
    "budget_s": 60,
    "rest_s": 60
   },
   {
    "id": "door_rows",
    "ex": "doorframe-row",
    "how": "Only after the door-frame safety check. Two hands, feet level with the frame. Arms straight, then chest to the frame. About 4 s per rep.",
    "cap": 25,
    "stop_if": "grip slips, hips bend, or the chest no longer reaches the frame",
    "budget_s": 60,
    "rest_s": 60
   },
   {
    "id": "plank_s",
    "ex": "plank",
    "how": "Forearm plank, elbows under shoulders, body in one line, keep breathing.",
    "cap": {
     "day_1": 90,
     "later": 120
    },
    "stop_if": "hips sag or rise and you cannot fix it within 2 s, or the low back hurts",
    "budget_s": 55,
    "rest_s": 45
   },
   {
    "id": "sl_bridge",
    "ex": "single-leg-glute-bridge",
    "how": "One foot on the floor, other knee over the hip. Lift to a straight line. About 3 s per rep. Test both sides, log both.",
    "cap": 20,
    "stop_if": "hips drop or tilt, or a hamstring cramps",
    "budget_s": 80,
    "rest_s": 0
   }
  ]
 },
 "mapping": {
  "push_h": {
   "from": "pushups",
   "steps": [
    [
     0,
     1
    ],
    [
     1,
     4
    ],
    [
     6,
     5
    ],
    [
     11,
     6
    ],
    [
     18,
     7
    ],
    [
     25,
     8
    ]
   ]
  },
  "push_v": {
   "from": "pushups",
   "steps": [
    [
     0,
     1
    ],
    [
     15,
     2
    ],
    [
     25,
     3
    ]
   ]
  },
  "triceps": {
   "from": "pushups",
   "steps": [
    [
     0,
     1
    ],
    [
     2,
     3
    ],
    [
     5,
     4
    ],
    [
     12,
     5
    ],
    [
     20,
     6
    ]
   ]
  },
  "squat": {
   "from": "chair_squats",
   "steps": [
    [
     0,
     1
    ],
    [
     15,
     2
    ],
    [
     30,
     3
    ]
   ]
  },
  "single_leg": {
   "from": "chair_squats",
   "steps": [
    [
     0,
     1
    ],
    [
     20,
     2
    ],
    [
     35,
     3
    ]
   ]
  },
  "calves": {
   "from": "chair_squats",
   "steps": [
    [
     0,
     1
    ],
    [
     30,
     2
    ]
   ]
  },
  "pull_row": {
   "from": "door_rows",
   "steps": [
    [
     0,
     1
    ],
    [
     14,
     2
    ],
    [
     22,
     3
    ]
   ]
  },
  "pull_load": {
   "from": "door_rows",
   "steps": [
    [
     0,
     1
    ],
    [
     14,
     2
    ]
   ]
  },
  "core_ext": {
   "from": "plank_s",
   "steps": [
    [
     0,
     1
    ],
    [
     30,
     2
    ],
    [
     60,
     3
    ],
    [
     90,
     4
    ]
   ]
  },
  "core_flex": {
   "from": "plank_s",
   "steps": [
    [
     0,
     1
    ],
    [
     60,
     2
    ]
   ]
  },
  "core_lat": {
   "from": "plank_s",
   "steps": [
    [
     0,
     1
    ],
    [
     45,
     2
    ],
    [
     90,
     3
    ]
   ]
  },
  "glute_ham": {
   "from": "sl_bridge",
   "use": "weaker side",
   "steps": [
    [
     0,
     1
    ],
    [
     12,
     2
    ],
    [
     20,
     3
    ]
   ]
  },
  "hinge": {
   "from": "sl_bridge",
   "use": "weaker side",
   "steps": [
    [
     0,
     1
    ],
    [
     15,
     2
    ]
   ]
  },
  "scap": {
   "fixed": 1
  },
  "biceps": {
   "fixed": 1
  },
  "cond": {
   "fixed": 1
  }
 },
 "routines": {
  "wu_push": {
   "name": "Warm-up A: push and squat",
   "kind": "warmup",
   "gap_s": 5,
   "steps": [
    {
     "ex": "march",
     "s": 40,
     "note": "Easy, swing your arms"
    },
    {
     "ex": "arm-circles",
     "s": 30,
     "note": "15 s forward, 15 s backward"
    },
    {
     "ex": "cat-cow",
     "s": 40,
     "reps": 6
    },
    {
     "ex": "squat-to-stand",
     "s": 40,
     "reps": 6
    },
    {
     "ex": "scap-pushup",
     "s": 30,
     "reps": 10,
     "note": "Hands on the counter, or on the floor with knees down"
    },
    {
     "ex": "glute-bridge",
     "s": 30,
     "reps": 10
    },
    {
     "ex": "rehearsal",
     "s": 35,
     "note": "5 slow reps of each of today's first two exercises, one level easier. One-sided moves: 3 per side. Backpack moves: today's bag"
    }
   ]
  },
  "wu_pull": {
   "name": "Warm-up B: pull and hinge",
   "kind": "warmup",
   "gap_s": 5,
   "steps": [
    {
     "ex": "step-jack",
     "s": 40
    },
    {
     "ex": "torso-twist",
     "s": 30,
     "reps": 12
    },
    {
     "ex": "worlds-greatest-stretch",
     "s": 30,
     "per_side": true,
     "reps": 4
    },
    {
     "ex": "wall-angel",
     "s": 40,
     "reps": 8
    },
    {
     "ex": "good-morning",
     "s": 30,
     "reps": 8,
     "note": "No weight"
    },
    {
     "ex": "bird-dog",
     "s": 20,
     "per_side": true,
     "reps": 5
    },
    {
     "ex": "rehearsal",
     "s": 45,
     "note": "5 slow reps of each of today's first two exercises, one level easier. One-sided moves: 3 per side. Backpack moves: today's bag"
    }
   ]
  },
  "wu_engine": {
   "name": "Warm-up C: engine",
   "kind": "warmup",
   "gap_s": 5,
   "steps": [
    {
     "ex": "march",
     "s": 30
    },
    {
     "ex": "shadow-box",
     "s": 40,
     "note": "Loose and light, half speed"
    },
    {
     "ex": "squat-to-stand",
     "s": 40,
     "reps": 6
    },
    {
     "ex": "worlds-greatest-stretch",
     "s": 30,
     "per_side": true,
     "reps": 4
    },
    {
     "ex": "scap-pushup",
     "s": 30,
     "reps": 10
    },
    {
     "ex": "step-jack",
     "s": 30
    }
   ]
  },
  "cd_front": {
   "name": "Cool-down A: hips and chest",
   "kind": "cooldown",
   "gap_s": 5,
   "steps": [
    {
     "ex": "chest-doorway-stretch",
     "s": 45
    },
    {
     "ex": "hip-flexor-stretch",
     "s": 40,
     "per_side": true
    },
    {
     "ex": "cobra",
     "s": 30
    },
    {
     "ex": "childs-pose",
     "s": 40
    },
    {
     "ex": "box-breathing",
     "s": 32,
     "note": "2 rounds of in 4, hold 4, out 4, hold 4"
    }
   ]
  },
  "cd_back": {
   "name": "Cool-down B: hamstrings, glutes, calves",
   "kind": "cooldown",
   "gap_s": 5,
   "steps": [
    {
     "ex": "calf-stretch",
     "s": 20,
     "per_side": true
    },
    {
     "ex": "supine-hamstring-stretch",
     "s": 40,
     "per_side": true
    },
    {
     "ex": "figure-4-stretch",
     "s": 30,
     "per_side": true
    },
    {
     "ex": "box-breathing",
     "s": 32,
     "note": "2 rounds"
    }
   ]
  },
  "cd_long": {
   "name": "Cool-down C: longer (session D)",
   "kind": "cooldown",
   "gap_s": 5,
   "steps": [
    {
     "ex": "calf-stretch",
     "s": 30,
     "per_side": true
    },
    {
     "ex": "hip-flexor-stretch",
     "s": 45,
     "per_side": true
    },
    {
     "ex": "supine-hamstring-stretch",
     "s": 45,
     "per_side": true
    },
    {
     "ex": "figure-4-stretch",
     "s": 30,
     "per_side": true
    },
    {
     "ex": "childs-pose",
     "s": 40
    },
    {
     "ex": "box-breathing",
     "s": 32,
     "note": "2 rounds"
    }
   ]
  },
  "desk_neck": {
   "name": "Desk reset 1: neck and upper back",
   "kind": "desk",
   "gap_s": 5,
   "steps": [
    {
     "ex": "chin-tuck",
     "s": 40,
     "reps": 8,
     "note": "Hold each 3 s"
    },
    {
     "ex": "neck-side-stretch",
     "s": 20,
     "per_side": true
    },
    {
     "ex": "thoracic-extension-chair",
     "s": 40,
     "reps": 8
    },
    {
     "ex": "wall-angel",
     "s": 40,
     "reps": 8
    }
   ]
  },
  "desk_hips": {
   "name": "Desk reset 2: hips and legs",
   "kind": "desk",
   "gap_s": 5,
   "steps": [
    {
     "ex": "calf-raise",
     "s": 30,
     "reps": 15
    },
    {
     "ex": "chair-squat",
     "s": 35,
     "reps": 10
    },
    {
     "ex": "hip-flexor-stretch",
     "s": 25,
     "per_side": true,
     "note": "Standing version: long split stance, no knee on the floor"
    },
    {
     "ex": "good-morning",
     "s": 30,
     "reps": 8
    }
   ]
  },
  "desk_energy": {
   "name": "Desk reset 3: wake-up",
   "kind": "desk",
   "gap_s": 5,
   "steps": [
    {
     "ex": "march",
     "s": 40
    },
    {
     "ex": "incline-pushup",
     "s": 30,
     "reps": 10,
     "note": "Hands on a fixed, heavy desk edge or a wall"
    },
    {
     "ex": "torso-twist",
     "s": 30,
     "reps": 12
    },
    {
     "ex": "arm-circles",
     "s": 20
    },
    {
     "ex": "box-breathing",
     "s": 32,
     "note": "2 rounds"
    }
   ]
  },
  "morning_flow": {
   "name": "Morning mobility flow",
   "kind": "mobility",
   "gap_s": 5,
   "steps": [
    {
     "ex": "cat-cow",
     "s": 40,
     "reps": 6
    },
    {
     "ex": "bird-dog",
     "s": 20,
     "per_side": true,
     "reps": 5
    },
    {
     "ex": "childs-pose",
     "s": 20
    },
    {
     "ex": "down-dog",
     "s": 40,
     "note": "Pedal your heels, one at a time"
    },
    {
     "ex": "cobra",
     "s": 20
    },
    {
     "ex": "worlds-greatest-stretch",
     "s": 30,
     "per_side": true,
     "reps": 4
    },
    {
     "ex": "squat-to-stand",
     "s": 40,
     "reps": 6
    },
    {
     "ex": "wall-angel",
     "s": 40,
     "reps": 8
    },
    {
     "ex": "chin-tuck",
     "s": 30,
     "reps": 6
    }
   ]
  },
  "evening_winddown": {
   "name": "Evening wind-down stretch",
   "kind": "mobility",
   "gap_s": 5,
   "steps": [
    {
     "ex": "calf-stretch",
     "s": 60,
     "per_side": true
    },
    {
     "ex": "chest-doorway-stretch",
     "s": 45
    },
    {
     "ex": "hip-flexor-stretch",
     "s": 60,
     "per_side": true
    },
    {
     "ex": "supine-hamstring-stretch",
     "s": 60,
     "per_side": true
    },
    {
     "ex": "figure-4-stretch",
     "s": 30,
     "per_side": true
    },
    {
     "ex": "childs-pose",
     "s": 30
    },
    {
     "ex": "box-breathing",
     "s": 32,
     "note": "2 rounds, lights low"
    }
   ],
   "optional_add_on": "kegel_set"
  },
  "flex_long": {
   "name": "Long flexibility session",
   "kind": "mobility",
   "gap_s": 5,
   "counts_as": "optional session (does not count toward the weekly minimum)",
   "steps": [
    {
     "ex": "march",
     "s": 60,
     "note": "Or do this session right after a walk"
    },
    {
     "ex": "cat-cow",
     "s": 40,
     "reps": 6
    },
    {
     "ex": "worlds-greatest-stretch",
     "s": 40,
     "per_side": true,
     "reps": 5
    },
    {
     "ex": "supine-hamstring-stretch",
     "s": 60,
     "per_side": true,
     "sets": 2
    },
    {
     "ex": "hip-flexor-stretch",
     "s": 60,
     "per_side": true,
     "sets": 2
    },
    {
     "ex": "calf-stretch",
     "s": 45,
     "per_side": true,
     "sets": 2
    },
    {
     "ex": "chest-doorway-stretch",
     "s": 60,
     "sets": 2
    },
    {
     "ex": "figure-4-stretch",
     "s": 60,
     "per_side": true
    },
    {
     "ex": "thoracic-extension-chair",
     "s": 50,
     "reps": 10
    },
    {
     "ex": "deep-squat-hold",
     "s": 45,
     "sets": 2,
     "note": "Hold a door frame or heel support if you need it"
    },
    {
     "ex": "childs-pose",
     "s": 60
    },
    {
     "ex": "box-breathing",
     "s": 48,
     "note": "3 rounds"
    }
   ]
  },
  "active_recovery": {
   "name": "Active recovery day",
   "kind": "recovery",
   "gap_s": 5,
   "steps": [
    {
     "ex": "brisk-walk",
     "s": 1500,
     "note": "25 min easy pace, you can talk in full sentences. Split into 2 walks if you like"
    },
    {
     "ex": "cat-cow",
     "s": 40,
     "reps": 6
    },
    {
     "ex": "worlds-greatest-stretch",
     "s": 30,
     "per_side": true,
     "reps": 4
    },
    {
     "ex": "deep-squat-hold",
     "s": 30
    },
    {
     "ex": "hip-flexor-stretch",
     "s": 30,
     "per_side": true
    },
    {
     "ex": "childs-pose",
     "s": 40
    }
   ]
  },
  "kegel_set": {
   "name": "Pelvic floor set",
   "kind": "addon",
   "by_phase": {
    "P1": {
     "slow": 5,
     "hold_s": 5,
     "relax_s": 5,
     "quick": 5
    },
    "P2": {
     "slow": 8,
     "hold_s": 6,
     "relax_s": 6,
     "quick": 8
    },
    "P3_onward": {
     "slow": 10,
     "hold_s": 8,
     "relax_s": 8,
     "quick": 10
    }
   },
   "dose": "1 set per day, at least 5 days a week for the first 12 weeks, then 3 days a week"
  }
 },
 "quick10": {
  "rules": {
   "rotation": [
    "q10_full",
    "q10_core_back",
    "q10_upper",
    "q10_engine",
    "q10_legs"
   ],
   "pick": "next in rotation that is not the same body area as the last completed session within 24 h",
   "effort": "easy to solid; stop each station with 3+ reps left",
   "ladder_effect": "none",
   "credit": "1 credit, but at most 1 Quick 10 or D session counts toward the weekly minimum"
  },
  "q10_full": {
   "name": "Full Body 10",
   "gap_s": 5,
   "warmup": [
    {
     "ex": "march",
     "s": 30
    },
    {
     "ex": "arm-circles",
     "s": 20
    },
    {
     "ex": "squat-to-stand",
     "s": 20,
     "reps": 3
    }
   ],
   "rounds": 3,
   "work_s": 30,
   "change_s": 10,
   "stations": [
    {
     "slot": "push_h",
     "rung_offset": -1
    },
    {
     "ex": "squat"
    },
    {
     "ex": "superman-pull"
    },
    {
     "ex": "plank"
    }
   ],
   "cooldown": [
    {
     "ex": "childs-pose",
     "s": 40
    }
   ]
  },
  "q10_core_back": {
   "name": "Quiet Core and Back 10",
   "gap_s": 5,
   "warmup": [
    {
     "ex": "cat-cow",
     "s": 40,
     "reps": 6
    },
    {
     "ex": "bird-dog",
     "s": 15,
     "per_side": true,
     "reps": 4
    }
   ],
   "rounds": 3,
   "work_s": 30,
   "change_s": 10,
   "stations": [
    {
     "ex": "dead-bug"
    },
    {
     "ex": "superman-pull"
    },
    {
     "ex": "side-plank",
     "note": "15 s each side, knees down is fine"
    },
    {
     "ex": "glute-bridge"
    }
   ],
   "cooldown": [
    {
     "ex": "childs-pose",
     "s": 40
    }
   ]
  },
  "q10_upper": {
   "name": "Push-Pull 10",
   "gap_s": 5,
   "warmup": [
    {
     "ex": "march",
     "s": 30
    },
    {
     "ex": "arm-circles",
     "s": 20
    },
    {
     "ex": "scap-pushup",
     "s": 20,
     "reps": 7
    }
   ],
   "rounds": 3,
   "work_s": 30,
   "change_s": 10,
   "stations": [
    {
     "slot": "push_h",
     "rung_offset": -1
    },
    {
     "ex": "doorframe-row",
     "note": "two hands"
    },
    {
     "ex": "shadow-box"
    },
    {
     "ex": "prone-y-raise"
    }
   ],
   "cooldown": [
    {
     "ex": "chest-doorway-stretch",
     "s": 40
    }
   ]
  },
  "q10_engine": {
   "name": "Low-Impact Sweat 10",
   "gap_s": 5,
   "warmup": [
    {
     "ex": "march",
     "s": 40
    },
    {
     "ex": "torso-twist",
     "s": 30,
     "reps": 12
    }
   ],
   "rounds": 3,
   "work_s": 30,
   "change_s": 10,
   "stations": [
    {
     "ex": "step-jack"
    },
    {
     "ex": "shadow-box"
    },
    {
     "ex": "squat-thrust",
     "note": "step back and in, no jump"
    },
    {
     "ex": "march",
     "note": "easy, get your breath back"
    }
   ],
   "cooldown": [
    {
     "ex": "box-breathing",
     "s": 32
    }
   ]
  },
  "q10_legs": {
   "name": "Legs and Glutes 10",
   "gap_s": 5,
   "warmup": [
    {
     "ex": "march",
     "s": 30
    },
    {
     "ex": "squat-to-stand",
     "s": 40,
     "reps": 6
    }
   ],
   "rounds": 3,
   "work_s": 30,
   "change_s": 10,
   "stations": [
    {
     "ex": "chair-squat"
    },
    {
     "ex": "glute-bridge"
    },
    {
     "ex": "split-squat",
     "note": "15 s each side, hold a wall"
    },
    {
     "ex": "calf-raise"
    }
   ],
   "cooldown": [
    {
     "ex": "calf-stretch",
     "s": 20,
     "per_side": true
    }
   ]
  },
  "q10_reset": {
   "name": "Reset 10 (mobility)",
   "note": "For bad-sleep, very sore or stressed days. Keeps the daily streak. Gives NO credit toward the weekly minimum.",
   "gap_s": 5,
   "warmup": [
    {
     "ex": "march",
     "s": 40
    },
    {
     "ex": "cat-cow",
     "s": 40,
     "reps": 6
    }
   ],
   "steps": [
    {
     "ex": "worlds-greatest-stretch",
     "s": 30,
     "per_side": true,
     "reps": 4
    },
    {
     "ex": "childs-pose",
     "s": 40
    },
    {
     "ex": "chest-doorway-stretch",
     "s": 40
    },
    {
     "ex": "hip-flexor-stretch",
     "s": 40,
     "per_side": true
    },
    {
     "ex": "supine-hamstring-stretch",
     "s": 40,
     "per_side": true
    },
    {
     "ex": "figure-4-stretch",
     "s": 30,
     "per_side": true
    },
    {
     "ex": "box-breathing",
     "s": 96,
     "note": "6 rounds"
    }
   ]
  }
 },
 "primer": {
  "name": "Event-day primer (optional, morning of the event)",
  "kind": "strength, light",
  "warmup": "wu_push",
  "rounds": 3,
  "rest_between_s": 20,
  "rest_after_s": 45,
  "items": [
   {
    "slot": "push_h",
    "rung_offset": -4,
    "reps": 8
   },
   {
    "ex": "backpack-row",
    "load": {
     "kg": 9,
     "lb": 20
    },
    "reps": 10,
    "per_side": true,
    "sec_per_rep": 3
   },
   {
    "ex": "backpack-curl",
    "load": {
     "kg": 9,
     "lb": 20
    },
    "reps": 12,
    "sec_per_rep": 3
   }
  ],
  "note": "Every set easy, 5+ reps left. This is to feel good, not to train. Skip it if you slept badly."
 },
 "backpack_loads": [
  {
   "kg": 7,
   "lb": 15,
   "with": "3 reams, or 14 small water bottles"
  },
  {
   "kg": 9,
   "lb": 20,
   "with": "4 reams"
  },
  {
   "kg": 11.5,
   "lb": 25,
   "with": "5 reams"
  },
  {
   "kg": 13.5,
   "lb": 30,
   "with": "6 reams, or a mix of heavy books and bottles"
  },
  {
   "kg": 16,
   "lb": 35,
   "with": "7 reams, or heavy hardbacks plus bottles. Weigh it."
  }
 ],
 "bag_plan": {
  "before_session": "Show today's weights block by block before the warm-up, so you can pack first.",
  "between_blocks": "Change the weight in the 30 s set-up. 1 ream of paper = 2.3 kg / 5 lb.",
  "two_weights_in_one_block": "With a second bag: one weight per bag. Without: rows and curls keep the bag, then the heaviest move. The other move is done without weight on its highest bodyweight level, to the top of its range. Its ladder does not move that day.",
  "which_bag": "Push-ups, calf raises and good mornings need the backpack. Rows, curls and single-leg RDL work with any strong bag. For squats and split squats, hug the second bag to your chest."
 },
 "scores": {
  "toe_touch": {
   "scale": "0-4, see test_session"
  },
  "wall_angel": {
   "scale": "0-3, see test_session"
  },
  "deep_squat": {
   "score_from_seconds": [
    [
     0,
     0
    ],
    [
     1,
     1
    ],
    [
     15,
     2
    ],
    [
     45,
     3
    ]
   ],
   "note": "heels lifted = 0"
  }
 },
 "checks": {
  "door_frame": [
   "Use a solid wooden jamb fixed to the wall. Not thin trim, not a loose or cracked frame, not the door itself, no doorknobs.",
   "Prop the door fully open so it cannot swing, or use a frame without a door.",
   "Grip the edge with your whole hands at lower-chest height. If you can only hold it with your fingertips, do not use it.",
   "Barefoot or rubber soles, dry floor. Never socks.",
   "2 m / 6 ft clear behind you. No glass, corners or children.",
   "Test: lean back slowly to half your range and hold 5 s. Any creak, movement or slipping hands: stop, use the backpack row."
  ],
  "table": [
   "Heavy solid wood or metal, 4 legs at the corners, on a non-slip floor. No glass, no center pedestal, no folding or drop-leaf, no wheels.",
   "Clear the top. Your chest must fit under the edge with straight arms.",
   "Press test: put your full weight on both hands on the exact edge you will pull, 10 s. Nothing may tip, slide, bend or creak.",
   "Pull test: set up for the row with feet flat, pull with about half your weight for 5 s. Nothing may move.",
   "Repeat the press test at the start of every table-row session. If one check fails: table_ok = false, stay on door rows."
  ],
  "chair": [
   "4 legs, no wheels, not folding. Back of the chair against a wall, on a floor that grips.",
   "Push the seat hard in the direction you will load it. It must not slide or tip.",
   "For hands or feet on a sofa: firm front edge, take off loose cushions.",
   "Sofa arm, bed edge or low dresser: push it hard first. It must not slide, tip, or sink more than 3 cm / 1 in.",
   "Over about 110 kg / 240 lb: check the weight limit of your chair, step and table."
  ],
  "step": [
   "Bottom stair or a solid step that cannot slide. Hold the rail for calf raises."
  ],
  "counter_or_desk": [
   "Fixed counter or a desk that does not move when you push it hard. Wipe it dry."
  ],
  "chair_dips": "NOT in this program. They force the shoulder far behind the body. Close-grip push-ups train the triceps instead. Do not add them.",
  "backpack": [
   "Zips closed, weight high and close to your back, padded with a towel. No loose bottles.",
   "Check the seams and the top handle. For rows and curls hold the handle AND both straps.",
   "Never above 16 kg / 35 lb.",
   "On your back for push-ups: straps pulled tight, weight between the shoulder blades. It must not slide toward your neck.",
   "Weigh it: stand on a bathroom scale with and without it.",
   "Lift it from the floor with bent knees, put it down slowly."
  ],
  "floor": [
   "Mat, rug or folded towel under knees, elbows and forehead. Water nearby. Phone within reach when you train alone."
  ]
 },
 "setup_wizard": {
  "has_step": "Do you have a bottom stair or a solid, non-slip step 20-30 cm / 8-12 in high?",
  "table_ok": "Default false. Ask in week 8. True only after every line of the table check passes.",
  "doorframe_ok": "True only after the door-frame check passes. If false: every pull_row slot uses pull_load, or pull_row from level 5 when table_ok.",
  "backpack": "Needed from week 1. No backpack: any strong bag with a sewn handle.",
  "second_bag": "Do you have a second strong bag with sewn handles (tote or gym bag)? Useful from week 17, not required."
 },
 "cards": {
  "march": {
   "avoid": "Leaning back to lift the knee."
  },
  "step-jack": {
   "swap": "march",
   "avoid": "Stiff knees."
  },
  "arm-circles": {
   "avoid": "Arching the low back as the arms pass overhead."
  },
  "torso-twist": {
   "swap": "arm-circles",
   "avoid": "Swinging fast."
  },
  "cat-cow": {
   "avoid": "Forcing the end position."
  },
  "worlds-greatest-stretch": {
   "swap": "hip-flexor-stretch",
   "avoid": "Front heel lifting."
  },
  "squat-to-stand": {
   "swap": "chair-squat",
   "avoid": "Bouncing."
  },
  "scap-pushup": {
   "swap": "wall-angel",
   "avoid": "Bending the elbows."
  },
  "wall-angel": {
   "swap": "chin-tuck",
   "avoid": "Ribs popping forward."
  },
  "bird-dog": {
   "swap": "dead-bug",
   "avoid": "Arching the low back."
  },
  "incline-pushup": {
   "swap": "same move, higher hands",
   "avoid": "Hips sagging or head dropping first."
  },
  "pushup": {
   "swap": "incline-pushup",
   "avoid": "Half reps and sagging hips."
  },
  "decline-pushup": {
   "swap": "pushup",
   "avoid": "Low back sagging."
  },
  "diamond-pushup": {
   "swap": "incline-pushup",
   "avoid": "Elbows flaring out. If wrists or elbows complain, put the hands 10-15 cm / 4-6 in apart."
  },
  "pike-pushup": {
   "swap": "incline-pushup",
   "avoid": "Turning it into a normal push-up. Stop if you feel dizzy."
  },
  "doorframe-row": {
   "swap": "backpack-row",
   "avoid": "Bending at the hips, or socks on a smooth floor."
  },
  "table-row": {
   "swap": "doorframe-row",
   "avoid": "Skipping the press test, or jerking the first rep."
  },
  "backpack-row": {
   "swap": "doorframe-row",
   "avoid": "Rounding the back or yanking the bag."
  },
  "one-arm-doorframe-row": {
   "swap": "doorframe-row",
   "avoid": "Twisting open, or holding on with a slipping grip."
  },
  "one-arm-backpack-curl": {
   "swap": "backpack-curl",
   "avoid": "Leaning away from the bag."
  },
  "backpack-curl": {
   "swap": "same move, lighter bag",
   "avoid": "Leaning back to swing it up."
  },
  "superman-pull": {
   "swap": "bird-dog",
   "avoid": "Lifting high or lifting the legs."
  },
  "prone-y-raise": {
   "swap": "wall-angel",
   "avoid": "Shrugging."
  },
  "reverse-snow-angel": {
   "swap": "wall-angel",
   "avoid": "Holding your breath."
  },
  "chair-squat": {
   "swap": "glute-bridge",
   "avoid": "Dropping onto the seat."
  },
  "squat": {
   "swap": "chair-squat",
   "avoid": "Knees caving in."
  },
  "split-squat": {
   "swap": "chair-squat",
   "avoid": "Front knee caving in or front heel lifting."
  },
  "reverse-lunge": {
   "swap": "split-squat",
   "avoid": "Stepping on a tightrope. Keep hip-width."
  },
  "bulgarian-split-squat": {
   "swap": "split-squat",
   "avoid": "Pushing with the back foot."
  },
  "glute-bridge": {
   "swap": "bird-dog",
   "avoid": "Arching the low back at the top."
  },
  "single-leg-glute-bridge": {
   "swap": "glute-bridge",
   "avoid": "Hips tilting to one side."
  },
  "hamstring-walkout": {
   "swap": "glute-bridge",
   "avoid": "Hips dropping. Cramp: stop, stretch, use fewer steps."
  },
  "good-morning": {
   "swap": "glute-bridge",
   "avoid": "Rounding your back or turning it into a squat."
  },
  "single-leg-rdl": {
   "swap": "good-morning",
   "avoid": "Opening the hip to the side."
  },
  "calf-raise": {
   "avoid": "Rolling onto the outside of the foot."
  },
  "single-leg-calf-raise": {
   "swap": "calf-raise",
   "avoid": "Bouncing."
  },
  "dead-bug": {
   "swap": "same move, only the leg moves",
   "avoid": "Low back lifting. Reach less."
  },
  "plank": {
   "swap": "dead-bug",
   "avoid": "Sagging or piking hips."
  },
  "plank-shoulder-tap": {
   "swap": "plank",
   "avoid": "Twisting."
  },
  "side-plank": {
   "swap": "dead-bug",
   "avoid": "Sinking into the shoulder."
  },
  "reverse-crunch": {
   "swap": "dead-bug",
   "avoid": "Throwing the legs."
  },
  "leg-raise": {
   "swap": "reverse-crunch",
   "avoid": "Going lower than your back allows."
  },
  "hollow-hold": {
   "swap": "dead-bug",
   "avoid": "Low back lifting. Go back one level."
  },
  "bicycle-crunch": {
   "swap": "dead-bug",
   "avoid": "Pulling on your neck."
  },
  "shadow-box": {
   "swap": "march",
   "avoid": "Snapping the elbows straight."
  },
  "high-knees": {
   "swap": "march",
   "avoid": "Leaning back or stomping."
  },
  "mountain-climber": {
   "swap": "march",
   "avoid": "Bouncing hips."
  },
  "squat-thrust": {
   "swap": "step-jack",
   "avoid": "Sagging in the plank."
  },
  "brisk-walk": {
   "swap": "march",
   "avoid": "Overlong steps."
  },
  "childs-pose": {
   "avoid": "Forcing the hips down."
  },
  "cobra": {
   "swap": "childs-pose",
   "avoid": "Pinching the low back. Go lower."
  },
  "down-dog": {
   "swap": "childs-pose",
   "avoid": "Rounding the back to get the heels down."
  },
  "hip-flexor-stretch": {
   "swap": "standing split stance",
   "avoid": "Arching the low back."
  },
  "forward-fold": {
   "swap": "supine-hamstring-stretch",
   "avoid": "Bending the knees. Used in the test only."
  },
  "supine-hamstring-stretch": {
   "avoid": "Yanking the towel."
  },
  "figure-4-stretch": {
   "swap": "childs-pose",
   "avoid": "Pressing on the knee."
  },
  "calf-stretch": {
   "avoid": "Back foot turning out."
  },
  "chest-doorway-stretch": {
   "swap": "wall-angel",
   "avoid": "Pushing into front-of-shoulder pain."
  },
  "chin-tuck": {
   "avoid": "Pressing hard."
  },
  "neck-side-stretch": {
   "swap": "chin-tuck",
   "avoid": "Lifting the shoulder."
  },
  "deep-squat-hold": {
   "swap": "calf-stretch",
   "avoid": "Heels lifting. Hold a door frame or raise the heels 2-3 cm / 1 in."
  },
  "thoracic-extension-chair": {
   "swap": "wall-angel",
   "avoid": "Tipping back. No wheels, feet flat, small movement."
  },
  "kegel": {
   "swap": "box-breathing",
   "avoid": "Practicing while you pee. Any pain: stop."
  },
  "box-breathing": {
   "avoid": "Straining the holds. Dizzy: breathe normally."
  }
 }
};

/* Coaching rules and reference texts shown in the app. */
export const GUIDE = {
 "effort_rating": {
  "question": "How many more clean reps could you have done?",
  "buttons": {
   "easy": {
    "reps": "4 or more",
    "holds": "15+ more seconds",
    "engine": "could talk in full sentences"
   },
   "solid": {
    "reps": "1 to 3",
    "holds": "5-14 more seconds",
    "engine": "short phrases only"
   },
   "hard": {
    "reps": "0, or my form broke",
    "holds": "under 5 seconds",
    "engine": "had to stop or add rest"
   }
  }
 },
 "every_set": {
  "stop_at_the_first_of": [
   "the top number of the range",
   "the week's reps-left target (weeks.leave)",
   "the first rep with bad form"
  ],
  "shown_on_screen": "Range 8-12. Last time 11 / 10 / 9. Goal today 12 / 11 / 10.",
  "per_side": "Start with the weaker side. Log the weaker side's number. Match it on the other side."
 },
 "ladder_rules": {
  "target_met": "First set at the top of the range, and sets 2 and 3 at most 2 reps (holds: 5 s) below it. A 4th set is bonus work and is never judged.",
  "level_up": "Target met and rated easy: move up now. Target met and rated solid: move up when it happens 2 sessions in a row. Start the new level at the bottom of its range.",
  "easy_days": "In light weeks and on easier-version days the goal is 2 reps (10 s) less than last time, never above mid-range.",
  "hold": "Everything else. Next goal for each set = last time's number for that set: easy +3 reps or +10 s, solid +1 rep or +5 s, hard +0.",
  "step_back": "Rated hard AND a judged set below the bottom of the range, 2 sessions in a row. Move down 1 level and start mid-range.",
  "after_a_step_back": "The top of that lower level rises by 3 reps (10 s) before the next try, and by 3 more if it happens again. This stops yo-yo weeks.",
  "calibration": "First 3 sessions of each ladder: level-ups may come every session, and 1 miss is enough to step back.",
  "spacing": "After calibration, at most 1 level-up per ladder every 7 days.",
  "needs_two_sets": "A session with only 1 set of an exercise cannot trigger a level-up.",
  "frozen_when": [
   "light, test and taper weeks",
   "easier-version days",
   "Quick 10",
   "first sessions after a break",
   "level-ups in the last 14 days before your event"
  ],
  "top_of_ladder": "Widen the range instead: +2 reps (up to 20) or +10 s (up to 90 s) each time the level-up rule is met. Same ceiling after a step back."
 },
 "stall_tip": {
  "when": "6 counted sessions on a ladder with no level-up and no higher rep total",
  "show": "Rest 30 s longer before this move. Make the last set finish with only 1-2 reps left. Check your sleep and protein this week."
 },
 "light_week": {
  "what_changes": "About half the sets (see rounds), 2 reps (10 s) less per set than last time, no Engine, C is replaced by TEST, D by FLEX.",
  "ladders": "frozen"
 },
 "after_week_26": {
  "first_week": "Two light sessions (A and B, week-24 rounds) and walking.",
  "loop": "Repeat weeks 13-20 (P4 then P5) for as long as you like. Each 4-week block ends with its light week and TEST.",
  "ladders": "Carry on from the current levels.",
  "minimum_to_hold": {
   "core_sessions_per_week": 2,
   "rounds_per_block": 2,
   "steps": 7000
  }
 },
 "retest": {
  "protocol": "Same tests, same order, same rests.",
  "update": "new level = the higher of current level and mapped level. A test never lowers a level. If it rises: fresh(level), keep exposures, lastUp = today.",
  "exception": "After 28+ days off, use the mapped level even if it is lower.",
  "caps_reached": "At 40 chair squats, 25 door rows, 120 s plank or 20 bridges per side: log the cap and stop. Later tests stop there too; the ladder shows further progress.",
  "on_screen": "Show the change since day 1 first, then since the last test.",
  "extra_optional": "On a walk day in the same week: walk 1 mile (1.6 km) briskly on the flat, log time and pulse at the finish."
 },
 "good_progress": {
  "weeks": {
   "4": {
    "pushups": [
     1,
     4
    ],
    "chair_squats": [
     5,
     12
    ],
    "plank_s": [
     10,
     25
    ],
    "door_rows": [
     2,
     5
    ],
    "sl_bridge": [
     2,
     4
    ],
    "toe_touch_cm": [
     2,
     4
    ],
    "weight_kg": [
     -1.0,
     -2.0
    ],
    "waist_cm": [
     -0.5,
     -2
    ]
   },
   "8": {
    "pushups": [
     3,
     9
    ],
    "chair_squats": [
     10,
     22
    ],
    "plank_s": [
     20,
     50
    ],
    "door_rows": [
     4,
     10
    ],
    "sl_bridge": [
     4,
     8
    ],
    "toe_touch_cm": [
     3,
     7
    ],
    "weight_kg": [
     -2.0,
     -3.5
    ],
    "waist_cm": [
     -1,
     -3.5
    ]
   },
   "12": {
    "pushups": [
     6,
     13
    ],
    "chair_squats": "cap",
    "plank_s": [
     35,
     75
    ],
    "door_rows": "cap",
    "sl_bridge": "cap",
    "toe_touch_cm": [
     5,
     10
    ],
    "weight_kg": [
     -3.0,
     -5.0
    ],
    "waist_cm": [
     -1.5,
     -5
    ]
   },
   "16": {
    "pushups": [
     9,
     17
    ],
    "chair_squats": "cap",
    "plank_s": "cap",
    "door_rows": "cap",
    "sl_bridge": "cap",
    "toe_touch_cm": [
     5,
     12
    ],
    "weight_kg": [
     -4.0,
     -7.0
    ],
    "waist_cm": [
     -2,
     -7
    ]
   },
   "20": {
    "pushups": [
     11,
     21
    ],
    "chair_squats": "cap",
    "plank_s": "cap",
    "door_rows": "cap",
    "sl_bridge": "cap",
    "toe_touch_cm": [
     5,
     12
    ],
    "weight_kg": [
     -5.0,
     -8.5
    ],
    "waist_cm": [
     -3,
     -8
    ]
   },
   "24": {
    "pushups": [
     13,
     25
    ],
    "chair_squats": "cap",
    "plank_s": "cap",
    "door_rows": "cap",
    "sl_bridge": "cap",
    "toe_touch_cm": [
     5,
     12
    ],
    "weight_kg": [
     -6.0,
     -10.5
    ],
    "waist_cm": [
     -3,
     -10
    ]
   }
  },
  "cap": "Many will be at or near the test cap by then. Show ladder levels instead.",
  "example_from_5_pushups": {
   "4": "6-9",
   "8": "8-14",
   "12": "11-18",
   "16": "14-22",
   "20": "16-26",
   "24": "18-30"
  },
  "modelled_push_h_rungs": {
   "start_5_pushups_typical": {
    "1": 4,
    "4": 5,
    "8": 6,
    "12": 6,
    "16": 7,
    "20": 8,
    "24": 9
   },
   "start_5_pushups_slow": {
    "1": 4,
    "4": 5,
    "8": 5,
    "12": 6,
    "16": 6,
    "20": 6,
    "24": 6
   }
  }
 },
 "tempo": {
  "notation": "[lower s, pause at the bottom s, lift s, pause at the top s]",
  "default": [
   2,
   0,
   1,
   0
  ],
  "say": "Down for 2, up for 1. Never drop.",
  "breathing": "Breathe in on the way down, out on the way up. Never hold your breath on holds."
 },
 "rest": {
  "between_paired_moves_s": "15-30, just change position",
  "after_a_round_s": "45-75",
  "same_muscle_gets": "about 1.5-3 min between its own sets, because the partner exercise fills the gap",
  "button": "+30 s, usable any time without penalty"
 },
 "readiness_check": {
  "ask": {
   "sleep_h": "hours",
   "energy": "1-5",
   "soreness": "0-10 in the muscles of today's session",
   "sick": "yes/no",
   "pain": "0-10 in any joint"
  },
  "decide": [
   {
    "if": "sick = yes",
    "then": "illness rules below"
   },
   {
    "if": "pain >= 4",
    "then": "pain rules below"
   },
   {
    "if": "sleep_h < 5 or energy = 1",
    "then": "No full session. Offer Quick 10, Reset 10 or an easy 20-min walk."
   },
   {
    "if": "soreness >= 7, or it changes how you move",
    "then": "Offer another session that spares those muscles (A or B), or active recovery."
   },
   {
    "if": "sleep_h < 6 or energy = 2 or soreness 5-6",
    "then": "Easier version: 1 round less per block (never below 1), 1 more rep left, no Engine, ladders frozen. Full credit."
   },
   {
    "if": "none of these",
    "then": "Go."
   }
  ]
 },
 "missed_sessions": {
  "one_missed": "Do the next one in order. Never do two sessions in one day to catch up.",
  "short_on_time": "Quick 10 today, the full session tomorrow."
 },
 "time_off": [
  {
   "days": "0-6",
   "then": "Carry on."
  },
  {
   "days": "7-13",
   "then": "Same week, same levels. 1 round less per block for the first 2 sessions. Ladders frozen for those 2."
  },
  {
   "days": "14-27",
   "then": "All ladders down 1 level. One re-entry week: at most 2 rounds per block, 4 reps left, no Engine. Then carry on with the same program week."
  },
  {
   "days": "28+",
   "then": "Redo TEST, stopping with 1 or 2 clean reps left, and use its levels, even if lower. Then one re-entry week: at most 2 rounds per block, 4 reps left, no Engine. Then restart at the first week of the current phase. After 56+ days: restart at week 1."
  }
 ],
 "soreness_or_pain": {
  "normal_soreness": "Dull, on both sides, in the middle of the muscle. Starts the next day, peaks on day 1-3, eases once you move.",
  "warning_pain": "Sharp, pinching or burning, on one side, in or near a joint, during a rep, or worse the next morning.",
  "scale": [
   {
    "pain": "0-3",
    "then": "OK. Carry on."
   },
   {
    "pain": "4-5",
    "then": "Change it now: a smaller range, an easier version, or the swap exercise."
   },
   {
    "pain": "6+ or sharp",
    "then": "Stop that exercise today. Use its swap for 1 week, then try it one level lower (Progress, tap the exercise, Go one level down)."
   }
  ],
  "next_morning": "If it is worse the next morning, step back 1 level and use the swap for 1 week.",
  "see_someone": "Pain that lasts more than 2 weeks, or keeps coming back: doctor or physical therapist."
 },
 "illness": [
  {
   "if": "only a runny nose or mild head cold, no fever",
   "then": "Easy walk, Reset 10 or the easier version. Stop if you feel worse after the warm-up."
  },
  {
   "if": "fever, cough or chest symptoms, body aches, stomach bug",
   "then": "No training. Rest."
  },
  {
   "if": "coming back after fever",
   "then": "Wait until 48 h after the fever is gone without medicine. First 2 sessions: half the rounds, 4 reps left, no Engine."
  },
  {
   "if": "chest pain, racing heart or unusual breathlessness during or after an illness",
   "then": "Doctor before any training."
  }
 ],
 "stop_and_get_help": {
  "call_911": [
   "chest pain or pressure",
   "fainting",
   "severe breathlessness that does not settle",
   "sudden weakness, face droop or trouble speaking",
   "confusion, collapse or very hot skin in the heat (heat stroke)"
  ],
  "go_to_the_ER_now": [
   "dark, cola-colored urine, or muscle pain, swelling or weakness far worse than normal soreness",
   "new loss of bladder or bowel control, or numbness between the legs"
  ],
  "same_day_care": [
   "a hot, swollen, painful calf",
   "new numbness, tingling or weakness in an arm or leg"
  ],
  "book_a_doctor": [
   "heart fluttering or skipped beats with exercise",
   "dizziness that keeps returning",
   "a joint that locks, gives way or swells",
   "erection problems that last longer than 3 months",
   "pelvic pain or trouble starting to pee"
  ]
 },
 "before_day_1": {
  "ask": [
   "Has a doctor ever told you that you have a heart condition, high blood pressure, diabetes, kidney or lung disease, a stroke, or another long-term condition?",
   "Do you get chest pain or pressure at rest or with effort?",
   "Have you fainted or lost balance from dizziness in the last 12 months?",
   "Do you get unusually short of breath with light effort?",
   "Do you take prescribed medicine for a long-term condition (for example for your heart, blood pressure, blood sugar, blood clotting, seizures or weight)?",
   "Do you have a bone, joint or back problem that exercise could make worse (for example osteoporosis, a slipped disc, or an injury or surgery in the last 12 months)?",
   "Has a doctor ever told you to exercise only under medical supervision?"
  ],
  "yes_to_chest_pain_fainting_or_breathlessness": "No workouts of any kind, brisk walks included, until a doctor has cleared you. Chest pain right now: call 911.",
  "any_other_yes": "Talk to a doctor before day 1. Everyday easy walking is fine meanwhile.",
  "all_no": "Start. The plan begins light and builds up slowly."
 },
 "libido_card": {
  "helps_most": [
   "brisk walking, building to 150+ min a week",
   "losing extra fat slowly",
   "3 strength sessions a week",
   "enough sleep"
  ],
  "may_help": "the pelvic floor set (kegel_set). Results in studies are mixed.",
  "works_against_it": "very large amounts of endurance training",
  "honest_note": "Most studies were done in men who already had erection problems. Give it 3-6 months.",
  "doctor": "Erection problems for more than 3 months: see a doctor. It can be an early sign of heart disease."
 },
 "steps": {
  "baseline": "iPhone Health app > Steps > W (week): type in the daily average of the last 7 days.",
  "week_1_target": "baseline + 500, but at least 4000 and at most 5000. If the baseline is already above the table, keep the baseline.",
  "raise": "Each passed week: +500, up to the number in the weeks table. Never more than +1000 in one week.",
  "judged_by": "weekly average, not single days. A 4000 day is fine if the week adds up.",
  "stretch_goal": "10000 a day from week 17, about 3500 of them brisk. A bonus, not a target."
 },
 "brisk_walking": {
  "means": "100+ steps per minute. You can talk, but not sing.",
  "check": "Count steps for 15 s and multiply by 4.",
  "counts": "Any walk of 10 minutes or more. Treadmill and indoor laps count."
 },
 "by_phase": {
  "P1": {
   "brisk_min_per_week": [
    45,
    75
   ],
   "how": "3 walks of 15-25 min",
   "engine_sets_per_week": 0,
   "engine_min_per_week": 0
  },
  "P2": {
   "brisk_min_per_week": [
    90,
    100
   ],
   "how": "3-4 walks of 25-30 min",
   "engine_sets_per_week": "1 + 2 in D",
   "engine_min_per_week": "4-5 (12-15 with D)"
  },
  "P3": {
   "brisk_min_per_week": [
    120,
    130
   ],
   "how": "4 walks of 30 min",
   "engine_sets_per_week": "1 + 2 in D",
   "engine_min_per_week": "5-6 (15-18 with D)"
  },
  "P4": {
   "brisk_min_per_week": [
    150,
    150
   ],
   "how": "5 walks of 30 min",
   "engine_sets_per_week": "1 + 2 in D",
   "engine_min_per_week": "6 (18 with D)"
  },
  "P5": {
   "brisk_min_per_week": [
    160,
    180
   ],
   "how": "5-6 walks of 30 min, or 3 of 60",
   "engine_sets_per_week": "1 + 2 in D",
   "engine_min_per_week": "6 (18 with D)"
  },
  "P6": {
   "brisk_min_per_week": [
    100,
    180
   ],
   "how": "as P5; easy walks only in week 26",
   "engine_sets_per_week": "1 + 2 in D, 0 in weeks 24 and 26",
   "engine_min_per_week": "6 (18 with D)"
  }
 },
 "easy_ways": [
  "10-min walk after lunch and after dinner",
  "walk during phone calls",
  "park at the far end",
  "5 min every hour at work"
 ],
 "joint_friendly": [
  "No jumps in this plan. high-knees is the only move with a light hop, and march is its quiet version.",
  "Quiet / low-impact switch: high-knees -> march, squat-thrust -> step-jack, mountain-climber -> slow mountain-climber.",
  "Raise steps before intensity. Never raise both in the same week.",
  "Shin, foot or knee pain above 3 of 10, or still there the next morning: keep the step target for 1 week and split walks into 10-15 min.",
  "Supportive shoes. Alternate grass or track with concrete if you can."
 ],
 "engine_intensity": "Work at the listed effort (rpe), not all-out. Last interval should look as clean as the first.",
 "heat": [
  {
   "feels_like_F": "below 80",
   "rule": "Walk any time."
  },
  {
   "feels_like_F": "80-89",
   "rule": "Shade, water, slower pace, up to 40 min."
  },
  {
   "feels_like_F": "90-102",
   "rule": "Only before about 9 am or after sunset, up to 30 min, easy pace. Or indoors."
  },
  {
   "feels_like_F": "103 or more",
   "rule": "Indoors only."
  }
 ],
 "heat_notes": [
  "Direct sun can feel up to 15 F hotter than the number in the app.",
  "First hot week of the year: start with 10 min and add 5 min a day. Full walks again after 1-2 weeks.",
  "Stop and cool down if you get dizzy, sick, cramps or chills."
 ],
 "indoor_swap": {
  "rounds": 3,
  "steps": [
   {
    "ex": "march",
    "s": 240
   },
   {
    "ex": "step-jack",
    "s": 60
   }
  ],
  "counts_as_brisk_min": 15
 },
 "fitness_check": "Optional, every 4 weeks: 1 mile (1.6 km) brisk on the flat. Log time and finish pulse. Faster at the same pulse = fitter.",
 "weight_loss_guard": "If weight falls more than 1% of body weight a week for 2 weeks in a row, or 2 ladders step back in the same 2 weeks: eat a little more, do not add cardio.",
 "flex_tests": {
  "in": "every TEST session",
  "items": [
   "toe_touch",
   "wall_angel",
   "deep_squat"
  ],
  "extra": "side photo, relaxed standing, every 4 weeks"
 },
 "weekly_dose": {
  "target": "about 5 min per priority muscle per week; more than 10 min adds nothing measurable",
  "priority": [
   "hamstrings",
   "hip flexors",
   "calves",
   "chest"
  ],
  "feel": "mild to medium pull, 4-5 of 10. Never pain. Slow breathing.",
  "minutes_per_side": {
   "sessions_only": {
    "hamstrings": 0.7,
    "hip_flexors": 1.3,
    "calves": 0.3,
    "chest": 1.5
   },
   "P1_3_sessions_3_evenings": {
    "hamstrings": 3.7,
    "hip_flexors": 4.3,
    "calves": 3.3,
    "chest": 3.8
   },
   "P2_on_3_sessions_4_evenings": {
    "hamstrings": 4.7,
    "hip_flexors": 5.3,
    "calves": 4.3,
    "chest": 4.5
   },
   "P2_on_4_sessions_4_evenings": {
    "hamstrings": 5.4,
    "hip_flexors": 6.1,
    "calves": 4.8,
    "chest": 4.5
   },
   "light_week_3_sessions_4_evenings_1_FLEX": {
    "hamstrings": 7.3,
    "hip_flexors": 6.7,
    "calves": 6.2,
    "chest": 5.8
   }
  }
 },
 "posture_plan": {
  "strength": "Rows and prone raises in A, B and C. This is the main tool.",
  "daily": "1 desk reset per workday, 2 from phase 2. Rotate the three.",
  "hourly": "Stand up and move for 2-5 min about once an hour. Set a silent reminder.",
  "neck": "chin-tuck in desk reset 1 and the morning flow",
  "message_on_screen": "There is no perfect posture. The best one is your next one."
 },
 "timeline": [
  {
   "weeks": "1-2",
   "expect": "Stretches feel less tight right after doing them. Fades within the hour."
  },
  {
   "weeks": "3-4",
   "expect": "Toe-touch about 2-4 cm better. Desk resets feel useful."
  },
  {
   "weeks": "8-12",
   "expect": "Toe-touch 5-10 cm better or 1 score up. Wall angel 1 score up. Neck and shoulder posture may start to look different in the side photo."
  },
  {
   "weeks": "16-24",
   "expect": "Toe-touch at 3-4 of 4 is realistic for many. Deep squat 45-60 s with heels down, unless your ankles limit it."
  }
 ],
 "if_stuck": {
  "toe_touch": "No change after 8 weeks: add 1 more evening stretch night, or 1 FLEX session a week.",
  "deep_squat": "Heels still lift after 8 weeks: hold a door frame or put a 2-3 cm / 1 in book under the heels for practice. Ankle shape varies; calf stretching adds only a few degrees.",
  "wall_angel": "Pinch at the front of the shoulder: slide only as high as it stays pain-free."
 }
};
