import json
import math
import os
import re
import time
from collections import defaultdict
import requests

API_URL = "https://lol.fandom.com/api.php"
HEADERS = {
    "User-Agent": "RiftGachaOpenSource/1.0 (https://github.com/your-org/lol-gacha)"
}

RESIDENCY_MAP = {
    "China": "LPL",
    "Korea": "LCK",
    "EMEA": "LEC",
    "Europe": "LEC",
    "North America": "LCS",
    "Americas": "LCS",
    "APAC": "LCP",
    "PCS": "LCP",
    "Vietnam": "VCS",
    "Brazil": "CBLOL",
    "Japan": "LJL",
}

ROLE_MAP = {
    "Top": "TOP",
    "Jungle": "JUG",
    "Mid": "MID",
    "Bot": "ADC",
    "AD Carry": "ADC",
    "Support": "SUP",
}

# 稀有度只看正赛冠军：UR = S 赛冠军；SSR = 无 S 冠的 MSI 冠军；
# 其余按 OVR 60/57 分 SR/R/N。入围赛/预选赛/Play-In/亚军/舞台等都不算冠军。
NON_CHAMPION = re.compile(
    r"(入围赛|预选赛|play[-\s]?in|qualifier|road\s*to|世界亚军|世界四强|世界八强|亚军|四强|八强|舞台|参赛|出场)",
    re.I,
)
WORLDS_CN = re.compile(r"S\d{1,2}.*(世界冠军|全球总决赛冠军|S赛冠军)", re.I)
WORLDS_CN_REVERSE = re.compile(r"(世界冠军|全球总决赛冠军|S赛冠军).*S\d{1,2}", re.I)
WORLDS_EN = re.compile(r"\bWorlds\s*(?:19|20)\d{2}\b", re.I)
MSI_CN = re.compile(r"MSI.*(?:冠军|夺冠)|(?:季中冠军赛|Mid-Season Invitational).*(?:冠军|夺冠)", re.I)
MSI_EN = re.compile(r"\bMSI\s*(?:19|20)\d{2}\b", re.I)
SR_OVR = 60
R_OVR = 57


def is_worlds_champion(titles):
    for title in titles or []:
        if NON_CHAMPION.search(title):
            continue
        if WORLDS_CN.search(title) or WORLDS_CN_REVERSE.search(title) or WORLDS_EN.search(title):
            return True
    return False


def is_msi_champion(titles):
    for title in titles or []:
        if NON_CHAMPION.search(title):
            continue
        if MSI_CN.search(title) or MSI_EN.search(title):
            return True
    return False


def rarity_of(card):
    titles = card.get("titles") or []
    if is_worlds_champion(titles):
        return "UR"
    if is_msi_champion(titles):
        return "SSR"
    if card.get("ovr", 0) >= SR_OVR:
        return "SR"
    if card.get("ovr", 0) >= R_OVR:
        return "R"
    return "N"


def cargo_query(
    session: requests.Session,
    tables: str,
    fields: str,
    where: str = "",
    join_on: str = "",
    limit: int = 500,
    max_pages: int = 10,
):
    """分页调用 Leaguepedia Cargo API（带限流自动重试）"""
    results = []
    offset = 0
    for _ in range(max_pages):
        params = {
            "action": "cargoquery",
            "format": "json",
            "tables": tables,
            "fields": fields,
            "where": where,
            "limit": limit,
            "offset": offset,
        }
        if join_on:
            params["join_on"] = join_on

        data = {}
        for attempt in range(4):
            resp = session.get(API_URL, params=params, headers=HEADERS, timeout=25)
            resp.raise_for_status()
            data = resp.json()
            err = data.get("error")
            if err and err.get("code") == "ratelimited":
                print(f"   触发 API 限流，等待 15 秒后重试（第 {attempt + 1} 次）...")
                time.sleep(15)
                continue
            if err:
                print("   [API 警告]", err)
                return results
            break

        batch = [item["title"] for item in data.get("cargoquery", [])]
        if not batch:
            break
        results.extend(batch)
        if len(batch) < limit:
            break
        offset += limit
        time.sleep(3.5)
    return results


def parse_place(place_str: str) -> int | None:
    if not place_str:
        return None
    head = place_str.split("-")[0].strip()
    return int(head) if head.isdigit() else None


def clamp(val: float, low: int = 45, high: int = 99) -> int:
    return max(low, min(high, round(val)))


def main():
    session = requests.Session()

    print("1/3 正在从 Leaguepedia 拉取选手基础档案...")
    raw_players = cargo_query(
        session,
        tables="Players",
        fields="ID,OverviewPage,Name,NativeName,Country,Residency,Team,TeamLast,Role,FavChamps,IsRetired,Age",
        where="IsPersonality='0' AND IsLowContent='0' AND Role IN ('Top','Jungle','Mid','Bot','Support')",
        limit=500,
        max_pages=6,
    )
    print(f"   获取选手记录: {len(raw_players)} 条")

    print("2/3 正在关联拉取世界赛/MSI/主流赛区领奖台战绩...")
    raw_results = cargo_query(
        session,
        tables="TournamentResults=Res,TournamentRosters=TR",
        join_on="Res.OverviewPage=TR.OverviewPage,Res.Team=TR.Team",
        fields="Res.Event=Event,Res.Place=Place,Res.Prize=Prize,TR.RosterLinks=RosterLinks",
        where=(
            "Res.Place_Number <= 4 AND ("
            "Res.Event LIKE '%World%' OR Res.Event LIKE '%MSI%' OR Res.Event LIKE '%Mid-Season%' "
            "OR Res.Event LIKE '%LPL%' OR Res.Event LIKE '%LCK%' "
            "OR Res.Event LIKE '%LEC%' OR Res.Event LIKE '%LCS%')"
        ),
        limit=500,
        max_pages=8,
    )
    print(f"   获取赛事领奖台记录: {len(raw_results)} 条")

    player_perf = defaultdict(
        lambda: {
            "worlds_win": 0,
            "msi_win": 0,
            "league_win": 0,
            "intl_top4": 0,
            "prize": 0.0,
            "titles": [],
        }
    )
    for row in raw_results:
        event = row.get("Event") or ""
        place = parse_place(row.get("Place") or "")
        roster_raw = row.get("RosterLinks") or ""
        if not place or not roster_raw:
            continue

        try:
            prize_val = float(
                str(row.get("Prize") or "0").replace(",", "").replace("$", "")
            )
        except ValueError:
            prize_val = 0.0

        is_worlds = "World" in event and "Qualifier" not in event and "Play-In" not in event
        is_msi = "MSI" in event or "Mid-Season Invitational" in event
        members = [m.strip() for m in roster_raw.split(";;") if m.strip()]

        for page in members:
            perf = player_perf[page]
            perf["prize"] += prize_val / max(len(members), 5)
            if is_worlds or is_msi:
                perf["intl_top4"] += 1
            if place == 1:
                if is_worlds:
                    perf["worlds_win"] += 1
                    if event not in perf["titles"]:
                        perf["titles"].append(event)
                elif is_msi:
                    perf["msi_win"] += 1
                    if event not in perf["titles"]:
                        perf["titles"].append(event)
                else:
                    perf["league_win"] += 1

    print("3/3 正在计算六维雷达、OVR 与稀有度分级...")
    cards = []
    for p in raw_players:
        ign = (p.get("ID") or "").strip()
        page = (p.get("OverviewPage") or ign).strip()
        role = ROLE_MAP.get(p.get("Role") or "")
        if not ign or not role:
            continue

        region = RESIDENCY_MAP.get(p.get("Residency") or "", "OTHER")
        team = p.get("Team") or p.get("TeamLast") or "FA"
        champs = [c.strip() for c in (p.get("FavChamps") or "").split(",") if c.strip()][:3]
        perf = player_perf[page]

        if region == "OTHER" and perf["league_win"] == 0 and perf["intl_top4"] == 0:
            continue

        honor_score = clamp(52 + perf["worlds_win"] * 22 + perf["msi_win"] * 14 + perf["league_win"] * 5)
        major_score = clamp(50 + perf["worlds_win"] * 20 + perf["msi_win"] * 12 + perf["intl_top4"] * 5)
        intl_score = clamp(48 + perf["intl_top4"] * 8 + perf["worlds_win"] * 10)
        prize_bonus = math.log10(max(perf["prize"], 100)) * 7 if perf["prize"] > 0 else 0
        age = int(p["Age"]) if str(p.get("Age") or "").isdigit() else 21
        exp_score = clamp(52 + max(0, age - 17) * 3.5 + perf["league_win"] * 2)

        region_base = {"LCK": 68, "LPL": 68, "LEC": 62, "LCS": 58}.get(region, 54)
        lane_score = clamp(region_base + perf["worlds_win"] * 8 + perf["league_win"] * 3 + (4 if champs else 0))
        team_score = clamp(region_base + perf["intl_top4"] * 4 + perf["league_win"] * 3)

        ovr = round(
            honor_score * 0.25
            + major_score * 0.22
            + lane_score * 0.16
            + team_score * 0.15
            + intl_score * 0.12
            + exp_score * 0.10
            + min(prize_bonus, 6) * 0.1
        )
        ovr = clamp(ovr, 50, 99)

        tags = [region, role]
        if perf["worlds_win"] > 0:
            tags.append(f"S赛{perf['worlds_win']}冠")
        if perf["msi_win"] > 0:
            tags.append(f"MSI {perf['msi_win']}冠")
        if p.get("IsRetired") == "1":
            tags.append("传奇老将")

        cards.append(
            {
                "name": ign,
                "realName": p.get("NativeName") or p.get("Name") or ign,
                "team": team,
                "region": region,
                "role": role,
                "country": p.get("Country") or "",
                "status": "退役" if p.get("IsRetired") == "1" else "现役",
                "ovr": ovr,
                "champs": champs if champs else ["招牌英雄待补充"],
                "titles": perf["titles"][:4],
                "stats": {
                    "honor": honor_score,
                    "major": major_score,
                    "lane": lane_score,
                    "team": team_score,
                    "intl": intl_score,
                    "exp": exp_score,
                },
                "tags": tags,
                "wikiUrl": f"https://lol.fandom.com/wiki/{page.replace(' ', '_')}",
            }
        )

    cards.sort(key=lambda x: x["ovr"], reverse=True)
    total = len(cards)
    for idx, c in enumerate(cards):
        pct = (idx + 1) / max(total, 1)
        c["id"] = idx + 1
        c["rank"] = idx + 1
        c["topPct"] = round(pct * 100, 1)
        c["rarity"] = rarity_of(c)

    counts = {r: sum(1 for c in cards if c["rarity"] == r) for r in ("UR", "SSR", "SR", "R", "N")}

    # 评语独立维护，重新抓取时按 name 回填，避免覆盖。
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    comments_path = os.path.join(root, "data", "player_comments.json")
    if os.path.exists(comments_path):
        with open(comments_path, encoding="utf-8") as f:
            comments = json.load(f)
        for c in cards:
            if c.get("name") in comments:
                c["comment"] = comments[c["name"]]

    output_path = os.path.join(root, "players.json")
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(cards, f, ensure_ascii=False, indent=2)

    print(f"完成！共导出 {total} 张选手卡至 {output_path}")
    print("稀有度：" + " ".join(f"{k}:{counts[k]}" for k in ("UR", "SSR", "SR", "R", "N")))


if __name__ == "__main__":
    main()