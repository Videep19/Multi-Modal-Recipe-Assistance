const API_BASE_URL = "http://127.0.0.1:8000";

const tabBtns = document.querySelectorAll(".tab-btn");
const viewSections = document.querySelectorAll(".view-section");
const dropZone = document.getElementById("drop-zone");
const fileInput = document.getElementById("file-input");
const imagePreviewContainer = document.getElementById("image-preview-container");
const imagePreview = document.getElementById("image-preview");
const scanBtn = document.getElementById("scan-btn");
const loadingSpinner = document.getElementById("loading-spinner");
const errorMessage = document.getElementById("error-message");
const generatedRecipeContainer = document.getElementById("generated-recipe-container");
const galleryGrid = document.getElementById("gallery-grid");
const galleryError = document.getElementById("gallery-error");
const recipeModal = document.getElementById("recipe-modal");
const closeBtn = document.querySelector(".close-btn");
const modalRecipeDetails = document.getElementById("modal-recipe-details");

let selectedFile = null;

tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
        tabBtns.forEach((button) => button.classList.remove("active"));
        btn.classList.add("active");

        const targetId = btn.getAttribute("data-target");
        viewSections.forEach((section) => {
            const isTarget = section.id === targetId;
            section.classList.toggle("active", isTarget);
            section.classList.toggle("hidden", !isTarget);

            if (isTarget && targetId === "gallery-section") {
                loadGallery();
            }
        });
    });
});

dropZone.addEventListener("click", () => fileInput.click());

dropZone.addEventListener("dragover", (event) => {
    event.preventDefault();
    dropZone.classList.add("dragover");
});

dropZone.addEventListener("dragleave", () => {
    dropZone.classList.remove("dragover");
});

dropZone.addEventListener("drop", (event) => {
    event.preventDefault();
    dropZone.classList.remove("dragover");
    if (event.dataTransfer.files.length) {
        handleFileSelect(event.dataTransfer.files[0]);
    }
});

fileInput.addEventListener("change", (event) => {
    if (event.target.files.length) {
        handleFileSelect(event.target.files[0]);
    }
});

function handleFileSelect(file) {
    if (!file.type.startsWith("image/")) {
        showError("Please upload an image file (JPG or PNG).", errorMessage);
        return;
    }

    selectedFile = file;
    const reader = new FileReader();
    reader.onload = (event) => {
        imagePreview.src = event.target.result;
        dropZone.classList.add("hidden");
        imagePreviewContainer.classList.remove("hidden");
        generatedRecipeContainer.classList.add("hidden");
        hideError(errorMessage);
    };
    reader.readAsDataURL(file);
}

scanBtn.addEventListener("click", async () => {
    if (!selectedFile) {
        return;
    }

    imagePreviewContainer.classList.add("hidden");
    loadingSpinner.classList.remove("hidden");
    generatedRecipeContainer.classList.add("hidden");
    hideError(errorMessage);

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
        const response = await fetch(`${API_BASE_URL}/upload-image`, {
            method: "POST",
            body: formData,
        });

        const data = await response.json();
        if (!response.ok) {
            showError(`Error: ${data.detail || "Failed to generate recipe."}`, errorMessage);
            imagePreviewContainer.classList.remove("hidden");
            return;
        }

        renderRecipe(data.data, generatedRecipeContainer);
        generatedRecipeContainer.classList.remove("hidden");
        dropZone.classList.remove("hidden");
        selectedFile = null;
        fileInput.value = "";
    } catch (error) {
        showError(`Network error: ${error.message}`, errorMessage);
        imagePreviewContainer.classList.remove("hidden");
    } finally {
        loadingSpinner.classList.add("hidden");
    }
});

async function loadGallery() {
    galleryGrid.innerHTML = '<div class="spinner"></div>';
    hideError(galleryError);

    try {
        const response = await fetch(`${API_BASE_URL}/view-all-recipes`);
        const data = await response.json();

        if (!response.ok) {
            showError(`Error: ${data.detail || "Failed to fetch recipes."}`, galleryError);
            galleryGrid.innerHTML = "";
            return;
        }

        const recipes = data.recipes || [];
        galleryGrid.innerHTML = "";

        if (recipes.length === 0) {
            galleryGrid.innerHTML = "<p>No recipes found yet. Upload an image to generate one.</p>";
            return;
        }

        recipes.forEach((recipe) => {
            const card = document.createElement("div");
            const description = recipe.recipe_description || "No description available.";
            card.className = "glass-card recipe-card";
            card.innerHTML = `
                <h3>${recipe.recipe_title}</h3>
                <p>${description.substring(0, 100)}...</p>
                <div class="card-meta">
                    <span>Prep: ${recipe.recipe_making_time}</span>
                    <span>Serves: ${recipe.recipe_number_of_people_servings}</span>
                </div>
            `;
            card.addEventListener("click", () => showModal(recipe));
            galleryGrid.appendChild(card);
        });
    } catch (error) {
        showError(`Network error: ${error.message}`, galleryError);
        galleryGrid.innerHTML = "";
    }
}

function renderRecipe(recipe, container) {
    const ingredientsHTML = recipe.recipe_ingredients.map((item) => `<li>${item}</li>`).join("");
    const instructionsHTML = recipe.recipe_instructions_to_make.map((item) => `<li>${item}</li>`).join("");

    container.innerHTML = `
        <h1>${recipe.recipe_title}</h1>
        <p style="color: #cbd5e1; font-size: 1.1rem">${recipe.recipe_description}</p>

        <div class="recipe-meta">
            <div><strong>Prep Time:</strong> ${recipe.recipe_making_time}</div>
            <div><strong>Servings:</strong> ${recipe.recipe_number_of_people_servings}</div>
        </div>

        <div class="recipe-section">
            <h3>Ingredients</h3>
            <ul>${ingredientsHTML}</ul>
        </div>

        <div class="recipe-section">
            <h3>Instructions</h3>
            <ol>${instructionsHTML}</ol>
        </div>
    `;
}

function showModal(recipe) {
    renderRecipe(recipe, modalRecipeDetails);
    recipeModal.classList.remove("hidden");
}

closeBtn.addEventListener("click", () => {
    recipeModal.classList.add("hidden");
});

window.addEventListener("click", (event) => {
    if (event.target === recipeModal) {
        recipeModal.classList.add("hidden");
    }
});

function showError(message, container) {
    container.textContent = message;
    container.classList.remove("hidden");
}

function hideError(container) {
    container.classList.add("hidden");
}
