#!/usr/bin/env bash
# exit on error
set -o errexit

echo "Installing pip requirements..."
pip install -r requirements.txt

echo "Running migrations..."
python manage.py migrate

echo "Collecting static files..."
python manage.py collectstatic --no-input

echo "Build complete successfully!"
