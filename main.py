from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import os, json
from uuid import uuid4
from dotenv import load_dotenv
import google.generativeai as genai
from supabase import create_client, Client
import mimetypes


# Load environment variables
load_dotenv()

app = FastAPI(
    title="Multi-Modal Recipe Assistant API",
    description="Generate recipes from ingredient images and store them in Supabase.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Constants
UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)


def get_required_env(name: str) -> str:
    value = os.getenv(name)
    if not value:
        raise ValueError(f"{name} environment variable is not set.")
    return value


GEMINI_API_KEY = get_required_env("GEMINI_API_KEY")

genai.configure(api_key=GEMINI_API_KEY)

# Initialize Supabase client
SUPABASE_URL = get_required_env("SUPABASE_URL")
SUPABASE_KEY = get_required_env("SUPABASE_KEY")
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)


# Function to generate recipe
def generate_recipe(prompt: str, file_uri: str):
    try:
        model = genai.GenerativeModel(model_name="gemini-flash-latest")
        result = model.generate_content(
            [prompt, file_uri],
            generation_config=genai.GenerationConfig(
                response_mime_type="application/json",
                response_schema={
                    "type": "object",
                    "properties": {
                        "title": {"type": "string"},
                        "description": {"type": "string"},
                        "making_time": {"type": "string"},
                        "number_of_people_servings": {"type": "string"},
                        "ingredients": {"type": "array", "items": {"type": "string"}},
                        "instructions_to_make": {
                            "type": "array",
                            "items": {"type": "string"},
                        },
                    },
                    "required": [
                        "title",
                        "description",
                        "making_time",
                        "number_of_people_servings",
                        "ingredients",
                        "instructions_to_make",
                    ],
                },
            ),
        )
        candidates = result.candidates
        if not candidates:
            raise ValueError("Gemini did not return any recipe candidates.")
        recipe_json = json.loads(candidates[0].content.parts[0].text)
        return recipe_json
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Error generating recipe: {str(e)}"
        )


@app.get("/")
async def root():
    return {
        "message": "Multi-Modal Recipe Assistant API",
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/health")
async def health_check():
    return {"status": "ok"}


# Endpoint to upload image and generate recipe
@app.post("/upload-image")
async def upload_image(file: UploadFile = File(...)):
    file_path = None
    try:
        if not file.content_type or not file.content_type.startswith("image/"):
            raise HTTPException(status_code=400, detail="Only image uploads are supported.")

        # Save the uploaded file locally
        file_id = str(uuid4())
        file_path = os.path.join(UPLOAD_FOLDER, f"{file_id}_{file.filename}")
        with open(file_path, "wb") as f:
            content = await file.read()
            f.write(content)

        mime_type, _ = mimetypes.guess_type(file_path)
        if not mime_type:
            raise ValueError("Could not determine the MIME type of the uploaded file.")

        # Upload image to Gemini API
        uploaded_image = genai.upload_file(file_path)

        # Create prompt for recipe generation
        prompt = (
            "Generate a recipe using the identified items in the image. "
            "Consider the ingredients and suggest a recipe with a title, "
            "description, preparation time, serving size, ingredients list, "
            "and detailed instructions."
        )

        # Generate recipe
        recipe = generate_recipe(prompt, uploaded_image.uri)

        # Store recipe in Supabase
        data = {
            "file_id": file_id,
            "file_name": file.filename,
            "recipe_title": recipe["title"],
            "recipe_description": recipe["description"],
            "recipe_ingredients": recipe["ingredients"],
            "recipe_making_time": recipe["making_time"],
            "recipe_instructions_to_make": recipe["instructions_to_make"],
            "recipe_number_of_people_servings": recipe["number_of_people_servings"],
        }

        supabase.table("recipes").insert(data).execute()

        return JSONResponse(
            content={"message": "Recipe stored successfully!", "data": data},
            status_code=200,
        )

    except HTTPException:
        raise
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(
            status_code=500, detail=f"Error processing request: {str(e)}"
        )
    finally:
        if file_path and os.path.exists(file_path):
            os.remove(file_path)


@app.get("/view-recipe/{id}")
async def view_recipe(id: int):
    try:
        # Fetch the recipe with the specified ID from the Supabase `recipes` table
        response = supabase.table("recipes").select("*").eq("id", id).execute()

        # Check if the recipe exists
        if not response.data:
            raise HTTPException(
                status_code=404, detail=f"Recipe with ID {id} not found"
            )

        # Return the fetched recipe
        recipe = response.data[0]  # There should be only one record with the given ID
        return JSONResponse(content={"recipe": recipe}, status_code=200)

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Error processing request: {str(e)}"
        )


@app.get("/view-all-recipes")
async def view_all_recipes():
    try:
        # Fetch all recipes from the Supabase `recipes` table
        response = supabase.table("recipes").select("*").execute()

        # Return the fetched recipes
        recipes = response.data
        return JSONResponse(content={"recipes": recipes}, status_code=200)

    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Error processing request: {str(e)}"
        )
