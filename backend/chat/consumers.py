import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.contrib.auth.models import User
from .models import Room, Message
from .serializers import MessageSerializer

# Global dict to track active members in each room.
# Since we are using Daphne locally (single-process dev server), this is highly efficient and reliable.
room_presence = {}

class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.room_code = self.scope['url_route']['kwargs']['room_code'].upper()
        self.room_group_name = f'chat_{self.room_code}'
        self.user = self.scope['user']

        # Reject if user is not authenticated
        if not self.user or self.user.is_anonymous:
            await self.close(code=4001)
            return

        # Check if room exists
        room_exists = await self.check_room_exists(self.room_code)
        if not room_exists:
            await self.close(code=4004)
            return

        # Join room group
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )

        await self.accept()

        # Add to presence tracking
        if self.room_code not in room_presence:
            room_presence[self.room_code] = set()
        room_presence[self.room_code].add(self.user.username)

        # Broadcast updated user list to room group
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                'type': 'presence_update',
                'users': list(room_presence[self.room_code])
            }
        )

    async def disconnect(self, close_code):
        # Remove from presence tracking
        if hasattr(self, 'room_code') and self.room_code in room_presence:
            room_presence[self.room_code].discard(self.user.username)
            if not room_presence[self.room_code]:
                room_presence.pop(self.room_code, None)
            else:
                # Broadcast updated user list to room group
                await self.channel_layer.group_send(
                    self.room_group_name,
                    {
                        'type': 'presence_update',
                        'users': list(room_presence[self.room_code])
                    }
                )

        # Leave room group
        if hasattr(self, 'room_group_name'):
            await self.channel_layer.group_discard(
                self.room_group_name,
                self.channel_name
            )

    # Receive message from WebSocket (client)
    async def receive(self, text_data):
        data = json.loads(text_data)
        message_text = data.get('message', '').strip()
        is_code = data.get('is_code', False)
        code_language = data.get('code_language', '')

        if not message_text:
            return

        # Save message to database
        message_data = await self.save_message(
            self.room_code,
            self.user,
            message_text,
            is_code,
            code_language
        )

        # Send message to room group
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                'type': 'chat_message',
                'message': message_data
            }
        )

    # Receive message from room group
    async def chat_message(self, event):
        message = event['message']

        # Send message to WebSocket
        await self.send(text_data=json.dumps({
            'type': 'message',
            'data': message
        }))

    # Receive presence update from room group
    async def presence_update(self, event):
        users = event['users']

        # Send list of online users to WebSocket
        await self.send(text_data=json.dumps({
            'type': 'presence',
            'users': users
        }))

    @database_sync_to_async
    def check_room_exists(self, code):
        return Room.objects.filter(code=code).exists()

    @database_sync_to_async
    def save_message(self, room_code, user, content, is_code, code_language):
        room = Room.objects.get(code=room_code)
        message = Message.objects.create(
            room=room,
            sender=user,
            content=content,
            is_code=is_code,
            code_language=code_language
        )
        return MessageSerializer(message).data
