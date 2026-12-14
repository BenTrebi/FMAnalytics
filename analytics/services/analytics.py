from django.db.models import Avg, Sum
from analytics.models import Player


def get_players(upload_id=None):
    players = Player.objects.all()

    if upload_id is not None:
        players = players.filter(upload_id=upload_id)

    return players


def get_top_scorer(upload_id=None):
    return get_players(upload_id).order_by("-goals", "id").first()


def get_most_assists(upload_id=None):
    return get_players(upload_id).order_by("-assists", "id").first()


def get_highest_rated(upload_id=None):
    return (
        get_players(upload_id)
        .exclude(average_rating=None)
        .order_by("-average_rating", "id")
        .first()
    )


def get_total_goals(upload_id=None):
    return (
        get_players(upload_id)
        .aggregate(total=Sum("goals"))["total"] or 0
    )


def get_total_assists(upload_id=None):
    return (
        get_players(upload_id)
        .aggregate(total=Sum("assists"))["total"] or 0
    )


def get_average_rating(upload_id=None):
    return (
        get_players(upload_id)
        .exclude(average_rating=None)
        .aggregate(average=Avg("average_rating"))["average"]
    )


def get_player_count(upload_id=None):
    return get_players(upload_id).count()