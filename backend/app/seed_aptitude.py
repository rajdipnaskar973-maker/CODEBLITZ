"""Generate and seed 2,000+ R.S. Aggarwal-style Quantitative Aptitude MCQ questions."""

from math import gcd
import random
from sqlalchemy import func, select

from app.core.database import Base, SessionLocal, engine
from app.models import Question, Topic


def _unique_options(correct: str, candidates: list[str], rng: random.Random) -> list[str]:
    opts = [correct]
    for c in candidates:
        if c != correct and c not in opts:
            opts.append(c)
        if len(opts) == 4:
            break
    while len(opts) < 4:
        opts.append(f"{len(opts) + 17}")
    rng.shuffle(opts)
    return opts


def generate_rs_aggarwal_questions(topics_by_name: dict[str, Topic]) -> list[Question]:
    rng = random.Random(2026)
    questions: list[Question] = []

    # 1. Percentages (170)
    t_id = topics_by_name["Percentages"].id
    for i in range(170):
        pct = [10, 12, 15, 20, 25, 30, 35, 40, 45, 50, 60, 75, 80][i % 13]
        base = 120 + (i * 20)
        ans = (pct * base) // 100
        if (pct * base) % 100 != 0:
            ans_val = round((pct * base) / 100, 2)
            ans_str = f"{ans_val:g}"
            cands = [f"{ans_val + 12:g}", f"{max(1, ans_val - 10):g}", f"{ans_val + 25:g}"]
        else:
            ans_str = str(ans)
            cands = [str(ans + 15), str(max(1, ans - 12)), str(ans + 30)]
        questions.append(
            Question(
                topic_id=t_id,
                round_type="aptitude",
                difficulty="easy" if i % 3 == 0 else ("medium" if i % 3 == 1 else "hard"),
                prompt=f"What is {pct}% of {base}?",
                options_json=_unique_options(ans_str, cands, rng),
                correct_answer=ans_str,
                explanation=f"({pct} / 100) * {base} = {ans_str}.",
                marks=1,
            )
        )

    # 2. Profit & Loss (170)
    t_id = topics_by_name["Profit & Loss"].id
    for i in range(170):
        cp = 400 + (i * 25)
        gain_pct = [10, 12, 15, 20, 25, 30][i % 6]
        sp = cp + (cp * gain_pct) // 100
        ans_str = f"Rs. {sp}"
        cands = [f"Rs. {sp + 40}", f"Rs. {sp - 35}", f"Rs. {sp + 75}"]
        questions.append(
            Question(
                topic_id=t_id,
                round_type="aptitude",
                difficulty="easy" if i % 3 == 0 else "medium",
                prompt=f"An article is bought for Rs. {cp} and sold at a profit of {gain_pct}%. Find the selling price.",
                options_json=_unique_options(ans_str, cands, rng),
                correct_answer=ans_str,
                explanation=f"SP = CP * (1 + {gain_pct}/100) = {cp} * {100 + gain_pct}/100 = Rs. {sp}.",
                marks=1,
            )
        )

    # 3. Ratio & Proportion (170)
    t_id = topics_by_name["Ratio & Proportion"].id
    for i in range(170):
        a = 2 + (i % 7)
        b = 3 + ((i * 2) % 9)
        mult = 15 + (i * 3)
        total = (a + b) * mult
        share_a = a * mult
        ans_str = f"Rs. {share_a}"
        cands = [f"Rs. {b * mult}", f"Rs. {share_a + mult}", f"Rs. {max(10, share_a - mult)}"]
        questions.append(
            Question(
                topic_id=t_id,
                round_type="aptitude",
                difficulty="medium" if i % 2 == 0 else "easy",
                prompt=f"Rs. {total} is divided between A and B in the ratio {a}:{b}. What is A's share?",
                options_json=_unique_options(ans_str, cands, rng),
                correct_answer=ans_str,
                explanation=f"A's share = ({a} / ({a}+{b})) * {total} = Rs. {share_a}.",
                marks=1,
            )
        )

    # 4. Time & Work (170)
    t_id = topics_by_name["Time & Work"].id
    pairs = [(10, 15, 6), (12, 24, 8), (20, 30, 12), (15, 30, 10), (18, 36, 12), (6, 12, 4), (8, 24, 6), (14, 42, 10.5), (16, 48, 12), (9, 18, 6)]
    for i in range(170):
        scale = 1 + (i // len(pairs))
        a0, b0, ans0 = pairs[i % len(pairs)]
        a, b = a0 * scale, b0 * scale
        ans_val = ans0 * scale
        ans_str = f"{ans_val:g} days"
        cands = [f"{ans_val + 2:g} days", f"{max(1, ans_val - 2):g} days", f"{ans_val + 4:g} days"]
        questions.append(
            Question(
                topic_id=t_id,
                round_type="aptitude",
                difficulty="medium" if i % 3 else "hard",
                prompt=f"A can complete a piece of work in {a} days and B alone can complete it in {b} days. In how many days can both together finish the work?",
                options_json=_unique_options(ans_str, cands, rng),
                correct_answer=ans_str,
                explanation=f"Combined 1-day work = 1/{a} + 1/{b}. Total time = ({a}*{b})/({a}+{b}) = {ans_str}.",
                marks=1,
            )
        )

    # 5. Time, Speed & Distance (170)
    t_id = topics_by_name["Time, Speed & Distance"].id
    for i in range(170):
        speed_kmh = 36 + (i % 10) * 9  # multiple of 9 -> clean m/s or clean distance
        hours = 2 + (i % 6)
        dist = speed_kmh * hours
        ans_str = f"{dist} km"
        cands = [f"{dist + 18} km", f"{dist - 18} km", f"{dist + 36} km"]
        questions.append(
            Question(
                topic_id=t_id,
                round_type="aptitude",
                difficulty="easy" if i % 2 == 0 else "medium",
                prompt=f"A train travels at a uniform speed of {speed_kmh} km/hr for {hours} hours. What distance does it cover?",
                options_json=_unique_options(ans_str, cands, rng),
                correct_answer=ans_str,
                explanation=f"Distance = Speed * Time = {speed_kmh} * {hours} = {dist} km.",
                marks=1,
            )
        )

    # 6. Simple & Compound Interest (170)
    t_id = topics_by_name["Simple & Compound Interest"].id
    for i in range(170):
        p = 1000 + (i * 100)
        r = 5 + (i % 6) * 2
        t = 2 + (i % 4)
        si = (p * r * t) // 100
        ans_str = f"Rs. {si}"
        cands = [f"Rs. {si + 120}", f"Rs. {max(50, si - 80)}", f"Rs. {si + 250}"]
        questions.append(
            Question(
                topic_id=t_id,
                round_type="aptitude",
                difficulty="easy" if i % 3 == 0 else "medium",
                prompt=f"Find the simple interest on Rs. {p} at {r}% per annum for {t} years.",
                options_json=_unique_options(ans_str, cands, rng),
                correct_answer=ans_str,
                explanation=f"SI = (P * R * T) / 100 = ({p} * {r} * {t}) / 100 = Rs. {si}.",
                marks=1,
            )
        )

    # 7. Averages & Ages (170)
    t_id = topics_by_name["Averages & Ages"].id
    for i in range(170):
        count = 4 + (i % 5)
        start = 12 + i
        nums = [start + k * 2 for k in range(count)]
        avg = sum(nums) / count
        ans_str = f"{avg:g}"
        cands = [f"{avg + 2:g}", f"{avg - 2:g}", f"{avg + 4:g}"]
        questions.append(
            Question(
                topic_id=t_id,
                round_type="aptitude",
                difficulty="easy",
                prompt=f"Find the average of the numbers: {', '.join(map(str, nums))}.",
                options_json=_unique_options(ans_str, cands, rng),
                correct_answer=ans_str,
                explanation=f"Average = Sum / Count = {sum(nums)} / {count} = {ans_str}.",
                marks=1,
            )
        )

    # 8. Number System & HCF/LCM (170)
    t_id = topics_by_name["Number System & HCF/LCM"].id
    for i in range(170):
        g = 3 + (i % 9)
        m1 = 2 + (i % 5)
        m2 = m1 + 1 + (i % 4)
        while gcd(m1, m2) != 1:
            m2 += 1
        a, b = g * m1, g * m2
        lcm = (a * b) // g
        ans_str = str(lcm)
        cands = [str(lcm + g), str(max(g, lcm - g)), str(a * b)]
        questions.append(
            Question(
                topic_id=t_id,
                round_type="aptitude",
                difficulty="medium",
                prompt=f"Find the LCM of {a} and {b} (given their HCF is {g}).",
                options_json=_unique_options(ans_str, cands, rng),
                correct_answer=ans_str,
                explanation=f"LCM = ({a} * {b}) / HCF({g}) = {lcm}.",
                marks=1,
            )
        )

    # 9. Probability & Combinatorics (170)
    t_id = topics_by_name["Probability & Combinatorics"].id
    for i in range(170):
        red = 2 + (i % 6)
        blue = 3 + ((i * 2) % 7)
        green = 1 + (i % 4)
        total = red + blue + green
        d = gcd(red, total)
        ans_str = f"{red // d}/{total // d}"
        cands = [f"{blue // gcd(blue, total)}/{total // gcd(blue, total)}", f"1/{total}", f"{(red + 1) // gcd(red + 1, total + 1)}/{(total + 1) // gcd(red + 1, total + 1)}"]
        questions.append(
            Question(
                topic_id=t_id,
                round_type="aptitude",
                difficulty="medium" if i % 2 == 0 else "hard",
                prompt=f"A bag contains {red} red, {blue} blue, and {green} green balls. One ball is drawn at random. What is the probability that it is red?",
                options_json=_unique_options(ans_str, cands, rng),
                correct_answer=ans_str,
                explanation=f"P(Red) = {red} / ({red}+{blue}+{green}) = {red}/{total} = {ans_str}.",
                marks=1,
            )
        )

    # 10. Pipes & Cisterns (170)
    t_id = topics_by_name["Pipes & Cisterns"].id
    for i in range(170):
        scale = 1 + (i // 10)
        fill_hrs = (4 + (i % 5)) * scale
        empty_hrs = fill_hrs * 2
        ans_str = f"{empty_hrs} hours"
        cands = [f"{fill_hrs} hours", f"{empty_hrs + 4} hours", f"{max(2, empty_hrs - 4)} hours"]
        questions.append(
            Question(
                topic_id=t_id,
                round_type="aptitude",
                difficulty="medium",
                prompt=f"Pipe A can fill a tank in {fill_hrs} hours, while a leak Pipe B can empty the full tank in {empty_hrs} hours. If both are opened together, in how many hours will the tank be full?",
                options_json=_unique_options(ans_str, cands, rng),
                correct_answer=ans_str,
                explanation=f"Net 1-hour fill = 1/{fill_hrs} - 1/{empty_hrs} = 1/{empty_hrs}. Time = {empty_hrs} hours.",
                marks=1,
            )
        )

    # 11. Boats & Streams (170)
    t_id = topics_by_name["Boats & Streams"].id
    for i in range(170):
        boat = 10 + (i % 15)
        stream = 2 + (i % 5)
        hrs = 2 + (i % 4)
        downstream_dist = (boat + stream) * hrs
        ans_str = f"{downstream_dist} km"
        cands = [f"{(boat - stream) * hrs} km", f"{boat * hrs} km", f"{downstream_dist + 8} km"]
        questions.append(
            Question(
                topic_id=t_id,
                round_type="aptitude",
                difficulty="easy" if i % 2 == 0 else "medium",
                prompt=f"A boat's speed in still water is {boat} km/hr and the stream flows at {stream} km/hr. How far will it travel downstream in {hrs} hours?",
                options_json=_unique_options(ans_str, cands, rng),
                correct_answer=ans_str,
                explanation=f"Downstream speed = {boat} + {stream} = {boat + stream} km/hr. Distance = {boat + stream} * {hrs} = {downstream_dist} km.",
                marks=1,
            )
        )

    # 12. Mixtures & Alligation (170)
    t_id = topics_by_name["Mixtures & Alligation"].id
    for i in range(170):
        milk = 20 + (i % 10) * 5
        water = 10 + (i % 6) * 5
        added_water = 10 + (i % 4) * 5
        new_water = water + added_water
        g = gcd(milk, new_water)
        ans_str = f"{milk // g}:{new_water // g}"
        cands = [f"{new_water // g}:{milk // g}", f"{milk}:{water}", f"{(milk + 5) // gcd(milk + 5, new_water)}:{new_water // gcd(milk + 5, new_water)}"]
        questions.append(
            Question(
                topic_id=t_id,
                round_type="aptitude",
                difficulty="hard" if i % 3 == 0 else "medium",
                prompt=f"A mixture contains {milk} litres of milk and {water} litres of water. If {added_water} litres of water is added, what is the new ratio of milk to water?",
                options_json=_unique_options(ans_str, cands, rng),
                correct_answer=ans_str,
                explanation=f"New water = {water} + {added_water} = {new_water} L. Ratio = {milk}:{new_water} = {ans_str}.",
                marks=1,
            )
        )

    return questions


def seed_aptitude_bank() -> int:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        rs_topics = [
            ("Percentages", "Percentage increases, decreases, and fraction conversions (R.S. Aggarwal)."),
            ("Profit & Loss", "Cost price, selling price, discounts, and gain percentages."),
            ("Ratio & Proportion", "Sharing ratios, proportions, and partnership splits."),
            ("Time & Work", "Combined work rates, efficiency, and man-days problems."),
            ("Time, Speed & Distance", "Relative speed, trains, and average speed."),
            ("Simple & Compound Interest", "SI/CI calculations and rate-time problems."),
            ("Averages & Ages", "Mean calculations and age-ratio word problems."),
            ("Number System & HCF/LCM", "Divisibility, remainders, HCF, and LCM."),
            ("Probability & Combinatorics", "Dice, balls, cards, permutations, and combinations."),
            ("Pipes & Cisterns", "Inlet/outlet flow rates and tank fill times."),
            ("Boats & Streams", "Upstream and downstream speed calculations."),
            ("Mixtures & Alligation", "Concentration ratios and replacement mixtures."),
        ]

        topics_by_name: dict[str, Topic] = {}
        for name, desc in rs_topics:
            topic = db.scalar(select(Topic).where(Topic.name == name, Topic.round_type == "aptitude"))
            if topic is None:
                topic = Topic(round_type="aptitude", name=name, description=desc)
                db.add(topic)
                db.flush()
            topics_by_name[name] = topic

        existing_apt_count = db.scalar(
            select(func.count(Question.id)).where(Question.round_type == "aptitude")
        ) or 0

        if existing_apt_count >= 2000:
            print(f"Aptitude bank already has {existing_apt_count} questions.")
            return existing_apt_count

        generated = generate_rs_aggarwal_questions(topics_by_name)
        db.add_all(generated)
        db.commit()
        total = db.scalar(select(func.count(Question.id)).where(Question.round_type == "aptitude")) or 0
        print(f"Seeded {len(generated)} R.S. Aggarwal aptitude questions. Total aptitude questions: {total}")
        return total
    finally:
        db.close()


if __name__ == "__main__":
    seed_aptitude_bank()
