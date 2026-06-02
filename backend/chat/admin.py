from django.contrib import admin
from .models import Room, Message

@admin.register(Room)
class RoomAdmin(admin.ModelAdmin):
    list_display = ('code', 'created_by', 'created_at')
    search_fields = ('code', 'created_by__username')

@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ('room', 'sender', 'is_code', 'code_language', 'created_at')
    list_filter = ('is_code', 'code_language', 'room')
    search_fields = ('content', 'sender__username', 'room__code')
