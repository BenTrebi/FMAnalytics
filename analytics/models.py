from django.db import models
from django.contrib.auth.models import User

class Upload(models.Model):
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE
    )

    report_name = models.CharField(
        max_length=150,
        blank=True
    )

    file_name = models.CharField(
        max_length=255
    )

    columns = models.JSONField(
        default=list,
        blank=True
    )


    upload_date = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return self.report_name or self.file_name


class Player(models.Model):
    upload = models.ForeignKey(
        Upload,
        on_delete=models.CASCADE,
        related_name="players"
    )

    name = models.CharField(
        max_length=100
    )

    position = models.CharField(
        max_length=50,
        blank=True
    )

    goals = models.IntegerField(
        default=0
    )

    assists = models.IntegerField(
        default=0
    )

    average_rating = models.DecimalField(
        max_digits=4,
        decimal_places=2,
        null=True,
        blank=True
    )

    additional_stats = models.JSONField(
        default=dict,
        blank=True
    )

    def __str__(self):
        return self.name