from bs4 import BeautifulSoup


COLUMN_ALIASES = {
    "name": ["Name", "Player"],
    "position": ["Position", "Pos"],
    "goals": ["Gls", "Goals"],
    "assists": ["Ast", "Assists"],
    "average_rating": ["Av Rat", "Avg Rating", "Average Rating"],
}


def find_column(headers, aliases):
    """
    Find a column index using possible header names.
    """
    for index, header in enumerate(headers):
        if header.lower().strip() in [
            alias.lower() for alias in aliases
        ]:
            return index

    return None

def convert_stat_value(value):
    """
    Convert numeric statistics while preserving text values.
    """
    if value is None:
        return None

    value = value.strip()

    if value in ("", "-"):
        return None

    # Integers
    try:
        return int(value)
    except ValueError:
        pass

    # Decimal numbers
    try:
        return float(value)
    except ValueError:
        pass

    # Keep percentages, currencies, and text unchanged
    return value


def parse_fm_html(file):
    soup = BeautifulSoup(file, "html.parser")

    tables = soup.find_all("table")

    if not tables:
        raise ValueError(
            "No tables found in the uploaded report."
        )

    rows = tables[0].find_all("tr")

    if not rows:
        raise ValueError(
            "The report contains no rows."
        )

    # Read column names from the header row
    headers = [
        column.get_text(strip=True)
        for column in rows[0].find_all(["th", "td"])
    ]

    # Identify column positions dynamically
    column_map = {}

    for field, aliases in COLUMN_ALIASES.items():
        column_map[field] = find_column(headers, aliases)

    # Identify columns not already mapped to standard fields
    standard_indexes = {
        index
        for index in column_map.values()
        if index is not None
    }

    additional_columns = {
        index: header
        for index, header in enumerate(headers)
        if index not in standard_indexes and header.strip()
    }

    # Player name is required
    if column_map["name"] is None:
        raise ValueError(
            "The report does not contain a player name column."
        )

    players = []

    for row in rows[1:]:
        columns = row.find_all("td")

        values = [
            column.get_text(strip=True)
            for column in columns
        ]

        if not values:
            continue

        def get_value(field):
            index = column_map[field]

            if index is None or index >= len(values):
                return None

            value = values[index]

            if value in ("", "-"):
                return None

            return value

        name = get_value("name")

        if not name:
            continue

        goals = get_value("goals")
        assists = get_value("assists")
        rating = get_value("average_rating")

        try:
            additional_stats = {}

            for index, header in additional_columns.items():
                value = values[index] if index < len(values) else None

                additional_stats[header] = convert_stat_value(value)

            player = {
                "name": name,
                "position": get_value("position") or "",
                "goals": int(goals) if goals is not None else 0,
                "assists": int(assists) if assists is not None else 0,
                "average_rating": (
                    float(rating) if rating is not None else None
                ),
                "additional_stats": additional_stats,
            }
        except ValueError:
            raise ValueError(
                f"Invalid numeric statistics for player: {name}"
            )

        players.append(player)

    if not players:
        raise ValueError(
            "No valid player records found in the report."
        )

    return players