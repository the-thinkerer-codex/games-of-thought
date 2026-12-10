// Short Python lessons for turning a model into a simulation. All code here is original to this app.
export interface Lesson { id: string; title: string; idea: string; tasks: string[]; code: string; expect?: string }
export const lessons: Lesson[] = [
  { id: 'doubling', title: '1. Names, numbers and doubling', idea: 'A variable is a name for a number. A model starts by naming its quantities. Here a coin is doubled each day, and you ask how long until it passes a million.',
    tasks: ['Run it. Does the answer match what you expected?', 'Change growth to 1.5. Predict the new answer before you run.', 'Add a line that prints how many days it takes to pass a billion.'],
    code: `amount = 1.0      # the starting amount
growth = 2.0      # multiplied each day
days = 0

while amount < 1_000_000:
    amount = amount * growth
    days = days + 1

print("Days to pass a million:", days)
print("Amount then:", amount)
`, expect: 'Days to pass a million: 20' },
  { id: 'loops', title: '2. Loops and compound growth', idea: 'A loop repeats a rule. Most simulations are one rule repeated many times. Here money earns interest, and you keep a list of each year to plot.',
    tasks: ['Run it and read the plot. Is it a straight line?', 'Change rate to 0.10. How much faster does it grow?', 'Add a second series, "no interest", that stays at the starting amount.'],
    code: `def simulate():
    money = 100.0
    rate = 0.05          # 5% a year
    years = list(range(0, 41))
    history = [money]
    for _ in years[1:]:
        money = money * (1 + rate)
        history.append(money)
    return {"x": years, "series": {"with interest": history}, "xlabel": "year", "ylabel": "money"}
`, expect: '' },
  { id: 'cooling', title: '3. A rate of change: Newton cooling', idea: 'Many models say “how fast it changes depends on how it is now”. Euler’s method turns that into steps: new = old + rate × dt. Here a hot drink cools toward the room.',
    tasks: ['Run it, then halve dt. Does the curve change? A model that changes a lot is a sign the step is too big.', 'Change k, the cooling rate, and describe the effect.', 'Compare with the exact answer: Troom + (T0 − Troom)·exp(−k·t). Add it as a second series.'],
    code: `import math

def simulate():
    T, Troom, k = 90.0, 20.0, 0.07     # degrees C, degrees C, per minute
    dt, steps = 1.0, 60                 # minutes
    t = 0.0
    xs, ys = [t], [T]
    for _ in range(steps):
        rate = -k * (T - Troom)         # how fast it changes now
        T = T + rate * dt               # Euler step
        t = t + dt
        xs.append(t); ys.append(T)
    return {"x": xs, "series": {"temperature": ys}, "xlabel": "minutes", "ylabel": "temperature (C)"}
`, expect: '' },
  { id: 'walk', title: '4. Chance: a random walk', idea: 'Randomness needs a seed to be repeatable. Seeding makes your result reproducible, so someone else can check it. Averaging many walks reveals what chance alone produces.',
    tasks: ['Run it twice. Why is the result identical?', 'Change the seed. Now what changes?', 'Run 200 walkers and plot the average distance from the start. Does it grow like the square root of time?'],
    code: `import random

def simulate():
    random.seed(1)
    pos, xs, ys = 0, [0], [0]
    for step in range(1, 201):
        pos += random.choice([-1, 1])
        xs.append(step); ys.append(pos)
    return {"x": xs, "series": {"position": ys}, "xlabel": "step", "ylabel": "position"}
`, expect: '' },
  { id: 'predprey', title: '5. Two things pushing on each other', idea: 'Predators and prey: each one’s rate of change depends on the other. Two coupled equations, one Euler step. Compute both rates from the old values before updating either.',
    tasks: ['Run it. Why do the two curves chase each other?', 'Try dt = 0.1 instead of 0.01 and watch the numerics misbehave. Why?', 'Add a limit to prey growth (a carrying capacity) and describe what changes.'],
    code: `def simulate():
    prey, pred = 10.0, 5.0
    a, b, c, d = 1.1, 0.4, 0.4, 0.1    # growth, being eaten, dying, gain from eating
    dt, steps = 0.01, 3000
    xs, p, q = [0.0], [prey], [pred]
    for i in range(1, steps + 1):
        dprey = a * prey - b * prey * pred
        dpred = -c * pred + d * prey * pred
        prey, pred = prey + dprey * dt, pred + dpred * dt
        if i % 10 == 0:
            xs.append(i * dt); p.append(prey); q.append(pred)
    return {"x": xs, "series": {"prey": p, "predators": q}, "xlabel": "time", "ylabel": "population"}
`, expect: '' },
  { id: 'mine', title: '6. Your own model', idea: 'Fill in the formal model card for your phenomenon, press “Make Python from my card”, and it appears here. Change anything you like. Then ask: what would show my model is wrong?',
    tasks: ['Run the code made from your card.', 'Change one parameter at a time and write down what you notice.', 'Find a real measurement to compare against.'],
    code: `# Write simulate() to return {"x": [...], "series": {"name": [...]}, "xlabel": "...", "ylabel": "..."}
def simulate():
    x = [0, 1, 2, 3]
    return {"x": x, "series": {"y": [v * v for v in x]}, "xlabel": "x", "ylabel": "x squared"}
`, expect: '' },
];
