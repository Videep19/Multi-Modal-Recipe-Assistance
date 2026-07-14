const API_BASE_URL = "http://127.0.0.1:8000";

// DOM Elements
const tabBtns = document.querySelectorAll('.tab-btn');
const viewSections = document.querySelectorAll('.view-section');
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const imagePreviewContainer = document.getElementById('image-preview-container');
const imagePreview = document.getElementById('image-preview');
const scanBtn = document.getElementById('scan-btn');
const loadingSpinner = document.getElementById('loading-spinner');
const errorMessage = document.getElementById('error-message');
const generatedRecipeContainer = document.getElementById('generated-recipe-container');
const galleryGrid = document.getElementById('gallery-grid');
const galleryError = document.getElementById('gallery-error');
const recipeModal = document.getElementById('recipe-modal');
const closeBtn = document.querySelector('.close-btn');
const modalRecipeDetails = document.getElementById('modal-recipe-details');

let selectedFile = null;

// Tab Switching
tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        // Update Active Button
        tabBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        // Show target section
        const targetId = btn.getAttribute('data-target');
        viewSections.forEach(section => {
            if (section.id === targetId) {
                section.classList.add('active');
                section.classList.remove('hidden');
                if(targetId === 'gallery-section') {
                    loadGallery();
                }
            } else {
                section.classList.remove('active');
                section.classList.add('hidden');
            }
        });
    });
});

// Drag and Drop Logic
dropZone.addEventListener('click', () => fileInput.click());

dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    if (e.dataTransfer.files.length) {
        handleFileSelect(e.dataTransfer.files[0]);
    }
});

fileInput.addEventListener('change', (e) => {
    if (e.target.files.length) {
        handleFileSelect(e.target.files[0]);
    }
});

function handleFileSelect(file) {
    if (!file.type.startsWith('image/')) {
        showError("Please upload an image file (jpg, png).", errorMessage);
        return;
    }
    selectedFile = file;
    const reader = new FileReader();
    reader.onload = (e) => {
        imagePreview.src = e.target.result;
        dropZone.classList.add('hidden');
        imagePreviewContainer.classList.remove('hidden');
        generatedRecipeContainer.classList.add('hidden');
        hideError(errorMessage);
    };
    reader.readAsDataURL(file);
}

// Generate Recipe
scanBtn.addEventListener('click', async () => {
    if (!selectedFile) return;

    // Show Loading
    imagePreviewContainer.classList.add('hidden');
    loadingSpinner.classList.remove('hidden');
    hideError(errorMessage);
    generatedRecipeContainer.classList.add('hidden');

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
        const response = await fetch(`${API_BASE_URL}/upload-image`, {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (response.ok) {
            renderRecipe(data.data, generatedRecipeContainer);
            generatedRecipeContainer.classList.remove('hidden');
            // Reset for next upload
            dropZone.classList.remove('hidden');
            selectedFile = null;
        } else {
            showError(`Error: ${data.detail || 'Failed to generate recipe'}`, errorMessage);
            imagePreviewContainer.classList.remove('hidden'); // Show preview again
        }
    } catch (error) {
        showError(`Network Error: ${error.message}`, errorMessage);
        imagePreviewContainer.classList.remove('hidden');
    } finally {
        loadingSpinner.classList.add('hidden');
    }
});

// Load Gallery
async function loadGallery() {
    galleryGrid.innerHTML = '<div class="spinner"></div>';
    hideError(galleryError);

    try {
        const response = await fetch(`${API_BASE_URL}/view-all-recipes`);
        const data = await response.json();

        if (response.ok) {
            galleryGrid.innerHTML = '';
            const recipes = data.recipes || [];
            
            if (recipes.length === 0) {
                galleryGrid.innerHTML = '<p>No recipes found. Upload an image to generate one!</p>';
                return;
            }

            recipes.forEach(recipe => {
                const card = document.createElement('div');
                card.className = 'glass-card recipe-card';
                card.innerHTML = `
                    <h3>${recipe.recipe_title}</h3>
                    <p>${recipe.recipe_description.substring(0, 100)}...</p>
                    <div class="card-meta">
                        <span>⏱️ ${recipe.recipe_making_time}</span>
                        <span>👥 ${recipe.recipe_number_of_people_servings} servings</span>
                    </div>
                `;
                card.addEventListener('click', () => showModal(recipe));
                galleryGrid.appendChild(card);
            });
        } else {
            showError(`Error: ${data.detail || 'Failed to fetch recipes'}`, galleryError);
            galleryGrid.innerHTML = '';
        }
    } catch (error) {
        showError(`Network Error: ${error.message}`, galleryError);
        galleryGrid.innerHTML = '';
    }
}

// Render Single Recipe HTML
function renderRecipe(recipe, container) {
    let ingredientsHTML = recipe.recipe_ingredients.map(i => `<li>${i}</li>`).join('');
    let instructionsHTML = recipe.recipe_instructions_to_make.map(i => `<li>${i}</li>`).join('');

    container.innerHTML = `
        <h1>${recipe.recipe_title}</h1>
        <p style="color: #cbd5e1; font-size: 1.1rem">${recipe.recipe_description}</p>
        
        <div class="recipe-meta">
            <div><strong>⏱️ Prep Time:</strong> ${recipe.recipe_making_time}</div>
            <div><strong>👥 Servings:</strong> ${recipe.recipe_number_of_people_servings}</div>
        </div>

        <div class="recipe-section">
            <h3>🛒 Ingredients</h3>
            <ul>${ingredientsHTML}</ul>
        </div>

        <div class="recipe-section">
            <h3>🍳 Instructions</h3>
            <ol>${instructionsHTML}</ol>
        </div>
    `;
}

// Modal Logic
function showModal(recipe) {
    renderRecipe(recipe, modalRecipeDetails);
    recipeModal.classList.remove('hidden');
}

closeBtn.addEventListener('click', () => {
    recipeModal.classList.add('hidden');
});

window.addEventListener('click', (e) => {
    if (e.target === recipeModal) {
        recipeModal.classList.add('hidden');
    }
});

// Utilities
function showError(msg, container) {
    container.textContent = msg;
    container.classList.remove('hidden');
}

function hideError(container) {
    container.classList.add('hidden');
}
