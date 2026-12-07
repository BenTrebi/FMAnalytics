from analytics.models import Player
from django.db.models import Avg, Sum


def get_top_scorer():
    return Player.objects.order_by("-goals").first()


def get_most_assists():
    return Player.objects.order_by("-assists").first()


def get_highest_rated():
    return (
        Player.objects.exclude(
            average_rating=None
        )
        .order_by("-average_rating")
        .first()
    )


def get_average_rating():
    return (
        Player.objects.exclude(
            average_rating=None
        )
        .aggregate(
            average=Avg("average_rating")
        )["average"]
    )


def get_total_goals():
    return Player.objects.aggregate(
        total=Sum("goals")
    )["total"] or 0


def get_total_assists():
    return Player.objects.aggregate(
        total=Sum("assists")
    )["total"] or 0


def get_player_count():
    return Player.objects.count()
