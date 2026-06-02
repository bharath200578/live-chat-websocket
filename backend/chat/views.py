import random
import string
from rest_framework import status, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.authtoken.models import Token
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.shortcuts import get_object_or_404
from .models import Room, Message
from .serializers import UserSerializer, RoomSerializer, MessageSerializer

def generate_room_code():
    while True:
        code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
        if not Room.objects.filter(code=code).exists():
            return code

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def signup_view(request):
    username = request.data.get('username')
    password = request.data.get('password')
    email = request.data.get('email', '').strip()

    if not username or not password or not email:
        return Response({'error': 'Username, password, and email address are required.'}, status=status.HTTP_400_BAD_REQUEST)

    if not email.lower().endswith('@gmail.com'):
        return Response({'error': 'A valid Gmail address (@gmail.com) is required.'}, status=status.HTTP_400_BAD_REQUEST)

    if User.objects.filter(username=username).exists():
        return Response({'error': 'Username already exists.'}, status=status.HTTP_400_BAD_REQUEST)

    if User.objects.filter(email=email).exists():
        return Response({'error': 'Email address is already registered.'}, status=status.HTTP_400_BAD_REQUEST)

    user = User.objects.create_user(username=username, password=password, email=email)
    token, _ = Token.objects.get_or_create(user=user)
    
    return Response({
        'token': token.key,
        'user': UserSerializer(user).data
    }, status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def login_view(request):
    username = request.data.get('username')
    password = request.data.get('password')

    if not username or not password:
        return Response({'error': 'Username and password are required.'}, status=status.HTTP_400_BAD_REQUEST)

    user = authenticate(username=username, password=password)
    if not user:
        return Response({'error': 'Invalid credentials.'}, status=status.HTTP_400_BAD_REQUEST)

    token, _ = Token.objects.get_or_create(user=user)
    return Response({
        'token': token.key,
        'user': UserSerializer(user).data
    }, status=status.HTTP_200_OK)

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def me_view(request):
    return Response(UserSerializer(request.user).data)

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def create_room(request):
    code = generate_room_code()
    room = Room.objects.create(code=code, created_by=request.user)
    return Response(RoomSerializer(room).data, status=status.HTTP_201_CREATED)

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def join_room(request):
    code = request.data.get('code', '').strip().upper()
    if not code:
        return Response({'error': 'Room code is required.'}, status=status.HTTP_400_BAD_REQUEST)
    
    room = get_object_or_404(Room, code=code)
    return Response(RoomSerializer(room).data, status=status.HTTP_200_OK)

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def get_room_messages(request, room_code):
    room = get_object_or_404(Room, code=room_code.upper())
    messages = room.messages.all()[:50]
    return Response(MessageSerializer(messages, many=True).data)
