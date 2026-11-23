from analytics.models import Player
from django.db.models import Avg
from django.db.models import Sum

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


Player.objects.aggregate(
    Avg("average_rating")
)



Player.objects.aggregate(
    Sum("goals")
)
