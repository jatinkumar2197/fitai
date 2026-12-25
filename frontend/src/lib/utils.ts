import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: Date | string): string {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(
    typeof date === 'string' ? new Date(date) : date
  )
}

export function getTodayString(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export const DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export const MOTIVATIONAL_QUOTES = [
  { text: "The body achieves what the mind believes.", author: "Napoleon Hill" },
  { text: "Take care of your body. It's the only place you have to live.", author: "Jim Rohn" },
  { text: "Fitness is not about being better than someone else. It's about being better than you used to be.", author: "Khloe Kardashian" },
  { text: "The only bad workout is the one that didn't happen.", author: "Unknown" },
  { text: "Your body can stand almost anything. It's your mind that you have to convince.", author: "Unknown" },
  { text: "Success is usually the culmination of controlling failure.", author: "Sylvester Stallone" },
  { text: "Don't stop when you're tired. Stop when you're done.", author: "Unknown" },
  { text: "Train insane or remain the same.", author: "Jillian Michaels" },
  { text: "The harder you work for something, the greater you'll feel when you achieve it.", author: "Unknown" },
  { text: "Push yourself because no one else is going to do it for you.", author: "Unknown" },
]

export function getTodayQuote(): { text: string; author: string } {
  const dayIndex = new Date().getDay()
  return MOTIVATIONAL_QUOTES[dayIndex % MOTIVATIONAL_QUOTES.length]
}

export const EXERCISES_LIBRARY = [
  { name: 'Push-ups', muscle: 'Chest, Triceps, Shoulders', level: 'Beginner', equipment: 'None', sets: '3', reps: '10-15', description: 'Classic bodyweight push-up. Keep body straight, lower chest to floor.' },
  { name: 'Squats', muscle: 'Quads, Glutes, Hamstrings', level: 'Beginner', equipment: 'None', sets: '3', reps: '15-20', description: 'Stand feet shoulder-width, lower hips back and down, keep chest up.' },
  { name: 'Pull-ups', muscle: 'Back, Biceps', level: 'Intermediate', equipment: 'Pull-up bar', sets: '3', reps: '5-10', description: 'Hang from bar with overhand grip, pull chest to bar.' },
  { name: 'Plank', muscle: 'Core, Shoulders', level: 'Beginner', equipment: 'None', sets: '3', reps: '30-60s', description: 'Forearm plank — keep body in straight line from head to heels.' },
  { name: 'Burpees', muscle: 'Full Body', level: 'Intermediate', equipment: 'None', sets: '3', reps: '10-15', description: 'Drop to pushup, jump feet to hands, explosively jump up with arms overhead.' },
  { name: 'Lunges', muscle: 'Quads, Glutes, Hamstrings', level: 'Beginner', equipment: 'None', sets: '3', reps: '12 each leg', description: 'Step forward, lower back knee toward floor, keep front knee over ankle.' },
  { name: 'Dumbbell Bicep Curls', muscle: 'Biceps', level: 'Beginner', equipment: 'Dumbbells', sets: '3', reps: '12-15', description: 'Stand with dumbbells, curl up keeping elbows stationary at sides.' },
  { name: 'Tricep Dips', muscle: 'Triceps, Chest', level: 'Beginner', equipment: 'Chair/Bench', sets: '3', reps: '10-15', description: 'Hands on chair behind you, lower body by bending elbows, press back up.' },
  { name: 'Mountain Climbers', muscle: 'Core, Shoulders, Legs', level: 'Intermediate', equipment: 'None', sets: '3', reps: '30s', description: 'Plank position, alternate driving knees to chest quickly.' },
  { name: 'Jump Rope', muscle: 'Full Body, Cardio', level: 'Beginner', equipment: 'Jump rope', sets: '1', reps: '10 min', description: 'Continuous jumping. Great for cardio and coordination.' },
  { name: 'Deadlift', muscle: 'Back, Glutes, Hamstrings', level: 'Advanced', equipment: 'Barbell', sets: '4', reps: '5-8', description: 'Hip hinge movement. Keep back straight, drive through heels to stand.' },
  { name: 'Bench Press', muscle: 'Chest, Triceps, Shoulders', level: 'Intermediate', equipment: 'Barbell + Bench', sets: '4', reps: '8-12', description: 'Lie on bench, lower bar to chest, press up to full extension.' },
  { name: 'Overhead Press', muscle: 'Shoulders, Triceps', level: 'Intermediate', equipment: 'Dumbbells/Barbell', sets: '3', reps: '8-12', description: 'Press weight overhead from shoulder height to full extension.' },
  { name: 'Russian Twists', muscle: 'Obliques, Core', level: 'Beginner', equipment: 'None', sets: '3', reps: '20 total', description: 'Seated, lean back, twist side to side. Add weight for challenge.' },
  { name: 'Jumping Jacks', muscle: 'Full Body, Cardio', level: 'Beginner', equipment: 'None', sets: '1', reps: '3 min', description: 'Classic cardio warm-up. Jump with arms and legs wide.' },
  {"name": "Wall Push-ups", "muscle": "Chest, Triceps", "level": "Beginner", "equipment": "Wall", "sets": "2", "reps": "8-12", "description": "Face the wall with palms at shoulder height. Bend the elbows to bring your chest closer, then press away."},
  {"name": "Incline Push-ups", "muscle": "Chest, Triceps", "level": "Beginner", "equipment": "Fixed bench", "sets": "2", "reps": "6-10", "description": "Place hands on a stable bench and lower your chest while keeping your trunk aligned."},
  {"name": "Dumbbell Floor Press", "muscle": "Chest, Triceps", "level": "Beginner", "equipment": "Dumbbells", "sets": "2", "reps": "8-10", "description": "Lie on your back with knees bent. Press upward and lower until your upper arms touch the floor gently."},
  {"name": "Band Chest Press", "muscle": "Chest, Triceps", "level": "Beginner", "equipment": "Resistance band", "sets": "2", "reps": "8-12", "description": "Loop a light band around your upper back and press the handles forward with level wrists."},
  {"name": "Wall Slides", "muscle": "Shoulders, Back", "level": "Beginner", "equipment": "Wall", "sets": "2", "reps": "6-10", "description": "Stand with your back against the wall and slide your arms upward through a comfortable range."},
  {"name": "Lateral Raises", "muscle": "Shoulders", "level": "Beginner", "equipment": "Dumbbells", "sets": "2", "reps": "8-10", "description": "Raise light weights out to the sides with soft elbows, stopping at shoulder height."},
  {"name": "Band Pull-Aparts", "muscle": "Back, Shoulders", "level": "Beginner", "equipment": "Resistance band", "sets": "2", "reps": "8-12", "description": "With arms forward and palms down, draw the band apart without shrugging."},
  {"name": "Seated Band Row", "muscle": "Back, Biceps", "level": "Beginner", "equipment": "Resistance band", "sets": "2", "reps": "8-12", "description": "Sit upright facing a secure low anchor and pull the handles toward your waist."},
  {"name": "Supported One-Arm Row", "muscle": "Back, Biceps", "level": "Beginner", "equipment": "Dumbbell", "sets": "2", "reps": "8 each side", "description": "Brace one hand on a stable bench. Draw the opposite elbow toward your hip and lower slowly."},
  {"name": "Hammer Curls", "muscle": "Biceps", "level": "Beginner", "equipment": "Dumbbells", "sets": "2", "reps": "8-12", "description": "Keep palms facing inward and curl the weights with your elbows close to your sides."},
  {"name": "Band Curls", "muscle": "Biceps", "level": "Beginner", "equipment": "Resistance band", "sets": "2", "reps": "8-12", "description": "Stand on the center of the band and bend your elbows without swinging your torso."},
  {"name": "Triceps Kickbacks", "muscle": "Triceps", "level": "Beginner", "equipment": "Dumbbells", "sets": "2", "reps": "8 each side", "description": "Hinge forward, keep your upper arms still and extend your elbows slowly."},
  {"name": "Cable Pushdowns", "muscle": "Triceps", "level": "Beginner", "equipment": "Cable machine", "sets": "2", "reps": "8-12", "description": "Keep elbows at your sides. Push the bar down and let it rise under control."},
  {"name": "Chair Squats", "muscle": "Quads, Glutes", "level": "Beginner", "equipment": "Stable chair", "sets": "2", "reps": "8-12", "description": "Reach your hips back, touch the seat gently and stand with your whole foot grounded."},
  {"name": "Wall Sit", "muscle": "Quads, Glutes", "level": "Beginner", "equipment": "Wall", "sets": "2", "reps": "15-25 s", "description": "Slide down the wall a short distance and hold while breathing evenly."},
  {"name": "Reverse Lunges", "muscle": "Quads, Glutes", "level": "Beginner", "equipment": "None", "sets": "2", "reps": "6 each leg", "description": "Step back and lower both knees slightly. Press through the front foot to stand."},
  {"name": "Step-ups", "muscle": "Quads, Glutes", "level": "Beginner", "equipment": "Low step", "sets": "2", "reps": "8 each leg", "description": "Place your entire foot on a low step and stand up onto it. Lower with control."},
  {"name": "Standing Calf Raises", "muscle": "Calves", "level": "Beginner", "equipment": "Wall", "sets": "2", "reps": "10-15", "description": "Use the wall for balance, lift your heels and slowly return them to the floor."},
  {"name": "Glute Bridges", "muscle": "Glutes, Hamstrings", "level": "Beginner", "equipment": "None", "sets": "2", "reps": "8-12", "description": "Lie with knees bent. Lift hips until shoulders, hips and knees align without arching your back."},
  {"name": "Side-Lying Leg Raises", "muscle": "Glutes", "level": "Beginner", "equipment": "None", "sets": "2", "reps": "8 each side", "description": "Lie on your side and raise the upper leg slightly without rolling your hips back."},
  {"name": "Clamshells", "muscle": "Glutes", "level": "Beginner", "equipment": "None", "sets": "2", "reps": "8 each side", "description": "Lie on your side with knees bent and feet together. Open the upper knee while keeping hips stacked."},
  {"name": "Standing Hamstring Curls", "muscle": "Hamstrings", "level": "Beginner", "equipment": "Stable chair", "sets": "2", "reps": "8 each leg", "description": "Hold the chair for balance. Bend one knee to lift the heel behind you without moving the thigh."},
  {"name": "Bird Dog", "muscle": "Core, Back", "level": "Beginner", "equipment": "None", "sets": "2", "reps": "6 each side", "description": "From hands and knees, reach one arm and the opposite leg out while keeping hips level."},
  {"name": "Dead Bug", "muscle": "Core", "level": "Beginner", "equipment": "None", "sets": "2", "reps": "6 each side", "description": "Lie on your back with knees raised and bent. Lower one heel and the opposite arm without lifting your lower back."},
  {"name": "Kneeling Side Plank", "muscle": "Core, Shoulders", "level": "Beginner", "equipment": "None", "sets": "2", "reps": "10-20 s", "description": "Support yourself on one forearm and bent knees. Lift your hips to line up knees, hips and shoulders."},
  {"name": "Heel Taps", "muscle": "Core", "level": "Beginner", "equipment": "None", "sets": "2", "reps": "8 each side", "description": "Lie on your back, knees raised and bent. Lower alternating heels to the floor while keeping the pelvis steady."},
  {"name": "Standing Knee Lifts", "muscle": "Core, Cardio", "level": "Beginner", "equipment": "None", "sets": "2", "reps": "20 s", "description": "Stand tall and lift one knee at a time, keeping the movement controlled."},
  {"name": "March in Place", "muscle": "Cardio, Full Body", "level": "Beginner", "equipment": "None", "sets": "2", "reps": "1 min", "description": "Alternate lifting your feet with relaxed arm swings at a comfortable pace."},
  {"name": "Step Jacks", "muscle": "Cardio, Full Body", "level": "Beginner", "equipment": "None", "sets": "2", "reps": "30 s", "description": "Step one foot sideways as your arms rise, then return to center and switch sides."},
  {"name": "Side Steps", "muscle": "Cardio, Glutes", "level": "Beginner", "equipment": "None", "sets": "2", "reps": "30 s", "description": "Take two steps to each side with soft knees, keeping feet parallel."},
  {"name": "Stationary Cycling", "muscle": "Cardio, Quads", "level": "Beginner", "equipment": "Exercise bike", "sets": "2", "reps": "5 min", "description": "Set a comfortable seat height and pedal steadily with light resistance."},
  {"name": "Farmer Carry", "muscle": "Full Body, Core", "level": "Beginner", "equipment": "Dumbbells", "sets": "2", "reps": "20 s", "description": "Walk slowly on a clear path holding equal light weights at your sides with shoulders relaxed."},
  {"name": "Suitcase Carry", "muscle": "Core, Back", "level": "Beginner", "equipment": "Dumbbell", "sets": "2", "reps": "15 s each side", "description": "Carry a light weight on one side, walking upright without leaning toward the load."},
  {"name": "Seated Knee Extensions", "muscle": "Quads", "level": "Beginner", "equipment": "Stable chair", "sets": "2", "reps": "8 each leg", "description": "Sit tall and gently straighten one knee. Pause briefly before lowering the foot."},
  {"name": "Standing Hip Extensions", "muscle": "Glutes, Hamstrings", "level": "Beginner", "equipment": "Stable chair", "sets": "2", "reps": "8 each leg", "description": "Hold the chair and move one leg back slightly without arching your lower back."},
]
