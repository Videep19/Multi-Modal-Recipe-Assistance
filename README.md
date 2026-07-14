# Multi-Modal Recipe Assistant

An AI-powered recipe generator that turns an ingredient photo into a structured recipe and stores the result for later browsing.

The project combines a FastAPI backend, a lightweight frontend, Google's Gemini model for image understanding, and Supabase for recipe persistence.

## Highlights

- Upload an ingredient image and generate a recipe in one flow
- Store generated recipes in Supabase for later access
- Browse recipe history in a simple gallery view
- Clean JSON recipe responses designed for frontend rendering
- Lightweight architecture that is easy to run locally

## Tech Stack

- Backend: FastAPI
- Frontend: HTML, CSS, JavaScript
- AI Model: Google Gemini
- Database: Supabase
- Local serving: `uvicorn` and Python `http.server`

## Project Preview

```mermaid
flowchart LR
    A[Upload ingredient image] --> B[FastAPI backend]
    B --> C[Gemini image analysis]
    C --> D[Structured recipe JSON]
    D --> E[Supabase storage]
    E --> F[Gallery and recipe detail views]
```

## Project Structure

```text
.
|-- frontend/
|   |-- app.js
|   |-- index.html
|   `-- style.css
|-- main.py
|-- requirements.txt
|-- start_servers.bat
|-- .env.example
`-- README.md
```

## Features

### 1. Recipe Generation

Upload an image containing ingredients and the app will:

- analyze the image with Gemini
- identify likely ingredients
- generate a recipe title, description, prep time, serving size, ingredients, and steps

### 2. Recipe Persistence

Each generated recipe is saved in Supabase with metadata such as:

- original file name
- recipe title and description
- preparation time
- serving size
- ingredients list
- step-by-step instructions

### 3. Gallery View

Previously generated recipes can be fetched and viewed from the frontend gallery.

## Getting Started

### Prerequisites

- Python 3.11+
- A Google Gemini API key
- A Supabase project with a `recipes` table

### 1. Clone the repository

```bash
git clone https://github.com/Videep19/Multi-Modal-Recipe-Assistance.git
cd Multi-Modal-Recipe-Assistance
```

### 2. Create and activate a virtual environment

Windows PowerShell:

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure environment variables

Copy `.env.example` to `.env` and fill in your real credentials:

```env
GEMINI_API_KEY=your_gemini_api_key
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your_supabase_service_or_anon_key
```

### 5. Run the project

Option A, start both servers with the batch script:

```powershell
start_servers.bat
```

Option B, start them manually:

Backend:

```powershell
.venv\Scripts\uvicorn.exe main:app --reload --port 8000
```

Frontend:

```powershell
cd frontend
..\.venv\Scripts\python.exe -m http.server 8501
```

Then open:

- Frontend: `http://127.0.0.1:8501`
- Backend docs: `http://127.0.0.1:8000/docs`

## API Endpoints

- `POST /upload-image` - Upload an image and generate a recipe
- `GET /view-all-recipes` - Fetch all stored recipes
- `GET /view-recipe/{id}` - Fetch a single recipe by ID
- `GET /health` - Basic health-check endpoint

## Expected Supabase Table

The backend expects a table named `recipes` with fields compatible with:

- `id`
- `file_id`
- `file_name`
- `recipe_title`
- `recipe_description`
- `recipe_ingredients`
- `recipe_making_time`
- `recipe_instructions_to_make`
- `recipe_number_of_people_servings`

## Roadmap

- Add authentication for personal recipe libraries
- Support PDF and multi-image ingredient inputs
- Add recipe editing and favorites
- Improve prompt tuning and ingredient detection reliability
- Add automated tests and CI

## Status

This repository is currently an MVP with local-first setup.

## License

No license has been added yet. If you want this project to be openly reusable, add a license such as MIT after choosing the terms you want.
