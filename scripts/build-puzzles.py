"""Filtert die Lichess-Puzzle-Datenbank (CC0) auf eine kleine Auswahl für Blunderland.
Aufruf: python3 scripts/build-puzzles.py <lichess_db_puzzle.csv.zst> public/data/puzzles.json"""
import csv, io, json, random, sys
import zstandard

THEMES = ["mateIn1", "mateIn2", "mateIn3", "fork", "pin", "skewer", "discoveredAttack",
          "hangingPiece", "sacrifice", "deflection", "attraction", "backRankMate",
          "promotion", "trappedPiece", "doubleCheck", "smotheredMate", "endgame"]
PER_THEME, BUCKETS = 120, [(500, 900), (900, 1200), (1200, 1500), (1500, 1800), (1800, 2100)]
DAILY = 400
random.seed(42)
res = {t: {b: [] for b in range(len(BUCKETS))} for t in THEMES}
seen = {t: {b: 0 for b in range(len(BUCKETS))} for t in THEMES}
daily, dseen = [], 0
cap = PER_THEME // len(BUCKETS)

with open(sys.argv[1], "rb") as f:
    r = csv.DictReader(io.TextIOWrapper(zstandard.ZstdDecompressor().stream_reader(f), encoding="utf-8"))
    for row in r:
        rating, pop, plays = int(row["Rating"]), int(row["Popularity"]), int(row["NbPlays"])
        if pop < 85 or plays < 500 or int(row["RatingDeviation"]) > 90:
            continue
        themes = row["Themes"].split()
        p = [row["PuzzleId"], row["FEN"], row["Moves"], rating, [t for t in themes if t in THEMES]]
        if 900 <= rating <= 1600 and pop >= 92 and plays >= 3000:
            dseen += 1
            if len(daily) < DAILY: daily.append(p)
            else:
                j = random.randrange(dseen)
                if j < DAILY: daily[j] = p
        for t in themes:
            if t not in res: continue
            for b, (lo, hi) in enumerate(BUCKETS):
                if lo <= rating < hi:
                    seen[t][b] += 1
                    lst = res[t][b]
                    if len(lst) < cap: lst.append(p)
                    else:
                        j = random.randrange(seen[t][b])
                        if j < cap: lst[j] = p

pool, byid = [], {}
def add(p):
    if p[0] not in byid:
        byid[p[0]] = len(pool); pool.append(p)
    return byid[p[0]]
themes = {t: sorted({add(p) for b in res[t].values() for p in b}, key=lambda i: pool[i][3]) for t in THEMES}
daily_idx = [add(p) for p in daily]
random.shuffle(daily_idx)
json.dump({"puzzles": pool, "themes": themes, "daily": daily_idx}, open(sys.argv[2], "w"), separators=(",", ":"))
print(len(pool), {t: len(v) for t, v in themes.items()}, len(daily_idx))
