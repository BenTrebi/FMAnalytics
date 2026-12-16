from django.http import JsonResponse

from django.contrib.auth.models import User
from django.db import transaction
from django.views.decorators.http import require_POST

from analytics.models import Upload, Player
from analytics.parser import parse_fm_html

from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.views.decorators.http import require_POST
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
import json
from django.shortcuts import get_object_or_404
from django.views.decorators.http import require_http_methods

from analytics.services.analytics import (
    get_top_scorer,
    get_most_assists,
    get_highest_rated,
    get_average_rating,
    get_total_goals,
    get_total_assists,
    get_player_count
)

@login_required
@require_GET
def analytics_summary(request):

    upload_id = request.GET.get("upload_id")

    # Validate the upload ID
    if upload_id is not None:

        if not upload_id.isdigit() or int(upload_id) < 1:
            return JsonResponse(
                {"error": "Invalid upload ID."},
                status=400
            )

        upload_id = int(upload_id)

        # Verify the report belongs to the logged-in user
        if not Upload.objects.filter(
            id=upload_id,
            user=request.user
        ).exists():
            return JsonResponse(
                {"error": "Report not found."},
                status=404
            )

    # Get analytics for this user's selected report
    top_scorer = get_top_scorer(upload_id, request.user)
    most_assists = get_most_assists(upload_id, request.user)
    highest_rated = get_highest_rated(upload_id, request.user)
    average_rating = get_average_rating(upload_id, request.user)

    # Keep your existing return JsonResponse(...) below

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

        "total_goals": get_total_goals(upload_id, request.user),
        "total_assists": get_total_assists(upload_id, request.user),
        "average_rating": (
            round(float(average_rating), 2)
            if average_rating is not None else None
        ),
        "player_count": get_player_count(upload_id, request.user),
    })


@login_required
@require_GET
def players_list(request):

    upload_id = request.GET.get("upload_id")

    players = Player.objects.filter(
        upload__user=request.user
    )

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
            "rating": player.average_rating,
            "additional_stats": player.additional_stats
        })

    return JsonResponse(data, safe=False)

@login_required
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

    user = request.user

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


@login_required
@require_GET
def uploads_list(request):

    uploads = Upload.objects.filter(
        user=request.user
    ).order_by("-upload_date")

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

@require_POST
def register_user(request):
    try:
        data = json.loads(request.body)

        username = data.get("username", "").strip()
        email = data.get("email", "").strip()
        password = data.get("password", "")

        if not username or not email or not password:
            return JsonResponse(
                {"error": "All fields are required."},
                status=400
            )

        User = get_user_model()

        if User.objects.filter(username=username).exists():
            return JsonResponse(
                {"error": "Username already exists."},
                status=400
            )

        try:
            validate_password(password)
        except ValidationError as error:
            return JsonResponse(
                {"error": error.messages},
                status=400
            )

        user = User.objects.create_user(
            username=username,
            email=email,
            password=password
        )

        return JsonResponse({
            "message": "Account created successfully.",
            "user_id": user.id,
            "username": user.username
        }, status=201)

    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse(
            {"error": "Invalid JSON data."},
            status=400
        )

@require_POST
def login_user(request):
    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse(
            {"error": "Invalid JSON data."},
            status=400
        )

    username = data.get("username", "")
    password = data.get("password", "")

    user = authenticate(
        request,
        username=username,
        password=password
    )

    if user is None:
        return JsonResponse(
            {"error": "Invalid username or password."},
            status=401
        )

    login(request, user)

    return JsonResponse({
        "message": "Login successful.",
        "username": user.username
    })


@require_POST
def logout_user(request):
    if not request.user.is_authenticated:
        return JsonResponse(
            {"error": "Authentication required."},
            status=401
        )

    logout(request)

    return JsonResponse({
        "message": "Logout successful."
    })

@require_GET
def current_user(request):
    if request.user.is_authenticated:
        return JsonResponse({
            "authenticated": True,
            "username": request.user.username
        })

    return JsonResponse({
        "authenticated": False,
        "username": None
    })

@login_required
@require_http_methods(["PATCH", "DELETE"])
def manage_report(request, upload_id):

    upload = get_object_or_404(
        Upload,
        id=upload_id,
        user=request.user
    )

    if request.method == "DELETE":
        report_name = upload.report_name or upload.file_name

        upload.delete()

        return JsonResponse({
            "message": "Report deleted successfully.",
            "report_name": report_name
        })

    # PATCH: Rename report
    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse(
            {"error": "Invalid JSON data."},
            status=400
        )

    report_name = data.get("report_name", "")

    if not isinstance(report_name, str):
        return JsonResponse(
            {"error": "Report name must be text."},
            status=400
        )

    report_name = report_name.strip()

    if not report_name:
        return JsonResponse(
            {"error": "Report name cannot be empty."},
            status=400
        )

    if len(report_name) > 150:
        return JsonResponse(
            {"error": "Report name cannot exceed 150 characters."},
            status=400
        )

    upload.report_name = report_name
    upload.save(update_fields=["report_name"])

    return JsonResponse({
        "message": "Report renamed successfully.",
        "id": upload.id,
        "report_name": upload.report_name
    })