from django.contrib import admin
from .models import Meeting, Transcript

@admin.register(Transcript)
class TranscriptAdmin(admin.ModelAdmin):
    list_display = ('meeting', 'language', 'created_at')
    readonly_fields = ('created_at',)