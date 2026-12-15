from django.http import JsonResponse

from django.contrib.auth.models import User
from django.db import transaction
from django.views.decorators.http import require_POST

from analytics.models import Upload, Player
from analytics.parser import parse_fm_html

from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET

from analytics.services.analytics import (
    get_top_scorer,
    get_most_assists,
    get_highest_rated,
    get_average_rating,
    get_total_goals,
    get_total_assists,
    get_player_count
)


def analytics_summary(request):

    upload_id = request.GET.get("upload_id")

    if upload_id is not None:
        if not upload_id.isdigit() or int(upload_id) < 1:
            return JsonResponse(
                {"error": "Invalid upload ID."},
                status=400
            )

        upload_id = int(upload_id)

        if not Upload.objects.filter(id=upload_id).exists():
            return JsonResponse(
                {"error": "Report not found."},
                status=404
            )

    top_scorer = get_top_scorer(upload_id)
    most_assists = get_most_assists(upload_id)
    highest_rated = get_highest_rated(upload_id)
    average_rating = get_average_rating(upload_id)

    return JsonResponse({
        "upload_id": upload_id,

        "top_scorer": top_scorer.name if top_scorer else None,
        "top_scorer_goals": top_scorer.goals if top_scorer else 0,

        "most_assists": most_assists.name if most_assists else None,
        "most_assists_total": most_assists.assists if most_assists else 0,

        "highest_rated": highest_rated.name if highest_rated else None,
        "highest_rating": (
            float(highest_rated.average_rating)
            if highest_rated else None
        ),

        "total_goals": get_total_goals(upload_id),
        "total_assists": get_total_assists(upload_id),
        "average_rating": (
            round(float(average_rating), 2)
            if average_rating is not None else None
        ),
        "player_count": get_player_count(upload_id),
    })



def players_list(request):

    upload_id = request.GET.get("upload_id")

    players = Player.objects.all()

    if upload_id:
        if not upload_id.isdigit():
            return JsonResponse(
                {"error": "Invalid upload ID."},
                status=400
            )

        players = players.filter(upload_id=int(upload_id))

    data = []

    for player in players:
        data.append({
            "name": player.name,
            "position": player.position,
            "goals": player.goals,
            "assists": player.assists,
            "rating": player.average_rating
        })

    return JsonResponse(data, safe=False)

@require_POST
def upload_report(request):

    uploaded_file = request.FILES.get("file")
    report_name = request.POST.get("report_name", "").strip()

    if not uploaded_file:
        return JsonResponse(
            {"error": "No file was uploaded."},
            status=400
        )

    if not uploaded_file.name.lower().endswith(".html"):
        return JsonResponse(
            {"error": "Only HTML reports are currently supported."},
            status=400
        )

    if uploaded_file.size > 5 * 1024 * 1024:
        return JsonResponse(
            {"error": "File must be smaller than 5 MB."},
            status=400
        )

    try:
        players = parse_fm_html(uploaded_file)

    except (ValueError, UnicodeError) as error:
        return JsonResponse(
            {"error": str(error)},
            status=400
        )

    # Temporary development-only user selection.
    # Replace with request.user when authentication is implemented.
    user = User.objects.first()

    if user is None:
        return JsonResponse(
            {"error": "No test user exists in the database."},
            status=400
        )

    with transaction.atomic():

        upload = Upload.objects.create(
            user=user,
            file_name=uploaded_file.name,
            report_name=report_name[:150]
        )

        for player in players:
            Player.objects.create(
                upload=upload,
                **player
            )

    return JsonResponse({
        "message": "Report uploaded successfully.",
        "upload_id": upload.id,
        "players_imported": len(players)
    }, status=201)


@require_GET
@ensure_csrf_cookie
def get_csrf(request):
    return JsonResponse({"message": "CSRF cookie set"})


@require_GET
def uploads_list(request):

    uploads = Upload.objects.all().order_by("-upload_date")

    data = []

    for upload in uploads:
        data.append({
            "id": upload.id,
            "report_name": upload.report_name or upload.file_name,
            "file_name": upload.file_name,
            "upload_date": upload.upload_date.isoformat(),
            "player_count": upload.players.count()
        })

    return JsonResponse(data, safe=False)