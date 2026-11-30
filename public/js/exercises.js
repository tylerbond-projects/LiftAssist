/* Exercise library.
 * muscles[0] is the primary muscle; the rest are secondary.
 * load: 'weighted' (track weight), 'bodyweight' or 'band' (track reps only).
 * ratio: beginner working weight as a fraction of body weight (per dumbbell for
 *        two-dumbbell moves, the single dumbbell when `single` is true).
 * unit: 'reps' or 'sec' (timed holds/carries).
 * harder: id of the next progression for bodyweight moves.
 */
(function () {
  const list = [];
  function add(id, name, muscles, equipment, opts) {
    list.push(Object.assign({
      id, name, muscles, equipment,
      type: 'compound', level: 1, load: 'weighted', ratio: 0,
      unit: 'reps', single: false, harder: null, min: null,
      steps: [], tip: ''
    }, opts));
  }
  const BW = { load: 'bodyweight' };
  const BAND = { load: 'band' };
  const ISO = { type: 'isolation' };

  /* ---------- Chest ---------- */
  add('pushup', 'Push-Up', ['chest', 'triceps', 'shoulders'], 'bodyweight', { ...BW, harder: 'decline_pushup',
    steps: ['Hands slightly wider than your shoulders, body straight from head to heels.', 'Lower your chest to about a fist above the floor, elbows angled about 45°.', 'Push the floor away until your arms are straight.'],
    tip: 'Too hard? Do them with your knees down or your hands on a bench.' });
  add('incline_pushup', 'Incline Push-Up', ['chest', 'triceps', 'shoulders'], 'bodyweight', { ...BW, harder: 'pushup',
    steps: ['Put your hands on a bench, counter or sturdy table.', 'Walk your feet back until your body is in a straight line.', 'Lower your chest to the edge, then press back up.'],
    tip: 'The higher the surface, the easier it is.' });
  add('decline_pushup', 'Decline Push-Up', ['chest', 'shoulders', 'triceps'], 'bodyweight', { ...BW, level: 2,
    steps: ['Feet up on a bench or step, hands on the floor.', 'Keep your hips in line and lower your chest toward the floor.', 'Press back up until your arms are straight.'],
    tip: 'Squeeze your glutes so your hips don’t sag.' });
  add('db_bench', 'Dumbbell Bench Press', ['chest', 'triceps', 'shoulders'], 'dumbbells', { ratio: 0.17,
    steps: ['Lie on a bench with a dumbbell in each hand above your chest.', 'Lower the weights to the sides of your chest, elbows about 45° from your body.', 'Press up until your arms are straight.'],
    tip: 'Keep your feet flat and your shoulder blades pinched together.' });
  add('db_incline_press', 'Incline Dumbbell Press', ['chest', 'shoulders', 'triceps'], 'dumbbells', { ratio: 0.14,
    steps: ['Set a bench to a low incline (about 30°).', 'Lower the dumbbells to your upper chest.', 'Press up and slightly in until your arms are straight.'],
    tip: 'A lower incline keeps the work in your chest instead of your shoulders.' });
  add('db_fly', 'Dumbbell Fly', ['chest'], 'dumbbells', { ...ISO, ratio: 0.07,
    steps: ['Lie on a bench, dumbbells above your chest, palms facing each other.', 'With a slight bend in your elbows, open your arms wide until you feel a stretch.', 'Bring the weights back together in a hugging motion.'],
    tip: 'Go light. This is about the stretch, not heavy weight.' });
  add('bb_bench', 'Barbell Bench Press', ['chest', 'triceps', 'shoulders'], 'barbell', { ratio: 0.5, level: 2,
    steps: ['Lie under the bar with your eyes below it and grip slightly wider than your shoulders.', 'Unrack and lower the bar to your mid-chest with control.', 'Press back up over your shoulders.'],
    tip: 'Use a spotter or safety arms when you go heavy.' });
  add('machine_chest_press', 'Machine Chest Press', ['chest', 'triceps'], 'machines', { ratio: 0.4,
    steps: ['Adjust the seat so the handles line up with your mid-chest.', 'Press the handles forward until your arms are straight.', 'Return slowly until you feel a stretch in your chest.'],
    tip: 'Keep your back flat against the pad.' });
  add('cable_fly', 'Cable Fly', ['chest'], 'machines', { ...ISO, ratio: 0.1,
    steps: ['Set both pulleys at shoulder height and grab a handle in each hand.', 'Step forward, slight bend in your elbows, arms open wide.', 'Bring your hands together in front of your chest, then return slowly.'],
    tip: 'Think about squeezing your biceps toward each other.' });
  add('band_chest_press', 'Band Chest Press', ['chest', 'triceps'], 'bands', { ...BAND,
    steps: ['Wrap the band behind your upper back and hold an end in each hand.', 'Press your hands forward until your arms are straight.', 'Return slowly, keeping tension on the band.'],
    tip: 'Step or shorten your grip to add tension.' });

  /* ---------- Back (lats) ---------- */
  add('pullup', 'Pull-Up', ['lats', 'biceps'], 'pullupbar', { ...BW, level: 2,
    steps: ['Hang from the bar with an overhand grip a little wider than your shoulders.', 'Pull your elbows down toward your ribs until your chin clears the bar.', 'Lower all the way down with control.'],
    tip: 'Can’t do one yet? Do negative pull-ups instead.' });
  add('negative_pullup', 'Negative Pull-Up', ['lats', 'biceps'], 'pullupbar', { ...BW, harder: 'pullup',
    steps: ['Use a box to jump or step up so your chin is above the bar.', 'Lower yourself as slowly as you can (aim for 3–5 seconds).', 'Step back up and repeat.'],
    tip: 'The slow lowering builds the strength for full pull-ups.' });
  add('chinup', 'Chin-Up', ['lats', 'biceps'], 'pullupbar', { ...BW, level: 2,
    steps: ['Hang with an underhand grip about shoulder-width apart.', 'Pull up until your chin is over the bar.', 'Lower all the way down with control.'],
    tip: 'Usually a bit easier than pull-ups and works your biceps more.' });
  add('doorframe_row', 'Doorframe Row', ['lats', 'biceps'], 'bodyweight', { ...BW,
    steps: ['Stand in a doorway and grab both sides of the frame at chest height.', 'Lean back with straight arms, feet close to the door.', 'Pull your chest toward the frame, then lower back.'],
    tip: 'Walk your feet closer to the door to make it harder.' });
  add('db_row', 'One-Arm Dumbbell Row', ['lats', 'biceps', 'traps'], 'dumbbells', { ratio: 0.2, single: true,
    steps: ['Put one knee and hand on a bench, holding a dumbbell in your other hand.', 'Pull the dumbbell toward your hip, elbow close to your body.', 'Lower until your arm is straight. Do all reps, then switch sides.'],
    tip: 'Keep your back flat and don’t twist your torso.' });
  add('bb_row', 'Barbell Bent-Over Row', ['lats', 'traps', 'biceps'], 'barbell', { ratio: 0.4, level: 2,
    steps: ['Hinge at your hips until your torso is about 45°, bar hanging at your knees.', 'Pull the bar to your lower ribs.', 'Lower with control and keep your back flat.'],
    tip: 'If your torso bobs up and down, the weight is too heavy.' });
  add('lat_pulldown', 'Lat Pulldown', ['lats', 'biceps'], 'machines', { ratio: 0.4,
    steps: ['Sit with your thighs under the pads and grab the bar wider than your shoulders.', 'Pull the bar down to your upper chest, leaning back slightly.', 'Let it rise slowly until your arms are straight.'],
    tip: 'Lead with your elbows, not your hands.' });
  add('cable_row', 'Seated Cable Row', ['lats', 'traps', 'biceps'], 'machines', { ratio: 0.4,
    steps: ['Sit tall with your feet on the platform and grab the handle.', 'Pull the handle to your stomach, squeezing your shoulder blades together.', 'Return slowly until your arms are straight.'],
    tip: 'Don’t rock back and forth to move the weight.' });
  add('band_row', 'Band Row', ['lats', 'biceps'], 'bands', { ...BAND,
    steps: ['Anchor the band at chest height and hold an end in each hand.', 'Step back until the band is tight and pull your hands to your ribs.', 'Return slowly.'],
    tip: 'Squeeze your shoulder blades together at the end of each rep.' });
  add('band_pulldown', 'Band Lat Pulldown', ['lats'], 'bands', { ...BAND,
    steps: ['Anchor the band high (top of a door) and kneel facing it.', 'Pull your hands down to your shoulders, elbows toward your ribs.', 'Let your arms rise slowly.'],
    tip: 'Move back from the anchor for more resistance.' });

  /* ---------- Lower back ---------- */
  add('superman', 'Superman Hold', ['lowerback', 'glutes'], 'bodyweight', { ...BW, ...ISO, unit: 'sec',
    steps: ['Lie face down with your arms stretched out in front of you.', 'Lift your arms, chest and legs a few inches off the floor.', 'Hold, breathing steadily, then lower.'],
    tip: 'Look at the floor so your neck stays neutral.' });
  add('bird_dog', 'Bird Dog', ['lowerback', 'abs'], 'bodyweight', { ...BW, ...ISO,
    steps: ['Start on your hands and knees.', 'Reach one arm forward and the opposite leg back until both are straight.', 'Pause, return, and switch sides. Each side counts as one rep.'],
    tip: 'Move slowly and keep your hips level.' });
  add('back_extension', 'Back Extension', ['lowerback', 'glutes', 'hamstrings'], 'machines', { ...BW,
    steps: ['Set the pad just below your hips and hook your feet in.', 'Lower your upper body toward the floor with a flat back.', 'Raise up until your body is in a straight line.'],
    tip: 'Hold a plate to your chest when this gets easy.' });

  /* ---------- Shoulders ---------- */
  add('db_shoulder_press', 'Seated Dumbbell Shoulder Press', ['shoulders', 'triceps'], 'dumbbells', { ratio: 0.12,
    steps: ['Sit on an upright bench with dumbbells at shoulder height, palms forward.', 'Press the weights overhead until your arms are straight.', 'Lower back to shoulder height.'],
    tip: 'Keep your lower back against the bench.' });
  add('db_lateral_raise', 'Lateral Raise', ['shoulders'], 'dumbbells', { ...ISO, ratio: 0.045,
    steps: ['Stand holding light dumbbells at your sides.', 'With a slight bend in your elbows, raise your arms out to shoulder height.', 'Lower slowly.'],
    tip: 'Lead with your elbows and don’t swing.' });
  add('db_rear_fly', 'Rear Delt Fly', ['shoulders', 'traps'], 'dumbbells', { ...ISO, ratio: 0.04,
    steps: ['Hinge forward at the hips with light dumbbells hanging below your chest.', 'Raise your arms out to the sides until they’re level with your back.', 'Lower slowly.'],
    tip: 'Very light weight works best here.' });
  add('bb_ohp', 'Standing Overhead Press', ['shoulders', 'triceps'], 'barbell', { ratio: 0.3, level: 2,
    steps: ['Hold the bar at your collarbone, hands just outside your shoulders.', 'Brace your core and press the bar straight overhead.', 'Lower back to your collarbone.'],
    tip: 'Move your head back slightly so the bar clears your chin.' });
  add('machine_shoulder_press', 'Machine Shoulder Press', ['shoulders', 'triceps'], 'machines', { ratio: 0.28,
    steps: ['Adjust the seat so the handles are at shoulder height.', 'Press up until your arms are straight.', 'Lower slowly.'],
    tip: 'Don’t lock your elbows hard at the top.' });
  add('face_pull', 'Cable Face Pull', ['shoulders', 'traps'], 'machines', { ...ISO, ratio: 0.15,
    steps: ['Set a rope on a cable at face height.', 'Pull the rope toward your face, spreading the ends apart.', 'Return slowly.'],
    tip: 'Great for posture and healthy shoulders.' });
  add('pike_pushup', 'Pike Push-Up', ['shoulders', 'triceps'], 'bodyweight', { ...BW, level: 2,
    steps: ['Start in a push-up position and walk your feet in so your hips point up.', 'Bend your elbows to lower the top of your head toward the floor.', 'Press back up.'],
    tip: 'The more upright your body, the harder it gets.' });
  add('shoulder_tap', 'Plank Shoulder Tap', ['shoulders', 'abs'], 'bodyweight', { ...BW,
    steps: ['Start at the top of a push-up with your feet wide.', 'Lift one hand and tap the opposite shoulder.', 'Switch hands. Each tap counts as one rep.'],
    tip: 'Keep your hips as still as possible.' });
  add('band_pull_apart', 'Band Pull-Apart', ['shoulders', 'traps'], 'bands', { ...BAND, ...ISO,
    steps: ['Hold a band in front of you at shoulder height, hands shoulder-width apart.', 'Pull the band apart until it touches your chest.', 'Return slowly.'],
    tip: 'Keep your arms straight.' });
  add('band_overhead_press', 'Band Overhead Press', ['shoulders', 'triceps'], 'bands', { ...BAND,
    steps: ['Stand on the band and hold the ends at shoulder height.', 'Press your hands overhead.', 'Lower slowly.'],
    tip: 'Use a wider stance on the band for more tension.' });

  /* ---------- Traps ---------- */
  add('db_shrug', 'Dumbbell Shrug', ['traps'], 'dumbbells', { ...ISO, ratio: 0.25,
    steps: ['Stand holding heavy dumbbells at your sides.', 'Shrug your shoulders straight up toward your ears.', 'Pause, then lower slowly.'],
    tip: 'Don’t roll your shoulders. Just straight up and down.' });
  add('bb_shrug', 'Barbell Shrug', ['traps'], 'barbell', { ...ISO, ratio: 0.6,
    steps: ['Hold the bar in front of your thighs, hands shoulder-width apart.', 'Shrug your shoulders up toward your ears.', 'Pause, then lower.'],
    tip: 'Hold for a second at the top.' });
  add('prone_ytw', 'Prone Y-T-W Raise', ['traps', 'shoulders'], 'bodyweight', { ...BW, ...ISO,
    steps: ['Lie face down with your arms out in front of you in a Y shape.', 'Lift your arms, then move them through a T and a W shape.', 'Each Y-T-W cycle counts as one rep.'],
    tip: 'Squeeze your shoulder blades in every position.' });

  /* ---------- Biceps ---------- */
  add('db_curl', 'Dumbbell Curl', ['biceps'], 'dumbbells', { ...ISO, ratio: 0.08,
    steps: ['Stand holding dumbbells at your sides, palms forward.', 'Curl the weights up to your shoulders, elbows pinned to your sides.', 'Lower slowly all the way down.'],
    tip: 'If you’re swinging your body, go lighter.' });
  add('hammer_curl', 'Hammer Curl', ['biceps', 'forearms'], 'dumbbells', { ...ISO, ratio: 0.09,
    steps: ['Hold dumbbells at your sides with palms facing each other.', 'Curl up keeping your palms facing in.', 'Lower slowly.'],
    tip: 'Also builds forearm and grip strength.' });
  add('bb_curl', 'Barbell Curl', ['biceps'], 'barbell', { ...ISO, ratio: 0.2, min: 20,
    steps: ['Hold the bar with an underhand grip, shoulder-width apart.', 'Curl the bar up to your chest, elbows at your sides.', 'Lower slowly.'],
    tip: 'An EZ-curl bar is easier on your wrists.' });
  add('cable_curl', 'Cable Curl', ['biceps'], 'machines', { ...ISO, ratio: 0.18,
    steps: ['Attach a straight bar to a low cable.', 'Curl the bar up toward your chest.', 'Lower slowly, keeping tension.'],
    tip: 'Cables keep tension on the muscle the whole time.' });
  add('band_curl', 'Band Curl', ['biceps'], 'bands', { ...BAND, ...ISO,
    steps: ['Stand on the band and hold the ends, palms forward.', 'Curl your hands up to your shoulders.', 'Lower slowly.'],
    tip: 'Widen your stance for more resistance.' });

  /* ---------- Triceps ---------- */
  add('bench_dip', 'Bench Dip', ['triceps', 'chest'], 'bodyweight', { ...BW, harder: 'diamond_pushup',
    steps: ['Sit on the edge of a bench, hands next to your hips, and slide off.', 'Bend your elbows to lower your body until they’re at about 90°.', 'Press back up.'],
    tip: 'Bend your knees to make it easier; straighten them for harder.' });
  add('diamond_pushup', 'Diamond Push-Up', ['triceps', 'chest'], 'bodyweight', { ...BW, level: 2,
    steps: ['Get in a push-up position with your hands together under your chest.', 'Lower your chest to your hands, elbows close to your body.', 'Press back up.'],
    tip: 'Drop to your knees if you can’t keep good form.' });
  add('db_overhead_ext', 'Overhead Dumbbell Extension', ['triceps'], 'dumbbells', { ...ISO, ratio: 0.12, single: true,
    steps: ['Hold one dumbbell with both hands overhead.', 'Lower it behind your head by bending your elbows.', 'Straighten your arms to lift it back up.'],
    tip: 'Keep your elbows pointing forward.' });
  add('db_kickback', 'Dumbbell Kickback', ['triceps'], 'dumbbells', { ...ISO, ratio: 0.05,
    steps: ['Hinge forward with your upper arms tight to your sides.', 'Straighten your elbows to push the weights back.', 'Return slowly.'],
    tip: 'Only your forearms should move.' });
  add('skull_crusher', 'Skull Crusher', ['triceps'], 'barbell', { ...ISO, ratio: 0.18, level: 2, min: 20,
    steps: ['Lie on a bench holding the bar above your chest.', 'Bend your elbows to lower the bar toward your forehead.', 'Straighten your arms to press it back up.'],
    tip: 'Use an EZ bar and move slowly.' });
  add('close_grip_bench', 'Close-Grip Bench Press', ['triceps', 'chest'], 'barbell', { ratio: 0.4, level: 2,
    steps: ['Lie on a bench and grip the bar shoulder-width apart.', 'Lower to your lower chest, elbows close to your body.', 'Press back up.'],
    tip: 'Shoulder-width is close enough. Too narrow hurts the wrists.' });
  add('cable_pushdown', 'Cable Pushdown', ['triceps'], 'machines', { ...ISO, ratio: 0.2,
    steps: ['Attach a rope or bar to a high cable.', 'Elbows at your sides, push down until your arms are straight.', 'Let it rise slowly to about chest height.'],
    tip: 'Keep your elbows still.' });
  add('band_pushdown', 'Band Pushdown', ['triceps'], 'bands', { ...BAND, ...ISO,
    steps: ['Anchor the band high and hold it with both hands.', 'Elbows at your sides, push down until your arms are straight.', 'Return slowly.'],
    tip: 'Squeeze at the bottom of each rep.' });

  /* ---------- Forearms ---------- */
  add('db_wrist_curl', 'Wrist Curl', ['forearms'], 'dumbbells', { ...ISO, ratio: 0.05,
    steps: ['Sit with your forearms on your thighs, wrists over your knees, palms up.', 'Curl the dumbbells up using only your wrists.', 'Lower slowly.'],
    tip: 'Small movement, high reps.' });
  add('farmer_carry', 'Farmer’s Carry', ['forearms', 'traps'], 'dumbbells', { ratio: 0.3, unit: 'sec',
    steps: ['Pick up heavy dumbbells, one in each hand.', 'Stand tall and walk with short, steady steps.', 'Keep going for the target time, then set them down carefully.'],
    tip: 'Shoulders back, don’t let the weights pull you forward.' });
  add('dead_hang', 'Dead Hang', ['forearms', 'lats'], 'pullupbar', { ...BW, ...ISO, unit: 'sec',
    steps: ['Grab the bar with an overhand grip.', 'Hang with straight arms and relaxed shoulders.', 'Hold for the target time.'],
    tip: 'Great for grip strength.' });
  add('bb_reverse_curl', 'Reverse Barbell Curl', ['forearms', 'biceps'], 'barbell', { ...ISO, ratio: 0.15, min: 20,
    steps: ['Hold the bar with an overhand grip.', 'Curl it up keeping your wrists straight.', 'Lower slowly.'],
    tip: 'Use less weight than a normal curl.' });

  /* ---------- Abs & core ---------- */
  add('plank', 'Plank', ['abs'], 'bodyweight', { ...BW, ...ISO, unit: 'sec',
    steps: ['Rest on your forearms and toes, elbows under your shoulders.', 'Make a straight line from head to heels and squeeze your glutes.', 'Hold, breathing steadily.'],
    tip: 'Stop when your hips start to sag.' });
  add('crunch', 'Crunch', ['abs'], 'bodyweight', { ...BW, ...ISO, harder: 'bicycle_crunch',
    steps: ['Lie on your back, knees bent, hands lightly behind your head.', 'Curl your shoulders off the floor by tightening your abs.', 'Lower slowly.'],
    tip: 'Don’t pull on your neck.' });
  add('dead_bug', 'Dead Bug', ['abs'], 'bodyweight', { ...BW, ...ISO, harder: 'leg_raise',
    steps: ['Lie on your back, arms up, knees bent at 90° over your hips.', 'Lower one arm and the opposite leg toward the floor.', 'Return and switch sides. Each side counts as one rep.'],
    tip: 'Press your lower back into the floor the whole time.' });
  add('bicycle_crunch', 'Bicycle Crunch', ['abs'], 'bodyweight', { ...BW, ...ISO,
    steps: ['Lie on your back, hands behind your head, legs raised.', 'Bring one elbow toward the opposite knee while straightening the other leg.', 'Alternate sides. Each side counts as one rep.'],
    tip: 'Slow and controlled beats fast.' });
  add('leg_raise', 'Lying Leg Raise', ['abs'], 'bodyweight', { ...BW, ...ISO, level: 2,
    steps: ['Lie on your back with your legs straight and hands under your hips.', 'Raise your legs until they point at the ceiling.', 'Lower slowly without letting your back arch.'],
    tip: 'Bend your knees to make it easier.' });
  add('mountain_climber', 'Mountain Climbers', ['abs', 'shoulders', 'quads'], 'bodyweight', { ...BW, unit: 'sec',
    steps: ['Start at the top of a push-up.', 'Drive one knee toward your chest, then quickly switch legs.', 'Keep a steady pace for the target time.'],
    tip: 'Keep your hips low.' });
  add('russian_twist', 'Russian Twist', ['abs'], 'dumbbells', { ...ISO, ratio: 0.06, single: true,
    steps: ['Sit with knees bent, lean back slightly, holding a dumbbell.', 'Rotate your torso to bring the weight beside one hip.', 'Rotate to the other side. Each side counts as one rep.'],
    tip: 'Keep your feet on the floor if you need more balance.' });
  add('cable_crunch', 'Cable Crunch', ['abs'], 'machines', { ...ISO, ratio: 0.3,
    steps: ['Kneel below a high cable holding a rope beside your head.', 'Crunch down, bringing your elbows toward your thighs.', 'Return slowly.'],
    tip: 'Move from your abs, not your hips.' });
  add('hanging_knee_raise', 'Hanging Knee Raise', ['abs'], 'pullupbar', { ...BW, ...ISO, level: 2,
    steps: ['Hang from the bar with straight arms.', 'Raise your knees toward your chest.', 'Lower slowly without swinging.'],
    tip: 'Pause at the top for an extra challenge.' });
  add('pallof_press', 'Pallof Press', ['abs'], 'bands', { ...BAND, ...ISO,
    steps: ['Anchor a band at chest height and stand sideways to it.', 'Hold the band at your chest and press it straight out.', 'Resist the twist, then bring it back. Do both sides.'],
    tip: 'Stand farther from the anchor for more tension.' });

  /* ---------- Quads ---------- */
  add('bw_squat', 'Bodyweight Squat', ['quads', 'glutes'], 'bodyweight', { ...BW, harder: 'split_squat',
    steps: ['Stand with feet shoulder-width apart, toes slightly out.', 'Sit your hips back and down until your thighs are about parallel.', 'Push through your whole foot to stand.'],
    tip: 'Keep your chest up and knees tracking over your toes.' });
  add('bw_reverse_lunge', 'Reverse Lunge', ['quads', 'glutes'], 'bodyweight', { ...BW,
    steps: ['Stand tall and step one foot back.', 'Lower until both knees are bent about 90°.', 'Push through your front foot to return. Alternate legs.'],
    tip: 'Each leg counts as one rep.' });
  add('split_squat', 'Bulgarian Split Squat', ['quads', 'glutes'], 'bodyweight', { ...BW, level: 2,
    steps: ['Stand in front of a bench with your back foot resting on it.', 'Lower straight down until your front thigh is parallel.', 'Push up through your front foot. Do all reps, then switch.'],
    tip: 'Hold dumbbells once this gets easy.' });
  add('wall_sit', 'Wall Sit', ['quads'], 'bodyweight', { ...BW, ...ISO, unit: 'sec',
    steps: ['Lean your back against a wall.', 'Slide down until your knees are bent about 90°.', 'Hold for the target time.'],
    tip: 'Keep your weight in your heels.' });
  add('goblet_squat', 'Goblet Squat', ['quads', 'glutes'], 'dumbbells', { ratio: 0.2, single: true,
    steps: ['Hold one dumbbell vertically against your chest.', 'Squat down between your knees, chest up.', 'Drive back up to standing.'],
    tip: 'One of the best squats for learning good form.' });
  add('db_lunge', 'Dumbbell Reverse Lunge', ['quads', 'glutes'], 'dumbbells', { ratio: 0.1,
    steps: ['Hold dumbbells at your sides.', 'Step back and lower until both knees are at 90°.', 'Return to standing and alternate legs.'],
    tip: 'Each leg counts as one rep.' });
  add('db_step_up', 'Dumbbell Step-Up', ['quads', 'glutes'], 'dumbbells', { ratio: 0.1,
    steps: ['Stand facing a sturdy box or bench, dumbbells at your sides.', 'Step up and drive through your front heel to stand on top.', 'Step down slowly and alternate legs.'],
    tip: 'Don’t push off your back foot.' });
  add('bb_squat', 'Barbell Back Squat', ['quads', 'glutes', 'lowerback'], 'barbell', { ratio: 0.6, level: 2,
    steps: ['Set the bar on your upper back and step out of the rack.', 'Brace your core and squat down until your thighs are about parallel.', 'Drive up through your feet.'],
    tip: 'Always use the safety bars in the rack.' });
  add('leg_press', 'Leg Press', ['quads', 'glutes'], 'machines', { ratio: 1.0,
    steps: ['Sit with your feet shoulder-width on the platform.', 'Release the safeties and lower until your knees are at about 90°.', 'Press back up without locking your knees.'],
    tip: 'Keep your lower back on the pad.' });
  add('leg_extension', 'Leg Extension', ['quads'], 'machines', { ...ISO, ratio: 0.3,
    steps: ['Sit with the pad on your lower shins.', 'Straighten your legs until they’re fully extended.', 'Lower slowly.'],
    tip: 'Pause and squeeze at the top.' });
  add('band_squat', 'Banded Squat', ['quads', 'glutes'], 'bands', { ...BAND,
    steps: ['Stand on the band and hold the ends at your shoulders.', 'Squat down until your thighs are about parallel.', 'Stand up against the band.'],
    tip: 'Wider stance on the band = more tension.' });

  /* ---------- Hamstrings ---------- */
  add('db_rdl', 'Dumbbell Romanian Deadlift', ['hamstrings', 'glutes', 'lowerback'], 'dumbbells', { ratio: 0.2,
    steps: ['Hold dumbbells in front of your thighs.', 'Push your hips back with a slight knee bend, sliding the weights down your legs.', 'When you feel a hamstring stretch, squeeze your glutes to stand.'],
    tip: 'Keep your back flat. Stop when your back starts to round.' });
  add('bb_rdl', 'Barbell Romanian Deadlift', ['hamstrings', 'glutes', 'lowerback'], 'barbell', { ratio: 0.5, level: 2,
    steps: ['Hold the bar at hip height.', 'Hinge at the hips, sliding the bar down your thighs.', 'Stand back up by driving your hips forward.'],
    tip: 'The bar should stay close to your legs.' });
  add('bb_deadlift', 'Barbell Deadlift', ['hamstrings', 'glutes', 'lowerback'], 'barbell', { ratio: 0.7, level: 2,
    steps: ['Stand with the bar over your mid-foot and grip it just outside your knees.', 'Brace, flatten your back, and push the floor away to stand up.', 'Lower the bar by pushing your hips back.'],
    tip: 'Learn the form with light weight first.' });
  add('leg_curl', 'Machine Leg Curl', ['hamstrings'], 'machines', { ...ISO, ratio: 0.28,
    steps: ['Set the pad just above your heels.', 'Curl your heels toward your glutes.', 'Return slowly.'],
    tip: 'Control the way back. Don’t let it drop.' });
  add('single_leg_reach', 'Single-Leg Reach', ['hamstrings', 'glutes'], 'bodyweight', { ...BW,
    steps: ['Stand on one leg with a soft knee.', 'Hinge forward, reaching toward the floor while your other leg extends back.', 'Squeeze your glute to stand. Do all reps, then switch.'],
    tip: 'Hold a wall for balance if needed.' });
  add('band_good_morning', 'Band Good Morning', ['hamstrings', 'lowerback'], 'bands', { ...BAND,
    steps: ['Stand on the band and loop it behind your neck/upper back.', 'Hinge forward at your hips with a flat back.', 'Stand back up by driving your hips forward.'],
    tip: 'Soft knees, flat back.' });

  /* ---------- Glutes ---------- */
  add('glute_bridge', 'Glute Bridge', ['glutes', 'hamstrings'], 'bodyweight', { ...BW, harder: 'single_leg_bridge',
    steps: ['Lie on your back, knees bent, feet flat.', 'Drive through your heels to lift your hips until your body is straight.', 'Squeeze at the top, then lower.'],
    tip: 'Push through your heels, not your toes.' });
  add('single_leg_bridge', 'Single-Leg Glute Bridge', ['glutes', 'hamstrings'], 'bodyweight', { ...BW, level: 2,
    steps: ['Lie on your back with one foot flat and the other leg straight.', 'Drive through your planted heel to lift your hips.', 'Lower slowly. Do all reps, then switch.'],
    tip: 'Keep your hips level.' });
  add('hip_thrust', 'Barbell Hip Thrust', ['glutes', 'hamstrings'], 'barbell', { ratio: 0.55, level: 2,
    steps: ['Sit with your upper back on a bench and the bar over your hips (use a pad).', 'Drive through your heels to raise your hips until level.', 'Lower slowly.'],
    tip: 'Tuck your chin and look forward.' });
  add('db_hip_thrust', 'Dumbbell Hip Thrust', ['glutes', 'hamstrings'], 'dumbbells', { ratio: 0.25, single: true,
    steps: ['Sit with your upper back on a bench, dumbbell on your hips.', 'Drive your hips up until your body is level.', 'Squeeze, then lower.'],
    tip: 'Pause one second at the top.' });
  add('band_kickback', 'Band Glute Kickback', ['glutes'], 'bands', { ...BAND, ...ISO,
    steps: ['Loop a band around your feet and get on your hands and knees.', 'Kick one leg back and up, squeezing your glute.', 'Return slowly. Do all reps, then switch.'],
    tip: 'Don’t arch your lower back.' });
  add('cable_kickback', 'Cable Kickback', ['glutes'], 'machines', { ...ISO, ratio: 0.1,
    steps: ['Attach an ankle strap to a low cable.', 'Holding the machine, kick your leg straight back.', 'Return slowly. Do all reps, then switch.'],
    tip: 'Keep your torso still.' });

  /* ---------- Calves ---------- */
  add('calf_raise', 'Standing Calf Raise', ['calves'], 'bodyweight', { ...BW, ...ISO, harder: 'single_calf_raise',
    steps: ['Stand on the edge of a step with your heels hanging off.', 'Rise up onto your toes as high as you can.', 'Lower your heels below the step for a stretch.'],
    tip: 'Hold something for balance.' });
  add('single_calf_raise', 'Single-Leg Calf Raise', ['calves'], 'bodyweight', { ...BW, ...ISO, level: 2,
    steps: ['Stand on one foot on the edge of a step.', 'Rise onto your toes.', 'Lower slowly. Do all reps, then switch.'],
    tip: 'Full range of motion matters most.' });
  add('db_calf_raise', 'Dumbbell Calf Raise', ['calves'], 'dumbbells', { ...ISO, ratio: 0.15,
    steps: ['Hold dumbbells at your sides, standing on a step.', 'Rise onto your toes.', 'Lower slowly for a full stretch.'],
    tip: 'Pause at the top of each rep.' });
  add('machine_calf_raise', 'Machine Calf Raise', ['calves'], 'machines', { ...ISO, ratio: 0.5,
    steps: ['Set up in the calf raise machine with the balls of your feet on the platform.', 'Rise as high as you can.', 'Lower all the way down.'],
    tip: 'Slow on the way down.' });

  /* Built-ins plus the user's own exercises and renames.
   * The list and lookup objects keep the same identity so other files can hold on to them. */
  const BUILTIN = list.slice();
  const byId = {};
  const DEFAULT_RATIO = { dumbbells: 0.1, barbell: 0.3, machines: 0.25, bands: 0, bodyweight: 0, pullupbar: 0 };

  function sync(state) {
    const edits = (state && state.exerciseEdits) || {};
    const custom = (state && state.customExercises) || [];
    list.length = 0;
    Object.keys(byId).forEach(k => delete byId[k]);
    BUILTIN.forEach(b => {
      const e = edits[b.id];
      const ex = e ? Object.assign({}, b, e.name ? { name: e.name } : null, e.muscles && e.muscles.length ? { muscles: e.muscles.slice() } : null, { edited: true }) : b;
      list.push(ex); byId[ex.id] = ex;
    });
    custom.forEach(c => {
      const ex = Object.assign({
        type: 'compound', level: 1, load: 'weighted', unit: 'reps', single: false, harder: null, min: null, tip: ''
      }, c, {
        custom: true,
        ratio: DEFAULT_RATIO[c.equipment] || 0,
        steps: Array.isArray(c.steps) ? c.steps : []
      });
      byId[ex.id] = ex;               // archived ones stay findable for history
      if (!c.archived) list.push(ex);
    });
  }

  sync(null);
  window.EXERCISES = list;
  window.EXERCISE_BY_ID = byId;
  window.Library = { sync, builtin: id => BUILTIN.find(b => b.id === id) || null };
})();
